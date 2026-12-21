---
name: ai-workbench
description: Use before any task that needs local tools in a cloud container (video, 3D, narration, decks, diagrams, OCR, document conversion, data analysis) to restore Abdo's AI Workbench, pick tools from its tested registry, and keep the registry current.
---

# AI Workbench

Abdo's durable toolchain lives in the public repo `abdelkarim-git/abdo`, folder `ai-workbench/`. Container disks are wiped, so restore it whenever a task needs more than chat: media, 3D, voice, captions, decks, diagrams, OCR, file conversion, charts, data work.

Abdo wants finished outcomes, not instructions or option lists. Only stop for sign-ins, permissions, spending, or outward/irreversible actions (sending, publishing, launching ads).

His Default cloud environment restores it automatically at session start; check with `[ -f /opt/wb/env.sh ]`.

## Restore (seconds if already built, about 5 minutes cold)

```bash
[ -f /opt/wb/env.sh ] || { [ -d ~/abdo ] || git clone --depth 1 https://github.com/abdelkarim-git/abdo ~/abdo; bash ~/abdo/ai-workbench/bootstrap.sh; }
. /opt/wb/env.sh && wb help
```

Then read `$WB_REPO/registry/REGISTRY.md` (what exists, when to use it, tested status) and `$WB_REPO/CLAUDE.md` (operating rules). Run `wb doctor` only when you need today's status.

## Pick the right tool

| Need | Use |
|---|---|
| Product demo, proof-of-concept walkthrough, explainer, ad from screenshots | `wb explain spec.yaml OUT` (fast 2D, 1080p) |
| Cinematic 3D product video, logo reveal | `wb demo spec.yaml OUT --preview`, then final in background |
| Narration EN/AR | `wb say "text" out.mp3 --voice ar-EG-SalmaNeural` (`wb voices ar-`) |
| Slides | Marp `wb deck deck.md out.pdf` or the pptx skill; Canva/Google Slides connectors for his accounts |
| Diagrams, org charts, process maps | `wb diagram in.mmd out.svg`; FigJam via Figma connector for editable boards |
| Any file to text | `wb tomd file`; scanned Arabic: `wb ocr page.png` |
| Charts, ONA, surveys | pandas/polars/duckdb/networkx/plotly in `/opt/wb/venv` |
| Web research | Firecrawl connector first; trafilatura/playwright locally for bulk |

Use connectors (Canva, Figma, Subframe, Opus Growth, Google Workspace, Firecrawl, PubMed) for his accounts and live data, local tools for production.

## Known limits
- No GPU, 4 cores: Blender renders with Cycles CPU. Preview first; render finals at 960x540 and deliver upscaled (`deliver_width`), 60-90 min in the background.
- Blender can't shape Arabic; the pipelines pre-render Arabic text with Pillow (raqm).
- Hugging Face model hosts were allowed in the Default environment on 2026-12-21; elsewhere Whisper/Piper/embedding models may fail to download. edge-tts works either way.
- Playwright: launch Chromium with `executable_path=os.environ["CHROME_PATH"]`.
- Run Python with `-I` when the working directory has stray .py files.

## Keep it growing
When you install or prove a new tool during any task: add it to `registry/capabilities.yaml` with a `test` command, add the install to `bootstrap.sh` (idempotent), run `wb doctor`, and commit to `abdelkarim-git/abdo` if the session can push; otherwise tell Abdo in one line what to add. Retire redundant tools under `retired_or_skipped` with the reason.
