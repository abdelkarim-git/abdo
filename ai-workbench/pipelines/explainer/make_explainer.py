#!/usr/bin/env python3
"""Explainer / walkthrough video: screenshots + cards + narration -> 1080p MP4 with smooth zooms and callouts.

Fast (pure 2D, ~real-time on 4 cores), so it suits product walkthroughs, proof-of-concept demos and
pain-point -> solution stories built from real screenshots. Shares narration, score and captions with
the 3D product_demo pipeline.

Usage: python make_explainer.py spec.yaml OUTDIR

Scene kinds:
  card:  big statement on a branded background (title, subtitle, optional bullets, optional "tag" chip)
  shot:  a screenshot (image: path) with camera moves and callouts:
           focus: [x, y, w, h]      region (0-1 fractions) to zoom into over the scene
           callouts: [{box: [x,y,w,h], text: "...", at: 0.3}]   highlight boxes appearing at fraction of scene
  split: pain vs fix (left: {title, bullets}, right: {title, bullets})
"""
import argparse, json, os, subprocess, sys
from pathlib import Path

import numpy as np
import yaml
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "product_demo"))
from make_demo import narrate, score, captions, sh  # noqa: E402

FPS = 30
FD = "/usr/share/fonts/truetype"


def fonts(spec):
    rtl = spec.get("lang") == "ar"
    b = spec.get("brand", {})
    bold = b.get("font_bold") or (f"{FD}/fonts-hosny-amiri/Amiri-Bold.ttf" if rtl else f"{FD}/noto/NotoSans-Bold.ttf")
    reg = b.get("font") or (f"{FD}/fonts-hosny-amiri/Amiri-Regular.ttf" if rtl else f"{FD}/noto/NotoSans-Regular.ttf")
    kw = {"direction": "rtl", "language": "ar"} if rtl else {}
    return (lambda s: ImageFont.truetype(bold, s)), (lambda s: ImageFont.truetype(reg, s)), kw, rtl


def ease(x):
    x = min(1, max(0, x)); return x * x * (3 - 2 * x)


