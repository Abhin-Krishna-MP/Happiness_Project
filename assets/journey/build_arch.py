"""Build the Happiness Projects ornate carved heritage sandstone arch in Blender 5.3.1.

Can be executed both headless (`blender --background --python assets/journey/build_arch.py`)
and inside an active Blender MCP session.

Outputs:
  - assets/journey/opening-arch.blend
  - public/journey/opening-arch.glb
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
TEX_DIR = ROOT / "assets" / "journey" / "arch_textures"
BLEND_OUT = ROOT / "assets" / "journey" / "opening-arch.blend"
GLB_OUT = ROOT / "public" / "journey" / "opening-arch.glb"

# ---------------------------------------------------------------------------
# Architectural constants (metres, Blender Z-up, front facing -Y)
# Aligned to Three.js world space: position = [3.61, -0.02, 2.52]
#   Blender (x, y, z) -> glTF -> Three.js (x, z, -y)
# ---------------------------------------------------------------------------
R_INNER = 1.65          # Clear inner half-width (3.30 m wide portal)
SPRING_Z = 3.91         # Height from plinth bottom to arch spring line
WALL_DEPTH = 1.14       # Depth into veranda wall (+Y direction)
PILASTER_FRONT_Y = -0.25
ARCH_SEGMENTS = 64

COL_X_INNER = 1.65
COL_X_CENTER = 1.79
COL_RADIUS = 0.145
COL_Y = 0.02

PILASTER_X0 = 1.90
PILASTER_X1 = 2.43
PILASTER_CX = 0.5 * (PILASTER_X0 + PILASTER_X1)
PILASTER_W = PILASTER_X1 - PILASTER_X0

PLINTH_H = 0.21
BASE_TOP_Z = 0.52
PANEL_LO_Z0 = 0.55
PANEL_LO_Z1 = 2.74
NECK_Z1 = 2.86
PANEL_HI_Z0 = 2.87
PANEL_HI_Z1 = 3.41
CAP_FRIEZE_Z0 = 3.45
CAP_FRIEZE_Z1 = 3.68
CAP_TOP_Z = SPRING_Z

ARCH_R_INNER_MOLD_OUT = 1.91
ARCH_R_SCROLL_OUT = 2.26
ARCH_R_OUTER = 2.45


def clear_scene():
    if bpy.app.background:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    else:
        for obj in list(bpy.data.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        for col in list(bpy.data.collections):
            if col.name == "OpeningArch":
                bpy.data.collections.remove(col)


def get_or_create_collection(name: str):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def load_image(filename: str, colorspace: str = "sRGB"):
    path = TEX_DIR / filename
    img = bpy.data.images.load(str(path), check_existing=True)
    img.colorspace_settings.name = colorspace
    try:
        img.pack()
    except Exception:
        pass
    return img


def make_pbr_stone_material(name: str, prefix: str, normal_strength: float = 1.15, rough_bias: float = 1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.36
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Base color
    tex_col = nt.nodes.new("ShaderNodeTexImage")
    tex_col.location = (-350, 260)
    tex_col.image = load_image(f"{prefix}_albedo.png", "sRGB")
    nt.links.new(tex_col.outputs["Color"], bsdf.inputs["Base Color"])

    # Roughness
    tex_r = nt.nodes.new("ShaderNodeTexImage")
    tex_r.location = (-350, -20)
    tex_r.image = load_image(f"{prefix}_rough.png", "Non-Color")
    if abs(rough_bias - 1.0) > 1e-3:
        math_n = nt.nodes.new("ShaderNodeMath")
        math_n.operation = "MULTIPLY"
        math_n.use_clamp = True
        math_n.inputs[1].default_value = rough_bias
        math_n.location = (-50, -20)
        nt.links.new(tex_r.outputs["Color"], math_n.inputs[0])
        nt.links.new(math_n.outputs["Value"], bsdf.inputs["Roughness"])
    else:
        nt.links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

    # Normal map
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.location = (-350, -300)
    tex_n.image = load_image(f"{prefix}_normal.png", "Non-Color")
    nrm = nt.nodes.new("ShaderNodeNormalMap")
    nrm.location = (-50, -300)
    nrm.inputs["Strength"].default_value = normal_strength
    nt.links.new(tex_n.outputs["Color"], nrm.inputs["Color"])
    nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def make_foliage_material(name: str, filename: str, tint=(1.0, 1.0, 1.0), roughness: float = 0.42):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (550, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (220, 0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.48
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-320, 120)
    tex.extension = "CLIP"
    tex.image = load_image(filename, "sRGB")

    if tint != (1.0, 1.0, 1.0):
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs["B"].default_value = (*tint, 1.0)
        mix.location = (-30, 180)
        nt.links.new(tex.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    # Alpha clip threshold for crisp WebGL glTF MASK mode
    gt = nt.nodes.new("ShaderNodeMath")
    gt.operation = "GREATER_THAN"
    gt.inputs[1].default_value = 0.42
    gt.location = (-30, -80)
    nt.links.new(tex.outputs["Alpha"], gt.inputs[0])
    nt.links.new(gt.outputs["Value"], bsdf.inputs["Alpha"])

    mat.use_backface_culling = False
    try:
        mat.blend_method = "CLIP"
        mat.alpha_threshold = 0.42
    except Exception:
        pass
    return mat


def make_stem_material():
    mat = bpy.data.materials.new("VineStem")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.14, 0.25, 0.06, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.72
    return mat


def box_uv(bm: bmesh.types.BMesh, scale: float = 0.65):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y * scale, co.z * scale)
            else:
                loop[uv_layer].uv = (co.x * scale, co.z * scale)


def finalize_mesh(name: str, bm: bmesh.types.BMesh, mat, col, smooth: bool = False, bevel_w: float = 0.0, uv_scale: float = 0.65):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel_w > 0.0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_w,
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )
    if uv_scale > 0.0:
        box_uv(bm, uv_scale)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, col)
    return obj


def add_box(bm: bmesh.types.BMesh, x0, x1, y0, y1, z0, z1):
    cx = 0.5 * (x0 + x1)
    cy = 0.5 * (y0 + y1)
    cz = 0.5 * (z0 + z1)
    sx, sy, sz = (x1 - x0), (y1 - y0), (z1 - z0)
    m = Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)


def add_uv_quad_obj(name: str, p0, p1, p2, p3, mat, col, u0=0.0, v0=0.0, u1=1.0, v1=1.0):
    """Create a planar quad (BL, BR, TR, TL) mapped cleanly to [u0..u1, v0..v1]."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in (p0, p1, p2, p3)]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.verify()
    uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    for loop, coord in zip(f.loops, uvs):
        loop[uv].uv = coord
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    link_obj(obj, col)
    return obj


