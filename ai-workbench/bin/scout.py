"""Capability scout: report new releases of tracked packages and surface candidate tools.
Writes registry/SCOUT.md. Free sources only (PyPI JSON, npm registry, GitHub search API).
The scheduled weekly session reads SCOUT.md, evaluates the top candidates, and proposes registry changes.
"""
import datetime, json, os, subprocess
from pathlib import Path

import httpx

REPO = Path(os.environ.get("WB_REPO", Path(__file__).resolve().parents[1]))
WB = Path(os.environ.get("WB_HOME", "/opt/wb"))
PYPI = ["bpy", "edge-tts", "piper-tts", "faster-whisper", "moviepy", "markitdown", "lancedb", "fastembed",
        "duckdb", "polars", "playwright", "weasyprint", "python-pptx", "kaleido", "manim"]
NPM = ["@marp-team/marp-cli", "@mermaid-js/mermaid-cli", "@playwright/mcp", "remotion"]
TOPICS = ["mcp-server", "text-to-speech", "blender-python", "motion-graphics", "agent-skills", "arabic-nlp"]

c = httpx.Client(timeout=20, follow_redirects=True)
def installed(pkg):
    for py in (WB / "venv/bin/python", WB / "py311/bin/python"):
        r = subprocess.run([str(py), "-I", "-c", f"import importlib.metadata as m;print(m.version('{pkg}'))"], capture_output=True, text=True)
        if r.returncode == 0: return r.stdout.strip()
    return "-"

out = [f"# Scout report {datetime.date.today()}\n", "## Tracked packages\n", "| package | installed | latest |", "|---|---|---|"]
for p in PYPI:
    try: latest = c.get(f"https://pypi.org/pypi/{p}/json").json()["info"]["version"]
    except Exception as e: latest = f"error {type(e).__name__}"
    inst = installed(p); flag = " ⬆" if inst not in ("-", latest) else ""
    out.append(f"| {p} | {inst} | {latest}{flag} |")
for p in NPM:
    try: latest = c.get(f"https://registry.npmjs.org/{p}/latest").json()["version"]
    except Exception as e: latest = f"error {type(e).__name__}"
    pj = WB / "node_modules" / p / "package.json"
    inst = json.loads(pj.read_text())["version"] if pj.exists() else "-"
    out.append(f"| {p} (npm) | {inst} | {latest}{' ⬆' if inst not in ('-', latest) else ''} |")

since = (datetime.date.today() - datetime.timedelta(days=30)).isoformat()
out.append("\n## Rising repositories (last 30 days, by stars)\n")
hdr = {"Accept": "application/vnd.github+json"}
for t in TOPICS:
    try:
        items = c.get("https://api.github.com/search/repositories", headers=hdr,
                      params={"q": f"topic:{t} pushed:>{since}", "sort": "stars", "per_page": 5}).json().get("items", [])
    except Exception as e:
        items = []; out.append(f"- {t}: error {e}")
    out.append(f"\n**{t}**")
    out += [f"- [{i['full_name']}]({i['html_url']}) ★{i['stargazers_count']} {(i.get('description') or '')[:110]}" for i in items]
(REPO / "registry/SCOUT.md").write_text("\n".join(out) + "\n")
print("scout: wrote registry/SCOUT.md")
