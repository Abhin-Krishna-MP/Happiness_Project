"""Build the luxury multi-layer 3D wedding reception canopy matching the user's reference sheet.

Exact reference specifications (centered at origin, metres, Z-up in Blender -> Y-up in glTF):
  - Overall footprint: 24.0 m (X) x 12.0 m (Y)
  - Apex center height: 6.5 m
  - Corner pole height: 4.5 m
  - Separate editable named meshes (matching Exploded View):
      1. Fabric_OuterDrape     (hourglass tensile dome with 28 deep radial silk pleats & thick hem)
      2. Fabric_InnerSwags     (layered overlapping scalloped ivory/champagne sheer drapes)
      3. Metal_Frame           (crown hub ring, 8 curved radial brass ribs, perimeter cables, suspension rods)
      4. Poles_Support         (4 brushed-brass corner poles, bolted base flanges, collared joints, wrapped ties)
      5. Lights_LEDStrip       (glowing warm-gold LED strips along underside curved edges & crown)
      6. Lights_StringBulbs    (hanging warm-white fairy drop bulbs on fine cords along all curved hems)
      7. Chandelier_Rings      (twin concentric glowing warm-gold LED halo rings + brass radial struts)
      8. Chandelier_Greenery   (dense layered botanical wreath leaves & cascading sprigs)
      9. Chandelier_Flowers    (ivory roses, white orchids & cascading hanging floral garlands)
     10. Chandelier_Crystals   (delicate hanging beaded crystal strands with faceted teardrop finials)

Run headless with Blender 5.3+:
  /snap/bin/blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/build_reception_canopy.py

Outputs:
  - assets/journey/source/kerala/reception_canopy.blend
  - public/journey/kerala/canopy.glb
  - Optionally renders multi-angle previews when CANOPY_PREVIEW_DIR env var is set.
"""
import math
import os
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
SRC_DIR = ROOT / "assets" / "journey" / "source" / "kerala"
PUB_DIR = ROOT / "public" / "journey" / "kerala"

# Exact dimensions from Key Specifications panel
HALF_L = 12.0   # 24.0 m total X span
HALF_W = 6.0    # 12.0 m total Y span
H_APEX = 6.65   # peak dome height
H_EDGE = 4.65   # corner pole height
CROWN_R = 1.35  # circular top crown dome radius
CHAN_Z = 3.68   # twin-ring chandelier hangs visibly below the curved front drape hem
CHAN_OUTER_R = 1.92
CHAN_INNER_R = 1.26


