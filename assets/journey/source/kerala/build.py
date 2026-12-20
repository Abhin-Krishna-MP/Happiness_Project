"""Build in background Blender from a private scene snapshot. Run from project root."""
import bpy, json, os, math, random, glob
from pathlib import Path
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
import numpy as np
D=Path('/tmp/ghats')
K=Path('assets/journey/source/kerala').resolve()
W=Path('public/journey/kerala').resolve()
route=json.loads((D/'route.json').read_text())
ground=route['ground']
lane=route['laneWidth']
rng=random.Random(98271)
rand=rng.random
U=rng.uniform
tau=2*pi
def ease(a,b,x):
 t=min(1,max(0,(x-a)/(b-a)))
 return t*t*(3-2*t)
def center(d):
 return route['centers'][round(100*(d+5))]
def height(x,d):
 b=max(0,abs(x-center(d))-lane-.18)
 # A shallow cut at the road becomes an undulating bank and a steeper forest ridge.
 rise=(.25+.12*sin(d*.149+x*.37)+.16*cos(.43*x+.091*d))*min(b,16)
 detail=.049*cos(4.46*b+.6*sin(.86*d))+.034*sin(d*2.8+x)+.021*sin(6*d+x*5)+.036*sin(13.7*x+1.83*d)*cos(6.3*d-x)
 pass_height=ease(24,40,d)*(1-ease(63,78,d))
 if x<center(d):
  rise+=pass_height*min(b*.66,5.7)*(1+.061*sin(d*.84+1.31*x))
 else:
  rise-=pass_height*(rise+min(max(b-1,0)*.7,8.5))
 return ground-.12+ease(0,1.25,b)*(rise+detail+.19)*(1-ease(68,81,d))+ease(11,28,b)*(3+1.75*sin(x*.17+d*.13))
s=bpy.context.scene
s.name='Monsoon | Golden Journey'
s.render.engine='CYCLES'
s.cycles.samples=32
s.cycles.use_denoising=True
s.cycles.max_bounces=4
s.cycles.transparent_max_bounces=42
s.cycles.sample_clamp_indirect=3
s.cycles.sample_clamp_direct=8
s.render.resolution_x=1280
s.render.resolution_y=800
s.render.resolution_percentage=100
s.frame_start=1
s.frame_end=251
s.render.fps=24
bpy.context.preferences.filepaths.save_version=0
def collection(name,hidden=False):
 c=bpy.data.collections.new(name)
 s.collection.children.link(c)
 c.hide_render=c.hide_viewport=hidden
 return c
# Keep the original camera, light and cube for reference in the duplicate.
for c in list(s.collection.children):
 c.hide_render=c.hide_viewport=True
 c.name='00 | Original • '+c.name
lib=collection('01 | Nursery • near and far')
forest=collection('02 | Procedural groves')
land=collection('03 | Laterite and high ranges')
rig=collection('04 | Journey • 0–100%')
def obj(name,m,c):
 o=bpy.data.objects.new(name,m)
 c.objects.link(o)
 return o
def mesh(name,verts,faces,c=lib,uvs=None,colors=None):
 m=bpy.data.meshes.new(name)
 m.from_pydata(verts,[],faces)
 m.update()
 o=obj(name,m,c)
 if uvs is not None:
  layer=m.uv_layers.new()
  layer.data.foreach_set('uv',np.asarray(uvs,dtype='f')[np.array([l.vertex_index for l in m.loops])].ravel())
 if colors is not None:
  a=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
  a.data.foreach_set('color',np.asarray([(*v,1) for v in colors],dtype='f').ravel())
 for p in m.polygons:p.use_smooth=True
 return o
def surface(name,color,rough=.7):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Roughness'].default_value=rough
 m.diffuse_color=(*color,1)
 return m,bs
def node(m,kind,x,y):
 n=m.node_tree.nodes.new(kind)
 n.location=(x,y)
 return n
def texture(m,name,x,y,linear=False):
 n=node(m,'ShaderNodeTexImage',x,y)
 n.image=bpy.data.images.load(str(D/(name+'.png')),check_existing=True)
 if linear:n.image.colorspace_settings.name='Non-Color'
 return n
leaf,bs=surface('Rain-washed foliage | M02P',(.085,.22,.055))
link=leaf.node_tree.links.new
tex=texture(leaf,'leaves',-850,450)
tint=node(leaf,'ShaderNodeVertexColor',-760,40)
tint.layer_name='Tint'
mul=node(leaf,'ShaderNodeMixRGB',-410,420)
mul.blend_type='MULTIPLY'
mul.inputs[0].default_value=1
link(tex.outputs[0],mul.inputs[1]);link(tint.outputs[0],mul.inputs[2])
link(mul.outputs[0],bs.inputs['Base Color'])
link(tex.outputs[1],bs.inputs['Alpha'])
bs.inputs['Specular IOR Level'].default_value=.2
link(mul.outputs[0],bs.inputs['Emission Color'])
bs.inputs['Emission Strength'].default_value=.09
# Atlas rectangles, expressed from the upper left. UV origin is lower left.
tiles=dict(palm=(0,0,4,4),banana=(4,0,4,4),fern=(0,4,2,4),vine=(2,4,2,2),stem=(2,6,2,2),spray=(4,4,3,3),wood=(7,4,1,3),rock=(4,7,3,1),white=(7,7,1,1))
def tile(k,u,v):
 x,y,w,h=tiles[k]
 return ((x+.024+(w-.048)*u)/8,1-(y+.024+(h-.048)*(1-v))/8)
