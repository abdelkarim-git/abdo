#!/usr/bin/env python3
"""Motion-design video pipeline (the workbench's quality standard for demos, explainers and ads).

A video = a composition folder:
  comp.html     scenes written with the motion kit (lib/motion.css + lib/motion.js), 1920x1080
  script.yaml   narration per scene, voice, music brief, brand

Stages (cached in OUT/, --force redoes all):
  1. voice     Kokoro-82M (natural open-source English TTS) or edge-tts (Arabic); Whisper word timings
  2. timeline  scene starts/durations from the narration + padding
  3. frames    Chromium (Playwright) seeks every animation frame-exactly and captures 30 fps
  4. music     MusicGen (text-to-music, CPU) from the brief, continued to full length, faded
  5. mix       voice + music (sidechain ducking) + subtle UI sound design, -14 LUFS, -1 dBTP
  6. master    H.264 1080p30 + AAC, poster, contact sheet and QA report (WER, loudness, timing)

Usage: python make_motion.py COMP_DIR OUT_DIR [--force] [--skip-music] [--only frames|audio]
"""
import argparse, asyncio, json, os, re, subprocess, sys, time, wave
from pathlib import Path

import numpy as np
import yaml

WB = Path(os.environ.get("WB_HOME", "/opt/wb"))
LIB = Path(__file__).resolve().parent / "lib"
FPS, W, H, SR = 30, 1920, 1080, 48000


def sh(cmd, **kw):
    print("+", " ".join(map(str, cmd))[:180], flush=True)
    return subprocess.run(list(map(str, cmd)), check=True, **kw)


def dur_of(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                capture_output=True, text=True, check=True).stdout)


# ---------------- 1. voice ----------------
_kokoro = None
def tts(text, out_wav, cfg):
    engine = cfg.get("engine", "kokoro")
    if engine == "kokoro":
        global _kokoro
        import soundfile as sf
        from kokoro_onnx import Kokoro
        if _kokoro is None:
            _kokoro = Kokoro(str(WB / "models/kokoro/kokoro-v1.0.onnx"), str(WB / "models/kokoro/voices-v1.0.bin"))
        a, sr = _kokoro.create(text, voice=cfg.get("voice", "af_heart"), speed=float(cfg.get("speed", 1.0)), lang=cfg.get("lang", "en-us"))
        sf.write(str(out_wav), a, sr)
    else:  # edge-tts, for Arabic and other languages Kokoro lacks
        import edge_tts
        mp3 = out_wav.with_suffix(".mp3")
        async def go():
            await edge_tts.Communicate(text, cfg.get("voice", "ar-EG-SalmaNeural"), rate=cfg.get("rate", "+0%")).save(str(mp3))
        asyncio.run(go()); sh(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, out_wav])


_whisper = None
def align(wav, lang):
    global _whisper
    from faster_whisper import WhisperModel
    if _whisper is None:
        _whisper = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = _whisper.transcribe(str(wav), language=lang, word_timestamps=True, beam_size=5,
                                  condition_on_previous_text=False, vad_filter=True)
    words, end = [], dur_of(wav) - 0.05
    for s in segs:
        for w in s.words:
            # Whisper sometimes repeats a phrase in a zero-length tail segment at the end of the clip: drop it
            if words and (w.start < words[-1]["t"] or w.start >= end or (w.end - w.start) < 0.005): continue
            words.append({"t": w.start, "d": w.end - w.start, "w": w.word.strip()})
    return words


NUM = {str(i): w for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
                                         "fifteen sixteen seventeen eighteen nineteen twenty".split())}


def norm_words(s):
    return [NUM.get(w, w) for w in re.sub(r"[^\w\s']", " ", s.lower().replace("-", " ")).split()]


