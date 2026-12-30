"""A second, metric chart per cut for the in-game pigment detail.

The exporter splits corners and reorders vertices. Each corner has a
distinct padded atlas coordinate, so match the original cut by that key.
"""
import numpy as np

def attach(data, binary, parts, uv, size):
    # The saw runs along each pair of opposing edges. Carry the offset
    # through every section of an arched rail, including its curved knees.
    values=[]
    for faces in parts.values():
        for (a,b,c,d),ink,piece,_,run in faces:
            along=((b-a)+(c-d)).normalized()
            normal=(c-a).cross(d-b).normalized()
            across=normal.cross(along)
            width=across.dot((c+d-a-b)*.5)
            # Flat grain on stone. Quieter marks on fittings and enamels.
            if ink in ('gneiss','granite','sand','laterite'):kind=1
            elif ink in ('gold','brass','coir','peg','band'):kind=2
            elif ink in ('panel','flower','blossom'):kind=3
            else:kind=0
            seed=.1+.8*((piece*.61803398875)%1)
            for p in (a,b,c,d):
                values.append((run-4+(p-a).dot(along),(p-a).dot(across),width,kind+seed))
    cuts=np.asarray(values)
    assert np.max(np.abs(cuts))<8
    cuts=np.rint(cuts*(32767/8)).astype('<i2')
    def key(st):
        x,y=np.rint(st*size).astype('int32').T
        return x*size+y
    keys=key(uv.reshape(-1,2)*[1,-1]+[0,1])
    order=keys.argsort()
    keys=keys[order]
    assert np.all(keys[1:]>keys[:-1])
    binary=bytearray(binary)
    for mesh in data['meshes']:
        for prim in mesh['primitives']:
            acc=data['accessors'][prim['attributes']['TEXCOORD_0']]
            view=data['bufferViews'][acc['bufferView']]
            assert acc['componentType']==5126 and view.get('byteStride',8)==8
            offset=view.get('byteOffset',0)+acc.get('byteOffset',0)
            st=np.frombuffer(binary,'<f4',acc['count']*2,offset).reshape(-1,2)
            ids=key(st)
            del st
            match=keys.searchsorted(ids)
            assert np.all(keys[match]==ids)
            raw=cuts[order[match]].tobytes()
            prim['attributes']['_CUT']=len(data['accessors'])
            data['accessors'].append(dict(bufferView=len(data['bufferViews']),componentType=5122,
                 normalized=True,count=acc['count'],type='VEC4'))
            data['bufferViews'].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(raw),
                 byteStride=8,target=34962))
            binary.extend(raw)
    data['buffers'][0]['byteLength']=len(binary)
    return binary