def add_lathe_column_part(bm: bmesh.types.BMesh, cx: float, cy: float, profile_zr: list[tuple[float, float]], segs: int = 28):
    rings = []
    for z, r in profile_zr:
        ring = []
        for i in range(segs):
            a = (i / segs) * math.tau
            ring.append(bm.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


def build_swept_archivolt(name: str, profile_ry: list[tuple[float, float]], mat, col, segs: int = ARCH_SEGMENTS, smooth: bool = True, uv_mode: str = "box"):
    """Sweep a closed (radius, y) cross-section along the 180-degree semicircle arch."""
    bm = bmesh.new()
    rings = []
    for s in range(segs + 1):
        t = s / segs
        ang = math.pi * (1.0 - t)  # left (pi) -> top (pi/2) -> right (0)
        ca, sa = math.cos(ang), math.sin(ang)
        ring = []
        for r, y in profile_ry:
            ring.append(bm.verts.new((r * ca, y, SPRING_Z + r * sa)))
        rings.append(ring)

    n_p = len(profile_ry)
    uv_layer = bm.loops.layers.uv.verify()
    # Compute perimeter coordinate along profile for clean texturing
    perim = [0.0]
    for k in range(n_p):
        r0, y0 = profile_ry[k]
        r1, y1 = profile_ry[(k + 1) % n_p]
        perim.append(perim[-1] + math.hypot(r1 - r0, y1 - y0))
    total_p = perim[-1] if perim[-1] > 1e-6 else 1.0

    for s in range(segs):
        t0 = s / segs
        t1 = (s + 1) / segs
        r0, r1 = rings[s], rings[s + 1]
        for k in range(n_p):
            kn = (k + 1) % n_p
            f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
            if uv_mode == "scroll":
                v0 = perim[k] / total_p
                v1 = perim[kn] / total_p
                uvs = [(t0, v0), (t1, v0), (t1, v1), (t0, v1)]
                for loop, c in zip(f.loops, uvs):
                    loop[uv_layer].uv = c

    # Cap left and right ends cleanly
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    if uv_mode == "box":
        return finalize_mesh(name, bm, mat, col, smooth=smooth, uv_scale=0.65)
    return finalize_mesh(name, bm, mat, col, smooth=smooth, uv_scale=0.0)


def build_plinth_and_pillars(mat_stone, mat_scroll, mat_rosette, mat_frieze, col):
    # 1. Stepped wide base threshold slab (under both pillars, flush low step across center portal)
    bm = bmesh.new()
    add_box(bm, -2.84, 2.84, PILASTER_FRONT_Y - 0.14, WALL_DEPTH + 0.04, 0.00, 0.055)
    for sgn_p in (-1.0, 1.0):
        pa, pb = sorted((sgn_p * 1.56, sgn_p * 2.84))
        add_box(bm, pa, pb, PILASTER_FRONT_Y - 0.14, WALL_DEPTH + 0.04, 0.055, 0.13)
        pa2, pb2 = sorted((sgn_p * 1.59, sgn_p * 2.76))
        add_box(bm, pa2, pb2, PILASTER_FRONT_Y - 0.10, WALL_DEPTH + 0.02, 0.13, PLINTH_H)
    finalize_mesh("PlinthSlab", bm, mat_stone, col, bevel_w=0.012)

    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        def sx(x0, x1):
            a, b = sgn * x0, sgn * x1
            return (min(a, b), max(a, b))

        # 2. Stepped square pilaster base pedestal (z = 0.21..0.52)
        bm_b = bmesh.new()
        steps = [
            (1.83, 2.57, -0.34, 0.18, 0.21, 0.29),
            (1.85, 2.53, -0.31, 0.17, 0.29, 0.35),
            (1.87, 2.50, -0.29, 0.16, 0.35, 0.42),
            (1.89, 2.47, -0.27, 0.16, 0.42, 0.47),
            (1.88, 2.45, -0.26, 0.16, 0.47, BASE_TOP_Z),
        ]
        for x0, x1, y0, y1, z0, z1 in steps:
            xa, xb = sx(x0, x1)
            add_box(bm_b, xa, xb, y0, y1, z0, z1)
        finalize_mesh(f"PilasterBase_{tag}", bm_b, mat_stone, col, bevel_w=0.012)

        # 3. Main front square pilaster core + beveled frame moldings
        bm_p = bmesh.new()
        xa, xb = sx(PILASTER_X0, PILASTER_X1)
        add_box(bm_p, xa, xb, PILASTER_FRONT_Y + 0.035, 0.22, BASE_TOP_Z, PANEL_HI_Z1 + 0.04)
        # Raised outer perimeter border rails framing lower scroll panel (non-coplanar to prevent Z-fighting)
        add_box(bm_p, *sx(PILASTER_X0, PILASTER_X0 + 0.075), PILASTER_FRONT_Y, PILASTER_FRONT_Y + 0.05, BASE_TOP_Z, PANEL_LO_Z1)
        add_box(bm_p, *sx(PILASTER_X1 - 0.075, PILASTER_X1), PILASTER_FRONT_Y, PILASTER_FRONT_Y + 0.05, BASE_TOP_Z, PANEL_LO_Z1)
        add_box(bm_p, *sx(PILASTER_X0 + 0.074, PILASTER_X1 - 0.074), PILASTER_FRONT_Y + 0.004, PILASTER_FRONT_Y + 0.05, BASE_TOP_Z, PANEL_LO_Z0 + 0.04)
        # Necking horizontal molding band separating lower scroll & upper rosette
        add_box(bm_p, *sx(PILASTER_X0 - 0.045, PILASTER_X1 + 0.045), PILASTER_FRONT_Y - 0.035, 0.22, PANEL_LO_Z1, PANEL_LO_Z1 + 0.04)
        add_box(bm_p, *sx(PILASTER_X0 - 0.06, PILASTER_X1 + 0.06), PILASTER_FRONT_Y - 0.05, 0.22, PANEL_LO_Z1 + 0.04, NECK_Z1 - 0.03)
        add_box(bm_p, *sx(PILASTER_X0 - 0.03, PILASTER_X1 + 0.03), PILASTER_FRONT_Y - 0.025, 0.22, NECK_Z1 - 0.03, PANEL_HI_Z0)
        # Outer rails around upper square rosette panel (non-coplanar inner horizontal rail)
        add_box(bm_p, *sx(PILASTER_X0, PILASTER_X0 + 0.068), PILASTER_FRONT_Y, PILASTER_FRONT_Y + 0.05, PANEL_HI_Z0, PANEL_HI_Z1)
        add_box(bm_p, *sx(PILASTER_X1 - 0.068, PILASTER_X1), PILASTER_FRONT_Y, PILASTER_FRONT_Y + 0.05, PANEL_HI_Z0, PANEL_HI_Z1)
        add_box(bm_p, *sx(PILASTER_X0 + 0.067, PILASTER_X1 - 0.067), PILASTER_FRONT_Y + 0.004, PILASTER_FRONT_Y + 0.05, PANEL_HI_Z1 - 0.04, PANEL_HI_Z1)
        # Rear pilaster backing block into the veranda wall
        add_box(bm_p, *sx(PILASTER_X0 - 0.05, PILASTER_X1 + 0.02), 0.14, WALL_DEPTH, 0.0, SPRING_Z)
        finalize_mesh(f"PilasterBody_{tag}", bm_p, mat_stone, col, bevel_w=0.008)

        # 4. Recessed vertical carved floral scroll panel (front face at y = PILASTER_FRONT_Y + 0.022)
        px0, px1 = sx(PILASTER_X0 + 0.062, PILASTER_X1 - 0.062)
        py = PILASTER_FRONT_Y + 0.022
        add_uv_quad_obj(
            f"PilasterScroll_{tag}",
            (px0, py, PANEL_LO_Z0 + 0.02),
            (px1, py, PANEL_LO_Z0 + 0.02),
            (px1, py, PANEL_LO_Z1),
            (px0, py, PANEL_LO_Z1),
            mat_scroll,
            col,
        )

        # 5. Recessed upper square lotus-rosette panel + subtle 3D domed medallion boss
        rx0, rx1 = sx(PILASTER_X0 + 0.058, PILASTER_X1 - 0.058)
        add_uv_quad_obj(
            f"PilasterRosette_{tag}",
            (rx0, py, PANEL_HI_Z0 + 0.02),
            (rx1, py, PANEL_HI_Z0 + 0.02),
            (rx1, py, PANEL_HI_Z1 - 0.02),
            (rx0, py, PANEL_HI_Z1 - 0.02),
            mat_rosette,
            col,
        )
        bm_boss = bmesh.new()
        rcx = 0.5 * (rx0 + rx1)
        rcz = 0.5 * (PANEL_HI_Z0 + PANEL_HI_Z1)
        m_boss = Matrix.Translation((rcx, py - 0.006, rcz)) @ Matrix.Diagonal((0.16, 0.025, 0.16, 1.0))
        bmesh.ops.create_uvsphere(bm_boss, u_segments=20, v_segments=10, radius=0.5, matrix=m_boss)
        # Keep sphere subtle and mapped cleanly with rosette texture center
        uv_l = bm_boss.loops.layers.uv.verify()
        for f in bm_boss.faces:
            for loop in f.loops:
                u = (loop.vert.co.x - rx0) / (rx1 - rx0)
                v = (loop.vert.co.z - (PANEL_HI_Z0 + 0.02)) / ((PANEL_HI_Z1 - 0.02) - (PANEL_HI_Z0 + 0.02))
                loop[uv_l].uv = (u, v)
        finalize_mesh(f"RosetteBoss_{tag}", bm_boss, mat_rosette, col, smooth=True, uv_scale=0.0)

        # 6. Stepped projecting capital & carved lotus frieze (z = 3.41..3.91)
        bm_c = bmesh.new()
        cap_steps = [
            (1.86, 2.48, PILASTER_FRONT_Y - 0.03, 0.25, 3.41, 3.46),   # necking fillet
            (1.88, 2.46, PILASTER_FRONT_Y - 0.01, 0.25, 3.46, 3.68),   # frieze backing
            (1.82, 2.52, PILASTER_FRONT_Y - 0.07, 0.28, 3.68, 3.74),   # lower cyma overhang
            (1.76, 2.57, PILASTER_FRONT_Y - 0.11, 0.30, 3.74, 3.81),   # mid projecting band
            (1.62, 2.62, PILASTER_FRONT_Y - 0.14, 0.32, 3.81, CAP_TOP_Z),  # wide cornice abacus
        ]
        for x0, x1, y0, y1, z0, z1 in cap_steps:
            xa, xb = sx(x0, x1)
            add_box(bm_c, xa, xb, y0, y1, z0, z1)
        # Continue cornice shelf along deep jamb interior
        add_box(bm_c, *sx(COL_X_INNER - 0.06, 2.46), 0.15, WALL_DEPTH, 3.74, CAP_TOP_Z)
        finalize_mesh(f"CapitalAbacus_{tag}", bm_c, mat_stone, col, bevel_w=0.010)

        # Carved lotus-petal frieze quad wrapping capital front
        fx0, fx1 = sx(1.88, 2.46)
        fy = PILASTER_FRONT_Y - 0.022
        add_uv_quad_obj(
            f"CapitalFrieze_{tag}",
            (fx0, fy, CAP_FRIEZE_Z0),
            (fx1, fy, CAP_FRIEZE_Z0),
            (fx1, fy, CAP_FRIEZE_Z1),
            (fx0, fy, CAP_FRIEZE_Z1),
            mat_frieze,
            col,
        )

        # 7. Engaged inner round half-column (smooth sandstone shaft, Attic base, lotus capital)
        bm_col = bmesh.new()
        col_prof = [
            (PLINTH_H, 0.215),
            (0.28, 0.215),
            (0.32, 0.205),   # lower torus
            (0.36, 0.180),   # scotia hollow
            (0.41, 0.195),   # upper torus
            (0.45, 0.165),
            (BASE_TOP_Z, COL_RADIUS),
            (1.65, COL_RADIUS * 0.995),
            (2.74, COL_RADIUS * 0.985),
            (2.77, COL_RADIUS * 1.12),   # astragal ring 1
            (2.81, COL_RADIUS * 0.985),
            (2.83, COL_RADIUS * 1.15),   # astragal ring 2
            (2.87, COL_RADIUS * 0.985),
            (3.38, COL_RADIUS * 0.98),
            (3.42, COL_RADIUS * 1.16),   # capital necking
            (3.47, COL_RADIUS * 1.06),
            (3.57, COL_RADIUS * 1.24),   # lotus bell flare
            (3.67, COL_RADIUS * 1.38),
            (3.74, COL_RADIUS * 1.46),
            (3.81, COL_RADIUS * 1.56),
            (CAP_TOP_Z, COL_RADIUS * 1.56),
        ]
        add_lathe_column_part(bm_col, sgn * COL_X_CENTER, COL_Y, col_prof, segs=32)
        finalize_mesh(f"EngagedColumn_{tag}", bm_col, mat_stone, col, smooth=True, uv_scale=0.95)


def build_arch_and_keystone(mat_stone, mat_arch_scroll, mat_keystone, col):
    # 1. Deep barrel-vault soffit liner (visible as camera flies straight through!)
    # Runs from inner face Y=-0.02 back to Y=WALL_DEPTH (+1.14), slightly stepped coffers
    soffit_prof = [
        (R_INNER, -0.02),
        (R_INNER, 0.24),
        (R_INNER + 0.035, 0.27),
        (R_INNER + 0.035, 0.56),
        (R_INNER, 0.59),
        (R_INNER, 0.85),
        (R_INNER + 0.035, 0.88),
        (R_INNER + 0.035, WALL_DEPTH - 0.08),
        (R_INNER, WALL_DEPTH - 0.05),
        (R_INNER, WALL_DEPTH + 0.02),
        (ARCH_R_OUTER - 0.03, WALL_DEPTH + 0.02),
        (ARCH_R_OUTER - 0.03, -0.02),
    ]
    build_swept_archivolt("ArchSoffitVault", soffit_prof, mat_stone, col, smooth=True, uv_mode="box")

    # 2. Inner molded archivolt (stepped fillet + rounded bead + cavetto)
    inner_mold = [
        (R_INNER, -0.02),
        (R_INNER, -0.10),
        (R_INNER + 0.06, -0.12),
        (R_INNER + 0.11, -0.18),
        (R_INNER + 0.17, -0.20),
        (R_INNER + 0.21, -0.15),
        (ARCH_R_INNER_MOLD_OUT, -0.22),
        (ARCH_R_INNER_MOLD_OUT, 0.04),
        (R_INNER, 0.04),
    ]
    build_swept_archivolt("ArchInnerMold", inner_mold, mat_stone, col, smooth=True, uv_mode="box")

    # 3. Main curved carved S-scroll frieze band (UV mapped radially 0..1!)
    bm_s = bmesh.new()
    uv_l = bm_s.loops.layers.uv.verify()
    y_front = -0.215
    y_back = -0.18
    r0 = ARCH_R_INNER_MOLD_OUT - 0.01
    r1 = ARCH_R_SCROLL_OUT + 0.01
    # Front curved frieze ribbon with 48 segments
    rings_in, rings_out = [], []
    for s in range(ARCH_SEGMENTS + 1):
        t = s / ARCH_SEGMENTS
        ang = math.pi * (1.0 - t)
        ca, sa = math.cos(ang), math.sin(ang)
        rings_in.append(bm_s.verts.new((r0 * ca, y_front, SPRING_Z + r0 * sa)))
        rings_out.append(bm_s.verts.new((r1 * ca, y_front, SPRING_Z + r1 * sa)))
    for s in range(ARCH_SEGMENTS):
        t0, t1 = s / ARCH_SEGMENTS, (s + 1) / ARCH_SEGMENTS
        f = bm_s.faces.new((rings_in[s], rings_in[s + 1], rings_out[s + 1], rings_out[s]))
        for loop, uv in zip(f.loops, ((t0, 0.0), (t1, 0.0), (t1, 1.0), (t0, 1.0))):
            loop[uv_l].uv = uv
    finalize_mesh("ArchScrollFrieze", bm_s, mat_arch_scroll, col, smooth=True, uv_scale=0.0)

    # 4. Outer bold stepped archivolt (extrados torus + double fillet rim)
    outer_mold = [
        (ARCH_R_SCROLL_OUT, 0.06),
        (ARCH_R_SCROLL_OUT, -0.255),
        (ARCH_R_SCROLL_OUT + 0.055, -0.285),
        (ARCH_R_SCROLL_OUT + 0.105, -0.295),
        (ARCH_R_SCROLL_OUT + 0.145, -0.255),
        (ARCH_R_OUTER - 0.025, -0.235),
        (ARCH_R_OUTER, -0.18),
        (ARCH_R_OUTER, 0.06),
    ]
    build_swept_archivolt("ArchOuterMold", outer_mold, mat_stone, col, smooth=True, uv_mode="box")

    # 5. Subtle rear molded trim ring around the back portal exit
    back_mold = [
        (R_INNER, WALL_DEPTH - 0.01),
        (R_INNER + 0.22, WALL_DEPTH - 0.01),
        (R_INNER + 0.22, WALL_DEPTH + 0.09),
        (R_INNER, WALL_DEPTH + 0.09),
    ]
    build_swept_archivolt("ArchBackTrim", back_mold, mat_stone, col, smooth=True, uv_mode="box")

    # 6. Central sculpted flared trapezoidal KEYSTONE (proud front at y = -0.35!)
    z_bot = SPRING_Z + R_INNER - 0.10     # dips slightly inside inner arch (5.46 m)
    z_top = SPRING_Z + ARCH_R_OUTER + 0.11  # rises proudly above outer arch (6.47 m)
    wb_bot = 0.265
    wb_top = 0.375
    y_kf = -0.355
    y_kb = 0.04

    bm_k = bmesh.new()
    # Main tapered stone block
    v = [
        bm_k.verts.new((-wb_bot, y_kf, z_bot)),
        bm_k.verts.new((wb_bot, y_kf, z_bot)),
        bm_k.verts.new((wb_top, y_kf, z_top)),
        bm_k.verts.new((-wb_top, y_kf, z_top)),
        bm_k.verts.new((-wb_bot * 0.94, y_kb, z_bot + 0.02)),
        bm_k.verts.new((wb_bot * 0.94, y_kb, z_bot + 0.02)),
        bm_k.verts.new((wb_top * 0.96, y_kb, z_top - 0.02)),
        bm_k.verts.new((-wb_top * 0.96, y_kb, z_top - 0.02)),
    ]
    bm_k.faces.new((v[0], v[1], v[2], v[3]))  # front
    bm_k.faces.new((v[5], v[4], v[7], v[6]))  # back
    bm_k.faces.new((v[4], v[0], v[3], v[7]))  # left
    bm_k.faces.new((v[1], v[5], v[6], v[2]))  # right
    bm_k.faces.new((v[3], v[2], v[6], v[7]))  # top
    bm_k.faces.new((v[4], v[5], v[1], v[0]))  # bottom
    # Proud top cap cornice lip on keystone
    add_box(bm_k, -wb_top - 0.025, wb_top + 0.025, y_kf - 0.03, y_kb, z_top - 0.045, z_top + 0.02)
    # Proud bottom soffit lip on keystone
    add_box(bm_k, -wb_bot - 0.015, wb_bot + 0.015, y_kf - 0.02, y_kb, z_bot - 0.02, z_bot + 0.04)
    finalize_mesh("ArchKeystoneBody", bm_k, mat_stone, col, bevel_w=0.012)

    # Keystone sculpted relief crest (subdivided grid so trapezoid UVs stay perfectly straight!)
    y_kp = y_kf - 0.008
    bm_kc = bmesh.new()
    uv_kc = bm_kc.loops.layers.uv.verify()
    nx, nz = 8, 12
    grid = []
    for rz in range(nz + 1):
        tv = rz / nz
        z_cur = (z_bot + 0.055) + tv * ((z_top - 0.055) - (z_bot + 0.055))
        hw = (wb_bot * 0.88) * (1.0 - tv) + (wb_top * 0.88) * tv
        row = []
        for rx in range(nx + 1):
            tu = rx / nx
            x_cur = -hw + tu * (2.0 * hw)
            # Match UV space inside keystone_crest texture: bottom half_w = 0.29, top half_w = 0.37
            row.append((bm_kc.verts.new((x_cur, y_kp, z_cur)), (tu, tv)))
        grid.append(row)
    for rz in range(nz):
        for rx in range(nx):
            v00, uv00 = grid[rz][rx]
            v10, uv10 = grid[rz][rx + 1]
            v11, uv11 = grid[rz + 1][rx + 1]
            v01, uv01 = grid[rz + 1][rx]
            f = bm_kc.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, (uv00, uv10, uv11, uv01)):
                loop[uv_kc].uv = uv
    finalize_mesh("ArchKeystoneCrest", bm_kc, mat_keystone, col, smooth=False, uv_scale=0.0)


