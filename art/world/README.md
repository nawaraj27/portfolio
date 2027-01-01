# Sources of the 3D people and props

These scripts are kept for reference and are not needed to run the site. Run them from a working folder that holds the inputs listed in `docs/research.md`.

1. `build3.py` (Blender's Python package) builds the ten people on one skeleton and calls `simplehead.py`, `cast.py`, `craft.py` and `craft2.py`. It expects the VRoid sample in `src/vroid/`, the KayKit clips in `src/kaykit/` and painted textures in `out/`.
2. `simp.mjs <in> <out> .5` halves the detail, keeps moving face parts, and compresses. The result is `public/world/people.glb`.
3. `kit.mjs` picks models from the KayKit packs in `assets/` and writes `public/world/kit.glb`.
