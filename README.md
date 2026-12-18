# الأحوال

A Qur'anic self-diagnosis door for the Dīwān (القرآن | الإنسان), usable on its own.

A person says what is going on in plain words, answers questions about facts they know, and is shown the Qur'anic situation that matches: the āyah that names it, what to turn to, and what follows it. The tool never judges. The āyah names the state, and the person confirms it: «أهذا حالك؟».

## Open it

Open `ahwal/index.html` in a browser. No build, no server, no network. Nothing is stored; answers vanish when the page closes.

## What is here

| Path | What it is |
|---|---|
| `asl/ahwal.json` | The curated source: 7 doors, 36 fact questions, 35 situations (وجوه). References only, no Qur'an text. **Edit this.** |
| `adawat/bina2.py` | Build: resolves every reference against the corpus and stops if a cited wording is not in the cited āyah. |
| `adawat/tanzil/` | The Qur'an text, verbatim from Tanzil. |
| `ahwal/` | The page (`index.html`, `ahwal.js`), generated data (`bayanat.js`), fonts. |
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

Built from «الديوان — نظام الهيئة» (tokens of 18 Dec 2026): قرطاس and مداد only, Amiri for the interface, Amiri Quran for āyāt alone, underline controls with no frames, reading column of 640px, Arabic-Indic digits throughout. No red, yellow or green: those roles are reserved for grammar, time and growth, and none of them occurs here.

| Decision | Grounding |
|---|---|
| The person confirms the state («أهذا حالك؟») | `[نص]` القيامة ١٤–١٥ → `[استنباط]` the person is the witness over themselves |
| Order: state, refuge, what follows | `[استنباط]` from the athar's shape; the athar itself is `[قيد التحقيق]` |
| Answers نعم / لا / لا أدري | The Dīwān's own مثبت / منفي / غير معلوم |
| The result sits under the question that raised it | The owner's rule: case data beside the click |
| Day and night chosen by the reader | The system's interim rule, until prayer times are wired |

Not done: the slowly written basmala (static here), and switching by prayer time.

## What the stress test found

Run with the `ontology-stress-test` checks. Fixed in this version: a praised fear had no place (added خوف المقام); grief was unreachable from the grief door; root counts misled (غمم counts clouds too), so counts left the page and the review sheet now shows lemmas; several "adjacent" pairings were not adjacent and were re-slotted or relabelled.

Still open:

1. **Thin differential.** Most situations hang on one question, so the tool is closer to a guided index than a differential. The discriminating questions between neighbours (حزن / غمّ / ضيق / يأس) are the real work, and they need the owner's judgement.
2. **No plain meaning.** A reader who does not understand «ضَنكًا» or «رَانَ» gets no help. A short gloss needs a named tafsīr, not the editor's paraphrase.
3. **Only āyāt can fill a slot.** A ḥadīth or duʿāʾ as مفزع needs a slot type with its own takhrīj record.
4. **Afflictions only.** النعماء is a trial too (الفجر ١٥), and has one door at most.
5. **Applying an āyah to the reader** (e.g. الحجر ٩٧, addressed to the Prophet ﷺ) is always the reader's own step. `iqtiran` vouches for the pairing inside the text, not for the application.
6. **The inventory is adjacency, not syntax.** A root near «قلب» is not always said of the heart; each row is to be read on its āyah.