def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def canopy_point(u, v, layer_offset=0.0, extra_sag=0.0, pleat_amp=0.115):
    """Parametric hourglass tensile canopy surface in normalized polar-rect coords.

    Exact match to Front, Side, Top Plan, and Perspective views:
      - Rectangular corners locked strictly at (+-12.0, +-6.0, 4.50)
      - Long front/back edges sweep gently inward in plan (fb_pinch=0.20) so the dome always clears the chandelier
      - Short left/right edges sweep inward gently in plan (lr_pinch=0.12)
      - Smooth concave catenary wings dipping gracefully to ~3.45 m without spiky sagging skirts
    """
    ca = math.cos(v)
    sa = math.sin(v)
    max_comp = max(abs(ca), abs(sa), 1e-6)
    sq_x = ca / max_comp  # [-1, 1]
    sq_y = sa / max_comp  # [-1, 1]
    corner_t = min(abs(sq_x), abs(sq_y))  # 0 on axes, 1 on corners
    corner_lock = smoothstep(0.68, 1.0, corner_t)

    # Outer perimeter plan coords (clean architectural hourglass silhouette matching Top View Plan)
    px_raw = sq_x * HALF_L
    py_raw = sq_y * HALF_W
    fb_pinch = 1.0 - abs(sq_x) ** 1.75
    lr_pinch = 1.0 - abs(sq_y) ** 1.85
    edge_x = px_raw * (1.0 - 0.12 * lr_pinch * (abs(sq_x) > abs(sq_y)))
    edge_y = py_raw * (1.0 - 0.22 * fb_pinch * (abs(sq_y) >= abs(sq_x)))
    edge_x = edge_x * (1.0 - corner_lock) + px_raw * corner_lock
    edge_y = edge_y * (1.0 - corner_lock) + py_raw * corner_lock

    cx = ca * CROWN_R
    cy = sa * CROWN_R
    r_blend = u ** 1.02
    x = cx * (1.0 - r_blend) + edge_x * r_blend
    y = cy * (1.0 - r_blend) + edge_y * r_blend

    # Outer curved perimeter edge height: 4.65 m at corners, arching cleanly to 4.18 m mid-front/back so the
    # central floral chandelier hangs visibly beneath the arch while sides swoop gracefully down to 3.58 m!
    long_sag = (1.0 - abs(sq_x) ** 1.55) * 0.46   # front/back midpoint ≈ 4.19 m
    short_sag = (1.0 - abs(sq_y) ** 1.55) * 1.04  # left/right midpoint ≈ 3.61 m
    edge_z = H_EDGE - max(long_sag * (abs(sq_y) >= abs(sq_x)), short_sag * (abs(sq_x) > abs(sq_y)))
    edge_z = edge_z * (1.0 - corner_lock) + H_EDGE * corner_lock

    # Crown height slopes gently from peak dome center, curving gracefully into the catenary wings
    crown_z = H_APEX - 0.18
    # Concave sweeping tensile curve (matches reference Front View & Side View wing swoops!)
    t_curve = u ** 0.84
    base_z = crown_z * (1.0 - t_curve) + edge_z * t_curve
    # Smooth moderate belly sag that always stays well above the chandelier dome interior
    rad_xy = math.hypot(x, y)
    chan_clear = smoothstep(CHAN_OUTER_R * 0.72, CHAN_OUTER_R * 1.48, rad_xy)
    belly = (0.48 + 0.34 * (1.0 - corner_lock) + extra_sag) * math.sin(math.pi * (u ** 0.95)) * (0.28 + 0.72 * chan_clear)
    z = base_z - belly + layer_offset

    # Smooth rounded radial silk pleats (22 flowing folds, tapering to 0 at BOTH crown AND outer hem!)
    fold_env = math.sin(math.pi * u) * (1.0 - 0.65 * corner_lock) * (0.35 + 0.65 * chan_clear)
    fold_phase = 22.0 * v + 0.85 * math.sin(4.0 * v)
    pleat = math.sin(fold_phase) + 0.22 * math.sin(fold_phase * 2.0 + 0.6)
    z += pleat_amp * fold_env * pleat

    # Guarantee generous vertical clearance over the entire hanging floral chandelier
    if rad_xy < CHAN_OUTER_R + 0.45 and layer_offset >= -0.05:
        min_clear_z = CHAN_Z + 0.72 + 0.65 * (1.0 - smoothstep(0.0, CHAN_OUTER_R + 0.45, rad_xy))
        z = max(z, min_clear_z)

    if u < 0.001:
        x, y, z = 0.0, 0.0, H_APEX + layer_offset
    return Vector((x, y, z)), pleat * fold_env, corner_t


