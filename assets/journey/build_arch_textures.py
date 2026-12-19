"""Generate museum-grade carved sandstone PBR relief & botanical textures
for the Happiness Projects opening heritage arch.

Uses smooth polyline-SDF vine scrolls, layered lotus rosettes, acanthus
capital leaves, and a sculpted kalasha keystone crest — zero sharp cutoffs,
strong negative-space crevice AO, crisp OpenGL tangent-space normal maps.
"""
from __future__ import annotations

import math
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent / "arch_textures"
OUT.mkdir(parents=True, exist_ok=True)


def _hash2(ix: np.ndarray, iy: np.ndarray, seed: int = 0) -> np.ndarray:
    n = ix * 374761393 + iy * 668265263 + seed * 1442695041
    n = (n ^ (n >> 13)) * 1274126177
    n = n ^ (n >> 16)
    return ((n & 0x7FFFFFFF).astype(np.float32)) / float(0x7FFFFFFF)


def value_noise(x: np.ndarray, y: np.ndarray, seed: int = 0, period_x: int = 0, period_y: int = 0) -> np.ndarray:
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = (x - ix).astype(np.float32)
    fy = (y - iy).astype(np.float32)
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    ix0, ix1 = ix, ix + 1
    iy0, iy1 = iy, iy + 1
    if period_x > 0:
        ix0 %= period_x
        ix1 %= period_x
    if period_y > 0:
        iy0 %= period_y
        iy1 %= period_y
    v00 = _hash2(ix0, iy0, seed)
    v10 = _hash2(ix1, iy0, seed)
    v01 = _hash2(ix0, iy1, seed)
    v11 = _hash2(ix1, iy1, seed)
    return (v00 * (1 - ux) + v10 * ux) * (1 - uy) + (v01 * (1 - ux) + v11 * ux) * uy


def fbm(u: np.ndarray, v: np.ndarray, base_freq: int = 8, octaves: int = 4, seed: int = 1, tile: bool = False) -> np.ndarray:
    out = np.zeros_like(u, dtype=np.float32)
    amp = 0.5
    norm = 0.0
    freq = base_freq
    for i in range(octaves):
        p = freq if tile else 0
        out += amp * value_noise(u * freq, v * freq, seed + i * 31, p, p)
        norm += amp
        amp *= 0.5
        freq *= 2
    return out / norm


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def ridge_profile(d: np.ndarray, width: float, power: float = 0.55) -> np.ndarray:
    """Turn a distance field into a sculpted rounded sandstone ridge [0..1]."""
    t = np.clip(1.0 - d / (width + 1e-6), 0.0, 1.0)
    return np.power(t * t * (3.0 - 2.0 * t), power)


def stamp_curve(
    h: np.ndarray,
    x_grid: np.ndarray,
    y_grid: np.ndarray,
    pts: list[tuple[float, float]],
    w0: float,
    w1: float,
    h0: float = 0.85,
    h1: float = 0.72,
    groove: float = 0.0,
):
    """Stamp a smooth tapered rounded relief ridge along a 2D polyline onto heightfield h."""
    if len(pts) < 2:
        return
    # Compute bounding box to skip irrelevant pixels (huge speedup!)
    pad = max(w0, w1) * 1.4
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    xmin, xmax = min(xs) - pad, max(xs) + pad
    ymin, ymax = min(ys) - pad, max(ys) + pad

    x1d = x_grid[0, :]
    y1d = y_grid[:, 0]
    ix0 = max(0, int(np.searchsorted(x1d, xmin)) - 1)
    ix1 = min(h.shape[1], int(np.searchsorted(x1d, xmax)) + 1)
    iy0 = max(0, int(np.searchsorted(y1d, ymin)) - 1)
    iy1 = min(h.shape[0], int(np.searchsorted(y1d, ymax)) + 1)
    if ix1 <= ix0 or iy1 <= iy0:
        return

    px = x_grid[iy0:iy1, ix0:ix1]
    py = y_grid[iy0:iy1, ix0:ix1]
    sub_h = h[iy0:iy1, ix0:ix1]
    n_seg = len(pts) - 1
    for i in range(n_seg):
        ax, ay = pts[i]
        bx, by = pts[i + 1]
        dx, dy = bx - ax, by - ay
        len2 = dx * dx + dy * dy + 1e-12
        t = np.clip(((px - ax) * dx + (py - ay) * dy) / len2, 0.0, 1.0)
        u = (i + t) / n_seg
        cx = ax + t * dx
        cy = ay + t * dy
        d = np.sqrt((px - cx) ** 2 + (py - cy) ** 2)
        w = w0 * (1.0 - u) + w1 * u
        hh = h0 * (1.0 - u) + h1 * u
        val = ridge_profile(d, w, 0.45) * hh
        if groove > 0.0:
            g = np.exp(-((d / (w * 0.28 + 1e-5)) ** 2))
            val -= groove * g * smoothstep(0.08, 0.22, u) * smoothstep(0.92, 0.78, u)
        np.maximum(sub_h, val, out=sub_h)


