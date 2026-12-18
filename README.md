# الديوان — لسان يوسف

A small executable language taken from Sūrat Yūsuf. You compose sentences about your affairs; the Dīwān keeps them in a register and computes the state of every commitment from the sentences alone.

Open `index.html` through any static server (`npm start`, then http://localhost:8000). Run the tests with `npm test`.

## The logic

1. **The structure is chosen, the wording is its mirror.** A sentence is composed choice by choice along a grammar (`js/murakkib.js`), so its structure is known by construction. Nothing is parsed. `js/sarf.js` renders the structure into Arabic.
2. **Two kinds of speech.** A *khabar* reports that something happened. The other three constructions establish a relation that later reports can change. Only a khabar changes anything.
3. **Closed and open words.** Verbs, particles and constructions are closed and come from the sūrah. Names of people and things are open and come from the user. Using a Qur'anic verb for one's own affair is the user's speech, never a reading of the āyah.
4. **State is derived, never stored.** `js/muharrik.js` is a pure function from the register to the state of each sentence. Every state names the sentence that caused it.
5. **What the wording leaves open stays open.** A موثق has no deadline in its wording, so it is never judged broken. Permission lifts a suspension and does not oblige the act.
6. **One report, several matches.** When a report matches more than one earlier sentence, the user says which it concerns before it is recorded.
7. **The register only grows.** A sentence can be retracted; it stays visible and loses its effect.

## The four constructions

| Construction | Pattern | Witness | States |
|---|---|---|---|
| الخبر | past verb, agent, objects | each verb's own āyāt | وقع |
| التعليق | لن [فعل] حتى [حدث] | 12:66, 12:80 | موقوف → ارتفع المانع → مضى; or خولف |
| الموثق | لَـ[فعل]ـنّ … إلا أن [مانع] | 12:66 | قائم → وُفّي; or سقط بالاستثناء |
| الجُعل | لِمَن [فعل] [جُعل] | 12:72 | مبذول → استُحقّ → أُدّي |

The behaviour given to each construction is the writer's derivation from its plain form, not tafsīr.

## Sources

- Qur'anic text: Tanzil Project, Uthmani text v1.1 (https://tanzil.net), Ḥafṣ ʿan ʿĀṣim, unchanged; CC BY 3.0. The Tanzil notice is kept inside `data/yusuf.json`.
- Roots and lemmas: Quranic Arabic Corpus v0.4 (corpus.quran.com, GNU GPL), Arabic-script fork by mustafa0x. They are that corpus's analysis, and the interface says so.
- `tools/build_data.py` regenerates `data/yusuf.json` and stops if the two sources disagree on the word count of any āyah.
- Type and colour: the «الديوان — نظام الهيئة» design system (Amiri, Amiri Quran; SIL OFL).

## Not in this version

Time adjuncts and deadlines, conditionals (إن), the passive, plural and second-person subjects, and reports from anyone but the owner of the register.