def _add_leaf_card(bm: bmesh.types.BMesh, pos: Vector, direction: Vector, up_hint: Vector, length: float, width: float, curl: float = 0.18):
    """Add a gently arched 2x2 quad leaf card so leaves catch light organically."""
    fwd = direction.normalized()
    right = fwd.cross(up_hint)
    if right.length < 1e-4:
        right = fwd.cross(Vector((0, 0, 1)))
    right.normalize()
    nrm = right.cross(fwd).normalized()

    uv_l = bm.loops.layers.uv.verify()
    # 3 rows (base, mid, tip) x 3 cols (left, center, right)
    grid = []
    for r, tv in enumerate((0.0, 0.5, 1.0)):
        arch_off = nrm * (curl * length * math.sin(tv * math.pi * 0.88) - curl * 0.3 * length * tv * tv)
        row = []
        for c, tu in enumerate((-0.5, 0.0, 0.5)):
            cup = nrm * (abs(tu) * width * 0.18)
            p = pos + fwd * (tv * length) + right * (tu * width) + arch_off + cup
            row.append((bm.verts.new(p), (tu + 0.5, tv)))
        grid.append(row)
    for r in range(2):
        for c in range(2):
            v00, uv00 = grid[r][c]
            v10, uv10 = grid[r][c + 1]
            v11, uv11 = grid[r + 1][c + 1]
            v01, uv01 = grid[r + 1][c]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, uv in zip(f.loops, (uv00, uv10, uv11, uv01)):
                loop[uv_l].uv = uv