def script_timed(text, heard):
    """Put the SCRIPT's words (not Whisper's spelling) on Whisper's timings, so captions never show mishearings."""
    import difflib
    sw = text.split(); hw = heard
    sn = [" ".join(norm_words(w)) for w in sw]; hn = [" ".join(norm_words(w["w"])) for w in hw]
    out = [None] * len(sw)
    for op, a0, a1, b0, b1 in difflib.SequenceMatcher(None, sn, hn, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(a1 - a0): out[a0 + k] = {**hw[b0 + k], "w": sw[a0 + k]}
        elif a1 > a0 and b1 > b0:
            t0, t1 = hw[b0]["t"], hw[b1 - 1]["t"] + hw[b1 - 1]["d"]; step = (t1 - t0) / (a1 - a0)
            for k in range(a1 - a0): out[a0 + k] = {"t": t0 + k * step, "d": step * 0.9, "w": sw[a0 + k]}
    for k, w in enumerate(out):  # words Whisper missed entirely: slot them after the previous word
        if w is None:
            prev = out[k - 1] if k else {"t": 0, "d": 0}
            out[k] = {"t": prev["t"] + prev["d"], "d": 0.15, "w": sw[k]}
    return out


def wer(ref, hyp):
    norm = norm_words
    r, h = norm(ref), norm(hyp)
    d = np.zeros((len(r) + 1, len(h) + 1), int); d[:, 0] = range(len(r) + 1); d[0, :] = range(len(h) + 1)
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            d[i, j] = min(d[i - 1, j] + 1, d[i, j - 1] + 1, d[i - 1, j - 1] + (r[i - 1] != h[j - 1]))
    return d[-1, -1] / max(1, len(r))


def voice_stage(spec, out, force):
    vd = out / "voice"; vd.mkdir(parents=True, exist_ok=True)
    vcfg = spec.get("voice", {}); lang = vcfg.get("whisper_lang", "en")
    tl, t, report = [], float(spec.get("lead_in", 0.4)), []
    for sc in spec["scenes"]:
        wav = vd / f"{sc['id']}.wav"; wj = vd / f"{sc['id']}.json"
        text = sc.get("narration", "").strip()
        if text and (force or not wj.exists()):
            tts(sc.get("say", text), wav, {**vcfg, **sc.get("voice", {})})
            wj.write_text(json.dumps(align(wav, lang), ensure_ascii=False))
        heard = json.loads(wj.read_text()) if text else []
        words = script_timed(text, heard) if text else []
        vdur = dur_of(wav) if text else 0.0
        pre, post = float(sc.get("pad_before", 0.5)), float(sc.get("pad_after", 0.6))
        dur = max(float(sc.get("min", 0)), pre + vdur + post)
        tl.append({"id": sc["id"], "start": round(t, 3), "dur": round(dur, 3), "voice_at": t + pre, "wav": str(wav) if text else None,
                   "words": [{**w, "t": w["t"] + t + pre} for w in words]})
        if text:
            report.append({"scene": sc["id"], "wer": round(wer(text, " ".join(w["w"] for w in heard)), 3),
                           "heard": " ".join(w["w"] for w in heard)})
        t += dur
    total = t + float(spec.get("tail", 0.6))
    return tl, total, report


# ---------------- 3. frames ----------------
def frames_stage(comp, out, tl, total, spec):
    from playwright.sync_api import sync_playwright
    timeline = {"total": total, "scenes": [{k: s[k] for k in ("id", "start", "dur")} for s in tl],
                "words": [w for s in tl for w in s["words"]] if spec.get("captions", True) else [],
                "captions": spec.get("captions", True), "progress": spec.get("progress", False)}
    video = out / "video.mp4"; n = int(round(total * FPS))
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                           "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", str(FPS), str(video)],
                          stdin=subprocess.PIPE)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH"), args=["--allow-file-access-from-files", "--font-render-hinting=none"])
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        pg.goto((comp / "comp.html").resolve().as_uri()); pg.evaluate("document.fonts.ready")
        pg.evaluate(f"M.init({json.dumps(timeline, ensure_ascii=False)})")
        events = pg.evaluate("M.events")
        t0 = time.time()
        for i in range(n):
            pg.evaluate(f"M.seek({i / FPS})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=94))
            if i % 300 == 0: print(f"frame {i}/{n} {time.time() - t0:.0f}s", flush=True)
        b.close()
    ff.stdin.close(); ff.wait()
    (out / "events.json").write_text(json.dumps(events))
    return video, events


# ---------------- validate (cheap samples before the full render) ----------------
LAYOUT_CHECK = """() => { const bad = [];
  document.querySelectorAll('.scene *').forEach(el => { const sc = el.closest('.scene'); if (getComputedStyle(sc).opacity < 0.95) return;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (cs.opacity < 0.5 || r.width === 0 || el.closest('.zoomwrap') || el.closest('[data-track]')) return;
    if (r.right > 1920 + 1 || r.bottom > 1080 + 1 || r.left < -1 || r.top < -1) bad.push('offscreen: ' + (el.className || el.tagName) + ' ' + (el.textContent||'').trim().slice(0,40));
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && el.children.length === 0) bad.push('clipped text: ' + (el.textContent||'').trim().slice(0,40));
  }); return [...new Set(bad)].slice(0, 20); }"""


def is_blank(jpeg_bytes):
    """True when a frame is almost uniform (only background gradient visible)."""
    import io
    from PIL import Image, ImageFilter
    im = Image.open(io.BytesIO(jpeg_bytes)).convert("L").resize((320, 180))
    # middle band only: the logo strip at the top and captions at the bottom don't count as content
    edges = im.filter(ImageFilter.FIND_EDGES).crop((4, 27, 316, 140))
    return sum(1 for v in edges.getdata() if v > 40) < 60


def validate_stage(comp, out, tl, total, spec, report):
    from playwright.sync_api import sync_playwright
    vd = out / "validate"; vd.mkdir(exist_ok=True)
    timeline = {"total": total, "scenes": [{k: s[k] for k in ("id", "start", "dur")} for s in tl],
                "words": [w for s in tl for w in s["words"]] if spec.get("captions", True) else [],
                "captions": spec.get("captions", True), "progress": spec.get("progress", False)}
    issues = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH"), args=["--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": W, "height": H})
        errors = []; pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto((comp / "comp.html").resolve().as_uri()); pg.evaluate("document.fonts.ready")
        pg.evaluate(f"M.init({json.dumps(timeline, ensure_ascii=False)})")
        shots = []
        for s in tl:
            # a still 0.4 s after the scene starts catches empty gaps between scenes
            edge = pg.evaluate(f"M.seek({s['start'] + 0.4})") or pg.screenshot(type="jpeg", quality=60)
            if is_blank(edge): issues[f"{s['id']}@start+0.4s"] = ["empty frame: nothing on screen between scenes"]
            for frac in (0.25, 0.6, 0.92):
                t = s["start"] + s["dur"] * frac; pg.evaluate(f"M.seek({t})")
                f = vd / f"{s['id']}_{int(frac * 100):02d}.jpg"; pg.screenshot(path=str(f), type="jpeg", quality=85); shots.append(f)
                bad = pg.evaluate(LAYOUT_CHECK)
                if bad: issues[f"{s['id']}@{frac}"] = bad
        b.close()
    # one contact sheet per 3 scenes (9 tiles), small enough to look at
    sheets = []
    for k in range(0, len(shots), 9):
        group = shots[k:k + 9]; sheet = vd / f"sheet_{k // 9 + 1}.jpg"
        sh(["ffmpeg", "-y", "-loglevel", "error", *sum([["-i", g] for g in group], []), "-filter_complex",
            ";".join(f"[{i}:v]scale=640:360[s{i}]" for i in range(len(group))) + ";" + "".join(f"[s{i}]" for i in range(len(group))) +
            f"xstack=inputs={len(group)}:layout=" + "|".join(f"{(i % 3) * 640}_{(i // 3) * 360}" for i in range(len(group))) + ":fill=white[o]",
            "-map", "[o]", "-frames:v", "1", sheet] if len(group) > 1 else ["cp", group[0], sheet])
        sheets.append(str(sheet))
    est = total * FPS * 0.12  # seconds of capture, measured ~0.12 s/frame at 1080p on 4 cores
    return {"duration_s": round(total, 1), "words": sum(len(s["words"]) for s in tl),
            "wps": round(sum(len(s["words"]) for s in tl) / total, 2), "max_wer": max([r["wer"] for r in report] or [0]),
            "wer_by_scene": {r["scene"]: r["wer"] for r in report}, "js_errors": errors, "layout_issues": issues,
            "contact_sheets": sheets, "estimated_render_min": round(est / 60, 1),
            "writing_findings": writing_check(comp, spec)}


def writing_check(comp, spec):
    """Hard gate from standards/WRITING.md: no AI writing patterns in narration or on-screen text."""
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "bin"))
    import writing_lint
    items = [(f"narration:{s['id']}", s["narration"]) for s in spec["scenes"]]
    items += writing_lint.extract(comp / "comp.html")
    return writing_lint.lint(items, spec.get("purpose", "business"))


