---
name: abdelkarim-design-canon
description: AbdelKarim's standing design and UI/UX decisions, compiled from weeks of his feedback so he never has to repeat a note. Use it automatically, before the first pixel and again before delivery, whenever Claude designs, restyles, critiques or builds anything visual for him. That includes slides and decks, artifacts and web pages, apps and screens, mockups, prototypes, dashboards, charts, diagrams, posters, logos and icons, and Arabic or Qur'anic interfaces. It applies even if he doesn't say "design" (for example "make a page", "a deck for the meeting", "show me a mockup", "fix this screen", "visualise this"). Use it alongside design-workflow and arabic-interface-craft. It holds what he has already decided; those hold the steps and the RTL craft.
---

# AbdelKarim's design canon

He has spent weeks correcting designs. Every rule below is one he has already given, often more than once. Two failures matter most:
- breaking a rule he already set;
- making him spell out what the rule obviously implies.

In his words: «أنت كمان مطلوب منك إنك تراجع نفسك all throughout، مش لازم أنا make explicit every single thing».

**How to use this skill**
- **Read it before you design.** Run §9 before you show him anything.
- **For the Dīwān app** (Qur'an–Insān, `quran-insan/wajiha/`), also read `references/diwan.md` if it is present (it is in the repo at `.claude/skills/abdelkarim-design-canon/`).
- **For the source of a rule** (his words and the date), see `references/evidence.md` if present. Check it before you contradict a rule here.
- **Where this skill and an older document disagree, this skill wins.** It records which statements were replaced. The older documents include the Visual Spec, the first decision rounds and the old palettes.
- **A rule he gives later wins over this skill.** Add the new rule to this skill (§10).

## 1. How to work with him

- **Show, don't tell.** Lead with screenshots or a mockup and a short TL;DR, then a few plain lines. No long reports and no jargon. If he asks for a mockup, make it now, not after a plan.
- **Critique your own work first.** Review every screen against this canon and fix what fails before he sees it. Then say what you checked and what you didn't.
- **Apply each fix everywhere.** A note raised on one page applies to every page, view, deck and future artifact where the same thing occurs. «it is to be holistically reflected everywhere».
- **Research, then propose, then mock up, then build.**
  - For a new product or a major redesign, start from real references: Mobbin, real apps, award-winning work.
  - Explore 3–4 genuinely different directions. They should differ in structure, density and interaction, not just colour.
  - Let him choose, then build.
  - Treat what exists as a starting point, not a cage.
- **Make each revision visibly different.** If a second round looks like the first, it failed. Never call something "redesigned" when only the colour changed.
- **Close every open note before delivering builds or files to download.** He refuses to download an APK, file or release while notes are still open. Keep a list of the notes and report the status of each.
- **Check that the new version is what he will actually see.** That means the deployed build, the published artifact, the right file. Confirm before you hand it over.
- **Ask questions only about real forks, one at a time, as multiple choice.** Put your recommendation first. Never ask about something already decided here or in his documents.
- **Offer choices for taste decisions.** Show labelled options (أ / ب / ج) side by side and let him pick. Don't silently choose a logo, a colour or a layout for him.
- **When he is frustrated, step back.** Say in a sentence or two what you think he is trying to say, ask, and only then go on.
- **Don't add navigation, tabs or features he didn't approve.**
- **For Qur'anic work, linguistics leads.** Roots, lemmas and grammar find and order the material; a hand-picked list never stands between the reader and the text. «the most accurate way… to maneuver our way through this beauty that is the Quran is through linguistics» (2026-12-18).
- **Never invent a correspondence, label or symbol to make something look good.** For a traditional subject, every shape, number and colour comes from a text, or is marked "display arrangement, no source".

## 2. The bar

- **Award-level, measured against real winners.** Compare the work with three real award-winning apps or sites in the same category (Apple Design Awards, Webby, Awwwards and similar). In the Qur'an space, at least match Quran.com for ease and Quran Tadabbur wa ʿAmal for usefulness.
- **The reference he praised:** «I liked the blue one the most. It's cleanest, most organized, easy on the eye. Not because it's blue though.» Aim for clean, organised and easy on the eye.
- **Never generic or AI-looking.** Avoid:
  - generic SaaS dashboards and Notion clones;
  - grids of identical cards;
  - too many tabs;
  - decorative "Islamic" patterns that mean nothing;
  - stock template layouts.
- **Calm and proportionate, yet alive.** The order behind the design can be sophisticated; using it must feel simple. Don't mistake density for depth, or showing everything at once for completeness.
- **Show it through form first.** Position, size, grouping, shape and colour should make the order visible before anyone reads a word.
- **Every element earns its place.** Every word, colour, line and component needs a reason. If it has none, remove it.
- **Fast and smooth.** No lag and no janky transitions. A heavy page is a design failure.
- **Phone and wide screens both.** Design the narrow width first, but give the laptop a real layout too, not a stretched phone.

## 3. Text and density

- **Use less text.** By default, aim for about half the visible text of a first draft. Don't add captions to make up for weak visuals.
- **One fact per field.** Never join unrelated facts into one line with «·». Give each its own place, size and weight according to its importance.
- **Make it easy to scan.** Use short lines, clear hierarchy, and visual anchors (numbers, symbols, small figures) instead of paragraphs.
- **Show secondary information on request.** Legends, explanations and sources go in expandable sections or sheets. They close by themselves and never stay open while he explores.
- **Never overlap or crowd.** Text must not touch other text, lines, floating buttons or bars. Check every breakpoint.
- **No instruction captions.** Don't write «افتحها», «اضغط هنا» or «اسحب». Things that can be tapped should look tappable.
- **No low-value metadata.** Leave out page numbers of sources, internal IDs and anything he doesn't need to decide or act.
- **Name the column once.** Put the label in the heading, not in every row. Always give the unit with a count (word, root, āyah, day…).
- **Quotes are complete sentences.** Put them in «» with the source underneath. Never cut a quote mid-sentence. Don't paraphrase a source's own terms; show the reference when tapped.

## 4. Colour

- **Every colour means something.** Each colour names a state, a category or a correspondence. For traditional subjects, it names its textual basis, or says «لا مستند». No colour for decoration.
- **Not monochrome.** An all-ink, borderless interface "isn't good UI". Use colour wherever it carries meaning, so that structure and state can be seen.
- **Keep everything visible.** No washed-out, white-on-white or faded controls, and no text under 4.5:1 contrast. Floating buttons must stand out from what is under them.
- **No beige paper and no background photos behind content.** The ground is grey, and on the darker side: «اجعل الخلفية رمادية ليست بهذا البياض الساطع», then «more gray, darker, more premium» (both 2026-12-18). In الأحوال it is a dark lead grey (`#45474A`) with light ink. This replaced the near-white grounds (`#FBF8EE`, `#FFFDF7`).
- **Keep the background the same across pages.** Going from one page to the next must not change the background.
- **Look mature.** Use few hues, shades of the same hue, and no gradients, glows or glassmorphism.
- **Red is for headings only, like a manuscript's rubrics.** Use it for headings only, never for decoration or warnings. Say urgency in words. His own «no red at all» (2026-12-09) came before this.
- **Elements, when they appear, are literal:**
  - fire orange (`#E07A2E`);
  - air yellow (`#EBC655`);
  - water a watery blue (`#7FB3C8`);
  - earth an earth brown (`#8A6440`), never black.

  Anything with an element is coloured; nothing that has one stays grey.

## 5. Type and Arabic

- **Arabic first, true RTL.** No stray Latin in Arabic interfaces.
- **One digit system per surface.** Use Arabic-Indic digits in his Arabic work. Digits are fine for counts; don't spell numbers out in words.
- **Classical, eloquent, unforced Arabic** (فصيح بلا تكلّف). No calques from English, no database-field labels, no jargon.
  - Short editorial forms: «اليوم» not «يومك»; «الغسق» not «الساعة: الغسق»; «المرتبة السابعة» not «المرتبة ٧»; «العشاء ٧:١٢» not a sentence.
- **Text at least 14px, nothing thin.**
  - Body text 16–18px, Arabic line height 1.7–1.9.
  - Qur'anic text larger, in a muṣḥaf font, visibly distinct from commentary.
- **Few families and weights.**
  - Kufic is welcome for display headings.
  - Naskh for reading.
  - Never thuluth for running text.
  - Offer a script choice where reading matters.
- **Classical poetry is centred**: the two halves of each verse side by side, stacked and centred on a narrow screen.
- **Button text stays on one line.**

## 6. Layout, navigation and controls

- **Few containers, but visible structure.** Avoid nesting cards in cards and piles of boxed cards. Let space separate groups. Never strip structure so far that it disappears: thin rules, faint tints and clear headings stay.
- **Bars never cover content.** Top and bottom bars hide when scrolling down and come back when scrolling up. Give long reading views a focus mode that hides everything but the content. Nothing floats over text without room set aside for it.
- **Changing views must be obvious.** Show the current view's name with a clear switcher; never leave alternative views hidden.
- **Tap the label to change it.** Tapping a title, page number or section label opens its picker.
- **Never strand him.**
  - Back steps back inside the app and asks before exiting.
  - The app reopens where he left off.
  - From any excerpt he can open the full source at that place and come back.
  - Related material is one tap away. No dead ends.
- **Prevent accidental taps while reading.** The first tap selects and the second opens.
- **Zoom.** Diagrams zoom easily (buttons, pinch, double tap) without the buttons sitting on the drawing. Zooming shows more detail as you go in, not just bigger pixels.
- **Filters.** Let him choose which layers, rings or columns he sees, and remember the choice.
- **Time-aware views open on today.** Show "now" distinctly, offer a quiet «اليوم» to come back, and never reset his selection while he explores.
- **Small, consistent touch and motion.** Touch targets at least 44px; consistent radius; minimal shadows. Motion lasts 150–250ms and is smooth or absent. No word-by-word reveals: an opening text fades in whole.
- **Nothing scrolls sideways.** The page width always equals the screen width, except where turning pages sideways is the intended design.

## 7. Icons, ornament, logos, diagrams and charts

- **One icon family, one stroke.** No emoji or random glyphs as icons. Traditional symbols are drawn the way the tradition draws them, for example alchemical and zodiac signs for burūj and elements, never plain dots or circles standing in for them.
- **Ornament must be built geometrically**, from a named tiling and method, and only where it means something. No meaningless lines, frames or double rules. If tradition prescribes a shape (the square ʿArsh, the starless Atlas), it stays.
- **Logos.** Calligraphic where the brand is Arabic. Show several options and let him choose. Never approximate an existing logo.
- **Use the representation that fits the data:**

  | Data | Form |
  |---|---|
  | time | calendar or ring (his day is circular, not linear) |
  | hierarchy | tree |
  | links | graph |
  | precise comparison | table (he loves a clear table) |
  | proportion | one bar split into its shares |

  Use a circle only for something that truly has a centre or a cycle.
- **Don't blur relationship types.** Solid lines are textual or established; dashed lines are interpretive or uncertain. A view should show only one kind of knowledge, never two passed off as one.
- **Suggest true proportions** even when they can't be drawn to scale.
- **No gamification of the inner life.** No points, levels, streaks, scores, badges or leaderboards for spiritual matters. Count observable acts only, and never infer inner states from counts.
- For any chart, also follow the dataviz skill.

## 8. Slides, decks and artifacts

Everything above applies. In addition:

- **One idea per slide or section, stated by its title.** The title is the conclusion, not the topic.
- **Visual first.** A real screenshot, diagram, table or figure carries each slide. Text is a few short lines, never paragraphs. Notes or an appendix hold the detail.
- **Evidence-based and annotated.** When proposing designs, show real product screenshots marked adopt / adapt / reject, as in his reference-led (EEBLA) method. Put substance before page count.
- **Same canon for the look:**
  - grey ground;
  - colour only where it means something;
  - few fonts;
  - no stock gradients or template clip-art;
  - Arabic decks fully RTL with Arabic-Indic digits.
- **Artifacts:** read the artifact server's `pages` and `design` guides first, use his design-system artifact if one exists (see design-workflow), and check them on a real render at 390, 768 and 1360 widths before sharing the link.
- **Open and close an Arabic or Qur'anic piece with the basmala and the ḥamdala** when it is his life-system or Dīwān work.

## 9. Before you show anything: the checklist

Render it (Playwright or the artifact check) and look at the screenshots. Reading the code doesn't count.

1. Does the page width equal the screen width at 390, 768 and 1360? Nothing overlaps, nothing is covered by bars or floating buttons.
2. Does each screen or slide have one clear purpose? Is the visible text about half of what you first wrote? Are no facts joined with «·»?
3. Does every colour, line, shape and icon have a reason, with a named source for traditional subjects? Is it not monochrome? Is there no beige, no photo behind content, no red except headings?
4. Contrast: text at least 4.5:1 and controls clearly visible. Text at least 14px, buttons on one line, targets at least 44px.
5. Arabic: correct RTL, one digit system, classical wording, no instruction captions, no jargon, complete quotes with sources.
6. Navigation: views can be found, there are no dead ends, back is safe, and there is a way to the full source and back.
7. Has every earlier note been applied here too, not only where it was raised? Go through §1–§8 (and `references/evidence.md` if present) for this kind of surface.
8. Is it visibly better than the last round, and does it hold up beside three award-winning references?
9. Report what you checked on the render and what you didn't. Never call unrendered work finished.

## 10. Keeping this canon alive

When he gives a new design rule or catches a flaw:
1. Apply it everywhere it fits.
2. Add it here in the right section, in one line. If `references/evidence.md` is present, add his words and the date there. If it replaces an earlier rule, record the replacement in the table there.
3. Log the missed check in his error register (design-workflow step 6). If you can't write to it, write a handoff in `AI/تسليم القرارات/`.

Then tell him in one line that the canon was updated, so he never has to say it twice.
