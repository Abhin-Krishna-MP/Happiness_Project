"""Generate crisp PBR textures for the luxury touring coach (assets/journey/coach_textures/).
Also outputs optimized same-origin WebP runtime maps to public/journey/coach/ so Three.js loads
them directly without blob: fetches (keeping next.config.ts connect-src 'self' strict).
"""

import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_SRC = "assets/journey/coach_textures"
OUT_PUB = "public/journey/coach"
os.makedirs(OUT_SRC, exist_ok=True)
os.makedirs(OUT_PUB, exist_ok=True)


def save_map(img: Image.Image, name: str, quality: int = 90):
    img.save(os.path.join(OUT_SRC, f"{name}.png"))
    img.save(os.path.join(OUT_PUB, f"{name}.webp"), "WEBP", quality=quality, method=6)
    kb = os.path.getsize(os.path.join(OUT_PUB, f"{name}.webp")) / 1024
    print(f"  {name}: {img.size[0]}x{img.size[1]} ({kb:.1f} KB webp)")


def height_to_normal(height: np.ndarray, strength: float = 3.2) -> Image.Image:
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nz = np.ones_like(height)
    length = np.sqrt(dx * dx + dy * dy + nz * nz) + 1e-8
    nx = -dx / length
    ny = dy / length
    nz = nz / length
    rgb = np.stack([(nx * 0.5 + 0.5), (ny * 0.5 + 0.5), (nz * 0.5 + 0.5)], axis=-1)
    return Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), "RGB")


def build_headlight():
    w, h = 1024, 512
    img = Image.new("RGB", (w, h), (16, 18, 22))
    emi = Image.new("RGB", (w, h), (0, 0, 0))
    d = ImageDraw.Draw(img)
    de = ImageDraw.Draw(emi)

    # Outer chrome perimeter reflector bevel
    d.rounded_rectangle([14, 14, w - 14, h - 14], radius=76, outline=(195, 200, 210), width=18)
    d.rounded_rectangle([36, 36, w - 36, h - 36], radius=62, fill=(22, 24, 30), outline=(72, 78, 88), width=8)

    # Brushed chrome bowl around projectors
    d.ellipse([90, 86, 460, 426], fill=(56, 60, 68), outline=(218, 222, 232), width=14)
    d.ellipse([430, 74, 792, 438], fill=(64, 68, 76), outline=(228, 232, 240), width=16)

    # Outer projector (bright low/high beam lens + glowing DRL ring)
    for cx, cy, r_out, r_lens, bright in [
        (275, 256, 138, 84, 0.92),
        (611, 256, 150, 96, 1.0),
    ]:
        # Outer glowing DRL halo
        d.ellipse([cx - r_out, cy - r_out, cx + r_out, cy + r_out], outline=(245, 248, 255), width=20)
        de.ellipse([cx - r_out, cy - r_out, cx + r_out, cy + r_out], outline=(235, 242, 255), width=18)
        # Chrome inner shroud
        d.ellipse([cx - r_lens - 24, cy - r_lens - 24, cx + r_lens + 24, cy + r_lens + 24],
                  fill=(185, 192, 204), outline=(240, 244, 250), width=8)
        # Projector dark optic rim + glass dome highlight
        d.ellipse([cx - r_lens, cy - r_lens, cx + r_lens, cy + r_lens], fill=(28, 36, 48))
        d.ellipse([cx - r_lens + 14, cy - r_lens + 14, cx + r_lens - 14, cy + r_lens - 14], fill=(165, 195, 235))
        d.ellipse([cx - int(r_lens * 0.62), cy - int(r_lens * 0.62), cx + int(r_lens * 0.62), cy + int(r_lens * 0.62)],
                  fill=(255, 252, 242))
        de.ellipse([cx - int(r_lens * 0.68), cy - int(r_lens * 0.68), cx + int(r_lens * 0.68), cy + int(r_lens * 0.68)],
                   fill=(int(255 * bright), int(248 * bright), int(228 * bright)))
        # Lens specular crescent
        d.arc([cx - r_lens + 10, cy - r_lens + 10, cx + r_lens - 10, cy + r_lens - 10], 200, 320, fill=(255, 255, 255), width=7)

    # Outer amber turn-signal corner cluster (x = 790..992) masked cleanly to polygon
    poly = [(790, 88), (972, 46), (998, 260), (940, 444), (776, 424)]
    amber_mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(amber_mask).polygon(poly, fill=255)
    amber_layer = Image.new("RGB", (w, h), (238, 128, 12))
    da = ImageDraw.Draw(amber_layer)
    for y in range(44, 452, 22):
        da.line([(770, y), (1004, y - 10)], fill=(255, 178, 52), width=5)
        da.line([(770, y + 9), (1004, y - 1)], fill=(176, 82, 4), width=3)
    img.paste(amber_layer, (0, 0), amber_mask)
    d.polygon(poly, outline=(255, 195, 92))
    de.polygon([(804, 112), (960, 74), (982, 254), (928, 418), (792, 404)], fill=(215, 108, 8))

    # Lower LED DRL brow strip
    d.line([(86, 434), (490, 456), (762, 442)], fill=(252, 254, 255), width=16)
    de.line([(86, 434), (490, 456), (762, 442)], fill=(235, 240, 255), width=14)

    emi = emi.filter(ImageFilter.GaussianBlur(radius=4))
    save_map(img, "headlight", 92)
    save_map(emi, "headlight_emissive", 88)


