"""Builds the teaching models in public/models from mathematical shapes. No scan or patient data is involved.

Shapes are signed distance fields (negative inside), turned into meshes, then cut with exact solid geometry so that
cross-sections are flat. 1 unit is about 7 mm; proportions follow a lower first molar. Simplified for teaching.

  pip install numpy scikit-image manifold3d
  python scripts/models/build.py
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage import measure
from manifold3d import Manifold, Mesh, CrossSection
OUT = Path(__file__).resolve().parents[2] / "public/models"

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lut(x, xs, ys): return PchipInterpolator(xs, ys)(np.clip(x, xs[0], xs[-1]))

CUSPS = [(-.37, .40, .98), (.10, .43, .96), (.47, .25, .90), (-.36, -.40, 1.06), (.26, -.41, 1.03)]  # MB DB D ML DL
def table(x, z, drop=0):
    """Chewing surface: five rounded cusps. The valleys where they meet are the fissures."""
    h = None
    for cx, cz, cy in CUSPS:
        d = np.sqrt((x - cx) ** 2 + (z - cz) ** 2 + .018)
        c = cy + .10 - .74 * d + .10 * np.cos(np.arctan2(z - cz, x - cx) * 3) * np.clip(d - .1, 0, .3) * .5
        h = c if h is None else -smin(-h, -c, .05)
    return h - drop
def side(x, y, z, grow=0):
    a = lut(y, [-.3, 0, .3, .62, .9, 1.15], [.60, .645, .745, .785, .735, .60]) + grow
    b = lut(y, [-.3, 0, .3, .62, .9, 1.15], [.57, .610, .700, .725, .650, .50]) + grow
    n = 2.7
    return ((np.abs(x / a) ** n + np.abs(z / b) ** n) ** (1 / n) - 1) * a
def roots(x, y, z):
    t = np.clip(-y / 2.0, 0, 1)
    def root(s, lean, hook, rx, rz):
        cx = s * (.30 + .17 * np.sin(t * 2.0)) + hook * t ** 2.2
        ax = lut(t, [0, .25, .6, .88, 1], [rx, rx * .95, rx * .66, rx * .40, rx * .22])
        az = lut(t, [0, .25, .6, .88, 1], [rz, rz * .97, rz * .74, rz * .44, rz * .24])
        groove = .05 * np.exp(-(z / .16) ** 2) * step(.1, .4, t)
        e = (np.sqrt(((x - cx) / (ax - groove)) ** 2 + (z / az) ** 2) - 1) * ax
        return smax(smax(e, y - .1, .05), -(y + 1.98 if s < 0 else y + 1.86), .12)
    return smin(root(-1, 0, .10, .315, .52), root(1, 0, .12, .30, .47), .10)
def dentine(x, y, z):
    inset = .015 + .17 * step(-.02, .55, y)
    crown = smax(side(x, y, z) + inset, y - (table(x, z) - .02 - .17), .09)
    crown = smax(crown, -(y + .52 - .10 * np.cos(x * 3)), .16)
    return smin(crown, roots(x, y, z), .13)
def crown_outer(x, y, z):
    return smax(smax(side(x, y, z), y - table(x, z), .07), -(y - .02 * 1 + .05 * np.cos(np.arctan2(z, x) * 2)), .02)
def canal(x, y, z, s, r0, r1, top=.05):
    t = np.clip(-y / 2.0, 0, 1); end = 1.90 if s < 0 else 1.78
    cx = s * (.30 + .17 * np.sin(t * 2.0)) + (.10 if s < 0 else .12) * t ** 2.2
    r = r0 + (r1 - r0) * np.clip(-y / end, 0, 1)
    return smax(np.sqrt((x - cx) ** 2 + (z * .8) ** 2) - r, smax(-(y + end), y - top, .02), .03)
def chamber(x, y, z, g=0):
    b = np.sqrt((x / (.40 + g)) ** 2 + (z / (.33 + g)) ** 2 + ((y - .02) / (.23 + g)) ** 2); d = (b - 1) * .23
    for cx, cz, cy in CUSPS:
        hx, hz = cx * .72, cz * .55; t = np.clip((y - .05) / .34, 0, 1)
        d = smin(d, smax(np.sqrt((x - hx * (.8 + .25 * t)) ** 2 + (z - hz) ** 2) - (.125 - .075 * t), smax(y - .36, -(y - .0), .03), .06), .10)
    return d
def pulp(x, y, z): return smin(smin(chamber(x, y, z), canal(x, y, z, -1, .105, .030), .07), canal(x, y, z, 1, .115, .034), .07)
def shaped(x, y, z): return smin(canal(x, y, z, -1, .135, .045, .0), canal(x, y, z, 1, .14, .048, .0), .01)
def access(x, y, z):
    r = .20 + .10 * np.clip((y - .1) / .8, 0, 1)
    return smax((np.sqrt((x / 1.25) ** 2 + z ** 2) - r), smax(y - 1.4, -(y + .1), .02), .03)
def stump(x, y, z):
    taper = .17 + .07 * np.clip(y / .8, 0, 1)
    c = smax(side(x, y, z) + .015 + taper * step(.03, .10, y), y - (.54 + .25 * (table(x, z) - .8)), .07)
    c = smax(c, -(y + .52 - .10 * np.cos(x * 3)), .16)
    return smin(c, roots(x, y, z), .13)
def box(x, y, z, hx, y0, y1, hz, r):
    q = [np.abs(x) - hx + r, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r, np.abs(z) - hz + r]
    return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def ridge(x): return .05 * np.cos(x * 2.3)
def bone(x, y, z): return smax(box(x, y, z, 1.35, -2.45, -.2, 1.0, .12), y + .36 + ridge(x) - .0, .06)
def gum(x, y, z):
    near = np.exp(-((np.sqrt(x ** 2 + (z * 1.05) ** 2) - .68) / .2) ** 2)
    top = -.10 + .17 * near * (.75 + .25 * np.cos(np.arctan2(z, x) * 2))
    return smax(box(x, y, z, 1.35, -1.2, .6, 1.0, .12), smax(y - top, -(y + .36 + ridge(x)) + .0, .03), .05)
def crown_implant(x, y, z):
    """Crown for an implant: narrows to the width of the abutment at the gum."""
    g = -.33 * (1 - step(-.2, .34, y))
    return smax(smax(side(x, np.maximum(y, 0), z, g), y - table(x, z), .07), -(y + .10), .03)
def gum_implant(x, y, z):
    near = np.exp(-((np.sqrt(x ** 2 + z ** 2) - .5) / .24) ** 2)
    return smax(box(x, y, z, 1.35, -1.2, .6, 1.0, .12), smax(y - (-.10 + .14 * near), -(y + .36 + ridge(x)), .03), .05)

def solid(f, lo, hi, h=.03, faces=7000):
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]
    X, Y, Z = np.meshgrid(*ax, indexing="ij", sparse=False)
    v, t, _, _ = measure.marching_cubes(f(X, Y, Z), 0, spacing=(h, h, h))
    v = v + np.array(lo)
    def make(t): g = Mesh(np.asarray(v, np.float32), np.asarray(t, np.uint32)); g.merge(); return Manifold(g)
    m = make(t)
    if m.volume() < 0: m = make(t[:, ::-1])
    tol = h * .02
    while m.num_tri() > faces and tol < h: m = m.simplify(tol); tol *= 1.25
    assert m.status().name == "NoError" and m.num_tri() > 50, (f.__name__, m.status(), m.num_tri())
    return m
def lathe(pts, n=48):  # pts: (radius, y) from bottom to top
    return CrossSection([np.array(pts)]).revolve(n).rotate((-90, 0, 0))

def pack(m, crease=38):
    """Splits normals at hard edges, then stores 16-bit positions, 8-bit normals and 16-bit indices."""
    g = m.to_mesh(); v = np.asarray(g.vert_properties)[:, :3]; t = np.asarray(g.tri_verts)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); area = np.linalg.norm(fn, axis=1); keep = area > 1e-9
    t, fn, area = t[keep], fn[keep], area[keep]; un = fn / area[:, None]
    around = [[] for _ in v]
    for i, tri in enumerate(t):
        for c in tri: around[c].append(i)
    cos, key, pos, nor, idx = np.cos(np.radians(crease)), {}, [], [], []
    for i, tri in enumerate(t):
        for c in tri:
            a = np.array(around[c]); a = a[un[a] @ un[i] > cos]; n = fn[a].sum(0); n /= np.linalg.norm(n) or 1
            q = tuple(np.round(n * 127).astype(int)); k = (int(c), q)
            if k not in key: key[k] = len(pos); pos.append(v[c]); nor.append(q)
            idx.append(key[k])
    pos = np.array(pos); lo, hi = pos.min(0), pos.max(0); span = np.maximum(hi - lo, 1e-6)
    assert len(pos) < 65536
    return {"lo": [round(float(a), 5) for a in lo], "span": [round(float(a), 5) for a in span], "v": len(pos), "i": len(idx)}, \
        np.round((pos - lo) / span * 65535).astype("<u2"), np.array(nor, dtype="i1"), np.array(idx, dtype="<u2")
def write(name, parts):
    head, body = {}, b""
    for k, m in parts.items():
        h, p, n, i = pack(m); h["at"] = len(body)
        # position, normal, index; each block padded to four bytes so the browser can view it in place
        for a in (p, n, i): b = a.tobytes(); body += b + b"\0" * (-len(b) % 4)
        head[k] = h
    j = json.dumps(head, separators=(",", ":")).encode(); j += b" " * (-len(j) % 4)
    raw = struct.pack("<I", len(j)) + j + body; z = gzip.compress(raw, 9, mtime=0)
    (OUT / f"{name}.bin").write_bytes(z); print(name, len(z) // 1024, "KB", {k: h["v"] for k, h in head.items()})

T_LO, T_HI = (-1, -2.15, -.95), (1, 1.25, .95)
den = solid(dentine, T_LO, T_HI, .026, 9000); out = solid(crown_outer, T_LO, T_HI, .022, 9000)
pul = solid(pulp, (-.9, -2.1, -.6), (.9, .7, .6), .016, 6000); ena = out - den
back = lambda m: m.trim_by_plane((0, 0, -1), 0)
front = lambda m: m.trim_by_plane((0, 0, 1), 0)
grown = solid(lambda *a: dentine(*a) - .045, (-1.1, -2.2, -1), (1.1, 1.2, 1), .03, 5000)
B_LO, B_HI = (-1.5, -2.6, -1.15), (1.5, .6, 1.15)
bon = solid(bone, B_LO, B_HI, .04, 2500); gm = solid(gum, B_LO, B_HI, .032, 6000)
den_h = den - pul
write("jaw", {"bone": back(bon - grown), "gum": back(gm - solid(lambda *a: np.minimum(dentine(*a), crown_outer(*a)) - .008, (-1.1, -2.2, -1), (1.1, 1.2, 1), .03, 5000))})
write("anatomy", {"enamelBack": back(ena), "dentineBack": back(den_h), "enamelFront": front(ena), "dentineFront": front(den_h), "pulp": pul})
acc = solid(access, (-.6, -.3, -.5), (.6, 1.6, .5), .02, 1500); shp = solid(shaped, (-.9, -2.1, -.4), (.9, .2, .4), .014, 3000)
chm = solid(lambda *a: chamber(*a, .02), (-.7, -.5, -.6), (.7, .7, .6), .02, 2500); hollow = acc + shp + chm
stp = solid(stump, T_LO, T_HI, .026, 8000); stp_g = solid(lambda *a: stump(*a) - .012, T_LO, T_HI, .026, 6000)
cap = solid(crown_outer, T_LO, T_HI, .022, 9000) - stp_g
fill = (acc + chm) - shp
write("canal", {"enamelOpen": back(ena - acc), "dentineOpen": back(den - hollow), "gutta": shp, "core": back(fill ^ out), "stumpBack": back(stp - hollow), "coreCut": back(fill ^ stp), "capBack": back(cap)})
write("crown", {"stump": stp, "cap": cap})
body = lathe([(0, -1.86), (.10, -1.84), (.17, -1.74), (.265, -1.2), (.285, -.3), (.285, -.2), (0, -.2)])
neck = lathe([(0, -.3), (.30, -.3), (.30, .0), (.34, .1), (0, .1)])
abut = lathe([(0, -.18), (.20, -.18), (.24, -.12), (.345, .04), (.345, .075), (.275, .10), (.205, .62), (.17, .66), (0, .66)])
hole = lathe([(0, -.19), (.212, -.19), (.252, -.12), (.357, .04), (.357, .085), (.287, .11), (.217, .63), (.18, .675), (0, .675)])
ci = solid(crown_implant, (-1, -.3, -.95), (1, 1.25, .95), .022, 9000)
write("implant", {"bone": back(bon - body.scale((1.06, 1.01, 1.06))), "gum": back(solid(gum_implant, B_LO, B_HI, .032, 6000) - neck.scale((1.02, 1, 1.02)) - ci.scale((1.01, 1, 1.01))), "abutment": abut, "crown": ci - hole})
