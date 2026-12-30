import bpy,sys,os,struct,subprocess,json
from pathlib import Path
import numpy as np
from mathutils import Vector as V
import OpenImageIO as oiio
root=Path(__file__).resolve().parent.parent
os.chdir(root);sys.path.insert(0,str(root/'src'))
import house as hs
from math import *
args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
size=int(args[1])
scene=bpy.context.scene
assert bpy.app.background and not bpy.data.filepath
for ob in list(scene.objects):bpy.data.objects.remove(ob,do_unlink=True)
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.render.engine='CYCLES'
scene.cycles.samples=8;scene.cycles.max_bounces=0;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=3
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene.world.use_nodes=True
next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.463,.624,.595,1)
def collection(name):
 c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
hero=collection(name+'   |   south bank')
studio=collection('STUDY   |   exclude from export')
def bake(filename,groups,px,extent,shadow=()):
 def save(f,A,opaque):
  for pts,c,k,d in A:
   v=[p for pt in pts for p in pt]
   if len(pts)==3:v+=list(pts[-1])
   f.write(struct.pack('12fiifi',*v,c,k,d if opaque else 0,len(pts)))
 with open('.work/faces','wb') as file:
  for A in groups.values():save(file,A,True)
  save(file,shadow,False)
 subprocess.run(['.work/wash',str(px),str(extent)],check=True)
 with open('.work/atlas','rb') as file:
  values=np.fromfile(file,'f',count=(os.path.getsize('.work/atlas')-3*px*px)//4).reshape(-1,8)
  im=np.fromfile(file,np.uint8).reshape(px,px,3)
 path=root/'.work'/(filename+'.jpg')
 spec=oiio.ImageSpec(px,px,3,oiio.UINT8)
 spec.attribute('CompressionQuality',96);spec.attribute('jpeg:subsampling','4:4:4')
 out=oiio.ImageOutput.create(str(path));out.open(str(path),spec);out.write_image(im);out.close()
 m=bpy.data.materials.new(filename)
 m.use_nodes=True;t=m.node_tree;t.nodes.clear()
 def node(kind,x,y):
  n=t.nodes.new('ShaderNode'+kind);n.location=(x,y);return n
 col=node('VertexColor',-660,-90);col.layer_name='Light'
 tex=node('TexImage',-675,227);tex.image=bpy.data.images.load(str(path));tex.image.pack()
 mix=node('MixRGB',-309,139);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
 t.links.new(tex.outputs[0],mix.inputs[1]);t.links.new(col.outputs[0],mix.inputs[2])
 light=node('Emission',-77,132);t.links.new(mix.outputs[0],light.inputs[0])
 end=node('OutputMaterial',160,132);t.links.new(light.outputs[0],end.inputs[0])
 return m,values
def meshes(groups,collection,m,values):
 start=0
 for title,arr in groups.items():
  pts=[];used={};polys=[]
  for vs,*_ in arr:
   poly=[]
   for p in vs:
    if p not in used:used[p]=len(pts);pts.append(p)
    poly.append(used[p])
   polys.append(poly)
  mesh=bpy.data.meshes.new(title);mesh.from_pydata(pts,[],polys)
  mesh.update()
  count=len(mesh.loops)
  data=values[start:start+count];start+=count
  uv=mesh.uv_layers.new(name='Pigment');uv.data.foreach_set('uv',data[:,:2].ravel())
  color=mesh.color_attributes.new(name='Light',type='BYTE_COLOR',domain='CORNER')
  if np.any(data[:,5:]):
   fibre=mesh.attributes.new('_fibre','FLOAT_VECTOR','CORNER')
   fibre.data.foreach_set('vector',data[:,5:].ravel())
  rgba=np.ones((count,4),'f');rgba[:,:3]=data[:,2:5]
  color.data.foreach_set('color_srgb',rgba.ravel());mesh.color_attributes.active_color=color
  mesh.materials.append(m);obj=bpy.data.objects.new(title,mesh);collection.objects.link(obj)
 bpy.context.view_layer.update()
def export(group,suffix=''):
 path=root/'models'/(name+suffix+'.glb')
 bpy.ops.object.select_all(action='DESELECT')
 for ob in group.objects:ob.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(group.objects))
 bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_yup=True,export_normals=False,export_animations=False,export_vertex_color='ACTIVE',export_materials='EXPORT',export_attributes=True)
 buf=path.read_bytes();n=struct.unpack_from('<I',buf,12)[0];doc=json.loads(buf[20:20+n])
 assert len(doc['materials'])==len(doc['textures'])==1
 assert all('COLOR_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
 if not suffix:assert '_FIBRE' in doc['meshes'][0]['primitives'][0]['attributes']
 doc['materials']=[dict(name=name+' | Kiln and sunlight',doubleSided=True,extensions={'KHR_materials_unlit':{}},pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=1))]
 doc['extensionsUsed']=['KHR_materials_unlit']
 raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
 path.write_bytes(struct.pack('<4sIII4s',b'glTF',2,len(buf)-n+len(raw),len(raw),b'JSON')+raw+buf[20+n:])
