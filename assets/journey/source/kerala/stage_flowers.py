"""Build optimized stage_flowers.glb and stage_flowers.json from the 4 deduplicated
prototypes extracted by extract_stage_flowers.py.

Run headless with Blender 5.3+:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/stage_flowers.py -- \
    --src /path/to/scratch/stage_flowers \
    --scale 0.34 \
    --preview /path/to/scratch/stage_with_flowers.png
"""
import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
KERALA_SRC = ROOT / "assets" / "journey" / "source" / "kerala"
KERALA_PUB = ROOT / "public" / "journey" / "kerala"

# Must match stage.py exactly!
STAGE_OFFSET = Vector((-0.01, 0.0, 1.61))


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--scale", type=float, default=0.34)
    ap.add_argument("--preview", default="")
    return ap.parse_args(argv)


def srgb_to_linear(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def decode_faces(pidx, uvs=None, uv_idx=None):
    """Fast decode of FBX PolygonVertexIndex (negative last index = ~idx) into triangles + per-corner UVs."""
    ends = np.nonzero(pidx < 0)[0]
    starts = np.concatenate(([0], ends[:-1] + 1))
    lengths = ends - starts + 1
    has_uv = uvs is not None and uv_idx is not None and len(uvs) > 0 and len(uv_idx) == len(pidx)
    tri_mask = lengths == 3
    quad_mask = lengths == 4
    tris = []
    tri_uv_idx = []
    poly_idx_tris = []
    if np.any(tri_mask):
        s = starts[tri_mask]
        tris.append(np.stack([pidx[s], pidx[s + 1], ~pidx[s + 2]], axis=1))
        if has_uv:
            tri_uv_idx.append(np.stack([uv_idx[s], uv_idx[s + 1], uv_idx[s + 2]], axis=1))
        poly_idx_tris.append(np.nonzero(tri_mask)[0])
    if np.any(quad_mask):
        s = starts[quad_mask]
        a, b, c, d = pidx[s], pidx[s + 1], pidx[s + 2], ~pidx[s + 3]
        tris.append(np.stack([a, b, c], axis=1))
        tris.append(np.stack([a, c, d], axis=1))
        if has_uv:
            ua, ub, uc, ud = uv_idx[s], uv_idx[s + 1], uv_idx[s + 2], uv_idx[s + 3]
            tri_uv_idx.append(np.stack([ua, ub, uc], axis=1))
            tri_uv_idx.append(np.stack([ua, uc, ud], axis=1))
        qi = np.nonzero(quad_mask)[0]
        poly_idx_tris.append(qi)
        poly_idx_tris.append(qi)
    other = np.nonzero((lengths != 3) & (lengths != 4))[0]
    if len(other):
        extra = []
        extra_uv = []
        extra_pi = []
        for pi in other:
            st, en = int(starts[pi]), int(ends[pi])
            verts = pidx[st : en + 1].copy()
            verts[-1] = ~verts[-1]
            v0 = int(verts[0])
            for k in range(1, len(verts) - 1):
                extra.append([v0, int(verts[k]), int(verts[k + 1])])
                if has_uv:
                    extra_uv.append([int(uv_idx[st]), int(uv_idx[st + k]), int(uv_idx[st + k + 1])])
                extra_pi.append(int(pi))
        if extra:
            tris.append(np.array(extra, dtype=np.int32))
            if has_uv:
                tri_uv_idx.append(np.array(extra_uv, dtype=np.int32))
            poly_idx_tris.append(np.array(extra_pi, dtype=np.int32))
    out_uv = np.concatenate(tri_uv_idx, axis=0) if (has_uv and tri_uv_idx) else None
    return np.concatenate(tris, axis=0), np.concatenate(poly_idx_tris, axis=0), out_uv


def build_submesh(name, verts, tris, target_tris, color_srgb, rough=0.58, uvs=None, tri_uv_idx=None):
    # Compact used vertices so Blender only builds what's needed
    used, inv = np.unique(tris.ravel(), return_inverse=True)
    sub_verts = verts[used]
    sub_tris = inv.reshape(-1, 3)

    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(sub_verts))
    mesh.vertices.foreach_set("co", sub_verts.ravel().astype(np.float32))
    n_tris = len(sub_tris)
    mesh.loops.add(n_tris * 3)
    mesh.loops.foreach_set("vertex_index", sub_tris.ravel().astype(np.int32))
    mesh.polygons.add(n_tris)
    mesh.polygons.foreach_set("loop_start", np.arange(0, n_tris * 3, 3, dtype=np.int32))
    mesh.polygons.foreach_set("loop_total", np.full(n_tris, 3, dtype=np.int32))
    if uvs is not None and tri_uv_idx is not None and len(uvs) > 0:
        uv_layer = mesh.uv_layers.new(name="UVMap")
        flat_uv = uvs[tri_uv_idx.ravel()].astype(np.float32)
        uv_layer.data.foreach_set("uv", flat_uv.ravel())
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    if n_tris > target_tris:
        ratio = max(0.002, min(0.99, target_tris / n_tris))
        mod = obj.modifiers.new("Dec", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)

    mat = bpy.data.materials.new(name)
    bs = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    lin = srgb_to_linear(color_srgb)
    bs.inputs["Base Color"].default_value = (*lin, 1.0)
    bs.inputs["Roughness"].default_value = rough
    mat.diffuse_color = (*lin, 1.0)
    obj.data.materials.append(mat)
    final_tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print(f"  SUB {name:18s}: src_tris={n_tris:7d} -> final_tris={final_tris:5d} uvs={len(obj.data.uv_layers)}")
    return obj


