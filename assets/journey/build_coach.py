"""Build the photorealistic 12.00m x 2.55m x 3.55m luxury touring coach in Blender 5.3.1.

Run with:
  /snap/bin/blender --background --python assets/journey/build_coach.py

Outputs:
  - assets/journey/luxury-coach.blend          (editable source scene with full PBR textures)
  - public/journey/luxury-coach.glb            (slim mesh-only GLB; zero embedded textures so CSP
                                                connect-src 'self' stays strict with no blob: fetches)
  - assets/journey/coach_renders/*.png         (multi-angle Cycles/EEVEE verification sheet)

Local coordinate convention (matches src/components/journey/subjects.tsx):
  - Blender -X -> glTF -X (Front nose at x = -6.00 m)
  - Blender +X -> glTF +X (Rear tail at x = +6.00 m)
  - Blender +Z -> glTF +Y (Up; ground = 0.00 m, roof crown = 3.55 m, AC pod = 3.80 m)
  - Blender ±Y -> glTF ∓Z (Left/Right flanks at y = ±1.275 m, width = 2.55 m)
  - Front axle: x = -3.45 m, Rear axle: x = +2.85 m (wheelbase 6.30 m, wheel diameter 0.95 m)
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.getcwd()
TEX_DIR = os.path.join(ROOT, "assets/journey/coach_textures")
BLEND_OUT = os.path.join(ROOT, "assets/journey/luxury-coach.blend")
GLB_OUT = os.path.join(ROOT, "public/journey/luxury-coach.glb")
RENDER_DIR = os.path.join(ROOT, "assets/journey/coach_renders")
os.makedirs(RENDER_DIR, exist_ok=True)
os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)

# Key dimensions (metres)
LEN = 12.00
HALF_L = LEN * 0.5          # 6.00
HALF_W = 1.275              # 2.55 total width
ROOF_Z = 3.55
SKIRT_Z = 0.28              # ground clearance
FRONT_AXLE_X = -3.45
REAR_AXLE_X = 2.85
WHEEL_R = 0.475             # 0.95 m diameter
TYRE_W = 0.28
ARCH_R = 0.565              # wheel well arch clearance radius
WHEEL_Y_OUT = 1.095         # outer tyre center (outer wall at 1.235 m)
WHEEL_Y_IN = 0.765          # inner twin rear tyre center


def clear_scene():
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    else:
        for obj in list(bpy.data.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        for col in list(bpy.data.collections):
            bpy.data.collections.remove(col)


def get_collection(name: str, parent=None):
    col = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def smooth_shade(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def load_img(filename: str, colorspace: str = "sRGB"):
    path = os.path.join(TEX_DIR, filename)
    img = bpy.data.images.load(path, check_existing=True)
    try:
        img.colorspace_settings.name = colorspace
    except Exception:
        pass
    return img


def make_mat(
    name: str,
    base_color=(0.95, 0.95, 0.95, 1.0),
    metallic=0.0,
    roughness=0.35,
    coat=0.0,
    coat_rough=0.04,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
    tex_albedo=None,
    tex_normal=None,
    tex_emissive=None,
    normal_strength=1.0,
    ior=1.45,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if "Alpha" in bsdf.inputs and alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"

    if tex_albedo:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = load_img(tex_albedo, "sRGB")
        tn.location = (-280, 220)
        nt.links.new(tn.outputs["Color"], bsdf.inputs["Base Color"])

    if tex_normal:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = load_img(tex_normal, "Non-Color")
        tn.location = (-480, -140)
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.location = (-160, -140)
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(tn.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if tex_emissive:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = load_img(tex_emissive, "sRGB")
        tn.location = (-280, -380)
        if "Emission Color" in bsdf.inputs:
            nt.links.new(tn.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission_strength or 2.2
    elif emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    return mat


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / max(1e-6, e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def belt_z(x: float) -> float:
    """Signature sweeping lower edge of the black side glazing band."""
    # Front windshield bottom apron joins smoothly around x = -5.75.. -5.15
    if x < -5.15:
        return 1.24
    # Low driver window / entry door curve behind front pillar up to front axle
    if x < -3.65:
        return 1.24 + 0.14 * smoothstep(-5.15, -3.65, x)
    # Iconic sweeping upward comma wave behind front wheel!
    if x < -2.15:
        return 1.38 + 0.52 * smoothstep(-3.65, -2.15, x)
    # Long clean horizontal passenger beltline to rear corner
    return 1.90


def body_profile_y_at(x: float, z: float) -> float:
    """Half-width at station (x, z) including subtle tumblehome and nose/tail planform curve."""
    # Gentle automotive belly & tumblehome tapering inward toward roof crown
    zn = clamp((z - SKIRT_Z) / (ROOF_Z - SKIRT_Z), 0.0, 1.0)
    # Widest around lower mid body (z ~ 1.2 m), narrowing smoothly near roof rail & bumper bottom
    tumble = 1.0 - 0.055 * (zn ** 2.6) - 0.028 * ((1.0 - zn) ** 2.2)
    # Smooth corner wrap near front nose (-6.00 .. -5.25) and rear tail (+5.45 .. +6.00)
    front_t = 1.0
    if x < -5.15:
        u = clamp((-5.15 - x) / (HALF_L - 5.15), 0.0, 1.0)
        front_t = 1.0 - 0.16 * (u ** 2.4)
    rear_t = 1.0
    if x > 5.45:
        u = clamp((x - 5.45) / (HALF_L - 5.45), 0.0, 1.0)
        rear_t = 1.0 - 0.10 * (u ** 2.4)
    # Roof crown shoulder roundover (top 0.30 m curves strongly inward)
    crown = 1.0
    if z > 3.24:
        u = clamp((z - 3.24) / (ROOF_Z - 3.24), 0.0, 1.0)
        crown = math.sqrt(max(0.0, 1.0 - (u ** 2.15) * 0.96))
    return HALF_W * tumble * front_t * rear_t * crown


def front_x_at(z: float, y_norm: float) -> float:
    """Exact curved front fascia profile X(z, y_norm ∈ [-1..1])."""
    # Slightly protruding sculpted front bumper below z=1.18, gentle windshield rake up to roof brow
    if z < 1.18:
        rake = -6.00 + 0.08 * ((1.0 - smoothstep(0.32, 0.72, z)) * 1.1)
    elif z < 3.12:
        # Clean touring coach slight rake (back ~0.24 m from bottom to top of windshield)
        rake = -5.94 + 0.24 * smoothstep(1.18, 3.12, z)
    else:
        # Swept rounded forehead curving cleanly back into the roof at x = -5.12
        u = clamp((z - 3.12) / (ROOF_Z - 3.12), 0.0, 1.0)
        rake = -5.70 + 0.56 * (u ** 1.55)
    # Gentle horizontal convex curve across width (edges wrap back smoothly toward A-pillars)
    wrap = 0.24 * (abs(y_norm) ** 2.35)
    return rake + wrap


def rear_x_at(z: float, y_norm: float) -> float:
    """Exact curved rear fascia profile X(z, y_norm ∈ [-1..1])."""
    if z > 3.24:
        u = clamp((z - 3.24) / (ROOF_Z - 3.24), 0.0, 1.0)
        base = 5.96 - 0.30 * (u ** 1.7)
    else:
        base = 5.99 - 0.03 * smoothstep(1.85, 3.24, z)
    wrap = -0.14 * (abs(y_norm) ** 2.6)
    return base + wrap


def arch_bottom_z(x: float) -> float:
    """Raised side skirt edge forming clean semicircular wheel arches (no boolean artifacts!)."""
    z = SKIRT_Z
    for ax in (FRONT_AXLE_X, REAR_AXLE_X):
        dx = x - ax
        if abs(dx) < ARCH_R:
            az = WHEEL_R + math.sqrt(max(0.0, ARCH_R * ARCH_R - dx * dx))
            z = max(z, az)
    return z


def build_body_shell(col, mat_white, mat_dark, mat_black_gloss, mat_glass):
    """Build sculpted pearl-white body shell with clean wheel-arch cutouts & rounded nose/tail."""
    bm = bmesh.new()

    # Longitudinal stations (dense near nose, arches, and tail for smooth silhouettes)
    xs = sorted(set(
        [round(-5.70 + i * 0.14, 3) for i in range(6)]
        + [round(-4.85 + i * 0.18, 3) for i in range(5)]
        + [round(FRONT_AXLE_X + ARCH_R * math.cos(math.pi - i * math.pi / 16), 3) for i in range(17)]
        + [round(-2.60 + i * 0.38, 3) for i in range(13)]
        + [round(REAR_AXLE_X + ARCH_R * math.cos(math.pi - i * math.pi / 16), 3) for i in range(17)]
        + [round(3.55 + i * 0.35, 3) for i in range(7)]
        + [5.72, 5.84]
    ))

    # Build left & right side walls + roof crown as clean quad loft
    n_side_z = 16
    n_roof_y = 14
    side_loops_l = []
    side_loops_r = []
    roof_rows = []

    for x in xs:
        zb = arch_bottom_z(x)
        # Side skirt slightly narrows cleanly over arch lip flare
        zt = 3.26
        col_l, col_r = [], []
        for j in range(n_side_z + 1):
            t = j / n_side_z
            z = zb + (zt - zb) * t
            hw = body_profile_y_at(x, z)
            # Subtle raised wheel-arch lip flare around axle arches
            for ax in (FRONT_AXLE_X, REAR_AXLE_X):
                dist = math.hypot(x - ax, z - WHEEL_R)
                if ARCH_R - 0.01 <= dist <= ARCH_R + 0.10:
                    hw += 0.018 * (1.0 - smoothstep(ARCH_R, ARCH_R + 0.10, dist))
            col_r.append(bm.verts.new((x, hw, z)))
            col_l.append(bm.verts.new((x, -hw, z)))
        side_loops_r.append(col_r)
        side_loops_l.append(col_l)

        # Roof crown bridging side_loops_l[-1][-1] to side_loops_r[-1][-1]
        r_row = [col_l[-1]]
        top_w = abs(col_r[-1].co.y)
        for k in range(1, n_roof_y):
            u = -1.0 + 2.0 * (k / n_roof_y)
            y = u * top_w
            # Gentle crowned roof arch (+0.29 m higher at center than side rail)
            z = zt + (ROOF_Z - zt) * math.sqrt(max(0.0, 1.0 - u * u))
            r_row.append(bm.verts.new((x, y, z)))
        r_row.append(col_r[-1])
        roof_rows.append(r_row)

    # Connect side & roof quads
    for i in range(len(xs) - 1):
        for j in range(n_side_z):
            bm.faces.new((side_loops_r[i][j], side_loops_r[i + 1][j], side_loops_r[i + 1][j + 1], side_loops_r[i][j + 1]))
            bm.faces.new((side_loops_l[i + 1][j], side_loops_l[i][j], side_loops_l[i][j + 1], side_loops_l[i + 1][j + 1]))
        for k in range(n_roof_y):
            bm.faces.new((roof_rows[i][k], roof_rows[i][k + 1], roof_rows[i + 1][k + 1], roof_rows[i + 1][k]))

    # Underside floor plate (recessed slightly inside skirt)
    floor_l = [col[0] for col in side_loops_l]
    floor_r = [col[0] for col in side_loops_r]
    for i in range(len(xs) - 1):
        bm.faces.new((floor_l[i], floor_l[i + 1], floor_r[i + 1], floor_r[i]))

    # Sculpted curved FRONT cap (joins seamlessly into first station xs[0])
    ny_cap = n_roof_y
    nz_cap = n_side_z + 1
    front_grid = []
    for j in range(nz_cap):
        row = []
        if j < n_side_z:
            z = SKIRT_Z + (3.26 - SKIRT_Z) * (j / n_side_z)
            # Match width cleanly
            hw = body_profile_y_at(xs[0], z)
            for k in range(ny_cap + 1):
                u = -1.0 + 2.0 * (k / ny_cap)
                if k == 0:
                    row.append(side_loops_l[0][j])
                elif k == ny_cap:
                    row.append(side_loops_r[0][j])
                else:
                    y = u * hw
                    x = front_x_at(z, u)
                    row.append(bm.verts.new((x, y, z)))
        else:
            # Top edge matches roof_rows[0] cleanly!
            row = list(roof_rows[0])
        front_grid.append(row)

    for j in range(nz_cap - 1):
        for k in range(ny_cap):
            v0, v1 = front_grid[j][k], front_grid[j][k + 1]
            v2, v3 = front_grid[j + 1][k + 1], front_grid[j + 1][k]
            bm.faces.new((v0, v3, v2, v1))

    # Sculpted curved REAR cap (joins seamlessly into last station xs[-1])
    rear_grid = []
    for j in range(nz_cap):
        row = []
        if j < n_side_z:
            z = SKIRT_Z + (3.26 - SKIRT_Z) * (j / n_side_z)
            hw = body_profile_y_at(xs[-1], z)
            for k in range(ny_cap + 1):
                u = -1.0 + 2.0 * (k / ny_cap)
                if k == 0:
                    row.append(side_loops_l[-1][j])
                elif k == ny_cap:
                    row.append(side_loops_r[-1][j])
                else:
                    y = u * hw
                    x = rear_x_at(z, u)
                    row.append(bm.verts.new((x, y, z)))
        else:
            row = list(roof_rows[-1])
        rear_grid.append(row)

    for j in range(nz_cap - 1):
        for k in range(ny_cap):
            v0, v1 = rear_grid[j][k], rear_grid[j][k + 1]
            v2, v3 = rear_grid[j + 1][k + 1], rear_grid[j + 1][k]
            bm.faces.new((v0, v1, v2, v3))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("CoachBodyWhite")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("CoachBodyWhite", mesh)
    obj.data.materials.append(mat_white)
    smooth_shade(obj)
    link_obj(obj, col)

    # Dark inner wheel well tubs (recessed matte black behind wheels so arches look deep & real!)
    for ax in (FRONT_AXLE_X, REAR_AXLE_X):
        for side in (-1, 1):
            bm_w = bmesh.new()
            segs = 20
            inner_y = side * 0.56
            outer_y = side * 1.24
            ring_in, ring_out = [], []
            for s in range(segs + 1):
                ang = math.pi * (s / segs)
                wx = ax + math.cos(ang) * (ARCH_R - 0.008)
                wz = WHEEL_R + math.sin(ang) * (ARCH_R - 0.008)
                ring_in.append(bm_w.verts.new((wx, inner_y, wz)))
                ring_out.append(bm_w.verts.new((wx, outer_y, wz)))
            for s in range(segs):
                if side > 0:
                    bm_w.faces.new((ring_in[s], ring_out[s], ring_out[s + 1], ring_in[s + 1]))
                else:
                    bm_w.faces.new((ring_out[s], ring_in[s], ring_in[s + 1], ring_out[s + 1]))
            # Back wall of wheel tub
            c_back = bm_w.verts.new((ax, inner_y, WHEEL_R))
            for s in range(segs):
                if side > 0:
                    bm_w.faces.new((c_back, ring_in[s], ring_in[s + 1]))
                else:
                    bm_w.faces.new((c_back, ring_in[s + 1], ring_in[s]))
            bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
            mw = bpy.data.meshes.new(f"WheelWell_{'F' if ax < 0 else 'R'}_{'R' if side > 0 else 'L'}")
            bm_w.to_mesh(mw)
            bm_w.free()
            ow = bpy.data.objects.new(mw.name, mw)
            ow.data.materials.append(mat_dark)
            smooth_shade(ow)
            link_obj(ow, col)

    # Dark flat chassis undertray
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.05, 0.0, 0.29))
    tray = bpy.context.active_object
    tray.name = "ChassisUndertray"
    tray.scale = (11.2, 1.85, 0.08)
    bpy.ops.object.transform_apply(scale=True)
    tray.data.materials.append(mat_dark)
    link_obj(tray, col)

    # Small mud flaps behind each wheel arch
    for ax in (FRONT_AXLE_X, REAR_AXLE_X):
        for side in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ax + ARCH_R + 0.03, side * 1.07, 0.30))
            mf = bpy.context.active_object
            mf.name = f"MudFlap_{'F' if ax < 0 else 'R'}_{'R' if side > 0 else 'L'}"
            mf.scale = (0.03, 0.32, 0.28)
            bpy.ops.object.transform_apply(scale=True)
            mf.data.materials.append(mat_dark)
            link_obj(mf, col)

    return obj


def build_glazing_and_sweep(col, mat_glass, mat_black_gloss, mat_dark):
    """Build signature curved panoramic windshield, black lower apron, sweeping S-curve side glass & rear window."""
    # 1. Side sweeping dark glass band + gloss black surround trim on both flanks
    for side in (-1, 1):
        xs = [round(-5.70 + i * 0.14, 3) for i in range(82)] + [5.72]
        xs = [x for x in xs if -5.70 <= x <= 5.72]

        bm_f = bmesh.new()
        bm_g = bmesh.new()
        f_bot, f_top, g_bot, g_top = [], [], [], []
        for x in xs:
            zb = belt_z(x)
            zt = 3.22
            if x > 5.32:
                u = clamp((x - 5.32) / (5.72 - 5.32), 0.0, 1.0)
                zb += 0.18 * (u ** 2.2)
                zt -= 0.18 * (u ** 2.2)
            # Sample body width safely at vertical midpoint of window for smooth conformal offset
            y_fb = side * (body_profile_y_at(x, zb - 0.05) + 0.014)
            y_ft = side * (body_profile_y_at(x, zt + 0.02) + 0.014)
            f_bot.append(bm_f.verts.new((x, y_fb, zb - 0.05)))
            f_top.append(bm_f.verts.new((x, y_ft, zt + 0.02)))

            y_gb = side * (body_profile_y_at(x, zb + 0.03) + 0.028)
            y_gt = side * (body_profile_y_at(x, zt - 0.03) + 0.028)
            g_bot.append(bm_g.verts.new((x, y_gb, zb + 0.03)))
            g_top.append(bm_g.verts.new((x, y_gt, zt - 0.03)))

        for i in range(len(xs) - 1):
            if side > 0:
                bm_f.faces.new((f_bot[i], f_bot[i + 1], f_top[i + 1], f_top[i]))
                bm_g.faces.new((g_bot[i], g_bot[i + 1], g_top[i + 1], g_top[i]))
            else:
                bm_f.faces.new((f_bot[i + 1], f_bot[i], f_top[i], f_top[i + 1]))
                bm_g.faces.new((g_bot[i + 1], g_bot[i], g_top[i], g_top[i + 1]))

        bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
        bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
        mf = bpy.data.meshes.new(f"SideSweepFrame_{'R' if side > 0 else 'L'}")
        mg = bpy.data.meshes.new(f"SideGlass_{'R' if side > 0 else 'L'}")
        bm_f.to_mesh(mf); bm_f.free()
        bm_g.to_mesh(mg); bm_g.free()
        of = bpy.data.objects.new(mf.name, mf)
        og = bpy.data.objects.new(mg.name, mg)
        of.data.materials.append(mat_black_gloss)
        og.data.materials.append(mat_glass)
        smooth_shade(of); smooth_shade(og)
        link_obj(of, col); link_obj(og, col)

        # Vertical gloss-black window mullions along passenger bays
        for mx in [-4.72, -3.55, -2.05, -0.75, 0.55, 1.85, 3.15, 4.45]:
            zb = belt_z(mx) + 0.02
            zt = 3.20
            h = zt - zb
            zc = zb + h * 0.5
            ym = side * (body_profile_y_at(mx, zc) + 0.032)
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(mx, ym, zc))
            mul = bpy.context.active_object
            mul.name = f"Mullion_{'R' if side > 0 else 'L'}_{mx:.1f}"
            mul.scale = (0.042, 0.012, h)
            bpy.ops.object.transform_apply(scale=True)
            mul.data.materials.append(mat_black_gloss)
            link_obj(mul, col)

        # Vertical front passenger entry door black frame line (lower flank behind A-pillar)
        for dx in [-4.95, -4.12]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(dx, side * (HALF_W - 0.008), 0.90))
            dm = bpy.context.active_object
            dm.name = f"DoorSeam_{'R' if side > 0 else 'L'}_{dx:.1f}"
            dm.scale = (0.014, 0.012, 1.15)
            bpy.ops.object.transform_apply(scale=True)
            dm.data.materials.append(mat_dark)
            link_obj(dm, col)

    # 2. Curved panoramic front windshield + gloss black lower brow apron (proud, zero clipping!)
    def build_front_panel(name, z0, z1, y_lim, offset_x, mat, corner_round=0.0):
        bm = bmesh.new()
        nu, nv = 24, 16
        grid = []
        for j in range(nv + 1):
            tv = j / nv
            z = z0 + (z1 - z0) * tv
            # Match CoachBodyWhite front cap width strictly!
            hw_base = body_profile_y_at(-5.70, min(z, 3.22))
            # Subtle rounded top/bottom corner taper (no cat ears or jaggies)
            c_t = 0.0
            if corner_round > 0:
                d_edge = max(0.0, abs(tv * 2.0 - 1.0) - (1.0 - corner_round)) / corner_round
                c_t = 0.08 * (d_edge ** 2.2)
            hw = hw_base * (y_lim - c_t)
            row = []
            for k in range(nu + 1):
                u = -1.0 + 2.0 * (k / nu)
                y = u * hw
                # Evaluate exact front X using exact same normalized parameter as body cap!
                u_body = clamp(y / max(0.1, hw_base), -1.0, 1.0)
                x = front_x_at(z, u_body) + offset_x
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)
        for j in range(nv):
            for k in range(nu):
                bm.faces.new((grid[j][k], grid[j + 1][k], grid[j + 1][k + 1], grid[j][k + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = bpy.data.meshes.new(name)
        bm.to_mesh(m); bm.free()
        o = bpy.data.objects.new(name, m)
        o.data.materials.append(mat)
        smooth_shade(o)
        link_obj(o, col)
        return o

    # Continuous gloss-black front windshield backing mask wrapping edge-to-edge cleanly
    build_front_panel("FrontBlackApron", 1.16, 1.62, 0.90, -0.028, mat_black_gloss, corner_round=0.22)
    # Curved panoramic tinted windshield
    build_front_panel("FrontWindshield", 1.56, 3.16, 0.88, -0.036, mat_glass, corner_round=0.18)
    # Thin upper gloss-black sun-visor forehead strip inside windshield top
    build_front_panel("FrontSunStrip", 3.06, 3.24, 0.84, -0.042, mat_black_gloss, corner_round=0.30)

    # 3. Swept rear upper window with clean superellipse rounded corners (zero pinch/cat ears!)
    bm_r = bmesh.new()
    nu, nv = 20, 14
    rgrid = []
    for j in range(nv + 1):
        tv = j / nv
        z = 1.98 + (3.16 - 1.98) * tv
        hw_base = body_profile_y_at(5.84, z)
        d_edge = max(0.0, abs(tv * 2.0 - 1.0) - 0.62) / 0.38
        hw = hw_base * (0.78 - 0.11 * (d_edge ** 2.2))
        row = []
        for k in range(nu + 1):
            u = -1.0 + 2.0 * (k / nu)
            y = u * hw
            u_body = clamp(y / max(0.1, hw_base), -1.0, 1.0)
            x = rear_x_at(z, u_body) + 0.034
            row.append(bm_r.verts.new((x, y, z)))
        rgrid.append(row)
    for j in range(nv):
        for k in range(nu):
            bm_r.faces.new((rgrid[j][k], rgrid[j][k + 1], rgrid[j + 1][k + 1], rgrid[j + 1][k]))
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    mr = bpy.data.meshes.new("RearWindow")
    bm_r.to_mesh(mr); bm_r.free()
    orr = bpy.data.objects.new("RearWindow", mr)
    orr.data.materials.append(mat_glass)
    smooth_shade(orr)
    link_obj(orr, col)


def add_uv_quad(col, name, verts, uvs, mat):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    bverts = [bm.verts.new(v) for v in verts]
    face = bm.faces.new(bverts)
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    smooth_shade(o)
    link_obj(o, col)
    return o


def add_uv_disc(col, name, center, radius, facing_x, mat, segs=32):
    """Circular UV-mapped badge disc with zero square corner overhang."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center
    c_vert = bm.verts.new((cx, cy, cz))
    ring = []
    for i in range(segs):
        ang = i * 2.0 * math.pi / segs
        vy = cy + math.cos(ang) * radius * (1.0 if facing_x > 0 else -1.0)
        vz = cz + math.sin(ang) * radius
        ring.append((bm.verts.new((cx, vy, vz)), (0.5 + math.cos(ang) * 0.48, 0.5 + math.sin(ang) * 0.48)))
    for i in range(segs):
        a, uva = ring[i]
        b, uvb = ring[(i + 1) % segs]
        if facing_x > 0:
            f = bm.faces.new((c_vert, a, b))
            for lp, uv in zip(f.loops, ((0.5, 0.5), uva, uvb)):
                lp[uv_layer].uv = uv
        else:
            f = bm.faces.new((c_vert, b, a))
            for lp, uv in zip(f.loops, ((0.5, 0.5), uvb, uva)):
                lp[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    smooth_shade(o)
    link_obj(o, col)
    return o


def build_front_fascia(col, mat_chrome, mat_dark, mat_black_gloss, mat_headlight, mat_emblem, mat_plate, mat_amber, mat_fog):
    """Build headlights, chrome smiling grille trim, emblem, fog lamps, wipers, license plate, roof markers."""
    # 1. Left & right swept projector LED headlight assemblies
    for side in (-1, 1):
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        nu, nv = 8, 4
        grid = []
        for j in range(nv + 1):
            v = j / nv
            row = []
            for k in range(nu + 1):
                u = k / nu
                y_mag = 0.52 + 0.56 * u
                u_norm = side * (y_mag / body_profile_y_at(-5.70, 0.90))
                z_bot = 0.80 + 0.08 * (u ** 1.3)
                z_top = 0.99 + 0.14 * (u ** 1.15)
                z = z_bot + (z_top - z_bot) * v
                y = side * y_mag
                x = front_x_at(z, clamp(u_norm, -1, 1)) - 0.032
                row.append((bm.verts.new((x, y, z)), (u, v)))
            grid.append(row)
        for j in range(nv):
            for k in range(nu):
                a, uva = grid[j][k]
                b, uvb = grid[j][k + 1]
                c, uvc = grid[j + 1][k + 1]
                d, uvd = grid[j + 1][k]
                if side > 0:
                    f = bm.faces.new((a, d, c, b))
                    for lp, uv in zip(f.loops, (uva, uvd, uvc, uvb)):
                        lp[uv_layer].uv = uv
                else:
                    f = bm.faces.new((a, b, c, d))
                    for lp, uv in zip(f.loops, (uva, uvb, uvc, uvd)):
                        lp[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mh = bpy.data.meshes.new(f"Headlight_{'R' if side > 0 else 'L'}")
        bm.to_mesh(mh); bm.free()
        oh = bpy.data.objects.new(mh.name, mh)
        oh.data.materials.append(mat_headlight)
        smooth_shade(oh)
        link_obj(oh, col)

        # Lower round fog lamp inside sculpted dark recess
        yf = side * 0.90
        zf = 0.56
        xf = front_x_at(zf, clamp(yf / HALF_W, -1, 1)) - 0.022
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.070, depth=0.04, location=(xf, yf, zf), rotation=(0, math.pi / 2, 0))
        bezel = bpy.context.active_object
        bezel.name = f"FogBezel_{'R' if side > 0 else 'L'}"
        bezel.data.materials.append(mat_dark)
        smooth_shade(bezel)
        link_obj(bezel, col)

        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.046, depth=0.045, location=(xf - 0.008, yf, zf), rotation=(0, math.pi / 2, 0))
        lens = bpy.context.active_object
        lens.name = f"FogLens_{'R' if side > 0 else 'L'}"
        lens.data.materials.append(mat_fog)
        smooth_shade(lens)
        link_obj(lens, col)

    # 2. Smiling chrome grille strip proud below emblem connecting headlights
    curve_data = bpy.data.curves.new("FrontGrilleSmile", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.016
    curve_data.bevel_resolution = 4
    sp = curve_data.splines.new("POLY")
    n_pts = 17
    sp.points.add(n_pts - 1)
    for i in range(n_pts):
        u = -1.0 + 2.0 * (i / (n_pts - 1))
        y = u * 0.58
        z = 0.77 + 0.065 * (u * u)
        x = front_x_at(z, y / body_profile_y_at(-5.70, z)) - 0.036
        sp.points[i].co = (x, y, z, 1.0)
    smile = bpy.data.objects.new("FrontGrilleSmile", curve_data)
    smile.data.materials.append(mat_chrome)
    link_obj(smile, col)

    # Recessed lower air intake slit below plate
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.98, 0.0, 0.42))
    intake = bpy.context.active_object
    intake.name = "FrontLowerIntake"
    intake.scale = (0.04, 0.86, 0.075)
    bpy.ops.object.transform_apply(scale=True)
    intake.data.materials.append(mat_dark)
    link_obj(intake, col)

    # 3. Centered circular chrome emblem badge (zero square corners!)
    ze = 0.90
    xe = front_x_at(ze, 0.0) - 0.036
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.125, depth=0.024, location=(xe, 0.0, ze), rotation=(0, math.pi / 2, 0))
    ring = bpy.context.active_object
    ring.name = "FrontEmblemRing"
    ring.data.materials.append(mat_chrome)
    smooth_shade(ring)
    link_obj(ring, col)

    add_uv_disc(col, "FrontEmblemFace", (xe - 0.015, 0.0, ze), 0.118, -1, mat_emblem)

    # Front blank registration plate
    zp = 0.56
    xp = front_x_at(zp, 0.0) - 0.032
    add_uv_quad(
        col,
        "FrontPlate",
        [
            (xp, -0.27, zp - 0.068),
            (xp, 0.27, zp - 0.068),
            (xp, 0.27, zp + 0.068),
            (xp, -0.27, zp + 0.068),
        ],
        [(0, 0), (1, 0), (1, 1), (0, 1)],
        mat_plate,
    )

    # 4. Dual articulated matte-black windshield wipers parked across lower windshield brow
    for wy, ang_y in [(-0.46, 0.10), (0.38, -0.09)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.92, wy, 1.60))
        wp = bpy.context.active_object
        wp.name = f"Wiper_{'R' if wy > 0 else 'L'}"
        wp.scale = (0.032, 0.68, 0.032)
        wp.rotation_euler = (ang_y, 0.0, 0.16 if wy > 0 else -0.16)
        bpy.ops.object.transform_apply(scale=True)
        wp.data.materials.append(mat_dark)
        link_obj(wp, col)

    # 5. Five amber roof forehead clearance marker lights
    for u in [-0.72, -0.36, 0.0, 0.36, 0.72]:
        y = u * 1.00
        z = 3.44 - 0.04 * (u * u)
        x = front_x_at(z, u * 0.85) - 0.025
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, z))
        mk = bpy.context.active_object
        mk.name = f"RoofMarkerF_{u:.2f}"
        mk.scale = (0.04, 0.08, 0.03)
        bpy.ops.object.transform_apply(scale=True)
        mk.data.materials.append(mat_amber)
        link_obj(mk, col)