def spiral_pts(cx: float, cy: float, r0: float, r1: float, a0: float, a1: float, steps: int = 30) -> list[tuple[float, float]]:
    pts = []
    for i in range(steps):
        t = i / (steps - 1)
        r = r0 * (1.0 - t) + r1 * t
        a = a0 + (a1 - a0) * t
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def height_to_normal(h: np.ndarray, strength: float = 14.0, tile: bool = False) -> np.ndarray:
    if tile:
        dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * strength
        dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * strength
    else:
        dx = np.gradient(h, axis=1) * strength
        dy = np.gradient(h, axis=0) * strength
    nx = -dx
    ny = dy
    nz = np.ones_like(h, dtype=np.float32)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    rgb = np.stack([nx * inv * 0.5 + 0.5, ny * inv * 0.5 + 0.5, nz * inv * 0.5 + 0.5], axis=-1)
    return (np.clip(rgb, 0.0, 1.0) * 255.0).astype(np.uint8)


def stone_shade(h: np.ndarray, u: np.ndarray, v: np.ndarray, seed: int = 10, relief_ao: float = 0.88) -> tuple[np.ndarray, np.ndarray]:
    """Convert relief heightfield [0..1] into sunlit warm cream sandstone + crisp carved AO."""
    strata = fbm(u * 0.6, v * 3.0 + 0.1 * fbm(u, v, 5, 2, seed + 3), 5, 3, seed)
    grain = fbm(u, v, 36, 3, seed + 7)
    blotch = fbm(u, v, 5, 3, seed + 17)
    speck = value_noise(u * 190.0, v * 190.0, seed + 29)
    pits = smoothstep(0.92, 0.99, speck)

    # Local concavity & ridge highlight
    pad = np.pad(h, 5, mode="edge")
    blur = (
        pad[0:-10, 0:-10] + pad[0:-10, 5:-5] + pad[0:-10, 10:] +
        pad[5:-5, 0:-10] + pad[5:-5, 5:-5] + pad[5:-5, 10:] +
        pad[10:, 0:-10] + pad[10:, 5:-5] + pad[10:, 10:]
    ) / 9.0
    cavity = np.clip((blur - h) * 3.8, 0.0, 1.0)
    ridge = np.clip((h - blur) * 3.2, 0.0, 1.0)

    # Authentic South-Indian carved cream sandstone palette matching reference image
    cream_hi = np.array([0.968, 0.892, 0.772], dtype=np.float32)   # sunlit crest
    cream_mid = np.array([0.906, 0.802, 0.654], dtype=np.float32)  # primary stone
    ochre_mid = np.array([0.742, 0.585, 0.405], dtype=np.float32)  # mid recess
    umber_ao = np.array([0.445, 0.295, 0.168], dtype=np.float32)   # deep carved shadow

    base = cream_mid * (1.0 - blotch[..., None] * 0.20) + ochre_mid * (blotch[..., None] * 0.20)
    base *= (0.955 + 0.085 * strata[..., None])
    base *= (0.965 + 0.070 * grain[..., None])

    depth_t = np.clip(np.power(1.0 - h, 1.25) * 0.88 + cavity * relief_ao * 0.62, 0.0, 1.0)
    col = base * (1.0 - depth_t[..., None]) + umber_ao * depth_t[..., None]
    col = col * (1.0 - ridge[..., None] * 0.42) + cream_hi * (ridge[..., None] * 0.42)
    # Brighten raised flat frame slightly
    col = col * (1.0 - 0.18 * smoothstep(0.75, 0.96, h)[..., None]) + cream_hi * (0.18 * smoothstep(0.75, 0.96, h)[..., None])
    col *= (1.0 - 0.11 * pits[..., None])

    rough = 0.68 + 0.20 * (1.0 - h) + 0.06 * grain + 0.08 * pits - 0.07 * ridge
    return (np.clip(col, 0.0, 1.0) * 255.0).astype(np.uint8), (np.clip(rough, 0.40, 0.96) * 255.0).astype(np.uint8)