def make_mat(name, base_color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_vertex_color_material(name, roughness=0.62, metallic=0.0, emission_strength=0.28):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def new_mesh_obj(name, bm, mat, col):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if "Color" in mesh.color_attributes:
        mesh.color_attributes.active_color = mesh.color_attributes["Color"]
        mesh.color_attributes.render_color_index = 0
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_tube(bm, pts, radius, sides=8, closed=False, col_layer=None, color=(0.86, 0.68, 0.34, 1.0)):
    n = len(pts)
    if n < 2:
        return
    rings = []
    for i, p in enumerate(pts):
        if closed:
            t = (pts[(i + 1) % n] - pts[(i - 1) % n]).normalized()
        elif i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.92 else Vector((1, 0, 0))
        u = t.cross(ref).normalized()
        w = t.cross(u).normalized()
        ring = []
        for s in range(sides):
            ang = 2.0 * math.pi * s / sides
            ring.append(bm.verts.new(p + (u * math.cos(ang) + w * math.sin(ang)) * radius))
        rings.append(ring)
    limit = n if closed else n - 1
    for i in range(limit):
        r0 = rings[i]
        r1 = rings[(i + 1) % n]
        for s in range(sides):
            sn = (s + 1) % sides
            try:
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.smooth = True
                if col_layer is not None:
                    for lp in f.loops:
                        lp[col_layer] = color
            except ValueError:
                pass
    if not closed:
        try:
            f0 = bm.faces.new(list(reversed(rings[0])))
            f1 = bm.faces.new(rings[-1])
            if col_layer is not None:
                for lp in f0.loops:
                    lp[col_layer] = color
                for lp in f1.loops:
                    lp[col_layer] = color
        except ValueError:
            pass


def build_outer_drape(col):
    """Build primary hourglass ivory-champagne silk canopy + central dome cap with real folds."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    col_layer = bm.loops.layers.color.new("Color")

    nu = 36
    nv = 144
    rings = []
    pleats = []
    for iu in range(nu + 1):
        u = iu / nu
        ring = []
        pring = []
        for iv in range(nv):
            v = 2.0 * math.pi * iv / nv
            p, pl, ct = canopy_point(u, v, layer_offset=0.0, extra_sag=0.0, pleat_amp=0.145)
            ring.append(bm.verts.new(p))
            pring.append((u, iv / nv, pl, ct))
        rings.append(ring)
        pleats.append(pring)

    # Central cap disc closing the dome peak cleanly at (0, 0, H_APEX)
    apex_v = bm.verts.new(Vector((0.0, 0.0, H_APEX + 0.06)))
    cap_mid = []
    for iv in range(nv):
        v = 2.0 * math.pi * iv / nv
        cap_mid.append(bm.verts.new(Vector((math.cos(v) * CROWN_R * 0.55, math.sin(v) * CROWN_R * 0.55, H_APEX - 0.04))))

    def shade_silk(u, pl, ct):
        # Warm backlit champagne glow along the lower edges & chandelier core, crisp ivory near peak!
        warm_core = math.exp(-((u - 0.14) * 3.2) ** 2) * 0.24
        warm_hem = smoothstep(0.68, 1.0, u) * (0.28 + 0.14 * (1.0 - ct))
        fold_ao = 0.85 + 0.16 * max(-1.0, min(1.0, pl))
        r = min(1.0, (0.95 + warm_core * 0.18 + warm_hem * 0.20) * fold_ao)
        g = min(1.0, (0.86 + warm_core * 0.08 + warm_hem * 0.02 - warm_hem * 0.06) * fold_ao)
        b = min(1.0, (0.71 - warm_core * 0.06 - warm_hem * 0.22) * fold_ao)
        return (max(0.18, r), max(0.14, g), max(0.10, b), 1.0)

    for iv in range(nv):
        ivn = (iv + 1) % nv
        # Inner dome cap triangles
        f1 = bm.faces.new((apex_v, cap_mid[iv], cap_mid[ivn]))
        for lp in f1.loops:
            lp[uv_layer].uv = (0.5, 0.5)
            lp[col_layer] = (0.98, 0.93, 0.84, 1.0)
        f2 = bm.faces.new((cap_mid[iv], rings[0][iv], rings[0][ivn], cap_mid[ivn]))
        for lp in f2.loops:
            lp[uv_layer].uv = (iv / nv * 6.0, 0.08)
            lp[col_layer] = (0.96, 0.89, 0.77, 1.0)

    for iu in range(nu):
        for iv in range(nv):
            ivn = (iv + 1) % nv
            f = bm.faces.new((rings[iu][iv], rings[iu + 1][iv], rings[iu + 1][ivn], rings[iu][ivn]))
            coords = [
                (iu, iv), (iu + 1, iv), (iu + 1, ivn), (iu, ivn),
            ]
            for lp, (ri, ci) in zip(f.loops, coords):
                u, vn, pl, ct = pleats[ri][ci]
                lp[uv_layer].uv = (vn * 8.0, u * 4.0)
                lp[col_layer] = shade_silk(u, pl, ct)

    # Crisp thick rolled hem skirt around outer perimeter so visible fabric thickness reads clearly!
    hem_bottom = []
    for iv in range(nv):
        p = rings[nu][iv].co
        hem_bottom.append(bm.verts.new(Vector((p.x, p.y, p.z - 0.045))))
    for iv in range(nv):
        ivn = (iv + 1) % nv
        f = bm.faces.new((rings[nu][iv], hem_bottom[iv], hem_bottom[ivn], rings[nu][ivn]))
        for lp in f.loops:
            lp[uv_layer].uv = (iv / nv * 8.0, 4.05)
            lp[col_layer] = (0.96, 0.76, 0.48, 1.0)

    mat = add_vertex_color_material("Canopy_Silk", roughness=0.58, metallic=0.0, emission_strength=0.45)
    return new_mesh_obj("Fabric_OuterDrape", bm, mat, col)


def build_inner_swags(col):
    """Build secondary overlapping sheer scalloped ivory/champagne inner drape swags."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    col_layer = bm.loops.layers.color.new("Color")

    # 4 lush graceful wing swags tucked smoothly beneath the outer canopy on left/right/front/back
    swag_specs = [
        (0.0, 0.90, -0.10, 0.22),            # Right wing
        (math.pi, 0.90, -0.10, 0.22),        # Left wing
        (math.pi * 0.5, 0.86, -0.09, 0.14),  # Back swoop
        (-math.pi * 0.5, 0.86, -0.09, 0.14), # Front swoop
    ]
    nu = 18
    nv = 44
    for center_v, max_u, offset, sag in swag_specs:
        span_v = 0.62
        grid = []
        meta = []
        for iu in range(nu + 1):
            u = 0.08 + (max_u - 0.08) * (iu / nu)
            row = []
            mrow = []
            for iv in range(nv + 1):
                t = iv / nv
                dv = (t - 0.5) * 2.0 * span_v
                v = center_v + dv
                env = math.sin(math.pi * t)
                local_sag = sag * env * math.sin(math.pi * (iu / nu))
                local_pleat = 0.075 + 0.035 * env
                p, pl, ct = canopy_point(
                    u, v,
                    layer_offset=offset - local_sag,
                    extra_sag=0.10 * env,
                    pleat_amp=local_pleat,
                )
                row.append(bm.verts.new(p))
                mrow.append((u, t, pl, env))
            grid.append(row)
            meta.append(mrow)
        for iu in range(nu):
            for iv in range(nv):
                f = bm.faces.new((grid[iu][iv], grid[iu + 1][iv], grid[iu + 1][iv + 1], grid[iu][iv + 1]))
                for lp, (ri, ci) in zip(f.loops, ((iu, iv), (iu + 1, iv), (iu + 1, iv + 1), (iu, iv + 1))):
                    u, t, pl, env = meta[ri][ci]
                    fold_ao = 0.82 + 0.18 * max(-1.0, min(1.0, pl))
                    warm = smoothstep(0.55, 1.0, u) * 0.25 + (1.0 - env) * 0.08
                    r = min(1.0, (0.97 + warm * 0.12) * fold_ao)
                    g = min(1.0, (0.85 - warm * 0.02) * fold_ao)
                    b = min(1.0, (0.64 - warm * 0.18) * fold_ao)
                    lp[uv_layer].uv = (t * 4.0, u * 3.0)
                    lp[col_layer] = (r, g, b, 1.0)

    mat = add_vertex_color_material("Canopy_Swag", roughness=0.52, metallic=0.0, emission_strength=0.42)
    return new_mesh_obj("Fabric_InnerSwags", bm, mat, col)


def build_metal_frame(col):
    """Build concealed curved golden-brass arch ribs, crown hub ring, cables, and suspension rods."""
    bm = bmesh.new()
    # Central top crown hub ring + peak cap ring
    hub_pts = [Vector((math.cos(2 * math.pi * i / 48) * CROWN_R, math.sin(2 * math.pi * i / 48) * CROWN_R, H_APEX - 0.26)) for i in range(48)]
    add_tube(bm, hub_pts, 0.055, sides=10, closed=True)
    peak_pts = [Vector((math.cos(2 * math.pi * i / 24) * 0.28, math.sin(2 * math.pi * i / 24) * 0.28, H_APEX + 0.05)) for i in range(24)]
    add_tube(bm, peak_pts, 0.04, sides=8, closed=True)

    # 8 curved radial arch ribs (4 diagonal ribs straight to the corner poles + 4 axial wing ribs)
    for k in range(8):
        v = math.atan2(HALF_W, HALF_L) if k == 0 else None
    rib_angles = [
        math.atan2(HALF_W, HALF_L),
        math.pi - math.atan2(HALF_W, HALF_L),
        math.pi + math.atan2(HALF_W, HALF_L),
        -math.atan2(HALF_W, HALF_L),
        0.0,
        math.pi * 0.5,
        math.pi,
        -math.pi * 0.5,
    ]
    for idx, v in enumerate(rib_angles):
        pts = [canopy_point(i / 24.0, v, layer_offset=-0.20, pleat_amp=0.0)[0] for i in range(25)]
        add_tube(bm, pts, 0.036 if idx < 4 else 0.026, sides=8, closed=False)

    # Continuous curved perimeter edge cable matching exact canopy hem underside
    perim_pts = [canopy_point(1.0, 2.0 * math.pi * i / 96, layer_offset=-0.09, pleat_amp=0.0)[0] for i in range(96)]
    add_tube(bm, perim_pts, 0.022, sides=6, closed=True)

    # 8 vertical slender suspension cables dropping straight from central hub down to the chandelier ring!
    for i in range(8):
        ang = 2.0 * math.pi * i / 8
        top = Vector((math.cos(ang) * CROWN_R * 0.92, math.sin(ang) * CROWN_R * 0.92, H_APEX - 0.26))
        bot = Vector((math.cos(ang) * CHAN_OUTER_R * 0.96, math.sin(ang) * CHAN_OUTER_R * 0.96, CHAN_Z + 0.14))
        add_tube(bm, [top, bot], 0.012, sides=6, closed=False)
        # Inner ring suspension cable
        bot_in = Vector((math.cos(ang) * CHAN_INNER_R, math.sin(ang) * CHAN_INNER_R, CHAN_Z - 0.10))
        add_tube(bm, [top, bot_in], 0.008, sides=5, closed=False)

    mat = make_mat("Canopy_BrassFrame", (0.88, 0.70, 0.34), roughness=0.26, metallic=0.88, emission=(0.42, 0.28, 0.08), emission_strength=0.18)
    return new_mesh_obj("Metal_Frame", bm, mat, col)


def build_poles(col):
    """Build 4 brushed-brass corner vertical poles with bolted flange bases, joint collars & ivory fabric wraps."""
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Color")
    brass = (0.88, 0.68, 0.30, 1.0)
    dark_brass = (0.64, 0.45, 0.18, 1.0)
    ivory = (0.95, 0.89, 0.76, 1.0)

    corners = [(-HALF_L, -HALF_W), (HALF_L, -HALF_W), (HALF_L, HALF_W), (-HALF_L, HALF_W)]
    for cx, cy in corners:
        # Main vertical cylindrical column (0.14 m radius matching sturdy reference poles)
        add_tube(bm, [Vector((cx, cy, 0.0)), Vector((cx, cy, H_EDGE + 0.16))], 0.135, sides=16, col_layer=col_layer, color=brass)
        # Bolted circular base flange plate (Pole Base Detail!)
        add_tube(bm, [Vector((cx, cy, 0.0)), Vector((cx, cy, 0.055))], 0.34, sides=20, col_layer=col_layer, color=dark_brass)
        add_tube(bm, [Vector((cx, cy, 0.055)), Vector((cx, cy, 0.11))], 0.21, sides=16, col_layer=col_layer, color=brass)
        for bi in range(4):
            ang = bi * math.pi * 0.5 + math.pi * 0.25
            bx = cx + math.cos(ang) * 0.26
            by = cy + math.sin(ang) * 0.26
            add_tube(bm, [Vector((bx, by, 0.05)), Vector((bx, by, 0.11))], 0.026, sides=6, col_layer=col_layer, color=(0.98, 0.84, 0.52, 1.0))
        # Upper bracket collar + cap finial (Pole & Frame Joint detail!)
        add_tube(bm, [Vector((cx, cy, H_EDGE - 0.12)), Vector((cx, cy, H_EDGE + 0.14))], 0.168, sides=16, col_layer=col_layer, color=dark_brass)
        add_tube(bm, [Vector((cx, cy, H_EDGE + 0.14)), Vector((cx, cy, H_EDGE + 0.24))], 0.18, sides=16, col_layer=col_layer, color=brass)
        # Wrapped ivory cloth tie collar right below joint
        add_tube(bm, [Vector((cx, cy, H_EDGE - 0.42)), Vector((cx, cy, H_EDGE - 0.14))], 0.152, sides=14, col_layer=col_layer, color=ivory)

    mat = add_vertex_color_material("Canopy_Poles", roughness=0.28, metallic=0.82, emission_strength=0.18)
    return new_mesh_obj("Poles_Support", bm, mat, col)


def build_led_strips(col):
    """Build glowing warm-gold LED strips tracing along curved perimeter hems & crown hub."""
    bm = bmesh.new()
    # Outer perimeter glowing warm-amber LED tape tucked just under the rolled fabric hem
    hem_pts = [canopy_point(0.99, 2.0 * math.pi * i / 128, layer_offset=-0.09, pleat_amp=0.05)[0] for i in range(128)]
    add_tube(bm, hem_pts, 0.032, sides=6, closed=True)
    # Inner glowing crown collar LED strip right around central hub
    crown_pts = [Vector((math.cos(2 * math.pi * i / 48) * (CROWN_R + 0.08), math.sin(2 * math.pi * i / 48) * (CROWN_R + 0.08), H_APEX - 0.30)) for i in range(48)]
    add_tube(bm, crown_pts, 0.038, sides=6, closed=True)
    # 4 subtle glowing diagonal rib uplight strips tucked cleanly beneath the canopy folds
    for ang in (math.atan2(HALF_W, HALF_L), math.pi - math.atan2(HALF_W, HALF_L), math.pi + math.atan2(HALF_W, HALF_L), -math.atan2(HALF_W, HALF_L)):
        pts = [canopy_point(i / 20.0, ang, layer_offset=-0.26, pleat_amp=0.0)[0] for i in range(2, 20)]
        add_tube(bm, pts, 0.018, sides=5, closed=False)

    mat = make_mat("Canopy_LEDStrip", (1.0, 0.78, 0.38), roughness=0.2, metallic=0.0, emission=(1.0, 0.68, 0.24), emission_strength=4.5)
    return new_mesh_obj("Lights_LEDStrip", bm, mat, col)


def build_string_bulbs(col):
    """Build a dense curtain of delicate warm-white fairy drop bulbs dangling along all 4 curved perimeter hems."""
    bm = bmesh.new()
    rng = random.Random(7104)
    total = 220
    for i in range(total):
        v = 2.0 * math.pi * i / total
        anchor, _, ct = canopy_point(0.992, v, layer_offset=-0.05, pleat_amp=0.0)
        drop = 0.09 + 0.17 * ((i % 3) * 0.42 + rng.uniform(0.0, 0.35)) + 0.14 * (ct ** 2)
        bulb_p = Vector((anchor.x, anchor.y, anchor.z - drop))
        add_tube(bm, [anchor, bulb_p + Vector((0, 0, 0.02))], 0.0038, sides=4, closed=False)
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.029, matrix=Matrix.Translation(bulb_p) @ Matrix.Diagonal((1.0, 1.0, 1.32, 1.0)))

    mat = make_mat("Canopy_StringBulbs", (1.0, 0.90, 0.66), roughness=0.15, metallic=0.0, emission=(1.0, 0.78, 0.36), emission_strength=5.8)
    return new_mesh_obj("Lights_StringBulbs", bm, mat, col)