def batch(flat,mat,colors,suffix):
 temp=collection('Export')
 meshes({name+suffix:flat},temp,mat,colors)
 export(temp,suffix)
 for ob in list(temp.objects):
  old=ob.data
  bpy.data.objects.remove(ob,do_unlink=True)
  bpy.data.meshes.remove(old)
 bpy.data.collections.remove(temp)
def skyline(groups):
 # Drop small ware and retain the broad planes, vents, posts, cloth and roof breaks.
 dst=[]
 for title,arr in groups.items():
  if title[:2] in ('06','09','10','12') or 'bamboo' in title:continue
  for pts,c,k,d in arr:
   a,b,e=map(V,(pts[0],pts[1],pts[-1]))
   w=(a-b).length;h=(a-e).length
   if title.startswith('03') and (w<.14 and h>.4 or max(w,h)<.31):continue
   if 'palm courses' in title and max(w,h)<.58:continue
   if title.startswith('08') and max(w,h)<.18:continue
   if min(w,h)<.052 or max(w,h)<.258:continue
   dst.append((pts,c,k,0 if w*h<.093 else min(55,d)))
 dst.extend(f for arr in hs.coarse.values() for f in arr)
 mat,colors=bake(name+'-far',{name:dst},1024,22)
 batch(dst,mat,colors,'-far')
 bpy.data.materials.remove(mat)
def camera(title,eye,at,lens=40):
 cam=bpy.data.cameras.new(title);cam.lens=lens;cam.clip_start=.015;cam.clip_end=140
 ob=bpy.data.objects.new(title,cam);studio.objects.link(ob)
 ob.location=eye;ob.rotation_euler=(V(at)-V(eye)).to_track_quat('-Z','Y').to_euler()
 return ob
def render(cam,file,w=1400,h=894):
 scene.camera=cam;scene.render.filepath=str(root/'review'/(file+'.png'))
 scene.render.resolution_x=w;scene.render.resolution_y=h
 bpy.ops.render.render(write_still=True)
def save(cam,path):
 scene.camera=cam;scene.render.resolution_x=1500;scene.render.resolution_y=960
 for area in bpy.context.screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.overlay.show_overlays=False
   space.region_3d.view_perspective='CAMERA';space.shading.type='MATERIAL'
 bpy.context.preferences.filepaths.save_version=1
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'models'/(path+'.blend')),compress=True)
def house():
 getattr(hs,name.lower())()
 groups=hs.F
 if 'only-far' in args:
  skyline(groups)
  return
 mat,colors=bake(name,groups,size,22)
 meshes(groups,hero,mat,colors)
 batch([f for arr in groups.values() for f in arr],mat,colors,'')
 skyline(groups)
 if 'quick' not in args:
  shadow=[x for faces in groups.values() for x in faces]
  from collections import defaultdict
  hs.F=defaultdict(list);hs.group('Sunwash');hs.slab(0,0,-.005,68,68,0xdeb573,hs.EARTH,22)
  meshes(hs.F,studio,*bake(name+' • sunwash',hs.F,1536,23,shadow))
 main=camera('01   Lane',*views[name])
 cameras={name:main}
 for key,params in detail.get(name,{}).items():cameras[key]=camera(key,*params)
 save(main,name)
 for key,cam in cameras.items():
  if key in args or 'all' in args:
   render(cam,key,*( (960,604) if 'draft' in args else (1590,996)))
 if 'proof' in args:
  studio.objects['Sunwash'].hide_render=True
  render(main,name+'-blender',1260,798)
views={'Lac':((-7.44,-15.751,5.46),(0,-.04,2.242),42)}
detail={'Lac':{'Threshold':((-.836,-3.781,1.47),(.716,-.92,1.35),31),'Veranda':((-4.98,-2.11,1.07),(1.01,-1.79,1.42),22),'Kolam':((-.98,-2.87,1.761),(.326,-1.851,.441),36),'Parakeet':((.48,-2.167,1.496),(1.257,-.96,1.702),39)}}
views.update(Reed=((-7.32,-13.26,4.71),(0,0,2.2),42),Indigo=((8.61,-13.72,4.388),(0,0,2.14),43),Rain=((-6.22,-18.244,9.825),(0,0,1.97),43),Sheaf=((-10.526,-19.05,5.159),(0,0,2.483),42))
detail.update(Rain={'Court':((-.61,-3.561,1.589),(.19,.499,1.699),21),'Rooflight':((3.036,-5.975,14.47),(0,0,1.9),33)},Indigo={'Cloth':((.431,-4.873,1.461),(2.74,-.642,1.71),38)},Sheaf={'Harvest':((-6.895,.164,1.251),(-1.82,-.711,1.629),24),'Measure':((-1.135,-3.17,1.524),(-3.851,-1.42,.794),37)},Reed={'Eaves':((-.96,-5.164,1.576),(-2.397,-1.301,1.958),37)})
if name=='Lane':exec((root/'src/studio.py').read_text())
else:house()
