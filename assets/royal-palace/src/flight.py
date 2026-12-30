import bpy, math
from mathutils import Vector
def path(t):
    # Bird's eye on the tested south axis; slow just before emerging at the water stairs.
    if t<=.78:
        u=t/.78
        y=-21.8+40.8*(u-.045*math.sin(2*math.pi*u))
        h=1.94
    else:
        u=(t-.78)/.22
        progress=(1-(1-u)**1.45)
        y=19.+8.*progress
        h=1.94-2.32*progress
    drift=math.radians(-6)*math.sin(math.pi*t)**2
    tilt=.062+.145*math.exp(-((y+1.)*.138)**2)-.267*math.exp(-((y-16.)*.15)**2)
    return Vector((0,y,h)),Vector((drift,1,tilt))
def movie(s,root,bvh):
    folder=root/'cache'/'flight'
    folder.mkdir(exist_ok=True)
    cam=bpy.data.objects['Aisle']
    s.camera=cam;cam.data.lens=21
    s.cycles.samples=3;s.render.resolution_percentage=100
    s.render.resolution_x=1152;s.render.resolution_y=648
    s.render.use_persistent_data=True
    s.render.image_settings.file_format='PNG';s.render.image_settings.compression=10
    n=240
    for i in range(n):
        p,d=path(i/(n-1));assert bvh.find_nearest(p)[3]>.6
        cam.location=p;cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        s.render.filepath=str(folder/f'{i:04}.png')
        bpy.ops.render.render(write_still=True)
