"""Build optimized white draped banquet chair GLB from chair.FBX.

Run headless with Blender 5.3+:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/chair.py -- \
    --fbx /path/to/chair.FBX

Outputs:
  - assets/journey/source/kerala/white_chair.blend
  - public/journey/kerala/chair.glb
"""
import argparse
import math
import sys
from pathlib import Path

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
    ap.add_argument("--ratio", type=float, default=0.14)
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--preview", default="")
    return ap.parse_args(argv)


def srgb_to_linear(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def world_bounds(obj):
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def main():
    args = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=args.fbx)

    # Keep the draped white fabric cover ('chehol001'); the inner frame ('rama001') is 100% enclosed.
    cover = bpy.data.objects["chehol001"]
    for o in list(bpy.data.objects):
        if o != cover:
            bpy.data.objects.remove(o, do_unlink=True)

    # Bake current world matrix directly into mesh vertices and create a clean object
    # with zero inherited/delta transforms (3ds Max FBX exports often store delta_location/rotation).
    mw = cover.matrix_world.copy()
    mesh_data = cover.data.copy()
    mesh_data.transform(mw)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    cover = bpy.data.objects.new("Chair", mesh_data)
    bpy.context.collection.objects.link(cover)

    # Flip 180 deg around Z so backrest is at +X and seat faces -X (inward toward table center).
    cover.data.transform(Matrix.Rotation(math.pi, 4, "Z"))
    if abs(args.scale - 1.0) > 1e-4:
        cover.data.transform(Matrix.Scale(args.scale, 4))

    # Center Y around 0, center X using seat bounds, ground bottom hem cleanly at z = 0.000
    xs = [v.co.x for v in cover.data.vertices]
    ys = [v.co.y for v in cover.data.vertices]
    zs = [v.co.z for v in cover.data.vertices]
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    cz = min(zs)
    cover.data.transform(Matrix.Translation((-cx, -cy, -cz)))

    # Smooth shade and decimate cleanly for 64x instancing
    for p in cover.data.polygons:
        p.use_smooth = True
    bpy.context.view_layer.objects.active = cover
    mod = cover.modifiers.new("Dec", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = args.ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    cover.name = "Chair"
    cover.data.name = "Chair"
    cover.data.update()

    # Strip old UVs (no external textures used)
    while cover.data.uv_layers:
        cover.data.uv_layers.remove(cover.data.uv_layers[0])

    # Bake soft fabric fold & height shading into linear vertex color 'Color'
    # so every drape and pleated fold on the white linen reads cleanly in WebGL.
    mesh = cover.data
    while mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes[0])
    vcol = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")

    # Local white-ivory linen tint with subtle warm bottom skirt grounding & fold contrast
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    h_max = max(zs)
    base_lin = srgb_to_linear((0.97, 0.95, 0.92))

    # Measure mild crease depth via distance from neighbors (Laplacian concavity proxy)
    adj_sum = [Vector((0.0, 0.0, 0.0)) for _ in mesh.vertices]
    adj_cnt = [0] * len(mesh.vertices)
    for e in mesh.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj_sum[a] += mesh.vertices[b].co
        adj_sum[b] += mesh.vertices[a].co
        adj_cnt[a] += 1
        adj_cnt[b] += 1

    vert_shade = []
    for i, v in enumerate(mesh.vertices):
        co = v.co
        n = v.normal
        # Grounded contact darkening near floor hem
        ground_ao = 0.72 + 0.28 * min(1.0, (max(0.0, co.z) / 0.22) ** 0.7)
        # Mild concavity AO from Laplacian displacement along normal (darkens draped fold troughs)
        if adj_cnt[i] > 0:
            avg = adj_sum[i] / adj_cnt[i]
            cav = (avg - co).dot(n)  # positive inside crease trough
            fold_ao = 1.0 - max(0.0, min(0.24, cav * 14.0))
        else:
            fold_ao = 1.0
        # Gentle upward softness so seat top & backrest crown catch golden canopy light
        up = 0.88 + 0.12 * max(-0.5, min(1.0, n.z)) + 0.04 * (co.z / max(0.01, h_max))
        s = max(0.56, min(1.04, ground_ao * fold_ao * up))
        vert_shade.append((
            min(1.0, base_lin[0] * s),
            min(1.0, base_lin[1] * s * (0.985 + 0.015 * ground_ao)),
            min(1.0, base_lin[2] * s * (0.965 + 0.035 * ground_ao)),
            1.0,
        ))

    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            vcol.data[li].color = vert_shade[vi]

    mesh.color_attributes.active_color = vcol
    mesh.color_attributes.render_color_index = 0

    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    print(f"CHAIR STATS: verts={len(mesh.vertices)} tris={tris}")
    print(f"CHAIR BBOX: x=[{min(xs):.3f}, {max(xs):.3f}] y=[{min(ys):.3f}, {max(ys):.3f}] z=[{min(zs):.3f}, {max(zs):.3f}]")

    # Assign clean Blender preview material using vertex colors
    mat = bpy.data.materials.new("WhiteLinen")
    nt = mat.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bs.inputs["Roughness"].default_value = 0.72
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Color"
    nt.links.new(attr.outputs["Color"], bs.inputs["Base Color"])
    mesh.materials.clear()
    mesh.materials.append(mat)

    # Export slim mesh-only GLB
    glb_path = KERALA_PUB / "chair.glb"
    bpy.ops.object.select_all(action="DESELECT")
    cover.select_set(True)
    bpy.context.view_layer.objects.active = cover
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

    # Save editable .blend source
    bpy.context.preferences.filepaths.save_version = 0
    blend_path = KERALA_SRC / "white_chair.blend"
    bpy.data.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    print(f"SAVED BLEND: {blend_path}")

    if args.preview:
        mn, mx = world_bounds(cover)
        center = (mn + mx) * 0.5
        span = max(mx[i] - mn[i] for i in range(3))
        s = bpy.context.scene
        s.render.engine = "BLENDER_EEVEE"
        s.render.resolution_x = 800
        s.render.resolution_y = 650
        s.world = bpy.data.worlds.new("W")
        s.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.16, 0.14, 0.12, 1.0)
        s.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.25
        k = bpy.data.lights.new("K", "SUN")
        k.energy = 3.2
        k.color = (1.0, 0.90, 0.76)
        ko = bpy.data.objects.new("K", k)
        s.collection.objects.link(ko)
        ko.rotation_euler = (0.75, 0.25, -0.5)
        cd = bpy.data.cameras.new("C")
        cd.lens = 42
        co = bpy.data.objects.new("C", cd)
        s.collection.objects.link(co)
        s.camera = co
        co.location = center + Vector((-span * 1.15, -span * 1.4, span * 0.55))
        co.rotation_euler = (center - co.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = args.preview
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED PREVIEW: {args.preview}")


if __name__ == "__main__":
    main()
