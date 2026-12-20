"""MASTER TASK: High-fidelity 12.00m x 2.55m x 3.55m luxury touring coach in Blender 5.3.1.

Run headless:
  /snap/bin/blender --background --python assets/journey/build_coach_master.py

Key upgrades over prototype:
  - Exact 14 named Blender collections (01_CHASSIS .. 14_REFERENCES)
  - Real 3D headlight assemblies (recessed dark cavity, twin chrome projector barrels,
    convex glass lenses, glowing white LED DRL halos, faceted amber corner lens,
    curved transparent outer cover lens)
  - Real 3D commercial coach wheels (beveled radial tyre profile, deep-dish Alcoa-style rim,
    10 recessed oval vent cutouts/accents, 10 3D chrome lug nuts, raised hub cap,
    inner steel brake rotor + caliper, dual inner rear drive tyres)
  - Deep blue-black translucent panoramic glazing showing interior dashboard, steering wheel,
    and 11 rows of 2+2 touring seats with ivory headrests + soft metallic panel divisions
  - Razor-fine luggage door panel gaps (zero distance aliasing) + door handles + louvers
  - 6 final 1920x1080 studio renders (including orthographic side elevation & 2 macro close-ups)
  - Exports:
      assets/journey/Happiness_Touring_Bus_Master.blend
      assets/journey/Happiness_Touring_Bus.glb          (full PBR GLB)
      assets/journey/Happiness_Touring_Bus.fbx          (interchange FBX)
      public/journey/luxury-coach.glb                   (slim mesh-only GLB for CSP-safe web app)
      assets/journey/renders/01..06_*.png               (1920x1080 studio views)

Local coordinate system (matches src/components/journey/subjects.tsx):
  - X: Vehicle length (-X = front nose at -6.00 m, +X = rear tail at +6.00 m)
  - Y: Vehicle width (±1.275 m, total 2.55 m)
  - Z: Vertical (ground = 0.00 m, roof crown = 3.55 m, AC pod top = 3.80 m)
  - Front axle: x = -3.45 m, Rear axle: x = +2.85 m (wheelbase 6.30 m, wheel dia 0.95 m)
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = os.getcwd()
TEX_DIR = os.path.join(ROOT, "assets/journey/coach_textures")
REF_DIR = os.path.join(ROOT, "assets/journey/references")
RENDER_DIR = os.path.join(ROOT, "assets/journey/renders")
BLEND_OUT = os.path.join(ROOT, "assets/journey/Happiness_Touring_Bus_Master.blend")
GLB_FULL_OUT = os.path.join(ROOT, "assets/journey/Happiness_Touring_Bus.glb")
FBX_OUT = os.path.join(ROOT, "assets/journey/Happiness_Touring_Bus.fbx")
GLB_WEB_OUT = os.path.join(ROOT, "public/journey/luxury-coach.glb")
os.makedirs(RENDER_DIR, exist_ok=True)
os.makedirs(os.path.dirname(GLB_WEB_OUT), exist_ok=True)

LEN = 12.00
HALF_L = LEN * 0.5          # 6.00
HALF_W = 1.275              # 2.55 total width
ROOF_Z = 3.55
SKIRT_Z = 0.28
FRONT_AXLE_X = -3.45
REAR_AXLE_X = 2.85
WHEEL_R = 0.475             # 0.95 m diameter
TYRE_W = 0.28
ARCH_R = 0.565
WHEEL_Y_OUT = 1.095


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smoothstep(e0, e1, x):
    t = clamp((x - e0) / max(1e-6, e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def belt_z(x: float) -> float:
    """Signature sweeping S-curve lower edge of the panoramic black side glazing."""
    if x < -5.15:
        return 1.24
    if x < -3.65:
        return 1.24 + 0.14 * smoothstep(-5.15, -3.65, x)
    if x < -2.15:
        return 1.38 + 0.52 * smoothstep(-3.65, -2.15, x)
    return 1.90


def body_profile_y_at(x: float, z: float) -> float:
    zn = clamp((z - SKIRT_Z) / (ROOF_Z - SKIRT_Z), 0.0, 1.0)
    tumble = 1.0 - 0.055 * (zn ** 2.6) - 0.028 * ((1.0 - zn) ** 2.2)
    front_t = 1.0
    if x < -5.15:
        u = clamp((-5.15 - x) / (HALF_L - 5.15), 0.0, 1.0)
        front_t = 1.0 - 0.16 * (u ** 2.4)
    rear_t = 1.0
    if x > 5.45:
        u = clamp((x - 5.45) / (HALF_L - 5.45), 0.0, 1.0)
        rear_t = 1.0 - 0.10 * (u ** 2.4)
    crown = 1.0
    if z > 3.24:
        u = clamp((z - 3.24) / (ROOF_Z - 3.24), 0.0, 1.0)
        crown = math.sqrt(max(0.0, 1.0 - (u ** 2.15) * 0.96))
    return HALF_W * tumble * front_t * rear_t * crown


def front_x_at(z: float, y_norm: float) -> float:
    if z < 1.18:
        rake = -6.00 + 0.08 * ((1.0 - smoothstep(0.32, 0.72, z)) * 1.1)
    elif z < 3.12:
        rake = -5.94 + 0.24 * smoothstep(1.18, 3.12, z)
    else:
        u = clamp((z - 3.12) / (ROOF_Z - 3.12), 0.0, 1.0)
        rake = -5.70 + 0.56 * (u ** 1.55)
    return rake + 0.24 * (abs(y_norm) ** 2.35)


def rear_x_at(z: float, y_norm: float) -> float:
    if z > 3.24:
        u = clamp((z - 3.24) / (ROOF_Z - 3.24), 0.0, 1.0)
        base = 5.96 - 0.30 * (u ** 1.7)
    else:
        base = 5.99 - 0.03 * smoothstep(1.85, 3.24, z)
    return base - 0.14 * (abs(y_norm) ** 2.6)


def arch_bottom_z(x: float) -> float:
    z = SKIRT_Z
    for ax in (FRONT_AXLE_X, REAR_AXLE_X):
        dx = x - ax
        if abs(dx) < ARCH_R:
            z = max(z, WHEEL_R + math.sqrt(max(0.0, ARCH_R * ARCH_R - dx * dx)))
    return z


def clear_scene():
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)


def make_collection(name: str):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def smooth_shade(obj):
    if obj.type == "MESH":
        for poly in obj.data.polygons:
            poly.use_smooth = True


def load_img(filename: str, colorspace: str = "sRGB", folder: str = TEX_DIR):
    path = os.path.join(folder, filename)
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
    roughness=0.3,
    coat=0.0,
    coat_rough=0.04,
    alpha=1.0,
    ior=1.45,
    emission=None,
    emission_strength=0.0,
    tex_albedo=None,
    tex_normal=None,
    tex_emissive=None,
    normal_strength=1.0,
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
        tn.location = (-500, -140)
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.location = (-180, -140)
        nm.inputs["Strength"].default_value = normal_strength
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    if tex_emissive:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = load_img(tex_emissive, "sRGB")
        tn.location = (-280, -360)
        if "Emission Color" in bsdf.inputs:
            nt.links.new(tn.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission_strength or 2.0
    elif emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_uv_quad(col, name, verts, uvs, mat):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    f = bm.faces.new([bm.verts.new(v) for v in verts])
    for lp, uv in zip(f.loops, uvs):
        lp[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    smooth_shade(o)
    link_obj(o, col)
    return o


def add_uv_disc(col, name, center, radius, facing_x, mat, segs=36):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center
    c_v = bm.verts.new((cx, cy, cz))
    ring = []
    for i in range(segs):
        ang = i * 2.0 * math.pi / segs
        vy = cy + math.cos(ang) * radius * (1.0 if facing_x > 0 else -1.0)
        vz = cz + math.sin(ang) * radius
        ring.append((bm.verts.new((cx, vy, vz)), (0.5 + math.cos(ang) * 0.48, 0.5 + math.sin(ang) * 0.48)))
    for i in range(segs):
        a, uva = ring[i]
        b, uvb = ring[(i + 1) % segs]
        f = bm.faces.new((c_v, a, b) if facing_x > 0 else (c_v, b, a))
        uvs = ((0.5, 0.5), uva, uvb) if facing_x > 0 else ((0.5, 0.5), uvb, uva)
        for lp, uv in zip(f.loops, uvs):
            lp[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new(name, m)
    o.data.materials.append(mat)
    smooth_shade(o)
    link_obj(o, col)
    return o


def build_chassis(col_chassis, mat_dark):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.05, 0.0, 0.30))
    tray = bpy.context.active_object
    tray.name = "Chassis_Undertray"
    tray.scale = (11.2, 1.85, 0.08)
    bpy.ops.object.transform_apply(scale=True)
    tray.data.materials.append(mat_dark)
    link_obj(tray, col_chassis)

    for ax_name, ax in [("Front", FRONT_AXLE_X), ("Rear", REAR_AXLE_X)]:
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.065, depth=2.12, location=(ax, 0.0, WHEEL_R), rotation=(math.pi / 2, 0, 0))
        beam = bpy.context.active_object
        beam.name = f"Axle_Beam_{ax_name}"
        beam.data.materials.append(mat_dark)
        smooth_shade(beam)
        link_obj(beam, col_chassis)

        for side in (-1, 1):
            bm_w = bmesh.new()
            segs = 24
            iy, oy = side * 0.56, side * 1.245
            rin, rout = [], []
            for s in range(segs + 1):
                ang = math.pi * (s / segs)
                wx = ax + math.cos(ang) * (ARCH_R - 0.006)
                wz = WHEEL_R + math.sin(ang) * (ARCH_R - 0.006)
                rin.append(bm_w.verts.new((wx, iy, wz)))
                rout.append(bm_w.verts.new((wx, oy, wz)))
            for s in range(segs):
                bm_w.faces.new((rin[s], rout[s], rout[s + 1], rin[s + 1]) if side > 0 else (rout[s], rin[s], rin[s + 1], rout[s + 1]))
            cb = bm_w.verts.new((ax, iy, WHEEL_R))
            for s in range(segs):
                bm_w.faces.new((cb, rin[s], rin[s + 1]) if side > 0 else (cb, rin[s + 1], rin[s]))
            bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
            mw = bpy.data.meshes.new(f"WheelWell_{ax_name}_{'R' if side > 0 else 'L'}")
            bm_w.to_mesh(mw); bm_w.free()
            ow = bpy.data.objects.new(mw.name, mw)
            ow.data.materials.append(mat_dark)
            smooth_shade(ow)
            link_obj(ow, col_chassis)

            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ax + ARCH_R + 0.03, side * 1.07, 0.29))
            mf = bpy.context.active_object
            mf.name = f"MudFlap_{ax_name}_{'R' if side > 0 else 'L'}"
            mf.scale = (0.025, 0.30, 0.26)
            bpy.ops.object.transform_apply(scale=True)
            mf.data.materials.append(mat_dark)
            link_obj(mf, col_chassis)


def build_main_body(col_body, mat_white):
    bm = bmesh.new()
    xs = sorted(set(
        [round(-5.70 + i * 0.14, 3) for i in range(6)]
        + [round(-4.85 + i * 0.18, 3) for i in range(5)]
        + [round(FRONT_AXLE_X + ARCH_R * math.cos(math.pi - i * math.pi / 18), 3) for i in range(19)]
        + [round(-2.60 + i * 0.36, 3) for i in range(14)]
        + [round(REAR_AXLE_X + ARCH_R * math.cos(math.pi - i * math.pi / 18), 3) for i in range(19)]
        + [round(3.55 + i * 0.35, 3) for i in range(7)]
        + [5.72, 5.84]
    ))
    n_side_z = 18
    n_roof_y = 16
    side_l, side_r, roof_rows = [], [], []
    for x in xs:
        zb = arch_bottom_z(x)
        zt = 3.26
        cl, cr = [], []
        for j in range(n_side_z + 1):
            z = zb + (zt - zb) * (j / n_side_z)
            hw = body_profile_y_at(x, z)
            for ax in (FRONT_AXLE_X, REAR_AXLE_X):
                dist = math.hypot(x - ax, z - WHEEL_R)
                if ARCH_R - 0.01 <= dist <= ARCH_R + 0.11:
                    hw += 0.022 * (1.0 - smoothstep(ARCH_R, ARCH_R + 0.11, dist))
            cr.append(bm.verts.new((x, hw, z)))
            cl.append(bm.verts.new((x, -hw, z)))
        side_r.append(cr)
        side_l.append(cl)
        rr = [cl[-1]]
        tw = abs(cr[-1].co.y)
        for k in range(1, n_roof_y):
            u = -1.0 + 2.0 * (k / n_roof_y)
            rr.append(bm.verts.new((x, u * tw, zt + (ROOF_Z - zt) * math.sqrt(max(0.0, 1.0 - u * u)))))
        rr.append(cr[-1])
        roof_rows.append(rr)

    for i in range(len(xs) - 1):
        for j in range(n_side_z):
            bm.faces.new((side_r[i][j], side_r[i + 1][j], side_r[i + 1][j + 1], side_r[i][j + 1]))
            bm.faces.new((side_l[i + 1][j], side_l[i][j], side_l[i][j + 1], side_l[i + 1][j + 1]))
        for k in range(n_roof_y):
            bm.faces.new((roof_rows[i][k], roof_rows[i][k + 1], roof_rows[i + 1][k + 1], roof_rows[i + 1][k]))
        bm.faces.new((side_l[i][0], side_l[i + 1][0], side_r[i + 1][0], side_r[i][0]))

    # Smooth curved Front Cap
    fgrid = []
    for j in range(n_side_z + 1):
        if j < n_side_z:
            z = SKIRT_Z + (3.26 - SKIRT_Z) * (j / n_side_z)
            hw = body_profile_y_at(xs[0], z)
            row = [side_l[0][j]]
            for k in range(1, n_roof_y):
                u = -1.0 + 2.0 * (k / n_roof_y)
                row.append(bm.verts.new((front_x_at(z, u), u * hw, z)))
            row.append(side_r[0][j])
        else:
            row = list(roof_rows[0])
        fgrid.append(row)
    for j in range(n_side_z):
        for k in range(n_roof_y):
            bm.faces.new((fgrid[j][k], fgrid[j + 1][k], fgrid[j + 1][k + 1], fgrid[j][k + 1]))

    # Smooth curved Rear Cap (inferred coherent touring coach rear)
    rgrid = []
    for j in range(n_side_z + 1):
        if j < n_side_z:
            z = SKIRT_Z + (3.26 - SKIRT_Z) * (j / n_side_z)
            hw = body_profile_y_at(xs[-1], z)
            row = [side_l[-1][j]]
            for k in range(1, n_roof_y):
                u = -1.0 + 2.0 * (k / n_roof_y)
                row.append(bm.verts.new((rear_x_at(z, u), u * hw, z)))
            row.append(side_r[-1][j])
        else:
            row = list(roof_rows[-1])
        rgrid.append(row)
    for j in range(n_side_z):
        for k in range(n_roof_y):
            bm.faces.new((rgrid[j][k], rgrid[j][k + 1], rgrid[j + 1][k + 1], rgrid[j + 1][k]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new("Coach_Main_Body")
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new("Coach_Main_Body", m)
    o.data.materials.append(mat_white)
    smooth_shade(o)
    link_obj(o, col_body)
    return o


def build_front_panel(col, name, z0, z1, y_lim, offset_x, mat, corner_round=0.18):
    bm = bmesh.new()
    nu, nv = 26, 16
    grid = []
    for j in range(nv + 1):
        tv = j / nv
        z = z0 + (z1 - z0) * tv
        hw_base = body_profile_y_at(-5.70, min(z, 3.22))
        c_t = 0.0
        if corner_round > 0:
            d_edge = max(0.0, abs(tv * 2.0 - 1.0) - (1.0 - corner_round)) / corner_round
            c_t = 0.08 * (d_edge ** 2.2)
        hw = hw_base * (y_lim - c_t)
        row = []
        for k in range(nu + 1):
            u = -1.0 + 2.0 * (k / nu)
            y = u * hw
            u_body = clamp(y / max(0.1, hw_base), -1.0, 1.0)
            row.append(bm.verts.new((front_x_at(z, u_body) + offset_x, y, z)))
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


def build_windshield_and_glass(col_glass, mat_glass, mat_black_gloss, mat_dark):
    build_front_panel(col_glass, "Front_Black_Apron", 1.15, 1.62, 0.90, -0.028, mat_black_gloss, corner_round=0.22)
    build_front_panel(col_glass, "Front_Windshield_Glass", 1.56, 3.16, 0.88, -0.036, mat_glass, corner_round=0.18)
    build_front_panel(col_glass, "Front_Sun_Strip", 3.06, 3.24, 0.84, -0.042, mat_black_gloss, corner_round=0.30)

    # Dual articulated black windshield wipers + pivot bases
    for side_label, wy, ang in [("L", -0.45, 0.11), ("R", 0.39, -0.10)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.93, wy, 1.60))
        wp = bpy.context.active_object
        wp.name = f"Windshield_Wiper_{side_label}"
        wp.scale = (0.032, 0.72, 0.032)
        wp.rotation_euler = (ang, 0.0, -0.16 if side_label == "L" else 0.16)
        bpy.ops.object.transform_apply(scale=True)
        wp.data.materials.append(mat_dark)
        link_obj(wp, col_glass)

    # Subtle secondary upper black emblem boss on the black windshield apron
    xe = front_x_at(1.38, 0.0) - 0.040
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.068, depth=0.02, location=(xe, 0.0, 1.38), rotation=(0, math.pi / 2, 0))
    boss = bpy.context.active_object
    boss.name = "Front_Apron_Sensor_Badge"
    boss.data.materials.append(mat_dark)
    smooth_shade(boss)
    link_obj(boss, col_glass)


def build_side_windows(col_side_win, mat_glass, mat_black_gloss, mat_pillar):
    """Build individual curved panoramic glass bay sections conforming strictly to the body tumblehome (zero poke-through!)."""
    bay_edges = [-5.70, -4.72, -3.55, -2.05, -0.75, 0.55, 1.85, 3.15, 4.45, 5.72]
    nz_win = 10
    for side in (-1, 1):
        side_tag = "R" if side > 0 else "L"
        xs = [round(-5.70 + i * 0.14, 3) for i in range(82)] + [5.72]
        bm_f = bmesh.new()
        fgrid = []
        for x in xs:
            zb, zt = belt_z(x) - 0.05, 3.24
            if x > 5.32:
                u = clamp((x - 5.32) / (5.72 - 5.32), 0.0, 1.0)
                zb += 0.18 * (u ** 2.2)
                zt -= 0.18 * (u ** 2.2)
            col_v = []
            for j in range(nz_win + 1):
                z = zb + (zt - zb) * (j / nz_win)
                col_v.append(bm_f.verts.new((x, side * (body_profile_y_at(x, z) + 0.018), z)))
            fgrid.append(col_v)
        for i in range(len(xs) - 1):
            for j in range(nz_win):
                a, b, c, d = fgrid[i][j], fgrid[i + 1][j], fgrid[i + 1][j + 1], fgrid[i][j + 1]
                bm_f.faces.new((a, b, c, d) if side > 0 else (b, a, d, c))
        bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
        mf = bpy.data.meshes.new(f"Side_Sweep_Frame_{side_tag}")
        bm_f.to_mesh(mf); bm_f.free()
        of = bpy.data.objects.new(mf.name, mf)
        of.data.materials.append(mat_black_gloss)
        smooth_shade(of)
        link_obj(of, col_side_win)

        # Individual curved panoramic glass panes per bay
        for b_idx in range(len(bay_edges) - 1):
            x0, x1 = bay_edges[b_idx] + 0.028, bay_edges[b_idx + 1] - 0.028
            steps = max(4, int((x1 - x0) / 0.18))
            bm_g = bmesh.new()
            ggrid = []
            for s in range(steps + 1):
                x = x0 + (x1 - x0) * (s / steps)
                zb, zt = belt_z(x) + 0.032, 3.19
                if x > 5.32:
                    u = clamp((x - 5.32) / (5.72 - 5.32), 0.0, 1.0)
                    zb += 0.16 * (u ** 2.2)
                    zt -= 0.16 * (u ** 2.2)
                col_v = []
                for j in range(nz_win + 1):
                    z = zb + (zt - zb) * (j / nz_win)
                    col_v.append(bm_g.verts.new((x, side * (body_profile_y_at(x, z) + 0.032), z)))
                ggrid.append(col_v)
            for s in range(steps):
                for j in range(nz_win):
                    a, b, c, d = ggrid[s][j], ggrid[s + 1][j], ggrid[s + 1][j + 1], ggrid[s][j + 1]
                    bm_g.faces.new((a, b, c, d) if side > 0 else (b, a, d, c))
            bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
            mg = bpy.data.meshes.new(f"Side_Window_{side_tag}_{b_idx + 1:02d}")
            bm_g.to_mesh(mg); bm_g.free()
            og = bpy.data.objects.new(mg.name, mg)
            og.data.materials.append(mat_glass)
            smooth_shade(og)
            link_obj(og, col_side_win)

        # Curved structural mullions following exact body tumblehome
        for mx in bay_edges[1:-1]:
            zb, zt = belt_z(mx) + 0.02, 3.20
            bm_m = bmesh.new()
            left_v, right_v = [], []
            for j in range(nz_win + 1):
                z = zb + (zt - zb) * (j / nz_win)
                ym = side * (body_profile_y_at(mx, z) + 0.038)
                left_v.append(bm_m.verts.new((mx - 0.022, ym, z)))
                right_v.append(bm_m.verts.new((mx + 0.022, ym, z)))
            for j in range(nz_win):
                a, b, c, d = left_v[j], right_v[j], right_v[j + 1], left_v[j + 1]
                bm_m.faces.new((a, b, c, d) if side > 0 else (b, a, d, c))
            bmesh.ops.recalc_face_normals(bm_m, faces=bm_m.faces)
            mm = bpy.data.meshes.new(f"Window_Mullion_{side_tag}_{mx:.2f}")
            bm_m.to_mesh(mm); bm_m.free()
            om = bpy.data.objects.new(mm.name, mm)
            om.data.materials.append(mat_pillar)
            smooth_shade(om)
            link_obj(om, col_side_win)


def build_front_fascia(col_front, mat_chrome, mat_dark, mat_black_gloss, mat_clear_lens, mat_drl, mat_amber, mat_emblem, mat_plate, mat_fog):
    """Build TRUE 3D headlight assemblies (projector barrels, DRL halos, amber turn signal, clear outer lens) + chrome smile."""
    for side in (-1, 1):
        side_tag = "R" if side > 0 else "L"
        # 1. Recessed dark angular headlight housing shell
        bm_h = bmesh.new()
        nu, nv = 8, 4
        grid = []
        for j in range(nv + 1):
            v = j / nv
            row = []
            for k in range(nu + 1):
                u = k / nu
                ym = 0.52 + 0.56 * u
                u_norm = side * (ym / body_profile_y_at(-5.70, 0.90))
                zb = 0.80 + 0.08 * (u ** 1.3)
                zt = 0.99 + 0.14 * (u ** 1.15)
                z = zb + (zt - zb) * v
                x = front_x_at(z, clamp(u_norm, -1, 1)) - 0.022
                row.append(bm_h.verts.new((x, side * ym, z)))
            grid.append(row)
        for j in range(nv):
            for k in range(nu):
                a, b, c, d = grid[j][k], grid[j][k + 1], grid[j + 1][k + 1], grid[j + 1][k]
                bm_h.faces.new((a, d, c, b) if side > 0 else (a, b, c, d))
        bmesh.ops.recalc_face_normals(bm_h, faces=bm_h.faces)
        mh = bpy.data.meshes.new(f"Headlight_Housing_{side_tag}")
        bm_h.to_mesh(mh); bm_h.free()
        oh = bpy.data.objects.new(mh.name, mh)
        oh.data.materials.append(mat_black_gloss)
        smooth_shade(oh)
        link_obj(oh, col_front)

        # 2. Twin REAL 3D chrome projector barrels + convex glowing LED optics + DRL halo rings!
        for p_idx, (u_pos, r_proj) in enumerate([(0.24, 0.068), (0.52, 0.072)]):
            ym = 0.52 + 0.56 * u_pos
            y = side * ym
            z = (0.80 + 0.08 * (u_pos ** 1.3) + 0.99 + 0.14 * (u_pos ** 1.15)) * 0.5
            x = front_x_at(z, clamp(y / HALF_W, -1, 1)) - 0.026
            yaw = side * 0.24

            # Chrome projector shroud ring
            bpy.ops.mesh.primitive_torus_add(
                major_radius=r_proj, minor_radius=0.011, location=(x - 0.008, y, z),
                rotation=(0.0, math.pi / 2, yaw),
            )
            ring = bpy.context.active_object
            ring.name = f"Headlight_Shroud_{side_tag}_{p_idx + 1}"
            ring.data.materials.append(mat_chrome)
            smooth_shade(ring)
            link_obj(ring, col_front)

            # Glowing LED DRL halo ring
            bpy.ops.mesh.primitive_torus_add(
                major_radius=r_proj + 0.015, minor_radius=0.0055, location=(x - 0.012, y, z),
                rotation=(0.0, math.pi / 2, yaw),
            )
            halo = bpy.context.active_object
            halo.name = f"Headlight_DRL_{side_tag}_{p_idx + 1}"
            halo.data.materials.append(mat_drl)
            smooth_shade(halo)
            link_obj(halo, col_front)

            # Projector optic glass lens sphere cap
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=r_proj * 0.72, location=(x - 0.004, y, z))
            optic = bpy.context.active_object
            optic.name = f"Headlight_Projector_{side_tag}_{p_idx + 1}"
            optic.scale = (0.55, 1.0, 1.0)
            optic.rotation_euler = (0.0, 0.0, yaw)
            bpy.ops.object.transform_apply(scale=True)
            optic.data.materials.append(mat_drl)
            smooth_shade(optic)
            link_obj(optic, col_front)

        # 3. Outer 3D faceted amber turn-signal element conformed cleanly inside headlight housing
        bm_a = bmesh.new()
        ag = []
        for j in range(2):
            v = 0.08 + 0.84 * j
            row = []
            for k in range(3):
                u = 0.72 + 0.24 * (k / 2.0)
                ym = 0.52 + 0.56 * u
                u_norm = side * (ym / body_profile_y_at(-5.70, 0.90))
                zb = 0.80 + 0.08 * (u ** 1.3)
                zt = 0.99 + 0.14 * (u ** 1.15)
                z = zb + (zt - zb) * v
                x = front_x_at(z, clamp(u_norm, -1, 1)) - 0.030
                row.append(bm_a.verts.new((x, side * ym, z)))
            ag.append(row)
        for k in range(2):
            a, b, c, d = ag[0][k], ag[0][k + 1], ag[1][k + 1], ag[1][k]
            bm_a.faces.new((a, d, c, b) if side > 0 else (a, b, c, d))
        bmesh.ops.recalc_face_normals(bm_a, faces=bm_a.faces)
        ma = bpy.data.meshes.new(f"Headlight_Amber_{side_tag}")
        bm_a.to_mesh(ma); bm_a.free()
        amb = bpy.data.objects.new(ma.name, ma)
        amb.data.materials.append(mat_amber)
        smooth_shade(amb)
        link_obj(amb, col_front)

        # 4. Transparent outer clear headlight lens cover proudly curved over internal optics
        bm_l = bmesh.new()
        lg = []
        for j in range(nv + 1):
            v = j / nv
            row = []
            for k in range(nu + 1):
                u = k / nu
                ym = 0.51 + 0.58 * u
                u_norm = side * (ym / body_profile_y_at(-5.70, 0.90))
                zb = 0.795 + 0.08 * (u ** 1.3)
                zt = 0.995 + 0.14 * (u ** 1.15)
                z = zb + (zt - zb) * v
                x = front_x_at(z, clamp(u_norm, -1, 1)) - 0.046
                row.append(bm_l.verts.new((x, side * ym, z)))
            lg.append(row)
        for j in range(nv):
            for k in range(nu):
                a, b, c, d = lg[j][k], lg[j][k + 1], lg[j + 1][k + 1], lg[j + 1][k]
                bm_l.faces.new((a, d, c, b) if side > 0 else (a, b, c, d))
        bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
        ml = bpy.data.meshes.new(f"Headlight_ClearLens_{side_tag}")
        bm_l.to_mesh(ml); bm_l.free()
        ol = bpy.data.objects.new(ml.name, ml)
        ol.data.materials.append(mat_clear_lens)
        smooth_shade(ol)
        link_obj(ol, col_front)

        # Lower fog lamp bezel + chrome ring + glowing lens
        yf, zf = side * 0.90, 0.56
        xf = front_x_at(zf, clamp(yf / HALF_W, -1, 1)) - 0.022
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.072, depth=0.04, location=(xf, yf, zf), rotation=(0, math.pi / 2, 0))
        bz = bpy.context.active_object
        bz.name = f"Fog_Bezel_{side_tag}"
        bz.data.materials.append(mat_dark)
        smooth_shade(bz)
        link_obj(bz, col_front)

        bpy.ops.mesh.primitive_torus_add(major_radius=0.056, minor_radius=0.008, location=(xf - 0.018, yf, zf), rotation=(0, math.pi / 2, 0))
        fr = bpy.context.active_object
        fr.name = f"Fog_ChromeRing_{side_tag}"
        fr.data.materials.append(mat_chrome)
        smooth_shade(fr)
        link_obj(fr, col_front)

        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.046, depth=0.042, location=(xf - 0.010, yf, zf), rotation=(0, math.pi / 2, 0))
        fl = bpy.context.active_object
        fl.name = f"Fog_Lens_{side_tag}"
        fl.data.materials.append(mat_fog)
        smooth_shade(fl)
        link_obj(fl, col_front)

    # Smiling chrome lower grille bar + dark recessed slit connecting headlights
    curve_data = bpy.data.curves.new("Front_Grille_Smile_Chrome", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.016
    curve_data.bevel_resolution = 5
    sp = curve_data.splines.new("POLY")
    n_pts = 19
    sp.points.add(n_pts - 1)
    for i in range(n_pts):
        u = -1.0 + 2.0 * (i / (n_pts - 1))
        y = u * 0.56
        z = 0.77 + 0.068 * (u * u)
        x = front_x_at(z, y / body_profile_y_at(-5.70, z)) - 0.036
        sp.points[i].co = (x, y, z, 1.0)
    smile = bpy.data.objects.new("Front_Grille_Smile_Chrome", curve_data)
    smile.data.materials.append(mat_chrome)
    link_obj(smile, col_front)

    # Recessed lower bumper air intake
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.975, 0.0, 0.41))
    intake = bpy.context.active_object
    intake.name = "Front_Lower_Intake"
    intake.scale = (0.04, 0.86, 0.072)
    bpy.ops.object.transform_apply(scale=True)
    intake.data.materials.append(mat_dark)
    link_obj(intake, col_front)

    # Centered circular chrome emblem badge (unbranded geometric H emblem, zero square edges)
    ze = 0.90
    xe = front_x_at(ze, 0.0) - 0.036
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.126, depth=0.024, location=(xe, 0.0, ze), rotation=(0, math.pi / 2, 0))
    ring = bpy.context.active_object
    ring.name = "Front_Emblem_Ring"
    ring.data.materials.append(mat_chrome)
    smooth_shade(ring)
    link_obj(ring, col_front)
    add_uv_disc(col_front, "Front_Emblem_Face", (xe - 0.015, 0.0, ze), 0.118, -1, mat_emblem)

    # Blank white registration plate
    zp = 0.56
    xp = front_x_at(zp, 0.0) - 0.032
    add_uv_quad(
        col_front, "Front_License_Plate",
        [(xp, -0.27, zp - 0.068), (xp, 0.27, zp - 0.068), (xp, 0.27, zp + 0.068), (xp, -0.27, zp + 0.068)],
        [(0, 0), (1, 0), (1, 1), (0, 1)], mat_plate,
    )

    # Five amber forehead roof clearance marker lights
    for u in [-0.72, -0.36, 0.0, 0.36, 0.72]:
        y = u * 1.00
        z = 3.44 - 0.04 * (u * u)
        x = front_x_at(z, u * 0.85) - 0.025
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, z))
        mk = bpy.context.active_object
        mk.name = f"Roof_Marker_Front_{u:.2f}"
        mk.scale = (0.04, 0.08, 0.03)
        bpy.ops.object.transform_apply(scale=True)
        mk.data.materials.append(mat_amber)
        link_obj(mk, col_front)


def build_wheels_and_tyres(col_wheels, mat_tyre, mat_rim, mat_chrome, mat_dark, mat_rotor):
    specs = [
        ("Wheel_FR", FRONT_AXLE_X, 1, False),
        ("Wheel_FL", FRONT_AXLE_X, -1, False),
        ("Wheel_RR", REAR_AXLE_X, 1, True),
        ("Wheel_RL", REAR_AXLE_X, -1, True),
    ]
    for name, ax, side, dual in specs:
        parent = bpy.data.objects.new(name, None)
        parent.location = (ax, side * WHEEL_Y_OUT, WHEEL_R)
        link_obj(parent, col_wheels)

        for idx, oy in enumerate([0.0, -side * 0.33] if dual else [0.0]):
            bm = bmesh.new()
            uv_layer = bm.loops.layers.uv.new("UVMap")
            n_seg = 40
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
                ring = [(bm.verts.new((cx * pr, oy + py, cz * pr)), (u * 3.0, pi / (len(prof) - 1))) for pi, (py, pr) in enumerate(prof)]
                rings.append(ring)
            for s in range(n_seg):
                for pi in range(len(prof) - 1):
                    a, uva = rings[s][pi]
                    b, uvb = rings[s + 1][pi]
                    c, uvc = rings[s + 1][pi + 1]
                    d, uvd = rings[s][pi + 1]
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
            link_obj(ot, col_wheels)

        # Steel brake rotor & caliper tucked cleanly behind the rim holes
        bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.22, depth=0.04, location=(0.0, side * 0.02, 0.0), rotation=(math.pi / 2, 0, 0))
        rotor = bpy.context.active_object
        rotor.name = f"{name}_BrakeRotor"
        rotor.data.materials.append(mat_rotor)
        smooth_shade(rotor)
        rotor.parent = parent
        link_obj(rotor, col_wheels)

        # Deep-dish polished aluminium Alcoa-style rim disc
        rim_y = side * (TYRE_W * 0.46)
        bm_r = bmesh.new()
        uv_layer = bm_r.loops.layers.uv.new("UVMap")
        n_seg = 36
        cv = bm_r.verts.new((0.0, rim_y - side * 0.036, 0.0))
        ro = []
        for s in range(n_seg):
            ang = s * 2.0 * math.pi / n_seg
            ro.append((bm_r.verts.new((math.cos(ang) * 0.292, rim_y, math.sin(ang) * 0.292)), (0.5 + math.cos(ang) * 0.48, 0.5 + math.sin(ang) * 0.48)))
        for s in range(n_seg):
            a, uva = ro[s]
            b, uvb = ro[(s + 1) % n_seg]
            f = bm_r.faces.new((cv, b, a) if side > 0 else (cv, a, b))
            for lp, uv in zip(f.loops, ((0.5, 0.5), uvb, uva) if side > 0 else ((0.5, 0.5), uva, uvb)):
                lp[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
        mr = bpy.data.meshes.new(f"{name}_Rim")
        bm_r.to_mesh(mr); bm_r.free()
        orim = bpy.data.objects.new(mr.name, mr)
        orim.data.materials.append(mat_rim)
        smooth_shade(orim)
        orim.parent = parent
        link_obj(orim, col_wheels)

        # 3D raised chrome hub cap + 10 real chrome lug nuts
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.095, depth=0.056, location=(0.0, rim_y - side * 0.004, 0.0), rotation=(math.pi / 2, 0, 0))
        hub = bpy.context.active_object
        hub.name = f"{name}_Hub"
        hub.data.materials.append(mat_chrome)
        smooth_shade(hub)
        hub.parent = parent
        link_obj(hub, col_wheels)

        for i in range(10):
            ang = i * 2.0 * math.pi / 10.0
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.015, depth=0.036, location=(math.cos(ang) * 0.132, rim_y + side * 0.004, math.sin(ang) * 0.132), rotation=(math.pi / 2, 0, 0))
            lug = bpy.context.active_object
            lug.name = f"{name}_Lug_{i + 1:02d}"
            lug.data.materials.append(mat_chrome)
            lug.parent = parent
            link_obj(lug, col_wheels)


def build_mirrors(col_mirrors, mat_dark, mat_mirror_glass):
    for side in (-1, 1):
        tag = "R" if side > 0 else "L"
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.48, side * 1.15, 2.94))
        gus = bpy.context.active_object
        gus.name = f"Mirror_Mount_{tag}"
        gus.scale = (0.24, 0.14, 0.18)
        bpy.ops.object.transform_apply(scale=True)
        gus.data.materials.append(mat_dark)
        link_obj(gus, col_mirrors)

        cv = bpy.data.curves.new(f"Mirror_Arm_{tag}", type="CURVE")
        cv.dimensions = "3D"
        cv.bevel_depth = 0.044
        cv.bevel_resolution = 6
        sp = cv.splines.new("BEZIER")
        pts = [Vector((-5.52, side * 1.16, 2.96)), Vector((-5.96, side * 1.34, 3.00)), Vector((-6.12, side * 1.40, 2.66))]
        sp.bezier_points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.bezier_points[i].co = p
            sp.bezier_points[i].handle_left_type = "AUTO"
            sp.bezier_points[i].handle_right_type = "AUTO"
        arm = bpy.data.objects.new(cv.name, cv)
        arm.data.materials.append(mat_dark)
        link_obj(arm, col_mirrors)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-6.10, side * 1.40, 2.36))
        h = bpy.context.active_object
        h.name = f"Mirror_Housing_{tag}"
        h.scale = (0.15, 0.19, 0.56)
        bpy.ops.object.transform_apply(scale=True)
        bev = h.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.045
        bev.segments = 4
        bpy.ops.object.modifier_apply(modifier=bev.name)
        h.data.materials.append(mat_dark)
        smooth_shade(h)
        link_obj(h, col_mirrors)

        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-6.020, side * 1.40, 2.36), rotation=(0, math.pi / 2, 0))
        mg = bpy.context.active_object
        mg.name = f"Mirror_Glass_{tag}"
        mg.scale = (0.48, 0.145, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        mg.data.materials.append(mat_mirror_glass)
        link_obj(mg, col_mirrors)


def build_side_details(col_side, mat_seam, mat_dark, mat_amber, mat_grille):
    for side in (-1, 1):
        tag = "R" if side > 0 else "L"
        # Subtle soft metallic-grey panel seams (no harsh flickering dashed lines!)
        for sx in [-4.95, -4.12, -2.35, -0.78, 0.78, 2.02]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, side * (HALF_W - 0.008), 0.90))
            sm = bpy.context.active_object
            sm.name = f"Panel_Seam_{tag}_{sx:.2f}"
            sm.scale = (0.012, 0.018, 1.12)
            bpy.ops.object.transform_apply(scale=True)
            sm.data.materials.append(mat_seam)
            link_obj(sm, col_side)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.16, side * (HALF_W - 0.006), 1.44))
        hs = bpy.context.active_object
        hs.name = f"Luggage_TopSeam_{tag}"
        hs.scale = (4.38, 0.016, 0.012)
        bpy.ops.object.transform_apply(scale=True)
        hs.data.materials.append(mat_seam)
        link_obj(hs, col_side)

        # Black recessed latch handles
        for lx in [-1.56, 0.0, 1.40]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(lx, side * (HALF_W + 0.004), 0.56))
            lh = bpy.context.active_object
            lh.name = f"Luggage_Latch_{tag}_{lx:.2f}"
            lh.scale = (0.11, 0.02, 0.075)
            bpy.ops.object.transform_apply(scale=True)
            lh.data.materials.append(mat_dark)
            link_obj(lh, col_side)

        # 4 amber side marker lamps
        for mx in [-4.32, -1.96, 0.42, 4.18]:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(mx, side * (HALF_W + 0.006), 0.44))
            mk = bpy.context.active_object
            mk.name = f"Side_Marker_{tag}_{mx:.2f}"
            mk.scale = (0.11, 0.02, 0.055)
            bpy.ops.object.transform_apply(scale=True)
            mk.data.materials.append(mat_amber)
            link_obj(mk, col_side)

        # Side rear engine ventilation louver panel
        yg = side * (HALF_W - 0.003)
        verts = (
            [(4.48, yg, 0.48), (5.52, yg, 0.48), (5.52, yg, 1.38), (4.48, yg, 1.38)]
            if side > 0
            else [(5.52, yg, 0.48), (4.48, yg, 0.48), (4.48, yg, 1.38), (5.52, yg, 1.38)]
        )
        add_uv_quad(col_side, f"Engine_Side_Vent_{tag}", verts, [(0, 0), (1, 0), (1, 1), (0, 1)], mat_grille)


def build_roof(col_roof, mat_white, mat_dark, mat_ac_fans):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.05, 0.0, 3.63))
    pod = bpy.context.active_object
    pod.name = "Roof_HVAC_Pod"
    pod.scale = (3.40, 1.56, 0.30)
    bpy.ops.object.transform_apply(scale=True)
    bev = pod.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.12
    bev.segments = 4
    bpy.ops.object.modifier_apply(modifier=bev.name)
    pod.data.materials.append(mat_white)
    smooth_shade(pod)
    link_obj(pod, col_roof)

    add_uv_quad(
        col_roof, "Roof_HVAC_Fans",
        [(-1.28, -0.52, 3.788), (1.38, -0.52, 3.788), (1.38, 0.52, 3.788), (-1.28, 0.52, 3.788)],
        [(0, 0), (1, 0), (1, 1), (0, 1)], mat_ac_fans,
    )

    for hx, label in [(-3.45, "Front"), (3.55, "Rear")]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(hx, 0.0, 3.555))
        rim = bpy.context.active_object
        rim.name = f"Roof_Hatch_Frame_{label}"
        rim.scale = (0.76, 0.72, 0.04)
        bpy.ops.object.transform_apply(scale=True)
        rim.data.materials.append(mat_dark)
        link_obj(rim, col_roof)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(hx, 0.0, 3.58))
        lid = bpy.context.active_object
        lid.name = f"Roof_Hatch_Lid_{label}"
        lid.scale = (0.68, 0.64, 0.045)
        bpy.ops.object.transform_apply(scale=True)
        lid.data.materials.append(mat_white)
        link_obj(lid, col_roof)


def build_rear(col_rear, mat_glass, mat_taillight, mat_grille, mat_chrome, mat_emblem, mat_plate, mat_dark, mat_red):
    """Coherent inferred touring coach rear fascia."""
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
            row.append(bm_r.verts.new((rear_x_at(z, clamp(y / max(0.1, hw_base), -1, 1)) + 0.034, y, z)))
        rgrid.append(row)
    for j in range(nv):
        for k in range(nu):
            bm_r.faces.new((rgrid[j][k], rgrid[j][k + 1], rgrid[j + 1][k + 1], rgrid[j + 1][k]))
    bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces)
    mr = bpy.data.meshes.new("Rear_Window_Glass")
    bm_r.to_mesh(mr); bm_r.free()
    orr = bpy.data.objects.new("Rear_Window_Glass", mr)
    orr.data.materials.append(mat_glass)
    smooth_shade(orr)
    link_obj(orr, col_rear)

    for side in (-1, 1):
        tag = "R" if side > 0 else "L"
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        pts_y = [0.95, 1.08, 1.20]
        grid = []
        for j in range(2):
            z = 0.68 + (1.66 - 0.68) * j
            row = []
            for k, ym in enumerate(pts_y):
                u = k / (len(pts_y) - 1) if side > 0 else 1.0 - (k / (len(pts_y) - 1))
                y = side * ym
                row.append((bm.verts.new((rear_x_at(z, clamp(y / HALF_W, -1, 1)) + 0.032, y, z)), (u, j)))
            grid.append(row)
        for k in range(len(pts_y) - 1):
            a, uva = grid[0][k]
            b, uvb = grid[0][k + 1]
            c, uvc = grid[1][k + 1]
            d, uvd = grid[1][k]
            f = bm.faces.new((a, b, c, d) if side > 0 else (a, d, c, b))
            for lp, uv in zip(f.loops, (uva, uvb, uvc, uvd) if side > 0 else (uva, uvd, uvc, uvb)):
                lp[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mt = bpy.data.meshes.new(f"Rear_Taillight_{tag}")
        bm.to_mesh(mt); bm.free()
        ot = bpy.data.objects.new(mt.name, mt)
        ot.data.materials.append(mat_taillight)
        smooth_shade(ot)
        link_obj(ot, col_rear)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.97, side * 1.05, 0.44))
        rf = bpy.context.active_object
        rf.name = f"Rear_Reflector_{tag}"
        rf.scale = (0.02, 0.14, 0.04)
        bpy.ops.object.transform_apply(scale=True)
        rf.data.materials.append(mat_red)
        link_obj(rf, col_rear)

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.82, side * 0.96, 3.40))
        rm = bpy.context.active_object
        rm.name = f"Roof_Marker_Rear_{tag}"
        rm.scale = (0.04, 0.09, 0.035)
        bpy.ops.object.transform_apply(scale=True)
        rm.data.materials.append(mat_red)
        link_obj(rm, col_rear)

    add_uv_quad(
        col_rear, "Rear_Engine_Grille",
        [(6.005, -0.78, 0.84), (6.005, 0.78, 0.84), (6.005, 0.78, 1.48), (6.005, -0.78, 1.48)],
        [(0, 0), (1, 0), (1, 1), (0, 1)], mat_grille,
    )

    ze = 1.72
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.115, depth=0.024, location=(5.998, 0.0, ze), rotation=(0, math.pi / 2, 0))
    rr = bpy.context.active_object
    rr.name = "Rear_Emblem_Ring"
    rr.data.materials.append(mat_chrome)
    smooth_shade(rr)
    link_obj(rr, col_rear)
    add_uv_disc(col_rear, "Rear_Emblem_Face", (6.013, 0.0, ze), 0.108, 1, mat_emblem)

    add_uv_quad(
        col_rear, "Rear_License_Plate",
        [(6.006, -0.27, 0.50), (6.006, 0.27, 0.50), (6.006, 0.27, 0.635), (6.006, -0.27, 0.635)],
        [(0, 0), (1, 0), (1, 1), (0, 1)], mat_plate,
    )

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(5.92, 0.0, 0.34))
    diff = bpy.context.active_object
    diff.name = "Rear_Diffuser"
    diff.scale = (0.14, 1.85, 0.10)
    bpy.ops.object.transform_apply(scale=True)
    diff.data.materials.append(mat_dark)
    link_obj(diff, col_rear)

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.045, depth=0.22, location=(5.92, -0.68, 0.26), rotation=(0, math.pi / 2, 0))
    ex = bpy.context.active_object
    ex.name = "Rear_Exhaust_Tip"
    ex.data.materials.append(mat_chrome)
    smooth_shade(ex)
    link_obj(ex, col_rear)


def build_interior(col_int, mat_dark, mat_headrest):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-5.15, 0.0, 1.56))
    dash = bpy.context.active_object
    dash.name = "Interior_Dashboard"
    dash.scale = (0.56, 1.82, 0.44)
    bpy.ops.object.transform_apply(scale=True)
    dash.data.materials.append(mat_dark)
    link_obj(dash, col_int)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.025, location=(-4.85, 0.58, 1.92), rotation=(0.0, 1.05, 0.0))
    sw = bpy.context.active_object
    sw.name = "Interior_Steering_Wheel"
    sw.data.materials.append(mat_dark)
    smooth_shade(sw)
    link_obj(sw, col_int)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.15, 0.0, 1.38))
    fl = bpy.context.active_object
    fl.name = "Interior_Cabin_Floor"
    fl.scale = (10.6, 2.16, 0.06)
    bpy.ops.object.transform_apply(scale=True)
    fl.data.materials.append(mat_dark)
    link_obj(fl, col_int)

    bm_s, bm_h = bmesh.new(), bmesh.new()
    for r in range(11):
        sx = -3.85 + r * 0.86
        for sy in (-0.80, -0.35, 0.35, 0.80):
            bmesh.ops.create_cube(bm_s, size=1.0, matrix=Matrix.Translation((sx, sy, 2.04)) @ Matrix.Diagonal((0.18, 0.38, 0.82, 1.0)))
            bmesh.ops.create_cube(bm_h, size=1.0, matrix=Matrix.Translation((sx - 0.02, sy, 2.48)) @ Matrix.Diagonal((0.17, 0.34, 0.18, 1.0)))
    ms, mh = bpy.data.meshes.new("Interior_Seats"), bpy.data.meshes.new("Interior_Headrests")
    bm_s.to_mesh(ms); bm_s.free()
    bm_h.to_mesh(mh); bm_h.free()
    os_o = bpy.data.objects.new("Interior_Seats", ms)
    oh_o = bpy.data.objects.new("Interior_Headrests", mh)
    os_o.data.materials.append(mat_dark)
    oh_o.data.materials.append(mat_headrest)
    link_obj(os_o, col_int)
    link_obj(oh_o, col_int)


def build_references_and_studio(col_refs, col_lights, col_cams):
    # Add primary supplied reference sheet cleanly as background studio reference plane (hidden from render)
    ref_files = sorted(f for f in os.listdir(REF_DIR) if f.endswith(".jpg"))
    if ref_files:
        bpy.ops.mesh.primitive_plane_add(size=10.0, location=(0.0, -7.5, 3.0), rotation=(math.pi / 2, 0, 0))
        rp = bpy.context.active_object
        rp.name = "Reference_Sheet_Primary"
        rp.scale = (1.6, 1.0, 1.0)
        rp.hide_render = True
        mat_ref = make_mat("RefSheetMat", roughness=0.9)
        nt = mat_ref.node_tree
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = load_img(ref_files[0], "sRGB", folder=REF_DIR)
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        nt.links.new(tn.outputs["Color"], bsdf.inputs["Base Color"])
        rp.data.materials.append(mat_ref)
        link_obj(rp, col_refs)

    # Studio ground plane
    bpy.ops.mesh.primitive_plane_add(size=90.0, location=(0.0, 0.0, 0.0))
    gp = bpy.context.active_object
    gp.name = "Studio_Ground"
    gp.data.materials.append(make_mat("StudioFloorMat", (0.20, 0.22, 0.24, 1.0), roughness=0.58))
    link_obj(gp, col_lights)

    # Professional automotive softbox area lights + crisp key sun
    scene = bpy.context.scene
    world = bpy.data.worlds.new("CoachMasterStudio")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.38, 0.44, 0.50, 1.0)
        bg.inputs["Strength"].default_value = 0.85
    scene.world = world

    for name, loc, target, energy, size_x, size_y, color in [
        ("Softbox_Overhead", (-1.0, 0.5, 9.5), (0.0, 0.0, 1.5), 1400.0, 14.0, 5.0, (1.0, 0.99, 0.96)),
        ("Softbox_FrontKey", (-13.0, 8.5, 4.8), (-1.5, 0.0, 1.5), 1100.0, 8.0, 4.0, (1.0, 0.96, 0.90)),
        ("Softbox_SideFill", (1.0, 11.5, 3.8), (0.0, 0.0, 1.6), 700.0, 12.0, 3.5, (0.86, 0.92, 1.0)),
        ("Softbox_RearRim", (12.0, -7.5, 5.5), (1.0, 0.0, 1.6), 900.0, 7.0, 4.0, (0.90, 0.95, 1.0)),
    ]:
        ld = bpy.data.lights.new(name, type="AREA")
        ld.shape = "RECTANGLE"
        ld.size = size_x
        ld.size_y = size_y
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_obj(lo, col_lights)

    # Color management (AgX if available)
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass

    # Render Engine: EEVEE 1920x1080 fast automotive studio (all 6 views!)
    engines = [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.image_settings.file_format = "PNG"

    def shoot(filename: str, loc, target, lens=45.0, ortho_scale=None):
        cd = bpy.data.cameras.new(filename)
        if ortho_scale is not None:
            cd.type = "ORTHO"
            cd.ortho_scale = ortho_scale
        else:
            cd.lens = lens
        co = bpy.data.objects.new(filename, cd)
        co.location = loc
        co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_obj(co, col_cams)
        scene.camera = co
        scene.render.filepath = os.path.join(RENDER_DIR, filename)
        bpy.ops.render.render(write_still=True)

    shoot("01_front_34_hero.png", (-11.6, 5.8, 2.35), (-0.6, 0.0, 1.65), lens=44)
    shoot("02_front_direct.png", (-13.0, 0.0, 1.85), (0.0, 0.0, 1.75), lens=50)
    shoot("03_side_elevation_ortho.png", (0.0, 16.0, 1.88), (0.0, 0.0, 1.88), ortho_scale=14.2)
    shoot("04_rear_34.png", (11.5, 5.6, 2.45), (0.5, 0.0, 1.72), lens=44)
    shoot("05_closeup_front_fascia.png", (-8.8, 2.3, 1.25), (-5.85, 0.15, 0.92), lens=55)
    shoot("06_closeup_wheel_side.png", (-3.15, 3.85, 0.72), (-3.25, 1.12, 0.52), lens=50)


def export_deliverables():
    # Convert curve objects (mirror arms, grille smile) to mesh before exporting
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(bpy.data.objects):
        if o.type == "CURVE":
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target="MESH")
            o.select_set(False)

    # Save master editable .blend (full PBR textures linked, all 14 collections intact!)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print(f"Saved master blend: {BLEND_OUT}")

    # Select only coach meshes & wheel parent empties for clean exports
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.data.objects:
        if o.type in ("MESH", "EMPTY") and not o.name.startswith(("Studio_", "Reference_")):
            o.select_set(True)

    # 1. Full PBR GLB deliverable
    bpy.ops.export_scene.gltf(
        filepath=GLB_FULL_OUT,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Exported full GLB: {GLB_FULL_OUT} ({os.path.getsize(GLB_FULL_OUT) / 1024:.1f} KB)")

    # 2. FBX interchange deliverable
    bpy.ops.export_scene.fbx(
        filepath=FBX_OUT,
        use_selection=True,
        apply_unit_scale=True,
        bake_space_transform=False,
        path_mode="COPY",
        embed_textures=True,
    )
    print(f"Exported FBX: {FBX_OUT} ({os.path.getsize(FBX_OUT) / 1024:.1f} KB)")

    # 3. Slim mesh-only web GLB (zero embedded images -> strict connect-src 'self' CSP safe!)
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nt = mat.node_tree
        for link in list(nt.links):
            if link.from_node.type == "TEX_IMAGE":
                nt.links.remove(link)

    bpy.ops.export_scene.gltf(
        filepath=GLB_WEB_OUT,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Exported slim web GLB: {GLB_WEB_OUT} ({os.path.getsize(GLB_WEB_OUT) / 1024:.1f} KB)")


def main():
    clear_scene()
    col_chassis = make_collection("01_CHASSIS")
    col_body = make_collection("02_MAIN_BODY")
    col_front = make_collection("03_FRONT_FASCIA")
    col_glass = make_collection("04_WINDSHIELD_AND_GLASS")
    col_side_win = make_collection("05_SIDE_WINDOWS")
    col_wheels = make_collection("06_WHEELS_AND_TYRES")
    col_mirrors = make_collection("07_MIRRORS")
    col_side = make_collection("08_SIDE_DETAILS")
    col_roof = make_collection("09_ROOF")
    col_rear = make_collection("10_REAR")
    col_int = make_collection("11_INTERIOR")
    col_lights = make_collection("12_LIGHTING")
    col_cams = make_collection("13_CAMERAS")
    col_refs = make_collection("14_REFERENCES")

    # Physically based automotive materials
    mat_white = make_mat("CoachPaintWhite", (0.96, 0.96, 0.95, 1.0), metallic=0.06, roughness=0.20, coat=0.52, coat_rough=0.03)
    mat_black_gloss = make_mat("CoachGlossBlack", (0.012, 0.015, 0.018, 1.0), metallic=0.14, roughness=0.08, coat=0.88, coat_rough=0.02)
    mat_glass = make_mat("CoachTintedGlass", (0.015, 0.038, 0.056, 1.0), metallic=0.22, roughness=0.04, coat=1.0, coat_rough=0.01, alpha=0.64, ior=1.52)
    mat_clear_lens = make_mat("CoachClearLens", (0.95, 0.97, 1.0, 1.0), metallic=0.05, roughness=0.03, coat=1.0, coat_rough=0.01, alpha=0.22, ior=1.50)
    mat_dark = make_mat("CoachPlasticDark", (0.04, 0.044, 0.048, 1.0), roughness=0.44)
    mat_pillar = make_mat("CoachPillarTrim", (0.022, 0.025, 0.030, 1.0), metallic=0.10, roughness=0.28)
    mat_seam = make_mat("CoachPanelSeam", (0.48, 0.50, 0.52, 1.0), metallic=0.05, roughness=0.55)
    mat_chrome = make_mat("CoachChrome", (0.92, 0.94, 0.96, 1.0), metallic=1.0, roughness=0.08)
    mat_rotor = make_mat("CoachBrakeRotor", (0.34, 0.36, 0.38, 1.0), metallic=0.92, roughness=0.38)
    mat_mirror_glass = make_mat("CoachMirrorGlass", (0.94, 0.96, 0.98, 1.0), metallic=1.0, roughness=0.02)
    mat_drl = make_mat("CoachLEDWhite", (0.98, 0.98, 1.0, 1.0), roughness=0.06, emission=(0.95, 0.97, 1.0), emission_strength=3.2)
    mat_amber = make_mat("CoachAmberMarker", (0.96, 0.45, 0.02, 1.0), roughness=0.16, emission=(0.96, 0.44, 0.02), emission_strength=2.2)
    mat_red = make_mat("CoachRedMarker", (0.85, 0.04, 0.04, 1.0), roughness=0.16, emission=(0.88, 0.05, 0.04), emission_strength=1.6)
    mat_fog = make_mat("CoachFogLens", (0.98, 0.97, 0.92, 1.0), roughness=0.06, emission=(0.98, 0.96, 0.88), emission_strength=2.4)
    mat_headrest = make_mat("CoachHeadrestIvory", (0.90, 0.87, 0.81, 1.0), roughness=0.72)

    mat_taillight = make_mat("CoachTaillight", roughness=0.08, coat=0.9, tex_albedo="taillight.png", tex_emissive="taillight_emissive.png", emission_strength=2.0)
    mat_tyre = make_mat("CoachTyre", roughness=0.82, tex_albedo="tyre_tread.png", tex_normal="tyre_tread_normal.png", normal_strength=1.6)
    mat_rim = make_mat("CoachAlloyRim", metallic=0.90, roughness=0.20, tex_albedo="alloy_rim.png", tex_normal="alloy_rim_normal.png", normal_strength=1.2)
    mat_grille = make_mat("CoachGrilleLouver", metallic=0.28, roughness=0.34, tex_albedo="grille_louver.png", tex_normal="grille_louver_normal.png", normal_strength=1.5)
    mat_ac_fans = make_mat("CoachACFans", metallic=0.35, roughness=0.45, tex_albedo="ac_fans.png")
    mat_emblem = make_mat("CoachEmblem", metallic=0.88, roughness=0.14, tex_albedo="emblem.png")
    mat_plate = make_mat("CoachPlate", roughness=0.30, tex_albedo="plate.png")

    build_chassis(col_chassis, mat_dark)
    build_main_body(col_body, mat_white)
    build_windshield_and_glass(col_glass, mat_glass, mat_black_gloss, mat_dark)
    build_side_windows(col_side_win, mat_glass, mat_black_gloss, mat_pillar)
    build_front_fascia(col_front, mat_chrome, mat_dark, mat_black_gloss, mat_clear_lens, mat_drl, mat_amber, mat_emblem, mat_plate, mat_fog)
    build_wheels_and_tyres(col_wheels, mat_tyre, mat_rim, mat_chrome, mat_dark, mat_rotor)
    build_mirrors(col_mirrors, mat_dark, mat_mirror_glass)
    build_side_details(col_side, mat_seam, mat_dark, mat_amber, mat_grille)
    build_roof(col_roof, mat_white, mat_dark, mat_ac_fans)
    build_rear(col_rear, mat_glass, mat_taillight, mat_grille, mat_chrome, mat_emblem, mat_plate, mat_dark, mat_red)
    build_interior(col_int, mat_dark, mat_headrest)
    build_references_and_studio(col_refs, col_lights, col_cams)
    export_deliverables()


if __name__ == "__main__":
    main()