def vec(a):return V((cos(a),sin(a),0))
Z=V((0,0,1))
class Plant:
 def __init__(self):
  self.v=[];self.f=[];self.uv=[];self.col=[]
 def add(self,p,k,u,v,color):
  self.v.append(tuple(p));self.uv.append(tile(k,u,v));self.col.append(color)
 def strip(self,lines,k,col):
  n=len(self.v)
  for i,(l,r) in enumerate(lines):
   t=i/(len(lines)-1)
   for j,p in enumerate((l,r)):self.add(p,k,j,t,col(t))
   if i:self.f.append((n-2,n-1,n+1,n))
   n+=2
 def tube(self,path,radii,col,k='wood',sides=7):
  axis=(path[-1]-path[0]).normalized()
  a=axis.orthogonal().normalized();b=axis.cross(a)
  n=len(self.v)
  for i,p in enumerate(path):
   for j in range(sides+1):
    t=j/sides*tau
    self.add(p+(a*cos(t)+b*sin(t))*radii[i],k,j/sides,i/(len(path)-1),col)
    if i*j:self.f.append((n-sides-2,n-sides-1,n,n-1))
    n+=1
 def done(self,name):
  o=mesh(name,self.v,self.f,lib,self.uv,self.col)
  o.data.materials.append(leaf)
  return o
def palm(name,thin,far):
 p=Plant()
 h=10.6 if thin else 7.25
 curve=.22 if thin else 1.32
 steps=6 if far else 17
 path=[V((curve*sin(t*1.7),.27*t*t,h*t-.15)) for t in [i/steps for i in range(steps+1)]]
 p.tube(path,[(.093 if thin else .213)*(1.13-.36*i/steps+.52*math.exp(-i*2)) for i in range(steps+1)],(1.23,1.34,1.26),sides=5 if far else 10)
 top=path[-1]
 if thin:p.tube([top-Z*.95,top+Z*.15],[.105,.12],(.16,.32,.057),'white')
 if not far:
  for i in range(9):
   v=vec(tau*i/9)
   p.tube([path[0]+Z*.6,path[0]+v*.38+Z*.19,path[0]+v*.82-Z*.03],[.077,.048,.012],(.65,.55,.44),sides=4)
 n=(8 if far else 13) if thin else (14 if far else 24)
 for j in range(n):
  a=j*2.4+U(-.14,.14)
  f=vec(a);side=vec(a+pi/2)
  tier=j/n
  length=(2.45 if thin else 4.25)*U(.8,1.12)
  elev=-.52+tier*1.86
  width=(.55 if thin else .91)*U(.84,1.15)
  lines=[]
  count=5 if far else 9
  droop=U(.85,1.25)
  for i in range(count+1):
   t=i/count
   mid=top+f*(length*t*cos(elev*.84))+Z*(length*t*(sin(elev)+droop*(.68-t*.97)))+side*(.22*t*t)
   wing=(side+Z*(.24*sin(a*4+t*2)))*width
   lines.append((mid-wing,mid+wing))
  shade=U(.56,1.08)*(.6+.6*tier)
  color=(1.12,.58,.21) if j<2 and not thin else (.96,1.05,.82)
  p.strip(lines,'palm',lambda t:tuple(c*shade*(.56+.55*t) for c in color))
 return p.done(name)
def broadleaf(name,far):
 p=Plant()
 p.tube([Z*-.18,V((-.23,0,2.8)),Z*5.4],[.31,.19,.11],(.65,.68,.58))
 for i in range(8 if far else 14):
  a=i*2.4;v=vec(a)
  end=Z*U(4.4,7.3)+v*U(.68,2.97)
  p.tube([Z*3.3,end],[.126,.028],(.76,.72,.6),sides=4)
  for j in range(2 if far else 5):
   q=vec(a+j*2.3);side=vec(a+j*2.3+pi/2)*U(1.02,1.78)
   b=end-q*.55-Z*.53
   tip=end+q*U(.54,1.63)+Z*U(.35,2.47)
   sh=U(.36,.92)*(.78+.22*sin(a))
   p.strip([(b-side,b+side),(tip-side,tip+side)],'spray',lambda t:(sh*(.43+t*.65),sh*(.64+t*.52),sh*(.4+t*.43)))
 return p.done(name)
def tuft(name,far):
 p=Plant()
 for j in range(14 if far else 44):
  a=U(0,tau);v=vec(a)
  b=v*U(.02,.39)-Z*.048
  w=vec(a+1.57)*U(.004,.009)
  h=U(.098,.26)
  tip=b+Z*h+v*U(.06,.29)
  t=U(.56,1.2)
  lines=[(b-w,b+w)]
  mid=b*.36+tip*.64+Z*.053
  if not far:lines.append((mid-w*.68,mid+w*.68))
  lines.append((tip,tip+w*.025))
  p.strip(lines,'white',lambda z:tuple(t*(.16+.84*z)*c for c in (.27,.41,.056)))
 return p.done(name)
def stone():
 # Periodic radial perturbation keeps the seam closed. Preserve the other species' seed.
 for _ in range(120):rand()
 p=Plant()
 rings=9;segments=15
 for i in range(rings+1):
  a=pi*(i/rings-.5)
  for j in range(segments+1):
   angle=j*tau/segments
   r=.51+.043*sin(3*angle+a)+.036*cos(5*angle-4*a)+.026*sin(7*angle+3*a)
   b=vec(angle)*cos(a)*r;b.y*=.84
   b.z=.374*sin(a)+cos(a)*(.04*sin(angle*4+a)+.027*cos(3*angle-a))
   sh=.43+.53*i/rings
   p.add(b,'rock',0,0,(sh*.89,sh,sh*.81))
   p.uv[-1]=(j/segments,i/rings*.62)
   n=len(p.v)-1
   if i and j:p.f.append((n-segments-2,n-segments-1,n,n-1))
 o=p.done('Boulder')
 basalt,bs=surface('Laterite stone | rooted moss',(.08,.09,.04),.79)
 link=basalt.node_tree.links.new
 rock=texture(basalt,'cliff',-859,420)
 rock.projection='BOX';rock.projection_blend=.27
 coords=node(basalt,'ShaderNodeTexCoord',-1150,300)
 link(coords.outputs[0],rock.inputs[0])
 relief=node(basalt,'ShaderNodeBump',-500,-50)
 relief.inputs['Strength'].default_value=.57;relief.inputs['Distance'].default_value=.054
 link(rock.outputs[0],relief.inputs['Height']);link(relief.outputs[0],bs.inputs['Normal'])
 link(rock.outputs[0],bs.inputs['Base Color'])
 o.data.materials[0]=basalt
 return o