# ---------------- 4. music ----------------
def music_stage(spec, out, total, force):
    wav = out / "music.wav"
    if wav.exists() and not force and dur_of(wav) >= total: return wav
    brief = spec.get("music", {})
    code = f"""
import torch, numpy as np, soundfile as sf
from transformers import AutoProcessor, MusicgenForConditionalGeneration
torch.set_num_threads(4); torch.manual_seed({int(brief.get('seed', 7))})
name = {brief.get('model', 'facebook/musicgen-medium')!r}
p = AutoProcessor.from_pretrained(name); m = MusicgenForConditionalGeneration.from_pretrained(name)
sr = m.config.audio_encoder.sampling_rate; prompt = {brief.get('prompt', 'modern minimal tech background music')!r}
need = {total + 2.0}; audio = np.zeros(0, np.float32)
while len(audio) / sr < need:
    seg = min(30.0, need - len(audio) / sr + (10.0 if len(audio) else 0.0))
    if len(audio) == 0:
        x = p(text=[prompt], padding=True, return_tensors="pt")
        a = m.generate(**x, max_new_tokens=int(seg * 50), guidance_scale=3.0, do_sample=True)[0, 0].numpy()
        audio = a
    else:  # continue from the last 10 s so the piece stays coherent
        ctx = audio[-int(10 * sr):]
        x = p(audio=ctx, sampling_rate=sr, text=[prompt], padding=True, return_tensors="pt")
        a = m.generate(**x, max_new_tokens=int(min(30.0, need - len(audio) / sr + 10.0) * 50), guidance_scale=3.0, do_sample=True)[0, 0].numpy()
        audio = np.concatenate([audio[:-len(ctx)], a])
    print("music", round(len(audio) / sr, 1), "s", flush=True)
sf.write({str(out / 'music_raw.wav')!r}, audio, sr)
"""
    sh([WB / "ml/bin/python", "-I", "-c", code])
    fade = float(brief.get("fade_out", 2.5))
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", out / "music_raw.wav", "-af",
        f"highpass=f=35,afade=t=in:d=0.8,afade=t=out:st={max(0, total - fade):.2f}:d={fade},aresample={SR}", "-ac", "2",
        "-t", f"{total:.2f}", wav])
    return wav