def background(W, H, brand):
    bg = brand.get("background", "#0B1020"); acc = brand.get("accent", "#5B8CFF"); acc2 = brand.get("accent2", "#B66BFF")
    im = Image.new("RGB", (W // 8, H // 8), bg); d = ImageDraw.Draw(im)
    d.ellipse((-W // 40, -H // 30, W // 14, H // 12), fill=acc); d.ellipse((W // 12, H // 14, W // 7, H // 6), fill=acc2)
    return Image.blend(Image.new("RGB", im.size, bg), im.filter(ImageFilter.GaussianBlur(18)), 0.45).resize((W, H), Image.BICUBIC)


def wrap(text, font, width, draw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + ([cur] if cur else [])


def render_card(sc, spec, W, H, BG):
    B, R, kw, rtl = fonts(spec); acc = spec.get("brand", {}).get("accent", "#5B8CFF")
    im = BG.copy(); d = ImageDraw.Draw(im); x = W - 160 if rtl else 160; anc = "ra" if rtl else "la"
    y = H * 0.30
    if sc.get("tag"):
        f = B(34); tw = d.textlength(sc["tag"], font=f)
        x0 = x - tw - 48 if rtl else x
        d.rounded_rectangle((x0, y - 70, x0 + tw + 48, y - 14), 28, fill=acc); d.text((x0 + 24, y - 42), sc["tag"], font=f, fill="white", anchor="lm", **kw)
    for line in wrap(sc.get("title", ""), B(96), W - 320, d):
        d.text((x, y), line, font=B(96), fill="white", anchor=anc, **kw); y += 116
    if sc.get("subtitle"):
        y += 10
        for line in wrap(sc["subtitle"], R(46), W - 320, d):
            d.text((x, y), line, font=R(46), fill="#AFC0FF", anchor=anc, **kw); y += 62
    y += 30
    for b in sc.get("bullets", [])[:5]:
        d.ellipse((x - 18, y + 14, x - 2, y + 30) if rtl else (x, y + 14, x + 16, y + 30), fill=acc)
        d.text((x - 40 if rtl else x + 40, y), b, font=R(44), fill="#E8ECF8", anchor=anc, **kw); y += 70
    return im


def render_split(sc, spec, W, H, BG):
    B, R, kw, rtl = fonts(spec); im = BG.copy(); d = ImageDraw.Draw(im)
    cols = [(sc.get("left", {}), "#FF6B6B"), (sc.get("right", {}), "#3DDC97")]
    if rtl: cols = cols[::-1]
    for k, (c, col) in enumerate(cols):
        x0 = 110 + k * (W // 2); x1 = x0 + W // 2 - 220
        d.rounded_rectangle((x0, 150, x1, H - 240), 36, fill="#141A2E", outline=col, width=4)
        tx = x1 - 50 if rtl else x0 + 50; anc = "ra" if rtl else "la"
        d.text((tx, 220), c.get("title", ""), font=B(62), fill=col, anchor=anc, **kw)
        y = 340
        for b in c.get("bullets", [])[:5]:
            for j, line in enumerate(wrap(b, R(40), x1 - x0 - 140, d)):
                d.text((tx, y), ("• " if j == 0 and not rtl else "  ") + line, font=R(40), fill="#E8ECF8", anchor=anc, **kw); y += 54
            y += 22
    return im


def shot_frames(sc, spec, W, H, BG, n):
    """Yield frames for a screenshot scene: framed screenshot, eased zoom to focus, callouts fading in."""
    B, R, kw, rtl = fonts(spec); acc = spec.get("brand", {}).get("accent", "#5B8CFF")
    src = Image.open(sc["image"]).convert("RGB")
    # framed screenshot canvas at 2x for crisp zooms
    CW, CH = W * 2, H * 2; canvas = BG.resize((CW, CH))
    pad = 0.07; sw = int(CW * (1 - 2 * pad)); sh_ = int(sw * src.height / src.width)
    if sh_ > CH * (1 - 2 * pad): sh_ = int(CH * (1 - 2 * pad)); sw = int(sh_ * src.width / src.height)
    shot = src.resize((sw, sh_), Image.LANCZOS); ox, oy = (CW - sw) // 2, (CH - sh_) // 2
    shadow = Image.new("L", (CW, CH), 0); ImageDraw.Draw(shadow).rounded_rectangle((ox, oy + 20, ox + sw, oy + sh_ + 20), 30, fill=160)
    canvas = Image.composite(Image.new("RGB", (CW, CH), "black"), canvas, shadow.filter(ImageFilter.GaussianBlur(40)))
    mask = Image.new("L", (sw, sh_), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw, sh_), 24, fill=255)
    canvas.paste(shot, (ox, oy), mask)
    to_px = lambda b: (ox + b[0] * sw, oy + b[1] * sh_, ox + (b[0] + b[2]) * sw, oy + (b[1] + b[3]) * sh_)
    f = sc.get("focus")
    full = (0, 0, CW, CH)
    if f:
        fx0, fy0, fx1, fy1 = to_px(f); cx, cy = (fx0 + fx1) / 2, (fy0 + fy1) / 2
        zw = max(fx1 - fx0, (fy1 - fy0) * W / H) * 1.25; zw = min(zw, CW); zh = zw * H / W
        target = (cx - zw / 2, cy - zh / 2, cx + zw / 2, cy + zh / 2)
    else:
        target = (CW * 0.03, CH * 0.03, CW * 0.97, CH * 0.97)
    callouts = sc.get("callouts", [])
    for i in range(n):
        t = i / max(1, n - 1); z = ease((t - 0.08) / 0.55)
        box = [a + (b - a) * z for a, b in zip(full, target)]
        fr = canvas.copy(); d = ImageDraw.Draw(fr, "RGBA")
        for c in callouts:
            a = ease((t - c.get("at", 0.35)) / 0.08)
            if a <= 0: continue
            x0, y0, x1, y1 = to_px(c["box"])
            d.rounded_rectangle((x0 - 10, y0 - 10, x1 + 10, y1 + 10), 18, outline=acc + "%02x" % int(255 * a), width=8)
            if c.get("text"):
                fnt = B(56); tw = d.textlength(c["text"], font=fnt)
                bx = min(max(x0, 40), CW - tw - 100); by = y1 + 30 if y1 + 140 < CH else y0 - 130
                d.rounded_rectangle((bx, by, bx + tw + 60, by + 96), 24, fill=(20, 26, 46, int(235 * a)))
                d.text((bx + 30, by + 48), c["text"], font=fnt, fill=(255, 255, 255, int(255 * a)), anchor="lm", **kw)
        yield fr.crop(tuple(int(v) for v in box)).resize((W, H), Image.BICUBIC)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("out"); ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    spec = yaml.safe_load(open(a.spec, encoding="utf-8")); out = Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True)
    base = Path(a.spec).resolve().parent
    for sc in spec["scenes"]:
        if sc.get("image") and not os.path.isabs(sc["image"]): sc["image"] = str(base / sc["image"])
    W, H = spec.get("width", 1920), spec.get("height", 1080)
    timeline, total = narrate(spec, out, a.force)
    BG = background(W, H, spec.get("brand", {}))
    video = out / "video_only.mp4"
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", str(video)], stdin=subprocess.PIPE)
    prev = None
    for sc in timeline:
        n = int(round(sc["dur"] * FPS)); kind = sc.get("kind", "card")
        if kind == "shot": gen = shot_frames(sc, spec, W, H, BG, n)
        else:
            still = render_split(sc, spec, W, H, BG) if kind == "split" else render_card(sc, spec, W, H, BG)
            gen = (still for _ in range(n))
        for i, fr in enumerate(gen):
            if prev is not None and i < 10:  # 1/3 s crossfade from the previous scene's last frame
                fr = Image.blend(prev, fr, (i + 1) / 10)
            ff.stdin.write(np.asarray(fr, dtype=np.uint8).tobytes()); last = fr
        prev = last
    ff.stdin.close(); ff.wait()
    mix = score(spec, timeline, total, out); srt = captions(timeline, out, spec)
    name = spec.get("output_name", "explainer"); mp4 = out / f"{name}.mp4"
    font = "Amiri" if spec.get("lang") == "ar" else "Noto Sans"
    style = f"FontName={font},FontSize=16,PrimaryColour=&H00FFFFFF,OutlineColour=&H80000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=24"
    vf = f"subtitles={srt}:force_style='{style}'" if spec.get("burn_captions", True) else "null"
    sh(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", mix, "-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", "19",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", mp4])
    poster = out / f"{name}_poster.jpg"
    sh(["ffmpeg", "-y", "-loglevel", "error", "-ss", "1.5", "-i", mp4, "-frames:v", "1", "-q:v", "2", poster])
    print(json.dumps({"video": str(mp4), "poster": str(poster), "captions": str(srt), "seconds": round(total, 1)}))


if __name__ == "__main__":
    main()
