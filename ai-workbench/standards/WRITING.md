# Writing standard (hard rule)

Set by Abdo on 2026-12-21: "AI writing structure or patterns are in no way acceptable ever." This applies to every script, caption, on-screen label, message, document and ad the workbench produces. Nothing ships that reads like generated copy.

## 1. Decide purpose, reader and register before writing

Write these three lines at the top of every brief or `script.yaml` (`purpose:`, `audience:`, `register:`) before drafting a sentence.

| Purpose | Typical reader | Register | Allowed | Not allowed |
|---|---|---|---|---|
| `internal` (internal tool walkthrough, handover, status) | a colleague or manager who will use or approve the tool | plain operational English, the way a capable colleague explains a screen | what the tool does, who does which step, what it replaced, what it does not do yet, real figures with their source | pitch, slogans, calls to action, invented brand names, "your team", claims of results without a source |
| `business` (proposal, client update, memo) | a decision-maker | concise business English: finding first, then evidence, then the decision needed | a recommendation and its cost, risk and timeline | hype, inflated significance, borrowed authority |
| `marketing` (ad, landing page, launch video) | a prospective customer | the brand's own voice, set from its brand guide or past copy | an offer and a call to action, concrete benefits | stock AI words, "not X but Y", fake urgency, claims you can't back |
| `training` (how-to, onboarding) | someone doing the task for the first time | second person, imperative, one step per sentence | numbered steps, warnings where they matter | marketing language, filler |

Arabic copy follows the same purposes. Use Modern Standard Arabic unless the brief says otherwise, and follow `arabic-interface-craft` for UI text. Islamic or turāth content follows the turāth skills (`turath-schemas`, `hadith-takhrij`).

## 2. Use the domain's own tools

- Marketing copy: the `marketing:*` skills (`brand-review`, `content-creation`), with the brand's guide or past copy as the voice reference.
- HR and OD content (HQ): `evidence-based-hr` for claims, `od-diagnosis` for framing, and the client's own terms for roles and stages.
- Every piece of English copy: a pass with `skills/vendor/humanizer` (MIT, from github.com/blader/humanizer, based on Wikipedia's "Signs of AI writing").
- Then `wb lint-writing FILE --purpose <purpose>`. The motion pipeline runs it on the narration and on-screen text during `--validate`, and any finding fails validation.

## 3. Patterns that never ship

From the humanizer catalogue. These are the ones that showed up in our own drafts:

1. "Not X, but Y" contrasts, including a denial in one sentence and the correction in the next ("Teams don't lose candidates to competitors. They lose them to silence.").
2. Dramatised metaphors for ordinary problems ("three quiet leaks", "lost to silence").
3. Fragment pairs and one-line closers ("No emails. No chasing.", "That's the real win.").
4. Forced triads ("every role, every candidate, and every conversation").
5. Tools acting on their own ("the report builds itself").
6. Stock AI words: crucial, seamless, robust, leverage, unlock, elevate, transform, delve, landscape, testament.
7. Pitch language in internal or business pieces ("let's run a pilot", "if it doesn't save your team time").
8. Dashes as connectors, exclamation marks, rhetorical-question hooks, -ing glosses ("..., highlighting strong growth").

## 4. Checks (part of the Plan and Validate gates)

- **Plan:** purpose, audience and register are written down. Every claim has a source or is labelled as sample data.
- **Validate:** `writing-lint` returns 0 findings. Then read the script aloud once: if a sentence sounds like an advert or a LinkedIn post and the purpose isn't `marketing`, rewrite it. A clean lint is necessary but not sufficient.
- **Execute:** captions and on-screen text match the approved script word for word.
