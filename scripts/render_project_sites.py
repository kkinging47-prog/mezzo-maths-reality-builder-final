"""Original illustrative site renders for non-WebGL learners. Run with Blender -b -t 6 -P scripts/render_project_sites.py."""
import bpy, math, random, os
from mathutils import Vector
from math import radians
random.seed(47)
OUT=os.path.abspath('public/projects')
os.makedirs(OUT,exist_ok=True)
def material(name,col,rough=.8,noise=0,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if noise:
  tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=31;tex.inputs['Detail'].default_value=3
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(*(v*.65 for v in col),1);ramp.color_ramp.elements[1].color=(*(min(1,v*1.3) for v in col),1);l.new(tex.outputs['Fac'],ramp.inputs['Fac']);l.new(ramp.outputs[0],p.inputs['Base Color'])
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=noise;bump.inputs['Distance'].default_value=.12;l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal'])
 return m
def box(name,loc,size,mat,rot=(0,0,0),bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:
  mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=bevel;mod.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def ico(loc,size,mat,sub=2):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc);o=bpy.context.object;o.scale=size;o.data.materials.append(mat);return o
def cylinder(loc,r,depth,mat,rot=(0,0,0),vertices=12):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc,rotation=rot);o=bpy.context.object;o.data.materials.append(mat);return o
def scene_setup():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False;s.render.resolution_x=768;s.render.resolution_y=432;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.threads_mode='FIXED';s.render.threads=6
 s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.52,.68,.88,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.45
 bpy.ops.object.light_add(type='SUN',location=(10,-14,25));bpy.context.object.rotation_euler=(radians(28),radians(-30),radians(-18));bpy.context.object.data.energy=2.2;bpy.context.object.data.angle=.12
 # natural earth, wall, roof, glass and vegetation materials
 return {n:material(n,c,r,noise,metal) for n,c,r,noise,metal in [
 ('earth',(.38,.24,.12),.93,.45,0),('grass',(.19,.28,.09),.95,.4,0),('asphalt',(.11,.13,.135),.9,.45,0),('cream',(.75,.63,.43),.85,.15,0),('roof',(.33,.105,.06),.7,.2,0),('glass',(.075,.18,.24),.22,0,.35),('frame',(.66,.64,.55),.8,0,0),('bark',(.16,.09,.04),.95,.4,0),('leaf',(.10,.25,.065),.85,.2,0),('leaf2',(.24,.39,.10),.85,.2,0),('white',(.78,.80,.72),.65,0,0),('metal',(.3,.32,.34),.38,0,.7),('rubber',(.023,.027,.03),.94,0,0),('water',(.12,.27,.29),.24,.27,.12),('stone',(.32,.31,.26),.96,.4,0),('skin',(.25,.12,.065),.75,0,0),('uniform',(.08,.23,.37),.8,0,0)]}
def house(x,y,w,d,h,M):
 box('Masonry classroom',(x,y,h/2),(w,d,h),M['cream'],bevel=.035)
 for s in (-1,1):
  box('Corrugated metal roof',(x,y+s*d/4,h+.42),(w+.5,math.hypot(d/2,.85)+.25,.11),M['roof'],(radians(-s*math.degrees(math.atan2(.85,d/2))),0,0))
 for i in range(int(w/2)):
  xx=x-w/2+1+i*2;box('Window',(xx,y-d/2-.021,h*.6),(1.05,.045,1.15),M['glass'],bevel=.03)
  for zz in (h*.6-.58,h*.6+.58):box('Window lintel',(xx,y-d/2-.065,zz),(1.2,.1,.09),M['frame'])
  box('Mullion',(xx,y-d/2-.07,h*.6),(.055,.1,1.12),M['frame'])
 box('Entrance door',(x,y-d/2-.03,.93),(.82,.07,1.86),M['bark'])
