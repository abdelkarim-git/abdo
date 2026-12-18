# Commission: build «الأحوال» inside the Dīwān app

A working reference exists as a standalone page. Build the same tool natively in the app, on the app's own data. Do not copy the reference's shortcuts.

## What it is

The reader picks a word from the Qur'an's own words. The word opens on every verse it occurs in, ordered by grammar, so the reader sees what the Qur'an does with that word: forbids it, denies it of someone, commands it, conditions it. Nothing between the reader and the text is hand-picked. Linguistics does the finding.

## Reference

- Repo `abdelkarim-git/abdo`, branch `claude/friendly-fermat-quy3vw`.
- `ahwal/index.html`, `ahwal/fihris.js`: the page.
- `adawat/alfaz.py`: how the index is built. Read this for the rules.
- `README.md`: what is sourced from where, and what is still wrong.
- `.claude/skills/abdelkarim-design-canon/SKILL.md`: the design canon. It binds this work.

## What to build

1. **Entry.** A table of Qur'anic words by root, all 1,651 roots. Each row: the root's commonest noun (or verb), the root, the count with its unit. A field that filters by any Qur'anic form. Three views: words that sit beside قلب، صدر، نفس، فؤاد; words the Qur'an forbids someone; all.
2. **Word page.** The word, its root, its أصل المعنى from the app's data, and the words that share its verses.
3. **Grammar tabs.** نُهي عنه، نُفي، أُمر به، في شرط، خبر, each with its count.
4. **Second filter.** خوطب به (verb addressed to "you"), إلّا, جواب شرط, تعليل.
5. **Each verse** as the clause holding the word, then the clause after it, cut at the muṣḥaf's pause marks. A tap opens the whole āyah with its neighbours, in the app's own reader.
6. **No dead ends.** Every word links onward; every verse opens in context and comes back.

## Do better than the reference

- **Use real parsing.** The reference classes a verse by a particle within a few words before the word. It misfiles: «مَا كَانَ لَهُمْ أَن يَدْخُلُوهَآ إِلَّا خَآئِفِينَ» lands under خبر. Use the app's syntactic analysis, not adjacency.
- **Add فاء التعقيب and the reason clause.** «فَٱسْتَجَبْنَا لَهُۥ» after a call, and «إِنَّ ٱللَّهَ مَعَنَا» after «لَا تَحْزَنْ». The reference has neither. These are what tell the reader what to turn to and what follows.
- **Fix `tarakib-quran.js` first.** It counts 22,173 occurrences of 2,571 constructions and gives the place of only 5,458. Each construction lists six places at most, and eight sūrahs have none. The tool needs every occurrence.
- **Clean `judhur-quran.js`.** 32 meanings carry editorial square brackets, one carries a stray `</span>`, three carry verse citations in braces with Latin digits. Thirteen corpus roots have no entry (among them طمأن, filed as طمن), and eighteen roots have counts that differ from the corpus (أنس: 97 against 338).
- **Name the source of the root meanings** on the page. The file does not say where they come from.
- **Measure.** Hand-check 100 verses per grammar class and report how many are misfiled before calling it done.

## Rules

- The design canon applies in full: grey ground on the darker side, red for headings only, every colour means something, less text, no instruction captions, nothing under 14px, targets 44px, nothing scrolls sideways.
- Qur'anic text from the app's Tanzil file, never retyped. Sūrah and āyah shown with every verse.
- State the unit with every count.
- The tool never names the origin of a thought and never judges the reader. The verse speaks; the reader decides.
- Check on a real render at 390, 768 and 1360 before showing it, and report what was checked and what was not.