# ---------------- 5. sound design ----------------
def sfx_stage(events, total, out, spec):
    """Subtle, modern UI sound: soft clicks on cursor clicks, airy low swells on scene changes."""
    n = int((total + 1) * SR); x = np.zeros(n, np.float32); rng = np.random.default_rng(3)
    lvl = float(spec.get("sfx_level", 1.0))
    for e in events:
        i0 = int(e["t"] * SR)
        if e["type"] == "click":
            L = int(0.03 * SR); tt = np.arange(L) / SR
            c = (np.sin(2 * np.pi * 2400 * tt) * 0.5 + rng.normal(0, 0.3, L)) * np.exp(-tt * 260) * 0.22 * lvl
            x[i0:i0 + L] += c[: max(0, min(L, n - i0))]
        elif e["type"] == "transition" and spec.get("transition_sfx", True):
            L = int(0.7 * SR); i0 -= int(0.45 * SR); nz = rng.normal(0, 1, L)
            k = np.exp(-np.linspace(0, 6, 400)); nz = np.convolve(nz, k / k.sum(), "same")  # dark, airy
            env = np.sin(np.pi * np.linspace(0, 1, L)) ** 3 * 0.05 * lvl
            if i0 > 0: x[i0:i0 + L] += (nz * env)[: max(0, min(L, n - i0))]
    p = out / "sfx.wav"
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def voice_track(tl, total, out):
    n = int((total + 1) * SR); v = np.zeros(n, np.float32)
    for s in tl:
        if not s["wav"]: continue
        tmp = out / "voice" / f"{s['id']}_48k.wav"
        sh(["ffmpeg", "-y", "-loglevel", "error", "-i", s["wav"], "-ac", "1", "-ar", SR, tmp])
        with wave.open(str(tmp)) as w:
            a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        i0 = int(s["voice_at"] * SR); i1 = min(n, i0 + len(a)); v[i0:i1] += a[: i1 - i0]
    p = out / "voice_track.wav"
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(v, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def mix_stage(voice, music, sfx, total, out, spec):
    mlevel = float(spec.get("music", {}).get("level_db", -17))
    graph = (
        "[0:a]aformat=channel_layouts=mono,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,"
        "equalizer=f=3500:t=q:w=1:g=2,asplit=2[v][key];"
        f"[1:a]volume={mlevel}dB,aformat=channel_layouts=stereo[m];"
        "[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=30:release=450[md];"
        "[2:a]aformat=channel_layouts=mono[s];"
        "[v][md][s]amix=inputs=3:normalize=0:weights=1 1 1,aformat=channel_layouts=stereo,"
        "loudnorm=I=-14:TP=-1.0:LRA=9[out]")
    p = out / "mix.wav"
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", voice, "-i", music, "-i", sfx, "-filter_complex", graph, "-map", "[out]",
        "-ar", SR, "-t", f"{total:.2f}", p])
    return p


