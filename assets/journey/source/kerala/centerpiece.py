"""Build optimized banquet table centerpiece GLB from decorative_set3.FBX.

Run headless with Blender 5.3+:
  blender -b --factory-startup --python assets/journey/source/kerala/centerpiece.py -- \
    --fbx /path/to/decorative_set3.FBX \
    --scale 1.28

Outputs:
  - assets/journey/source/kerala/table_centerpiece.blend
  - public/journey/kerala/centerpiece.glb
  - assets/journey/source/kerala/centerpiece_meta.json (local flame tip positions)
"""
import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
KERALA_SRC = ROOT / "assets" / "journey" / "source" / "kerala"
KERALA_PUB = ROOT / "public" / "journey" / "kerala"


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--fbx", required=True)
    ap.add_argument("--scale", type=float, default=1.28)
    ap.add_argument("--preview", default="")
    return ap.parse_args(argv)


def srgb_to_linear(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def make_mat(name, color_srgb, metal=0.0, rough=0.5, alpha=1.0, emission=0.0, use_vcol=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    lin = srgb_to_linear(color_srgb)
    bs.inputs["Base Color"].default_value = (*lin, 1.0)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Alpha"].default_value = alpha
    if emission > 0:
        bs.inputs["Emission Color"].default_value = (*lin, 1.0)
        bs.inputs["Emission Strength"].default_value = emission
    if use_vcol:
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "Color"
        attr.location = (-360, 260)
        nt.links.new(attr.outputs["Color"], bs.inputs["Base Color"])
    m.diffuse_color = (*lin, alpha)
    return m


def decimate_object(obj, ratio):
    if ratio >= 0.999:
        return
    mod = obj.modifiers.new("Dec", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def world_bounds(objs):
    mn = Vector((1e9, 1e9, 1e9))
    mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            v = o.matrix_world @ Vector(c)
            mn.x = min(mn.x, v.x)
            mn.y = min(mn.y, v.y)
            mn.z = min(mn.z, v.z)
            mx.x = max(mx.x, v.x)
            mx.y = max(mx.y, v.y)
            mx.z = max(mx.z, v.z)
    return mn, mx


def build_teardrop_flame(name, center_xyz, height=0.044, radius=0.0115):
    bm = bmesh.new()
    rings = [
        (0.00, 0.22),
        (0.16, 0.72),
        (0.36, 1.00),
        (0.58, 0.80),
        (0.80, 0.42),
        (0.95, 0.14),
        (1.00, 0.00),
    ]
    segs = 8
    ring_verts = []
    for t, r_mul in rings:
        z = t * height
        r = radius * r_mul
        if r <= 0.0005:
            ring_verts.append([bm.verts.new((0.0, 0.0, z))])
        else:
            rv = []
            for i in range(segs):
                a = 2.0 * math.pi * i / segs
                rv.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            ring_verts.append(rv)
    # Bottom cap center
    bot = bm.verts.new((0.0, 0.0, -0.002))
    for i in range(segs):
        bm.faces.new((bot, ring_verts[0][(i + 1) % segs], ring_verts[0][i]))
    for k in range(len(ring_verts) - 1):
        a = ring_verts[k]
        b = ring_verts[k + 1]
        if len(b) == 1:
            for i in range(len(a)):
                bm.faces.new((a[i], a[(i + 1) % len(a)], b[0]))
        else:
            for i in range(len(a)):
                ni = (i + 1) % len(a)
                bm.faces.new((a[i], a[ni], b[ni], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = center_xyz
    bpy.context.collection.objects.link(obj)
    return obj


def bake_group_mesh(name, items, material, shade_fn=None):
    """Merge list of (mesh_data, world_matrix, src_face_indices, base_rgb_srgb) into one mesh."""
    bm = bmesh.new()
    use_color = any(rgb is not None for _, _, _, rgb in items)
    col_layer = bm.loops.layers.color.new("Color") if use_color else None

    for obj_mesh, mw, face_indices, base_rgb_srgb in items:
        if not face_indices:
            continue
        verts = obj_mesh.vertices
        polys = obj_mesh.polygons
        # Compute local centroid & radius for optional shading
        if shade_fn is not None:
            pts = [mw @ verts[vi].co for fi in face_indices for vi in polys[fi].vertices]
            center = sum(pts, Vector((0, 0, 0))) / max(1, len(pts))
            rad = max(0.01, max((p - center).length for p in pts))
        else:
            center = Vector((0, 0, 0))
            rad = 1.0

        vmap = {}
        lin_base = srgb_to_linear(base_rgb_srgb) if base_rgb_srgb is not None else (1.0, 1.0, 1.0)
        for fi in face_indices:
            poly = polys[fi]
            fverts = []
            for vi in poly.vertices:
                bv = vmap.get(vi)
                if bv is None:
                    bv = bm.verts.new(mw @ verts[vi].co)
                    vmap[vi] = bv
                fverts.append(bv)
            try:
                f = bm.faces.new(fverts)
                f.smooth = True
            except ValueError:
                continue
            if col_layer is not None:
                for loop in f.loops:
                    co = loop.vert.co
                    col = shade_fn(lin_base, co, center, rad) if shade_fn else lin_base
                    loop[col_layer] = (
                        max(0.0, min(1.0, col[0])),
                        max(0.0, min(1.0, col[1])),
                        max(0.0, min(1.0, col[2])),
                        1.0,
                    )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if name in ("Holder", "Wax", "Glass", "Water", "Flame") else None
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if use_color:
        # Mark active color attribute for glTF export
        mesh.color_attributes.active_color = mesh.color_attributes["Color"]
        mesh.color_attributes.render_color_index = 0
    for p in mesh.polygons:
        p.use_smooth = True
    out = bpy.data.objects.new(name, mesh)
    out.data.materials.append(material)
    bpy.context.collection.objects.link(out)
    return out


def shade_petal(lin, co, center, rad):
    # Inner/lower petals slightly warmer peach-amber; outer/upper rim bright luminous ivory
    d = (co - center).length / rad
    up = max(0.0, min(1.0, (co.z - (center.z - rad * 0.55)) / max(0.02, rad * 1.15)))
    depth = 0.62 + 0.38 * max(0.0, min(1.0, d * 0.72 + up * 0.42))
    # Subtle warm blush inside the spiral core
    core = max(0.0, 1.0 - d * 1.25)
    return (
        lin[0] * depth,
        lin[1] * depth * (1.0 - 0.14 * core),
        lin[2] * depth * (1.0 - 0.24 * core),
    )


def shade_leaf(lin, co, center, rad):
    # Lower leaves shaded deeper; upper sunlit leaf tips brighter
    up = max(0.0, min(1.0, (co.z - 0.10) / 0.72))
    d = max(0.0, min(1.0, (co - center).length / rad))
    f = 0.66 + 0.34 * (up * 0.62 + d * 0.48)
    # Slight deterministic ripple for natural botanical variation
    var = 0.93 + 0.09 * math.sin(co.x * 19.0 + co.y * 13.0 + co.z * 11.0)
    return (lin[0] * f * var, lin[1] * f * var, lin[2] * f * var)


def main():
    args = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=args.fbx)

    all_meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    mn, mx = world_bounds(all_meshes)
    cx = (mn.x + mx.x) * 0.5
    cy = (mn.y + mx.y) * 0.5
    cz = mn.z  # 0.000
    scale = args.scale

    print(f"SOURCE BBOX: min={tuple(round(v,4) for v in mn)} max={tuple(round(v,4) for v in mx)}")
    print(f"CENTER OFFSET: ({-cx:.4f}, {-cy:.4f}, {-cz:.4f}) SCALE: {scale:.3f}")

    # Collect exact wick flame positions before removing fire quads
    flame_centers = []
    for o in sorted(all_meshes, key=lambda x: x.name):
        if o.name.startswith("fire"):
            fmn, fmx = world_bounds([o])
            fx = ((fmn.x + fmx.x) * 0.5 - cx) * scale
            fy = ((fmn.y + fmx.y) * 0.5 - cy) * scale
            fz = (fmn.z - cz) * scale  # base of flame right at wick tip
            flame_centers.append((fx, fy, fz))
            print(f"FLAME {o.name}: ({fx:.4f}, {fy:.4f}, {fz:.4f})")

    # Decimate each source object according to role
    ratios = {
        "rose": 0.045,          # ~33k tris across 32 detailed roses
        "eucalyptus": 0.11,     # ~12k tris across 26 eucalyptus sprays
        "candle_holder": 0.18,  # ~2.7k tris across 3 brass holders
        "vase": 0.25,           # ~1.8k tris across 2 glass vases
        "water": 0.30,          # ~400 tris
        "candle": 0.40,         # ~780 tris
    }

    xform = Matrix.Scale(scale, 4) @ Matrix.Translation((-cx, -cy, -cz))

    # Material bucket definitions: (bucket_name, base_srgb_or_None)
    mat_map = {
        "chrome": ("Holder", None),
        "wax": ("Wax", None),
        "wick": ("Wick", None),
        "glass": ("Glass", None),
        "water": ("Water", None),
        # Exact colors recovered from FBX Map #2070296829 properties
        "petal_1": ("Petals", (1.00, 0.925, 0.816)),
        "petal_2": ("Petals", (1.00, 0.875, 0.745)),
        "petal_3": ("Petals", (0.985, 0.741, 0.565)),
        # Silvery sage-green eucalyptus vs richer rose foliage
        "leaf": ("Foliage", (0.31, 0.43, 0.31)),
        "leaf_euc": ("Foliage", (0.34, 0.46, 0.35)),
        "leaf_eucalyptus": ("Foliage", (0.29, 0.41, 0.29)),
        "leaf1": ("Foliage", (0.16, 0.30, 0.12)),
        "leaf2": ("Foliage", (0.19, 0.33, 0.14)),
        # Woody stems
        "stem": ("Stems", (0.19, 0.29, 0.12)),
        "stem_euc": ("Stems", (0.22, 0.32, 0.15)),
    }

    buckets = {}
    for o in all_meshes:
        if o.name.startswith("fire"):
            continue
        # Remove unused UV/normal noise to keep export lean
        ratio = 1.0
        for prefix in sorted(ratios.keys(), key=len, reverse=True):
            if o.name.startswith(prefix):
                ratio = ratios[prefix]
                break
        decimate_object(o, ratio)
        mw = xform @ o.matrix_world
        # Group polygon indices by material slot
        by_slot = {}
        for p in o.data.polygons:
            by_slot.setdefault(p.material_index, []).append(p.index)
        for slot_idx, face_list in by_slot.items():
            mat = o.data.materials[slot_idx] if slot_idx < len(o.data.materials) else None
            if mat is None:
                continue
            key = mat.name.split(".")[0]
            if key not in mat_map:
                # Try full name fallback before prefix
                print(f"WARNING unmapped material {mat.name!r} on {o.name}")
                continue
            bucket, rgb = mat_map[key]
            buckets.setdefault(bucket, []).append((o.data, mw, face_list, rgb))

    # Create clean Blender materials
    mats = {
        "Holder": make_mat("Holder", (0.85, 0.66, 0.34), metal=0.88, rough=0.24),
        "Wax": make_mat("Wax", (0.97, 0.94, 0.88), metal=0.0, rough=0.45),
        "Wick": make_mat("Wick", (0.12, 0.10, 0.08), metal=0.0, rough=0.90),
        "Flame": make_mat("Flame", (1.00, 0.72, 0.28), metal=0.0, rough=0.20, emission=5.0),
        "Glass": make_mat("Glass", (0.91, 0.96, 0.98), metal=0.08, rough=0.08, alpha=0.34),
        "Water": make_mat("Water", (0.76, 0.89, 0.93), metal=0.0, rough=0.06, alpha=0.22),
        "Petals": make_mat("Petals", (1.00, 0.90, 0.78), metal=0.0, rough=0.58, use_vcol=True),
        "Foliage": make_mat("Foliage", (0.30, 0.42, 0.30), metal=0.0, rough=0.56, use_vcol=True),
        "Stems": make_mat("Stems", (0.20, 0.30, 0.13), metal=0.0, rough=0.62, use_vcol=True),
    }

    created = []
    for bname in ("Holder", "Wax", "Wick", "Glass", "Water", "Petals", "Foliage", "Stems"):
        items = buckets.get(bname, [])
        if not items:
            continue
        shader = shade_petal if bname == "Petals" else (shade_leaf if bname in ("Foliage", "Stems") else None)
        ob = bake_group_mesh(bname, items, mats[bname], shade_fn=shader)
        created.append(ob)

    # Create sculpted 3D teardrop flames at exact wick centers
    flame_objs = []
    for idx, pos in enumerate(flame_centers):
        fo = build_teardrop_flame(f"_tmp_flame_{idx}", pos, height=0.044 * scale, radius=0.011 * scale)
        flame_objs.append(fo)
    if flame_objs:
        bpy.ops.object.select_all(action="DESELECT")
        for fo in flame_objs:
            fo.select_set(True)
        bpy.context.view_layer.objects.active = flame_objs[0]
        bpy.ops.object.join()
        flame_merged = bpy.context.active_object
        flame_merged.name = "Flame"
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        flame_merged.data.materials.append(mats["Flame"])
        created.append(flame_merged)

    # Delete original imported objects
    for o in all_meshes:
        bpy.data.objects.remove(o, do_unlink=True)

    # Print final stats and verify radial clearance inside table wine glasses (r = 0.518 m)
    total_tris = 0
    max_r = 0.0
    mn2, mx2 = world_bounds(created)
    print("=== FINAL CENTERPIECE MESHES ===")
    for ob in created:
        tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        total_tris += tris
        rm = max(math.hypot(v.co.x, v.co.y) for v in ob.data.vertices)
        max_r = max(max_r, rm)
        print(f"  {ob.name:10s}: verts={len(ob.data.vertices):6d} tris={tris:6d} max_r={rm:.3f}m")
    print(f"TOTAL TRIS: {total_tris}  MAX_R: {max_r:.3f}m (wine glass inner edge ≈ 0.518m)")
    print(f"FINAL BBOX: min={tuple(round(v,4) for v in mn2)} max={tuple(round(v,4) for v in mx2)} size={tuple(round(mx2[i]-mn2[i],4) for i in range(3))}")

    # Strip UVs from created meshes to keep GLB compact (no textures used)
    for ob in created:
        while ob.data.uv_layers:
            ob.data.uv_layers.remove(ob.data.uv_layers[0])

    # Export slim mesh-only GLB (with vertex colors for Petals/Foliage/Stems)
    KERALA_PUB.mkdir(parents=True, exist_ok=True)
    glb_path = KERALA_PUB / "centerpiece.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for ob in created:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = created[0]
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        use_selection=True,
        export_format="GLB",
        export_texcoords=False,
        export_normals=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,
        export_animations=False,
        export_yup=True,
    )
    print(f"EXPORTED GLB: {glb_path} ({glb_path.stat().st_size / 1024:.1f} KB)")

    # Save local flame glow coordinates (tip center in Blender XY/Z meters relative to tabletop)
    flame_glows = [
        [round(fx, 4), round(fy, 4), round(fz + 0.022 * scale, 4), round(0.020 * scale / 1.28, 4)]
        for fx, fy, fz in flame_centers
    ]
    meta_path = KERALA_SRC / "centerpiece_meta.json"
    meta_path.write_text(json.dumps({"scale": scale, "maxRadius": round(max_r, 4), "flames": flame_glows}, indent=2))
    print(f"SAVED META: {meta_path}")

    # Save editable .blend source
    bpy.context.preferences.filepaths.save_version = 0
    blend_path = KERALA_SRC / "table_centerpiece.blend"
    bpy.data.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    print(f"SAVED BLEND: {blend_path}")

    # Optional preview render
    if args.preview:
        s = bpy.context.scene
        s.render.engine = "BLENDER_EEVEE"
        s.render.resolution_x = 960
        s.render.resolution_y = 720
        s.world = bpy.data.worlds.new("PreviewWorld")
        bg = s.world.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (0.16, 0.13, 0.10, 1.0)
        bg.inputs["Strength"].default_value = 1.15
        key = bpy.data.lights.new("Key", "SUN")
        key.energy = 3.2
        key.color = (1.0, 0.88, 0.72)
        ko = bpy.data.objects.new("Key", key)
        s.collection.objects.link(ko)
        ko.rotation_euler = (0.85, 0.25, -0.55)
        fill = bpy.data.lights.new("Fill", "AREA")
        fill.energy = 36.0
        fill.size = 2.2
        fo = bpy.data.objects.new("Fill", fill)
        s.collection.objects.link(fo)
        fo.location = (-1.6, -1.6, 1.3)
        fo.rotation_euler = (1.1, 0, -0.78)
        center = (mn2 + mx2) * 0.5
        cam_d = bpy.data.cameras.new("Cam")
        cam_d.lens = 45
        cam = bpy.data.objects.new("Cam", cam_d)
        s.collection.objects.link(cam)
        s.camera = cam
        cam.location = center + Vector((0.18, -1.45, 0.34))
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = args.preview
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED PREVIEW: {args.preview}")


if __name__ == "__main__":
    main()
