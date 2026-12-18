# الأحوال

A Qur'anic self-diagnosis door for the Dīwān (القرآن | الإنسان), usable on its own.

A person says what is going on in plain words, answers questions about facts they know, and is shown the Qur'anic situation that matches: the āyah that names it, what to turn to, and what follows it. The tool never judges. The āyah names the state, and the person confirms it: «أهذا حالك؟».

## Open it

Open `ahwal/index.html` in a browser. No build, no server, no network, nothing stored.

The reader picks a word from the Qur'an's own words, listed by root: all 1,651 roots, 50,268 words. Each root opens on its occurrences ordered by grammatical relation: what is forbidden (لا الناهية), what is negated, what is commanded, what sits in a condition, and plain statement. Nothing in this view is the editor's selection: roots and lemmas come from the Quranic Arabic Corpus morphology, the classes from its particle and verb tags, the text from Tanzil. The classes are found by adjacency (a prohibition or negation particle within a few words before the word), not by full parsing, so each row is to be read on its āyah.

A second filter narrows a class by what attaches to the word: «إلّا» (exception or restriction, 2,949 occurrences), the فاء of a conditional's answer (1,627), and a causal particle or لام التعليل (1,405). The particle is underlined in the āyah.

The Dīwān's own root data is wired in from `adawat/diwan/` (`judhur-quran.js`, `tarakib-quran.js`, copied unchanged from Drive): each root page shows its أصل المعنى (1,522 roots have one) and its constructions. Roots are matched by spelling with hamza seats unified. Thirteen corpus roots have no counterpart there (أدم، أون، مرو، ندي، رمض، طمأن، هلم، برزخ، سبأ، هاء، نمرق، زرب، قرش), and eighteen roots have different counts in the two sources (e.g. أنس 338 here, 97 in the Dīwān); the page shows the corpus count.

Each verse is shown as the clause that holds the word, then the clause after it, cut at the muṣḥaf's own pause marks (صلى، قلى، ج، م; 2,600 āyāt have at least one). Tapping it opens the whole āyah with its neighbours. «خوطب به» filters to verbs addressed to "you" (4,593 words). Each word page lists up to six words that share its āyāt most closely («يقترن به», at least three shared āyāt). The list leads with the commonest word of each root, and the search field finds any Qur'anic form of it, using the forms in the Dīwān's `judhur-quran.js`. The page reopens on the last word and tab.

`adawat/alfaz.py` builds this index into `ahwal/alfaz.js`. The earlier questionnaire is parked at `ahwal/as2ila.html`; its curated situations are in `asl/ahwal.json` and are not yet linked from the root pages.

## What is here

| Path | What it is |
|---|---|
| `asl/ahwal.json` | The curated source: 7 doors, 36 fact questions, 35 situations (وجوه). References only, no Qur'an text. **Edit this.** |
| `adawat/bina2.py` | Build: resolves every reference against the corpus and stops if a cited wording is not in the cited āyah. |
| `adawat/tanzil/` | The Qur'an text, verbatim from Tanzil. |
| `ahwal/` | The page (`index.html`, `ahwal.js`), generated data (`bayanat.js`), the written basmala and ḥamd (`khatt.js`), prayer times (`mawaqit.js`), fonts. |
| `adawat/khatt.py` | Generates `khatt.js` from Amiri. |
| `jard/مراجعة الوجوه.md` | Review sheet: every situation with its resolved āyāt, conditions, source kind and root counts. **Review this.** |
| `jard/القلب والفؤاد.md`, `الصدر.md`, `النفس.md` | Exhaustive inventory of every heart, chest and soul word in the Qur'an with the state roots near it. |
| `jard/الإنسان.md` | Every āyah that mentions الإنسان, with the āyah after it. |

Rebuild after editing the source:

```
python3 adawat/bina2.py --mudawwana /path/to/quran-morphology.txt
```

The corpus file is the Quranic Arabic Corpus morphology v0.4 (University of Leeds, GPL) in the Arabic-script fork by mustafa0x. It ships with the `quran-corpus-grounding` skill and is not copied into this repo.