def save_map(name: str, albedo: np.ndarray, height: np.ndarray, rough: np.ndarray, n_strength: float = 18.0, tile: bool = False):
    Image.fromarray(albedo, mode="RGB").save(OUT / f"{name}_albedo.png")
    Image.fromarray(height_to_normal(height, n_strength, tile=tile), mode="RGB").save(OUT / f"{name}_normal.png")
    Image.fromarray(rough, mode="L").save(OUT / f"{name}_rough.png")


def build_sandstone_base():
    res = 1024
    y, x = np.mgrid[0:res, 0:res].astype(np.float32) / res
    strata_t = fbm(x, y, 6, 4, 11, tile=True)
    grain_t = fbm(x, y, 24, 4, 23, tile=True)
    micro_t = fbm(x, y, 64, 3, 37, tile=True)
    band = 0.5 + 0.5 * np.sin((y * 10.0 + strata_t * 1.4) * math.tau)
    h = 0.55 + 0.14 * strata_t + 0.11 * grain_t + 0.07 * micro_t + 0.05 * band
    speck = value_noise(x * 128.0, y * 128.0, 41, 128, 128)
    pits = smoothstep(0.91, 0.99, speck)
    h = np.clip(h - 0.15 * pits, 0.0, 1.0)

    c_hi = np.array([0.962, 0.885, 0.762], dtype=np.float32)
    c_mid = np.array([0.902, 0.802, 0.658], dtype=np.float32)
    c_low = np.array([0.818, 0.702, 0.552], dtype=np.float32)
    t = np.clip(0.38 + 0.42 * strata_t + 0.20 * band, 0.0, 1.0)
    col = c_low * (1.0 - t[..., None]) + c_mid * t[..., None]
    col = col * (1.0 - 0.22 * grain_t[..., None]) + c_hi * (0.22 * grain_t[..., None])
    col *= (1.0 - 0.09 * pits[..., None])
    rough = 0.68 + 0.14 * (1.0 - h) + 0.06 * micro_t + 0.07 * pits
    save_map("sandstone_base", (np.clip(col, 0, 1) * 255).astype(np.uint8), h, (np.clip(rough, 0.48, 0.94) * 255).astype(np.uint8), n_strength=5.5, tile=True)