def tree(x,y,M,z=0):
 h=random.uniform(2.4,4.5);cylinder((x,y,z+h*.48),.17,h*.96,M['bark'])
 for i in range(5):
  ico((x+random.uniform(-.8,.8),y+random.uniform(-.8,.8),z+h+random.uniform(-.5,.5)),(random.uniform(.9,1.6),random.uniform(.9,1.5),random.uniform(.8,1.3)),M['leaf' if i%2 else 'leaf2'])
def car(x,y,a,M,c):
 base=material('Car paint',c,.27,0,.4);a=radians(a);cs=math.cos(a);sn=math.sin(a)
 def p(xx,yy,zz):return(x+xx*cs-yy*sn,y+xx*sn+yy*cs,zz)
 box('Rounded vehicle body',p(0,0,.69),(1.83,4.15,.81),base,(0,0,a),.17);box('Windscreen and windows',p(0,.23,1.22),(1.49,2.25,.63),M['glass'],(0,0,a),.18);box('Roof',p(0,.24,1.55),(1.45,1.52,.11),base,(0,0,a),.05)
 for xx in (-.92,.92):
  for yy in (-1.24,1.24):
   cylinder(p(xx,yy,.38),.38,.24,M['rubber'],(0,radians(90),a));cylinder(p(xx*1.13,yy,.38),.22,.025,M['metal'],(0,radians(90),a))
 for xx in (-.59,.59):box('Headlamp',p(xx,-2.06,.69),(.36,.07,.18),M['white'],(0,0,a),.025)
def person(x,y,M):
 cylinder((x,y,1),.19,.63,M['uniform']);ico((x,y,1.52),(.16,.16,.17),M['skin'],2)
 for off in (-.1,.1):box('Leg',(x+off,y,.37),(.13,.15,.67),M['rubber'],bevel=.03)
 for off in (-.25,.25):box('Arm',(x+off,y,.95),(.12,.13,.46),M['skin'],bevel=.035)
def camera(loc,target):
 bpy.ops.object.camera_add(location=loc);o=bpy.context.object;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.lens=32;bpy.context.scene.camera=o
def render(name):
 bpy.context.scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
M=scene_setup()
box('Grassy compound',(0,0,-.4),(64,48,.8),M['grass']);box('Unmarked dusty school yard',(0,0,.03),(40,25,.12),M['earth']);box('Road',(0,-15,.04),(56,5,.1),M['asphalt'])
house(4,18,22,6,4,M);house(-19,18,9,5,3.5,M)
for i in range(9):tree(random.choice([-1,1])*random.uniform(23,28),random.uniform(-15,18),M)
for j,(x,y,a) in enumerate([(-9,1,43),(-6,-1,95),(-2,3,-15),(6,-2,67),(9,4,90),(14,-4,0),(-14,6,20)]):car(x,y,a,M,[(.10,.2,.32),(.8,.82,.83),(.41,.08,.035),(.5,.35,.12),(.16,.22,.17)][j%5])
for i in range(3):person(-3+i*2.5,-5+i*1.5,M)
for side in (-1,1):
 for i in range(10):box('Boundary post',(side*20.5,-11+i*2.4,.68),(.18,.18,1.36),M['frame'])
 for h in (.4,.8):box('Boundary rail',(side*20.5,0,h),(.08,22,.07),M['metal'])
camera((24,-34,21),(0,3,0));render('parking-site')
M=scene_setup()
box('Earth base',(0,0,-1),(46,32,1.8),M['earth']);box('Water surface',(0,0,.35),(12,30,.15),M['water'])
for s in (-1,1):
 box('River bank',(s*14,0,-.15),(16,29,.65),M['grass'])
 box('Footpath',(s*14,0,.2),(16,2.4,.12),M['earth'])
 house(s*13,7,6,4,3,M);house(s*18,-5,5,3.8,2.7,M);house(s*18,13,5.5,4,2.7,M)
 for i in range(5):tree(s*random.uniform(9,21),random.uniform(-13,13),M)
 for i in range(13):ico((s*(6.1+random.random()*.4),-13+i*2,.19),(.36,.46,.28),M['stone'],1)
 for i in range(3):person(s*(8+i*1.3),i*.7,M)
camera((16,-24,12),(0,1,0));render('bridge-site')