## How a situation is built

Each وجه has conditions on fact questions, then three slots taken from the athar's own shape («عجبتُ لمن… كيف لا يفزع إلى… فإني سمعت الله يقول بعقبها»):

- **الحال في القرآن**: the āyah that names the state.
- **المفزع**: what the Qur'an directs to.
- **ما يعقبها**: what the text says next.

Every وجه carries one of three source kinds, shown to the reader:

| Kind | Meaning | Count |
|---|---|---|
| `athar` | The pairing comes from the report attributed to Jaʿfar al-Ṣādiq. Not yet checked against a printed الخصال. | 4 |
| `iqtiran` | The slots sit in one āyah or one passage of consecutive āyāt. The pairing is the text's own. | 20 |
| `istinbat` | The editor joined āyāt from different places. Awaits review. | 11 |

An empty slot is shown as empty («لم يُقيَّد بعد»), never filled to complete the pattern.

## Rules the tool keeps

- Questions ask about facts and about the content of what the person finds, never about its origin. Where an origin is named (e.g. الشيطان in البقرة ٢٦٨), the āyah names it, not the tool.
- Situations are not exclusive. Several can show at once, unranked.
- A condition answered «لا أدري» shows nothing and says so. A denied condition hides the situation.
- Where the āyah itself sets a condition, the engine enforces it: آل عمران ١٣٥ promises forgiveness to those who «لم يصرّوا», so «ظلم النفس» shows only when the person is not persisting.
- حقّ الناس never shows a promise of forgiveness; the right stays until it is returned or waived.

## Qur'an text

