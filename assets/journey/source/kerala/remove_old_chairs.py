"""Remove old Chiavari chairs from Banquet in reception.glb and add white chair placements
to public/journey/kerala/reception.json.

Run after chair.py:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/remove_old_chairs.py
"""
import json
import math
from pathlib import Path

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[4]
KERALA_PUB = ROOT / "public" / "journey" / "kerala"

CHAIR_RADIUS = 1.29  # Front skirt hem clears floor-length linen cleanly; seat tucked naturally


def main():
    glb_path = KERALA_PUB / "reception.glb"
    json_path = KERALA_PUB / "reception.json"

    plan = json.loads(json_path.read_text())
    banquets = plan["placements"]["Banquet"]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    banq = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent and o.parent.name == "Banquet")
    mw = banq.matrix_world
    bm = bmesh.new()
    bm.from_mesh(banq.data)
    bm.verts.ensure_lookup_table()
    visited = set()
    to_delete = []
    removed = 0
    kept = 0
    for v in bm.verts:
        if v.index in visited:
            continue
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
        rmin = min(math.hypot(p.x, p.y) for p in pts)
        # All 8 old chairs lie entirely beyond r = 0.90 (tablecloth starts at r=0, plates/glasses end < 0.88)
        if rmin > 0.88:
            to_delete.extend(comp)
            removed += 1
        else:
            kept += 1

    if to_delete:
        bmesh.ops.delete(bm, geom=to_delete, context="VERTS")
        bm.to_mesh(banq.data)
        banq.data.update()
    bm.free()
    print(f"[Banquet chairs] removed={removed}, kept={kept}")

    export_objs = []
    for o in bpy.data.objects:
        if o.type == "MESH":
            if o.data.color_attributes:
                o.data.color_attributes.active_color = o.data.color_attributes[0]
                o.data.color_attributes.render_color_index = 0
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

    # Generate 8 × 8 = 64 white chair placements around each banquet table facing inward
    chairs = []
    for bx, bd, bh, bangle, bscale in banquets:
        for i in range(8):
            a = bangle + i * (math.pi / 4.0)
            cx = bx + math.cos(a) * CHAIR_RADIUS * bscale
            cd = bd + math.sin(a) * CHAIR_RADIUS * bscale
            chairs.append([round(cx, 4), round(cd, 4), round(bh, 4), round(a, 4), round(bscale, 4)])

    plan["chairs"] = chairs
    json_path.write_text(json.dumps(plan, separators=(",", ":")))
    print(f"[Chairs] wrote {len(chairs)} placements to {json_path}")


if __name__ == "__main__":
    main()