def _rosette_height(lx: np.ndarray, ly: np.ndarray, r_outer: float = 0.40, n_petals: int = 8) -> np.ndarray:
    """Crisp South-Indian layered lotus medallion with clean recessed petal valleys."""
    rr = np.sqrt(lx * lx + ly * ly + 1e-8)
    ang = np.arctan2(ly, lx)
    h = np.zeros_like(lx, dtype=np.float32)

    # Outer 8 rounded lotus petals with deep valley separation
    p1 = np.abs(np.cos(ang * n_petals * 0.5))
    valley = smoothstep(0.18, 0.42, p1)
    r_p1 = r_outer * (0.52 + 0.48 * np.power(p1, 0.52))
    outer_mask = smoothstep(r_p1 + 0.012, r_p1 - 0.018, rr) * valley
    arch_dome = np.sin(np.clip(rr / (r_p1 + 1e-5), 0.0, 1.0) * math.pi)
    outer_h = outer_mask * (0.28 + 0.44 * arch_dome + 0.18 * np.power(p1, 0.45))
    # Subtle crisp center vein ridge down each outer petal
    outer_h += outer_mask * 0.10 * np.power(p1, 8.0) * smoothstep(0.12, 0.25, rr) * smoothstep(r_p1, r_p1 - 0.06, rr)
    h = np.maximum(h, outer_h)

    # Inner offset crown of 8 smaller raised lotus petals
    p2 = np.abs(np.cos((ang + math.pi / n_petals) * n_petals * 0.5))
    val2 = smoothstep(0.18, 0.45, p2)
    r_p2 = r_outer * 0.59 * (0.48 + 0.52 * np.power(p2, 0.60))
    inner_mask = smoothstep(r_p2 + 0.010, r_p2 - 0.015, rr) * val2
    dom2 = np.sin(np.clip(rr / (r_p2 + 1e-5), 0.0, 1.0) * math.pi)
    h = np.maximum(h, inner_mask * (0.48 + 0.38 * dom2 + 0.12 * p2))

    # Recessed collar moat around center seed button
    moat = np.exp(-(((rr - r_outer * 0.24) / 0.022) ** 2))
    h *= (1.0 - 0.52 * moat)
    # Beaded ring + domed seed pod center
    bead_ang = np.abs(np.cos(ang * 6.0))
    bead_ring = ridge_profile(np.abs(rr - r_outer * 0.19), 0.026, 0.5) * (0.68 + 0.26 * bead_ang)
    h = np.maximum(h, bead_ring)
    dome = smoothstep(r_outer * 0.16, 0.0, rr)
    h = np.maximum(h, 0.35 + 0.62 * np.power(dome, 0.55) * (rr < r_outer * 0.16))
    return np.clip(h, 0.0, 1.0)


def build_rosette_panel():
    res = 1024
    y, x = np.mgrid[0:res, 0:res].astype(np.float32) / res
    lx = x - 0.5
    ly = y - 0.5
    edge = np.maximum(np.abs(lx), np.abs(ly))

    h = np.full_like(x, 0.06)
    h = np.maximum(h, _rosette_height(lx, ly, r_outer=0.39, n_petals=8) * 0.90)
    # Subtle carved corner trefoil buds
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            cd = np.sqrt((lx - sx * 0.36) ** 2 + (ly - sy * 0.36) ** 2)
            h = np.maximum(h, ridge_profile(cd, 0.065, 0.6) * 0.62)
    # Bold beveled square perimeter molding frame
    frame_bead = ridge_profile(np.abs(edge - 0.425), 0.020, 0.55) * 0.90
    h = np.maximum(h, frame_bead)
    h = np.where(edge > 0.445, 0.96, h)
    h *= (1.0 - 0.28 * smoothstep(0.39, 0.405, edge) * (1.0 - smoothstep(0.405, 0.425, edge)))
    h += 0.03 * (fbm(x, y, 24, 3, 71) - 0.5)
    h = np.clip(h, 0.0, 1.0)

    albedo, rough = stone_shade(h, x, y, seed=71, relief_ao=0.92)
    save_map("rosette_panel", albedo, h, rough, n_strength=26.0)


