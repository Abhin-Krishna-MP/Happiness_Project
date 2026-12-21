"""Run Blender in background with butterfly_free.blend open, autoexec disabled,
and this script after --python. Pass the Travis Davids zip path after --.
Requires ImageMagick. The original files are read only.
"""
import bpy
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

out = Path(__file__).resolve().parents[4] / "public/journey/kerala"
pack = Path(sys.argv[sys.argv.index("--") + 1])
with TemporaryDirectory() as folder, ZipFile(pack) as archive:
    tmp = Path(folder)
    for name in ("wing_albedo.jpg", "wing_alpha.jpg"):
        (tmp / name).write_bytes(bpy.data.images[name].packed_file.data)
    blue = next(name for name in archive.namelist() if name.endswith(".png") and "PNG_COLOR_OPACITY" in name)
    (tmp / "blue.png").write_bytes(archive.read(blue))
    subprocess.run(["convert", tmp / "wing_albedo.jpg", tmp / "wing_alpha.jpg",
                    "-compose", "CopyOpacity", "-composite", "-resize", "384x384",
                    "-quality", "91", out / "monarch.webp"], check=True)
    subprocess.run(["convert", tmp / "blue.png", "-resize", "384x512", "-quality", "92",
                    out / "morpho.webp"], check=True)

# Use the detailed body, legs and antennae from the Blender source for both species.
# The hinge is the point where a wing meets the thorax. Normalize to a 1 m wingspan.
scene = bpy.context.scene
bpy.ops.object.select_all(action="DESELECT")
body = scene.objects["body"]
for obj in (body, scene.objects["legs"]):
    obj.select_set(True)
    obj.parent = None
    obj.modifiers.clear()
    obj.data.materials.clear()
    for v in obj.data.vertices:
        v.co.z -= .85838
        v.co /= 7.574625
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = "Thorax"
for poly in body.data.polygons:
    poly.use_smooth = True
bpy.ops.export_scene.gltf(filepath=str(out / "butterfly.glb"), export_format="GLB",
                         use_selection=True, export_materials="NONE", export_texcoords=False,
                         export_animations=False, export_skins=False)
