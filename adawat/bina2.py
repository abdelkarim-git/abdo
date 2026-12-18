#!/usr/bin/env python3
"""يبني بيانات «الأحوال» من الأصل المحرَّر ومن مدونة الصرف القرآنية.

المدخلان:
  asl/ahwal.json        الأصل المحرَّر: أبواب وأسئلة ووجوه، ومواضعها إحالات فقط.
  مدونة الصرف           Quranic Arabic Corpus v0.4 (نسخة mustafa0x بالحرف العربي)،
                        ويُدلّ على ملفها بـ --mudawwana أو بالمتغير MUDAWWANA.

المخرجات:
  ahwal/bayanat.js      ما تقرؤه الواجهة: الوجوه بنصوصها، والآيات بسياقها.
  jard/*.md             جرد المواضع، وورقة مراجعة الوجوه.

كل إحالة تُتحقَّق: إن لم يوجد لفظها في الآية المذكورة توقف البناء.
نص الآيات هو نص المدونة (رسم عثماني، حفص عن عاصم، عن نص Tanzil بلا علامات وقف).

صيغة الإحالة:
  2:155            الآية كلها
  2:155?لفظ        الآية كلها، ويُشترط أن يكون فيها اللفظ
  65:2@بدء>ختم     من «بدء» إلى «ختم» من الآية
  65:2@بدء>        من «بدء» إلى آخر الآية
  65:2@>ختم        من أول الآية إلى «ختم»
"""
import argparse, collections, json, os, re, sys

HUNA = os.path.dirname(os.path.abspath(__file__))
ASL = os.path.join(HUNA, '..')
MUDAWWANA_ASLIYYA = ('/root/.claude/plugins/synced/3a7c18a5-eea0-4949-82fe-bf324a54f4c5_'
                     'eb6ab652-e73f-4aec-8895-8f955b0113f5/quran-corpus-grounding/skills/'
                     'quran-corpus-grounding/data/quran-morphology.txt')

HARAKAT = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
ALIFAT = re.compile('[اٱأإآءؤئ]')
HINDI = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')


def mujarrad(s):
    """هيكل اللفظ للمطابقة: بلا شكل ولا ألف ولا همزة، ليوافق الإملاءُ الرسمَ."""
    s = HARAKAT.sub('', s)
    s = ALIFAT.sub('', s)
    return s.replace('ى', 'ي').replace('ة', 'ه')


def hindi(n):
    return str(n).translate(HINDI)


def ma3dud(n, mufrad, muthanna, jam3, mansub):
    """العدد مع معدوده على قاعدة العربية."""
    if n == 0:
        return f'لا {jam3}'
    if n == 1:
        return f'{mufrad} واحدة'
    if n == 2:
        return muthanna
    m = n % 100
    if 3 <= m <= 10:
        return f'{hindi(n)} {jam3}'
    if 11 <= m <= 99:
        return f'{hindi(n)} {mansub}'
    return f'{hindi(n)} {mufrad}'


def kalimat(n):
    return ma3dud(n, 'كلمة', 'كلمتان', 'كلمات', 'كلمةً')


def ayat_(n):
    return ma3dud(n, 'آية', 'آيتين', 'آيات', 'آيةً')


def khata2(msg):
    sys.exit('خطأ في البناء: ' + msg)


# ── المدونة ──────────────────────────────────────────────────────────────
def iqra_mudawwana(path):
    ayat = collections.OrderedDict()   # (س،آ) ← [ {form, root, lem} ]
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line:
            continue
        loc, form, pos, tags = line.split('\t')
        s, a, w, g = map(int, loc.split(':'))
        t = tags.split('|')
        ws = ayat.setdefault((s, a), [])
        if len(ws) < w:
            ws.append({'form': '', 'root': None, 'lem': None})
        d = ws[w - 1]
        d['form'] += form
        if 'PREF' in t or 'SUFF' in t:
            continue
        for x in t:
            if x.startswith('ROOT:') and not d['root']:
                d['root'] = x[5:]
            if x.startswith('LEM:') and not d['lem']:
                d['lem'] = x[4:]
    return ayat