def build_taillight():
    w, h = 512, 1024
    img = Image.new("RGB", (w, h), (78, 8, 12))
    emi = Image.new("RGB", (w, h), (0, 0, 0))
    d = ImageDraw.Draw(img)
    de = ImageDraw.Draw(emi)

    # Gloss dark ruby border
    d.rounded_rectangle([12, 12, w - 12, h - 12], radius=64, fill=(138, 14, 18), outline=(42, 6, 8), width=14)
    # Recessed dark crimson optic cavity
    d.rounded_rectangle([38, 38, w - 38, h - 38], radius=48, fill=(96, 10, 14))

    # Subtle micro-reflector horizontal striations
    for y in range(60, h - 60, 18):
        d.line([(48, y), (w - 48, y)], fill=(122, 18, 22), width=3)

    # Iconic vertical L-shaped outer LED light guide
    pts = [(392, 86), (392, 836), (112, 836), (112, 742)]
    d.line(pts, fill=(255, 42, 32), width=42, joint="curve")
    d.line(pts, fill=(255, 138, 118), width=14, joint="curve")
    de.line(pts, fill=(255, 28, 20), width=44, joint="curve")
    de.line(pts, fill=(255, 108, 84), width=14, joint="curve")

    # Inner upper vertical brake cluster bar
    d.rounded_rectangle([118, 116, 294, 496], radius=28, fill=(208, 22, 24), outline=(255, 72, 58), width=8)
    for y in range(148, 476, 42):
        d.rounded_rectangle([142, y, 270, y + 20], radius=8, fill=(255, 68, 52))
        de.rounded_rectangle([142, y, 270, y + 20], radius=8, fill=(235, 34, 24))

    # Clear reverse lamp lens bar
    d.rounded_rectangle([118, 536, 294, 616], radius=16, fill=(232, 236, 242), outline=(145, 150, 158), width=6)
    for x in range(136, 278, 16):
        d.line([(x, 546), (x, 606)], fill=(192, 198, 206), width=3)

    # Amber turn signal bar
    d.rounded_rectangle([118, 636, 294, 718], radius=16, fill=(242, 136, 18), outline=(168, 80, 6), width=6)
    de.rounded_rectangle([130, 646, 282, 708], radius=12, fill=(140, 70, 6))

    emi = emi.filter(ImageFilter.GaussianBlur(radius=4))
    save_map(img, "taillight", 92)
    save_map(emi, "taillight_emissive", 88)


