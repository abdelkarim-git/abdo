# Product demo pipeline

`wb demo SPEC.yaml OUTDIR [--preview] [--force]`

Produces `OUTDIR/<output_name>.mp4` (H.264 + AAC, -16 LUFS, burned captions), `captions.srt`, a poster JPG and `scene.blend` (editable in Blender).

## Spec

```yaml
output_name: tracker_demo
product: HQ Recruitment Tracker      # shown in the mock window bar
voice: en-US-AriaNeural              # `wb voices ar-` for Arabic (ar-EG-SalmaNeural, ar-EG-ShakirNeural, ar-SA-HamedNeural)
rate: "+4%"
lang: en                             # ar = RTL screens, Arabic titles rendered via Pillow
width: 1280                          # final size; --preview forces 480x270
samples: 8
burn_captions: true
brand: {accent: "#5B8CFF", accent2: "#B66BFF", background: "#05070D", screen_bg: "#0E1220"}
music: {bpm: 92, semitones: 0}       # transpose the generated score
scenes:
  - kind: intro | feature | outro
    title: Short title
    subtitle: Optional line
    screen_title: Heading on the mock screen (feature)
    bullets: ["Up to four", "items, quoted if they contain commas"]
    screen_image: path/to/real_screenshot.png   # optional: use a real product screenshot instead of the mock
    narration: What the voice says. Scene length follows the narration.
    min_seconds: 6                    # optional floor
```

## Stages and caching
narration → screens → Blender frames (resumable) → score/mix → master. Re-running skips finished narration and frames; `--force` redoes all.

Timing: ~1.3 s/frame at preview size, roughly 6-10 s/frame at 1280x720 on 4 CPU cores. A 40 s video is ~1,000 frames, so finals run in the background.