WAQF = re.compile('^[\u06d6-\u06dc\u06de\u06e9]+$')   # علامات الوقف والسجدة والحزب حين تنفرد


def iqra_tanzil(path, ayat):
    """يقرأ نص Tanzil ويُنزله على كلمات المدونة: لكل كلمةٍ لفظها كما في Tanzil وما يتبعها من علامة.

    يعيد {(س،آ): [(لفظ، علامة)]} لما طابق كلمةً كلمة، وقائمة ما لم يطابق (يبقى على نص المدونة).
    """
    ard, shadhdh = {}, []
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line or line.startswith('#'):
            continue
        s, a, nass = line.split('|', 2)
        s, a = int(s), int(a)
        alfaz = nass.split(' ')
        if a == 1 and s not in (1, 9):
            alfaz = alfaz[4:]          # البسملة في رأس السورة ليست من الآية الأولى إلا في الفاتحة
        kalimat, sabiq = [], ''
        for x in alfaz:
            if WAQF.match(x):
                if kalimat:
                    kalimat[-1][1] += x
                else:
                    sabiq += x         # علامة الحزب في رأس الآية
            else:
                kalimat.append([x, '', sabiq])
                sabiq = ''
        ws = ayat.get((s, a))
        if ws and len(ws) == len(kalimat) and all(
                mujarrad(w['form']) == mujarrad(k[0]) for w, k in zip(ws, kalimat)):
            ard[(s, a)] = [tuple(k) for k in kalimat]
        else:
            shadhdh.append((s, a))
    return ard, shadhdh


class Mushaf:
    def __init__(self, ayat, suwar, ard=None):
        self.ayat = ayat
        self.suwar = {x['r']: x for x in suwar}
        self.ard = ard or {}

    def nass(self, s, a, i=0, j=None):
        """نص الآية أو قطعةٍ منها. علامة الوقف بعد آخر لفظةٍ في القطعة تُترك إلا في آخر الآية."""
        ws = self.ayat[(s, a)]
        j = len(ws) - 1 if j is None else j
        ard = self.ard.get((s, a))
        if not ard:
            return ' '.join(w['form'] for w in ws[i:j + 1])
        out = []
        for k in range(i, j + 1):
            lafz, alama, _hizb = ard[k]   # علامة الحزب تقسيمٌ للمصحف لا من لفظ الآية، فلا تُعرض
            out.append(lafz)
            if alama and (k < j or j == len(ws) - 1):
                out.append(alama)
        return ' '.join(out)

    def ism(self, s):
        return self.suwar[s]['ism']

    def unwan(self, s, a):
        return f"{self.ism(s)} {hindi(a)}"

    def jidhr(self, root):
        lemmat = collections.Counter()
        ay = set()
        for k, ws in self.ayat.items():
            for w in ws:
                if w['root'] == root:
                    lemmat[w['lem']] += 1
                    ay.add(k)
        return sum(lemmat.values()), len(ay), lemmat

    def hall(self, ref):
        """يحلّ الإحالة إلى نصّها، ويتحقق من ألفاظها في الآية."""
        m = re.match(r'^(\d+):(\d+)(?:([?@])(.*))?$', ref)
        if not m:
            khata2(f'إحالة لا تُفهم: {ref}')
        s, a = int(m.group(1)), int(m.group(2))
        if (s, a) not in self.ayat:
            khata2(f'لا آية في هذا الموضع: {ref}')
        ws = self.ayat[(s, a)]
        hay = [mujarrad(w['form']) for w in ws]
        i, j = 0, len(ws) - 1

        def jid(ibara, min_):
            alfaz = [mujarrad(x) for x in ibara.split()]
            for k in range(min_, len(hay) - len(alfaz) + 1):
                if hay[k:k + len(alfaz)] == alfaz:
                    return k, k + len(alfaz) - 1
            khata2(f'«{ibara}» ليست في {ref}:\n  {self.nass(s, a)}')

        if m.group(3) == '?':
            if mujarrad(m.group(4)) not in hay and not any(mujarrad(m.group(4)) in h for h in hay):
                khata2(f'«{m.group(4)}» ليست في {ref}:\n  {self.nass(s, a)}')
        elif m.group(3) == '@':
            bad2, _, khatm = m.group(4).partition('>')
            if '>' not in m.group(4):
                i, j = jid(bad2, 0)
            else:
                if bad2:
                    i, _ = jid(bad2, 0)
                if khatm:
                    _, j = jid(khatm, i)
        return {
            'm': f'{s}:{a}',
            'u': self.unwan(s, a),
            'r': hindi(a),
            'n': self.nass(s, a, i, j),
            'juz2': i > 0 or j < len(ws) - 1,
            'akhir': j == len(ws) - 1,
        }