def litter():
 p=Plant()
 for i in range(12):
  v=vec(U(0,tau));b=v*U(0,.48)+Z*.028;w=Z.cross(v)*.03
  p.strip([(b,b+w*.05),(b+.08*v-w+Z*.016,b+.08*v+w),(b+.17*v,b+.17*v+w*.02)],'white',lambda t:(.32,.132+.08*t,.027))
 return p.done('Litter')
protos={}
for far in [False,True]:
 suffix='Low' if far else ''
 for name,o in [('Coconut',palm('Coconut'+suffix,False,far)),('Areca',palm('Areca'+suffix,True,far)),('Canopy',broadleaf('Canopy'+suffix,far)),('Grass',tuft('Grass'+suffix,far))]:protos[o.name]=o
protos['Boulder']=stone();protos['Litter']=litter()
# Remap the supplied FBX materials to one shared cutout atlas.
original=set(bpy.data.objects)
bpy.ops.wm.fbx_import(filepath=str(D/'source/MZRa_Pack_M02P.fbx'))
imported=set(bpy.data.objects)-original
for tag,name,height_target in [('Banana_B091','Banana',2.96),('Fern_B0532','Fern',.62),('Monstera_B073','Vine',1.38)]:
 source=next(o for o in imported if o.name.endswith(tag))
 m=source.data.copy()
 m.transform(source.matrix_world)
 bounds=np.array([v.co[:] for v in m.vertices]);lo=bounds.min(0);hi=bounds.max(0)
 base=V(((lo[0]+hi[0])*.5,(lo[1]+hi[1])*.5,lo[2]))
 tint=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 for v in m.vertices:
  v.co=(v.co-base)*height_target/(hi[2]-lo[2])-Z*.055
  f=.48+.5*max(0,v.co.z)/height_target
  tint.data[v.index].color=(f,f*.87,f*.82,1)
 for face in m.polygons:
  key={'Banana':'banana','Fern':'fern','Vine':'vine'}[name]
  if m.materials[face.material_index].name.endswith('b'):key='stem'
  for i in face.loop_indices:
   uv=m.uv_layers.active.data[i]
   uv.uv=tile(key,*[min(1,max(0,x)) for x in uv.uv])
  face.material_index=0
 m.materials.clear();m.materials.append(leaf)
 protos[name]=obj(name,m,lib)
for o in imported:bpy.data.objects.remove(o,do_unlink=True)
# Mixed low woody understory. A folded spray keeps its silhouette in side views.
state=rng.getstate()
p=Plant()
for i in range(15):
 a=2.4*i
 b=vec(a)*U(.05,.48)-Z*.09
 tip=b+vec(a)*U(.27,.99)+Z*U(.46,1.46)
 wing=vec(a+pi/2)*U(.43,.77)
 mid=.46*b+.54*tip+Z*.2
 sh=U(.44,.93)
 p.strip([(b-wing,b+wing),(mid-wing,mid+wing),(tip-wing,tip+wing)],'spray',lambda t:(sh*(.27+.64*t),sh*(.4+.72*t),sh*(.3+.41*t)))
protos['Shrub']=p.done('Shrub')
rng.setstate(state)
def export(name,objects):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 bpy.ops.export_scene.gltf(filepath=str(D/(name+'.glb')),use_selection=True,export_format='GLB',export_materials='NONE',export_active_vertex_color_when_no_material=True,export_animations=False,export_yup=True)
 print('EXPORT',name,[(o.name,len(o.data.loop_triangles)) for o in objects],flush=True)
export('nursery',[o for n,o in protos.items() if not n.endswith('Low') and n!='Grass'])
export('distant',[o for n,o in protos.items() if n.endswith('Low') and n!='GrassLow'])
# Seeded scatter. Radius checks exclude adjacent stems and keep the service aisle open.
from collections import defaultdict
grid=defaultdict(list)
plants=defaultdict(list)
def plant(kind,d,side,edge,size,radius,stretch=1):
 x=center(d)+side*(lane+edge)
 if d>73 and abs(x)<8.8 and d<101:return
 if edge<radius or abs(x)>32:return
 cell=(math.floor(x/4),math.floor(d/4))
 for i in range(cell[0]-2,cell[0]+3):
  for j in range(cell[1]-2,cell[1]+3):
   if any((x-u)**2+(d-v)**2<(radius+r)**2 for u,v,r in grid[i,j]):return
 grid[cell].append((x,d,radius))
 z=height(x,d)
 if kind=='Boulder':z-=size*.12
 if kind=='Litter':z-=.012
 plants[kind].append([round(n,4) for n in (x,z,-d,U(0,tau),size,stretch,U(.69,1.14))])
for dx in (-11,-6,-2,1,5,9,14):
 d=U(104,112)
 x=center(d)+dx
 plants['Canopy'].append([round(x,3),round(height(x,d),3),round(-d,3),rand()*tau,.68+.28*cos(dx)+.5,.91+.31*sin(dx),.78])
