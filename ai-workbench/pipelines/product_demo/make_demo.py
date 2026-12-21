#!/usr/bin/env python3
"""Product demo video pipeline: spec.yaml -> narrated, scored, captioned 3D MP4.

Stages (each cached in OUT/, re-run skips finished stages unless --force):
  1. narration   edge-tts (neural, EN/AR) -> per-scene mp3 + word timings; fallback espeak-ng
  2. screens     Pillow renders a UI mockup per scene (Arabic shaping via raqm)
  3. blender     bpy (Blender 5, Cycles CPU) builds and renders the 3D scenes to PNG frames
  4. score       procedural music bed + transition whooshes (numpy), ducked under the voice
  5. master      ffmpeg: frames + mix -> loudness-normalised MP4 with burned captions, SRT, poster

Usage: python make_demo.py spec.yaml OUTDIR [--preview] [--force]
  --preview renders at 480x270 with 4 samples, for checking timing quickly.
"""
import argparse, asyncio, json, os, shutil, subprocess, sys, wave
from pathlib import Path

import numpy as np
import yaml

HERE = Path(__file__).resolve().parent
WB = Path(os.environ.get("WB_HOME", "/opt/wb"))
BPY = os.environ.get("WB_BPY", str(WB / "py311/bin/python"))
FPS = 24
SR = 48000


def sh(cmd, **kw):
    print("+", " ".join(map(str, cmd))[:200], flush=True)
    subprocess.run(list(map(str, cmd)), check=True, **kw)


def probe_dur(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


# ---------- 1. narration ----------
async def _edge(text, voice, mp3, rate):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    return words


def narrate(spec, out, force):
    d = out / "audio"; d.mkdir(parents=True, exist_ok=True)
    voice = spec.get("voice", "en-US-AriaNeural"); rate = spec.get("rate", "+0%")
    timeline, t = [], 0.0
    pad_in, pad_out = 0.6, 0.9
    for i, sc in enumerate(spec["scenes"]):
        mp3 = d / f"s{i:02d}.mp3"; wj = d / f"s{i:02d}.words.json"
        if force or not mp3.exists() or mp3.stat().st_size == 0:
            try:
                words = asyncio.run(_edge(sc["narration"], sc.get("voice", voice), mp3, rate))
            except Exception as e:  # offline fallback
                print("edge-tts failed, using espeak-ng:", e)
                wav = mp3.with_suffix(".wav")
                sh(["espeak-ng", "-v", "ar" if spec.get("lang") == "ar" else "en-us", "-s", "155", "-w", wav, sc["narration"]])
                sh(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, mp3]); words = []
            wj.write_text(json.dumps(words, ensure_ascii=False))
        words = json.loads(wj.read_text())
        vd = probe_dur(mp3)
        dur = max(sc.get("min_seconds", 0), pad_in + vd + pad_out)
        timeline.append({**sc, "i": i, "start": t, "dur": dur, "voice_at": t + pad_in, "voice_dur": vd,
                         "mp3": str(mp3), "words": words})
        t += dur
    return timeline, t


