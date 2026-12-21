"""Extract, color-bake, optimize, and export the WHITE flower pot arrangement (fl1123-15..53)
from model+123.zip (FL123 FBX.FBX) into:
  - assets/journey/source/kerala/white_flower_pot.blend
  - public/journey/kerala/flower_pot.glb
  - Optional preview render when FLOWER_POT_PREVIEW is set.

Run headless with Blender 5.3+:
  /snap/bin/blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/build_flower_pot.py
"""
import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[4]
SRC_DIR = ROOT / "assets" / "journey" / "source" / "kerala"
PUB_DIR = ROOT / "public" / "journey" / "kerala"
FBX_PATH = Path(os.environ.get(
    "FL123_FBX",
    "/home/abhin-krishna-m-p/.gemini/antigravity/brain/ba44e381-df40-4315-8540-27feedcf6ab6/scratch/model123_extract/FL123 FBX.FBX",
))

TARGET_HEIGHT = 0.78  # Graceful wedding aisle floral arrangement (slightly taller than 0.53 m lanterns)


def classify_material(mat, img_cache):
    """Classify each FL123 material into (role, linear_rgb) using linked diffuse image pixels."""
    if mat is None:
        return "WhitePetals", (0.94, 0.91, 0.84)
    mname = mat.name.lower()
    rgb = None
    img_name = ""
    if mat.use_nodes:
        bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf:
            bc = bsdf.inputs["Base Color"]
            if bc.is_linked and bc.links[0].from_node.type == "TEX_IMAGE" and bc.links[0].from_node.image:
                im = bc.links[0].from_node.image
                img_name = Path(im.filepath or im.name).name.lower()
                if im.name not in img_cache:
                    try:
                        px = im.pixels[:]
                        step = max(1, len(px) // 2048) * 4
                        rs = px[0::step]
                        gs = px[1::step]
                        bs = px[2::step]
                        img_cache[im.name] = (
                            sum(rs) / len(rs),
                            sum(gs) / len(gs),
                            sum(bs) / len(bs),
                        )
                    except Exception:
                        img_cache[im.name] = (0.9, 0.88, 0.82)
                rgb = img_cache[im.name]
            else:
                v = bc.default_value
                rgb = (float(v[0]), float(v[1]), float(v[2]))

    if rgb is None:
        rgb = (0.92, 0.90, 0.85)

    r, g, b = rgb
    # Detect explicit stem/bark/branch/vase/greenery vs white/cream/soft-blush floral petals
    if "vase" in mname or "vase" in img_name or "pot" in mname or "ceramic" in mname:
        return "Vase", (0.92, 0.89, 0.84)
    if any(k in img_name for k in ("stem", "bark", "branch")) or "stem" in mname:
        return "Stems", (max(0.10, r * 0.85), max(0.14, g * 0.95), max(0.06, b * 0.75))
    if any(k in img_name for k in ("leaf", "leave", "sepal")):
        return "Greenery", (max(0.12, r * 0.88), max(0.22, g * 1.05), max(0.06, b * 0.78))
    if any(k in img_name for k in ("pollen",)):
        return "WhitePetals", (0.92, 0.82, 0.50)
    if any(k in img_name for k in ("pink",)) or "peonies" in mname:
        # Soften the pale blush peony into creamy ivory-white to match user's "white flowers" request!
        return "WhitePetals", (0.98, 0.94, 0.89)
    # Detect greenish hydrangea / buds vs pure white blooms
    if g > r * 1.04 and b < g * 0.72:
        return "Greenery", (r * 0.92, g * 1.02, b * 0.86)
    # White / cream flowers (lisianthus, hydrangea, dahlia, orchid, bright yellow-white peony)
    if r > 0.65 and g > 0.60:
        return "WhitePetals", (min(1.0, r * 1.02), min(1.0, g * 1.01), min(1.0, max(0.76, b * 1.04)))
    if g > r and g > b:
        return "Greenery", (r, g, b)
    return "Vase", (max(0.78, r), max(0.75, g), max(0.70, b))


def make_vc_mat(name, roughness=0.58, metallic=0.0, emission=0.22):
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
    bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(FBX_PATH))

    # Select only the LEFT arrangement (fl1123-15..53), which is the white flowers pot!
    white_objs = [
        o for o in bpy.data.objects
        if o.type == "MESH" and o.name.startswith("fl1123-")
        and int(o.name.split("-")[1]) >= 15
    ]
    print(f"SELECTED WHITE POT OBJECTS: {len(white_objs)}")

    img_cache = {}
    role_mats = {}
    for o in white_objs:
        for m in o.data.materials:
            if m and m.name not in role_mats:
                role_mats[m.name] = classify_material(m, img_cache)

    # Compute combined world bounding box for centering & grounding at origin
    minx = miny = minz = 1e9
    maxx = maxy = maxz = -1e9
    for o in white_objs:
        mw = o.matrix_world
        for v in o.data.vertices:
            p = mw @ v.co
            if p.x < minx: minx = p.x
            if p.x > maxx: maxx = p.x
            if p.y < miny: miny = p.y
            if p.y > maxy: maxy = p.y
            if p.z < minz: minz = p.z
            if p.z > maxz: maxz = p.z

    cx = (minx + maxx) * 0.5
    cy = (miny + maxy) * 0.5
    # Visual center shifted slightly toward the vase base (fl1123-15) so pot sits squarely on aisle spot!
    vase_obj = bpy.data.objects.get("fl1123-15")
    if vase_obj:
        vs = [vase_obj.matrix_world @ v.co for v in vase_obj.data.vertices if (vase_obj.matrix_world @ v.co).z < minz + 0.14]
        if vs:
            cx = sum(p.x for p in vs) / len(vs)
            cy = sum(p.y for p in vs) / len(vs)
    raw_h = max(0.01, maxz - minz)
    scale = TARGET_HEIGHT / raw_h
    print(f"RAW BOUNDS: h={raw_h:.3f}m center=({cx:.3f},{cy:.3f}) minz={minz:.3f} scale={scale:.3f}")

    # Collect polygons into 4 separate BMesh role buckets with vertex colors baked from real textures
    buckets = {
        "Vase": bmesh.new(),
        "WhitePetals": bmesh.new(),
        "Greenery": bmesh.new(),
        "Stems": bmesh.new(),
    }
    col_layers = {k: bm.loops.layers.color.new("Color") for k, bm in buckets.items()}

    for o in white_objs:
        mw = o.matrix_world
        mats = o.data.materials
        verts = o.data.vertices
        polys = o.data.polygons
        # Group vertex creation per role within each object
        role_vmap = {}
        for poly in polys:
            m = mats[poly.material_index] if poly.material_index < len(mats) else None
            role, base_rgb = role_mats.get(m.name, ("WhitePetals", (0.95, 0.92, 0.86))) if m else ("WhitePetals", (0.95, 0.92, 0.86))
            # Check if low pot/vase geometry without texture inside fl1123-15
            bm = buckets[role]
            cl = col_layers[role]
            vmap = role_vmap.setdefault(role, {})
            face_verts = []
            for vi in poly.vertices:
                bv = vmap.get(vi)
                if bv is None:
                    wp = mw @ verts[vi].co
                    np_pos = Vector(((wp.x - cx) * scale, (wp.y - cy) * scale, (wp.z - minz) * scale))
                    bv = bm.verts.new(np_pos)
                    vmap[vi] = bv
                face_verts.append(bv)
            try:
                f = bm.faces.new(face_verts)
                f.smooth = True
                # Soft vertical AO so lower tucked petals/leaves read richly under warm lantern glow!
                h_norm = max(0.0, min(1.0, (face_verts[0].co.z) / TARGET_HEIGHT))
                ao = 0.72 + 0.30 * (h_norm ** 0.7)
                c = (min(1.0, base_rgb[0] * ao), min(1.0, base_rgb[1] * ao), min(1.0, base_rgb[2] * ao), 1.0)
                for lp in f.loops:
                    lp[cl] = c
            except ValueError:
                pass

    # If the vase bucket is small or merged into stems, add a crisp sculpted white fluted ceramic urn base
    # only if the imported vase bottom is missing — check vertex count first!
    print("RAW BUCKETS:", {k: len(bm.faces) for k, bm in buckets.items()})

    # Remove all imported objects before building clean export objects
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)

    col = bpy.data.collections.new("WhiteFlowerPot")
    bpy.context.scene.collection.children.link(col)

    # Smart per-role decimation targets (crisp silky petals, lean ceramic vase)
    ratios = {
        "Vase": 0.16,
        "WhitePetals": 0.045,
        "Greenery": 0.055,
        "Stems": 0.06,
    }
    mat_specs = {
        "Vase": make_vc_mat("Pot_Vase", roughness=0.40, metallic=0.04, emission=0.18),
        "WhitePetals": make_vc_mat("Pot_WhitePetals", roughness=0.52, metallic=0.0, emission=0.28),
        "Greenery": make_vc_mat("Pot_Greenery", roughness=0.68, metallic=0.0, emission=0.22),
        "Stems": make_vc_mat("Pot_Stems", roughness=0.78, metallic=0.0, emission=0.16),
    }

    objs = []
    for role, bm in buckets.items():
        if not len(bm.faces):
            bm.free()
            continue
        mesh = bpy.data.meshes.new(role)
        bm.to_mesh(mesh)
        bm.free()
        mesh.color_attributes.active_color = mesh.color_attributes["Color"]
        mesh.color_attributes.render_color_index = 0
        for p in mesh.polygons:
            p.use_smooth = True
        obj = bpy.data.objects.new(role, mesh)
        obj.data.materials.append(mat_specs[role])
        col.objects.link(obj)

        # Decimate heavy floral geometry down to web-ready real-time count
        raw_tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        target_ratio = ratios[role]
        if raw_tris > 1500 and target_ratio < 0.99:
            mod = obj.modifiers.new("Decimate", "DECIMATE")
            mod.ratio = max(0.015, min(1.0, target_ratio))
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        print(f"ROLE {role:12s}: raw_tris={raw_tris:7d} -> opt_tris={tris:6d}")
        objs.append(obj)

    # Check if we have a solid bottom pot/urn; add a classic matte ivory ceramic pot wrapping bottom if Vase is empty
    has_vase = any(o.name == "Vase" and len(o.data.polygons) > 30 for o in objs)
    if not has_vase:
        print("Adding matching matte ivory fluted ceramic pedestal pot at base...")
        bm_pot = bmesh.new()
        cl = bm_pot.loops.layers.color.new("Color")
        profile = [
            (0.000, 0.115, 0.86),
            (0.025, 0.125, 0.90),
            (0.055, 0.088, 0.84),
            (0.115, 0.105, 0.92),
            (0.185, 0.158, 0.98),
            (0.245, 0.172, 1.00),
            (0.270, 0.185, 1.00),
            (0.285, 0.168, 0.92),
            (0.265, 0.148, 0.65),
        ]
        sides = 24
        rings = []
        for hz, rad, shade in profile:
            ring = [bm_pot.verts.new(Vector((math.cos(2 * math.pi * s / sides) * rad, math.sin(2 * math.pi * s / sides) * rad, hz))) for s in range(sides)]
            rings.append((ring, shade))
        for j in range(len(rings) - 1):
            r0, s0 = rings[j]
            r1, s1 = rings[j + 1]
            for s in range(sides):
                sn = (s + 1) % sides
                f = bm_pot.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.smooth = True
                for lp, sh in zip(f.loops, (s0, s0, s1, s1)):
                    lp[cl] = (min(1.0, 0.95 * sh), min(1.0, 0.91 * sh), min(1.0, 0.83 * sh), 1.0)
        # Bottom cap
        fbot = bm_pot.faces.new(list(reversed(rings[0][0])))
        for lp in fbot.loops:
            lp[cl] = (0.72, 0.68, 0.62, 1.0)
        m_pot = bpy.data.meshes.new("Vase")
        bm_pot.to_mesh(m_pot)
        bm_pot.free()
        m_pot.color_attributes.active_color = m_pot.color_attributes["Color"]
        m_pot.color_attributes.render_color_index = 0
        o_pot = bpy.data.objects.new("Vase", m_pot)
        o_pot.data.materials.append(mat_specs["Vase"])
        col.objects.link(o_pot)
        objs.append(o_pot)

    blend_path = SRC_DIR / "white_flower_pot.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"SAVED BLEND: {blend_path}")

    glb_path = PUB_DIR / "flower_pot.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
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

    preview = os.environ.get("FLOWER_POT_PREVIEW")
    if preview:
        scene = bpy.context.scene
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 900
        scene.render.resolution_y = 900
        scene.render.image_settings.file_format = "PNG"
        scene.eevee.taa_render_samples = 16
        ld = bpy.data.lights.new("Key", "AREA")
        ld.energy = 120.0
        ld.size = 1.6
        lo = bpy.data.objects.new("Key", ld)
        lo.location = (1.4, -1.8, 1.6)
        lo.rotation_euler = (Vector((0, 0, 0.42)) - lo.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)
        cd = bpy.data.cameras.new("Cam")
        cd.lens = 55
        co = bpy.data.objects.new("Cam", cd)
        co.location = (0.0, -1.65, 0.52)
        co.rotation_euler = (Vector((0, 0, 0.40)) - co.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(co)
        scene.camera = co
        scene.render.filepath = preview
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED PREVIEW: {preview}")


if __name__ == "__main__":
    main()
