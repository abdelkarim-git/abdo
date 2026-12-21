# Video quality standard

Abdo reviewed the first pipeline videos on 2026-12-21: the voice was unnatural, the slides weak, the sound effects "1990s", the script lacking. Those videos are the floor, not the bar. Every video now follows three gated stages. Each stage has SMART exit criteria, and the next stage does not start until they pass. The point is to spend cheap effort (planning, samples, stills) before expensive effort (full renders, music generation), and to catch faults while they cost seconds to fix.

## Stage 1 · Plan (and verify the plan)

| | Exit criteria |
|---|---|
| **Specific** | One audience, one decision you want from them, at most 3 pains in their words. A storyboard table: scene id, the single idea, narration, what is on screen, the anchor word that triggers each motion. |
| **Measurable** | Narration 2.0-2.5 words/second. Length: 45-75 s for a decision-maker, 15-30 s for an ad. Every number on screen is real or labelled "sample". |
| **Achievable** | Every asset exists (real screenshots, logo, data) or the plan says how it is made. Render budget written down: frames × 0.12 s plus music at ~21× real time (MusicGen medium). |
| **Relevant** | Every scene maps to a pain, a proof, or the ask. Cut any scene that doesn't. Structure: hook → stakes → pain → reveal → proofs → result → ask. |
| **Time-bound** | Plan done in ≤15 minutes of work. Delivery time stated before rendering. |

**Verify the plan:** read the script aloud-speed against the rubric below, and get a fresh-eyes critique (a sub-agent or a deliberate adversarial reread): is the hook specific? Would the audience recognise their own pain? Does each proof show (not tell)? Is the ask a single, low-risk next step? Revise before Stage 2.

## Stage 2 · Validate (samples and screenshots)

Command: `wb motion COMP OUT --validate` (narration only, no music, no full render).

| | Exit criteria |
|---|---|
| **Specific** | Voice sample for every scene; stills at 25%, 60% and 92% of every scene; automatic layout scan. |
| **Measurable** | Word error rate ≤ 8% per scene (speech recognition hears the script as written). 0 JS errors. 0 layout issues (text off-screen or clipped), except deliberate entrances. 0 empty frames 0.4 s into any scene. Every contact-sheet still looked at, with each fault listed and fixed. |
| **Achievable** | Costs ≤ 5% of the full render (about 1 minute for a 60 s video). |
| **Relevant** | Checks what viewers notice first: legible text, nothing overlapping, motion landing on the spoken word, captions matching the script. |
| **Time-bound** | ≤ 3 validate rounds. Still failing after 3 means the plan is wrong: go back to Stage 1. |

Lessons from the reference run: give composition classes their own names (a chart `.bar` inherited the window title-bar style and rendered as empty boxes); in every still, check that each chart, counter and list shows real values, not placeholders.

Music: generate a 10 s sample of the brief first when the style is new; listen-check the waveform is not clipped or silent.

## Stage 3 · Execute (full render, then QA)

Command: `wb motion COMP OUT` (frames, music, sound design, mix, master, QA report).

| | Exit criteria |
|---|---|
| **Specific** | 1920×1080, 30 fps H.264 + AAC 256k, poster frame, contact sheet, `qa.json`. |
| **Measurable** | Integrated loudness −14 ± 1 LUFS, true peak ≤ −1 dBFS, max scene WER ≤ 8%, duration within ±10% of the plan, all QA checks true. |
| **Achievable** | Runs in the background with a timeout of at least 2× the estimate; stages are cached so a fix re-runs only what changed (`--only audio`, `--skip-music`). |
| **Relevant** | Final contact sheet, plus a still every 2 s around scene changes, looked at once more before delivery. |
| **Time-bound** | Delivered by the time stated in the plan, or a one-line note on what slipped. |

## Rubric (minimum bar)

- **Voice:** Kokoro `af_heart`/`am_michael`/`bf_emma` for English, never the robotic fallback. Arabic: best available neural voice; flag it to Abdo if it falls short. Natural pauses between scenes (0.5-0.9 s).
- **Script:** concrete, specific, sensory ("a CV waits nine days in someone's inbox"), no generic claims ("revolutionary", "seamless"). One idea per scene. Ends on one clear ask.
- **Visuals:** real product UI (or a faithful recreation) over bullet slides. Motion lands on the spoken word. Generous whitespace, large type (≥ 64 px for headlines at 1080p), one accent colour, consistent margins. No clip-art, no stock icons as decoration.
- **Sound:** a composed music bed under everything, ducked under the voice; UI sounds only where something happens on screen (a click, a drop), quiet and short. No whooshes, risers or "swooshes" as decoration.
- **Captions:** script words (never speech-recognition spelling), short phrases, current word highlighted, never covering key UI.
- **Honesty:** sample products and sample data are labelled on screen. Real client numbers only from Abdo or the source system.
