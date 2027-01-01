"""Traces the clinic's wall sculpture from its photograph, so the 3D version keeps its exact outline."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from skimage import filters, measure, morphology
R = Path(__file__).resolve().parents[2]
a = np.pad(np.asarray(Image.open(R / "public/brand/tooth-sculpture.webp").convert("RGBA"))[:, :, 3] / 255.0, 8)
# The cut between hair and face ends in a needle point, which cannot be bevelled, so it is rounded to a few pixels.
a = morphology.closing(np.pad(a > .5, 40), morphology.disk(11))[40:-40, 40:-40].astype(float)
h, w = a.shape; out = []
for c in measure.find_contours(filters.gaussian(a, 2), .5):
    if len(c) < 200: continue
    c = measure.approximate_polygon(c, .55)[:-1]
    area = .5 * np.sum(c[:, 1] * np.roll(c[:, 0], -1) - np.roll(c[:, 1], -1) * c[:, 0])
    out.append((area, [[round(float((x - w / 2) / h * 2), 4), round(float(-(y - h / 2) / h * 2), 4)] for y, x in c]))
out.sort(key=lambda o: -abs(o[0])); print([(round(o[0]), len(o[1])) for o in out])
(R / "src/components/three/outline.json").write_text(json.dumps([o[1] for o in out], separators=(",", ":")))
