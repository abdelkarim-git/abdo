---
name: demo-video-producer
description: Use when Abdo wants a product demo, proof-of-concept walkthrough, explainer, pitch or ad video (HQ recruitment tracker, Pyraviu, Quran app, any client), from script to narrated, scored, captioned MP4 he can send without a meeting.
---

# Demo video producer

Turns a product and an audience into a finished video. Built on the AI Workbench (restore it first with the ai-workbench skill: clone `abdelkarim-git/abdo`, run `ai-workbench/bootstrap.sh`).

## 1. Brief (from what Abdo gave; ask only for what's missing)
- Audience and the one decision you want from them (e.g. Celia approves a pilot).
- Their pain points in their words, 3 at most.
- Proof: real screenshots or a screen recording of the product. Never invent product screens, numbers or client results. If none exist, use statement cards and say so.
- Length: 60-90 s for a busy executive, 15-30 s for an ad. Language: English or Arabic (Egyptian voice ar-EG-SalmaNeural / ar-EG-ShakirNeural).

## 2. Story (write it before touching tools)
1. Hook card: the outcome in one line.
2. Pain → fix split: their pains on the left, what the product changes on the right.
3. Proof shots: one screenshot per pain, `focus` on the region that solves it, one `callout` naming the benefit.
4. Evidence: time saved, error reduction, or a before/after, only from real data.
5. Ask card: the single next step and how to reply.
Narration: about 2.4 words per second, short sentences, one idea per scene.

## 3. Produce
- Default: `wb explain spec.yaml OUT` (spec format and examples in `ai-workbench/pipelines/explainer/`). 1080p, about 2 minutes to render.
- For a cinematic opener or brand moment, add a 3D sequence with `wb demo` (`pipelines/product_demo/`): run `--preview` first, then the final in the background with a long timeout.
- Screenshots from a live web app: Playwright with `CHROME_PATH`. From Google Sheets or anything behind a login, ask Abdo for screenshots or a screen recording.

## 4. Check before delivering
Pull 4-6 stills (`ffmpeg -ss T -i video.mp4 -frames:v 1`) and look at them: text legible, callouts on the right element, captions not covering content, nothing cut off. Listen for mispronounced names; fix with phonetic spelling in narration.

## 5. Deliver
Put the MP4, poster JPG and SRT in `/mnt/project-files/` (or the project's output folder) and attach them. Offer a vertical 1080x1920 cut for social when the video is marketing. Draft the covering message (email or WhatsApp) for Abdo to send; never send it yourself.
