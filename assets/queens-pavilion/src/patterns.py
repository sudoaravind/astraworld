"""Draw the friezes at native resolution. Units inside each design are local pixels."""
from math import *
from random import Random
from pathlib import Path
import subprocess
R=Random(223)
ink='#371e29'; och='#d7893d'; leaf='#247376'; pearl='#ffe4a2'; jade='#61b799'; rice='#ffedc2'; rose='#e05348'; sun='#ffcc62'
art=[]
def start(w,h,b):
    art.clear()
    art.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" stroke-linejoin="round" stroke-linecap="round"><rect width="100%" height="100%" fill="{b}"/>')
def save(f):
    art.append('</svg>')
    Path('textures/'+f+'.svg').write_text('\n'.join(art))
    subprocess.run(['node','-e',"""const fs=require('fs'),{Resvg}=require('./work/node_modules/@resvg/resvg-js');const n=process.argv[1];fs.writeFileSync('work/'+n+'.png',new Resvg(fs.readFileSync('textures/'+n+'.svg')).render().asPng())""",f],check=True)
def g(x,y,s=1,r=0,t=None):
    art.append(f'<g transform="translate({x:g} {y:g}) rotate({r:g}) scale({s:g} {(s if t is None else t):g})">')
def end():art.append('</g>')
def p(d,fill='none',edge=ink,w=3):
    art.append(f'<path d="{d}" fill="{fill}" stroke="{edge}" stroke-width="{w:g}"/>')
