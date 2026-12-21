---
name: capability-scout
description: Use on the weekly scheduled scout run, or when Abdo asks what's new, whether a better tool exists, or to add/evaluate a tool, MCP server, model or skill for his AI Workbench.
---

# Capability scout

Keeps Abdo's AI Workbench (`abdelkarim-git/abdo`, folder `ai-workbench/`) current: finds new or better tools, tests them, and integrates only what earns a place.

## Run
1. Restore: clone `abdelkarim-git/abdo` if missing, `bash ai-workbench/bootstrap.sh`, `. /opt/wb/env.sh`.
2. `wb doctor` to catch anything that broke; fix or record failures first.
3. `wb scout` writes `registry/SCOUT.md`: newer releases of tracked packages, and rising repos by topic.
4. Also search the web (Firecrawl or WebSearch) for the past month: new MCP servers, agent skills, open-source TTS/voice, video/motion tools, Arabic NLP, and anything matching Abdo's domains (OD/HR, recruitment, Qur'anic studies, marketing, design).

## Evaluate each candidate (keep at most 3 a week)
- Does it do something the registry can't, or do an existing job clearly better, free and self-hostable?
- Does it run here (4 CPU cores, no GPU, proxy with allowed hosts)?
- Install it in /opt/wb, write a smoke test, run it on a real sample. No test, no entry.

## Integrate
- Add to `registry/capabilities.yaml` (what, use_when, how, deps, tier, test) and to `bootstrap.sh` if `tier: always`.
- Move what it replaces to `retired_or_skipped` with the reason.
- `wb doctor`, then commit on a branch and open a pull request in `abdelkarim-git/abdo` titled "Scout: <date>", body listing additions, upgrades, retirements and anything needing Abdo (a blocked host, a sign-in, a paid plan).
- Never upgrade a package that breaks a pipeline test; pin it instead and note why.

## Report
One short message: what changed, what was rejected and why, what needs Abdo. Nothing to report means no message.