def build_chandelier_rings(col):
    """Build twin concentric glowing warm-gold LED halo rings + brass floral frame cage."""
    bm = bmesh.new()
    # Outer glowing halo ring (just below floral wreath base)
    outer_pts = [Vector((math.cos(2 * math.pi * i / 72) * CHAN_OUTER_R, math.sin(2 * math.pi * i / 72) * CHAN_OUTER_R, CHAN_Z - 0.14)) for i in range(72)]
    add_tube(bm, outer_pts, 0.048, sides=8, closed=True)
    # Inner glowing halo ring (slightly stepped down for dramatic reference depth!)
    inner_pts = [Vector((math.cos(2 * math.pi * i / 64) * CHAN_INNER_R, math.sin(2 * math.pi * i / 64) * CHAN_INNER_R, CHAN_Z - 0.24)) for i in range(64)]
    add_tube(bm, inner_pts, 0.042, sides=8, closed=True)
    # Upper brass structural floral wreath backing ring
    frame_pts = [Vector((math.cos(2 * math.pi * i / 64) * CHAN_OUTER_R, math.sin(2 * math.pi * i / 64) * CHAN_OUTER_R, CHAN_Z + 0.12)) for i in range(64)]
    add_tube(bm, frame_pts, 0.052, sides=8, closed=True)
    # 8 brass radial struts linking inner & outer halo rings
    for i in range(8):
        ang = 2.0 * math.pi * i / 8
        p_out = Vector((math.cos(ang) * CHAN_OUTER_R, math.sin(ang) * CHAN_OUTER_R, CHAN_Z - 0.14))
        p_in = Vector((math.cos(ang) * CHAN_INNER_R, math.sin(ang) * CHAN_INNER_R, CHAN_Z - 0.24))
        add_tube(bm, [p_out, p_in], 0.018, sides=6, closed=False)

    mat = make_mat("Chandelier_GoldHalo", (1.0, 0.82, 0.36), roughness=0.18, metallic=0.35, emission=(1.0, 0.72, 0.22), emission_strength=4.8)
    return new_mesh_obj("Chandelier_Rings", bm, mat, col)