def _add_vine_tube(bm: bmesh.types.BMesh, pts: list[Vector], r_start: float = 0.015, r_end: float = 0.005, segs: int = 6):
    rings = []
    for i, p in enumerate(pts):
        t = i / max(1, len(pts) - 1)
        r = r_start * (1.0 - t) + r_end * t
        if i == 0:
            tan = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            tan = (pts[-1] - pts[-2]).normalized()
        else:
            tan = (pts[i + 1] - pts[i - 1]).normalized()
        ref = Vector((0, 1, 0)) if abs(tan.y) < 0.85 else Vector((1, 0, 0))
        u = tan.cross(ref).normalized()
        v = tan.cross(u).normalized()
        rings.append([bm.verts.new(p + r * (math.cos(a) * u + math.sin(a) * v)) for a in [k * math.tau / segs for k in range(segs)]])
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            kn = (k + 1) % segs
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))


def _sample_arch_vine(ang_deg_0: float, ang_deg_1: float, radius: float, y_base: float, n: int = 18, sway: float = 0.07, seed: int = 1):
    rng = random.Random(seed)
    pts = []
    for i in range(n):
        t = i / (n - 1)
        ang = math.radians(ang_deg_0 + (ang_deg_1 - ang_deg_0) * t)
        rr = radius + sway * math.sin(t * math.tau * 1.4 + seed)
        yy = y_base - 0.03 * math.sin(t * math.pi) + rng.uniform(-0.018, 0.018)
        pts.append(Vector((rr * math.cos(ang), yy, SPRING_Z + rr * math.sin(ang))))
    return pts


