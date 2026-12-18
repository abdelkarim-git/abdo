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
        d['tags'].update(x for x in t if x in ('PRO', 'NEG', 'COND', 'IMPV', 'EXP'))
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

    J = collections.OrderedDict()
    jiwar = collections.Counter()
    for (s, a), ws in words.items():
        mw = [i for i, d in enumerate(ws) if d['lem'] in MAWADI3]
        for i, d in enumerate(ws):
            r = d['root']
            if not r:
                continue
            j = J.setdefault(r, {'lem': collections.Counter(), 'm': []})
            j['lem'][d['lem']] += 1
            j['m'].append([s, a, i, sinf(ws, i)])
            if any(0 < abs(i - k) <= 3 for k in mw):
                jiwar[r] += 1
    out = {
        'judhur': [{'j': r, 'n': len(v['m']), 'a': len({(m[0], m[1]) for m in v['m']}),
                    'lem': v['lem'].most_common(4), 'nahy': sum(1 for m in v['m'] if m[3] == 'nahy'),
                    'q': jiwar[r], 'm': v['m']} for r, v in J.items()],
        'suwar': [x['ism'] for x in suwar],
        'ayat': {},
    }
    for (s, a), ws in words.items():
        if (s, a) in ard:
            out['ayat'][f'{s}:{a}'] = [l + (' ' + al if al else '') for l, al, _ in ard[(s, a)]]
        else:
            out['ayat'][f'{s}:{a}'] = [d['form'] for d in ws]
    with open(os.path.join(HUNA, '..', 'ahwal', 'alfaz.js'), 'w', encoding='utf-8') as f:
        f.write('/* مولَّد بـ adawat/alfaz.py. الجذور واللمّات من مدونة الصرف القرآنية (QAC 0.4، GPL). */\n')
        f.write(f'/* {bina2.HAQQ_TANZIL} */\n')
        f.write('window.ALFAZ=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    n = sum(x['n'] for x in out['judhur'])
    print(f"الجذور: {len(out['judhur'])} · الكلمات ذات الجذر: {n} · ما جاور القلب والصدر والنفس والفؤاد: {sum(1 for x in out['judhur'] if x['q'] >= 2)} جذرًا · ما نُهي عنه: {sum(1 for x in out['judhur'] if x['nahy'])} جذرًا")
    for r in ('حزن', 'خوف', 'يأس'):
        x = next(y for y in out['judhur'] if y['j'] == r)
        print(r, x['n'], collections.Counter(m[3] for m in x['m']))


if __name__ == '__main__':
    main()