NASS_TANZIL = 'نص «تنزيل»، بالرسم العثماني، برواية حفص عن عاصم.'
NASS_MUDAWWANA = 'رسم عثماني، برواية حفص عن عاصم، بلا علامات وقف، كما في مدونة الصرف القرآنية.'
HAQQ_TANZIL = ('Tanzil Quran Text (Uthmani, Version 1.1). Copyright (C) 2007-2026 Tanzil Project. '
               'License: Creative Commons Attribution 3.0. https://tanzil.net')


# ── الوجوه ───────────────────────────────────────────────────────────────
def ibni_ahwal(asl, mushaf):
    as2ila = asl['as2ila']
    abwab = asl['abwab']
    f_abwab = collections.defaultdict(set)
    for b in abwab:
        for q in b['as2ila']:
            if q not in as2ila:
                khata2(f"الباب «{b['ism']}» يذكر سؤالًا غير معرَّف: {q}")
            f_abwab[q].add(b['id'])
    for q in as2ila:
        if q not in f_abwab:
            khata2(f'سؤال لا باب له: {q}')

    siyaq = set()

    def athbit(x):
        s_, a_ = map(int, x['m'].split(':'))
        for d in range(-2, 3):
            if (s_, a_ + d) in mushaf.ayat:
                siyaq.add((s_, a_ + d))
        return x

    # كل سؤالٍ له أصل: آيةٌ فيها لفظه. وكل بابٍ يُفتح بحالٍ ذكره القرآن.
    usul = {}
    for q, v in as2ila.items():
        if not v.get('asl'):
            khata2(f'سؤال بلا أصل: {q}')
        usul[q] = athbit(mushaf.hall(v['asl']))
    abwab = [dict(b, mithal=athbit(mushaf.hall(b['mithal']))) for b in abwab]
    nusus = {q: v['nass'] for q, v in as2ila.items()}
    judhur = {}
    wujuh = []
    ma3ruf = set()
    for w in asl['wujuh']:
        if w['id'] in ma3ruf:
            khata2(f"معرّف مكرر: {w['id']}")
        ma3ruf.add(w['id'])
        if w['sanad'] not in asl['asanid']:
            khata2(f"سند غير معرَّف في {w['id']}: {w['sanad']}")
        for q, j in w['shurut'].items():
            if q not in as2ila:
                khata2(f"الوجه {w['id']} يشترط سؤالًا غير معرَّف: {q}")
            if j not in ('na3am', 'la'):
                khata2(f"جواب الشرط في {w['id']} ليس نعم ولا لا: {j}")
        # كل وجهٍ يجب أن تجتمع أسئلته في بابٍ واحد على الأقل
        mushtarak = set.intersection(*[f_abwab[q] for q in w['shurut']])
        if not mushtarak:
            khata2(f"الوجه {w['id']} لا تجتمع شروطه في باب")
        out = {k: w[k] for k in ('id', 'ism', 'shurut', 'amal', 'sanad')}
        out['hashiya'] = w.get('hashiya', '')
        out['asma2'] = w.get('asma2', {})
        out['bila_ta2kid'] = bool(w.get('bila_ta2kid'))
        judhur[w['id']] = []
        for r in w['jidhr']:
            k, a, lem = mushaf.jidhr(r)
            if not k:
                khata2(f"الجذر «{r}» في {w['id']} ليس في المدونة")
            judhur[w['id']].append({'j': r, 'kalimat': k, 'ayat': a, 'lemmat': lem.most_common()})
        for haql in ('tasmiya', 'mafza3', 'ya3qubuha', 'nazair'):
            out[haql] = [athbit(mushaf.hall(r)) for r in w.get(haql, [])]
        if not out['tasmiya']:
            khata2(f"الوجه {w['id']} بلا آيةٍ تسمّيه")
        wujuh.append(out)

    for i in asl['ihalat']:
        if i['ila'] not in {b['id'] for b in abwab}:
            khata2(f"إحالة إلى باب غير معرَّف: {i['ila']}")

    ayat = {f'{s}:{a}': {'n': mushaf.nass(s, a), 'r': hindi(a), 's': mushaf.ism(s)}
            for s, a in sorted(siyaq)}
    shahid = [mushaf.hall(r) for r in asl.get('shahid', [])]
    return {
        '_judhur': judhur,
        'ism': asl['ism'],
        'shahid': shahid,
        'as2ila': nusus,
        'usul': usul,
        'abwab': abwab,
        'wujuh': wujuh,
        'ihalat': asl['ihalat'],
        'asanid': asl['asanid'],
        'ayat': ayat,
        'nass': NASS_TANZIL if mushaf.ard else NASS_MUDAWWANA,
        'tanzil': bool(mushaf.ard),
    }


