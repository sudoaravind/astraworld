import bpy,math,os,sys
from mathutils import Vector
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
def reset():
    assert bpy.app.background
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.unit_settings.system='METRIC'
    s.render.engine='CYCLES'
    s.cycles.use_denoising=False
    s.cycles.max_bounces=0
    s.cycles.use_adaptive_sampling=False
    s.view_settings.view_transform='Standard'
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.threads_mode='FIXED';s.render.threads=3
    s.render.film_transparent=False
    s.world=bpy.data.worlds.new('Humid daylight')
    s.world.use_nodes=True
    n=s.world.node_tree.nodes;l=s.world.node_tree.links
    sky=next(k for k in n if k.type=='BACKGROUND')
    env=n.new('ShaderNodeTexEnvironment')
    env.image=bpy.data.images.load(str(root/'cache'/'Air.jpg'))
    env.image.pack()
    l.new(env.outputs[0],sky.inputs[0])
    return s
views={
 'Three courts':((28,-174,152),(0,20,.96),36.5,1920,986),
 'Terrace':((0,-192,32),(0,10,3.7),33,1920,741),
 'Standard':((34,-35.61,7.39),(17,-12,6.65),31,1740,1044),
 'Kolam':((.22,-7.264,3.476),(-.14,-5.69,1.04),25,1480,942),
 'Eave':((23.16,-4.4,12.45),(10,.8,7.89),42,1260,842),
 'Offering':((-1.013,-8.26,1.67),(.3,-5.995,1.26),25,1512,976),
 'Lintel':((.43,-16.75,1.015),(.238,-3.72,3.39),23,1670,996),
 'River':((-25.7,-46.34,.14),(.14,-8.013,5.89),32,1770,945),
 'Proof':((12.5,-28.,7.18),(0,0,5.18),30,1584,915),
 'First light':((-19.7,-39.2,1.13),(.5,-6.66,6.08),34.5,1734,972),
 'Silk':((3.81,-10.04,2.49),(6.2,-5.88,4.01),26,1450,993),
 'Gold seam':((-1.27,-8.609,2.29),(.49,-6.47,4.95),26,1520,981),
 'Passage':((-.64,-16.1,1.67),(.1,2.68,2.45),27,1612,996),
 'Hall':((17.4,-33,9.84),(0,0,5.5),34,1750,977),
 'Threshold':((-.72,-20.26,1.37),(.78,0,3.08),25,1584,980),
 'Aisle':((.29,-6.41,1.67),(-.57,9.6,2.37),20,1536,954),
 'Durbar':((3.1,-1.73,1.68),(-9.5,.1,3.44),23,1620,1010),
 'Chamber':((61.775,30.257,1.561),(61.19,33.41,1.894),19,1550,963),
 'West gallery':((-21.51,19.41,1.658),(-33.14,39.63,1.45),24,1520,980),
 'Portico':((.47,-9.915,1.646),(.063,1.78,3.744),18,1670,915),
 'Wing':((48.28,12.98,2.46),(60,31,2.97),24,1550,918),
 'Courtyard':((2.29,45.96,2.02),(5,23.8,1.18),22,1600,948),
 'Frieze':((-.778,-14.038,2.18),(-2.033,-13.732,2.51),49,1250,1280),
 'Screen':((-21.7,9.75,1.29),(-22.26,36.6,2.23),24,1632,985),
 'Joinery':((.62,-8.85,3.9),(1.72,-6.45,4.93),40,1390,1100),
 'Pool':((-43.75,13.75,-1.1),(-55.8,32.61,1.98),24,1536,949),
 'Ridge':((14.65,-15.41,10.25),(5.81,0,9.38),43,1536,950),
 'Long view':((.24,-44,6.1),(0,-2,5.01),22,1740,893),
 'Lantern':((-3.281,-7.983,2.783),(-3.423,-6.945,2.71),53,1228,1300),
 'Water stairs':((53.33,-3.79,2.36),(59.7,11.473,.72),29,1656,1016),
 'East doorway':((61.695,27.41,1.872),(61.912,33.23,1.993),26,1520,940),
 'Audience':((-5.855,-11.39,2.2),(.127,1.79,3.55),19,1680,945),
 'Parakeet':((.299,-15.024,2.195),(-2.043,-13.72,2.086),34,1350,1173),
 'The turn':((-20.81,41.79,2.16),(-42,22.69,.456),22,1496,982),
 'North court':((8.4,11.6,2.106),(5.12,35.7,.21),21,1536,948),
 'Gate':((-10.87,-30.76,4.114),(.6,-13.4,3.014),31,1520,1016),
 'Banners':((34,-33,7.39),(16,-12,6.08),31,1560,960),
 'Lamps':((-3.082,-1.7,2.33),(-10.3,-.1,3.225),42,1520,981),
 'Rooms':((1.82,43.991,1.78),(22.89,45.19,2.3),23,1536,950),
}
def material(tex):
    m=bpy.data.materials.new('Palm lacquer · fixed sun')
    m.use_nodes=True
    n=m.node_tree.nodes;l=m.node_tree.links;n.clear()
    def node(kind,x,y):
        r=n.new('ShaderNode'+kind);r.location=x,y;return r
    col=node('VertexColor',-530,-130);col.layer_name='Wash'
    t=node('TexImage',-530,245);t.image=bpy.data.images.load(str(tex));t.image.pack()
    a=node('MixRGB',-178,150);a.blend_type='MULTIPLY';a.inputs[0].default_value=1.
    l.new(t.outputs['Color'],a.inputs[1]);l.new(col.outputs['Color'],a.inputs[2])
    b=node('Emission',49,150);l.new(a.outputs[0],b.inputs[0])
    out=node('OutputMaterial',268,150);l.new(b.outputs[0],out.inputs[0])
    return m
