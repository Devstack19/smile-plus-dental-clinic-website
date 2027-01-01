# 3D models

The teeth are built by code, not taken from a scan or a stock library.

1. `trace.py` traces the outline of the clinic's sculpture into `src/components/three/outline.json`.
2. `build.py` shapes the jaw, tooth, pulp, crown and implant and writes `public/models/*.bin`. It needs Python with `numpy`, `scikit-image`, `scipy` and `manifold3d`.
3. `node scripts/models/stills.mjs <folder>` renders a PNG of each step. Convert them to WebP as `public/models/<model>-<step>.webp`. They show before the 3D loads and where 3D is not available.

The running code is in `src/components/three`.
