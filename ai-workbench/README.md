# AI Workbench

A durable, self-describing toolchain that lets Claude turn intentions into finished work: research, documents, decks, diagrams, 3D animation, narration, music, captioned video, and data analysis, with Arabic as a first-class language.

```bash
bash bootstrap.sh && . /opt/wb/env.sh
wb help
wb demo pipelines/product_demo/examples/workbench.yaml out/ --preview
```

- `registry/capabilities.yaml`: what exists, when to use it, dependencies, smoke test. `wb doctor` turns it into `registry/REGISTRY.md` with live status.
- `pipelines/product_demo/`: spec.yaml to finished MP4 (script, neural voice, Blender 5 3D scenes, procedural score, ducking, loudness, captions, poster).
- `skills/`: sources of the Claude skills that call these tools.
- `CLAUDE.md`: operating rules for every Claude session.

See `pipelines/product_demo/README.md` for the spec format.