def main():
    args = parse_args()
    src = Path(args.src)
    meta = json.loads((src / "instances.json").read_text())
    instances = meta["instances"]
    proto_count = meta["protoCount"]

    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Material semantic role & exact embedded texture colors
    mat_style = {
        "aiStandardSurface12": ("White", (0.96, 0.94, 0.89), 0.56),  # creamy white blossoms
        "aiStandardSurface13": ("Blush", (0.88, 0.55, 0.62), 0.56),  # dusty rose accent blooms
        "aiStandardSurface14": ("Leaf",  (0.32, 0.44, 0.25), 0.58),  # botanical green foliage
        "aiStandardSurface15": ("Stem",  (0.42, 0.37, 0.31), 0.68),  # woody stems
        "aiStandardSurface20": ("Urn",   (0.95, 0.93, 0.88), 0.44),  # ivory ceramic vases
    }

    # Triangle budgets per prototype (proto_1 has 98 copies -> keep lean & crisp!)
    proto_budgets = {
        0: {"Stem": 180, "Leaf": 1100, "White": 850},                  # x11
        1: {"Stem": 80,  "Leaf": 520,  "White": 420, "Blush": 180},    # x98
        2: {"Stem": 120, "Leaf": 720,  "White": 560, "Blush": 240},    # x9
        3: {"Urn": 480},                                                # x9
    }

    proto_parts = {}  # proto_idx -> list of (part_name, role, blender_obj)
    exported_objs = []

    for pi in range(proto_count):
        data = np.load(src / f"proto_{pi}.npz")
        verts = data["verts"]
        pidx = data["pidx"]
        mats = data["mats"]
        map_type = str(data["mat_map_type"][0])
        sample_inst = next(i for i in instances if i["proto"] == pi)
        mat_names = sample_inst["mats"]

        uvs = data["uvs"] if "uvs" in data else None
        uv_idx = data["uv_idx"] if "uv_idx" in data else None
        print(f"PROTO {pi}: verts={len(verts)} mats={mat_names} map_type={map_type} has_uv={uvs is not None and len(uvs) > 0}")
        tris, poly_idx, tri_uv_idx = decode_faces(pidx, uvs, uv_idx)
        if map_type == "AllSame" or len(mats) == 1:
            tri_mats = np.full(len(tris), int(mats[0]), dtype=np.int32)
        else:
            tri_mats = mats[poly_idx]

        proto_parts[pi] = []
        for slot in np.unique(tri_mats):
            if slot >= len(mat_names):
                continue
            mname = mat_names[slot]
            role, rgb, rough = mat_style.get(mname, ("White", (0.94, 0.92, 0.87), 0.6))
            budget = proto_budgets.get(pi, {}).get(role, 400)
            mask = tri_mats == slot
            sel = tris[mask]
            sel_uv = tri_uv_idx[mask] if tri_uv_idx is not None else None
            if len(sel) == 0:
                continue
            part_name = f"P{pi}_{role}"
            obj = build_submesh(part_name, verts, sel, budget, rgb, rough, uvs=uvs, tri_uv_idx=sel_uv)
            proto_parts[pi].append((part_name, role, obj))
            exported_objs.append(obj)

    # Export slim mesh-only GLB WITH preserved UVs (textures loaded separately from /journey/kerala/stage/*.webp)
    glb_path = KERALA_PUB / "stage_flowers.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for ob in exported_objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = exported_objs[0]
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        use_selection=True,
        export_format="GLB",
        export_texcoords=True,
        export_normals=True,
        export_materials="NONE",
        export_animations=False,
        export_yup=True,
    )
    print(f"EXPORTED GLB: {glb_path} ({glb_path.stat().st_size / 1024:.1f} KB)")

    # Convert every instance matrix from FBX Z-up (matching stage raw coords) into:
    #   1) Blender scaled stage-local space:  M_bl = Scale(scale) @ Translate(STAGE_OFFSET) @ M_raw
    #   2) Three.js Y-up stage-local space:   M_three = Z2Y @ M_bl @ Y2Z
    stage_xform = Matrix.Scale(args.scale, 4) @ Matrix.Translation(STAGE_OFFSET)
    z2y = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], dtype=np.float64)
    y2z = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], dtype=np.float64)

    by_part = {}  # part_name -> list of column-major 16-float Three.js matrices
    bl_matrices = []  # for combined Blender preview
    for inst in instances:
        pi = inst["proto"]
        M_raw = Matrix(np.array(inst["matrix"], dtype=np.float64).reshape(4, 4).tolist())
        M_bl = stage_xform @ M_raw
        bl_matrices.append((pi, M_bl))
        M_np = np.array(M_bl, dtype=np.float64)
        M_three = z2y @ M_np @ y2z
        # Three.js Matrix4.fromArray expects COLUMN-MAJOR order
        flat_col = [round(float(x), 5) for x in M_three.T.ravel()]
        for part_name, role, _ in proto_parts[pi]:
            by_part.setdefault(part_name, []).append(flat_col)

    out_json = KERALA_PUB / "stage_flowers.json"
    out_json.write_text(json.dumps({
        "parts": {
            part_name: {
                "role": role,
                "matrices": by_part[part_name],
            }
            for pi in range(proto_count)
            for part_name, role, _ in proto_parts[pi]
            if part_name in by_part
        }
    }, separators=(",", ":")))
    print(f"SAVED JSON: {out_json} ({out_json.stat().st_size / 1024:.1f} KB, {len(instances)} instances)")

    # Optional combined preview on top of wedding_stage.blend to verify EXACT alignment!
    if args.preview:
        # Append stage meshes from wedding_stage.blend
        stage_blend = KERALA_SRC / "wedding_stage.blend"
        with bpy.data.libraries.load(str(stage_blend), link=False) as (data_from, data_to):
            data_to.objects = list(data_from.objects)
        stage_objs = []
        for so in data_to.objects:
            if so is not None:
                bpy.context.collection.objects.link(so)
                if so.type == "MESH":
                    stage_objs.append(so)
        # Hide prototypes at origin and spawn linked instances at exact M_bl matrices
        for ob in exported_objs:
            ob.hide_render = True
            ob.hide_viewport = True
        for idx, (pi, M_bl) in enumerate(bl_matrices):
            for part_name, role, ob in proto_parts[pi]:
                inst_ob = bpy.data.objects.new(f"F_{idx}_{part_name}", ob.data)
                inst_ob.matrix_world = M_bl
                bpy.context.collection.objects.link(inst_ob)

        s = bpy.context.scene
        s.render.engine = "BLENDER_EEVEE"
        s.render.resolution_x = 1280
        s.render.resolution_y = 720
        s.world = bpy.data.worlds.new("W")
        s.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.14, 0.14, 0.12, 1)
        s.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.25
        k = bpy.data.lights.new("K", "SUN")
        k.energy = 3.2
        k.color = (1.0, 0.90, 0.74)
        ko = bpy.data.objects.new("K", k)
        s.collection.objects.link(ko)
        ko.rotation_euler = (0.75, 0.25, -0.45)
        cd = bpy.data.cameras.new("C")
        cd.lens = 35
        co = bpy.data.objects.new("C", cd)
        s.collection.objects.link(co)
        s.camera = co
        center = Vector((0.0, -0.8, 2.3))
        co.location = Vector((0.0, -14.5, 3.1))
        co.rotation_euler = (center - co.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = args.preview
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED COMBINED PREVIEW: {args.preview}")


if __name__ == "__main__":
    main()
