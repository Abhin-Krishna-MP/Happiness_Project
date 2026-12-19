"""Build the editable Golden Journey ribbon and its shape-key GLB.

Run with Blender in background mode from the repository root:
blender -b -t 2 -P assets/journey/build_ribbon.py
"""
import json
import math
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets" / "journey"
ROWS = 60
COLUMNS = 10
POSES = json.loads((SOURCE / "ribbon-poses.json").read_text())


def centerline(points, t):
    position = t * (len(points) - 1)
    index = min(int(position), len(points) - 2)
    f = position - index
    p1, p2 = points[index:index + 2]
    p0 = points[index - 1] if index else 2 * p1 - p2
    p3 = points[index + 2] if index + 2 < len(points) else 2 * p2 - p1
    return (2 * p1 + (p2 - p0) * f
            + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2
            + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3) / 2


def coordinates(pose, phase=0.0):
    points = [Vector(point) for point in pose["points"]]
    vertices = []
    for row in range(ROWS + 1):
        u = row / ROWS
        center = centerline(points, u)
        tangent = (centerline(points, min(1, u + 0.01)) - centerline(points, max(0, u - 0.01))).normalized()
        edge = Vector((-tangent.y, tangent.x, 0)).normalized()
        edge.rotate(Quaternion(tangent, math.sin(u * 8.2 - phase) * pose["twist"]))
        center.y += math.sin(phase + u * 11) * 0.011
        for col in range(COLUMNS + 1):
            v = col / COLUMNS * 2 - 1
            position = center + edge * pose["width"] * v * (0.54 + u * 0.46)
            position.z += math.cos(v * 5 + u * 8) * 0.026
            vertices.append(position)
    # Give the silk a continuous back face and sealed selvages.
    return vertices + [vertex - Vector((0, 0, 0.004)) for vertex in vertices]


def topology():
    stride = COLUMNS + 1
    count = (ROWS + 1) * stride
    front = [(a, a + stride, a + stride + 1, a + 1)
             for row in range(ROWS) for col in range(COLUMNS)
             for a in [row * stride + col]]
    back = [tuple(i + count for i in reversed(face)) for face in front]
    border = (list(range(stride)) + [row * stride + COLUMNS for row in range(1, ROWS + 1)]
              + list(range(count - 2, ROWS * stride - 1, -1))
              + [row * stride for row in range(ROWS - 1, 0, -1)])
    selvages = [(a, b, b + count, a + count) for a, b in zip(border, border[1:] + border[:1])]
    return front + back + selvages


def aim(obj, location):
    obj.rotation_euler = (Vector(location) - obj.location).to_track_quat("-Z", "Y").to_euler()


def softbox(scene, name, location, energy, size, color):
    light = bpy.data.lights.new(name, "AREA")
    light.energy, light.size, light.color = energy, size, color
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = location
    aim(obj, (0.7, 0, 0))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "The Golden Journey | Ribbon"
    mesh = bpy.data.meshes.new("Continuous satin with selvages")
    mesh.from_pydata(coordinates(POSES[0]), [], topology())
    mesh.validate()
    mesh.update()
    count = (ROWS + 1) * (COLUMNS + 1)
    uv = mesh.uv_layers.new(name="Woven silk")
    for loop in mesh.loops:
        row, col = divmod(loop.vertex_index % count, COLUMNS + 1)
        uv.data[loop.index].uv = (row / ROWS, col / COLUMNS)
    for face in mesh.polygons:
        face.use_smooth = True
    ribbon = bpy.data.objects.new("Golden ribbon", mesh)
    scene.collection.objects.link(ribbon)
    bpy.context.view_layer.objects.active = ribbon
    ribbon.select_set(True)

    material = bpy.data.materials.new("Champagne silk satin")
    material.diffuse_color = (0.77, 0.46, 0.19, 1)
    material.use_nodes = True
    principled = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    for socket, value in {
        "Base Color": (0.77, 0.46, 0.19, 1), "Metallic": 0.36, "Roughness": 0.28,
        "Anisotropic IOR Level": 0.58, "Sheen Weight": 0.36, "Sheen Roughness": 0.39,
        "Sheen Tint": (0.95, 0.73, 0.42, 1),
    }.items():
        if socket in principled.inputs:
            principled.inputs[socket].default_value = value
    ribbon.data.materials.append(material)

    ribbon.shape_key_add(name=POSES[0]["name"], from_mix=False)
    shapes = []
    for pose in POSES[1:] + [{**POSES[0], "name": "Opening silk breath"}]:
        key = ribbon.shape_key_add(name=pose["name"], from_mix=False)
        phase = math.pi if pose["name"] == "Opening silk breath" else 0
        for vert, position in zip(key.data, coordinates(pose, phase)):
            vert.co = position
        shapes.append(key)

    def key_frame(frame, active=-1):
        for index, shape in enumerate(shapes):
            shape.value = float(index == active)
            shape.keyframe_insert(data_path="value", frame=frame)

    key_frame(1)
    key_frame(37, len(shapes) - 1)
    key_frame(73)
    for index, pose in enumerate(POSES[1:]):
        frame = 73 + round(pose["at"] * 240)
        key_frame(frame, index)
        scene.timeline_markers.new(pose["name"], frame=frame)
    scene.timeline_markers.new("Opening idle loop", frame=1)
    scene.timeline_markers.new("Master timeline begins", frame=73)
    scene.frame_start, scene.frame_end = 1, 313
    scene.frame_set(1)

    camera = bpy.data.cameras.new("Editorial crop")
    camera.type, camera.ortho_scale = "ORTHO", 3.78
    obj = bpy.data.objects.new("Editorial crop", camera)
    scene.collection.objects.link(obj)
    obj.location = (0, 0, 5)
    aim(obj, (0, 0, 0))
    scene.camera = obj
    softbox(scene, "Amber key", (-1.4, 1.4, 2.4), 280, 1.5, (1, 0.78, 0.52))
    softbox(scene, "Ivory bounce", (0.3, -1.3, 1.4), 90, 2.2, (1, 0.94, 0.84))
    softbox(scene, "Palm-side rim", (1.8, 0.8, -1.0), 165, 1.0, (1, 0.87, 0.60))
    scene.world = bpy.data.worlds.new("Neutral studio")
    scene.world.color = (0.21, 0.21, 0.21)
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.fps = 24
    scene.render.film_transparent = True

    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE / "golden-ribbon.blend"), compress=True)
    bpy.ops.export_scene.gltf(filepath=str(SOURCE / "golden-ribbon.glb"), export_format="GLB",
                             use_selection=True, export_morph=True, export_animations=True)


if __name__ == "__main__":
    main()
