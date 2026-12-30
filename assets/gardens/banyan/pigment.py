"""Wrap Kadali's brush stock with the grain and paint directional light into it."""
import sys
from pathlib import Path
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
work = here.parent / ".work/fig"
sys.dont_write_bytecode = True
sys.path.insert(0, str(here))
sys.path.append(str(work / "lib"))
import xatlas
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from light import colour

size = 3072
bank = np.load(work / "skin.npz")
p, f, guides = bank["p"], bank["f"], bank["tracks"]
net = coo_matrix((np.ones(f.size), (f.flatten(),np.roll(f,1,axis=1).flatten())),shape=(len(p),len(p)))
_, labels = connected_components(net,directed=False)
if labels.max():
    print('Skin components',np.bincount(labels),flush=True)
    ids = np.bincount(labels).argmax()
    f = f[labels[f[:,0]]==ids]
    orig, inverse = np.unique(f,return_inverse=True)
    p = p[orig]
    f = inverse.reshape(f.shape).astype(np.int32)

atlas = xatlas.Atlas()
atlas.add_mesh(p, f.astype(np.uint32))
pack = xatlas.PackOptions()
pack.resolution,pack.padding = size,7
atlas.generate(pack_options=pack)
remap,ids,tex = atlas[0]
assert np.array_equal(remap[ids], f)
uv = tex[ids]
print('Unwrapped',len(p),len(f),flush=True)

# Compute ambient contact in the folds of the root wall. The rays see only
# the woody skeleton. The moving boundary of the canopy is painted below.
tree = BVHTree.FromPolygons(p.tolist(),f.tolist(),all_triangles=True)
normal = np.zeros_like(p)
a,b,c = p[f].transpose(1,0,2)
for i in range(3):
    np.add.at(normal, f[:,i], np.cross(b-a,c-a))
normal /= np.maximum(1.e-6,np.linalg.norm(normal,axis=1)[:,None])
origin = p+.025*normal
def obscured(q,n):
    q,n = Vector(q),Vector(n)
    u = n.orthogonal().normalized()
    v = n.cross(u)
    value = 0.
    for x,y,h in directions:
        d = tree.ray_cast(q,n*h+u*x+v*y,5.)[-1]
        if d is not None:
            value += (1-d/5)
    return value/len(directions)

directions = [(float(np.cos(i*2.4)), float(np.sin(i*2.4)),.23+i*.104) for i in range(9)]
ao = np.array([obscured(q,n) for q,n in zip(origin,normal)],np.float32)
# Let the grain follow the strongest one or two local growth directions.
# At a fork the same pigment is blended over both arms.
coords, gap = [], []
for j in range(int(guides[:,-1].max())+1):
    path = guides[guides[:,-1]==j]
    t = np.gradient(path[:,:3],axis=0)
    t /= np.linalg.norm(t,axis=1)[:,None]
    u = Vector(t[0]).orthogonal().normalized()
    frame = []
    for w in t:
        w=Vector(w)
        u=(u-w*u.dot(w)).normalized()
        frame.append(tuple(u))
    U=np.array(frame)
    V=np.cross(t,U)
    dist,k = cKDTree(path[:,:3]).query(p)
    offset = p-path[k,:3]
    dot=lambda axis: np.sum(offset*axis[k],axis=1)
    turn=np.arctan2(dot(V),dot(U))/(2*np.pi)
    along=(path[k,4]+dot(t))/7.8+j*.41
    coords.append(np.stack([turn,along],axis=-1))
    gap.append(dist-path[k,3])
gap = np.array(gap)
weight = np.exp(-5.4*(gap-gap.min(axis=0)))
weight /= weight.sum(axis=0)
stock = np.asarray(Image.open(here.parents[1] / "pink-tree/textures/Cambium.png").convert('RGB'),np.float32)
stock = (stock[:,:,0]*.37+stock[:,:,1]*.63-132)/68
# Repeated brushlets were very small on the far side of the grown props.
# Give each path one complete turn of the sheet, staggered along its grain.
broad = gaussian_filter(stock, (3.1,1.6), mode='wrap')
fine = gaussian_filter(stock, (.95,.7), mode='wrap')
print('Paint projections ready',flush=True)

# Bake surface pigments at texel centres. Process small groups to bound
# the memory cost of atlas triangles whose long side crosses the image.
xy = uv.copy()
xy[:,:,1] = 1-xy[:,:,1]
xy = xy*size-.5
img = np.zeros((size,size,3),np.uint8)
for start in range(0,len(f),768):
    tri=f[start:start+768]
    st=xy[start:start+768]
    lo=st.min(axis=1).astype(int).clip(0,size-1)
    wh=np.ceil(st.max(axis=1)).astype(int).clip(0,size-1)-lo+1
    num=wh.prod(axis=1)
    i=np.repeat(np.arange(len(tri)),num)
    j=np.arange(len(i))-(np.cumsum(num)-num)[i]
    x,y=lo[i].T
    px,py=x+j%wh[i,0], y+j//wh[i,0]
    inv = np.linalg.pinv(np.concatenate((st,np.ones((*st.shape[:2],1))),axis=-1))
    bary=np.einsum('ij,ijk->ik',np.stack((px,py,np.ones(len(i))),axis=1),inv[i])
    ok=bary.min(axis=1)>=-1e-6
    i,bary=i[ok],bary[ok]
    cuts = np.zeros(len(i))
    for channel, field in zip(coords,weight):
        w=field[tri]
        use=(w.max(axis=1)>.004)[i]
        if not use.any():continue
        idx=i[use]
        q=channel[tri]
        q[:,:,0]-=np.rint(q[:,:,0]-q[:,0:1,0])
        u,v=np.einsum('ij,ijk->ik',bary[use],q[idx]).T
        share=np.sum(bary[use]*w[idx],axis=1)
        cut=map_coordinates(broad,[-v*465,u*1024],mode='grid-wrap',order=1)
        cut+=.24*map_coordinates(fine,[v*795,u*2048],mode='grid-wrap',order=1)
        cuts[use]+=share*cut*.74
    def interp(values):
        return np.einsum('ij,ijk->ik',bary,values[tri[i]])
    result=colour(interp(p),interp(normal),cuts,interp(ao[:,None])[:,0])
    img[py[ok],px[ok]]=result.clip(1,255)
empty=img[:,:,0]==0
iy,ix=distance_transform_edt(empty,return_distances=False,return_indices=True)
img[empty]=img[iy[empty],ix[empty]]
Image.fromarray(img).save(work / "Bark.jpg",quality=94,subsampling=0)
np.savez(work / "mapped.npz",p=p,f=f,uv=uv)
print('Finished',flush=True)