def build_side_mirrors(col, mat_dark, mat_mirror_glass):
    """Build compact factory OEM swan-neck matte-black coach side mirrors."""
    for side in (-1, 1):
        # Upper A-pillar mounting gusset
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.48, side * 1.15, 2.94))
        gus = bpy.context.active_object
        gus.name = f"MirrorMount_{'R' if side > 0 else 'L'}"
        gus.scale = (0.24, 0.14, 0.18)
        bpy.ops.object.transform_apply(scale=True)
        gus.data.materials.append(mat_dark)
        link_obj(gus, col)

        curve = bpy.data.curves.new(f"MirrorArm_{'R' if side > 0 else 'L'}", type="CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = 0.044
        curve.bevel_resolution = 5
        sp = curve.splines.new("BEZIER")
        pts = [
            Vector((-5.52, side * 1.16, 2.96)),
            Vector((-5.96, side * 1.34, 3.00)),
            Vector((-6.12, side * 1.40, 2.66)),
        ]
        sp.bezier_points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            bp = sp.bezier_points[i]
            bp.co = p
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"
        arm = bpy.data.objects.new(curve.name, curve)
        arm.data.materials.append(mat_dark)
        link_obj(arm, col)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-6.10, side * 1.40, 2.36))
        housing = bpy.context.active_object
        housing.name = f"MirrorHousing_{'R' if side > 0 else 'L'}"
        housing.scale = (0.15, 0.19, 0.56)
        bpy.ops.object.transform_apply(scale=True)
        bev = housing.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.045
        bev.segments = 4
        bpy.ops.object.modifier_apply(modifier=bev.name)
        housing.data.materials.append(mat_dark)
        smooth_shade(housing)
        link_obj(housing, col)

        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-6.020, side * 1.40, 2.36), rotation=(0, math.pi / 2, 0))
        mg = bpy.context.active_object
        mg.name = f"MirrorGlass_{'R' if side > 0 else 'L'}"
        mg.scale = (0.48, 0.145, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        mg.data.materials.append(mat_mirror_glass)
        link_obj(mg, col)


def build_side_details(col, mat_dark, mat_amber, mat_grille):
    """Build luggage compartment seams, black latches, amber side marker lights & engine side louvers."""
    for side in (-1, 1):
        # 3 luggage bay vertical seam lines between front and rear axles
        for sx in [-2.35, -0.78, 0.78, 2.02]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, side * (HALF_W - 0.01), 0.90))
            sm = bpy.context.active_object
            sm.name = f"LuggageSeam_{'R' if side > 0 else 'L'}_{sx:.2f}"
            sm.scale = (0.014, 0.012, 1.12)
            bpy.ops.object.transform_apply(scale=True)
            sm.data.materials.append(mat_dark)
            link_obj(sm, col)

        # Horizontal luggage skirt seam line
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.16, side * (HALF_W - 0.008), 1.44))
        hs = bpy.context.active_object
        hs.name = f"LuggageTopSeam_{'R' if side > 0 else 'L'}"
        hs.scale = (4.38, 0.012, 0.014)
        bpy.ops.object.transform_apply(scale=True)
        hs.data.materials.append(mat_dark)
        link_obj(hs, col)

        # Recessed black latch handles (one per luggage door)
        for lx in [-1.56, 0.0, 1.40]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, side * (HALF_W + 0.004), 0.56))
            lh = bpy.context.active_object
            lh.name = f"Latch_{'R' if side > 0 else 'L'}_{lx:.2f}"
            lh.scale = (0.11, 0.02, 0.075)
            bpy.ops.object.transform_apply(scale=True)
            lh.data.materials.append(mat_dark)
            link_obj(lh, col)

        # 4 amber side marker lights along lower skirt
        for mx in [-4.32, -1.96, 0.42, 4.18]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(mx, side * (HALF_W + 0.006), 0.44))
            mk = bpy.context.active_object
            mk.name = f"SideMarker_{'R' if side > 0 else 'L'}_{mx:.2f}"
            mk.scale = (0.11, 0.02, 0.055)
            bpy.ops.object.transform_apply(scale=True)
            mk.data.materials.append(mat_amber)
            link_obj(mk, col)

        # Side rear engine ventilation louver grille (x = 4.48..5.52, z = 0.48..1.38)
        yg = side * (HALF_W - 0.004)
        verts = (
            [(4.48, yg, 0.48), (5.52, yg, 0.48), (5.52, yg, 1.38), (4.48, yg, 1.38)]
            if side > 0
            else [(5.52, yg, 0.48), (4.48, yg, 0.48), (4.48, yg, 1.38), (5.52, yg, 1.38)]
        )
        add_uv_quad(col, f"SideVent_{'R' if side > 0 else 'L'}", verts, [(0, 0), (1, 0), (1, 1), (0, 1)], mat_grille)


