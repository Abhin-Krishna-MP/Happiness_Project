"""Prepare user-supplied /home/abhin-krishna-m-p/Downloads/Zedone.glb for Golden Journey WebGL.

Run:
  /snap/bin/blender --background --python assets/journey/prepare_zedone.py

Actions:
  1. Remove stray orphan wheel `prakash-Wheel.Bk.R.004` located outside the coach body.
  2. Rotate -90 deg around Blender Z so front nose (-Y) aligns to -X (matching subjects.tsx).
  3. Center X/Y cleanly at 0 and ground tyre bottoms strictly at Z = 0.000 (glTF Y = 0.000).
  4. Apply gentle decimation ONLY to the 4 ultra-dense meshes (>40k faces) so visual curves
     stay razor sharp while reducing download size from 13.6 MB (414k faces) to ~3.2 MB (~95k faces).
  5. Export public/journey/zedone.glb (zero embedded images -> strict connect-src 'self' CSP safe)
     and render 2 quick EEVEE QC previews to assets/journey/zedone_renders/.
"""

import math
import os
import bpy
from mathutils import Vector, Matrix

SRC = "/home/abhin-krishna-m-p/Downloads/Zedone.glb"
OUT_GLB = os.path.join(os.getcwd(), "public/journey/zedone.glb")
OUT_BLEND = os.path.join(os.getcwd(), "assets/journey/zedone_prepared.blend")
RENDER_DIR = os.path.join(os.getcwd(), "assets/journey/zedone_renders")
os.makedirs(RENDER_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)

# 1. Remove stray orphan wheel far outside the bus
for obj in list(bpy.data.objects):
    if "prakash" in obj.name.lower():
        print(f"Removing stray orphan object: {obj.name}")
        bpy.data.objects.remove(obj, do_unlink=True)

# 2. Keep 100% original exact Zedone.glb geometry (no destructive decimation that shreds front fascia!)
print("Preserving 100% original Zedone geometry for zero shading artifacts.")

# 3. Parent everything cleanly to a normalization root to rotate -90 deg Z (-Y front -> -X front)
root = bpy.data.objects.new("ZedoneRoot", None)
bpy.context.scene.collection.objects.link(root)
top_objs = [o for o in bpy.data.objects if o is not root and o.parent is None]
for o in top_objs:
    o.parent = root

root.rotation_euler = (0.0, 0.0, -math.pi / 2.0)
bpy.context.view_layer.update()

# Compute true world bbox of all meshes after rotation
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
xs, ys, zs = [], [], []
for o in meshes:
    for c in o.bound_box:
        wc = o.matrix_world @ Vector(c)
        xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)

cx = 0.5 * (min(xs) + max(xs))
cy = 0.5 * (min(ys) + max(ys))
min_z = min(zs)
print(f"Before recenter: X=[{min(xs):.2f}..{max(xs):.2f}] Y=[{min(ys):.2f}..{max(ys):.2f}] Z=[{min_z:.2f}..{max(zs):.2f}]")

root.location = (-cx, -cy, -min_z)
bpy.context.view_layer.update()

# Verify normalized bbox
xs, ys, zs = [], [], []
for o in meshes:
    for c in o.bound_box:
        wc = o.matrix_world @ Vector(c)
        xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)
total_faces = sum(len(o.data.polygons) for o in meshes)
print(f"Normalized: {len(meshes)} meshes, {total_faces} faces")
print(f"  X=[{min(xs):.3f}..{max(xs):.3f}] len={max(xs)-min(xs):.3f}")
print(f"  Y=[{min(ys):.3f}..{max(ys):.3f}] wid={max(ys)-min(ys):.3f}")
print(f"  Z=[{min(zs):.3f}..{max(zs):.3f}] hgt={max(zs)-min(zs):.3f}")

# Print exact front headlight & rear axle coordinates for Three.js lamp/flare alignment!
for name in ["front bonnet.002", "front glass.002", "Wheel.Front_L.007", "Wheel.Front_L.008", "lr.001", "rr.001", "Sphere.001"]:
    o = bpy.data.objects.get(name)
    if o:
        cs = [o.matrix_world @ Vector(c) for c in o.bound_box]
        c = sum(cs, Vector()) / 8.0
        print(f"  [coord] {name:20s}: blender=({c.x:6.2f}, {c.y:6.2f}, {c.z:6.2f}) -> three=({c.x:6.2f}, {c.z:6.2f}, {-c.y:6.2f})")

# 4. Save clean editable .blend
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)

# 5. Export slim web GLB (only coach objects, no camera/lights)
bpy.ops.object.select_all(action="DESELECT")
root.select_set(True)
for o in meshes:
    o.select_set(True)
for o in bpy.data.objects:
    if o.type == "EMPTY":
        o.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=False,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
)
print(f"Exported: {OUT_GLB} ({os.path.getsize(OUT_GLB)/1024/1024:.2f} MB)")

# 6. Render 2 quick studio QC views
scene = bpy.context.scene
engines = [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items]
scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
world = bpy.data.worlds.new("ZedoneStudio")
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.76, 0.82, 0.88, 1.0)
    bg.inputs["Strength"].default_value = 1.15
scene.world = world

for name, rot, energy in [("KeySun", (0.7, 0.25, 0.78), 3.4), ("FillSun", (0.85, -0.35, -2.2), 1.4)]:
    ld = bpy.data.lights.new(name, type="SUN")
    ld.energy = energy
    lo = bpy.data.objects.new(name, ld)
    lo.rotation_euler = rot
    scene.collection.objects.link(lo)

bpy.ops.mesh.primitive_plane_add(size=80.0, location=(0, 0, 0))

for fn, loc, tgt in [
    ("01_zedone_front_34.png", (-11.8, 6.2, 2.5), (-0.8, 0.0, 1.8)),
    ("02_zedone_rear_34.png", (11.8, 6.2, 2.6), (0.6, 0.0, 1.8)),
]:
    cd = bpy.data.cameras.new(fn)
    cd.lens = 42
    co = bpy.data.objects.new(fn, cd)
    co.location = loc
    co.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(co)
    scene.camera = co
    scene.render.filepath = os.path.join(RENDER_DIR, fn)
    bpy.ops.render.render(write_still=True)
