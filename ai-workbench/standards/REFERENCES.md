# Reference set: what "professional" means here

Set after Abdo's review on 2026-12-21: generated output that is merely good is the floor. Nothing may be mistakable for generic AI content or hobbyist work. Every video, deck or page is benchmarked against the references for its purpose below, in the Plan stage (pick the reference) and again in the Validate stage (compare stills and script side by side).

References are real, published work by companies known for craft. Links were checked on 2026-12-21, and the measurements come from their published transcripts.

## 1. Internal tool walkthrough / how-to (purpose: `internal`, `training`)

| Reference | Length | What to match |
|---|---|---|
| Apple Support, [How to use Stage Manager on your Mac](https://www.youtube.com/watch?v=B7t_BCmY-lg) | 1:52 | Every sentence names the action on screen at that moment ("click Control Center in the top-right corner"). There is no music under the narration, only a short sting at the end. It shows the real interface with zooms on the area being used. The voice is calm and neutral. |
| Apple Support, [How to back up your Mac with Time Machine](https://www.youtube.com/watch?v=A74Q5_YHvHU) | 3:24 | The steps come in the order a user does them. Conditions are stated plainly ("if you're using..."). Nothing is added for drama. |
| Linear, [Daily workflows and task management in Linear](https://www.youtube.com/watch?v=7oN7aFzfIvQ) | 3:09 | It follows a real working day through real product screens. Recommendations are framed as "here's what we recommend". |
| Linear, [Project planning and tracking progress in Linear](https://www.youtube.com/watch?v=JLpDL7x50hA) | 2:55 | It is told in the first person by someone who uses the tool ("I can convert bullets directly into issues"). It shows how the tool fits the team's existing habits (Slack, GitHub). |
| Notion, [Creating a database](https://www.youtube.com/watch?v=O8qdvSxDYNY) | 2:32 | A conversational first-person opening ("in this video I'll show you...") on real screens, with one example used all the way through (a content calendar). |

Measured from the transcripts: about 2.4 to 2.6 spoken words per second, 8 to 14 words per sentence, and one on-screen action per sentence. All of them use **footage of the real product**. None of them uses mock-ups.

Even the references slip ("collaborate seamlessly", "empower your team"). Our writing lint is stricter than they are, on purpose.

## 2. Launch and marketing video (purpose: `marketing`, e.g. Pyraviu)

| Reference | Length | What to match |
|---|---|---|
| Linear, [Introducing the new Linear](https://www.youtube.com/watch?v=cqUgMrqNsog) | 0:54 | Restrained type and motion built on the brand's own UI. Every shot shows the product. |
| Figma, [All the launches at Config 2025](https://www.youtube.com/watch?v=NHodnYFUT_I) | 1:22 | Fast cuts between real features, each with a label, and music that sets the pace. |
| Stripe, [Stripe Sessions 2026 keynote in 12 minutes](https://www.youtube.com/watch?v=8F4XyWYqZi8) | 11:54 | Business register on stage. Claims come with figures and named customers. |

## 3. Voice

- Floor: the Apple Support narration. It is a human voice actor: neutral, unhurried, with no upward inflection and no "announcer" energy.
- Decision (Abdo, 2026-12-22): narration uses a synthetic voice. Voice cloning is set aside; the tools stay in the registry if he asks again.
- English: Kokoro `af_heart` (the voice in the validated walkthrough). Alternatives in the same engine: `am_michael`, `bm_george`.
- Arabic: edge-tts `ar-EG-SalmaNeural` (Egyptian and MSA), checked with Whisper on every run.
- Pacing and delivery still follow the Apple Support floor: 2.2-2.6 words per second, natural pauses, no announcer energy.
- Never synthesize Qur'anic recitation.

## 4. Visuals

- Internal and training videos use the **real product**, captured in a browser and driven by a script: clicks, typing, scrolling and zooms on the area being used. Mock-up UI is for storyboards only.
- Type and colour come from the product or brand, never from the pipeline's default theme.
- Motion supports the action (zoom to where the click happens, highlight what changed). No decorative entrances.

## 5. Sound

- Internal and training: no music under narration. Use a short intro and outro bed only, plus real UI sounds where they help.
- Marketing: music chosen or scored to the brand, with the cut timed to the beat.
- Loudness −14 LUFS integrated, true peak ≤ −1 dBFS (unchanged).

## How the references are used in the gates

- **Plan:** name one or two references from this file in `script.yaml` (`references:`). Then state the target words per second, the sentence length and the footage source.
- **Validate:** put stills of our draft next to the reference video at matching moments. The draft passes only if, shown without labels, it could pass for the reference team's work. Any gap is listed and fixed before Execute.
- **Execute:** the final QA repeats the side-by-side check on the finished file.
