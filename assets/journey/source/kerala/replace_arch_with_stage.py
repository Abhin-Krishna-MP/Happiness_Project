"""Replace the old square floral garden arch in reception.glb / reception.json
with the new white-and-sage wedding stage placement.

Run after stage.py:
  blender -b --factory-startup --python-exit-code 1 \
    --python assets/journey/source/kerala/replace_arch_with_stage.py
"""
import json
from pathlib import Path

import bmesh
import bpy

ROOT = Path(__file__).resolve().parents[4]
KERALA_PUB = ROOT / "public" / "journey" / "kerala"

# Stage center aligned cleanly with the lantern aisle behind all 8 banquet tables:
# Back-left table outer edge d ≈ 21.6, back-right d ≈ 21.2.
# Stage scale 0.34: deck front ≈ d - 2.07, curved steps front ≈ d - 3.81, width ≈ 12.44 m.
STAGE_X = 2.40
STAGE_D = 24.40
STAGE_H = -0.02  # tucked slightly flush into the lawn surface with zero float gap
STAGE_ANGLE = -0.07  # gentle alignment with aisle angle (x = 0.83 + 0.07 * d)


def remove_components(obj, predicate, label):
    mw = obj.matrix_world
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    visited = set()
    to_del = []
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
        if predicate(pts):
            to_del.extend(comp)
            removed += 1
        else:
            kept += 1
    if to_del:
        bmesh.ops.delete(bm, geom=to_del, context="VERTS")
        bm.to_mesh(obj.data)
        obj.data.update()
    bm.free()
    print(f"[{label}] removed={removed}, kept={kept}")


def main():
    glb_path = KERALA_PUB / "reception.glb"
    json_path = KERALA_PUB / "reception.json"

    plan = json.loads(json_path.read_text())

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))

    # 1. Remove old garden arch beams/posts from Framework (d in [16.0, 20.5], x in [0.5, 5.2], z < 3.4)
    fw = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent and o.parent.name == "Framework")

    def is_old_arch_bar(pts):
        xs = [p.x for p in pts]
        ys = [p.y for p in pts]
        zs = [p.z for p in pts]
        return min(ys) > 15.8 and max(ys) < 20.6 and min(xs) > 0.5 and max(xs) < 5.2 and max(zs) < 3.4

    remove_components(fw, is_old_arch_bar, "Framework arch")

    # 2. Remove old arch fairy light bulbs from Firelight (matching garden.py radii 0.026 & 0.033 at d > 15.5)
    old_lights = plan["lights"]
    arch_light_coords = [
        (l[0], l[1], l[2])
        for l in old_lights
        if l[1] > 15.8 and l[2] < 3.45 and (abs(l[3] - 0.026) < 0.002 or abs(l[3] - 0.033) < 0.002)
    ]
    print(f"[Lights] found {len(arch_light_coords)} old arch light coordinates")

    fire = next(o for o in bpy.data.objects if o.type == "MESH" and o.parent and o.parent.name == "Firelight")

    def is_old_arch_bulb(pts):
        cx = sum(p.x for p in pts) / len(pts)
        cy = sum(p.y for p in pts) / len(pts)
        cz = sum(p.z for p in pts) / len(pts)
        return any(abs(cx - ax) < 0.06 and abs(cy - ay) < 0.06 and abs(cz - az) < 0.06 for ax, ay, az in arch_light_coords)

    remove_components(fire, is_old_arch_bulb, "Firelight arch bulbs")

    # Re-export reception.glb preserving exact transforms and vertex colors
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

    # Update reception.json
    removed_sprays = len(plan["placements"].get("RoseSpray", []))
    plan["placements"].pop("RoseSpray", None)
    print(f"[RoseSpray] removed {removed_sprays} arch floral sprays")

    kept_lights = [
        l for l in old_lights
        if not (l[1] > 15.8 and l[2] < 3.45 and (abs(l[3] - 0.026) < 0.002 or abs(l[3] - 0.033) < 0.002))
    ]
    print(f"[Lights] kept {len(kept_lights)} / {len(old_lights)}")
    plan["lights"] = kept_lights
    plan["stage"] = [STAGE_X, STAGE_D, STAGE_H, STAGE_ANGLE, 1.0]

    json_path.write_text(json.dumps(plan, separators=(",", ":")))
    print(f"[Stage] wrote placement {plan['stage']} to {json_path}")


if __name__ == "__main__":
    main()