def waraqat_muraja3a(b):
    """ورقة يراجع فيها صاحب الديوان كل وجهٍ بنصوصه."""
    L = ['# مراجعة الوجوه', '',
         'ورقةٌ مولَّدة من `asl/ahwal.json`. لا تُعدَّل هنا؛ يُعدَّل الأصل ثم يُعاد البناء.',
         f"عدد الوجوه: {hindi(len(b['wujuh']))}. {b['nass']}", '']
    judhur = b.pop('_judhur')
    bab_of = collections.defaultdict(list)
    dhukira = {}
    for bab in b['abwab']:
        for w in b['wujuh']:
            if all(q in bab['as2ila'] for q in w['shurut']):
                bab_of[bab['id']].append(w)
    for bab in b['abwab']:
        m = bab['mithal']
        L += [f"## {bab['ism']}", '', bab['wasf'], '', f"**حالٌ ذكره القرآن** ({m['u']}{'، من الآية' if m['juz2'] else ''}):", '', f"> {m['n']}", '',
              '| السؤال | أصله | لفظ الأصل |', '|---|---|---|']
        L += [f"| {b['as2ila'][q]} | {b['usul'][q]['u']} | {b['usul'][q]['n']} |" for q in bab['as2ila']]
        L.append('')
        for w in bab_of[bab['id']]:
            if w['id'] in dhukira:
                L += [f"### {w['ism']}", '', f"سبق في باب «{dhukira[w['id']]}».", '']
                continue
            dhukira[w['id']] = bab['ism']
            L += [f"### {w['ism']}", '']
            for q, j in w['shurut'].items():
                L.append(f"- يظهر إذا أُجيب بـ«{'نعم' if j == 'na3am' else 'لا'}»: {b['as2ila'][q]}")
            for x in judhur[w['id']]:
                lem = '، '.join(f"{l} {hindi(n)}" for l, n in x['lemmat'][:8])
                L.append(f"- الجذر «{x['j']}»: {kalimat(x['kalimat'])} في {ayat_(x['ayat'])}. "
                         f"لمّاته: {lem}{'…' if len(x['lemmat']) > 8 else ''}")
            L.append(f"- السند: {b['asanid'][w['sanad']]}")
            if w['hashiya']:
                L.append(f"- حاشية: {w['hashiya']}")
            L.append('')
            for haql, unwan in (('tasmiya', 'الحال في القرآن'), ('mafza3', 'المفزع'),
                                ('ya3qubuha', 'ما يعقبها'), ('nazair', 'نظائر')):
                if haql != 'nazair' and not w[haql]:
                    L += [f'**{unwan}:** لم يُقيَّد.', '']
                unwan = w['asma2'].get(haql, unwan)
                for x in w[haql]:
                    juz2 = '، من الآية' if x['juz2'] else ''
                    L += [f"**{unwan}** ({x['u']}{juz2}):", '', f"> {x['n']}", '']
            L += [f"**العمل (تحرير):** {w['amal']}", '']
    return '\n'.join(L) + '\n'


