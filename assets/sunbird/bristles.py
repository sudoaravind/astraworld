"""Build a seamless dry-brush tile at three scales for the plumage."""
import math
import random
import numpy as np
import bpy

def paper(folder):
    # As in the Lotus Court paintings, load a flat brush and pull it across
    # the surface. Each hair breaks off independently at the end of a stroke.
    size = 1024
    layer = np.zeros((size, size), dtype=np.float32)
    rng = random.Random(882)
    r = rng.random
    for count, length, opacity in [(590,120,.92), (2150,50,.67), (5300,23,.48)]:
        for _ in range(count):
            x,y = size*r(), size*r()
            a = -.26+.42*r()+(.98 if r()<.18 else 0)
            c,s = math.cos(a), math.sin(a)
            width = (.47+1.2*r())*length
            h = width*(.055+.25*r())
            bend = (r()-.5)*h*.31
            load = r()*2-1
            for j in range(int(h)+1):
                w = j/h-.5
                start = width*(w*.23+.16*r()+.2*abs(w))
                end = width*(1-.21*r()-.37*abs(w)+(.15 if r()>.93 else 0))
                value = load+.32*(r()-.5)
                strength = .17 if r()<.09 else opacity
                t = np.arange(start,end,.7)
                b = j+bend*np.sin(4*t/width)
                u = (x+t*c+b*s).astype(int)%size
                v = (y+t*s-b*c).astype(int)%size
                layer[v,u] += strength*(value-layer[v,u])

    # Blue-green in the skips, warm at the start of a fresh stroke.
    gain = np.clip(layer[:,:,None]*[.35,.266,.206]+[.785,.797,.808],.35,1.)
    image = bpy.data.images.new("Flat brush • pigment",width=size,height=size,alpha=False)
    image.colorspace_settings.name = 'sRGB'
    data = np.ones((size,size,4),dtype=np.float32)
    data[:,:,:3] = 1.055*gain**(1/2.4)-.055
    image.pixels.foreach_set(data.ravel())
    image.filepath_raw = str(folder/'Bristles.png')
    image.file_format='PNG'
    image.save()
    image.pack()
    return image