def build_rear_fascia(col, mat_taillight, mat_grille, mat_chrome, mat_emblem, mat_plate, mat_dark, mat_red):
    """Build vertical L-shaped LED taillights, louvered rear engine grille, badge, plate, exhaust & markers."""
    for side in (-1, 1):
        # Tall vertical L-shaped ruby LED taillight wrapping slightly onto rear corner
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        pts_y = [0.95, 1.08, 1.20]
        z0, z1 = 0.68, 1.66
        grid = []
        for j in range(2):
            z = z0 + (z1 - z0) * j
            row = []
            for k, ym in enumerate(pts_y):
                # Mirror U so the vertical L light-guide bar sits on the OUTER corner on both sides!
                u = k / (len(pts_y) - 1) if side > 0 else 1.0 - (k / (len(pts_y) - 1))
                y = side * ym
                x = rear_x_at(z, clamp(y / HALF_W, -1, 1)) + 0.032
                row.append((bm.verts.new((x, y, z)), (u, j)))
            grid.append(row)
        for k in range(len(pts_y) - 1):
            a, uva = grid[0][k]
            b, uvb = grid[0][k + 1]
            c, uvc = grid[1][k + 1]
            d, uvd = grid[1][k]
            if side > 0:
                f = bm.faces.new((a, b, c, d))
                for lp, uv in zip(f.loops, (uva, uvb, uvc, uvd)):
                    lp[uv_layer].uv = uv
            else:
                f = bm.faces.new((a, d, c, b))
                for lp, uv in zip(f.loops, (uva, uvd, uvc, uvb)):
                    lp[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mt = bpy.data.meshes.new(f"Taillight_{'R' if side > 0 else 'L'}")
        bm.to_mesh(mt); bm.free()
        ot = bpy.data.objects.new(mt.name, mt)
        ot.data.materials.append(mat_taillight)
        smooth_shade(ot)
        link_obj(ot, col)

        # Lower corner red reflector dot
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.97, side * 1.05, 0.44))
        rf = bpy.context.active_object
        rf.name = f"RearReflector_{'R' if side > 0 else 'L'}"
        rf.scale = (0.02, 0.14, 0.04)
        bpy.ops.object.transform_apply(scale=True)
        rf.data.materials.append(mat_red)
        link_obj(rf, col)

        # Upper corner red marker light
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.82, side * 0.96, 3.40))
        rm = bpy.context.active_object
        rm.name = f"RoofMarkerR_{'R' if side > 0 else 'L'}"
        rm.scale = (0.04, 0.09, 0.035)
        bpy.ops.object.transform_apply(scale=True)
        rm.data.materials.append(mat_red)
        link_obj(rm, col)

    # Wide horizontal louvered rear engine ventilation grille
    add_uv_quad(
        col,
        "RearEngineGrille",
        [
            (6.005, -0.78, 0.84),
            (6.005, 0.78, 0.84),
            (6.005, 0.78, 1.48),
            (6.005, -0.78, 1.48),
        ],
        [(0, 0), (1, 0), (1, 1), (0, 1)],
        mat_grille,
    )

    # Rear chrome emblem badge centered above engine grille
    ze = 1.72
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.115, depth=0.025, location=(5.998, 0.0, ze), rotation=(0, math.pi / 2, 0))
    rr = bpy.context.active_object
    rr.name = "RearEmblemRing"
    rr.data.materials.append(mat_chrome)
    smooth_shade(rr)
    link_obj(rr, col)

    add_uv_disc(col, "RearEmblemFace", (6.013, 0.0, ze), 0.108, 1, mat_emblem)

    # Rear blank white registration plate
    add_uv_quad(
        col,
        "RearPlate",
        [
            (6.006, -0.27, 0.50),
            (6.006, 0.27, 0.50),
            (6.006, 0.27, 0.635),
            (6.006, -0.27, 0.635),
        ],
        [(0, 0), (1, 0), (1, 1), (0, 1)],
        mat_plate,
    )

    # Dark lower rear diffuser + twin exhaust tip
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.92, 0.0, 0.34))
    diff = bpy.context.active_object
    diff.name = "RearDiffuser"
    diff.scale = (0.14, 1.85, 0.10)
    bpy.ops.object.transform_apply(scale=True)
    diff.data.materials.append(mat_dark)
    link_obj(diff, col)

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.045, depth=0.22, location=(5.92, -0.68, 0.26), rotation=(0, math.pi / 2, 0))
    ex = bpy.context.active_object
    ex.name = "ExhaustTip"
    ex.data.materials.append(mat_chrome)
    smooth_shade(ex)
    link_obj(ex, col)


