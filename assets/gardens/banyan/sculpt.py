"""Remesh all grounded wood into a single skin in a private Blender process."""
from pathlib import Path
import sys
import bpy
import numpy as np
from mathutils import Vector

assert bpy.app.background, "Run through rebuild.sh, never in a live scene"
here = Path(__file__).resolve().parent
work = here.parent / ".work/fig"
sys.dont_write_bytecode = True
sys.path.insert(0, str(here))
sys.path.append(str(work / "lib"))
from scipy.interpolate import PchipInterpolator, CubicSpline
from heart import paths

bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces = [], []
tracks = []
for j, path in enumerate(paths):
    path = np.array(path, dtype=float)
    path[:, 1] *= -1  # Blender north
    knots = np.r_[0, np.linalg.norm(np.diff(path[:, :3], axis=0), axis=1).cumsum()]
    curve = CubicSpline(knots, path[:, :3], bc_type="natural")
    radius = PchipInterpolator(knots, path[:, 3])
    sample = np.linspace(0, knots[-1], max(12, round(knots[-1] * 3)))
    z = np.linspace(0, knots[-1], round(knots[-1] * 8))
    tracks.append(np.column_stack((curve(z),radius(z),z,np.full_like(z,j))))
    n = 34 if max(path[:, 3]) > 1.5 else 16
    prev = None
    for k, d in enumerate(sample):
        t = Vector(curve(d,1)).normalized()
        a = t.orthogonal().normalized() if not k else (a-t*a.dot(t)).normalized()
        b = t.cross(a)
        center = Vector(curve(d))
        r = radius(d)
        ring = []
        for i in range(n):
            q = (i/n)*2*np.pi + .025*d
            # Unequal flutes twist slowly along the wood. Their scale is
            # independent of the changes in cross-section at the forks.
            tilt = .24*np.sin(.48*d+j) + .062*d+j
            relief = .081*np.sin(4*q-tilt) + .044*np.sin(7*q+tilt) + .03*np.sin(10*q-2*tilt)
            v = center + (a*float(np.cos(q))+b*float(np.sin(q)))*float(r*(1+relief))
            ring.append(len(vertices))
            vertices.append(tuple(v))
        if prev is None:
            faces.append(ring[::-1])
        else:
            for i in range(n):
                h = (i+1)%n
                faces.append((prev[i],prev[h],ring[h],ring[i]))
        prev = ring
    faces.append(prev)

mesh = bpy.data.meshes.new("Aal · guides")
mesh.from_pydata(vertices, [], faces)
obj = bpy.data.objects.new("Aal · heart", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
mesh.remesh_voxel_size = .119
mesh.remesh_voxel_adaptivity = 0
bpy.ops.object.voxel_remesh()
print('Continuous wood',len(mesh.vertices),flush=True)
for kind, params in [
    ("SMOOTH", dict(factor=.77, iterations=6)),
    ("TRIANGULATE", {}),
    ("DECIMATE", dict(ratio=min(1, 74500/(len(mesh.polygons)*2)))),
    ("SMOOTH", dict(factor=.36, iterations=2))]:
    mod = obj.modifiers.new(kind, kind)
    for key,value in params.items():
        setattr(mod,key,value)
    bpy.ops.object.modifier_apply(modifier=mod.name)
mesh = obj.data
mesh.calc_loop_triangles()
p = np.array([v.co[:] for v in mesh.vertices],np.float32)
f = np.array([t.vertices[:] for t in mesh.loop_triangles],np.int32)
np.savez(work / "skin.npz", p=p, f=f, tracks=np.concatenate(tracks))
print('Finished', len(p),len(f),flush=True)