def build_tyre_tread():
    w, h = 1024, 256
    height = np.full((h, w), 0.78, dtype=np.float32)

    # 4 deep circumferential rain channels
    for y0, y1 in [(42, 56), (92, 106), (150, 164), (200, 214)]:
        height[y0:y1, :] = 0.08

    # Angled radial shoulder sipes & central chevron lugs
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    period = 32.0
    # Outer shoulders
    sipe_l = ((xx + yy * 0.45) % period) < 5.0
    sipe_r = ((xx + (h - yy) * 0.45) % period) < 5.0
    height = np.where((yy < 42) & sipe_l, 0.14, height)
    height = np.where((yy > 214) & sipe_r, 0.14, height)
    # Mid bands
    mid_sipe = ((xx + np.abs(yy - h * 0.5) * 0.65) % period) < 4.5
    height = np.where((yy >= 56) & (yy <= 200) & mid_sipe, 0.22, height)

    # Subtle sidewall bevel near edges
    edge = np.minimum(yy / 18.0, (h - yy) / 18.0)
    height *= np.clip(0.55 + 0.45 * edge, 0.55, 1.0)

    # Dark vulcanized rubber albedo
    lum = (18 + height * 28).astype(np.uint8)
    albedo = np.stack([lum, lum, np.clip(lum + 2, 0, 255)], axis=-1)
    save_map(Image.fromarray(albedo, "RGB"), "tyre_tread", 88)
    save_map(height_to_normal(height, strength=4.5), "tyre_tread_normal", 90)


def build_alloy_rim():
    s = 512
    img = Image.new("RGB", (s, s), (208, 212, 218))
    h_arr = np.full((s, s), 0.72, dtype=np.float32)
    d = ImageDraw.Draw(img)
    cx = cy = s // 2

    # Brushed radial rings
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    rr = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    ring_shade = 0.86 + 0.10 * np.sin(rr * 0.085) - 0.12 * np.clip((rr - 180) / 70.0, 0, 1)
    base = np.clip(ring_shade * 224, 90, 248).astype(np.uint8)
    img = Image.fromarray(np.stack([base, base, np.clip(base + 4, 0, 255)], axis=-1), "RGB")
    d = ImageDraw.Draw(img)

    # Outer tyre bead rim lip
    d.ellipse([8, 8, s - 8, s - 8], outline=(242, 245, 250), width=16)
    d.ellipse([24, 24, s - 24, s - 24], outline=(112, 118, 126), width=8)

    # 10 oval cooling holes around dish
    for i in range(10):
        ang = i * (2 * math.pi / 10.0)
        hx = cx + math.cos(ang) * 158
        hy = cy + math.sin(ang) * 158
        d.ellipse([hx - 24, hy - 24, hx + 24, hy + 24], fill=(24, 26, 30), outline=(235, 240, 246), width=5)
        dist = (xx - hx) ** 2 + (yy - hy) ** 2
        h_arr = np.where(dist < 22 ** 2, 0.05, h_arr)

    # Center raised hub + 10 chrome lug nuts
    d.ellipse([cx - 106, cy - 106, cx + 106, cy + 106], fill=(190, 196, 206), outline=(120, 126, 134), width=6)
    for i in range(10):
        ang = i * (2 * math.pi / 10.0) + math.pi / 10.0
        lx = cx + math.cos(ang) * 86
        ly = cy + math.sin(ang) * 86
        d.ellipse([lx - 11, ly - 11, lx + 11, ly + 11], fill=(244, 246, 250), outline=(88, 94, 102), width=3)
        dist = (xx - lx) ** 2 + (yy - ly) ** 2
        h_arr = np.where(dist < 10 ** 2, 0.98, h_arr)

    # Embossed center hub cap
    d.ellipse([cx - 56, cy - 56, cx + 56, cy + 56], fill=(218, 222, 228), outline=(92, 98, 108), width=6)
    d.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=(38, 42, 48), outline=(228, 232, 238), width=4)

    save_map(img, "alloy_rim", 92)
    save_map(height_to_normal(h_arr, strength=3.0), "alloy_rim_normal", 90)