def build_pilaster_scroll():
    """Tall graceful carved floral vine scroll panel matching ref_arch_pillar.png."""
    W, H = 512, 1536
    # Use isotropic coordinates x in [0, 1], y in [0, 3]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xg = xx / W
    yg = (yy / H) * 3.0
    h = np.full_like(xg, 0.07)

    # Graceful main undulating S-vine stem running vertically up the panel
    stem = [(0.50 + 0.21 * math.sin((i / 90.0) * 5.0 * math.pi + 0.3), 0.14 + (i / 90.0) * 2.72) for i in range(91)]
    stamp_curve(h, xg, yg, stem, 0.044, 0.044, 0.88, 0.88, groove=0.14)

    # 5 floral spiral scroll bays alternating left & right
    for i in range(5):
        cy = 0.41 + i * 0.545
        sgn = 1.0 if i % 2 == 0 else -1.0
        cx = 0.50 + sgn * 0.04
        # Sweeping volute spiral curling into center rosette bud
        sp = spiral_pts(cx, cy, 0.27, 0.035, math.pi * (0.15 if sgn > 0 else 1.15), math.pi * (2.65 if sgn > 0 else -1.35), steps=36)
        stamp_curve(h, xg, yg, sp, 0.038, 0.022, 0.86, 0.72, groove=0.10)
        # Carved 6-petal lotus flower nestled at scroll eye
        med = _rosette_height(xg - cx, yg - cy, r_outer=0.145, n_petals=6) * 0.90
        np.maximum(h, med, out=h)
        # Flanking arching acanthus leaf curls opposite the main coil
        leaf_c = spiral_pts(0.50 - sgn * 0.20, cy + 0.13, 0.14, 0.02, -0.4 * sgn, 2.5 * sgn, steps=24)
        stamp_curve(h, xg, yg, leaf_c, 0.034, 0.015, 0.76, 0.62)
        leaf_c2 = spiral_pts(0.50 - sgn * 0.20, cy - 0.13, 0.13, 0.02, 0.5 * sgn, -2.3 * sgn, steps=22)
        stamp_curve(h, xg, yg, leaf_c2, 0.032, 0.014, 0.74, 0.60)
        # Small blossom dots at outer corners
        for bx, by in ((0.50 - sgn * 0.28, cy + 0.24), (0.50 + sgn * 0.28, cy - 0.23)):
            bd = np.sqrt((xg - bx) ** 2 + (yg - by) ** 2)
            np.maximum(h, ridge_profile(bd, 0.042, 0.6) * 0.74, out=h)

    # Raised stepped side & end border molding frame
    h = np.where((xg < 0.095) | (xg > 0.905) | (yg < 0.095) | (yg > 2.905), 0.96, h)
    frame_d = np.minimum.reduce([np.abs(xg - 0.115), np.abs(xg - 0.885), np.abs(yg - 0.115), np.abs(yg - 2.885)])
    np.maximum(h, ridge_profile(frame_d, 0.028, 0.55) * 0.88, out=h)
    h += 0.03 * (fbm(xg, yg, 20, 3, 101) - 0.5)
    h = np.clip(h, 0.0, 1.0)

    albedo, rough = stone_shade(h, xg, yg, seed=101, relief_ao=0.92)
    save_map("pilaster_scroll", albedo, h, rough, n_strength=26.0)


def build_archivolt_scroll():
    """Crisp continuous intertwining S-scroll / figure-8 vine frieze matching ref_arch_top.png."""
    W, H = 2048, 384
    # Isotropic coords: x in [0, W/H = 5.333], y in [0, 1]
    aspect = W / H
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xg = (xx / W) * aspect
    yg = yy / H
    h = np.full_like(xg, 0.07)

    # Twin clean sine wave ribbons creating 10 wide open oval figure-8 medallions!
    n_bays = 10
    bay_w = aspect / n_bays
    wave1 = [(i / 180.0 * aspect, 0.50 + 0.255 * math.sin((i / 180.0) * n_bays * math.pi)) for i in range(181)]
    wave2 = [(i / 180.0 * aspect, 0.50 - 0.255 * math.sin((i / 180.0) * n_bays * math.pi)) for i in range(181)]
    stamp_curve(h, xg, yg, wave1, 0.052, 0.052, 0.90, 0.90, groove=0.14)
    stamp_curve(h, xg, yg, wave2, 0.048, 0.048, 0.84, 0.84, groove=0.12)

    # Graceful spiral volute curl + central carved bud nested inside every oval pocket
    for i in range(n_bays):
        cx = (i + 0.5) * bay_w
        sgn = 1.0 if i % 2 == 0 else -1.0
        sp = spiral_pts(cx, 0.50, 0.165, 0.025, 0.3 * sgn, (math.tau * 1.45) * sgn, steps=26)
        stamp_curve(h, xg, yg, sp, 0.036, 0.018, 0.82, 0.70)
        # Small round lotus bud center
        bd = np.sqrt((xg - cx) ** 2 + (yg - 0.50) ** 2)
        np.maximum(h, ridge_profile(bd, 0.052, 0.55) * 0.88, out=h)
        # Tiny corner spandrel curls along top & bottom edges at crossing nodes
        nx = i * bay_w
        for ey in (0.20, 0.80):
            ed = np.sqrt((xg - nx) ** 2 + (yg - ey) ** 2)
            np.maximum(h, ridge_profile(ed, 0.052, 0.65) * 0.72, out=h)

    # Crisp raised top & bottom archivolt border fillets
    h = np.where((yg < 0.085) | (yg > 0.915), 0.96, h)
    edge_d = np.minimum(np.abs(yg - 0.105), np.abs(yg - 0.895))
    np.maximum(h, ridge_profile(edge_d, 0.032, 0.55) * 0.88, out=h)
    h += 0.03 * (fbm(xg, yg, 18, 3, 131) - 0.5)
    h = np.clip(h, 0.0, 1.0)

    albedo, rough = stone_shade(h, xg, yg, seed=131, relief_ao=0.92)
    save_map("archivolt_scroll", albedo, h, rough, n_strength=26.0)