def line(d,col,w=3):p(d,'none',col,w)
def dot(x,y,r,col,edge='none',w=1):
    art.append(f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" fill="{col}" stroke="{edge}" stroke-width="{w:g}"/>')
def petal(x,y,s,a,c1=rose,c2=sun):
    g(x,y,s,a)
    p('M0 0 Q-48 -17 -26 -59 Q-9 -80 -3 -99 Q10 -78 20 -71 C49 -43 20 -3 0 0Z',c1,ink,3.5)
    p('M-2 -3 Q-19 -41 -5 -76 Q-27 -54 -18 -33 Q-24 -60 -5 -84 Q-34 -56 -26 -31 Q-25 -11 -2 -3',c2,'none')
    p('M3 -11 Q8 -38 1 -83 Q21 -55 16 -36 Q15 -52 9 -56 Q14 -24 3 -11',pearl,'none')
    end()
def bloom(x,y,s,a=0):
    g(x,y,s,a)
    for i in (-69,69,-39,39,0):petal(0,0,1 if abs(i)<40 else .82,i,'#cd3936' if i else rose,pearl if i else sun)
    for i in (-70,-40,0,40,70):petal(0,1,.5,i,'#fc9c55','#fff2bd')
    p('M-55 -14 Q-24 -16 0 0 Q32 -19 51 -18 Q17 15 0 9 Q-30 10 -55 -14',leaf)
    line('M-42 -10 Q0 23 42 -13',jade,4)
    dot(0,5,7,sun,ink,2); end()
def curl(x,y,s,r,flip=False):
    g(x,y,(-1 if flip else 1)*s,r,s)
    p('M1 2 C32 -77 98 -113 146 -87 Q181 -67 177 -44 Q173 -4 141 -3 C92 -1 92 -61 127 -62 C153 -66 161 -31 143 -31 Q122 -29 134 -45 Q108 -31 137 -21 C175 -17 172 -85 122 -84 Q68 -83 36 -31 Q65 -63 94 -57 Q70 -50 76 -39 Q81 -23 50 -20 Q77 -44 44 -24 L29 -14 Q57 -16 55 9 Q42 0 25 6Z',och,ink,3.5)
    line('M11 -6 Q77 -121 151 -81 M152 -12 Q123 -2 115 -20 M41 -28 Q75 -56 73 -52',pearl,4)
    p('M7 -17 Q8 -65 48 -90 Q24 -82 19 -67 Q27 -118 88 -118 Q71 -109 68 -97 Q36 -90 7 -17Z',leaf)
    line('M20 -59 Q38 -94 65 -102',jade,4)
    dot(158,-105,7,pearl);dot(144,-112,3,sun);end()
def heron(x,y,s,reflect=False):
    # The heron's neck folds back towards the sun under the raised wing.
    g(x,y,-s if reflect else s,0,s)
    for d in ('M-67 -19 L-45 56 L-89 105 L-113 109 M-89 105 L-103 116','M-18 -33 L-13 49 L13 96 L-2 109 M13 96 L42 100'):
        line(d,ink,13);line(d,och,7);line(d,pearl,2)
    p('M-274 4 Q-229 -49 -197 -65 Q-134 -117 4 -76 Q41 -67 83 -105 C132 -143 11 -134 18 -209 Q22 -273 93 -250 L141 -218 Q103 -214 75 -220 C18 -218 149 -166 155 -119 C159 -60 76 -35 49 -11 Q-16 49 -138 -1 Q-196 -17 -274 4Z','#f6d193',ink,7)
    p('M-214 -18 Q-18 30 50 -45 C119 -116 154 -102 63 -171 Q126 -124 101 -110 Q18 -28 -104 -56 L-187 -41Z','#94bbb0','none')
    line('M-108 -13 Q6 22 83 -48 C184 -130 79 -142 57 -190 Q39 -212 60 -221',rice,7)
    p('M60 -237 Q102 -245 110 -208 L231 -157 L118 -233Z',och,ink,4)
    p('M103 -226 L218 -164 L127 -224Z',sun,'none')
    line('M92 -225 L223 -160',ink,3)
    p('M-83 -180 Q-20 -251 50 -248 L34 -227 Q11 -253 -83 -180Z',rice,ink,3)
    line('M44 -231 Q7 -235 -68 -176 M31 -234 Q-29 -221 -39 -197',pearl,3)
    dot(76,-233,15,sun,ink,4);dot(78,-232,8,ink);dot(82,-236,3,'white')
    line('M-10 -67 Q67 -78 78 -111 M5 -59 Q64 -67 86 -102',och,4)
    p('M-4 -61 Q-18 -153 -109 -171 Q-210 -202 -282 -253 Q-264 -209 -206 -181 Q-245 -183 -276 -206 Q-252 -155 -213 -149 L-267 -159 Q-218 -111 -175 -108 Q-208 -102 -244 -110 Q-216 -80 -179 -81 L-227 -69 Q-146 -31 -91 -40 Q-54 -19 -4 -61Z','#fff1bd',ink,6)
    for j in range(6):
        g(-23-j*4,-64-j,1,j*8-15)
        p('M0 0 Q-55 -43 -174 -28 Q-65 -49 0 0Z',och,'none')
        line('M-64 -29 Q-108 -40 -156 -34',ink,2.5);end()
    p('M-8 -68 Q-19 -115 -113 -141 Q-87 -118 -89 -113 L-125 -116 Q-116 -106 -101 -103 L-138 -98 Q-89 -86 -8 -68Z','#5c9b93',ink,4)
    line('M-96 -129 Q-28 -100 -29 -90 M-91 -108 L-48 -95 M-93 -100 L-48 -87',rice,4)
    for i in range(7):
        dot(-12+13*i,-10-i*7,2,ink)
    end()
def fish(x,y,s,a):
    g(x,y,s,a)
    p('M-83 0 Q-127 -7 -140 -42 Q-96 -36 -79 -14 Q-9 -84 78 -4 Q31 52 -48 22 L-79 8 Q-99 32 -145 34 Q-112 0 -83 0Z',och)
    line('M-86 1 Q-30 -56 70 -6 M-80 0 Q-70 4 -43 8',sun,6)
    line('M32 -28 Q8 -12 31 17 M18 -30 Q-8 -11 21 19 M-35 -4 L-67 -19',ink,3)
    dot(50,-6,10,rice);dot(51,-6,6,ink);dot(53,-7,2,'white')
    for j in range(3):
        g(-10-15*j,-5,.5);line('M10 -13 Q-5 -1 10 8 M16 11 Q3 19 16 25',pearl,5);end()
    end()
def walk():
    start(3072,448,'#842f29')
    for y in (14,433):
        line(f'M0 {y} h3072',ink,28);line(f'M0 {y} h3072',och,16);line(f'M0 {y-4} h3072',pearl,4)
    for x in (0,3072):
        g(x,0,1 if x==0 else -1,0,1)
        line('M0 382 Q62 128 208 145 C351 166 157 296 319 351 Q387 383 513 324 C689 235 598 112 512 160 Q481 187 508 217 Q545 235 553 195 M304 342 Q383 294 370 210 Q343 97 498 88 M410 358 Q639 367 706 218',ink,15)
        line('M0 382 Q62 128 208 145 C351 166 157 296 319 351 Q387 383 513 324 C689 235 598 112 512 160 Q481 187 508 217 Q545 235 553 195 M304 342 Q383 294 370 210 Q343 97 498 88 M410 358 Q639 367 706 218',sun,7)
        for i,j,s,a in ((34,287,1,142),(125,175,.97,212),(220,151,1,39),(268,280,.78,-43),(378,253,1,39),(471,346,.87,-59),(593,248,.75,27),(550,340,.88,76)):
            petal(i,j,s,a,leaf,jade)
        bloom(370,212,1.35,-12)
        bloom(702,219,1.54,18)
        curl(787,142,.8,-30)
        curl(734,315,.68,174,True)
        end()
    # A long field of dark green water breaks the vermilion ground.
    p('M802 315 Q1011 304 1037 157 Q1081 17 1365 58 Q1550 114 1788 50 Q2020 29 2079 223 Q2105 295 2270 332 Q2120 431 1904 395 Q1536 372 1083 402 Q884 403 802 315Z','#12474c',ink,9)
    line('M819 319 Q1027 308 1047 159 Q1093 27 1366 67 M1812 56 Q2004 37 2073 229 Q2110 302 2257 333',sun,5)
    for i in range(45):
        x=R.randrange(995,2050);y=R.randrange(302,386)
        line(f'M{x} {y} q26 -6 {R.randrange(30,112)} -1',R.choice((jade,leaf,och)),R.randrange(2,6))
    heron(1259,281,.86);heron(1803,282,.79,True)
    for x,s in ((1536,1),(946,.48),(2110,.67)):
        line(f'M{x} 354 q-40 -57 2 -132',sun,6);bloom(x,235,s*1.25)
    fish(1423,351,.53,-14);fish(1631,344,-.46,13)
    for i in range(4):
        dot(1502+i*8,312-i*15,6-i,sun)
    for x in range(32,3072,64):
        for y in (41,405):
            if y==41 or abs(x-1536)>600:dot(x,y,4.7,pearl,ink,1)
    save('Reedwater')
    start(3072,224,'#173f43')
    for i in range(6):
        g(i*512+256,144)
        for k in (-1,1):
            curl(16*k,18,1.18,-6*k,k<0)
            dot(k*190,18,10,rose,ink,3)
        bloom(0,6,1);end()
    for y in (9,212):
        line(f'M0 {y} h3072',och,16);line(f'M0 {y} h3072',sun,3)
    save('Runner')
    start(1024,512,'#782d24')
    line('M0 24 H1024 M0 48 H1024',sun,8)
    line('M0 424 C312 491 358 210 680 248 Q891 373 1013 195',ink,35)
    line('M0 424 C312 491 358 210 680 248 Q891 373 1013 195',och,23)
    line('M0 421 C312 491 358 205 680 245 Q891 368 1013 195',sun,6)
    curl(34,365,2.22,-8);curl(359,233,1.3,-1);curl(683,195,1.31,27)
    petal(141,385,1.36,72,leaf,jade)
    for i in range(8):dot(400+i*28,90,7,rice)
    save('Bracket')
def lotus():
    start(1024,1024,'#361e29');g(512,512)
    for r,c in [(508,och),(496,ink),(489,sun),(478,leaf),(416,ink),(411,och),(399,'#862827')]:dot(0,0,r,c)
    for i in range(32):
        g(0,0,1,360*i/32);petal(0,-424,.49,0,och,rice);end()
    for i in range(16):petal(0,0,3.97,i*22.5,leaf,jade)
    for i in range(16):petal(0,0,3.19,i*22.5+11.25,rose,pearl)
    dot(0,0,179,ink,och,10)
    for i in range(12):petal(0,0,1.62,30*i,och,pearl)
    dot(0,0,52,sun,ink,8);dot(0,0,29,rice,och,7);end()
    save('Open-lily')
if __name__=='__main__':
    walk();lotus()