def build_botanicals(col):
    rng = random.Random(2026)
    mat_stem = make_stem_material()
    mat_leaf_dark = make_foliage_material("VineLeafDark", "vine_leaf.png", tint=(0.76, 0.88, 0.68), roughness=0.38)
    mat_leaf_mid = make_foliage_material("VineLeafMid", "vine_leaf.png", tint=(0.95, 1.0, 0.88), roughness=0.35)
    mat_leaf_bright = make_foliage_material("VineLeafBright", "vine_leaf.png", tint=(1.12, 1.15, 0.86), roughness=0.34)
    mat_palm = make_foliage_material("PalmFrond", "palm_frond.png", tint=(0.94, 1.0, 0.88), roughness=0.45)

    bm_stems = bmesh.new()
    bm_leaves = [bmesh.new(), bmesh.new(), bmesh.new()]

    def populate_vine(pts: list[Vector], density: int, size_range=(0.14, 0.25), droop: float = -0.35):
        _add_vine_tube(bm_stems, pts, r_start=0.016, r_end=0.005)
        for i in range(len(pts) - 1):
            a, b = pts[i], pts[i + 1]
            tan = (b - a).normalized()
            for j in range(density):
                t = (j + rng.uniform(0.15, 0.85)) / density
                pos = a.lerp(b, t)
                # Spread direction outward from arch/stem with natural droop
                side = 1.0 if rng.random() > 0.5 else -1.0
                d = Vector((
                    tan.x * rng.uniform(-0.3, 0.5) + side * rng.uniform(0.4, 0.9),
                    rng.uniform(-0.75, -0.15),
                    tan.z * rng.uniform(-0.2, 0.5) + droop + rng.uniform(-0.35, 0.45),
                )).normalized()
                length = rng.uniform(*size_range)
                width = length * rng.uniform(0.76, 0.94)
                bm_l = rng.choice(bm_leaves)
                _add_leaf_card(bm_l, pos, d, Vector((0, -1, 0.25)), length, width, curl=rng.uniform(0.10, 0.22))

    # 1. Upper-left arch shoulder lush canopy + draping tendrils (matching ref_arch_full.png)
    populate_vine(_sample_arch_vine(116, 174, 2.40, -0.25, n=22, sway=0.08, seed=11), density=4, size_range=(0.17, 0.32), droop=-0.22)
    populate_vine(_sample_arch_vine(122, 166, 2.50, -0.28, n=18, sway=0.10, seed=12), density=3, size_range=(0.15, 0.28), droop=-0.12)
    # Left trailing hanging vine past capital
    left_hang = [
        Vector((-2.44, -0.27, 4.18)),
        Vector((-2.54, -0.30, 3.85)),
        Vector((-2.58, -0.31, 3.48)),
        Vector((-2.52, -0.29, 3.12)),
        Vector((-2.60, -0.28, 2.75)),
    ]
    populate_vine(left_hang, density=3, size_range=(0.12, 0.21), droop=-0.55)

    # 2. Upper-right arch shoulder lush canopy + delicate inner hanging tendril
    populate_vine(_sample_arch_vine(62, 10, 2.42, -0.25, n=22, sway=0.07, seed=21), density=4, size_range=(0.17, 0.31), droop=-0.24)
    populate_vine(_sample_arch_vine(56, 16, 2.26, -0.27, n=18, sway=0.09, seed=22), density=3, size_range=(0.15, 0.26), droop=-0.35)
    # Graceful tendril dipping slightly inside upper-right arch curve!
    inner_hang = [
        Vector((1.38, -0.22, 5.28)),
        Vector((1.44, -0.24, 4.92)),
        Vector((1.52, -0.25, 4.58)),
        Vector((1.57, -0.22, 4.26)),
        Vector((1.65, -0.20, 3.96)),
    ]
    populate_vine(inner_hang, density=3, size_range=(0.11, 0.19), droop=-0.65)
    # Outer right short hanging strand past capital
    right_hang = [
        Vector((2.46, -0.27, 4.22)),
        Vector((2.57, -0.30, 3.86)),
        Vector((2.63, -0.29, 3.48)),
    ]
    populate_vine(right_hang, density=2, size_range=(0.11, 0.18), droop=-0.50)

    # 3. Lower-right pillar climbing ivy stem (exactly matching ref_arch_pillar_r.png!)
    climb_r = [
        Vector((2.06, -0.28, 0.28)),
        Vector((2.00, -0.29, 0.56)),
        Vector((2.16, -0.30, 0.88)),
        Vector((2.28, -0.30, 1.18)),
        Vector((2.14, -0.29, 1.50)),
        Vector((2.32, -0.29, 1.82)),
        Vector((2.46, -0.27, 2.08)),
    ]
    populate_vine(climb_r, density=3, size_range=(0.12, 0.22), droop=-0.25)

    finalize_mesh("ArchVineStems", bm_stems, mat_stem, col, smooth=True, uv_scale=1.0)
    for idx, (bm_l, mat_l) in enumerate(zip(bm_leaves, (mat_leaf_dark, mat_leaf_mid, mat_leaf_bright))):
        finalize_mesh(f"ArchVineLeaves_{idx}", bm_l, mat_l, col, smooth=True, uv_scale=0.0)

    # 4. Graceful tropical palm fronds tucked beside left & right outer plinth corners
    bm_palm = bmesh.new()
    fronds = [
        # (pos, dir, length, width, curl)
        (Vector((-2.62, 0.05, 0.10)), Vector((-0.65, -0.28, 0.72)), 1.05, 0.56, 0.22),
        (Vector((-2.56, 0.16, 0.08)), Vector((-0.90, -0.18, 0.42)), 0.92, 0.52, 0.20),
        (Vector((-2.72, -0.04, 0.06)), Vector((-0.42, -0.38, 0.82)), 0.78, 0.46, 0.18),
        (Vector((2.64, 0.04, 0.10)), Vector((0.68, -0.26, 0.70)), 1.18, 0.62, 0.24),
        (Vector((2.58, 0.18, 0.08)), Vector((0.92, -0.16, 0.38)), 1.02, 0.56, 0.22),
        (Vector((2.75, -0.04, 0.08)), Vector((0.46, -0.36, 0.84)), 0.88, 0.50, 0.18),
        (Vector((2.82, 0.12, 0.06)), Vector((0.86, -0.30, 0.18)), 0.76, 0.46, 0.15),
    ]
    for pos, d, ln, wd, cr in fronds:
        _add_leaf_card(bm_palm, pos, d, Vector((0, -1, 0.15)), ln, wd, curl=cr)
    finalize_mesh("ArchBasePalms", bm_palm, mat_palm, col, smooth=True, uv_scale=0.0)