def build_capital_frieze():
    """Sculpted scalloped lotus-petal / acanthus fan frieze beneath the capital abacus."""
    W, H = 1024, 256
    aspect = W / H
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xg = (xx / W) * aspect
    yg = yy / H  # 0 top -> 1 bottom
    h = np.full_like(xg, 0.08)

    # 8 broad rounded arching carved acanthus/lotus leaves with deep dark valleys
    n_leaves = 8
    lw = aspect / n_leaves
    for i in range(n_leaves):
        cx = (i + 0.5) * lw
        dx = xg - cx
        # Pointed rounded lotus-petal arch silhouette
        t_y = np.clip((0.90 - yg) / 0.76, 0.0, 1.0)  # 0 bottom -> 1 top tip
        half_w = lw * 0.43 * np.sin(np.power(1.0 - t_y * 0.92, 0.55) * math.pi * 0.52)
        in_leaf = smoothstep(half_w + 0.015, half_w - 0.025, np.abs(dx)) * smoothstep(0.10, 0.16, yg) * smoothstep(0.92, 0.86, yg)
        # Sculpted rounded pillow dome + delicate radiating vertical leaf flutes
        dome = np.clip(np.cos(np.clip(dx / (half_w + 1e-4), -1.0, 1.0) * math.pi * 0.5), 0.0, 1.0)
        flutes = 0.5 + 0.5 * np.cos((dx / (half_w + 1e-4)) * math.pi * 3.0)
        leaf_h = in_leaf * (0.28 + 0.56 * np.power(dome, 0.65) + 0.12 * flutes * (1.0 - t_y * 0.4))
        np.maximum(h, leaf_h, out=h)
        # Sharp raised dart stem tucked in valley between petals
        dx_d = xg - i * lw
        dart_w = 0.042 * (1.0 - 0.65 * (1.0 - yg))
        dart = ridge_profile(np.abs(dx_d), dart_w, 0.55) * smoothstep(0.28, 0.45, yg) * smoothstep(0.92, 0.84, yg) * 0.72
        np.maximum(h, dart, out=h)

    h = np.where((yg < 0.10) | (yg > 0.90), 0.96, h)
    h += 0.03 * (fbm(xg, yg, 18, 3, 151) - 0.5)
    h = np.clip(h, 0.0, 1.0)

    albedo, rough = stone_shade(h, xg, yg, seed=151, relief_ao=0.90)
    save_map("capital_frieze", albedo, h, rough, n_strength=24.0)


