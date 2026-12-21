---
name: demo-video-producer
description: Use when Abdo wants a product demo, proof-of-concept walkthrough, explainer, pitch or ad video (HQ recruitment tracker, Pyraviu, Quran app, any client), from script to narrated, scored, captioned MP4 he can send without a meeting.
---

# Demo video producer

Produces videos to the standard in `$WB_REPO/pipelines/motion/STANDARD.md` (restore the workbench first with the ai-workbench skill). Abdo judged the first pipeline's output (robotic voice, bullet slides, 1990s whooshes, thin script) as the floor, not the bar. Every video goes through three gated stages with SMART exit criteria. Never start a stage before the previous one passes: cheap checks first, expensive renders last.

Two further hard rules from Abdo (2026-12-21):
- **Writing:** AI writing patterns are never acceptable. Follow `$WB_REPO/standards/WRITING.md`: set the purpose, audience and register first, write in the domain's own language, run the humanizer pass (`skills/vendor/humanizer`), then `wb lint-writing`. The pipeline refuses to voice or render a script with findings.
- **References:** professional work is the floor. Pick the reference for the purpose from `$WB_REPO/standards/REFERENCES.md` and benchmark the stills and script against it. An internal tool is presented as an internal tool: plain walkthrough, no pitch, real product footage.

## 1. Plan, then verify the plan
- Brief: `purpose` (internal, business, marketing, training), audience, register, references. Ask Abdo only for what's missing (access to the real product, real numbers, his voice).
- Script structure follows the purpose (see STANDARD.md). Internal: what it is, current process, how it works with one action per sentence, status and limits, what you need from the viewer. 2.2-2.6 words/second, 8-14 words per sentence.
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
- Voice: anything sent to Celia, a client or the public uses Abdo's recorded voice, a consented clone of it, or a hired voice actor. Kokoro is for drafts and timing only. Never synthesize Qur'anic recitation.
- Sound: internal and training videos have no music under narration, only a short intro and outro bed. Marketing music fits the brand. UI sounds only on real on-screen actions; no decorative whooshes.
- Visuals: the real product captured in the browser and driven by a script, never mock-up UI in a final. Type and colour come from the product or brand. Motion lands on the spoken word.
- Honesty: label sample products and sample data on screen; real client numbers only from Abdo or the source system.
- The old `wb explain` and `wb demo` audio are below this bar; use them only for internal drafts or (for `wb demo`) the 3D visuals.