def setup_preview_studio():
    """Set up warm ivory studio background + sunlit upper-right lighting for Blender preview."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.94, 0.89, 0.80, 1.0)
    bg.inputs["Strength"].default_value = 0.85

    # Key sunlight from upper-right-front matching the reference image
    sun_data = bpy.data.lights.new("KeySun", type="SUN")
    sun_data.energy = 2.8
    sun_data.color = (1.0, 0.90, 0.76)
    sun_data.angle = math.radians(4.5)
    sun = bpy.data.objects.new("KeySun", sun_data)
    sun.rotation_euler = Euler((math.radians(52), math.radians(10), math.radians(32)), "XYZ")
    scene.collection.objects.link(sun)

    # Soft cream fill from front-left
    fill_data = bpy.data.lights.new("SoftFill", type="AREA")
    fill_data.energy = 140.0
    fill_data.size = 6.0
    fill_data.color = (1.0, 0.95, 0.88)
    fill = bpy.data.objects.new("SoftFill", fill_data)
    fill.location = (-4.8, -6.5, 4.2)
    fill.rotation_euler = Euler((math.radians(78), 0.0, math.radians(-32)), "XYZ")
    scene.collection.objects.link(fill)

    # Preview camera matching website opening framing
    cam_data = bpy.data.cameras.new("ArchCamera")
    cam_data.lens = 42.0
    cam = bpy.data.objects.new("ArchCamera", cam_data)
    cam.location = (-0.65, -10.8, 3.05)
    cam.rotation_euler = Euler((math.radians(90.5), 0.0, math.radians(-3.5)), "XYZ")
    scene.collection.objects.link(cam)
    scene.camera = cam

    engines = [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"


def build_all(export: bool = True):
    clear_scene()
    arch_col = get_or_create_collection("OpeningArch")

    mat_stone = make_pbr_stone_material("SandstoneBase", "sandstone_base", normal_strength=0.65, rough_bias=1.0)
    mat_scroll = make_pbr_stone_material("PilasterScroll", "pilaster_scroll", normal_strength=1.45, rough_bias=1.0)
    mat_rosette = make_pbr_stone_material("RosettePanel", "rosette_panel", normal_strength=1.55, rough_bias=1.0)
    mat_arch_scroll = make_pbr_stone_material("ArchivoltScroll", "archivolt_scroll", normal_strength=1.50, rough_bias=1.0)
    mat_frieze = make_pbr_stone_material("CapitalFrieze", "capital_frieze", normal_strength=1.45, rough_bias=1.0)
    mat_keystone = make_pbr_stone_material("KeystoneCrest", "keystone_crest", normal_strength=2.0, rough_bias=1.0)

    build_plinth_and_pillars(mat_stone, mat_scroll, mat_rosette, mat_frieze, arch_col)
    build_arch_and_keystone(mat_stone, mat_arch_scroll, mat_keystone, arch_col)
    build_botanicals(arch_col)
    setup_preview_studio()

    if export:
        GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in arch_col.objects:
            obj.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=str(GLB_OUT),
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
            export_image_format="AUTO",
            export_animations=False,
        )
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))
        print(f"Saved {BLEND_OUT} and exported {GLB_OUT} ({GLB_OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build_all(export=True)