# ---------------- 6. master + QA ----------------
def master(video, mix, out, spec, tl, total, report):
    name = spec.get("output_name", "video"); mp4 = out / f"{name}.mp4"
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", mix, "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest",
        "-movflags", "+faststart", mp4])
    poster = out / f"{name}_poster.jpg"
    pt = spec.get("poster_at", tl[0]["start"] + tl[0]["dur"] * 0.8)
    sh(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{pt:.2f}", "-i", mp4, "-frames:v", "1", "-q:v", "2", poster])
    # contact sheet: the middle of every scene
    sheet = out / "contact_sheet.jpg"; mids = [s["start"] + s["dur"] * 0.62 for s in tl]
    stills = []
    for k, m in enumerate(mids):
        f = out / f"_still{k:02d}.jpg"; sh(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{m:.2f}", "-i", mp4, "-frames:v", "1", "-vf", "scale=640:-1", f]); stills.append(f)
    cols = 3; rows = (len(stills) + cols - 1) // cols
    sh(["ffmpeg", "-y", "-loglevel", "error", *sum([["-i", s] for s in stills], []), "-filter_complex",
        "".join(f"[{i}:v]" for i in range(len(stills))) + f"xstack=inputs={len(stills)}:layout=" +
        "|".join(f"{(i % cols) * 640}_{(i // cols) * 360}" for i in range(len(stills))) + f":fill=black[o]" if len(stills) > 1 else "null",
        "-map", "[o]", sheet] if len(stills) > 1 else ["cp", stills[0], sheet])
    for s in stills: s.unlink()
    loud = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", loud); TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", loud)
    qa = {"video": str(mp4), "seconds": round(total, 1), "integrated_lufs": float(I[-1]) if I else None,
          "true_peak_dbfs": float(TP[-1]) if TP else None, "narration_wer_by_scene": report,
          "max_wer": float(max([r["wer"] for r in report] or [0])), "contact_sheet": str(sheet), "poster": str(poster)}
    qa["checks"] = {
        "loudness -14±1 LUFS": qa["integrated_lufs"] is not None and abs(qa["integrated_lufs"] + 14) <= 1,
        "true peak <= -1 dBFS": qa["true_peak_dbfs"] is not None and qa["true_peak_dbfs"] <= -0.9,
        "narration intelligible (WER <= 8% per scene)": qa["max_wer"] <= 0.08,
    }
    qa["checks"] = {k: bool(v) for k, v in qa["checks"].items()}
    (out / "qa.json").write_text(json.dumps(qa, ensure_ascii=False, indent=1))
    return qa


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("comp"); ap.add_argument("out")
    ap.add_argument("--force", action="store_true"); ap.add_argument("--skip-music", action="store_true")
    ap.add_argument("--only", choices=["frames", "audio"])
    ap.add_argument("--validate", action="store_true", help="voice + stills at 3 points per scene + layout checks; no full render")
    a = ap.parse_args()
    comp, out = Path(a.comp).resolve(), Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True)
    spec = yaml.safe_load((comp / "script.yaml").read_text(encoding="utf-8"))
    # writing gate first: it costs nothing and a script that fails it must not be voiced or rendered
    findings = writing_check(comp, spec)
    if findings:
        for f in findings: print(f"writing: {f['where']}: [{f['rule']}] \"{f['match']}\": {f['why']}")
        sys.exit(f"writing gate failed: {len(findings)} finding(s). Rewrite per standards/WRITING.md, then re-run.")
    tl, total, report = voice_stage(spec, out, a.force)
    (out / "timeline.json").write_text(json.dumps({"total": total, "scenes": tl}, ensure_ascii=False, indent=1))
    print(json.dumps({"total": round(total, 1), "wer": report}, ensure_ascii=False)[:600])
    if a.validate:
        print(json.dumps(validate_stage(comp, out, tl, total, spec, report), ensure_ascii=False, indent=1)); return
    video = out / "video.mp4"
    if a.only != "audio":
        video, events = frames_stage(comp, out, tl, total, spec)
    else:
        events = json.loads((out / "events.json").read_text())
    if a.only == "frames": return
    music = (out / "music.wav") if a.skip_music and (out / "music.wav").exists() else music_stage(spec, out, total, a.force)
    mix = mix_stage(voice_track(tl, total, out), music, sfx_stage(events, total, out, spec), total, out, spec)
    print(json.dumps(master(video, mix, out, spec, tl, total, report), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