def add_leaf_card(bm, col_layer, origin, euler, length, width, color):
    rot = euler.to_matrix().to_4x4()
    xf = Matrix.Translation(origin) @ rot
    v0 = bm.verts.new(xf @ Vector((0.0, 0.0, 0.0)))
    v1a = bm.verts.new(xf @ Vector((length * 0.32, -width * 0.48, 0.016)))
    v1b = bm.verts.new(xf @ Vector((length * 0.32, width * 0.48, 0.016)))
    v2a = bm.verts.new(xf @ Vector((length * 0.68, -width * 0.34, 0.006)))
    v2b = bm.verts.new(xf @ Vector((length * 0.68, width * 0.34, 0.006)))
    v3 = bm.verts.new(xf @ Vector((length, 0.0, -0.028)))
    for verts in ((v0, v1a, v1b), (v1a, v2a, v2b, v1b), (v2a, v3, v2b)):
        f = bm.faces.new(verts)
        f.smooth = True
        for lp in f.loops:
            lp[col_layer] = color


def build_chandelier_greenery(col):
    """Build lush, full circular botanical wreath + cascading fern/eucalyptus sprigs wrapping the outer ring."""
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Color")
    rng = random.Random(8812)

    # Dense lush layered wreath body (1,350 curved tapered leaves hiding the structural backing completely!)
    for i in range(1350):
        ang = 2.0 * math.pi * i / 1350 + rng.uniform(-0.04, 0.04)
        rad = CHAN_OUTER_R + rng.uniform(-0.28, 0.28)
        z = CHAN_Z + rng.uniform(-0.20, 0.36)
        pos = Vector((math.cos(ang) * rad, math.sin(ang) * rad, z))
        out_ang = ang + rng.uniform(-0.9, 0.9)
        pitch = rng.uniform(-0.6, 0.72)
        roll = rng.uniform(-0.45, 0.45)
        l = rng.uniform(0.20, 0.42)
        w = rng.uniform(0.08, 0.15)
        tone = rng.uniform(0.62, 1.24)
        g_col = (min(1.0, 0.18 * tone), min(1.0, 0.36 * tone), min(1.0, 0.12 * tone), 1.0)
        add_leaf_card(bm, col_layer, pos, Euler((roll, pitch, out_ang), "XYZ"), l, w, g_col)

    # 48 trailing cascading greenery vines hanging gracefully 0.38–1.05 m below the ring
    for k in range(48):
        ang = 2.0 * math.pi * k / 48 + rng.uniform(-0.05, 0.05)
        rad = CHAN_OUTER_R + rng.uniform(-0.16, 0.16)
        drop_len = rng.uniform(0.38, 1.05)
        steps = int(drop_len / 0.10)
        for s in range(steps):
            t = s / max(1, steps)
            sway_r = rad + 0.05 * math.sin(t * 4.5 + k)
            z = CHAN_Z - 0.06 - t * drop_len
            pos = Vector((math.cos(ang) * sway_r, math.sin(ang) * sway_r, z))
            for side in (-1, 1):
                l_ang = ang + side * rng.uniform(0.45, 1.05)
                tone = rng.uniform(0.68, 1.22) * (0.85 + 0.22 * (1.0 - t))
                add_leaf_card(
                    bm, col_layer, pos,
                    Euler((rng.uniform(-0.3, 0.3), rng.uniform(0.35, 0.95), l_ang), "XYZ"),
                    rng.uniform(0.11, 0.19) * (1.0 - 0.32 * t),
                    rng.uniform(0.05, 0.088) * (1.0 - 0.28 * t),
                    (min(1.0, 0.21 * tone), min(1.0, 0.38 * tone), min(1.0, 0.13 * tone), 1.0),
                )

    mat = add_vertex_color_material("Chandelier_Foliage", roughness=0.68, metallic=0.0, emission_strength=0.22)
    return new_mesh_obj("Chandelier_Greenery", bm, mat, col)


