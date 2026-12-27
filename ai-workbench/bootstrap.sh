#!/usr/bin/env bash
# AI Workbench bootstrap: idempotent installer for the cloud container.
# Safe to re-run. Installs into /opt/wb and never touches project folders.
#   bash bootstrap.sh            # everything (core + media)
#   WB_TIER=core bash bootstrap.sh   # skip Blender/media extras
set -uo pipefail
WB=${WB_HOME:-/opt/wb}
TIER=${WB_TIER:-all}
CA=/root/.ccr/ca-bundle.crt
mkdir -p "$WB" "$WB/models" "$WB/cache"
log(){ printf '[wb-bootstrap] %s\n' "$*"; }

# 1. System packages (Ubuntu 24.04)
APT_CORE="sox libsox-fmt-mp3 fonts-noto-core fonts-hosny-amiri fonts-kacst fonts-noto-color-emoji espeak-ng tesseract-ocr tesseract-ocr-ara poppler-utils graphviz"
APT_MEDIA="blender inkscape"
PKGS="$APT_CORE"; [ "$TIER" = all ] && PKGS="$PKGS $APT_MEDIA"
missing=$(for p in $PKGS; do dpkg -s "$p" >/dev/null 2>&1 || echo "$p"; done)
if [ -n "$missing" ]; then
  log "apt: $missing"
  apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq $missing >/dev/null || log "apt install had errors"
fi

# 2. Main Python env (3.12)
# markitdown: its [all] extra needs a pre-release Azure package, so pip silently falls back to 0.1.5. List the extras instead.
if [ ! -x "$WB/venv/bin/python" ]; then uv venv -q --python 3.12 "$WB/venv"; fi
VIRTUAL_ENV="$WB/venv" uv pip install -q \
  edge-tts piper-tts faster-whisper moviepy pydub pillow opencv-python-headless numpy scipy \
  matplotlib plotly kaleido pandas polars duckdb networkx openpyxl python-docx python-pptx \
  reportlab weasyprint pymupdf "markitdown[pdf,docx,pptx,xls,xlsx,outlook,audio-transcription,youtube-transcription]>=0.1.10" fastembed lancedb arabic-reshaper python-bidi \
  pyarabic playwright jinja2 pyyaml rich typer httpx beautifulsoup4 trafilatura feedparser \
  || log "pip core had errors"
# faster-whisper 1.2 passes av.open(metadata_errors=...), removed after PyAV 16
VIRTUAL_ENV="$WB/venv" uv pip install -q --only-binary=:all: "av>=16,<17" || log "av pin failed"
# hf_xet talks to cas-server.xethub.hf.co, which the proxy may block; plain HTTP download is safer.
VIRTUAL_ENV="$WB/venv" uv pip uninstall -q hf_xet 2>/dev/null || true
# edge-tts/aiohttp use certifi, not the system store: append the proxy CA once.
if [ -f "$CA" ]; then
  CB=$("$WB/venv/bin/python" -c 'import certifi;print(certifi.where())')
  grep -q ccr-agent-proxy "$CB" || { echo "# ccr-agent-proxy" >> "$CB"; cat "$CA" >> "$CB"; }
fi

# 2b. Offline Piper voices (needs huggingface.co + us.aws.cdn.hf.co)
mkdir -p "$WB/models/piper"
for f in en/en_US/ryan/high/en_US-ryan-high.onnx ar/ar_JO/kareem/medium/ar_JO-kareem-medium.onnx; do
  for g in "$f" "$f.json"; do b="$WB/models/piper/$(basename "$g")"
    [ -s "$b" ] || curl -sfSL -o "$b" "https://huggingface.co/rhasspy/piper-voices/resolve/main/$g" || { rm -f "$b"; log "piper voice $g not downloaded"; }
  done
done

# 2c. Natural English voice: Kokoro-82M (ONNX)
VIRTUAL_ENV="$WB/venv" uv pip install -q kokoro-onnx soundfile || log "kokoro install failed"
mkdir -p "$WB/models/kokoro"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -s "$WB/models/kokoro/$f" ] || curl -sfSL -o "$WB/models/kokoro/$f" "https://huggingface.co/fastrtc/kokoro-onnx/resolve/main/$f" || { rm -f "$WB/models/kokoro/$f"; log "kokoro $f not downloaded"; }
done

# Optional voice cloning (large models, ~6 GB). Run with WB_VOICE_CLONE=1.
if [ "${WB_VOICE_CLONE:-0}" = 1 ]; then
  VIRTUAL_ENV="$WB/ml" uv pip install -q qwen-tts || log "qwen-tts install failed"
  [ -x "$WB/tts/bin/python" ] || uv venv -q -p 3.11 "$WB/tts"
  VIRTUAL_ENV="$WB/tts" uv pip install -q chatterbox-tts "setuptools<81" || log "chatterbox install failed"
fi

# 3. Blender 5 as a Python module (bpy wheel from PyPI, needs Python 3.11)
if [ "$TIER" = all ]; then
  [ -x "$WB/py311/bin/python" ] || uv venv -q --python 3.11 "$WB/py311"
  "$WB/py311/bin/python" -c 'import bpy' 2>/dev/null || VIRTUAL_ENV="$WB/py311" uv pip install -q bpy numpy || log "bpy install failed (apt blender 4.x still available)"
fi

# 3b. ML env (PyTorch CPU + transformers) for MusicGen music generation (~6 GB, media tier only)
if [ "$TIER" = all ]; then
  [ -x "$WB/ml/bin/python" ] || uv venv -q --python 3.11 "$WB/ml"
  "$WB/ml/bin/python" -c 'import torch, transformers, scipy, soundfile' 2>/dev/null || VIRTUAL_ENV="$WB/ml" uv pip install -q torch torchaudio transformers scipy soundfile || log "ml env failed"
fi

# 4. Node tools
if [ ! -d "$WB/node_modules/@marp-team" ]; then
  (cd "$WB" && { [ -f package.json ] || npm init -y >/dev/null; } && npm i -s @mermaid-js/mermaid-cli @marp-team/marp-cli @playwright/mcp >/dev/null) || log "npm had errors"
fi
[ -d "$WB/node_modules/@fontsource-variable/inter" ] || (cd "$WB" && npm i -s @fontsource-variable/inter @fontsource/ibm-plex-sans-arabic @fontsource-variable/jetbrains-mono >/dev/null) || log "fonts failed"

# 5. Environment file + CLI on PATH
CHROME=$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
cat > "$WB/env.sh" <<EOF
export WB_HOME=$WB
export PATH=$WB/venv/bin:$WB/node_modules/.bin:\$PATH
export SSL_CERT_FILE=\${SSL_CERT_FILE:-$CA}
export REQUESTS_CA_BUNDLE=\${REQUESTS_CA_BUNDLE:-$CA}
export HF_HOME=$WB/models/hf
export PUPPETEER_EXECUTABLE_PATH=$CHROME
export CHROME_PATH=$CHROME
export WB_BPY=$WB/py311/bin/python
EOF
grep -q "$WB/env.sh" /root/.bashrc 2>/dev/null || echo "[ -f $WB/env.sh ] && . $WB/env.sh" >> /root/.bashrc
REPO_DIR=$(cd "$(dirname "$0")" && pwd)
ln -sf "$REPO_DIR/bin/wb" /usr/local/bin/wb
echo "export WB_REPO=$REPO_DIR" >> "$WB/env.sh"
log "done (tier=$TIER). Source $WB/env.sh, then run: wb doctor"