# ---------- 2. screens ----------
def screens(spec, timeline, out):
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    d = out / "screens"; d.mkdir(parents=True, exist_ok=True)
    brand = spec.get("brand", {}); acc = brand.get("accent", "#5B8CFF"); bg = brand.get("screen_bg", "#0E1220")
    rtl = spec.get("lang") == "ar"
    fdir = "/usr/share/fonts/truetype"
    f_bold = brand.get("font_bold") or (f"{fdir}/fonts-hosny-amiri/Amiri-Bold.ttf" if rtl else f"{fdir}/noto/NotoSans-Bold.ttf")
    f_reg = brand.get("font") or (f"{fdir}/fonts-hosny-amiri/Amiri-Regular.ttf" if rtl else f"{fdir}/noto/NotoSans-Regular.ttf")
    W, H = 1600, 1000
    kw = {"direction": "rtl", "language": "ar"} if rtl else {}
    for sc in timeline:
        p = d / f"screen{sc['i']:02d}.png"; sc["screen"] = str(p)
        if sc.get("screen_image"):  # real screenshot: letterbox onto the 16:10 screen
            from PIL import ImageOps
            src = Image.open(sc["screen_image"]).convert("RGB")
            ImageOps.pad(src, (W, H), color=bg).save(p); continue
        im = Image.new("RGB", (W, H), bg); dr = ImageDraw.Draw(im)
        # soft accent glow
        glow = Image.new("RGB", (W // 4, H // 4), bg); gd = ImageDraw.Draw(glow)
        gd.ellipse((W // 8 - 140, -60, W // 8 + 260, 220), fill=acc)
        im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(40)).resize((W, H)), 0.35); dr = ImageDraw.Draw(im)
        kw = {"direction": "rtl", "language": "ar"} if rtl else {}
        anchor_x = W - 90 if rtl else 90; anc = "ra" if rtl else "la"
        dr.rounded_rectangle((40, 30, W - 40, 100), 22, fill="#1A2033")
        for k, c in enumerate(["#FF5F57", "#FEBC2E", "#28C840"]):
            dr.ellipse((70 + k * 34, 55, 90 + k * 34, 75), fill=c)
        dr.text((W // 2, 65), spec.get("product", ""), font=ImageFont.truetype(f_reg, 30), fill="#9AA4BF", anchor="mm", **kw)
        head = sc.get("screen_title", sc.get("title", ""))
        dr.text((anchor_x, 170), head, font=ImageFont.truetype(f_bold, 78), fill="white", anchor=anc, **kw)
        items = sc.get("bullets", [])
        for j, b in enumerate(items[:4]):
            y = 330 + j * 150
            dr.rounded_rectangle((90, y, W - 90, y + 120), 26, fill="#182038", outline="#2A3558", width=2)
            cx = W - 150 if rtl else 150
            dr.ellipse((cx - 28, y + 32, cx + 28, y + 88), fill=acc)
            dr.text((cx - 110 if rtl else cx + 70, y + 60), b, font=ImageFont.truetype(f_reg, 44), fill="#E6EAF5",
                    anchor="rm" if rtl else "lm", **kw)
        if not items:  # chart-ish hero
            xs = np.linspace(120, W - 120, 12); ys = H - 160 - np.cumsum(np.abs(np.random.default_rng(sc["i"]).normal(30, 20, 12)))
            for x, y in zip(xs, ys):
                dr.rounded_rectangle((x - 30, y, x + 30, H - 140), 10, fill=acc)
        im.save(p)
    for sc in timeline:
        if rtl:  # Blender cannot shape Arabic: pre-render titles as transparent PNGs
            for key in ("title", "subtitle"):
                if not sc.get(key): continue
                f = ImageFont.truetype(f_bold, 160 if key == "title" else 110)
                ti = Image.new("RGBA", (2400, 480), (0, 0, 0, 0)); td = ImageDraw.Draw(ti)
                col = "white" if key == "title" else acc
                td.text((1200, 240), sc[key], font=f, fill=col, anchor="mm", **kw)
                tp = d / f"{key}{sc['i']:02d}.png"; ti.save(tp); sc[f"{key}_png"] = str(tp)


# ---------- 4. score ----------
def _env(n, a, r):
    e = np.ones(n); a = min(a, n // 2); r = min(r, n - a)
    e[:a] = np.linspace(0, 1, a); e[n - r:] = np.linspace(1, 0, r); return e


def score(spec, timeline, total, out):
    wav = out / "audio/mix.wav"
    n = int((total + 1.0) * SR); t = np.arange(n) / SR
    bpm = spec.get("music", {}).get("bpm", 96); beat = 60 / bpm
    # chord pad: I-V-vi-IV in the given key, soft saw stacks lowpassed by averaging
    root = 220.0 * 2 ** (spec.get("music", {}).get("semitones", 0) / 12)
    prog = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]]
    music = np.zeros(n)
    bar = 4 * beat
    for k in range(int(total / bar) + 2):
        s0 = int(k * bar * SR); s1 = min(n, int((k + 1) * bar * SR))
        if s0 >= n: break
        seg = t[s0:s1] - t[s0]
        chord = prog[k % 4]
        sig = sum(np.sin(2 * np.pi * root / 2 * 2 ** (iv / 12) * seg + 0.3 * np.sin(2 * np.pi * 0.5 * seg)) for iv in chord)
        sig += 0.5 * np.sin(2 * np.pi * root / 4 * 2 ** (chord[0] / 12) * seg)  # bass
        music[s0:s1] += sig * _env(s1 - s0, int(0.4 * SR), int(0.6 * SR)) * 0.12
    # pulse: soft kick on each beat
    kick_len = int(0.25 * SR); kt = np.arange(kick_len) / SR
    kick = np.sin(2 * np.pi * (50 + 90 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 14) * 0.35
    for b in np.arange(2 * bar, total - bar, beat):
        i0 = int(b * SR); music[i0:i0 + kick_len] += kick[: max(0, min(kick_len, n - i0))]
    music *= _env(n, int(1.5 * SR), int(2.5 * SR))
    # voice track + ducking envelope
    voice = np.zeros(n); duck = np.ones(n)
    for sc in timeline:
        tmp = out / f"audio/v{sc['i']:02d}.wav"
        sh(["ffmpeg", "-y", "-loglevel", "error", "-i", sc["mp3"], "-ac", "1", "-ar", SR, tmp])
        with wave.open(str(tmp)) as w:
            v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
        i0 = int(sc["voice_at"] * SR); i1 = min(n, i0 + len(v)); voice[i0:i1] += v[: i1 - i0]
        a0 = max(0, i0 - int(0.3 * SR)); a1 = min(n, i1 + int(0.4 * SR)); duck[a0:a1] = 0.28
    k = int(0.25 * SR); duck = np.convolve(duck, np.ones(k) / k, mode="same")
    # whoosh at each scene cut
    rng = np.random.default_rng(7); wl = int(0.9 * SR)
    for sc in timeline[1:]:
        noise = rng.normal(0, 1, wl); x = np.linspace(0, 1, wl)
        sweep = np.convolve(noise, np.ones(8) / 8, mode="same") * np.sin(np.pi * x) ** 2 * 0.08
        i0 = int((sc["start"] - 0.45) * SR); i1 = min(n, i0 + wl)
        if i0 > 0: music[i0:i1] += sweep[: i1 - i0]
    mix = voice * 0.95 + music * duck
    mix = np.stack([mix, mix], 1) / max(1.0, np.abs(mix).max() / 0.95)
    raw = out / "audio/mix_raw.wav"
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", SR, wav])
    return wav


# ---------- captions ----------
def captions(timeline, out, spec):
    def ts(x, sep=","):
        h, r = divmod(x, 3600); m, s = divmod(r, 60)
        return f"{int(h):02d}:{int(m):02d}:{int(s):02d}{sep}{int(round((s % 1) * 1000)):03d}"
    srt, cues = [], []
    for sc in timeline:
        ws = sc["words"]
        if not ws:
            cues.append((sc["voice_at"], sc["voice_at"] + sc["voice_dur"], sc["narration"])); continue
        chunk = []
        for k, w in enumerate(ws):
            chunk.append(w)
            nxt = ws[k + 1] if k + 1 < len(ws) else None
            pause = nxt is not None and nxt["t"] - (w["t"] + w["d"]) > 0.15  # edge-tts drops punctuation; pauses mark it
            if len(chunk) >= 8 or pause or w["w"].endswith((".", ",", "،", "?", "!")):
                cues.append((sc["voice_at"] + chunk[0]["t"], sc["voice_at"] + chunk[-1]["t"] + chunk[-1]["d"] + 0.15,
                             " ".join(c["w"] for c in chunk))); chunk = []
        if chunk:
            cues.append((sc["voice_at"] + chunk[0]["t"], sc["voice_at"] + chunk[-1]["t"] + chunk[-1]["d"] + 0.15,
                         " ".join(c["w"] for c in chunk)))
    cues = [(a, min(b, cues[k + 1][0] - 0.02) if k + 1 < len(cues) else b, txt) for k, (a, b, txt) in enumerate(cues)]
    for k, (a, b, txt) in enumerate(cues, 1):
        srt.append(f"{k}\n{ts(a)} --> {ts(b)}\n{txt}\n")
    p = out / "captions.srt"; p.write_text("\n".join(srt), encoding="utf-8"); return p


# ---------- main ----------
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("out")
    ap.add_argument("--preview", action="store_true"); ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    spec = yaml.safe_load(open(a.spec, encoding="utf-8")); out = Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True)
    timeline, total = narrate(spec, out, a.force)
    screens(spec, timeline, out)
    q = {"w": 480, "h": 270, "samples": 4} if a.preview else {"w": spec.get("width", 1280), "h": spec.get("height", 720), "samples": spec.get("samples", 10)}
    job = {"spec": spec, "timeline": [{k: v for k, v in s.items() if k != "words"} for s in timeline], "total": total,
           "fps": FPS, "frames_dir": str(out / ("frames_preview" if a.preview else "frames")), **q}
    (out / "job.json").write_text(json.dumps(job, ensure_ascii=False, indent=1))
    nframes = int(round(total * FPS))
    fd = Path(job["frames_dir"]); done = len(list(fd.glob("*.png"))) if fd.exists() else 0
    if a.force or done < nframes:
        sh([BPY, "-I", HERE / "blender_scene.py", out / "job.json"])
    mix = score(spec, timeline, total, out)
    srt = captions(timeline, out, spec)
    name = spec.get("output_name", "demo") + ("_preview" if a.preview else "")
    mp4 = out / f"{name}.mp4"
    font = "Amiri" if spec.get("lang") == "ar" else "Noto Sans"
    style = f"FontName={font},FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H80000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=28"
    vf = f"subtitles={srt}:force_style='{style}'" if spec.get("burn_captions", True) else "null"
    if spec.get("deliver_width") and not a.preview:  # render small, deliver bigger (CPU budget)
        vf = f"scale={spec['deliver_width']}:-2:flags=lanczos," + vf
    sh(["ffmpeg", "-y", "-loglevel", "error", "-framerate", FPS, "-i", fd / "f%05d.png", "-i", mix, "-vf", vf,
        "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-movflags", "+faststart", mp4])
    poster = out / f"{name}_poster.jpg"
    sh(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{timeline[0]['dur'] * 0.7:.2f}", "-i", mp4, "-frames:v", "1", "-q:v", "2", poster])
    print(json.dumps({"video": str(mp4), "poster": str(poster), "captions": str(srt), "seconds": round(total, 1)}))


if __name__ == "__main__":
    main()