for side in (-1,1):
 for a in range(60):
  d=U(1,115)
  if 18<d<39 and side==1 and rand()<.7:continue
  k=rng.choice(['Coconut','Areca','Areca'])
  size=U(.7,1.34)
  plant(k,d,side,U(2.8,9.2),size,(1.62 if k=='Coconut' else .77)*size,U(.83,1.24))
 for a in range(380):
  d=U(2,119)
  size=U(.64,1.64)
  edge=U(7,24)
  if 15<d<37 and edge<14:continue
  plant('Canopy',d,side,edge,size,size*1.36,U(.72,1.29))
 for a in range(110):
  d=U(4,105)
  if sin(d*.47+side)<-.21:continue
  size=U(.6,1.32)
  plant('Banana',d,side,U(1.84,6.7),size,.87*size,U(.83,1.17))
 for a in range(185):
  d=U(4,100)
  size=U(.41,1.04)
  plant('Vine' if a%5==0 else 'Fern',d,side,U(.91,4.45),size,.52*size)
 for a in range(170):
  d=U(4,74)
  size=U(.18,1.18)
  plant('Boulder',d,side,U(.34,2.8),size,.41*size,U(.57,1.09))
 for a in range(96):plant('Litter',U(6,73),side,U(.38,.86),U(.54,.93),.17)
 # Retain the seeded exclusion zones so removing tufts does not shuffle the other plants.
 for a in range(2430):
  d=U(1,76)
  edge=.34+rand()**1.4*4.35
  if sin(d*1.3+side*edge*1.25)+cos(d*.54-edge*2)<-.68:continue
  size=U(.61,1.57)*(.72+.27*ease(.35,1.1,edge))
  plant('Grass',d,side,edge,size,.165*size,U(.58,1.73))
plants.pop('Grass',None)
# Cluster shrubs behind the verge and fill the tree line beyond the event garden.
for side in (-1,1):
 for i in range(650):
  d=U(.3,117)
  edge=U(2.4,13)
  if cos(.49*d+side)+sin(edge*1.72)<-.74:continue
  size=U(.49,1.57)
  plant('Shrub',d,side,edge,size,.55*size,U(.74,1.54))
for i in range(28):
 x=U(-16,16);d=U(103,119)
 plants['Shrub'].append([x,height(x,d),-d,U(0,tau),U(1.1,2.3),1.54,.72])
# The valley side falls away after the bend. Keep stems clear of the railing.
for kind,cluster in plants.items():
 cluster[:]=[row for i,row in enumerate(cluster) if not (
   row[0]>center(-row[2]) and 40<-row[2]<77 and (
    (kind in ['Canopy','Areca','Shrub'] and i%5) or
    (kind=='Coconut' and 49<-row[2]<64 and i%2) or
    (row[0]-center(-row[2])-lane<1.28 and kind in ['Boulder','Vine','Shrub'])
   ))]
for i in range(24):
 d=U(32,71)
 size=U(.86,2.1)
 x=center(d)-lane-size*.66-U(.15,1.84)
 if all((x-X)**2+(d+Z0)**2>1.72 for X,Y,Z0,*rest in plants['Boulder'] if rest[1]>.72):
  plants['Boulder'].append([x,height(x,d)-.18*size,-d,U(0,tau),size,1.23,.84])
(W/'groves.json').write_text(json.dumps(plants,separators=(',',':')))
print('INSTANCES',[(k,len(v)) for k,v in plants.items()],flush=True)
# Contact shading, canopy occlusion and organic soil boundary are baked into vertex attributes.
def gridfaces(nx,ny):
 return [(a,a+1,a+nx+2,a+nx+1) for j in range(ny) for a in range(j*(nx+1),j*(nx+1)+nx)]
verts=[];uv=[];values=[];bankUV=[]
nx=120;ny=310
for j in range(ny+1):
 d=-4+j*125/ny
 for i in range(nx+1):
  q=2*i/nx-1
  dx=q*(12+21*q**6)
  x=center(d)+dx
  y=height(x,d)
  verts.append((x,d,y))
  uv.append((x*.32+.046*sin(d*1.41),d*.32+.069*cos(x*.74)))
  edge=abs(dx)-lane
  mix=1-.8*ease(32,43,d)*(1-ease(.05,1.16,abs(edge)+.24*sin(4*d+x)+.16*cos(8*x-d)+.23*sin(d*1.85)))
  mix=max(mix,ease(65,79,d))*(.91+.075*sin(x+d*.81))
  # Measure slope in metres. Avoid stretching the rock texture over vertical faces.
  steep=math.hypot(height(x+.2,d)-height(x-.2,d),height(x,d+.2)-height(x,d-.2))/.4
  ledge=ease(.15,.71,steep)
  ledge=max(ledge,ease(.14,1.31,edge)*ease(1.4,3.8,lane-dx)*ease(10,27,d)*(1-ease(68,78,d))*.92)
  bankUV.append((d*.246+.031*sin(x*2.9+d), (y-.48*x)*.291+.038*sin(d*2+x)))
  values.append([mix,.94+.059*sin(x*1.1+d*.48),ledge])
points=np.array(verts)
values=np.array(values)
for name,instances in plants.items():
 for x,y,z,a,k,stretch,shade in instances:
  r=k*dict(Shrub=1.35,Canopy=3.3,Coconut=1.67,Areca=1.12,Banana=1.12,Fern=.56,Vine=.74,Boulder=.52,Litter=.17)[name]
  j=int((-z+4)*ny/125)
  l=math.ceil(r*ny/125)+1
  sel=slice(max(0,j-l)*(nx+1),(j+l+1)*(nx+1))
  delta=points[sel,:2]-[x,-z]
  values[sel,1]*=1-.51*np.clip(1-(delta**2).sum(axis=1)/r**2,0,1)**2
