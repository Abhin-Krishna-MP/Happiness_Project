import bpy,os
from pathlib import Path
s=bpy.context.scene
print('AUDIT',s.name,len(s.objects),s.camera.name,len([x for x in bpy.data.images if x.source=='FILE' and not x.packed_file]),len(bpy.data.node_groups))
print('GN',sum(i.is_instance for i in bpy.context.evaluated_depsgraph_get().object_instances),flush=True)
s.render.resolution_percentage=int(os.getenv('RES',65))
s.cycles.samples=int(os.getenv('SAMPLES',5))
s.render.image_settings.file_format='PNG'
for f in os.getenv('VIEWS','121 76').split():
 s.frame_set(int(f))
 s.render.filepath=str(Path('docs/qa/kerala/cycles-'+f+'.png').resolve())
 bpy.ops.render.render(write_still=True)
if os.getenv('CLOSEUP'):
 from mathutils import Vector
 s.frame_set(121)
 # Additional inspection camera only in the unsaved rendering session.
 lens=s.camera.copy()
 lens.data=s.camera.data.copy()
 lens.animation_data_clear();lens.data.animation_data_clear()
 s.collection.objects.link(lens)
 lens.location=(-4.6,44.4,-2.81)
 lens.rotation_euler=(Vector((-8.1,48.6,-2.98))-lens.location).to_track_quat('-Z','Y').to_euler()
 lens.data.lens=31
 s.camera=lens
 s.render.filepath=str(Path('docs/qa/kerala/verge-detail.png').resolve())
 bpy.ops.render.render(write_still=True)