def cameras(scene):
    # Soft depth in the review set. The material is exported before the set is added.
    # The "Proof" camera disables it to compare the raw painted assets.
    for mat in {o.data.materials[0] for o in scene.objects if o.type=='MESH'}:
        graph=mat.node_tree
        for em in list(graph.nodes):
            if em.type not in {'EMISSION','BACKGROUND'}:continue
            if not em.inputs[0].is_linked:continue
            source=em.inputs[0].links[0].from_socket
            h=graph.nodes.new('ShaderNodeMixRGB');h.name='Distance tint'
            h.inputs[2].default_value=(.239,.488,.548,1)
            lens=graph.nodes.new('ShaderNodeCameraData')
            veil=graph.nodes.new('ShaderNodeMapRange');veil.name='Studio distance'
            veil.inputs[1].default_value=11.
            veil.inputs[2].default_value=129.
            veil.inputs[3].default_value=0.
            veil.inputs[4].default_value=.105
            h.location=em.location.x-195,em.location.y
            lens.location=h.location.x-410,h.location.y+364;veil.location=h.location.x-198,h.location.y+464
            graph.links.new(source,h.inputs[1]);graph.links.new(lens.outputs['View Distance'],veil.inputs[0])
            graph.links.new(veil.outputs[0],h.inputs[0]);graph.links.new(h.outputs[0],em.inputs[0])

    stage=bpy.data.collections.new('STUDY · cameras and matte');scene.collection.children.link(stage)
    for key,(p,target,lens,w,h) in views.items():
        cam=bpy.data.cameras.new(key);o=bpy.data.objects.new(key,cam);stage.objects.link(o)
        o.location=p;o.rotation_euler=(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler()
        cam.lens=lens;cam.clip_start=.016;cam.clip_end=600
        cam.passepartout_alpha=1.
    # A single seamless studio matte continues below the entire building, visible in the empty basins.
    mesh=bpy.data.meshes.new('Matte')
    mesh.from_pydata([(-440,-440,-2.11),(440,-440,-2.11),(440,440,-2.11),(-440,440,-2.11)],[],[[0,1,2,3]])
    mat=bpy.data.materials.new('Deep jade · matte');mat.use_nodes=True
    g=mat.node_tree;g.nodes.clear()
    emit=g.nodes.new('ShaderNodeEmission');out=g.nodes.new('ShaderNodeOutputMaterial')
    g.links.new(emit.outputs[0],out.inputs[0])
    tex=g.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(root/'cache'/'Studio.jpg'));tex.image.pack()
    tex.extension='EXTEND'
    uv=mesh.uv_layers.new(name='Backdrop')
    for loop in mesh.loops:
        x,y,z=mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(.5+x/307.2,.5+(y-20)/204.8)
    g.links.new(tex.outputs[0],emit.inputs[0])
    # A brushed presentation board below all three apertures, with a little reflected colour.
    # Keep the finish independent of the export and avoid any in-world surface.
    scene.cycles.max_bounces=1;scene.cycles.glossy_bounces=1
    mirror=g.nodes.new('ShaderNodeBsdfAnisotropic')
    mirror.inputs['Roughness'].default_value=0
    mirror.inputs[0].default_value=(.52,.79,.72,1.)
    coords=g.nodes.new('ShaderNodeTexCoord')
    scale=g.nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(.21,2.85,.08)
    noise=g.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.32
    noise.inputs['Detail'].default_value=1.4
    bump=g.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.56;bump.inputs['Distance'].default_value=.096
    g.links.new(coords.outputs['Object'],scale.inputs[0]);g.links.new(scale.outputs[0],noise.inputs[0])
    g.links.new(noise.outputs['Fac'],bump.inputs['Height']);g.links.new(bump.outputs[0],mirror.inputs['Normal'])
    blend=g.nodes.new('ShaderNodeMixShader');blend.name='Board sheen'
    blend.inputs[0].default_value=.47
    g.links.new(emit.outputs[0],blend.inputs[1]);g.links.new(mirror.outputs[0],blend.inputs[2])
    g.links.new(blend.outputs[0],out.inputs[0])
    mesh.materials.append(mat);stage.objects.link(bpy.data.objects.new('Backdrop · excluded from GLB',mesh))
