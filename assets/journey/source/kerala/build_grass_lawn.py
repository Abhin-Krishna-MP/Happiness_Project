"""Build lush manicured 3D grass lawn clump GLB and scatter layout from 24-grass.rar (Grass.blend).

Run headless with Blender 5.3+:
  blender -b --factory-startup --python-exit-code 1 \
    /path/to/Grass.blend \
    --python assets/journey/source/kerala/build_grass_lawn.py

Outputs:
  - public/journey/kerala/grass_clump.glb (1 merged tuft prototype built from grass1..grass4)
  - public/journey/kerala/grass_lawn.json (natural jittered placements avoiding tables & stage)
"""
import json
import math
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
KERALA_PUB = ROOT / "public" / "journey" / "kerala"


def extract_blade_verts(obj, target_height):
    """Extract a clean upright blade mesh from Grass.blend object (originally lying flat along +Y)."""
    pts = [v.co.copy() for v in obj.data.vertices]
    # In Grass.blend: blade length runs along Y, thickness across X, slight curve in Z.
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    cx = (min(xs) + max(xs)) * 0.5
    ymin = min(ys)
    ymax = max(ys)
    ylen = max(0.01, ymax - ymin)
    scale = target_height / ylen

    verts = []
    uvs = []
    for p in pts:
        # Map length (Y) -> height (Z), keep width (X), curve (Z) -> forward bend (Y)
        t = (p.y - ymin) / ylen
        nx = (p.x - cx) * scale * 2.1  # slight width fullness for real-time visibility
        ny = (p.z - min(zs)) * scale * 1.15 + 0.045 * target_height * (t * t)
        nz = (p.y - ymin) * scale
        # Slight horizontal normalization for clean blade texture UV
        u = 0.08 + 0.84 * max(0.0, min(1.0, (p.x - min(xs)) / max(1e-4, max(xs) - min(xs))))
        verts.append(Vector((nx, ny, nz)))
        uvs.append((u, max(0.0, min(1.0, t))))
    faces = [list(poly.vertices) for poly in obj.data.polygons]
    return verts, uvs, faces


def main():
    rng = random.Random(2401)
    # Grab the 4 real sculpted grass blades from Grass.blend
    sources = [bpy.data.objects[name] for name in ("grass1", "grass2", "grass3", "grass4")]
    blade_protos = [extract_blade_verts(o, 1.0) for o in sources]

    # Build a natural lush manicured lawn tuft (16 varied blades fanned out at natural tilt/heights)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    col_layer = bm.loops.layers.color.new("Color")

    num_blades = 18
    for i in range(num_blades):
        verts, uvs, faces = blade_protos[i % len(blade_protos)]
        ang = i * 2.39996 + rng.uniform(-0.22, 0.22)  # golden angle spread
        rad = math.sqrt((i + 0.5) / num_blades) * 0.24
        bx = math.cos(ang) * rad
        bz = math.sin(ang) * rad
        h = rng.uniform(0.085, 0.165)  # manicured wedding lawn height (8.5–16.5 cm)
        w = rng.uniform(0.85, 1.25)
        tilt = rng.uniform(0.18, 0.62)  # outward natural droop
        rot = Euler((tilt, 0.0, ang + math.pi * 0.5), "XYZ").to_matrix().to_4x4()
        xform = Matrix.Translation((bx, bz, -0.008)) @ rot @ Matrix.Diagonal((w * h, h, h, 1.0))

        # Slight per-blade natural hue/brightness variation (warmer sunlit tips, shaded roots)
        blade_tint = rng.uniform(0.76, 1.18)
        g_shift = rng.uniform(0.92, 1.08)

        bverts = [bm.verts.new(xform @ v) for v in verts]
        for face in faces:
            try:
                f = bm.faces.new([bverts[vi] for vi in face])
                f.smooth = True
            except ValueError:
                continue
            for loop, vi in zip(f.loops, face):
                t = uvs[vi][1]
                # Root-to-tip ambient occlusion + natural tip highlight
                root_ao = 0.42 + 0.68 * (t ** 0.75)
                loop[uv_layer].uv = uvs[vi]
                loop[col_layer] = (
                    min(1.0, 0.78 * blade_tint * root_ao),
                    min(1.0, 0.96 * blade_tint * g_shift * root_ao),
                    min(1.0, 0.56 * blade_tint * root_ao),
                    1.0,
                )

    mesh = bpy.data.meshes.new("GrassClump")
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color = mesh.color_attributes["Color"]
    mesh.color_attributes.render_color_index = 0

    clump = bpy.data.objects.new("GrassClump", mesh)
    for o in list(bpy.data.objects):
        if o != clump:
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.collection.objects.link(clump)

    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    print(f"GRASS CLUMP: verts={len(mesh.vertices)} tris={tris}")

    glb_path = KERALA_PUB / "grass_clump.glb"
    bpy.ops.object.select_all(action="DESELECT")
    clump.select_set(True)
    bpy.context.view_layer.objects.active = clump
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

    # Generate lush natural scatter across the entire event floor (x in [-14.0, 19.5], d in [-1.5, 27.5])
    # Read exact banquet & stage coordinates from reception.json so zero blades poke through furniture or marble!
    plan = json.loads((KERALA_PUB / "reception.json").read_text())
    tables = plan["placements"]["Banquet"]
    stage = plan.get("stage", [2.4, 24.4, -0.02, -0.07, 1.0])
    sx, sd = stage[0], stage[1]

    rows = []
    # Dense coverage across the whole event floor, tapering slightly outside the tent/stage perimeter.
    step = 0.44
    d = -1.5
    while d <= 27.5:
        x = -14.0
        while x <= 19.5:
            px = x + rng.uniform(-0.18, 0.18)
            pd = d + rng.uniform(-0.18, 0.18)
            # Exclude floor-length tablecloths (r < 0.96)
            if any(math.hypot(px - bx, pd - bd) < 0.96 for bx, bd, *_ in tables):
                x += step
                continue
            # Exclude red carpet & inner lantern aisle starting where lanterns begin (d in [6.08, 20.9], width 3.52 m + blade margin)
            aisle_x = 0.83 + 0.07 * pd
            if 6.08 < pd < 20.9 and abs(px - aisle_x) < 2.06:
                x += step
                continue
            # Exclude stage deck (front edge d ≈ sd - 2.07) and curved center steps (front edge d ≈ sd - 3.81)
            lx = px - sx
            ld = pd - sd
            if ld > -2.15 and abs(lx) < 6.35:
                x += step
                continue
            if ld > -3.90 and abs(lx) < 3.85:
                x += step
                continue
            # Slightly lighter density far past the seating/tent perimeter to keep instance count lean.
            outer = px < -8.5 or px > 10.5 or pd > 24.5
            if outer and rng.random() < 0.42:
                x += step
                continue
            if not outer and pd > 17.5 and rng.random() < 0.25:
                x += step
                continue
            rot = round(rng.uniform(0.0, 2.0 * math.pi), 3)
            sc = round(rng.uniform(0.88, 1.32), 3)
            rows.append([round(px, 3), round(pd, 3), rot, sc])
            x += step
        d += step

    out_json = KERALA_PUB / "grass_lawn.json"
    out_json.write_text(json.dumps(rows, separators=(",", ":")))
    print(f"SAVED SCATTER: {out_json} ({len(rows)} clumps, {out_json.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