def build_keystone_crest():
    """Sculpted temple kalasha / lotus bud crest inside flared keystone frame — zero hard cutoffs!"""
    res = 1024
    yg, xg = np.mgrid[0:res, 0:res].astype(np.float32) / res
    lx = xg - 0.5
    ly = yg - 0.5  # -0.5 top, +0.5 bottom

    half_w = 0.37 - 0.08 * (ly + 0.5)
    edge_x = np.abs(lx) / half_w
    edge_y = np.abs(ly) / 0.41
    frame_metric = np.maximum(edge_x, edge_y)

    h = np.full_like(xg, 0.07)

    # 1. Stepped carved pedestal base
    base_d = np.maximum(np.abs(lx) / 0.18, np.abs(ly - 0.285) / 0.048)
    np.maximum(h, smoothstep(1.18, 0.72, base_d) * 0.78, out=h)
    base_bead = ridge_profile(np.abs(ly - 0.232), 0.022, 0.55) * smoothstep(0.18, 0.11, np.abs(lx)) * 0.85
    np.maximum(h, base_bead, out=h)

    # 2. Fluted sacred kalasha vessel body
    vy = (ly - 0.095) / 0.155
    vx = lx / (0.165 * np.sqrt(np.clip(1.0 - vy * vy * 0.78, 0.08, 1.0)))
    vessel = np.clip(1.0 - (vx * vx + vy * vy), 0.0, 1.0)
    flutes = 0.5 + 0.5 * np.cos(lx * 50.0)
    np.maximum(h, np.power(vessel, 0.48) * (0.76 + 0.18 * flutes) * (np.abs(vy) < 1.0), out=h)

    # 3. Layered flaring lotus petals crowning the vessel
    for k, ang in enumerate([-0.92, -0.46, 0.0, 0.46, 0.92]):
        sp = 1.0 - 0.16 * abs(ang)
        px = lx - math.sin(ang) * 0.105
        py = ly + 0.045
        rx = px * math.cos(ang * 0.55) + py * math.sin(ang * 0.55)
        ry = -px * math.sin(ang * 0.55) + py * math.cos(ang * 0.55)
        pw = 0.068 * sp * (1.0 - 0.36 * np.clip(-ry / 0.18, 0.0, 1.0))
        pd = np.sqrt((rx / (pw + 1e-5)) ** 2 + ((ry + 0.05) / (0.155 * sp)) ** 2)
        np.maximum(h, smoothstep(1.12, 0.25, pd) * (0.86 - 0.04 * abs(k - 2)), out=h)

    # 4. Peaked sacred lotus bud / flame finial at top center
    fy = (ly + 0.215) / 0.15
    fw = 0.072 * np.clip(1.0 - np.abs(fy + 0.10) * 0.85, 0.02, 1.0)
    fd = np.abs(lx) / fw
    finial = smoothstep(1.1, 0.2, fd) * smoothstep(1.05, 0.35, np.abs(fy))
    np.maximum(h, finial * 0.96, out=h)

    # 5. Smoothly tapered symmetric acanthus side scrolls (polyline SDF -> zero flat cutoffs!)
    for sgn in (-1.0, 1.0):
        low_scroll = spiral_pts(0.50 + sgn * 0.19, 0.64, 0.135, 0.022, (0.2 if sgn > 0 else math.pi - 0.2), (0.2 + math.tau * 1.45 if sgn > 0 else math.pi - 0.2 - math.tau * 1.45), steps=30)
        stamp_curve(h, xg, yg, low_scroll, 0.036, 0.016, 0.80, 0.68)
        up_curl = spiral_pts(0.50 + sgn * 0.175, 0.38, 0.115, 0.018, (math.pi * 0.85 if sgn > 0 else math.pi * 0.15), (math.pi * 0.85 - math.tau * 1.25 if sgn > 0 else math.pi * 0.15 + math.tau * 1.25), steps=26)
        stamp_curve(h, xg, yg, up_curl, 0.028, 0.014, 0.76, 0.62)

    # Bold beveled trapezoidal frame border
    h = np.where(frame_metric > 1.0, 0.96, h)
    np.maximum(h, ridge_profile(np.abs(frame_metric - 0.965), 0.055, 0.55) * 0.90, out=h)
    h += 0.03 * (fbm(xg, yg, 22, 3, 173) - 0.5)
    h = np.clip(h, 0.0, 1.0)

    albedo, rough = stone_shade(h, xg, yg, seed=173, relief_ao=0.92)
    save_map("keystone_crest", albedo, h, rough, n_strength=26.0)