Tanzil Quran Text (Uthmani, version 1.1), Ḥafṣ ʿan ʿĀṣim, with pause marks, from [tanzil.net](https://tanzil.net) (Tanzil Project, CC BY 3.0). The verbatim file with its copyright block is at `adawat/tanzil/quran-uthmani.txt`; the page credits and links Tanzil wherever the text appears.

The build aligns Tanzil's words with the corpus's words so that an excerpt can be cut at a word boundary without retyping anything. 6,230 of 6,236 āyāt align word for word. The other six divide a word differently in the two sources (e.g. «بعد ما» / «بعدما» in البقرة ١٨١) and fall back to the corpus's wording in the inventories; none of them is cited by a situation.

## Design

Built from «الديوان — نظام الهيئة» (18 Dec 2026) and audited against the DIWAN Visual Spec and أصول القرارات. The law there is that every visual decision carries a basis, and what has none is not built.

### أصول هذا الباب

| القرار | الأصل | الوسم |
|---|---|---|
| تُفتح الصفحة بكتابة البسملة على مهل، النقطة أولًا ثم الباء ثم سائرها؛ أول فتحٍ في اليوم لا يُتخطّى | المواصفة البصرية §١؛ وهيئتها هيئة `fatiha.js` في الديوان | من المواصفة |
| «ختم»: يُكتب الحمد ثم يجتمع في نقطة، وتُمحى الأجوبة | المواصفة §١ (يونس ١٠) | من المواصفة؛ ومحو الأجوبة عنده `[استنباط]` |
| لا لون غير القرطاس والمداد | نظام الهيئة: الأحمر للنحو، والأصفر للوقت، والأخضر للنماء، وليس في الباب واحدٌ منها | من النظام |
| الصفحة نهارٌ من الفجر إلى المغرب وليلٌ بعده، بلا زرّ، بمواقيت القاهرة | المواصفة §٣ (البقرة ١٨٧)؛ والحساب منقول من `mawaqit.js` | من المواصفة |
| تحت عنوان كل صفحة خطٌّ مبسوط ونقطةٌ تحته | المواصفة §٧: «لكل صفحةٍ خطّ باء»؛ §٢: «الباء ألف مبسوطة» | من المواصفة. موضع النقطة تحت وسطه كنقطة الباء `[استنباط]`؛ المواصفة تجعلها «الآن» على خط اليوم، وليس هنا خط يوم |
| نقطة مدادٍ في الهامش لكل سؤالٍ أُجيب | المواصفة §٢: «فعلٌ مشهود واحد = نقطة مداد» | `[استنباط]`: عدُّ الجواب فعلًا مشهودًا منّي |
| يبدأ كل وجهٍ بنقطةٍ يمتدّ منها خطّ، ثم يُكتب نصّه من يمينه، مرةً واحدة | المواصفة §٦: «الأشكال تُبنى من النقطة إلى الألف إلى الشكل، مرةً واحدة»؛ §٧: «لكل شكلٍ نقطة مركز» | من المواصفة؛ وكتابة النص بالكشف من اليمين `[استنباط]` |
| لا زاوية مستديرة ولا أيقونة ولا إطار؛ الأفعال كلمةٌ تحتها خطّ | المواصفة §٢؛ نظام الهيئة «الرسم» | من المواصفة |
| البياض يفصل بين الأسئلة، لا الخطوط | المواصفة §٤: «much empty paper» | من المواصفة |
| الترتيب: الحال، فالمفزع، فما يعقبها | هيئة أثر «عجبتُ لمن… كيف لا يفزع إلى… بعقبها» | `[استنباط]`، والأثر نفسه `[قيد التحقيق]` |
| صاحب الحال هو الذي يؤكّد: «أهذا حالك؟» | «بَلِ ٱلْإِنسَٰنُ عَلَىٰ نَفْسِهِۦ بَصِيرَةٌ» (القيامة ١٤) | `[نص]` ← `[استنباط]` |
| الأجوبة: نعم، لا، لا أدري | مثبت / منفي / غير معلوم في أصول الجانب الإنساني (المجلد الأول) | من الديوان |
| ما ظهر بجوابٍ يُوضع تحت سؤاله | أصل صاحب الديوان: المعطيات بجوار موضع إدخالها | من أصوله |
| اسم «الأبواب» للمداخل | اصطلاح الديوان (أبواب الفتوحات، `button.bab`) | `[قيد التحقيق]`: لم أجد له نصًّا بعينه |

كل ما وُسم `[استنباط]` موقوفٌ على إقرار صاحب الديوان.

### Not built, and why

- **Ink density and feathering (§4).** The Dīwān's own ink treatment lives in its `app.js`, which I could not fetch intact; I left the text plain rather than approximate it.
- **Tense as ink density (§4).** Awaits the owner's approval in the system itself.
- **The five prayer-time palettes.** Awaiting their texts in the system; the two interim palettes are used.
- **The basmala outlines** are generated from Amiri by `adawat/khatt.py`, in the same data shape as the Dīwān's `khatt.js`. On merge, the Dīwān's file replaces it.

## What the stress test found

Run with the `ontology-stress-test` checks. Fixed in this version: a praised fear had no place (added خوف المقام); grief was unreachable from the grief door; root counts misled (غمم counts clouds too), so counts left the page and the review sheet now shows lemmas; several "adjacent" pairings were not adjacent and were re-slotted or relabelled.

Still open:

1. **Thin differential.** Most situations hang on one question, so the tool is closer to a guided index than a differential. The discriminating questions between neighbours (حزن / غمّ / ضيق / يأس) are the real work, and they need the owner's judgement.
2. **No plain meaning.** A reader who does not understand «ضَنكًا» or «رَانَ» gets no help. A short gloss needs a named tafsīr, not the editor's paraphrase.
3. **Only āyāt can fill a slot.** A ḥadīth or duʿāʾ as مفزع needs a slot type with its own takhrīj record.
4. **Afflictions only.** النعماء is a trial too (الفجر ١٥), and has one door at most.
5. **Applying an āyah to the reader** (e.g. الحجر ٩٧, addressed to the Prophet ﷺ) is always the reader's own step. `iqtiran` vouches for the pairing inside the text, not for the application.
6. **The inventory is adjacency, not syntax.** A root near «قلب» is not always said of the heart; each row is to be read on its āyah.
