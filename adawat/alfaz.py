#!/usr/bin/env python3
"""يبني فهرس ألفاظ القرآن بجذورها كلها، وكل موضعٍ مصنَّفٌ بعلاقته النحوية.

المخرج ahwal/alfaz.js: الجذور (كلها)، ولكل جذرٍ لمّاته ومواضعه، ولكل موضعٍ صنفه:
  نهي   قبله «لا» الناهية (وسم PRO في المدونة)
  أمر   الفعل نفسه فعل أمر (IMPV)
  نفي   قبله أداة نفي (NEG) في ثلاثة ألفاظ
  شرط   قبله أداة شرط (COND) في الآية نفسها
  خبر   ما سوى ذلك
والتصنيف بالجوار لا بالإعراب التام: يُراجع كل موضعٍ على آيته.
ونص الآيات كلها من Tanzil، كلمةً كلمة.
"""
import collections, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bina2

HUNA = os.path.dirname(os.path.abspath(__file__))
MAWADI3 = ['قَلْب', 'صَدْر', 'نَفْس', 'فُؤاد']


def main():
    path = os.environ.get('MUDAWWANA', bina2.MUDAWWANA_ASLIYYA)
    words = collections.OrderedDict()   # (س،آ) ← [ {form, root, lem, pos, tags} ]
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line:
            continue
        loc, form, pos, tags = line.split('\t')
        s, a, w, g = map(int, loc.split(':'))
        t = tags.split('|')
        ws = words.setdefault((s, a), [])
        if len(ws) < w:
            ws.append({'form': '', 'root': None, 'lem': None, 'pos': None, 'tags': set()})
        d = ws[w - 1]
        d['form'] += form
        d['tags'].update(x for x in t if x in ('PRO', 'NEG', 'COND', 'IMPV', 'EXP', 'RES', 'RSLT', 'CAUS', 'PRP'))
        if pos == 'V' and any(x in ('2MS', '2FS', '2D', '2MP', '2FP') for x in t):
            d['tags'].add('MUKHATAB')
        if 'PREF' in t or 'SUFF' in t:
            continue
        for x in t:
            if x.startswith('ROOT:') and not d['root']:
                d['root'] = x[5:]; d['pos'] = pos
            if x.startswith('LEM:') and not d['lem']:
                d['lem'] = x[4:]
    ayat = bina2.iqra_mudawwana(path)
    ard, _ = bina2.iqra_tanzil(os.path.join(HUNA, 'tanzil', 'quran-uthmani.txt'), ayat)
    suwar = json.load(open(os.path.join(HUNA, 'suwar.json'), encoding='utf-8'))

    def sinf(ws, i):
        d = ws[i]
        if 'IMPV' in d['tags']:
            return 'amr'
        if d['pos'] == 'V' and any('PRO' in ws[k]['tags'] for k in range(max(0, i - 2), i)):
            return 'nahy'
        if any('NEG' in ws[k]['tags'] for k in range(max(0, i - 3), i)):
            return 'nafy'
        if any('COND' in ws[k]['tags'] for k in range(max(0, i - 8), i)):
            return 'shart'
        return 'khabar'

    def silat(ws, i):
        """ما يتصل بالموضع: «إلا» استثناءً أو حصرًا (EXP و RES)، جواب شرط (RSLT)، تعليل (CAUS أو لام التعليل PRP). ومعه موضع الأداة."""
        out = {}
        for k in range(max(0, i - 3), min(len(ws), i + 7)):
            if k != i and ws[k]['tags'] & {'EXP', 'RES'}:
                out['x'] = k; break
        for k in range(i + 1, min(len(ws), i + 11)):
            if 'RSLT' in ws[k]['tags']:
                out['j'] = k; break
        for k in range(i + 1, min(len(ws), i + 9)):
            if ws[k]['tags'] & {'CAUS', 'PRP'}:
                out['s'] = k; break
        if 'MUKHATAB' in ws[i]['tags']:
            out['k'] = i          # الفعل مسندٌ إلى مخاطَب
        return out

    # بيانات الديوان: judhur-quran.js (الجذر: ألفاظه، عدده، أصل معناه) و tarakib-quran.js (التراكيب)
    import re
    def iqra_js(ism, mutaghayyir):
        t = open(os.path.join(HUNA, 'diwan', ism), encoding='utf-8').read()
        i = t.index('const ' + mutaghayyir + '=') + len('const ' + mutaghayyir + '=')
        return json.JSONDecoder().raw_decode(t, i)[0]
    JQ = iqra_js('judhur-quran.js', 'JQ')
    TQ = iqra_js('tarakib-quran.js', 'TQ')
    TJ = iqra_js('tarakib-quran.js', 'TJ')
    muwahhad = lambda r: re.sub('[أإآؤئء]', 'ا', r)
    jq = {muwahhad(r): (r, v) for r, v in JQ.items()}
    tj = {muwahhad(r): v for r, v in TJ.items()}

    J = collections.OrderedDict()
    jiwar = collections.Counter()
    for (s, a), ws in words.items():
        mw = [i for i, d in enumerate(ws) if d['lem'] in MAWADI3]
        for i, d in enumerate(ws):
            r = d['root']
            if not r:
                continue
            j = J.setdefault(r, {'lem': collections.Counter(), 'asma2': collections.Counter(), 'm': []})
            j['lem'][d['lem']] += 1
            if d['pos'] == 'N':
                j['asma2'][d['lem']] += 1
            sl = silat(ws, i)
            j['m'].append([s, a, i, sinf(ws, i)] + ([sl] if sl else []))
            if any(0 < abs(i - k) <= 3 for k in mw):
                jiwar[r] += 1
    # الاقتران: جذورٌ تشارك هذا الجذر آياته. الترتيب بنسبة المشترك إلى الجذر الهندسي لعدد آيات الجذرين.
    ay_j = collections.defaultdict(set)
    for r, v in J.items():
        for m in v['m']:
            ay_j[(m[0], m[1])].add(r)
    na = {r: len({(m[0], m[1]) for m in v['m']}) for r, v in J.items()}
    mushtarak = collections.defaultdict(collections.Counter)
    for rs in ay_j.values():
        for x in rs:
            for y in rs:
                if x != y:
                    mushtarak[x][y] += 1
    idx = {r: i for i, r in enumerate(J)}
    def aqran(r):
        # ما عمّ القرآن (أكثر من ٣٠٠ آية) يقترن بكل شيء، فلا يُعدّ قرينًا
        c = [(n / (na[r] * na[o]) ** .5, o) for o, n in mushtarak[r].items() if n >= 3 and na[o] <= 300]
        return [idx[o] for _, o in sorted(c, reverse=True)[:6]]

    def bahth(r, v):
        d = jq.get(muwahhad(r))
        alfaz = set(v['lem']) | set(d[1]['a'] if d else [])
        return ' '.join(sorted({bina2.HARAKAT.sub('', x).replace('ٱ', 'ا') for x in alfaz}))

    def naqqi(m):
        """ينظّف أصل المعنى للعرض: يزيل بقايا الوسوم، والمعقوفات (ويُبقي ما فيها)، ويجعل الآية بين ﴿ ﴾، والأرقام هندية."""
        m = re.sub(r'<[^>]*>', '', m)
        m = re.sub(r'\{([^}]*)\}', r'﴿\1﴾', m)
        m = m.replace('[', '').replace(']', '')
        m = m.translate(bina2.HINDI)
        return re.sub(r'\s+', ' ', m).strip()

    def unwan(r, v):
        """عنوان اللفظ: أكثر أسمائه ورودًا؛ وإلا فأكثر أفعاله؛ فإن جاء الفعل في المدونة مبتورًا فالجذر نفسه."""
        if v['asma2']:
            return v['asma2'].most_common(1)[0][0]
        l = v['lem'].most_common(1)[0][0]
        if l[-1] in 'ُْ' and l[0] not in 'يتنأ':
            return ' '.join(r)
        return l

    def diwan(r):
        d = jq.get(muwahhad(r))
        t = tj.get(muwahhad(r), [])
        return {'ma3na': naqqi(d[1]['m']) if d else '', 'dn': d[1]['n'] if d else None,
                'tarakib': [' + '.join(TQ[i]['m']) for i in t[:8]], 'tn': len(t)}

    out = {
        'judhur': [dict({'j': r, 'n': len(v['m']), 'a': len({(m[0], m[1]) for m in v['m']}),
                         'lem': v['lem'].most_common(4), 'nahy': sum(1 for m in v['m'] if m[3] == 'nahy'),
                         'q': jiwar[r], 'm': v['m'], 'aqran': aqran(r), 'b': bahth(r, v),
                         # عنوان اللفظ: أكثر أسمائه ورودًا إن كان له اسم، وإلا فأكثر ألفاظه
                         'ism': unwan(r, v)}, **diwan(r))
                   for r, v in J.items()],
        'suwar': [x['ism'] for x in suwar],
        'ayat': {},
        'waqf': {},      # مواضع الوقف في الآية: فهرس آخر كلمةٍ قبل كل علامة (صلى، قلى، ج، م)
    }
    WAQF = set('\u06d6\u06d7\u06d8\u06da')
    for (s, a), ws in words.items():
        if (s, a) in ard:
            out['ayat'][f'{s}:{a}'] = [l + (' ' + al if al else '') for l, al, _ in ard[(s, a)]]
            q = [i for i, (l, al, _) in enumerate(ard[(s, a)]) if set(al) & WAQF and i < len(ws) - 1]
            if q:
                out['waqf'][f'{s}:{a}'] = q
        else:
            out['ayat'][f'{s}:{a}'] = [d['form'] for d in ws]
    with open(os.path.join(HUNA, '..', 'ahwal', 'alfaz.js'), 'w', encoding='utf-8') as f:
        f.write('/* مولَّد بـ adawat/alfaz.py. الجذور واللمّات من مدونة الصرف القرآنية (QAC 0.4، GPL). */\n')
        f.write(f'/* {bina2.HAQQ_TANZIL} */\n')
        f.write('window.ALFAZ=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    n = sum(x['n'] for x in out['judhur'])
    print(f"الجذور: {len(out['judhur'])} · الكلمات ذات الجذر: {n} · ما جاور القلب والصدر والنفس والفؤاد: {sum(1 for x in out['judhur'] if x['q'] >= 2)} جذرًا · ما نُهي عنه: {sum(1 for x in out['judhur'] if x['nahy'])} جذرًا")
    bila = [x['j'] for x in out['judhur'] if x['dn'] is None]
    khilaf = [(x['j'], x['n'], x['dn']) for x in out['judhur'] if x['dn'] is not None and x['dn'] != x['n']]
    print(f"بيانات الديوان: {sum(1 for x in out['judhur'] if x['ma3na'])} جذرًا لها أصل معنى · بلا مقابل في الديوان: {len(bila)} {bila} · اختلف العدد في {len(khilaf)}")
    sil = collections.Counter(k for x in out['judhur'] for m in x['m'] if len(m) > 4 for k in m[4])
    print('الصلات:', dict(sil), '· آيات فيها وقف:', len(out['waqf']))
    for r in ('حزن', 'خوف', 'يأس'):
        x = next(y for y in out['judhur'] if y['j'] == r)
        print(r, x['n'], collections.Counter(m[3] for m in x['m']))


if __name__ == '__main__':
    main()