def build_vine_leaf():
    res = 512
    yy, xx = np.mgrid[0:res, 0:res].astype(np.float32) / res
    lx = (xx - 0.5) * 2.0
    ly = 1.0 - yy

    t = np.clip((ly - 0.06) / 0.88, 0.0, 1.0)
    profile = np.sin(np.power(t, 0.60) * math.pi) * (0.68 - 0.14 * t)
    curve_x = 0.045 * np.sin(t * math.pi * 1.1)
    dx = np.abs(lx - curve_x)
    alpha = smoothstep(-0.02, 0.025, profile - dx) * smoothstep(0.05, 0.09, ly) * smoothstep(0.96, 0.91, ly)

    vein_mid = np.exp(-((dx / 0.020) ** 2))
    vein_lat = np.power(np.abs(np.sin((t * 10.0 - dx * 5.0) * math.pi)), 14.0) * smoothstep(0.08, 0.45, profile - dx)
    tone = 0.64 + 0.36 * (1.0 - dx / (profile + 1e-4))
    col_dark = np.array([0.13, 0.31, 0.05], dtype=np.float32)
    col_mid = np.array([0.27, 0.53, 0.11], dtype=np.float32)
    col_hi = np.array([0.55, 0.76, 0.22], dtype=np.float32)
    col = col_dark * (1.0 - t[..., None] * 0.65) + col_mid * (t[..., None] * 0.65)
    col *= (0.80 + 0.30 * tone[..., None])
    col = col * (1.0 - 0.38 * vein_mid[..., None]) + col_hi * (0.38 * vein_mid[..., None])
    col = col * (1.0 - 0.20 * vein_lat[..., None]) + col_hi * (0.20 * vein_lat[..., None])

    stem = (np.abs(lx) < 0.026) & (ly < 0.12) & (ly > 0.01)
    alpha = np.where(stem, 1.0, alpha)
    col = np.where(stem[..., None], np.array([0.22, 0.36, 0.09]), col)
    rgba = np.dstack([(np.clip(col, 0, 1) * 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    Image.fromarray(rgba, mode="RGBA").save(OUT / "vine_leaf.png")


def build_palm_frond():
    """Graceful feathery tropical palm frond with natural airy leaflets well inside bounds."""
    W, H = 512, 768
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / W
    v = 1.0 - yy / H
    lx = (u - 0.5) * 2.0

    stem_w = 0.026 * (1.0 - 0.78 * v)
    alpha = smoothstep(stem_w + 0.008, stem_w - 0.004, np.abs(lx)) * smoothstep(0.01, 0.05, v) * smoothstep(0.95, 0.88, v)
    col = np.full((H, W, 3), np.array([0.24, 0.46, 0.11], dtype=np.float32))

    for i in range(12):
        t0 = 0.12 + i * 0.062
        env = math.sin(0.22 + (i / 11.0) * math.pi * 0.82)
        length = 0.82 * env
        angle = 0.46 + (i / 11.0) * 0.52  # wider near base, sharper near tip
        ca, sa = math.cos(angle), math.sin(angle)
        for sgn in (-1.0, 1.0):
            dx = lx * sgn
            dy = v - t0
            along = dx * ca + dy * sa
            # Gentle graceful droop curve along each leaflet
            across = -dx * sa + dy * ca + 0.07 * (along / (length + 1e-4)) ** 2
            s = np.clip(along / (length + 1e-4), 0.0, 1.0)
            lw = 0.032 * np.sin(np.power(s, 0.52) * math.pi)
            lm = smoothstep(lw + 0.007, lw - 0.005, np.abs(across)) * (along > 0.0) * (along < length)
            shade = 0.72 + 0.36 * (1.0 - np.abs(across) / (lw + 1e-4))
            lcol = (np.array([0.16, 0.38, 0.08]) * (1 - s[..., None]) + np.array([0.44, 0.67, 0.18]) * s[..., None]) * shade[..., None]
            col = np.where((lm > alpha)[..., None], lcol, col)
            alpha = np.maximum(alpha, lm)

    rgba = np.dstack([(np.clip(col, 0, 1) * 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    Image.fromarray(rgba, mode="RGBA").save(OUT / "palm_frond.png")


if __name__ == "__main__":
    build_sandstone_base()
    build_rosette_panel()
    build_pilaster_scroll()
    build_archivolt_scroll()
    build_capital_frieze()
    build_keystone_crest()
    build_vine_leaf()
    build_palm_frond()
    print(f"Regenerated crisp arch PBR & botanical textures in {OUT}")
