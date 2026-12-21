#!/usr/bin/env python3
"""Flag AI writing patterns and off-register language in English copy.

Usage:
  writing_lint.py FILE [--purpose internal|business|marketing|training] [--json]
  writing_lint.py --text "some copy" --purpose internal

FILE can be .txt/.md (whole text), .yaml (all `narration:` values) or .html (visible text).
Exit code 1 when any blocking finding is present.

The patterns follow standards/WRITING.md, which draws on Wikipedia's "Signs of AI writing"
and the MIT-licensed humanizer skill (skills/vendor/humanizer). A regex cannot judge prose:
a clean result is necessary, not sufficient. A person-level read against WRITING.md still applies.
"""
import argparse, html, json, re, sys
from pathlib import Path

# word lists ---------------------------------------------------------------
AI_WORDS = r"""additionally|crucial|delve|delves|enduring|intricate|landscape|meaningful|pivotal|quietly|robust|showcase|
showcases|tapestry|testament|underscore|underscores|vibrant|seamless|seamlessly|leverage|leverages|elevate|elevates|
empower|empowers|unlock|unlocks|unleash|harness|navigate|realm|holistic|synergy|cutting-edge|game-changer|game-changing|
transformative|transform|transforms|revolutionize|revolutionizes|streamline|streamlines|effortless|effortlessly|
supercharge|next-level|ever-evolving|in today's|fast-paced|at its core|the real win|let that sink in|here's the thing|
the best part|imagine a world|say goodbye|say hello""".replace("\n", "")

SALES = r"""pilot|free trial|sign up|book a demo|get started|don't miss|limited time|best-in-class|world-class|
unmatched|powerful|stunning|breathtaking|must-have|builds itself|does the rest|like magic|never again|
in seconds|instantly|zero effort|no more|say goodbye|save your team|we stop|guaranteed|risk-free""".replace("\n", "")

RULES = [
    # (id, regex, message, blocking-for-purposes)
    ("not-x-but-y", r"\b(?:not (?:just|only|simply)|isn't just|aren't just|rather than simply)\b",
     "'not just X, but Y' contrast", "all"),
    ("not-x-but-y", r"\b(?:don't|doesn't|isn't|aren't|wasn't|weren't|never)\b[^.!?]{0,80}[.!?]\s+(?:They|It|This|That|We)(?:'re|'s| are| is| lose| lost)\b",
     "denial then correction across two sentences (staged contrast)", "all"),
    ("stock-ai-word", r"\b(?:%s)\b" % AI_WORDS, "stock AI word or phrase", "all"),
    ("staged-runup", r"\b(?:here's (?:what|how|why)|let's dive|the part (?:nobody|no one)|what if I told you|ready to)\b",
     "staged run-up before the point", "all"),
    ("rhetorical-q", r"(?:^|[.!?]\s+)(?:What if|Ever wondered|Tired of|Sound familiar|Why\b[^?]{0,40})\?",
     "rhetorical question as a hook", "all"),
    ("closer", r"(?:^|[.!?]\s+)(?:That's (?:it|the (?:point|difference|power))|Simple\.|Easy\.|Done\.|No (?:\w+)\.\s+No (?:\w+)\.)",
     "one-line closer or dramatic fragments", "all"),
    ("no-x-no-y", r"\bNo \w+(?: \w+)?\.\s+No \w+(?: \w+)?\.", "'No X. No Y.' fragment pair", "all"),
    ("problem-metaphor", r"\b(?:quiet|silent|hidden|invisible) (?:leaks?|killers?|tax|cost|crisis)|\blost to silence\b|\bblack hole\b",
     "dramatised metaphor for an ordinary problem", "all"),
    ("ing-gloss", r",\s+(?:highlighting|underscoring|reflecting|symbolizing|showcasing|ensuring|enabling)\b",
     "shallow -ing gloss after a fact", "all"),
    ("exclamation", r"!", "exclamation mark", "internal,business,training"),
    ("dash-connector", r"\s[—–]\s|—", "dash used as a connector", "all"),
    ("sales", r"\b(?:%s)\b" % SALES, "sales or pitch language", "internal,business,training"),
    ("second-person-pitch", r"\byour team\b|\byou'll love\b|\bimagine\b", "pitch addressed to the viewer", "internal"),
    ("triad-every", r"\bevery \w+, every \w+,? and every \w+", "forced 'every X, every Y and every Z' triad", "all"),
    ("anthropomorphic", r"\b(?:builds itself|knows when|takes care of|never forgets|works for you)\b",
     "tool described as acting on its own", "internal,business"),
]


def sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]


def extract(path):
    p = Path(path); raw = p.read_text(encoding="utf-8")
    if p.suffix in (".yaml", ".yml"):
        import yaml
        spec = yaml.safe_load(raw)
        return [(f"narration:{s['id']}", s["narration"]) for s in spec.get("scenes", [])]
    if p.suffix in (".html", ".htm"):
        body = re.sub(r"(?is)<(script|style|svg)\b.*?</\1>", " ", raw)
        body = re.sub(r"(?s)<!--.*?-->", " ", body)
        chunks = [html.unescape(re.sub(r"\s+", " ", c)).strip() for c in re.split(r"<[^>]+>", body)]
        return [("screen", c) for c in chunks if len(c) > 2]
    return [("text", raw)]


def lint(items, purpose="business"):
    found = []
    prose = [(w, t) for w, t in items if w != "screen"]
    if len(prose) > 1:  # contrasts and closers often straddle two scenes
        items = items + [("joined", " ".join(t for _, t in prose))]
    for where, text in items:
        for rid, rx, msg, scope in RULES:
            if scope != "all" and purpose not in scope.split(","):
                continue
            for m in re.finditer(rx, text, flags=re.I if rid != "exclamation" else 0):
                if where == "joined" and any(m.group(0) in t for _, t in prose):
                    continue  # already reported on its own scene
                found.append({"where": where, "rule": rid, "match": m.group(0).strip(), "why": msg})
    # rhythm checks across the whole narration
    allsent = [s for w, t in prose for s in sentences(t)]
    short = [s for s in allsent if len(s.split()) <= 4 and not re.match(r"^[\d\s.,%:–-]+$", s)]
    if len(allsent) >= 6 and len(short) / len(allsent) > 0.25:
        found.append({"where": "all", "rule": "fragments", "match": f"{len(short)}/{len(allsent)} sentences ≤ 4 words",
                      "why": "too many dramatic fragments"})
    openers = [s.split()[0].lower() for s in allsent if s.split()]
    for i in range(len(openers) - 2):
        if openers[i] == openers[i + 1] == openers[i + 2]:
            found.append({"where": "all", "rule": "repeated-openings", "match": openers[i],
                          "why": "three sentences in a row open the same way"}); break
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file", nargs="?"); ap.add_argument("--text")
    ap.add_argument("--purpose", default="business", choices=["internal", "business", "marketing", "training"])
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    items = [("text", a.text)] if a.text else extract(a.file)
    found = lint(items, a.purpose)
    if a.json:
        print(json.dumps(found, ensure_ascii=False, indent=1))
    else:
        for f in found:
            print(f"{f['where']}: [{f['rule']}] \"{f['match']}\": {f['why']}")
        print(f"writing-lint ({a.purpose}): {len(found)} finding(s)")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
