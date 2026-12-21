"""Build optimized wedding stage GLB from white_greenish_stage_01.fbx.

Run headless with Blender 5.3+:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/stage.py -- \
    --fbx /home/abhin-krishna-m-p/Downloads/white_greenish_stage_01.fbx \
    --scale 0.34

Outputs:
  - assets/journey/source/kerala/wedding_stage.blend
  - public/journey/kerala/stage.glb
"""
import argparse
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
    ap.add_argument("--scale", type=float, default=0.34)
    ap.add_argument("--preview", default="")
    return ap.parse_args(argv)


def srgb_to_linear(c):
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def make_mat(name, color_srgb, metal=0.0, rough=0.5, emission=0.0, use_vcol=False):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    lin = srgb_to_linear(color_srgb)
    bs.inputs["Base Color"].default_value = (*lin, 1.0)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if emission > 0:
        bs.inputs["Emission Color"].default_value = (*lin, 1.0)
        bs.inputs["Emission Strength"].default_value = emission
    if use_vcol:
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "Color"
        nt.links.new(attr.outputs["Color"], bs.inputs["Base Color"])
    m.diffuse_color = (*lin, 1.0)
    return m


def decimate_object(obj, target_tris):
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    if tris <= target_tris or tris < 40:
        return
    ratio = max(0.01, min(0.99, target_tris / tris))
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


def merge_bucket(name, objs_with_xform, material, base_srgb, bake_ao=False):
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Color") if bake_ao else None
    uv_layer = bm.loops.layers.uv.new("UVMap")
    base_lin = srgb_to_linear(base_srgb)

    for obj, xform in objs_with_xform:
        mw = xform @ obj.matrix_world
        mesh = obj.data
        src_uv = mesh.uv_layers.active.data if mesh.uv_layers.active else None
        vmap = {}
        for poly in mesh.polygons:
            fverts = []
            for vi in poly.vertices:
                bv = vmap.get(vi)
                if bv is None:
                    bv = bm.verts.new(mw @ mesh.vertices[vi].co)
                    vmap[vi] = bv
                fverts.append(bv)
            try:
                f = bm.faces.new(fverts)
                f.smooth = name in ("Sofa", "Deck", "Curtains", "Gold", "HeroArch", "Carpet")
                if src_uv is not None:
                    for loop, li in zip(f.loops, poly.loop_indices):
                        loop[uv_layer].uv = src_uv[li].uv
            except ValueError:
                continue

    if bake_ao:
        bm.normal_update()
        # Height gradient + subtle directional relief shading for architectural clarity in WebGL
        zs = [v.co.z for v in bm.verts]
        zmin, zmax = min(zs), max(zs)
        zspan = max(0.1, zmax - zmin)
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                n = loop.vert.normal
                h_t = (co.z - zmin) / zspan
                # Subtle grounding near base, warm lift toward upper arches/cornices
                g = 0.78 + 0.22 * min(1.0, (max(0.0, co.z) / 0.55) ** 0.65)
                # Gentle front/top facing boost (front is -Y)
                face = 0.86 + 0.14 * max(-0.4, min(1.0, -n.y * 0.65 + n.z * 0.55))
                s = max(0.60, min(1.06, g * face * (0.94 + 0.08 * h_t)))
                loop[col_layer] = (
                    min(1.0, base_lin[0] * s),
                    min(1.0, base_lin[1] * s),
                    min(1.0, base_lin[2] * s),
                    1.0,
                )

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if bake_ao:
        mesh.color_attributes.active_color = mesh.color_attributes["Color"]
        mesh.color_attributes.render_color_index = 0
    out = bpy.data.objects.new(name, mesh)
    out.data.materials.append(material)
    bpy.context.collection.objects.link(out)
    return out