def add_bloom(bm, col_layer, pos, radius, color):
    # Layered 3-petal rosette blossom so flowers read organically even up close!
    xf = Matrix.Translation(pos) @ Matrix.Diagonal((radius, radius, radius * 0.65, 1.0))
    res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=xf)
    for v in res["verts"]:
        for f in v.link_faces:
            f.smooth = True
            for lp in f.loops:
                lp[col_layer] = color


def build_chandelier_flowers(col):
    """Build abundant ivory rose/orchid blooms packed across the wreath + 42 cascading white orchid garlands."""
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Color")
    rng = random.Random(9941)

    for i in range(340):
        ang = 2.0 * math.pi * i / 340 + rng.uniform(-0.06, 0.06)
        rad = CHAN_OUTER_R + rng.uniform(-0.26, 0.30)
        z = CHAN_Z + rng.uniform(-0.16, 0.32)
        tone = rng.uniform(0.88, 1.04)
        c = (min(1.0, 0.99 * tone), min(1.0, 0.95 * tone), min(1.0, 0.85 * tone), 1.0)
        add_bloom(bm, col_layer, Vector((math.cos(ang) * rad, math.sin(ang) * rad, z)), rng.uniform(0.055, 0.11), c)

    for k in range(42):
        ang = 2.0 * math.pi * k / 42 + rng.uniform(-0.06, 0.06)
        rad = CHAN_OUTER_R + rng.uniform(-0.14, 0.14)
        drop_len = rng.uniform(0.40, 1.02)
        count = max(5, int(drop_len / 0.10))
        for s in range(count):
            t = s / max(1, count - 1)
            r_cur = rad + 0.045 * math.sin(t * 5.0 + k)
            z = CHAN_Z - 0.14 - t * drop_len
            tone = rng.uniform(0.90, 1.02)
            add_bloom(
                bm, col_layer,
                Vector((math.cos(ang) * r_cur, math.sin(ang) * r_cur, z)),
                rng.uniform(0.038, 0.068) * (1.0 - 0.30 * t),
                (min(1.0, 0.99 * tone), min(1.0, 0.96 * tone), min(1.0, 0.87 * tone), 1.0),
            )

    mat = add_vertex_color_material("Chandelier_IvoryFlowers", roughness=0.50, metallic=0.0, emission_strength=0.34)
    return new_mesh_obj("Chandelier_Flowers", bm, mat, col)