terrain=mesh('Bank',verts,gridfaces(nx,ny),land,uv,np.clip(values,0,1))
# One merged mesh for the roadside parapet. Each post has a moss-darkened foot.
rail=Plant()
last=None
for i in range(19):
 d=37.4+i*1.95
 x=center(d)+lane+.66
 base=V((x,d,height(x,d)-.2))
 start=len(rail.v)
 for level,(w,h) in enumerate([(.135,0),(.135,.46),(.123,.94),(.14,.96),(.14,1.005),(.015,1.079)]):
  for j,(u,v) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1),(-1,-1)]):
   n=len(rail.v)
   sh=(.21,.31,.68,.35,.69,.84)[level]
   rail.add(base+V((u*w,v*w,h)),'white',j/4,h*.91,(sh*.75,sh*.76,sh*.64))
   if j and level:rail.f.append((n-6,n-5,n,n-1))
 rail.f.append((start+25,start+26,start+27,start+28))
 if last is not None:rail.tube([last,base+Z*.73],[.042,.042],(.39,.36,.29),sides=8)
 last=base+Z*.73
guard=mesh('Guard',rail.v,rail.f,land,rail.uv,rail.col)
guard.data.materials.append(leaf)
for poly in guard.data.polygons:poly.use_smooth=False
# Low, shallow arcs follow the bank. Cutout detail supplements solid vegetation.
under,bs=surface('Wild ginger and ferns',(.08,.16,.02))
t=node(under,'ShaderNodeTexImage',-730,210)
t.image=bpy.data.images.load(str(K/'understory.png'))
link=under.node_tree.links.new
link(t.outputs[0],bs.inputs['Base Color']);link(t.outputs[1],bs.inputs['Alpha'])
link(t.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.13
bs.inputs['Specular IOR Level'].default_value=.16
v=[];f=[];uv=[]
for side in [-1,1]:
 for j in range(84):
  d=U(4,74)
  edge=U(.66,3.24) if side<0 else U(1.05,2.9)
  if side==1 and j%2 and d>40:continue
  w=U(1.17,2.81)
  h=w*U(.57,.91)
  skew=U(-.45,.45)
  flip=j%3==1
  for i in range(7):
   a=(i/3-1)
   di=d+a*w
   x=center(di)+side*(lane+edge+skew*a+.38*a*a)
   z=height(x,di)-.19*h-.048
   n=len(v)
   v.extend([(x,di,z),(x+.08*side,di,z+h)])
   u=1-i/6 if flip else i/6
   uv.extend([(u,0),(u,1)])
   if i:f.append((n-2,n,n+1,n-1))
wild=mesh('WildGinger',v,f,land,uv)
wild.data.materials.append(under)
# The travelling camera sees a narrow sector. Add relief to the leaf layers
# by projecting the photographs onto shallow, curved surfaces along that sector.
def specimen(name,file,locations):
 mat,bs=surface(name,(.17,.27,.085))
 img=node(mat,'ShaderNodeTexImage',-770,270)
 img.image=bpy.data.images.load(str(K/(file+'.png')))
 link=mat.node_tree.links.new
 link(img.outputs[0],bs.inputs['Base Color']);link(img.outputs[1],bs.inputs['Alpha'])
 link(img.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.39
 bs.inputs['Specular IOR Level'].default_value=.08
 verts=[];faces=[];uv=[];tints=[]
 ratio=img.image.size[0]/img.image.size[1]
 for index,(side,d,edge,h) in enumerate(locations):
  x=center(d)+side*(lane+edge)
  start=len(verts)
  z=height(x,d)-.16
  w=h*ratio*(.9+.13*sin(index*2.1))
  flip=side==1 if file=='cocos' else index%2==0
  # Place the foot, rather than the centre of the bounding rectangle.
  offset=side*.14 if file=='cocos' else 0
  for j in range(7):
   v=j/6
   for i in range(9):
    u=i/8
    a=u-.5
    # Turn about the vertical axis and curve through the crown.
    depth=(a*a*.52-side*.29*a)*w
    verts.append((x+(a-offset)*w,d+depth,z+v*h))
    uv.append((1-u if flip else u,v))
    shade=(.68+.24*v)*(.95+.09*cos(index*7))
    tints.append((shade,shade,shade*.93))
  faces.extend([tuple(i+start for i in face) for face in gridfaces(8,6)])
 ob=mesh(name,verts,faces,land,uv,tints)
 ob.data.materials.append(mat)
 return ob
palms=specimen('Malabar','cocos',[
 (-1,12,5,11),(1,21,3.5,9),(-1,36,3.6,9),(-1,47,3.9,12),
 (1,53,3.7,10.8),(-1,61,2.65,10.1),(1,67,3.72,11.4),(1,77,5,9),
 (-1,92,6.2,12.4),(1,104,5,11.4)])
musa=specimen('Musa','musa',[
 (-1,14,2.55,2.8),(1,25,3.25,3.2),(-1,29,2.18,2.52),(-1,38,2.8,3.7),
 (1,44,2.63,3.6),(-1,48,2.55,3.55),(1,51.2,2.6,3.15),(1,55,3.4,4.35),
 (-1,57,2.71,3.04),(1,61,2.4,2.53),(-1,65,2.8,3.64),(1,70,2.46,3.37),
 (1,75,4.2,3.5),(-1,85,4.8,3.32),(1,96,6.9,3.37)])
export('banks',[terrain,guard,wild,palms,musa])
second=terrain.data.uv_layers.new(name='BankMeters')
second.data.foreach_set('uv',np.asarray(bankUV,dtype='f')[np.array([l.vertex_index for l in terrain.data.loops])].ravel())
terrain.data.uv_layers.active_index=0
soil,bs=surface('Laterite • wet verge',(.16,.08,.04))
link=soil.node_tree.links.new
attr=node(soil,'ShaderNodeVertexColor',-1340,570);attr.layer_name='Tint'
sep=node(soil,'ShaderNodeSeparateXYZ',-1090,570);link(attr.outputs[0],sep.inputs[0])
# Two real-world texture scales and an independent projection for the ravine.
uv0=node(soil,'ShaderNodeTexCoord',-2180,0)
uv1=node(soil,'ShaderNodeUVMap',-2120,660);uv1.uv_map='BankMeters'
fine=node(soil,'ShaderNodeVectorMath',-1840,310);fine.operation='SCALE';fine.inputs['Scale'].default_value=1.24
link(uv0.outputs['UV'],fine.inputs[0])
grass=texture(soil,'blades',-1480,250);link(fine.outputs[0],grass.inputs[0])
mud=texture(soil,'laterite',-1480,-80)
cliff=texture(soil,'cliff',-1480,1080);link(uv1.outputs[0],cliff.inputs[0])
macro=texture(soil,'meadow',-1490,-460)
herbs=node(soil,'ShaderNodeMixRGB',-943,181);herbs.inputs[0].default_value=.19
link(grass.outputs[0],herbs.inputs[1]);link(macro.outputs[0],herbs.inputs[2])
mix=node(soil,'ShaderNodeMixRGB',-725,480)
link(sep.outputs[0],mix.inputs[0]);link(mud.outputs[0],mix.inputs[1]);link(herbs.outputs[0],mix.inputs[2])
rock=node(soil,'ShaderNodeMixRGB',-500,680)
link(sep.outputs[2],rock.inputs[0]);link(mix.outputs[0],rock.inputs[1]);link(cliff.outputs[0],rock.inputs[2])
ao=node(soil,'ShaderNodeMixRGB',-292,560);ao.blend_type='MULTIPLY';ao.inputs[0].default_value=.7
link(rock.outputs[0],ao.inputs[1]);link(sep.outputs[1],ao.inputs[2]);link(ao.outputs[0],bs.inputs['Base Color'])
normal=node(soil,'ShaderNodeNormalMap',-700,-290);normal.inputs[0].default_value=.28
link(texture(soil,'normal',-1100,-335,True).outputs[0],normal.inputs[1])
detail=node(soil,'ShaderNodeBump',-395,-250);detail.inputs['Strength'].default_value=.46;detail.inputs['Distance'].default_value=.068
link(rock.outputs[0],detail.inputs['Height']);link(normal.outputs[0],detail.inputs['Normal'])
link(detail.outputs[0],bs.inputs['Normal'])
link(texture(soil,'rough',-695,35,True).outputs[0],bs.inputs['Roughness'])
bs.inputs['Specular IOR Level'].default_value=.17
terrain.data.materials.append(soil)
# Limit deformation to soft tips. Each species has a separate phase and frequency.
for i,(name,o) in enumerate(protos.items()):
 if name.endswith('Low') or name in ['Boulder','Litter']:continue
 o.shape_key_add(name='Rest')
 key=o.shape_key_add(name='Breeze')
 h=max(v.co.z for v in o.data.vertices)
 for v in key.data:
  x,y,z=v.co
  weight=max(0,z/h)**1.7
  if name in ['Areca','Coconut']:weight*=ease(1,2.7,sqrt(x*x+y*y))
  v.co.x+=min(h*.076,.18)*weight*sin(y*1.65+i+.8)
  v.co.y+=min(h*.04,.11)*weight*cos(x*2.37+i)
 key.slider_min=-1
 for f in range(1,253,4):
  key.value=.68*sin(f*(.038+i*.002)+i*2)+.26*sin(f*.18+i)
  key.keyframe_insert('value',frame=f)
lib.hide_render=lib.hide_viewport=True
def scatter(name,source,records):
 carrier=mesh('Scatter • '+name,[(x,-z,y) for x,y,z,*_ in records],[],forest)
 for attr,vals in [('Size',[(k,k,k*h) for x,y,z,a,k,h,c in records]),('Spin',[(0,0,a) for x,y,z,a,k,h,c in records])]:
  data=carrier.data.attributes.new(attr,'FLOAT_VECTOR','POINT')
  data.data.foreach_set('vector',np.array(vals,'f').ravel())
 group=bpy.data.node_groups.new('Kerala | '+name,'GeometryNodeTree')
 for io in ('INPUT','OUTPUT'):group.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
 size=group.interface.new_socket(name='Scale multiplier',in_out='INPUT',socket_type='NodeSocketFloat')
 size.default_value=1;size.min_value=0;size.max_value=2
 def add(t,x,y):
  n=group.nodes.new(t);n.location=(x,y);return n
 src=add('NodeGroupInput',-690,360);out=add('NodeGroupOutput',435,310)
 point=add('GeometryNodeInstanceOnPoints',140,310)
 info=add('GeometryNodeObjectInfo',-345,125);info.inputs['Object'].default_value=source
 wire=group.links.new
 wire(src.outputs[0],point.inputs['Points']);wire(info.outputs['Geometry'],point.inputs['Instance'])
 wire(point.outputs['Instances'],out.inputs[0])
 for j,attr in enumerate(('Spin','Size')):
  n=add('GeometryNodeInputNamedAttribute',-640,-100-j*165);n.data_type='FLOAT_VECTOR';n.inputs[0].default_value=attr
  if j:
   mult=add('ShaderNodeVectorMath',-150,-260);mult.operation='SCALE'
   wire(n.outputs[0],mult.inputs[0]);wire(src.outputs[1],mult.inputs['Scale']);wire(mult.outputs[0],point.inputs['Scale'])
  else:wire(n.outputs[0],point.inputs['Rotation'])
 carrier.modifiers.new('Nursery instances','NODES').node_group=group
for k,rows in plants.items():scatter(k,protos[k],[r for i,r in enumerate(rows) if k!='Coconut' or i%4])
# The snapshot is private. Use its original BlenderKit palm at two bends.
private=collection('05 | Private hero palms')
src=next((c for c in bpy.data.collections if 'Palm Tree' in c.name),None)
if src:
 src.hide_render=src.hide_viewport=False
 if src in list(s.collection.children):s.collection.children.unlink(src)
 for i,row in enumerate(plants['Coconut'][::8]):
  x,y,z,a,k,h,c=row
  palm_obj=obj('Jan Hecl • Palm Tree',None,private)
  palm_obj.instance_type='COLLECTION';palm_obj.instance_collection=src
  palm_obj.location=(x,-z,y-.09);palm_obj.rotation_euler.z=a;palm_obj.scale=(.76*k,)*3
# Keep Peak&Tower assets inside this private blend. No public GLB uses the library.
file=next(D.glob('flora-*/Libraries/*/cocos_nucifera.blend'))
with bpy.data.libraries.load(str(file),link=False) as (available,data):
 data.collections=['Coconut Palm · Mature · Hero 01','Coconut Palm · Mature · Hero 03']
for i,(x,y,z,a,k,h,c) in enumerate(plants['Coconut'][4::8]):
 inst=obj('Peak&Tower • Mature',None,private)
 inst.instance_type='COLLECTION';inst.instance_collection=data.collections[i%2]
 inst.location=(x,-z,y-.06);inst.rotation_euler.z=a;inst.scale=(.82*k,)*3
# Camera sensor fitted vertically for desktop parity. Offset the timeline by one frame.
cam=obj('Journey | Desktop 16:10',bpy.data.cameras.new('Golden Journey lens'),rig)
s.camera=cam
cam.data.sensor_fit='VERTICAL'
cam.data.sensor_height=24;cam.data.clip_start=.065;cam.data.clip_end=330
for i,pose in enumerate(route['poses']):
 cam.location=(pose['x'],-pose['z'],pose['y'])
 cam.rotation_euler=V((pose['pan'],1,pose['tilt'])).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=12/math.tan(math.radians(pose['fov'])/2)
 cam.keyframe_insert('location',frame=i+1);cam.keyframe_insert('rotation_euler',frame=i+1)
 cam.data.keyframe_insert('lens',frame=i+1)
for label,frame in [('Opening',1),('Tours',76),('Vehicles',141),('Events',211),('Closing',251)]:s.timeline_markers.new(label,frame=frame)
def asphalt_material(ribbon=False):
 m,b=surface('Satin → bitumen' if ribbon else 'Rain darkened paving',(.042,.042,.036),.8)
 link=m.node_tree.links.new
 noise=node(m,'ShaderNodeTexNoise',-1160,-210)
 noise.inputs['Scale'].default_value=94
 coords=node(m,'ShaderNodeTexCoord',-1440,200)
 link(coords.outputs['Object'],noise.inputs[0])
 bump=node(m,'ShaderNodeBump',-460,-255);bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.0025
 link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],b.inputs['Normal'])
 sep=node(m,'ShaderNodeSeparateXYZ',-1190,440);link(coords.outputs['UV'],sep.inputs[0])
 def op(kind,x,a,v,y=450):
  n=node(m,'ShaderNodeMath',x,y);n.operation=kind;link(a,n.inputs[0])
  if isinstance(v,float):n.inputs[1].default_value=v
  else:link(v,n.inputs[1])
  return n.outputs[0]
 dist=op('ABSOLUTE',-824,op('SUBTRACT',-1010,sep.outputs[0],.5),0.)
 stripe=op('LESS_THAN',-465,op('ABSOLUTE',-640,op('SUBTRACT',-814,dist,.43,700),0.),.005)
 broken=op('LESS_THAN',-667,dist,.004,135)
 dash=op('GREATER_THAN',-653,op('FRACT',-850,op('MULTIPLY',-1020,sep.outputs[1],11.,60),0.,60),.54,0)
 lines=op('MAXIMUM',-280,stripe,op('MULTIPLY',-443,broken,dash,90))
 paint=node(m,'ShaderNodeMixRGB',-100,445)
 link(lines,paint.inputs[0]);paint.inputs[1].default_value=(.043,.046,.044,1);paint.inputs[2].default_value=(.76,.67,.44,1)
 asphalt=node(m,'ShaderNodeTexImage',-863,-995)
 asphalt.image=bpy.data.images.load(str(K/'asphalt.png'),check_existing=True)
 scale=node(m,'ShaderNodeVectorMath',-1120,-910);scale.operation='SCALE';scale.inputs['Scale'].default_value=.218
 link(coords.outputs['Object'],scale.inputs[0]);link(scale.outputs[0],asphalt.inputs[0])
 link(asphalt.outputs[0],paint.inputs[1])
 detail=node(m,'ShaderNodeBump',-177,-755)
 detail.inputs['Strength'].default_value=.28;detail.inputs['Distance'].default_value=.005
 link(asphalt.outputs[0],detail.inputs['Height']);link(bump.outputs[0],detail.inputs['Normal'])
 link(detail.outputs[0],b.inputs['Normal'])
 shade=paint.outputs[0]
 if ribbon:
  mat=node(m,'ShaderNodeMixRGB',130,486);link(shade,mat.inputs[2]);mat.inputs[1].default_value=(.84,.38,.034,1)
  shade=mat.outputs[0]
  for i,pose in enumerate(route['poses']):
   a=pose['asphalt']
   for sock,val in [(mat.inputs[0],a),(b.inputs['Metallic'],.79*(1-a)),(b.inputs['Roughness'],.24+.58*a)]:
    sock.default_value=val;sock.keyframe_insert('default_value',frame=i+1)
 # Broken wet film in shallow depressions. Reflect the canopy at grazing angles.
 patches=node(m,'ShaderNodeTexNoise',-1160,-620)
 patches.inputs['Scale'].default_value=1.25
 patches.inputs['Detail'].default_value=6.
 link(coords.outputs['Object'],patches.inputs[0])
 ramp=node(m,'ShaderNodeValToRGB',-813,-600)
 ramp.color_ramp.elements[0].position=.43;ramp.color_ramp.elements[0].color=(.17,.17,.17,1)
 ramp.color_ramp.elements[1].position=.61;ramp.color_ramp.elements[1].color=(.68,.68,.68,1)
 link(patches.outputs[0],ramp.inputs[0])
 wet=node(m,'ShaderNodeMixRGB',-101,-415)
 wet.inputs[1].default_value=(.32,.32,.32,1)
 link(ramp.outputs[0],wet.inputs[2])
 if ribbon:
  for i,pose in enumerate(route['poses']):
   wet.inputs[0].default_value=pose['asphalt'];wet.inputs[0].keyframe_insert('default_value',frame=i+1)
 else:wet.inputs[0].default_value=1.
 link(wet.outputs[0],b.inputs['Roughness'])
 b.inputs['Coat Weight'].default_value=.18
 b.inputs['Coat Roughness'].default_value=.13
 b.location=(410,450)
 next(n for n in m.node_tree.nodes if n.type=='OUTPUT_MATERIAL').location=(755,450)
 link(shade,b.inputs['Base Color'])
 return m