# ── الجرد ────────────────────────────────────────────────────────────────
MAWADI3 = {
    'القلب والفؤاد': {
        'lemmat': ['قَلْب', 'فُؤاد'],
        'judhur': ('مرض طبع قسو طمأن زيغ ختم رعب كنن ريب غلف وجل ربط سكن ألف هدي طهر زين غلظ أثم حسر '
                   'عمي فقه عقل نفق شرب صرف شدد سلم نوب خشع لين صغو قفل رين لهو غمر نكر شمز وقي غيظ حمي '
                   'رأف كتب غلل دخل محص بلغ وجف خبت أبي عمد كسب ذكر ثبت فرغ هوي فزع خير سلك حول قذف '
                   'لقي رجس نزل زيد').split(),
    },
    'الصدر': {
        'lemmat': ['صَدْر'],
        'judhur': 'شرح ضيق حرج حصر شفي غلل حوج كبر وسوس رهب خفي كنن بلو محص علن نزع حصل ثني'.split(),
    },
    'النفس': {
        'lemmat': ['نَفْس'],
        'judhur': ('أمر لوم طمأن سول طوع وسوس شحح هوي زكو دسو سوي ظلم خسر نسي خدع خون بخع ضلل هلك سفه '
                   'شري جهد كلف وسع حسر ضيق حرج كبر صبر بصر وقي بغي مكر أثر عتو حضر نهي شهو برأ ذكر خوف '
                   'سرر خفي حوج ندم همم كسب قدم قتل ملك رود طيب رغب زهق').split(),
    },
}
NAFIDHA = 6


def jard_mawdi3(mushaf, ism, wasf):
    lemmat = set(wasf['lemmat'])
    judhur = set(wasf['judhur'])
    bi_jidhr = collections.defaultdict(list)
    bila = []
    kull = 0
    for (s, a), ws in mushaf.ayat.items():
        for i, w in enumerate(ws):
            if w['lem'] not in lemmat:
                continue
            kull += 1
            wajada = False
            for k in range(max(0, i - NAFIDHA), min(len(ws), i + NAFIDHA + 1)):
                r = ws[k]['root']
                if k != i and r in judhur:
                    bi_jidhr[r].append((s, a, w['form'], ws[k]['form']))
                    wajada = True
            if not wajada:
                bila.append((s, a, w['form']))
    L = [f'# جرد: {ism}', '',
         f"جردٌ آليّ من مدونة الصرف القرآنية. الوحدة: الكلمة (موضع لفظةٍ في المصحف). "
         f"ألفاظ {ism} (باللمّة: {' و'.join(wasf['lemmat'])}): {kalimat(kull)}.", '',
         f'كل صفٍّ اقترانٌ في نافذة {hindi(NAFIDHA)} ألفاظ قبل اللفظة وبعدها في الآية نفسها. '
         'وهو اقترانُ جوارٍ لا إسنادٌ نحوي: قد يجاور الجذرُ اللفظةَ ولا يكون وصفًا لها، فيُراجع كل صفٍّ على آيته.',
         '']
    for r in sorted(bi_jidhr, key=lambda r: -len(bi_jidhr[r])):
        rows = bi_jidhr[r]
        L += [f'## {r} ({hindi(len(rows))})', '', '| الموضع | اللفظة | المقترن | الآية |', '|---|---|---|---|']
        seen = set()
        for s, a, f, g in rows:
            if (s, a, f, g) in seen:
                continue
            seen.add((s, a, f, g))
            L.append(f'| {mushaf.unwan(s, a)} | {f} | {g} | {mushaf.nass(s, a)} |')
        L.append('')
    L += [f'## بلا مقترنٍ من القائمة ({hindi(len(bila))})', '',
          'مواضع لم يجاورها جذرٌ من جذور القائمة. تُذكر ليبقى الجرد جامعًا.', '',
          '| الموضع | اللفظة | الآية |', '|---|---|---|']
    for s, a, f in bila:
        L.append(f'| {mushaf.unwan(s, a)} | {f} | {mushaf.nass(s, a)} |')
    return '\n'.join(L) + '\n', kull, len(bila)