def main():
    args = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=args.fbx)

    # Drop oversized 68m ground plane & long carpet runner (the reception already has a lawn & lantern aisle)
    for skip_name in ("pPlane1", "pPlane2"):
        if skip_name in bpy.data.objects:
            bpy.data.objects.remove(bpy.data.objects[skip_name], do_unlink=True)

    mesh_objs = [o for o in bpy.data.objects if o.type == "MESH"]
    mn, mx = world_bounds(mesh_objs)
    cx = (mn.x + mx.x) * 0.5
    # Anchor Y at stage center (main deck back is +6.10, front of main deck is -6.10, curved steps reach -11.21)
    cy = 0.0
    cz = mn.z  # ground base strictly at z = 0.000
    scale = args.scale
    xform = Matrix.Scale(scale, 4) @ Matrix.Translation((-cx, -cy, -cz))

    print(f"STAGE SOURCE BBOX: min={tuple(round(v,2) for v in mn)} max={tuple(round(v,2) for v in mx)}")
    print(f"STAGE OFFSET: ({-cx:.2f}, {-cy:.2f}, {-cz:.2f}) SCALE: {scale:.3f}")

    # Material -> bucket mapping (matching white_greenish_stage_01 exact Maya assignments)
    bucket_map = {
        "aiStandardSurface19": "Deck",     # glossy warm cream marble deck & curved steps
        "aiStandardSurface4":  "Walls",    # wing panels & arches (uses wing_normal/rough PBR)
        "aiStandardSurface9":  "Walls",
        "aiStandardSurface3":  "Curtains", # center drapes & moldings (uses center_normal/rough PBR)
        "aiStandardSurface6":  "Sage",     # exact Maya sage-eucalyptus [0.472, 0.629, 0.579]
        "aiStandardSurface7":  "Gold",     # exact Maya warm antique brass [0.608, 0.535, 0.405]
        "mat0":                "Gold",     # scrollwork [0.624, 0.569, 0.498]
        "standardSurface1":    "Sofa",     # royal bridal sofa
        "aiStandardSurface8":  "HeroArch", # exact Maya POLISHED 24K GOLD [0.933, 0.778, 0.414] metal=0.9!
        "LIGHT":               "Lights",   # warm sconce lights [1.0, 0.866, 0.529]
    }

    # Aggressive smart decimation targets per object category (1.76M tris -> ~45k tris)
    buckets = {}
    for o in mesh_objs:
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if o.name == "arch":
            decimate_object(o, 10500)
        elif o.name == "Sofa_G:Line115":
            decimate_object(o, 7000)
        elif o.name.startswith("Sofa_G:"):
            decimate_object(o, 450)
        elif o.name.startswith("JRO_Orn"):
            decimate_object(o, 260)
        elif o.name == "pCube85":
            decimate_object(o, 2400)
        elif o.name in ("abc1", "abc3", "abc6"):
            decimate_object(o, 650)
        elif tris > 1200:
            decimate_object(o, max(320, int(tris * 0.14)))

        mname = o.data.materials[0].name if o.data.materials and o.data.materials[0] else ""
        b = bucket_map.get(mname, "Walls")
        buckets.setdefault(b, []).append((o, xform))

    # Create clean Blender materials matching exact Maya material values
    defs = {
        "Deck":     ((0.88, 0.85, 0.80), 0.00, 0.16, 0.0, True),  # marble deck/steps
        "Walls":    ((0.86, 0.90, 0.84), 0.00, 0.45, 0.0, True),  # left2 wing PBR
        "Curtains": ((0.96, 0.93, 0.88), 0.00, 0.45, 0.0, True),  # center_mat PBR
        "Sage":     ((0.376, 0.106, 0.145), 0.04, 0.62, 0.0, False), # burgundy curtains #601b25
        "Gold":     ((0.76, 0.65, 0.46), 0.68, 0.22, 0.0, False),   # antique champagne brass
        "Sofa":     ((0.97, 0.94, 0.89), 0.00, 0.52, 0.0, True),    # ivory bridal sofa
        "HeroArch": ((0.933, 0.778, 0.414), 0.90, 0.155, 0.0, False), # exact Maya 24k gold filigree arch!
        "Lights":   ((1.00, 0.866, 0.529), 0.00, 0.20, 3.2, False),
    }

    created = []
    total_tris = 0
    for bname, (rgb, met, rgh, em, ao) in defs.items():
        items = buckets.get(bname, [])
        if not items:
            continue
        mat = make_mat(bname, rgb, metal=met, rough=rgh, emission=em, use_vcol=ao)
        ob = merge_bucket(bname, items, mat, rgb, bake_ao=ao)
        t = sum(len(p.vertices) - 2 for p in ob.data.polygons)
        total_tris += t
        print(f"  STAGE {bname:10s}: verts={len(ob.data.vertices):6d} tris={t:6d}")
        created.append(ob)

    print(f"TOTAL STAGE TRIS: {total_tris}")

    # Remove source objects
    for o in mesh_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o not in created:
            bpy.data.objects.remove(o, do_unlink=True)

    mn2, mx2 = world_bounds(created)
    print(f"FINAL STAGE BBOX: min={tuple(round(v,3) for v in mn2)} max={tuple(round(v,3) for v in mx2)} size={tuple(round(mx2[i]-mn2[i],3) for i in range(3))}")

    # Export slim mesh-only GLB (0 embedded textures -> strict connect-src 'self' CSP)
    glb_path = KERALA_PUB / "stage.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for ob in created:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = created[0]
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

    bpy.context.preferences.filepaths.save_version = 0
    blend_path = KERALA_SRC / "wedding_stage.blend"
    bpy.data.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    print(f"SAVED BLEND: {blend_path}")

    if args.preview:
        s = bpy.context.scene
        s.render.engine = "BLENDER_EEVEE"
        s.render.resolution_x = 1200
        s.render.resolution_y = 675
        s.world = bpy.data.worlds.new("W")
        s.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.14, 0.14, 0.12, 1)
        s.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.25
        k = bpy.data.lights.new("K", "SUN")
        k.energy = 3.2
        k.color = (1.0, 0.90, 0.74)
        ko = bpy.data.objects.new("K", k)
        s.collection.objects.link(ko)
        ko.rotation_euler = (0.75, 0.25, -0.45)
        center = (mn2 + mx2) * 0.5
        cd = bpy.data.cameras.new("C")
        cd.lens = 35
        co = bpy.data.objects.new("C", cd)
        s.collection.objects.link(co)
        s.camera = co
        co.location = (center.x, mn2.y - 11.5, center.z + 0.8)
        co.rotation_euler = (center - co.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = args.preview
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED PREVIEW: {args.preview}")


if __name__ == "__main__":
    main()