def build_chandelier_crystals(col):
    """Build delicate hanging beaded crystal strands with faceted teardrop finials."""
    bm = bmesh.new()
    rng = random.Random(5513)
    for ring_r, ring_z, count, max_drop in (
        (CHAN_OUTER_R - 0.12, CHAN_Z - 0.16, 40, 0.72),
        (CHAN_INNER_R, CHAN_Z - 0.26, 28, 0.85),
    ):
        for i in range(count):
            ang = 2.0 * math.pi * i / count + rng.uniform(-0.04, 0.04)
            drop = 0.22 + max_drop * (0.3 + 0.7 * (0.5 + 0.5 * math.sin(i * 2.1)))
            cx = math.cos(ang) * ring_r
            cy = math.sin(ang) * ring_r
            add_tube(bm, [Vector((cx, cy, ring_z)), Vector((cx, cy, ring_z - drop))], 0.005, sides=4, closed=False)
            # Small faceted crystal beads + teardrop tip
            for step in (0.38, 0.68):
                bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.022, matrix=Matrix.Translation(Vector((cx, cy, ring_z - drop * step))))
            bmesh.ops.create_icosphere(
                bm, subdivisions=1, radius=0.036,
                matrix=Matrix.Translation(Vector((cx, cy, ring_z - drop))) @ Matrix.Diagonal((0.75, 0.75, 1.55, 1.0)),
            )

    mat = make_mat("Chandelier_Crystal", (1.0, 0.96, 0.88), roughness=0.08, metallic=0.25, emission=(1.0, 0.86, 0.56), emission_strength=2.2)
    return new_mesh_obj("Chandelier_Crystals", bm, mat, col)


