# AI Workbench: instructions for Claude sessions

This folder (`ai-workbench/` in the public repo `abdelkarim-git/abdo`) is Abdo's durable AI working environment. Never commit secrets here: the repo is public. Container disks are wiped, so everything that must survive lives here (code, registry, pipelines, skill sources) or in project memory.

## Start of any session that needs tools
1. `git clone --depth 1 https://github.com/abdelkarim-git/abdo ~/abdo` if missing, then `bash ~/abdo/ai-workbench/bootstrap.sh` (idempotent; ~5 min cold, seconds warm). Then `. /opt/wb/env.sh`. The Default environment's setup script only clones the repo and links `wb` (under 1 s), so new threads start fast; run the bootstrap on demand when a task needs the tools. Never put the bootstrap back in the setup script: it exceeded the 600 s startup limit on 2026-12-22.
2. `wb doctor --quick` only when you need to know what works today; it rewrites `registry/REGISTRY.md`.
3. Read `registry/REGISTRY.md` to pick tools. Prefer a pipeline (`wb demo`, …) over ad-hoc scripts.

## Working rules
- Abdo wants finished outcomes, not instructions. Only stop for sign-ins, permissions, spending, or irreversible/outward actions (sending, publishing, posting ads).
- Prefer free, open-source, self-hosted tools. Connectors (Canva, Figma, Opus Growth, Google Workspace, Firecrawl) are for his accounts and live data.
- Arabic-first work: Pillow has raqm shaping; Blender cannot shape Arabic, so render Arabic text to PNG first (the demo pipeline does this). Fonts: Amiri, KacstOne, Noto.
- No GPU and 4 cores: Cycles CPU only (EEVEE is slower in software GL). Preview at 480x270, final 1280x720 at 6-10 samples. Long renders: run in background with a long timeout, resumable (`use_overwrite=False`).
- Playwright: launch Chromium with `executable_path=os.environ["CHROME_PATH"]` (browsers are preinstalled in /opt/pw-browsers).
- Run Python with `-I` when the working directory contains stray .py files.
- Network: Hugging Face CDN hosts (`us.aws.cdn.hf.co`, `cas-server.xethub.hf.co`) were allowed in the Default environment on 2026-12-21; Whisper/Piper/fastembed models need them. edge-tts needs the proxy CA appended to certifi (bootstrap does it).

## Quality standards (hard rules from Abdo)
- `standards/WRITING.md`: no AI writing patterns, ever; set purpose, audience and register first; `wb lint-writing` must pass.
- `standards/REFERENCES.md`: professional work is the floor. Benchmark every piece against the named references for its purpose.
- Work method: Plan (and verify the plan) → Validate with samples and screenshots → Execute, each stage with SMART exit criteria (`pipelines/motion/STANDARD.md`).

## Adding a capability
1. Add an entry to `registry/capabilities.yaml` with a `test` command.
2. If it needs installing, add it to `bootstrap.sh` (keep it idempotent).
3. Run `wb doctor`, commit both files. Retire redundant tools under `retired_or_skipped` with the reason.

## Discovery
`wb scout` writes `registry/SCOUT.md` (new releases of tracked packages + rising repos by topic). A weekly scheduled session runs it, evaluates the best candidates against the registry, and opens a PR with changes (see `skills/capability-scout/SKILL.md`).

## Skills
`skills/` holds the sources of Abdo's claude.ai skills that drive this workbench: `ai-workbench` (restore + routing), `demo-video-producer`, `capability-scout`.