def build_single_wheel(col, name: str, ax: float, side: int, dual: bool, mat_tyre, mat_rim, mat_chrome):
    """Build one rotatable wheel assembly pivoted at (ax, side * WHEEL_Y_OUT, WHEEL_R)."""
    parent = bpy.data.objects.new(name, None)
    parent.location = (ax, side * WHEEL_Y_OUT, WHEEL_R)
    link_obj(parent, col)

    offsets = [0.0, -side * 0.33] if dual else [0.0]
    for idx, oy in enumerate(offsets):
        # Sculpted radial tyre torus/cylinder profile with tread UVs
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        n_seg = 36
        # Cross-section profile around tread & sidewalls (y_local, radius)
        prof = [
            (-TYRE_W * 0.50, 0.285),
            (-TYRE_W * 0.52, 0.365),
            (-TYRE_W * 0.46, 0.445),
            (-TYRE_W * 0.36, WHEEL_R),
            (0.0, WHEEL_R),
            (TYRE_W * 0.36, WHEEL_R),
            (TYRE_W * 0.46, 0.445),
            (TYRE_W * 0.52, 0.365),
            (TYRE_W * 0.50, 0.285),
        ]
        rings = []
        for s in range(n_seg + 1):
            u = s / n_seg
            ang = u * 2.0 * math.pi
            cx, cz = math.cos(ang), math.sin(ang)
            ring = []
            for p_idx, (py, pr) in enumerate(prof):
                v = p_idx / (len(prof) - 1)
                ring.append((bm.verts.new((cx * pr, oy + py, cz * pr)), (u * 3.0, v)))
            rings.append(ring)
        for s in range(n_seg):
            for p_idx in range(len(prof) - 1):
                a, uva = rings[s][p_idx]
                b, uvb = rings[s + 1][p_idx]
                c, uvc = rings[s + 1][p_idx + 1]
                d, uvd = rings[s][p_idx + 1]
                f = bm.faces.new((a, b, c, d))
                for lp, uv in zip(f.loops, (uva, uvb, uvc, uvd)):
                    lp[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mt = bpy.data.meshes.new(f"{name}_Tyre_{idx}")
        bm.to_mesh(mt); bm.free()
        ot = bpy.data.objects.new(mt.name, mt)
        ot.data.materials.append(mat_tyre)
        smooth_shade(ot)
        ot.parent = parent
        link_obj(ot, col)

    # Outer polished Alcoa-style alloy rim face (UV circular disc)
    rim_y = side * (TYRE_W * 0.46)
    bm_r = bmesh.new()
    uv_layer = bm_r.loops.layers.uv.new("UVMap")
    n_seg = 32
    center_v = bm_r.verts.new((0.0, rim_y - side * 0.035, 0.0))
    ring_out = []
    for s in range(n_seg):
        ang = s * 2.0 * math.pi / n_seg
        vx, vz = math.cos(ang) * 0.292, math.sin(ang) * 0.292
        ring_out.append((bm_r.verts.new((vx, rim_y, vz)), (0.5 + math.cos(ang) * 0.48, 0.5 + math.sin(ang) * 0.48)))
    for s in range(n_seg):
        a, uva = ring_out[s]
        b, uvb = ring_out[(s + 1) % n_seg]
        if side > 0:
            f = bm_r.faces.new((center_v, b, a))
            for lp, uv in zip(f.loops, ((0.5, 0.5), uvb, uva)):
                lp[uv_layer].uv = uv
        else:
            f = bm_r.faces.new((center_v, a, b))
            for lp, uv in zip(f.loops, ((0.5, 0.5), uva, uvb)):
                lp[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    mr = bpy.data.meshes.new(f"{name}_Rim")
    bm_r.to_mesh(mr); bm_r.free()
    orim = bpy.data.objects.new(mr.name, mr)
    orim.data.materials.append(mat_rim)
    smooth_shade(orim)
    orim.parent = parent
    link_obj(orim, col)

    # Raised 3D chrome hub cap & 10 real chrome lug nuts so sunlight catches depth!
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.095, depth=0.055, location=(0.0, rim_y - side * 0.005, 0.0), rotation=(math.pi / 2, 0, 0))
    hub = bpy.context.active_object
    hub.name = f"{name}_Hub"
    hub.data.materials.append(mat_chrome)
    smooth_shade(hub)
    hub.parent = parent
    link_obj(hub, col)

    for i in range(10):
        ang = i * 2.0 * math.pi / 10.0
        lx = math.cos(ang) * 0.132
        lz = math.sin(ang) * 0.132
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.014, depth=0.032, location=(lx, rim_y + side * 0.002, lz), rotation=(math.pi / 2, 0, 0))
        lug = bpy.context.active_object
        lug.name = f"{name}_Lug_{i}"
        lug.data.materials.append(mat_chrome)
        lug.parent = parent
        link_obj(lug, col)

    return parent


