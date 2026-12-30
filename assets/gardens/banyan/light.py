"""Indigo hollows, moss and a narrow break in the canopy."""
import numpy as np
from numpy import sin, cos

def ramp(x):
    a=np.clip(x,0,1)
    return a*a*(3-2*a)

def ink(rgb):
    return np.array(list(bytes.fromhex(rgb)),np.float32)

def glaze(base,surface,amount):
    return base+(surface-base)*amount[:,None]

def stipple(u,v):
    # Two passes with the rounded end of the brush. Scatter within a
    # staggered grid, then break the edge of each stamp with the grain.
    i,j = np.floor(u),np.floor(v)
    a,b = u-i-.5,v-j-.5
    phi = i*34.7+j*91.2
    a += .21*sin(phi)
    b += .24*cos(1.7*phi)+.23*a
    return (.25+.15*sin(5*phi))-np.sqrt(a*a+1.36*b*b)

def colour(points,normals,stroke,occlusion):
    x,y,h = points.T
    nx,ny,nz = (normals / np.maximum(1e-5,np.linalg.norm(normals,axis=1)[:,None])).T
    sun = -.55*nx-.42*ny+.78*nz
    # Shadow first. Split the form with broken, hard-edged colour planes.
    # Keep blue bounce on the underside instead of lifting the hollows.
    tooth = .185*stroke+.029*sin(x*9+2*y-h*5)
    side = sun+tooth
    pigment=glaze(ink("101324"),ink("2e233e"),ramp(4.6*(side+.51)))
    pigment=glaze(pigment,ink("48273c"),ramp(4.3*(side+.09)))
    pigment=glaze(pigment,ink("704036"),ramp(5.1*(side-.44))*.84)
    bounce=ramp((.51*nx+.29*ny-.81*nz+.59*tooth-.07)*2.5)
    pigment=glaze(pigment,ink("154052"),.85*bounce)
    pigment=glaze(pigment,ink("2b5065"),.62*ramp((-.8*nz+.37*nx+tooth-.51)*3.9))
    # The outer edge of the diagonal is sharp in patches. Leave one long
    # accent across the sloping root and a much smaller one on the pier.
    beam=x-.49*h-.26*y+.23*stroke+.13*sin(x*2-h)
    shaft=ramp((2.29-np.abs(beam+1.53))*2.55)
    slit=ramp((.49-np.abs(beam+6.53))*4.5)
    echo=ramp((1.42-np.abs(beam-9.34))*2.32)
    leaves=.33*sin(.69*x-.11*h+.45*y)+.29*sin(1.76*y-.19*h)+.16*cos(x*2.71+y*2+h*1.2)+.21*stroke
    pool=ramp((shaft+.85*slit+.63*echo+.61*leaves-.36)*3.15)
    pigment=glaze(pigment,ink("b25d35"),pool*ramp((side+.24)*4.4))
    pigment=glaze(pigment,ink("ed9848"),pool*ramp((side-.11)*4.7))
    pigment=glaze(pigment,ink("ffe095"),pool*ramp((side-.54)*6.6)*ramp(1+leaves))
    rim=ramp((.171-np.abs(beam+3.39+tooth))*9)
    pigment=glaze(pigment,ink("ffbf5e"),rim*ramp(.81+side))
    # Age the bark where moisture collects, then feather moss over the
    # shoulders. The clumps follow wood height and normal through UV seams.
    wet=ramp((2.1+.38*stroke-h)*1.5)
    bank=ramp((9.15-h)*.36)
    shoulder=ramp((nz+.45*leaves-.33)*3.6)
    damp=.58*bank+.46*shoulder+.62*wet-.36*abs(nz-.44)+.29*leaves
    patina=glaze(ink("103939"),ink("416843"),ramp((side+.47)*2.8)*(.56+pool*.44))
    patina=glaze(patina,ink("9eae40"),pool*ramp((side-.24)*3))
    pigment=glaze(pigment,patina,ramp((damp+.15*stroke-.48)*6.4))
    u=x+.56*y-.23*h
    v=h+.29*y-.38*x
    cluster=.27*sin(u*3.73+v)+.23*cos(v*3.16+u*2)+.22*sin(4.6*y+v)
    u+=.112*sin(v*2.1+y)+.037*stroke
    v+=.26*cos(u*2.5)+.053*stroke
    fleck=np.maximum(stipple(3.7*u,5*v),stipple(9.3*u+.4,14*v-.1)-.13)
    edge=ramp((damp+cluster+.23*stroke-.73)*4)*ramp((fleck+.026*stroke)*13)
    lichen=glaze(ink("357566"),ink("d3cf5c"),ramp(side+.23+pool*.54))
    pigment=glaze(pigment,lichen,.48*edge)
    pigment=glaze(pigment,ink("0a2a32"),.86*ramp((.94-h+.15*stroke)*2.6))
    pigment*=np.clip(1.-1.21*occlusion[:,None],.32,1)
    return pigment * np.clip(1+.16*stroke[:,None],.75,1.3)