def jard_insan(mushaf):
    L = ['# جرد: الإنسان', '']
    rows = []
    for (s, a), ws in mushaf.ayat.items():
        n = sum(1 for w in ws if w['lem'] == 'إِنسان')
        if n:
            rows.append((s, a, n))
    k_insan = sum(n for _, _, n in rows)
    L += [f'كل آيةٍ فيها لمّة «إنسان»: {kalimat(k_insan)} في {ayat_(len(rows))}. '
          'جردٌ آليّ من مدونة الصرف القرآنية، بلا انتقاء.', '',
          '| الموضع | الآية | ما بعدها |', '|---|---|---|']
    for s, a, n in rows:
        ba3d = mushaf.nass(s, a + 1) if (s, a + 1) in mushaf.ayat else ''
        L.append(f'| {mushaf.unwan(s, a)} | {mushaf.nass(s, a)} | {ba3d} |')
    return '\n'.join(L) + '\n', k_insan, len(rows)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mudawwana', default=os.environ.get('MUDAWWANA', MUDAWWANA_ASLIYYA))
    ap.add_argument('--tanzil', default=os.path.join(HUNA, 'tanzil', 'quran-uthmani.txt'))
    args = ap.parse_args()
    if not os.path.exists(args.mudawwana):
        khata2(f'ملف المدونة غير موجود: {args.mudawwana}')
    suwar = json.load(open(os.path.join(HUNA, 'suwar.json'), encoding='utf-8'))
    ayat = iqra_mudawwana(args.mudawwana)
    if len(ayat) != 6236:
        khata2(f'عدد آيات المدونة {len(ayat)} لا ٦٢٣٦')
    ard, shadhdh = iqra_tanzil(args.tanzil, ayat) if os.path.exists(args.tanzil) else ({}, [])
    mushaf = Mushaf(ayat, suwar, ard)
    if ard:
        print(f'نص Tanzil: طابق كلمات المدونة في {len(ard)} آية، وخالفها في {len(shadhdh)}: {shadhdh[:12]}')
    asl = json.load(open(os.path.join(ASL, 'asl', 'ahwal.json'), encoding='utf-8'))

    b = ibni_ahwal(asl, mushaf)
    jard = os.path.join(ASL, 'jard')
    os.makedirs(jard, exist_ok=True)
    dhayl = f'\n---\n\n{HAQQ_TANZIL}\n' if mushaf.ard else ''
    open(os.path.join(jard, 'مراجعة الوجوه.md'), 'w', encoding='utf-8').write(waraqat_muraja3a(b) + dhayl)
    with open(os.path.join(ASL, 'ahwal', 'bayanat.js'), 'w', encoding='utf-8') as f:
        f.write('/* مولَّد بـ adawat/bina2.py من asl/ahwal.json. لا يُعدَّل باليد. */\n')
        if mushaf.ard:
            f.write(f'/* {HAQQ_TANZIL} */\n')
        f.write('window.AHWAL=' + json.dumps(b, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f"الوجوه: {len(b['wujuh'])} · الأسئلة: {len(b['as2ila'])} · الأبواب: {len(b['abwab'])} "
          f"· آيات السياق: {len(b['ayat'])}")
    for ism, wasf in MAWADI3.items():
        md, kull, bila = jard_mawdi3(mushaf, ism, wasf)
        open(os.path.join(jard, f'{ism}.md'), 'w', encoding='utf-8').write(md + dhayl)
        print(f'جرد {ism}: {kull} كلمة، منها {bila} بلا مقترن')
    md, k, a = jard_insan(mushaf)
    open(os.path.join(jard, 'الإنسان.md'), 'w', encoding='utf-8').write(md + dhayl)
    print(f'جرد الإنسان: {k} كلمة في {a} آية')


if __name__ == '__main__':
    main()
