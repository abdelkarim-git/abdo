---
name: demo-video-producer
description: Use when Abdo wants a product demo, proof-of-concept walkthrough, explainer, pitch or ad video (HQ recruitment tracker, Pyraviu, Quran app, any client), from script to narrated, scored, captioned MP4 he can send without a meeting.
---

# Demo video producer

Produces videos to the standard in `$WB_REPO/pipelines/motion/STANDARD.md` (restore the workbench first with the ai-workbench skill). Abdo judged the first pipeline's output (robotic voice, bullet slides, 1990s whooshes, thin script) as the floor, not the bar. Every video goes through three gated stages with SMART exit criteria. Never start a stage before the previous one passes: cheap checks first, expensive renders last.

## 1. Plan, then verify the plan
- Brief: one audience, the one decision you want from them, at most 3 pains in their words. Ask Abdo only for what's missing (real screenshots or a screen recording, real numbers).
- Script: hook → stakes → pain → reveal → proofs (show, don't tell) → result → one low-risk ask. Concrete and sensory, never generic ("seamless", "revolutionary"). 2.0-2.5 words/second; 45-75 s for a decision-maker, 15-30 s for an ad.
- Storyboard table: scene, single idea, narration, on-screen action, the spoken word each motion lands on.
- Budget: frames × 0.12 s + music at ~21× real time. State the delivery time.
- Verify: adversarial reread or a fresh sub-agent against the rubric in STANDARD.md; revise before building.

## 2. Validate with samples and screenshots
- Build `comp.html` with the motion kit (`pipelines/motion/lib/`; copy `pipelines/motion/examples/hiring_tracker/` as the template) and `script.yaml`.
- `wb motion COMP OUT --validate`: per-scene narration with word-error check, stills at 25/60/92% of every scene, layout scan, JS errors.
- Look at every contact sheet. List each fault (overlap, clipped text, empty frames, motion off the word, weak contrast), fix, re-validate. Pass = WER ≤ 8% per scene, 0 errors, 0 layout issues, every still acceptable. Three failed rounds means the plan is wrong: back to stage 1.

## 3. Execute and QA
- `wb motion COMP OUT` in the background (timeout ≥ 2× estimate). Stages are cached: `--only audio` or `--skip-music` to redo just a part.
- Pass = `qa.json` checks all true (−14 ± 1 LUFS, true peak ≤ −1 dBFS, WER ≤ 8%), duration within ±10% of plan, final contact sheet looked at.
- Deliver MP4, poster, and a covering message draft for Abdo to send (never send it yourself). Offer a 9:16 cut for social.

## Rules
- Voice: Kokoro for English (`af_heart`, `am_michael`, `bf_emma`). Arabic: best proven neural voice; tell Abdo if it falls short. Never synthesize Qur'anic recitation.
- Sound: MusicGen score ducked under the voice; UI sounds only on real on-screen actions; no decorative whooshes.
- Visuals: real product UI over bullet slides; large type; one accent colour; motion lands on the spoken word.
- Honesty: label sample products and sample data on screen; real client numbers only from Abdo or the source system.
- The old `wb explain` and `wb demo` audio are below this bar; use them only for internal drafts or (for `wb demo`) the 3D visuals.
