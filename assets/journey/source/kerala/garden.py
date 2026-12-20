"""Golden-hour garden in metres. Run from build.py with the shared mesh and export helpers."""
def reception():
 from math import exp
 c=collection('06 | Reception • silk, roses and brass')
 r=random.Random(441)
 uniform=r.uniform
 models={}
 placements={}
 lights=[]
 def tint(col,f):
  return tuple(min(1,max(0,x*f)) for x in col)
 class Builder:
  def __init__(self):
   self.v=[];self.f=[];self.col=[];self.uv=[]
  def point(self,p,col,uv=(0,0)):
   self.v.append(p);self.col.append(col);self.uv.append(uv)
  def ring(self,base,tangent,right,forward,profile,n,col):
   for j,(h,radius,value) in enumerate(profile):
    for i in range(n):
     a=tau*i/n
     q=len(self.v);b=q+1 if i<n-1 else q+1-n
     norm=right*cos(a)+forward*sin(a)
     light=.79+.28*norm.dot(V((.6,-.78,.17)))+.13*cos(3*a)
     self.point(base+tangent*h+norm*radius,tint(col,value*light))
     if j:self.f.append((q-n,b-n,b,q))
  def vase(self,p,profile,n,col):
   self.ring(V(p),Z,vec(0),vec(pi/2),profile,n,col)
  def bar(self,a,b,radius,col,n=5,top=1):
   a=V(a);v=V(b)-a;t=v.normalized();u=t.orthogonal().normalized()
   self.ring(a,t,u,t.cross(u),[(0,radius,.68),(v.length,radius*top,1.18)],n,col)
  def finish(self,name,emission=.26):
   ob=mesh(name,self.v,self.f,c,self.uv,self.col)
   models[name]=ob
   m,b=surface('Reception | '+name,(1,.78,.53),.54)
   col=node(m,'ShaderNodeVertexColor',-640,10);col.layer_name='Tint'
   color=col.outputs[0]
   if name=='Lawn':
    t=texture(m,'blades',-780,370)
    mix=node(m,'ShaderNodeMixRGB',-340,200);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
    m.node_tree.links.new(t.outputs[0],mix.inputs[1]);m.node_tree.links.new(color,mix.inputs[2]);color=mix.outputs[0]
   m.node_tree.links.new(color,b.inputs['Base Color'])
   m.node_tree.links.new(color,b.inputs['Emission Color'])
   b.inputs['Emission Strength'].default_value=emission
   b.inputs['Specular IOR Level'].default_value=.22
   ob.data.materials.append(m)
 def put(name,x,d,h=0,a=0,k=1):
  placements.setdefault(name,[]).append([round(v,4) for v in (x,d,h,a,k)])
 brass=(.62,.29,.069);bronze=(.23,.092,.025);oak=(.29,.093,.021);linen=(1,.817,.656)
 # Continuous silk surface with gathered hems and three scalloped spans.
 def silkpoint(x,t):
  u=x+1.2
  span=abs(sin(u*pi/7.3))
  fold=22*t+1.45*sin(x*.68)+.64*cos(14*t+x*.68)
  pleat=sin(fold)+.34*sin(fold*2.6)+.13*sin(123*t+u)
  d=1+t*(10.76+.91*span+1.16*sin(x*.33)-.49*x/8)
  h=5.18-1.07*t-.58*sin(t*pi)-(.55+.43*t)*span+.09*pleat*span+.62*ease(4,8,abs(x))
  return V((x,d,h)),span,fold
 silk=Builder();wire=Builder();lamps=Builder()
 def bulb(p,radius):
  x,d,h=p
  lights.append([round(k,4) for k in (x,d,h,radius)])
  lamps.vase(p,[(-radius*1.35,.001,.9),(-radius*.38,radius,1),(radius*.57,radius*.91,1),(radius*1.21,.002,1)],5,(1,.83,.39))
 nx=96;ny=96
 for j in range(ny+1):
  t=j/ny
  for i in range(nx+1):
   x=-8+17*i/nx
   p,span,fold=silkpoint(x,t)
   ripple=.085*cos(fold)+.041*sin(fold*2.6)+.027*cos(123*t+x)
   light=.49+.32*sin(.49*x+1.05)+.16*span+ripple
   light+=.33*exp(-((t-.975)*38)**2)+.19*exp(-((t-.76)*24)**2)
   silk.point(p,(min(1,light+.21),max(.06,light*.55),max(.024,light*.235)),(x*.52,t*5))
 silk.f=gridfaces(nx,ny)
 silk.finish('Drapery',.64);put('Drapery',0,0)
 for j,t in enumerate((.34,.55,.755,.968)):
  last=None
  for i in range(113):
   x=-8+17*i/112
   p,span,_=silkpoint(x,t)
   p.z-=.135+.135*span
   if last is not None:wire.bar(last,p,.007,bronze,3)
   last=p
   if i%2==0:
    wire.bar(p,p-Z*.045,.011,bronze,4)
    bulb(p-Z*.065,.024)
 for x in (-8,9):
  for t in (0,1):
   p=silkpoint(x,t)[0];wire.bar((x,p.y,0),p,.055,brass,8)
 # Tapered glass lantern frame, hammered lid and candle.
 box=Builder()
 for h,w in ((0,.116),(.34,.118)):
  for i in range(4):
   box.bar(vec(pi*.25+i*pi/2)*w*1.414+Z*(h+.01),vec(pi*.75+i*pi/2)*w*1.414+Z*(h+.01),.014,brass)
 for i in range(4):
  a=vec(pi*.25+i*pi/2)*.161
  box.bar(a,a+Z*.35,.008,brass)
 box.ring(V((0,0,0)),Z,vec(pi/4),vec(3*pi/4),[(.35,.185,.91),(.435,.071,1.31),(.47,.069,.48),(.48,.001,1)],4,brass)
 box.vase((0,0,0),[(.02,.061,.79),(.213,.06,1.48),(.22,.001,1.6)],10,(1,.72,.27))
 for j in range(9):
  def handle(i):return (.042*cos(i*pi/9),0,.477+.054*sin(i*pi/9))
  box.bar(handle(j),handle(j+1),.006,brass,4)
 box.finish('Lantern',.38)
 for side in (-1,1):
  for j in range(13):
   d=6.45+j*.9+side*.15
   x=.83+.07*d+side*1.95
   put('Lantern',x,d,0,.065*side)
   bulb(V((x,d,.25)),.034)
 # Stemmed flowers with two folded whorls of petals and a heart.
 flowers=Builder()
 def bloom(m,p,axis,rad,col):
  u=axis.orthogonal().normalized();v=axis.cross(u)
  for n,k in ((6,1),(5,.61)):
   for j in range(n):
    a=tau*(j/n+.33*k);out=u*cos(a)+v*sin(a);side=axis.cross(out)
    q=len(m.v);base=p+out*rad*k*.16
    tip=p+(out*k+axis*(1.18-k*.66))*rad
    for point,value in ((base,.31),(tip-side*rad*.51*k,.73),(tip+axis*.39*rad,1.27),(tip+side*rad*.51*k,.79)):
     m.point(point,tint(col,value))
    m.f.append((q,q+1,q+2,q+3))
  m.bar(p,p+axis*rad,.28*rad,(1,.65,.14),4,.4)
 def leaf(m,p,t,k):
  w=t.orthogonal().normalized()*k*.23
  q=len(m.v);mid=p+t*k*.52
  for a,b in ((p,.26),(mid-w,.75),(p+t*k,1.24),(mid+w,.47)):
   m.point(a,tint((.11,.21,.032),b))
  m.f.append((q,q+1,q+2,q+3))
 ivory=[(1,.91,.68),(1,.68,.52),(1,.85,.67),(1,.99,.85)]
 for j in range(63):
  a=j*2.399;z=uniform(-.39,1)
  t=vec(a)*sqrt(1-z*z)+Z*z
  leaf(flowers,t*.18,t,uniform(.22,.46))
  if j<35:bloom(flowers,t*uniform(.26,.34),t,uniform(.065,.125),r.choice(ivory))
 flowers.finish('RoseSpray',.53)
 # Garden arch with a pair of flower-covered portals joined by garlands.
 for d in (16.65,19.9):
  for side in (-1,1):
   x=2.85+side*1.95
   wire.bar((x,d,0),(x,d,3.1),.074,brass,8)
   for j in range(9):
    put('RoseSpray',x,d,j*.36+.13,j*.82,.54 if j else .97)
    bulb(V((x+.19*cos(j*1.4),d-.21,.36*j+.2)),.026)
   if d<18:wire.bar((x,d,3.08),(x,d+3.25,3.08),.055,brass)
  wire.bar((.9,d,3.08),(4.8,d,3.08),.086,brass)
  for i in range(11):
   put('RoseSpray',.9+.39*i,d,3.06+.19*sin(i*pi/10),i*1.75,uniform(.81,1.08))
   bulb(V((.9+.39*i,d-.29,3.08+uniform(-.18,.18))),.033)
 for i in range(5):put('RoseSpray',2.85,18.3,.25,.33*i,1.08) if i==0 else put('RoseSpray',2.85+(-1)**i*(.71 if i<=2 else 1.3),18.3,.2,i,.74)
 wire.finish('Framework');put('Framework',0,0)
 # Round floor-length linen, gold chargers and turned Chiavari chairs.
 table=Builder()
 for j,(h,rad,value) in enumerate(((.012,1,.32),(.08,.99,.66),(.58,.93,.87),(.764,.924,1.19),(.783,.91,1.24),(.789,.001,1.14))):
  for i in range(128):
   a=tau*i/128;f=sin(19*a+.59*h)+.53*cos(27*a-h)
   q=len(table.v);b=q+1 if i<127 else q-127
   table.point(vec(a)*(rad+.038*f*max(0,1-h/.78))+Z*(h+(.008*f if j==0 else 0)),tint(linen,value*(.91+.12*cos(a*7)+(.19*f if j<4 else 0))))
   if j:table.f.append((q-128,b-128,b,q))
 for i in range(8):
  u=vec(i*pi/4);v=vec(i*pi/4+pi/2)
  def at(x,y,z):return u*x+v*y+Z*z
  for sign in (-1,1):
   for x in (1.01,1.38):
    table.bar(at(x,.19*sign,0),at(x,.19*sign,.988 if x>1.3 else .44),.02,oak,6)
   table.bar(at(1,.19*sign,.21),at(1.38,.19*sign,.21),.014,oak)
  for h in (.14,.49,.836,.907,.971):
   table.bar(at(1.38,-.205,h),at(1.38,.205,h),.019,oak)
  for j in range(-2,3):table.bar(at(1.38,j*.065,.49),at(1.38,j*.065,.85),.011,brass)
  table.vase(at(1.18,0,0),[(.405,.243,.41),(.47,.242,1.17),(.48,.001,1.14)],12,linen)
  table.vase(at(.71,0,0),[(.79,.156,.47),(.808,.166,1.28),(.81,.15,.87)],16,brass)
  table.vase(at(.71,0,0),[(.81,.15,1.2),(.825,.001,1)],16,linen)
  table.vase(at(.54,.13,0),[(.79,.033,.7),(.798,.007,1),(.89,.006,1),(.936,.037,.71),(.996,.034,1.21)],8,(.95,.72,.48))
  table.vase(at(.331,0,0),[(.79,.027,.69),(.957,.028,1.39)],7,(1,.86,.53))
 table.vase((0,0,0),[(.789,.17,.75),(.82,.17,1.1),(.86,.057,.8),(1.36,.036,.95),(1.49,.19,1.25)],12,brass)
 table.finish('Banquet',.32)
 for side in (-1,1):
  for j in range(4):
   d=8.35+j*3.76+(.43 if side<0 else 0)
   x=.83+.07*d+side*3.67
   put('Banquet',x,d,0,.18*j)
   put('RoseSpray',x,d,1.64,j*.92,1.16)
   for i in range(8):bulb(V((x,d,1))+vec(i*pi/4+.18*j)*.331,.019)
 lamps.finish('Firelight',7);put('Firelight',0,0)
 # Indirect shadow and local candle spill follow the same positions as the seating.
 lawn=Builder();nx=116;ny=154
 for j in range(ny+1):
  d=2+j*22/ny
  for i in range(nx+1):
   x=-8+i*17/nx
   light=.71+.12*sin(d*3.8+x)+.18*sin(x*3.2+d*1.7)+.23*sin(.56*x+.4*d)
   for u,v,*_ in placements['Banquet']:
    light*=1-.92*exp(-((x-u)**2+(d-v)**2)*.58)
   warm=sum(exp(-((x-u)**2+(d-v)**2)*8) for u,v,*_ in placements['Lantern'])
   lawn.point((x,d,0),(min(1,.66*light+warm),min(1,light+.59*warm),.31*light+warm*.16),(x*.245,d*.245))
 lawn.f=gridfaces(nx,ny);lawn.finish('Lawn',.43);put('Lawn',0,0)
 export('reception',list(models.values()))
 (W/'reception.json').write_text(json.dumps(dict(placements=placements,lights=lights),separators=(',',':')))
 parent=obj('Reception | curtain rise',None,c)
 for name,items in placements.items():
  for i,(x,y,h,a,k) in enumerate(items):
   piece=models[name] if i==0 else obj(name,models[name].data,c)
   piece.parent=parent;piece.location=(x,y,h);piece.rotation_euler.z=a;piece.scale=(k,k,k)
 for frame,value in ((1,-9),(156,-9),(179,0),(251,0)):
  parent.location=(0,77,ground-.087+value);parent.keyframe_insert('location',frame=frame)
 for x,d,h in ((4.5,8,2.7),(-2,9,2.8),(2.86,15.7,2.1)):
  data=bpy.data.lights.new('Warm lantern spill','POINT');data.energy=135;data.color=(1,.54,.21);data.shadow_soft_size=1.15
  light=obj('Lantern spill',data,c);light.location=(x,d,h);light.parent=parent
reception()