def view(s,key,width=0,samples=8):
    p,t,lens,w,h=views[key]
    for m in bpy.data.materials:
        if m.node_tree and (veil:=m.node_tree.nodes.get('Studio distance')):
            veil.inputs[4].default_value=0. if key in {'Proof','Three courts'} else .105
        if m.node_tree and (board:=m.node_tree.nodes.get('Board sheen')):
            board.inputs[0].default_value=0. if key=='Proof' else (.14 if key=='Three courts' else .47)
    board=next(o for o in s.objects if o.name.startswith('Backdrop'))
    board.hide_render=key=='Proof'
    # Proof is the raw object, on solid petrol blue regardless of shot distance.
    bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND')
    if key=='Proof':
        for link in list(bg.inputs[0].links):s.world.node_tree.links.remove(link)
        bg.inputs[0].default_value=(.045,.102,.123,1.)
    elif not bg.inputs[0].is_linked:
        tex=next(n for n in s.world.node_tree.nodes if n.type=='TEX_ENVIRONMENT')
        s.world.node_tree.links.new(tex.outputs[0],bg.inputs[0])
    s.camera=bpy.data.objects[key];s.camera.location=p;s.camera.data.lens=lens
    s.camera.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x=width or w;s.render.resolution_y=round(h*(width or w)/w);s.render.resolution_percentage=100
    s.cycles.samples=samples
    s.render.filepath='//render/'+key+'.png'
def shots(scene,keys,folder,extra='',width=0,samples=8):
    for key in keys:
        view(scene,key,width,samples)
        scene.render.filepath=str(root/folder/(extra+key+'.png'))
        bpy.ops.render.render(write_still=True)