v=[];uv=[]
for j in range(111):
 d=37+43*j/110
 for i in (0,1):
  v.append((center(d)+(i*2-1)*lane,d,ground-.046-.2*ease(75,80,d)))
  uv.append((i,j/110))
road=mesh('Pave • 37–80 m',v,gridfaces(1,110),rig,uv)
road.data.materials.append(asphalt_material())
for f,on in [(1,True),(138,True),(139,False)]:
 road.hide_render=on;road.keyframe_insert('hide_render',frame=f)
 road.hide_viewport=on;road.keyframe_insert('hide_viewport',frame=f)
def ribbon_frame(i):
 xyz=np.fromfile(D/('ribbon'+str(i)),dtype='<f4').reshape((-1,3))[:,[0,2,1]]
 xyz[:,1]*=-1
 return xyz
cols=route['cols'];rows=route['rows']
uv=[(i/cols,j/rows) for j in range(rows+1) for i in range(cols+1)]
silk=mesh('Satin rail | scroll samples',ribbon_frame(0),gridfaces(cols,rows),rig,uv)
silk.data.materials.append(asphalt_material(True))
silk.shape_key_add(name='Basis')
silk.data.shape_keys.use_relative=False
for i in range(1,251):
 key=silk.shape_key_add(name='Scroll %03d'%i,from_mix=False)
 key.data.foreach_set('co',ribbon_frame(i).ravel())
 key.interpolation='KEY_LINEAR'