def build_roof_hvac(col, mat_white, mat_dark, mat_ac_fans):
    """Build streamlined mid-roof AC pod with 3 circular fans + 2 emergency roof hatches."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.05, 0.0, 3.63))
    pod = bpy.context.active_object
    pod.name = "RoofHVACPod"
    pod.scale = (3.40, 1.56, 0.30)
    bpy.ops.object.transform_apply(scale=True)
    bev = pod.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.12
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier=bev.name)
    pod.data.materials.append(mat_white)
    smooth_shade(pod)
    link_obj(pod, col)

    # Top recessed fan deck mapped with ac_fans.webp
    add_uv_quad(
        col,
        "RoofHVACFans",
        [
            (-1.28, -0.52, 3.788),
            (1.38, -0.52, 3.788),
            (1.38, 0.52, 3.788),
            (-1.28, 0.52, 3.788),
        ],
        [(0, 0), (1, 0), (1, 1), (0, 1)],
        mat_ac_fans,
    )

    # Front & rear emergency escape hatches
    for hx, label in [(-3.45, "Front"), (3.55, "Rear")]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(hx, 0.0, 3.555))
        rim = bpy.context.active_object
        rim.name = f"RoofHatchFrame_{label}"
        rim.scale = (0.76, 0.72, 0.04)
        bpy.ops.object.transform_apply(scale=True)
        rim.data.materials.append(mat_dark)
        link_obj(rim, col)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(hx, 0.0, 3.58))
        lid = bpy.context.active_object
        lid.name = f"RoofHatchLid_{label}"
        lid.scale = (0.68, 0.64, 0.045)
        bpy.ops.object.transform_apply(scale=True)
        lid.data.materials.append(mat_white)
        link_obj(lid, col)


def build_interior(col, mat_dark, mat_headrest):
    """Build driver cockpit & 11 rows of 2+2 touring coach seats visible subtly through tinted glass."""
    # Driver dashboard cowl
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.22, 0.0, 1.56))
    dash = bpy.context.active_object
    dash.name = "DriverDashboard"
    dash.scale = (0.56, 1.88, 0.44)
    bpy.ops.object.transform_apply(scale=True)
    dash.data.materials.append(mat_dark)
    link_obj(dash, col)

    # Steering wheel on right-hand side (India touring coach!)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.22, minor_radius=0.025, location=(-5.05, 0.62, 1.92), rotation=(0.0, 1.05, 0.0)
    )
    sw = bpy.context.active_object
    sw.name = "SteeringWheel"
    sw.data.materials.append(mat_dark)
    smooth_shade(sw)
    link_obj(sw, col)

    # Interior floor slab
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.15, 0.0, 1.38))
    fl = bpy.context.active_object
    fl.name = "CabinFloor"
    fl.scale = (10.6, 2.20, 0.06)
    bpy.ops.object.transform_apply(scale=True)
    fl.data.materials.append(mat_dark)
    link_obj(fl, col)

    # 11 rows of 2+2 high-back touring seats with ivory headrest covers
    bm_seat = bmesh.new()
    bm_head = bmesh.new()
    for r in range(11):
        sx = -3.85 + r * 0.86
        for sy in (-0.82, -0.36, 0.36, 0.82):
            bmesh.ops.create_cube(
                bm_seat,
                size=1.0,
                matrix=Matrix.Translation((sx, sy, 2.04)) @ Matrix.Diagonal((0.18, 0.40, 0.82, 1.0)),
            )
            bmesh.ops.create_cube(
                bm_head,
                size=1.0,
                matrix=Matrix.Translation((sx - 0.02, sy, 2.46)) @ Matrix.Diagonal((0.17, 0.34, 0.16, 1.0)),
            )
    ms = bpy.data.meshes.new("PassengerSeats")
    mh = bpy.data.meshes.new("PassengerHeadrests")
    bm_seat.to_mesh(ms); bm_seat.free()
    bm_head.to_mesh(mh); bm_head.free()
    os_obj = bpy.data.objects.new("PassengerSeats", ms)
    oh_obj = bpy.data.objects.new("PassengerHeadrests", mh)
    os_obj.data.materials.append(mat_dark)
    oh_obj.data.materials.append(mat_headrest)
    link_obj(os_obj, col)
    link_obj(oh_obj, col)


def render_qc(col_cam):
    scene = bpy.context.scene
    # Use EEVEE for fast reliable multi-angle preview renders
    engines = [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"

    # Soft bright studio sky background so white clearcoat + dark sweep glass pop sharply
    world = bpy.data.worlds.new("CoachStudio")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.76, 0.82, 0.88, 1.0)
        bg.inputs["Strength"].default_value = 1.15
    scene.world = world

    # Key sun + cool fill + rim
    for name, rot, energy, col in [
        ("KeySun", (0.72, 0.25, 0.78), 3.6, (1.0, 0.96, 0.90)),
        ("FillSun", (0.85, -0.35, -2.2), 1.4, (0.82, 0.90, 1.0)),
    ]:
        ld = bpy.data.lights.new(name, type="SUN")
        ld.energy = energy
        ld.color = col
        lo = bpy.data.objects.new(name, ld)
        lo.rotation_euler = rot
        link_obj(lo, col_cam)

    # Studio ground plane for crisp contact grounding
    bpy.ops.mesh.primitive_plane_add(size=80.0, location=(0.0, 0.0, 0.0))
    gp = bpy.context.active_object
    gp.name = "StudioGround"
    gp.data.materials.append(make_mat("StudioFloor", (0.28, 0.30, 0.32, 1.0), roughness=0.82))
    link_obj(gp, col_cam)

    def shoot(filename: str, loc, target, lens=45.0):
        cd = bpy.data.cameras.new(filename)
        cd.lens = lens
        co = bpy.data.objects.new(filename, cd)
        co.location = loc
        direction = Vector(target) - Vector(loc)
        co.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        link_obj(co, col_cam)
        scene.camera = co
        scene.render.filepath = os.path.join(RENDER_DIR, filename)
        bpy.ops.render.render(write_still=True)

    shoot("01_front_34.png", (-11.8, 6.2, 2.5), (-0.8, 0.0, 1.65), lens=44)
    shoot("02_front.png", (-13.2, 0.0, 1.85), (0.0, 0.0, 1.75), lens=50)
    shoot("03_side.png", (0.0, 15.8, 1.95), (0.0, 0.0, 1.75), lens=42)
    shoot("04_rear_34.png", (11.6, 5.8, 2.5), (0.5, 0.0, 1.75), lens=44)


def export_slim_glb():
    """Export mesh-only GLB (zero embedded images) so Three.js loads textures from public/journey/coach/*.webp."""
    # Remove studio ground/lights/cameras before exporting coach geometry
    coach_objs = [o for o in bpy.data.objects if o.type in ("MESH", "EMPTY") and o.name != "StudioGround"]
    # Convert curve objects (mirror arms, grille smile) to mesh before exporting
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(bpy.data.objects):
        if o.type == "CURVE":
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target="MESH")
            o.select_set(False)

    # Detach image textures from materials temporarily for mesh-only GLB export
    saved_links = []
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nt = mat.node_tree
        for link in list(nt.links):
            if link.from_node.type == "TEX_IMAGE":
                saved_links.append((nt, link.from_socket, link.to_socket))
                nt.links.remove(link)

    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        if o.type in ("MESH", "EMPTY") and o.name != "StudioGround":
            o.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    kb = os.path.getsize(GLB_OUT) / 1024
    print(f"Exported slim mesh-only GLB: {GLB_OUT} ({kb:.1f} KB)")

    # Restore links before saving full .blend? (We save .blend BEFORE stripping in main!)


def main():
    clear_scene()
    col_body = get_collection("01_Body")
    col_glass = get_collection("02_Glass_Sweep")
    col_front = get_collection("03_Front_Fascia")
    col_mirrors = get_collection("04_Mirrors")
    col_side = get_collection("05_Side_Details")
    col_rear = get_collection("06_Rear_Fascia")
    col_wheels = get_collection("07_Wheels")
    col_roof = get_collection("08_Roof_HVAC")
    col_int = get_collection("09_Interior")
    col_studio = get_collection("99_Studio")

    # Materials (Principled BSDF matching reference sheets!)
    mat_white = make_mat("CoachPaintWhite", (0.94, 0.94, 0.93, 1.0), metallic=0.08, roughness=0.20, coat=0.65, coat_rough=0.03)
    mat_black_gloss = make_mat("CoachGlossBlack", (0.015, 0.016, 0.018, 1.0), metallic=0.12, roughness=0.08, coat=0.85, coat_rough=0.02)
    mat_glass = make_mat("CoachTintedGlass", (0.008, 0.014, 0.018, 1.0), metallic=0.22, roughness=0.04, coat=1.0, coat_rough=0.01, alpha=0.92, ior=1.52)
    mat_dark = make_mat("CoachPlasticDark", (0.045, 0.048, 0.052, 1.0), metallic=0.0, roughness=0.46)
    mat_chrome = make_mat("CoachChrome", (0.90, 0.92, 0.95, 1.0), metallic=1.0, roughness=0.10)
    mat_mirror_glass = make_mat("CoachMirrorGlass", (0.92, 0.94, 0.96, 1.0), metallic=1.0, roughness=0.03)
    mat_amber = make_mat("CoachAmberMarker", (0.96, 0.45, 0.02, 1.0), roughness=0.18, emission=(0.95, 0.42, 0.02), emission_strength=1.4)
    mat_red = make_mat("CoachRedMarker", (0.82, 0.04, 0.04, 1.0), roughness=0.18, emission=(0.85, 0.05, 0.04), emission_strength=1.2)
    mat_fog = make_mat("CoachFogLens", (0.95, 0.96, 1.0, 1.0), roughness=0.08, emission=(0.98, 0.96, 0.88), emission_strength=1.6)
    mat_headrest = make_mat("CoachHeadrestIvory", (0.86, 0.83, 0.78, 1.0), roughness=0.72)

    mat_headlight = make_mat("CoachHeadlight", roughness=0.06, coat=0.9, tex_albedo="headlight.png", tex_emissive="headlight_emissive.png", emission_strength=1.8)
    mat_taillight = make_mat("CoachTaillight", roughness=0.08, coat=0.9, tex_albedo="taillight.png", tex_emissive="taillight_emissive.png", emission_strength=1.6)
    mat_tyre = make_mat("CoachTyre", roughness=0.82, tex_albedo="tyre_tread.png", tex_normal="tyre_tread_normal.png", normal_strength=1.4)
    mat_rim = make_mat("CoachAlloyRim", metallic=0.88, roughness=0.22, tex_albedo="alloy_rim.png", tex_normal="alloy_rim_normal.png", normal_strength=1.1)
    mat_grille = make_mat("CoachGrilleLouver", metallic=0.25, roughness=0.35, tex_albedo="grille_louver.png", tex_normal="grille_louver_normal.png", normal_strength=1.4)
    mat_ac_fans = make_mat("CoachACFans", metallic=0.35, roughness=0.45, tex_albedo="ac_fans.png")
    mat_emblem = make_mat("CoachEmblem", metallic=0.85, roughness=0.14, tex_albedo="emblem.png")
    mat_plate = make_mat("CoachPlate", roughness=0.30, tex_albedo="plate.png")

    build_body_shell(col_body, mat_white, mat_dark, mat_black_gloss, mat_glass)
    build_glazing_and_sweep(col_glass, mat_glass, mat_black_gloss, mat_dark)
    build_front_fascia(col_front, mat_chrome, mat_dark, mat_black_gloss, mat_headlight, mat_emblem, mat_plate, mat_amber, mat_fog)
    build_side_mirrors(col_mirrors, mat_dark, mat_mirror_glass)
    build_side_details(col_side, mat_dark, mat_amber, mat_grille)
    build_rear_fascia(col_rear, mat_taillight, mat_grille, mat_chrome, mat_emblem, mat_plate, mat_dark, mat_red)
    build_single_wheel(col_wheels, "Wheel_FR", FRONT_AXLE_X, 1, False, mat_tyre, mat_rim, mat_chrome)
    build_single_wheel(col_wheels, "Wheel_FL", FRONT_AXLE_X, -1, False, mat_tyre, mat_rim, mat_chrome)
    build_single_wheel(col_wheels, "Wheel_RR", REAR_AXLE_X, 1, True, mat_tyre, mat_rim, mat_chrome)
    build_single_wheel(col_wheels, "Wheel_RL", REAR_AXLE_X, -1, True, mat_tyre, mat_rim, mat_chrome)
    build_roof_hvac(col_roof, mat_white, mat_dark, mat_ac_fans)
    build_interior(col_int, mat_dark, mat_headrest)

    render_qc(col_studio)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print(f"Saved Blender source: {BLEND_OUT}")
    export_slim_glb()


if __name__ == "__main__":
    main()
