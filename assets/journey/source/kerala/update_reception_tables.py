"""Surgically replace the old banquet table centerpiece stand, candles, and table flames
in public/journey/kerala/reception.glb and public/journey/kerala/reception.json.

Run after centerpiece.py:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/update_reception_tables.py
"""
import json
import math
from pathlib import Path

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[4]
KERALA_SRC = ROOT / "assets" / "journey" / "source" / "kerala"
KERALA_PUB = ROOT / "public" / "journey" / "kerala"

TABLETOP_Z = 0.789


def remove_connected_components(obj, should_remove_fn, label):
    """Remove entire connected components matching should_remove_fn(verts_world)."""
    mw = obj.matrix_world
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    visited = set()
    to_delete_verts = []
    removed_comps = 0
    total_comps = 0
    for v in bm.verts:
        if v.index in visited:
            continue
        total_comps += 1
        stack = [v]
        comp = []
        visited.add(v.index)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for e in cur.link_edges:
                nxt = e.other_vert(cur)
                if nxt.index not in visited:
                    visited.add(nxt.index)
                    stack.append(nxt)
        pts = [mw @ c.co for c in comp]
        if should_remove_fn(pts):
            to_delete_verts.extend(comp)
            removed_comps += 1
    if to_delete_verts:
        bmesh.ops.delete(bm, geom=to_delete_verts, context="VERTS")
        bm.to_mesh(obj.data)
        obj.data.update()
    bm.free()
    print(f"[{label}] components: total={total_comps}, removed={removed_comps}, kept={total_comps - removed_comps}")
    return removed_comps


def main():
    meta_path = KERALA_SRC / "centerpiece_meta.json"
    meta = json.loads(meta_path.read_text())
    flames_local = meta["flames"]  # [[fx, fy, fz, radius], ...]

    glb_path = KERALA_PUB / "reception.glb"
    json_path = KERALA_PUB / "reception.json"

    # Load JSON first and remember original banquet placements
    plan = json.loads(json_path.read_text())
    banquets = plan["placements"]["Banquet"]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    # Apply transforms onto mesh data cleanly so exported geometry is unquantized metres
    # and keeps exact named parent Empty nodes matching assembleGarden() in subjects.tsx.
    # Remember: glTF importer creates Empty parent -> Mesh child with vertex color 'Color'.
    def is_old_table_prop(pts):
        rmax = max(math.hypot(p.x, p.y) for p in pts)
        zmin = min(p.z for p in pts)
        zmax = max(p.z for p in pts)
        # Old 8 candles: rmax < 0.42, z in [0.785, 0.99]
        # Old brass pedestal stand: rmax < 0.25, z in [0.785, 1.55]
        is_candle = rmax < 0.42 and zmin > 0.78 and zmax < 1.00 and len(pts) <= 24
        is_stand = rmax < 0.25 and zmin > 0.78 and zmax > 1.35 and len(pts) <= 80
        return is_candle or is_stand

    def is_old_table_flame(pts):
        cz = sum(p.z for p in pts) / len(pts)
        # All 64 old table candle flames sit right at z = 1.000; other lights are at 0.56, 0.92, 1.28, >= 2.0
        return abs(cz - 1.0) < 0.04

    banq_obj = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent and o.parent.name == "Banquet")
    fire_obj = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent and o.parent.name == "Firelight")

    remove_connected_components(banq_obj, is_old_table_prop, "Banquet")
    remove_connected_components(fire_obj, is_old_table_flame, "Firelight")

    # Ensure every mesh keeps active vertex color attribute for export
    export_objs = []
    for o in bpy.data.objects:
        if o.type == "MESH":
            # Make sure Color attribute is active & renderable
            if o.data.color_attributes:
                o.data.color_attributes.active_color = o.data.color_attributes[0]
                o.data.color_attributes.render_color_index = 0
            # Keep only vertex colors + UVs for Lawn; avoid stray mats breaking export
            o.data.materials.clear()
            export_objs.append(o)
        elif o.type == "EMPTY":
            export_objs.append(o)

    bpy.ops.object.select_all(action="DESELECT")
    for o in export_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = export_objs[0]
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
    print(f"UPDATED GLB: {glb_path} ({glb_path.stat().st_size / 1024:.1f} KB)")

    # Update reception.json:
    # 1. Remove the 8 old table RoseSpray instances (h ≈ 1.64), keeping all 63 arch sprays
    old_sprays = plan["placements"]["RoseSpray"]
    new_sprays = [row for row in old_sprays if abs(row[2] - 1.64) > 0.02]
    print(f"[RoseSpray] kept {len(new_sprays)} / {len(old_sprays)} (removed {len(old_sprays) - len(new_sprays)} table sprays)")
    plan["placements"]["RoseSpray"] = new_sprays

    # 2. Replace the 64 old table candle glow lights (h ≈ 1.0, radius ≈ 0.019)
    #    with 8 × 3 = 24 lights at the exact rotated wick tips of the new taper candles
    old_lights = plan["lights"]
    kept_lights = [l for l in old_lights if not (abs(l[2] - 1.0) < 0.01 and abs(l[3] - 0.019) < 0.002)]
    print(f"[Lights] kept {len(kept_lights)} / {len(old_lights)} (removed {len(old_lights) - len(kept_lights)} old table lights)")

    new_table_lights = []
    centerpiece_rows = []
    for bx, bd, bh, bangle, bscale in banquets:
        ca = math.cos(bangle)
        sa = math.sin(bangle)
        # Rotate centerpiece slightly relative to aisle? No — keep exact table rotation so flames align
        centerpiece_rows.append([round(bx, 4), round(bd, 4), round(bh + TABLETOP_Z, 4), round(bangle, 4), 1])
        for fx, fy, fz, rad in flames_local:
            wx = bx + (fx * ca - fy * sa) * bscale
            wd = bd + (fx * sa + fy * ca) * bscale
            wh = bh + TABLETOP_Z + fz * bscale
            new_table_lights.append([round(wx, 4), round(wd, 4), round(wh, 4), rad])

    plan["lights"] = kept_lights + new_table_lights
    plan["centerpieces"] = centerpiece_rows
    print(f"[Lights] total after adding {len(new_table_lights)} new candle flames: {len(plan['lights'])}")
    print(f"[Centerpieces] added {len(centerpiece_rows)} table centerpiece placements")

    json_path.write_text(json.dumps(plan, separators=(",", ":")))
    print(f"UPDATED JSON: {json_path} ({json_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
