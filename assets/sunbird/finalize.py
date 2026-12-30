"""Open the isolated scene library in a Blender background instance, save a normal UI file."""
import bpy
from pathlib import Path
D=Path(__file__).resolve().parent
sc=next(s for s in bpy.data.scenes if s.name.startswith('Sunbird'))
win=bpy.context.window
win.scene=sc
base=next(ob for ob in sc.objects if ob.name.startswith('Sunbird'))
bpy.context.view_layer.objects.active=base
base.select_set(True)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active
        s.clip_start=.0006
        s.overlay.show_overlays=False
        s.shading.color_type=next(e.identifier for e in s.shading.bl_rna.properties['color_type'].enum_items if e.identifier=='MATERIAL')
        s.region_3d.view_distance=.132
        s.region_3d.view_location=(0,0,0)
        s.region_3d.view_rotation=sc.camera.rotation_euler.to_quaternion()
        s.region_3d.view_perspective=next(e.identifier for e in s.region_3d.bl_rna.properties['view_perspective'].enum_items if e.identifier=='CAMERA')
        s.region_3d.view_camera_zoom=9
    if area.type=='PROPERTIES':
        s=area.spaces.active
        s.context=next(e.identifier for e in s.bl_rna.properties['context'].enum_items if e.identifier=='OBJECT')
sc.frame_set(0)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Sunbird.blend'),compress=True)