keys=silk.data.shape_keys
for i in range(251):
 keys.eval_time=keys.key_blocks[i].frame
 keys.keyframe_insert('eval_time',frame=i+1)
# World light and mountain cyclorama. Keep the existing site valley behind the route.
world=bpy.data.worlds.new('Monsoon • diffuse sky');world.use_nodes=True;s.world=world
env=node(world,'ShaderNodeTexEnvironment',-640,30)
env.image=bpy.data.images.load(str(Path('../../overcast_soil_2k.exr').resolve()))
bg=next(n for n in world.node_tree.nodes if n.type=='BACKGROUND')
world.node_tree.links.new(env.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.67
sun=obj('Cloud break',bpy.data.lights.new('Cloud break','SUN'),land)
sun.data.energy=3.26;sun.data.angle=.12;sun.rotation_euler=(-.51,.76,.12)
back=mesh('Western Ghats | horizon',[(-198,174,-84),(198,174,-84),(198,174,81),(-198,174,81)],[(0,1,2,3)],land,[(0,0),(1,0),(1,1),(0,1)])
sky,bs=surface('Valley panorama',(0,0,0))
photo=node(sky,'ShaderNodeTexImage',-600,340)
photo.image=bpy.data.images.load(str(K/'ranges.png'))
sky.node_tree.links.new(photo.outputs[0],bs.inputs['Emission Color'])
bs.inputs['Emission Strength'].default_value=1.38
back.data.materials.append(sky);back.visible_shadow=False;back.visible_diffuse=False
# Mist pass for atmospheric perspective, independent of the foreground exposure.
world.mist_settings.start=12;world.mist_settings.depth=144;world.mist_settings.falloff='LINEAR'
s.view_layers[0].use_pass_mist=True
tree=bpy.data.node_groups.new('Monsoon air','CompositorNodeTree')
s.compositing_node_group=tree
tree.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
def comp(typ,x,y):
 n=tree.nodes.new(typ);n.location=x,y;return n
rl=comp('CompositorNodeRLayers',-620,50)
mix=comp('ShaderNodeMix',-110,60);mix.data_type='RGBA'
fade=comp('ShaderNodeMath',-360,-210);fade.operation='MULTIPLY';fade.inputs[1].default_value=.34
out=comp('NodeGroupOutput',170,70)
tree.links.new(rl.outputs['Mist'],fade.inputs[0]);tree.links.new(fade.outputs[0],mix.inputs[0])
tree.links.new(rl.outputs['Image'],mix.inputs[6]);mix.inputs[7].default_value=(.53,.66,.73,1)
tree.links.new(mix.outputs[2],out.inputs[0])
# Combined environment lighting retains cool skylight and a little green bounce.
forestEnv=node(world,'ShaderNodeTexEnvironment',-645,-340)
forestEnv.image=bpy.data.images.load(str(Path('../../mossy_forest_4k.exr').resolve()))
skyMix=node(world,'ShaderNodeMixRGB',-277,30)
skyMix.inputs[0].default_value=.22
world.node_tree.links.new(env.outputs[0],skyMix.inputs[1])
world.node_tree.links.new(forestEnv.outputs[0],skyMix.inputs[2])
world.node_tree.links.new(skyMix.outputs[0],bg.inputs[0])
exec(compile((K/'garden.py').read_text(),str(K/'garden.py'),'exec'))
s.frame_set(121)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_perspective='CAMERA'
   area.spaces.active.shading.color_type='MATERIAL'
   area.spaces.active.overlay.show_overlays=False
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=cam
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(K/'Kerala.blend'),compress=True)
print('SAVED',flush=True)