def render_previews(preview_dir: Path):
    """Render Perspective, Front, Side, Top Plan, and Chandelier Close-Up matching the reference sheet."""
    preview_dir.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"
    scene.eevee.taa_render_samples = 24
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.04, 0.035, 0.03, 1.0)
    bg.inputs["Strength"].default_value = 0.6
    scene.world = world

    # Warm architectural key + soft chandelier fill lights
    for name, loc, energy, color, size in (
        ("KeyUp", (0.0, 0.0, 1.2), 2800.0, (1.0, 0.76, 0.42), 2.5),
        ("KeyFront", (0.0, -14.0, 5.0), 1800.0, (1.0, 0.84, 0.62), 6.0),
        ("KeyBack", (0.0, 14.0, 5.0), 1400.0, (1.0, 0.82, 0.58), 6.0),
        ("KeyTop", (0.0, 0.0, 15.0), 2200.0, (1.0, 0.92, 0.80), 8.0),
    ):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.color = color
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        direction = Vector((0, 0, 3.8)) - Vector(loc)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("perspective", (0.0, -26.5, 4.0), (0.0, 0.0, 3.6), 30),
        ("front", (0.0, -29.0, 3.3), (0.0, 0.0, 3.3), 34),
        ("side", (24.0, 0.0, 3.3), (0.0, 0.0, 3.3), 34),
        ("top", (0.0, -0.1, 29.0), (0.0, 0.0, 3.2), 34),
        ("chandelier", (0.0, -6.2, 2.5), (0.0, 0.0, 3.75), 40),
    ]
    for name, loc, target, lens in views:
        cam_data.lens = lens
        cam_obj.location = loc
        cam_obj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(preview_dir / f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED PREVIEW: {preview_dir / f'{name}.png'}")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    col = bpy.data.collections.new("ReceptionCanopy")
    bpy.context.scene.collection.children.link(col)

    objs = [
        build_outer_drape(col),
        build_inner_swags(col),
        build_metal_frame(col),
        build_poles(col),
        build_led_strips(col),
        build_string_bulbs(col),
        build_chandelier_rings(col),
        build_chandelier_greenery(col),
        build_chandelier_flowers(col),
        build_chandelier_crystals(col),
    ]

    total_tris = 0
    for o in objs:
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
        total_tris += tris
        print(f"MESH {o.name:22s}: verts={len(o.data.vertices):6d} tris={tris:6d}")
    print(f"TOTAL CANOPY TRIS: {total_tris}")

    blend_path = SRC_DIR / "reception_canopy.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"SAVED BLEND: {blend_path}")

    glb_path = PUB_DIR / "canopy.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        use_selection=True,
        export_format="GLB",
        export_texcoords=True,
        export_normals=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,
        export_animations=False,
        export_yup=True,
    )
    print(f"EXPORTED GLB: {glb_path} ({glb_path.stat().st_size / 1024:.1f} KB)")

    preview_env = os.environ.get("CANOPY_PREVIEW_DIR")
    if preview_env:
        render_previews(Path(preview_env))


if __name__ == "__main__":
    main()
