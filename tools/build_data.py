#!/usr/bin/env python3
"""يولّد data/yusuf.json: نصّ سورة يوسف من Tanzil (عثماني، حفص عن عاصم)
وتحليل كل كلمة من Quranic Arabic Corpus v0.4 (نسخة mustafa0x بالحرف العربي).

    python3 tools/build_data.py <tanzil-uthmani.txt> <quran-morphology.txt>

لا يُغيَّر من النص حرف. تُفصل البسملة عن الآية الأولى لتُعرض رأسًا للسورة.
إذا اختلف عدد كلمات آية بين المصدرين توقّف المولّد ولم يكتب شيئًا.
"""
import json, re, sys, collections, pathlib

SURA = 12
tanzil, morph = sys.argv[1], sys.argv[2]
MARKS = set("ۖۗۘۙۚۛۜ۞۩")

ayat, notice, BASMALA = {}, [], None
for line in open(tanzil, encoding="utf8"):
    line = line.rstrip("\n")
    if line.startswith("#"):
        notice.append(line)
    elif line.startswith("1|1|"):
        BASMALA = line.split("|", 2)[2]      # البسملة بلفظ المصدر، لا من الحفظ
    elif line.startswith(f"{SURA}|"):
        _, a, text = line.split("|", 2)
        ayat[int(a)] = text

assert ayat[1].startswith(BASMALA + " ")
ayat[1] = ayat[1][len(BASMALA) + 1:]

words = collections.defaultdict(dict)   # ayah -> word -> [segments]
for line in open(morph, encoding="utf8"):
    p = line.rstrip("\n").split("\t")
    if len(p) < 4:
        continue
    s, a, w, _ = map(int, p[0].split(":"))
    if s == SURA:
        words[a].setdefault(w, []).append((p[1], p[2], p[3]))

def tag(tags, key):
    m = re.search(key + r":([^|]+)", tags)
    return m.group(1) if m else None

out = []
for a in sorted(ayat):
    toks, cur = [], None
    for t in ayat[a].split(" "):
        if all(ch in MARKS for ch in t):      # علامة وقف أو سجدة أو ربع: تلحق بما قبلها
            if toks: toks[-1]["w"] += " " + t
            else: cur = t
            continue
        toks.append({"w": (cur + " " if cur else "") + t}); cur = None
    if len(toks) != len(words[a]):
        sys.exit(f"اختلاف في عدد الكلمات: {SURA}:{a} Tanzil={len(toks)} corpus={len(words[a])}")
    for i, tok in enumerate(toks, 1):
        segs = words[a][i]
        stem = next((s for s in segs if "PREF" not in s[2] and "SUFF" not in s[2]), segs[0])
        lem, root = tag(stem[2], "LEM"), tag(stem[2], "ROOT")
        if lem: tok["l"] = lem
        if root: tok["r"] = root
        tok["p"] = stem[1]
        if stem[1] == "V":
            tok["v"] = "PERF" if "PERF" in stem[2] else "IMPV" if "IMPV" in stem[2] else "IMPF"
        # السوابق: لِمّتها ووسمها الأول (P حرف جر، EMPH لام التوكيد، CONJ عطف…)
        pre = [tag(s[2], "LEM") + "/" + s[2].split("|")[0] for s in segs if "PREF" in s[2] and tag(s[2], "LEM")]
        if pre: tok["s"] = pre
        if any(s[2].startswith("EMPH|SUFF") for s in segs): tok["n"] = 1   # نون التوكيد
    out.append({"a": a, "k": toks})

data = {
    "sura": SURA, "ism": "يوسف", "basmala": BASMALA,
    "masdar_alnass": "Tanzil Quran Text (Uthmani, Version 1.1) — tanzil.net — رواية حفص عن عاصم",
    "masdar_altahlil": "Quranic Arabic Corpus v0.4 (corpus.quran.com, GNU GPL)، نسخة mustafa0x بالحرف العربي. الجذر واللِّمّة اجتهاد أهل المدوّنة لا نصّ.",
    "huquq_tanzil": "\n".join(notice),
    "ayat": out,
}
dst = pathlib.Path(__file__).resolve().parent.parent / "data" / "yusuf.json"
dst.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
print(f"كُتب {dst}: {len(out)} آية، {sum(len(x['k']) for x in out)} كلمة")
