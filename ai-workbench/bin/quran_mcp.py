"""Call Quran Foundation's MCP server (mcp.quran.ai: free, no sign-in) from the command line.
Usage: wb quran TOOL ['{"json": "arguments"}']      wb quran tools   lists what it offers
Example: wb quran fetch_word_morphology '{"ayah_key": "96:1", "word_position": 1}'
"""
import json, re, sys

import httpx

URL = "https://mcp.quran.ai/mcp"
client = httpx.Client(timeout=60, headers={"Accept": "application/json, text/event-stream"})


def rpc(method, params=None, notify=False):
    body = {"jsonrpc": "2.0", "method": method, "params": params or {}}
    if not notify:
        body["id"] = 1
    r = client.post(URL, json=body)
    r.raise_for_status()
    if sid := r.headers.get("mcp-session-id"):
        client.headers["mcp-session-id"] = sid
    if notify:
        return None
    text = r.text
    if not text.startswith("{"):  # server-sent events: the answer is the last data line
        text = [line[5:] for line in text.splitlines() if line.startswith("data:")][-1]
    reply = json.loads(text)
    if "error" in reply:
        sys.exit(f"quran: {reply['error'].get('message')}")
    return reply["result"]


def call(tool, args):
    r = rpc("tools/call", {"name": tool, "arguments": args})
    text = "\n".join(c.get("text", "") for c in r.get("content", []))
    if r.get("isError"):
        sys.exit(f"quran: {text}")
    return r.get("structuredContent") or text


if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
    sys.exit(__doc__)
rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "wb", "version": "1"}})
rpc("notifications/initialized", notify=True)
tools = {t["name"]: t for t in rpc("tools/list")["tools"]}
name = sys.argv[1]
if name == "tools":
    for t in tools.values():
        print(f"{t['name']}({', '.join(t['inputSchema'].get('properties', {}))})")
    sys.exit()
if name not in tools:
    sys.exit(f"quran: no tool named {name}; see wb quran tools")
args = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
if "grounding_nonce" in tools[name]["inputSchema"].get("properties", {}):  # the server wants its rules read first
    found = re.search(r"gnd-\w+", json.dumps(call("fetch_grounding_rules", {})))
    if found:
        args.setdefault("grounding_nonce", found.group())
out = call(name, args)
print(out if isinstance(out, str) else json.dumps(out, ensure_ascii=False, indent=1))