def build_grille_louver():
    w, h = 512, 512
    height = np.full((h, w), 0.10, dtype=np.float32)
    img = Image.new("RGB", (w, h), (38, 42, 46))
    d = ImageDraw.Draw(img)

    # White outer recess border
    d.rectangle([0, 0, w, h], fill=(228, 230, 232))
    d.rectangle([20, 20, w - 20, h - 20], fill=(32, 36, 40))

    # Crisp horizontal louvers
    n_slats = 15
    step = (h - 56) / n_slats
    for i in range(n_slats):
        y0 = int(28 + i * step)
        y1 = int(y0 + step * 0.56)
        d.rectangle([28, y0, w - 28, y1], fill=(236, 238, 240))
        d.line([(28, y1), (w - 28, y1)], fill=(150, 154, 158), width=3)
        height[y0:y1, 28:w - 28] = 0.88

    # Subtle vertical center brace behind slats
    d.rectangle([w // 2 - 4, 24, w // 2 + 4, h - 24], fill=(64, 68, 72))
    save_map(img, "grille_louver", 90)
    save_map(height_to_normal(height, strength=4.2), "grille_louver_normal", 90)


def build_ac_fans():
    w, h = 1024, 384
    img = Image.new("RGB", (w, h), (34, 38, 44))
    h_arr = np.full((h, w), 0.15, dtype=np.float32)
    d = ImageDraw.Draw(img)

    # Recessed metallic frame
    d.rounded_rectangle([12, 12, w - 12, h - 12], radius=24, fill=(28, 32, 36), outline=(198, 202, 208), width=12)

    centers = [196, 512, 828]
    r = 132
    for cx in centers:
        cy = h // 2
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(18, 20, 24), outline=(170, 176, 184), width=10)
        # 7 fan blades
        for b in range(7):
            ang = b * (2 * math.pi / 7.0) + 0.2
            pts = []
            for rr, da in [(28, -0.18), (r - 12, -0.28), (r - 10, 0.24), (28, 0.18)]:
                pts.append((cx + math.cos(ang + da) * rr, cy + math.sin(ang + da) * rr))
            d.polygon(pts, fill=(58, 62, 68))
        # Center motor hub
        d.ellipse([cx - 32, cy - 32, cx + 32, cy + 32], fill=(82, 88, 96), outline=(145, 150, 158), width=4)
        # Safety wire rings
        for rr in [56, 86, 114]:
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(112, 118, 126), width=3)
        for sp in range(8):
            ang = sp * math.pi / 4.0
            d.line([(cx, cy), (cx + math.cos(ang) * r, cy + math.sin(ang) * r)], fill=(116, 122, 130), width=3)

    save_map(img, "ac_fans", 90)


def build_emblem():
    """Crisp unbranded circular chrome coach badge (clean geometric wave/H emblem on gloss black)."""
    s = 512
    img = Image.new("RGB", (s, s), (18, 20, 24))
    d = ImageDraw.Draw(img)
    cx = cy = s // 2
    d.ellipse([16, 16, s - 16, s - 16], fill=(22, 24, 28), outline=(238, 242, 248), width=34)
    d.ellipse([48, 48, s - 48, s - 48], outline=(156, 162, 172), width=8)
    # Clean stylized geometric touring chevron / H motif
    d.line([(160, 146), (160, 366)], fill=(238, 242, 248), width=34)
    d.line([(352, 146), (352, 366)], fill=(238, 242, 248), width=34)
    d.arc([146, 200, 366, 332], 195, 345, fill=(238, 242, 248), width=30)
    save_map(img, "emblem", 92)


def build_plate():
    w, h = 512, 128
    img = Image.new("RGB", (w, h), (242, 244, 246))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([6, 6, w - 6, h - 6], radius=14, fill=(246, 247, 248), outline=(24, 26, 30), width=10)
    # Subtle blue euro-strip accent on left edge matching clean touring plate
    d.rounded_rectangle([14, 14, 46, h - 14], radius=6, fill=(28, 66, 138))
    save_map(img, "plate", 90)


if __name__ == "__main__":
    print("Generating luxury coach PBR textures...")
    build_headlight()
    build_taillight()
    build_tyre_tread()
    build_alloy_rim()
    build_grille_louver()
    build_ac_fans()
    build_emblem()
    build_plate()
    print("Done.")
