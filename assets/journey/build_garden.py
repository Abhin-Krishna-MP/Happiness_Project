"""Build the garden furniture and floral trellis in a clean background Blender session."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi
random.seed(23)
ROOT=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
meshdata={}
def mat(name,color,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    principled=m.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value=(*color,1)
    principled.inputs["Metallic"].default_value=metal
    principled.inputs["Roughness"].default_value=.48
    if name=="Flame":
        principled.inputs["Emission Color"].default_value=(1,.38,.02,1)
        principled.inputs["Emission Strength"].default_value=4
    m.diffuse_color=(*color,1)
    m.roughness=.42
    m.metallic=metal
    return m
wood=mat("Rosewood",(.17,.059,.012))
gold=mat("Brass",(.73,.37,.09),.66)
cream=mat("Ivory cotton",(.91,.71,.45))
china=mat("Porcelain",(1,.94,.8))
white=mat("Jasmine",(.96,.88,.57))
orange=mat("Marigold",(1,.275,.039))
leaf=mat("Myrtle",(.036,.107,.012))
flame=mat("Flame",(1,.62,.14))
def ring(base,axis,radius,n,material,taper=1,ripple=0):
    points,faces=meshdata.setdefault(material,([],[]))
    idx=len(points)
    axis=Vector(axis)
    loc=Vector(base)
    right=axis.orthogonal().normalized()
    forward=axis.normalized().cross(right)
    for end in [0,1]:
        for i in range(n):
            t=i*2*pi/n
            r=radius*(taper if end else 1)*(1+(1-end)*ripple*sin(17*t))
            points.append(loc+axis*end+r*(right*cos(t)+forward*sin(t)))
    for i in range(n):
        a=idx+i
        b=idx+(i+1)%n
        faces.append([a,b,b+n,a+n])
    faces.append(list(range(idx+n,idx+2*n)))
def stem(a,b,r,m,n=6):ring(a,Vector(b)-Vector(a),r,n,m)
def bouquet(x,y,z,r,num):
    for i in range(num):
        a=random.random()*2*pi
        t=random.uniform(-.67,1)
        d=Vector((cos(a)*math.sqrt(1-t*t),sin(a)*math.sqrt(1-t*t),t))
        pos=Vector((x,y,z))+d*r*.51
        m=random.choice([white,white,leaf,leaf,orange,leaf])
        ring(pos,d*r*random.uniform(.49,.94),r*.102 if m==leaf else r*.18,5,m,.12 if m==leaf else 1.24)
def build(name):
    group=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(group)
    for m,(pts,faces) in meshdata.items():
        mesh=bpy.data.meshes.new(name+m.name)
        mesh.from_pydata(pts,[],faces)
        mesh.update()
        obj=bpy.data.objects.new(name+m.name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(m)
        obj.parent=group
    meshdata.clear()
    return group
ring((0,0,.022),(0,0,.74),.97,112,cream,.92,.04)
ring((0,0,.76),(0,0,.023),.9,64,china)
for i in range(7):
    a=2*pi*i/7
    def at(x,y,z):return (x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z)
    for y in [-.178,.178]:
        for x in [.968,1.34]:
            stem(at(x,y,0),at(x,y,.44 if x<1 else .97),.021,wood)
        stem(at(.97,y,.18),at(1.34,y,.18),.014,wood)
    for z in [.09,.5,.85,.9,.95]:
        stem(at(1.34,-.19,z),at(1.34,.19,z),.018,wood)
    for j in range(-2,3):
        stem(at(1.34,j*.06,.5),at(1.34,j*.06,.85),.012,gold)
    ring(at(1.15,0,.4),(0,0,.058),.251,12,cream)
    ring(at(.689,0,.784),(0,0,.019),.152,16,gold,1.04)
    ring(at(.689,0,.803),(0,0,.017),.135,16,china)
    ring(at(.54,.117,.79),(0,0,.113),.007,5,gold)
    ring(at(.54,.117,.892),(0,0,.082),.024,8,china,1.7)
    ring(at(.314,0,.78),(0,0,.18+i*.027),.031,8,cream)
    ring(at(.314,0,.96+i*.027),(0,0,.063),.021,6,flame,.07)
ring((0,0,.78),(0,0,.49),.067,10,gold,1.65)
bouquet(0,0,1.27,.26,90)
table=build("Supper")
for x in [-2.22,2.22]:
    stem((x,0,0),(x,0,3.46),.069,gold,12)
    for j in range(15):bouquet(x,0,j*.233,.18+.06*cos(j),24)
    for j in range(8):bouquet(x+random.uniform(-.5,.5),random.uniform(-.5,.5),.23,.29,33)
stem((-2.3,0,3.44),(2.3,0,3.44),.067,wood)
for i in range(31):bouquet((i-15)*.151,0,3.46+sin(i)*.05,.24,21)
trellis=build("Trellis")
for obj in (table,trellis):
    bpy.ops.object.select_all(action='DESELECT')
    for part in [obj,*obj.children]:part.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/journey'/f'{obj.name.lower()}.glb'),export_format='GLB',use_selection=True,export_texcoords=False,export_animations=False)
trellis.location.y=3.1
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/journey/garden.blend'))
