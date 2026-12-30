"""Render portrait plates or the animation with Blender in background mode."""
import bpy,os,sys
from pathlib import Path
from mathutils import Vector as V
D=Path(__file__).resolve().parent
s=bpy.context.scene
s.cycles.use_denoising=True
c=s.camera
def aim(pt):
    c.rotation_euler=(V(pt)-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.dof.focus_distance=(V(pt)-c.location).length-.007
def render(name):
    s.render.filepath=str(D/(name+'.png'))
    bpy.ops.render.render(write_still=True)
if 'loop' in sys.argv:
    s.render.resolution_percentage=55
    s.cycles.samples=3
    s.cycles.max_bounces=2
    s.render.use_motion_blur=True
    s.render.motion_blur_shutter=.31
    folder=D/'.work'/'frames'
    folder.mkdir(exist_ok=True,parents=True)
    s.render.filepath=str(folder/'bird-')
    s.render.use_overwrite=False
    s.frame_end=359
    bpy.ops.render.render(animation=True)
else:
    s.render.resolution_percentage=100
    s.cycles.samples=24
    s.frame_set(0)
    render('Flight')
    s.frame_set(3)
    c.location=(0,.17,.065)
    c.data.lens=40
    aim((0,.002,-.002))
    render('Fan')
    s.frame_set(203)
    c.location=(.15,-.093,.013)
    c.data.lens=50
    aim((0,0,-.003))
    render('Perched')
    s.frame_set(206)
    head=next(o for o in s.objects if o.name.startswith('02   Gaze'))
    center=head.matrix_world.translation+V((0,-.004,.0038))
    c.location=center+V((.133,-.049,.014))
    c.data.lens=89
    aim(center)
    c.data.dof.aperture_fstop=28
    c.data.dof.focus_distance=(center-c.location).length-.0059
    render('Face')
