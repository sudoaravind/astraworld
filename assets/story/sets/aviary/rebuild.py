# Blender 5.3. See README for the background build command.
"""The captive birds | chintz, enamel and boxwood for the palace interiors."""
from math import cos, sin, tau, pi, sqrt
from pathlib import Path
import sys
from random import Random
from functools import lru_cache

import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
glb = here.parents[3] / 'web/models/sets/aviary.glb'
rng = Random(308)
sides = (-1, 1)
ink, plum, red, coral = 0x19223b, 0x511d35, 0xb72939, 0xff7040
copper, honey, gilt, silk = 0xac4e28, 0xe78b38, 0xffc95a, 0xfff1b3
blue, lake, jade, leaf = 0x12334d, 0x116974, 0x22927b, 0x9cc74f
wood, ochre, sand = 0x78342b, 0xbf6135, 0xffb360

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
scene.unit_settings.system = 'METRIC'
scene.world = bpy.data.worlds.new('Indigo')
scene.world.color = (0.018, 0.042, 0.078)
if scene.world.node_tree:
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.01, 0.025, 0.048, 1)
paint = bpy.data.materials.new('Silk and enamel | linear pigment')
tree = paint.node_tree
tree.nodes.clear()
color = tree.nodes.new('ShaderNodeVertexColor')
color.layer_name = 'Pigment'
emit = tree.nodes.new('ShaderNodeEmission')
out = tree.nodes.new('ShaderNodeOutputMaterial')
color.location.x, out.location.x = -270, 230
tree.links.new(color.outputs[0], emit.inputs[0])
tree.links.new(emit.outputs[0], out.inputs[0])
paint.diffuse_color = (1, 1, 1, 1)
groups = {}
for key, title in [('S8', '08 | Kili'), ('S7', '07 | Sentries'), ('S9', '09 | Whistle'),
                   ('Hall', 'Shared gallery'), ('Study', 'Studio only | familiar marks')]:
    groups[key] = bpy.data.collections.new(title)
    scene.collection.children.link(groups[key])


def mix(a, b, t):
    t = min(1, max(0, t))
    return sum(round((a >> s & 255) * (1-t) + (b >> s & 255) * t) << s for s in (16, 8, 0))


@lru_cache(None)
def linear(dye):
    def decode(v):
        return v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(decode((dye >> s & 255)/255) for s in (16, 8, 0)) + (1,)


def blender(p):
    x, y, z = p
    return x, -z, y


def polar(a, r, y):
    return r*sin(a), y, r*cos(a)


class Inlay:
    """Build in Three coordinates. Keep connected faces and per-corner pigment in Blender."""
    def __init__(self, name, origin=(0, 0, 0), size=1):
        self.name, self.origin, self.size = name, origin, size
        self.verts, self.faces, self.tint = {}, [], []

    def face(self, dye, *pts):
        ids = []
        for p in pts:
            key = tuple(round(v*self.size, 6) for v in blender(p))
            ids.append(self.verts.setdefault(key, len(self.verts)))
        assert len(ids) == len(set(ids)), (self.name, pts)
        self.faces.append(ids)
        self.tint.extend([dye]*len(ids) if isinstance(dye, int) else dye)

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.verts), [], self.faces)
        pigment = mesh.color_attributes.new(name='Pigment', type='FLOAT_COLOR', domain='CORNER')
        pigment.data.foreach_set('color', [x for dye in self.tint for x in linear(dye)])
        mesh.materials.append(paint)
        assert not mesh.validate(), self.name
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = blender(self.origin)
        groups[self.name.split('_')[0]].objects.link(obj)
        return obj

    def band(self, profile, n=24, center=(0, 0, 0), axis='y', tilt=0):
        """Lathe a list of height, radius and pigment, with one broken streak of light."""
        x, y, z = center
        last = None
        for h, r, dye in profile:
            row = []
            for i in range(n):
                a = tau*i/n + tilt
                u, v = r*sin(a), r*cos(a)
                p = (x+h, y+v, z+u) if axis == 'x' else (x+u, y+h, z+v)
                sun = cos(a-(.64 if axis == 'x' else 1.93))
                c = mix(dye, ink, .24-.23*sun)
                row.append((p, mix(c, silk, .36*max(0, sun)**22) if r>.026 else c))
            if last:
                for i in range(n):
                    f = (last[i-1], last[i], row[i], row[i-1])
                    self.face([c for _, c in f], *(p for p, _ in f))
            last = row

    def stem(self, a, b, r, dye, n=5):
        t = (Vector(b)-Vector(a)).normalized()
        side = t.cross(Vector((1, 0, 0)) if abs(t.y) > .99 else Vector((0, 1, 0))).normalized()
        up = side.cross(t)
        edge = [r*(cos(tau*i/n)*up + sin(tau*i/n)*side) for i in range(n)]
        for i, v in enumerate(edge):
            u = edge[i-1]
            k = cos(tau*(i-.5)/n)
            c = mix(dye, silk if k > 0 else ink, (.29 if k > 0 else -.5)*k)
            self.face(c, Vector(a)+v, Vector(a)+u, Vector(b)+u, Vector(b)+v)

    def pearl(self, p, w, h, dye):
        x, y, z = p
        for i in range(5):
            def rim(j):
                return x+w*sin(j*tau/5), y, z+w*cos(j*tau/5)
            c = mix(dye, plum, .25+.23*cos((i+1)*tau/5))
            self.face([c, c, mix(dye, silk, .68)], rim(i), rim(i+1), (x, y+h, z))
            self.face([c, c, mix(dye, plum, .72)], rim(i+1), rim(i), (x, y-h, z))


# Center and scale in palace-hall.mjs. Keep the front three camera rays and the
# companion's empty swing clear. Dimensions for the canopy are relative to its cage.
hero = (0, 2.30, 8.8)
scale = 1.46


def canopy():
    m = Inlay('S8_Lotus parasol', hero, scale)
    # Fifteen hammered lobes with polished seams. The brass ribs live in the game.
    for i in range(15):
        for j in range(6):
            rows = []
            for k in (j, j+1):
                a = (i + k/6)*tau/15
                bulge = sin(pi*k/6)
                shade = .29-.21*sin(a)+.09*cos(a*3)+.24*(1-bulge)
                row = []
                for h, r, c in [(.523,.663,plum), (.558,.668,red), (.656,.631,coral),
                                (.803,.531,red), (.911,.363,0xda3940), (.984,.176,plum)]:
                    tone = mix(c, 0x3e1935, shade)
                    row.append((polar(a, r+.028*bulge, h), mix(tone, honey, .15*bulge**3)))
                rows.append(row)
            for b in range(len(rows[0])-1):
                patch = rows[0][b], rows[1][b], rows[1][b+1], rows[0][b+1]
                m.face([c for _, c in patch], *(v for v, _ in patch))
        a = i*tau/15
        seam = [polar(a, r, h) for r, h in [(.682,.538), (.644,.66), (.544,.808),
                                              (.376,.92), (.177,.995)]]
        for u, v in zip(seam, seam[1:]):
            m.stem(u, v, .010, gilt, 4)
        # Repeated repoussé lotus. The low point echoes the mango-leaf garland.
        a += pi/15
        def petal(u, r, h):
            return polar(a+u, r, h)
        tip, foot = petal(0,.47,.898), petal(0,.715,.552)
        ridge = petal(0,.682,.710)
        for s in sides:
            wing = petal(s*.129,.672,.691)
            m.face([honey, gilt, silk], foot, wing, ridge)
            m.face([copper, honey, gilt], wing, tip, ridge)
            m.face([lake, jade, blue], petal(0,.715,.596), petal(s*.089,.695,.697), petal(0,.569,.821))
        m.pearl(petal(0,.704,.702), .024, .039, gilt)
    m.band([(.441,.642,wood),(.451,.675,honey),(.47,.679,gilt),(.479,.667,blue),
            (.517,.67,lake),(.533,.686,honey),(.548,.684,silk),(.559,.651,copper)], 60)
    m.band([(.933,.206,plum),(.962,.233,honey),(.977,.227,gilt),(.991,.17,jade),
            (1.012,.128,lake),(1.029,.097,gilt),(1.051,.107,copper),
            (1.1,.105,red),(1.154,.074,gilt),(1.19,.023,silk)], 20)
    for i in range(15):
        a = (i+.5)*tau/15
        m.face([gilt, honey, silk, copper], polar(a-.092,.676,.498), polar(a,.679,.515),
               polar(a+.092,.676,.498), polar(a,.68,.479))
        # Each little bell belongs to a point of the existing triangular fringe.
        m.stem(polar(a,.651,.35), polar(a,.651,.263), .006, honey, 4)
        m.band([(-.036,.032,wood),(-.027,.034,gilt),(-.012,.023,honey),(.013,.018,gilt),
                (.023,.006,copper)], 7, polar(a,.651,.258))
        m.pearl(polar(a,.651,.214), .01, .015, red)
    m.finish()
    m = Inlay('S8_Enamel tray', hero, scale)
    m.band([(-.806,.091,wood),(-.742,.182,gilt),(-.712,.389,plum),(-.672,.565,red),
            (-.636,.655,honey),(-.618,.694,gilt),(-.605,.705,plum),(-.556,.706,lake),
            (-.548,.707,copper),(-.538,.704,gilt),(-.53,.632,honey),(-.534,.611,ink)], 60)
    for i in range(30):
        a = i*tau/30
        at = lambda u,h: polar(a+u,.709,h)
        m.face([copper,gilt,silk,honey], at(-.089,-.578),at(0,-.551),at(.089,-.578),at(0,-.606))
        # Scalloped cut brass rail on the outside of the cage.
        for s in sides:
            m.face([gilt,honey,copper], polar(a,.646,-.39),polar(a+s*.101,.648,-.522),
                   polar(a,.675,-.467))
            m.face([jade,blue,lake], polar(a,.655,-.41),polar(a+s*.063,.662,-.493),
                   polar(a,.69,-.474))
    m.finish()


def lining():
    m = Inlay('S8_Peacock blue chintz', (0, 0, hero[2]))
    # Pinned to the inner face of the back ribs. Fold shadows drift with the hem.
    start, stop = -1.60, 2.00
    def at(a, y, depth=0):
        u = (a-start)/(stop-start)
        ripple = cos(tau*18*u + .24*sin(11*a+y*3))
        return polar(a, .857+.028*ripple-depth, y)
    def dye(a, y, base):
        u = (a-start)/(stop-start)
        ripple = cos(tau*18*u + .24*sin(11*a+y*3))
        sash = max(0, sin(3.4*a+3*y))**4
        shade = .21+.24*ripple+.08*sin(24*a+5*y)+.11*cos(7*a+2*y)
        c = mix(base, 0x211434, shade)
        return mix(c, 0x7cc6a8, .105*sash+.028*sin(9*y+11*a))
    rows = [(1.52,ink), (1.62,0x1f475d), (1.68,0x186778), (1.78,0x235871),
            (1.96,0x226175), (2.19,0x167683), (2.42,0x106673), (2.66,0x105570),
            (2.83,0x153853), (2.97,ink)]
    for i in range(108):
        a = start+(stop-start)*i/108
        b = start+(stop-start)*(i+1)/108
        for (lo,c), (hi,d) in zip(rows, rows[1:]):
            m.face([dye(a,lo,c),dye(b,lo,c),dye(b,hi,d),dye(a,hi,d)],
                   at(a,lo),at(b,lo),at(b,hi),at(a,hi))
        for y,h,c in [(1.67,.012,sand),(1.70,.006,gilt),(2.742,.018,ochre),(2.78,.006,silk)]:
            m.face([dye(a,y,c),dye(b,y,c),dye(b,y,c),dye(a,y,c)],
                   at(a,y,.006),at(b,y,.006),at(b,y+h,.006),at(a,y+h,.006))
    for a in (start,stop):
        for c,r,shift in [(ochre,.013,0),(honey,.006,.029)]:
            edge = a+shift*(1 if a<0 else -1)
            m.stem(at(edge,1.55,.01), at(edge,2.97,.01), r, c)
    # Folded block-print motifs, dry marks along the dyed edges, small tying knots.
    for i in range(18):
        a = start+.1+.2*i
        def mark(u, y, d=.014):
            return at(a+u,y,d)
        for s in sides:
            m.face([jade,0x367f7a,0x309387],mark(0,1.915),mark(.091*s,1.757),mark(0,1.727))
            m.face([ochre,gilt,0xb55f33],mark(0,1.877,.022),mark(.044*s,1.789,.022),mark(0,1.763,.022))
            m.face([lake,jade,0x53b292],mark(0,2.731),mark(s*.097,2.727),mark(0,2.665))
            m.face([lake,0x389486,0x31787a],mark(0,2.005),mark(s*.035,2.073),mark(0,2.056))
            m.face([0x347b7d,0x4b9990,0x397779],mark(0,2.048,.019),
                   mark(s*.01,2.084,.019),mark(0,2.105,.019))
        for j in range(7):
            a0 = a+rng.uniform(-.075,.065)
            y = rng.uniform(1.94,2.66)
            m.face(dye(a0,y,0x28788a), at(a0,y,.006), at(a0+.011,y+.03,.012),
                   at(a0+.012,y+rng.uniform(.05,.15),.01))
    m.finish()


def grips():
    # The bright front rail is seen from 14 cm. Keep the profile within 3 mm of
    # the underlying faceted timber and let the two feet land between bindings.
    m = Inlay('S8_Boxwood grips and ferrules')
    def grip(x0,x1,y,z,r,base,light):
        def point(x,a,delta=0):
            return x, y+(r+delta)*cos(a), z+(r+delta)*sin(a)
        n = 18
        sections = 16
        def knot(i,j):
            a = i*tau/n
            t = j/sections
            k = .45+.33*cos(a-.5)+.051*sin(7*a+4*t)+.059*sin(33*t-a*3)
            return point(x0+(x1-x0)*t,a), mix(base,light,k)
        for i in range(n):
            for j in range(sections):
                patch = knot(i,j), knot(i+1,j), knot(i+1,j+1), knot(i,j+1)
                m.face([c for _,c in patch], *(v for v,_ in patch))
        for j in range(130):
            a = rng.uniform(-2.25,2.25)
            length = rng.uniform(.01,.105)
            x = rng.uniform(x0,x1-length)
            c = mix(base,light,.44+.31*cos(a-.6)+rng.uniform(-.19,.19))
            m.face(c,point(x,a,.00033),point(x+length*.39,a+.045,.00033),
                   point(x+length,a+.019,.00033))
    def ring(x,y,z,r,w,dye,edge):
        m.band([(x-w,r,wood),(x-.84*w,r+.002,edge),(x-.62*w,r+.0021,dye),
                (x+.57*w,r+.0021,dye),(x+.85*w,r+.002,edge),(x+w,r,wood)],
               12,(0,y,z),'x')
    grip(-.746,.746,2.237,7.72,.0288,0x672733,0xffbd60)
    grip(-.116,.602,2.217,8.24,.0155,0x491531,0xd76c3a)
    for s in sides:
        for x,w,c in [(.094,.004,gilt),(.106,.006,red),(.117,.003,gilt),
                      (.146,.007,lake),(.663,.014,copper),(.714,.032,jade)]:
            ring(x*s,2.237,7.72,.029,w,c,gilt)
        for x in (.076,.087):
            ring(s*x,2.217,8.24,.0156,.004,honey,silk)
        # Turned end buttons and the two angled bracket sleeves.
        m.band([(s*.74,.031,wood),(s*.75,.036,gilt),(s*.765,.035,red),
                (s*.777,.019,honey),(s*.784,.001,silk)],12,(0,2.237,7.72),'x')
    for x in (.485,.556,.59,-.105):
        ring(x,2.217,8.24,.0157,.008,lake,gilt)
    # Return both arms to facing bars. The old horizontal stubs end short of the silk.
    for x in (-.117,.603):
        end = sqrt(.89**2 - x*x)
        # Reflected peacock blue in the shade beside the bird's bill.
        m.stem((x,2.217,8.253), (x,2.217,8.8+end), .0118, 0x245366, 8)
        for k in range(3):
            z = 8.268+.024*k
            m.stem((x,2.217,z),(x,2.217,z+.011),.0131,honey if k==1 else copper,8)
        m.band([(1.529,.012,wood),(2.152,.014,copper),(2.198,.024,gilt),
                (2.224,.029,wood),(2.24,.023,gilt),(2.244,.015,copper),(2.25,.001,sand)],
               8,(x,0,8.8+sqrt(.787**2-x*x)))

    m.finish()


def drain():
    m = Inlay('S8_River bronze and raised catches', (0,0,4.25))
    bronze, patina, edge = 0x754139, 0x226772, 0x9ac0aa
    m.band([(.033,.975,ink),(.046,.969,bronze),(.056,.956,honey),(.059,.935,bronze),
            (.06,.923,blue),(.062,.885,patina),(.069,.866,sand),(.069,.848,bronze),
            (.048,.839,blue)], 72)
    for i in range(36):
        a = i*tau/36
        m.face([bronze,sand,0xf9da8b,wood], polar(a-.063,.903,.064), polar(a,.917,.064),
               polar(a+.063,.903,.064), polar(a,.888,.064))
    # The catches stand proud of the bars. The near one is the mark for Pip's feet.
    for x,z in ((.13,-.21),(-.13,.21)):
        m.stem((x,.061,z-.046),(x,.061,z+.046),.009,bronze,6)
        m.band([(.049,.034,ink),(.069,.059,blue),(.073,.058,honey),(.078,.055,bronze),
                (.08,.046,patina),(.085,.044,ink),(.098,.039,0x41827f),
                (.103,.032,0x92b7a8),(.103,.026,0x487774),(.104,.009,blue),(.104,.001,blue)],16,(x,0,z))
        for j in range(12):
            a = j*tau/12
            m.face([0x31565b,0x74aaa0,0xadc5a4], (x+.042*cos(a),.091,z+.042*sin(a)),
                   (x+.042*cos(a+.21),.091,z+.042*sin(a+.21)),
                   (x+.049*cos(a+.1),.079,z+.049*sin(a+.1)))
    for i in range(-5,6):
        x = .15*i
        d = sqrt(.857**2-x*x)
        # Cool bevels cut against the ripples, worn stipples along the raised iron.
        for s in sides:
            a, b = x+s*.019, x+s*.0236
            m.face([edge,patina,patina,edge],(a,.0673,-d),(a,.0673,d),(b,.0674,d),(b,.0674,-d))
            m.face([patina,blue,ink,blue],(b,.0674,-d),(b,.0674,d),(b,.057,d),(b,.057,-d))
            for j in range(14):
                z = rng.uniform(-d,d-.046)
                m.face(rng.choice((0x699892,0x98bbaa,0x65939a)), (a,.0675,z),
                       (a-s*rng.uniform(.003,.009),.0675,z+.023),(a,.0675,z+.045))
    m.finish()


def frond(m, base, a, length, width, rise, arc, shade=lake, tip=leaf):
    def p(t,s):
        wave = sin(pi*t)
        r = length*t
        w = width*wave*s
        return (base[0]+r*cos(a)-w*sin(a), base[1]+t*rise+arc*wave-abs(w)*.41,
                base[2]+r*sin(a)+w*cos(a))
    for s in sides:
        dark = mix(shade,ink,.35 if s<0 else .03)
        bright = mix(tip,jade,.53 if s<0 else .1)
        m.face([dark,bright,dark],base,p(.4,0),p(.35,s))
        m.face([bright,tip,dark,shade],p(.4,0),p(.7,0),p(.73,.82*s),p(.35,s))
        m.face([tip,bright,dark],p(.7,0),p(1,0),p(.73,.82*s))


def bloom(m, center, w, blush=red, rim=0xff9380):
    x,y,z = center
    for i in range(7):
        a = tau*i/7
        def p(r, h, t):
            return x+w*r*cos(a+t), y+w*h, z+w*r*sin(a+t)
        mid = p(.54,.37,0)
        for s in sides:
            m.face([plum,blush,coral], center, p(.69,.21,s*.45), mid)
            m.face([blush,rim,coral], p(.69,.21,s*.45),p(1,.61,s*.12),mid)
        m.face([coral,blush,rim],mid,p(1,.61,-.12),p(1,.61,.12))
    m.pearl((x,y+w*.27,z),w*.26,w*.32,gilt)


def offerings():
    # One feeding shelf for the hero and a smaller one in the opening cage.
    for i, (center, size) in enumerate([(hero,scale),((1.96,1.71,2.9),.88)]):
        m = Inlay(('S8_Guava and millet','S8_First cage flowers')[i],center,size)
        # Shallow bronze dish under a cut pink guava.
        x,z = (-.23,-.23) if not i else (-.204,-.273)
        m.band([(-.536,.084,ink),(-.524,.107,honey),(-.517,.078,wood),(-.49,.116,lake),
                (-.47,.163,gilt),(-.463,.166,silk),(-.46,.156,copper),
                (-.472,.133,plum),(-.473,.001,wood)],18,(x,0,z))
        for k in range(13):
            a = k*tau/13
            frond(m,(x,-.479,z),a,rng.uniform(.14,.225),.044,
                  rng.uniform(-.018,.051),.033,blue,leaf)
        m.band([(-.479,.045,blue),(-.458,.086,jade),(-.431,.101,leaf),(-.423,.098,0xfedf80),
                (-.42,.087,0xffdb9d),(-.419,.076,0xe04e4f),(-.416,.026,0xff8261),
                (-.419,.001,0xac3548)],14,(x,0,z))
        for j in range(19):
            a = j*2.4
            r = rng.uniform(.017,.063)
            m.pearl((x+r*cos(a),-.414,z+r*sin(a)),.005,.004,0xffcd79)
        # A few glossy reflections in the built-in drinking cup.
        for j in range(6):
            u,v = rng.uniform(-.074,.074),rng.uniform(-.064,.064)
            m.face([lake,0x73dbbe,silk],(.28+u,-.414,.244+v),(.315+u,-.414,.245+v),
                   (.34+u,-.414,.253+v))
        # Foxtail millet sheaf tucked behind the bars with a fresh flowering sprig.
        x, z = (-.46,-.10) if i else (.413,-.16)
        side = -1 if i else 1
        for j in range(3):
            h = [.34,.237,.185][j]
            root = (x,-.535,z+j*.048)
            prev = root
            for k in range(1,9):
                t = k/8
                p = (x+side*(.065+j*.017)*sin(2.6*t),root[1]+t*h,z+j*.048-.18*t*t)
                m.stem(prev,p,.003,honey,4)
                if k>3:
                    m.pearl(p,.018-.001*k,.03, 0xffc65e if k%2 else honey)
                prev = p
        for j in range(8):
            frond(m,(x,-.522,z),2.4*j,rng.uniform(.06,.145),.033,
                  rng.uniform(.04,.22),.085,jade,leaf)
        for j in range(3):
            p = (x-side*.012*j,-.422+.034*j,z-.119+.05*j)
            m.stem((x,-.53,z),p,.006,lake,4)
            bloom(m,p,.058 if j<2 else .083,0xbe2344,0xff8c90 if j!=1 else 0xffc061)
        m.finish()


def lattice():
    # A single mortised shutter bay, linked down the two walls. Relief stays inside
    # the non-flyable 16 cm at the window and leaves the diamond lattice open.
    m = Inlay('Hall_West piercings')
    for offset in (-1.425,-.475,.475,1.425):
        def at(u,h,d=0):
            return 7.463-d,h,offset+u
        for top in (True,False):
            def p(u,v,d=0):
                return at(u,4.94-v if top else 1.215+v,d)
            # A cut-out cusped arch with thickness and a fine line of gilding.
            profile = [(0,.23),(.065,.155),(.196,.18),(.255,.266),(.351,.286),
                       (.40,.392),(.381,.487),(.425,.608),(.46,.914),(.48,.969)]
            for s in sides:
                for (x,y),(u,v) in zip(profile,profile[1:]):
                    x,u = x*s,u*s
                    m.face([ink,ink,0x793638,0xab5438],p(x,0),p(u,0),p(u,v),p(x,y))
                    m.face([honey,0xa45937,0xd08947,0xd17f47],p(x,y-.028,.003),
                           p(u,v-.028,.003),p(u,v,.003),p(x,y,.003))
                    m.face([wood,plum,ink,ink],p(x,y),p(u,v),p(u,v,-.09),p(x,y,-.09))
                m.face([plum,wood,0xb96539],p(.04*s,.17),p(.21*s,.18),p(.122*s,.324))
                m.face([copper,0xf2b45d,wood],p(.052*s,.174,.006),p(.194*s,.195,.006),
                       p(.122*s,.302,.006))
                # Open spandrel between bloom and frame.
                for i in range(6):
                    a,b = i*pi/6,(i+1)*pi/6
                    q = lambda t,r: p(s*(.246+r*cos(t)),.30+r*sin(t),.003)
                    m.face([plum,wood,0xca8546,0xc6683b], q(a,.095),q(b,.095),q(b,.138),q(a,.138))
                m.face([0xe08c49,wood,plum],p(s*.188,.433),p(s*.29,.436),p(s*.254,.584))
                m.face([honey,0xb65b33,0x743837],p(s*.29,.442),p(s*.401,.449),p(s*.352,.641))
            # Inverted lotus with two inner leaves and a piercing at the tip.
            for s in sides:
                m.face([0xffbc64,0x8d4040,0x843932],p(0,.225,.013),p(.067*s,.363,.013),
                       p(0,.546,.013))
                m.face([0x8d533a,0xe0a259,lake],p(0,.245,.016),p(.034*s,.362,.016),p(0,.458,.016))
        # A dimmer incised lotus band under the opening.
        for s in sides:
            for j in range(4):
                a = (.09+.38*j)*s
                t = lambda b,r: at(s*.003+r*sin(b),.21+r*cos(b),.002)
                m.face([0x204b59,0x326767,0x438575,0x214b5a],t(a,.13),t(a+s*.15,.46),
                       t(a,.69),t(a-s*.14,.46))
                m.face([0x386664,0xbe8353,0x4f7f72],t(a,.2),t(a+s*.052,.46),t(a,.62))
    obj = m.finish()
    for side in sides:
        for k,z in enumerate((-.5,4.5,9.5,14.5,19.5,24.5)):
            for key in (['Hall'] if k<4 else ['S7','S9'] if k==4 else ['S7']):
                part = obj if side == -1 and k == 0 else bpy.data.objects.new('Shutter',obj.data)
                if part != obj:
                    groups[key].objects.link(part)
                part.name = f"{key}_{'West' if side<0 else 'East'} fretwork {k+1}"
                part.location = blender((0,0,z))
                part.rotation_euler.z = pi if side < 0 else 0


def bird_print(m, at):
    # A parakeet with a hooked bill and three tail streamers, in woven silhouette.
    pine, reed, saffron, rose = 0x154355, 0x48847b, 0xe1a458, 0xa4533d
    def inset(dyes, depth, *points):
        m.face(dyes, *(at(u,y,depth) for u,y in points))
    for i in range(3):
        x = .03+i*.065
        inset([pine,reed,0xb9864c,pine],1,(x,-.07),(x+.08,-.095),
              (.66-i*.093,-.64-i*.12),(.39-i*.085,-.38))
    # From brow through breast, then over the shoulder.
    body = [(-.404,.249),(-.38,.344),(-.306,.421),(-.164,.439),(-.04,.391),
            (.002,.255),(.146,.128),(.295,-.205),(.087,-.236),(-.117,-.19),
            (-.276,-.024),(-.302,.168)]
    for i,v in enumerate(body):
        inset([0x498076,reed,0x91a666 if i<6 else 0x317372],2,(-.127,.12),body[i-1],v)
    inset([rose,saffron,0xc58447],3,(-.39,.307),(-.506,.244),(-.385,.19))
    inset([rose,saffron,0xc58447],3,(-.385,.19),(-.506,.244),(-.46,.073))
    inset([saffron,rose,0xe6b666],3,(-.307,.176),(-.166,.131),(-.019,.238))
    inset([0x203949,0x134455,0x317277,0x296573],4,
          (-.035,.188),(.163,.097),(.354,-.263),(-.074,.009))
    for j in range(3):
        x = .052*j
        inset([0x508875,0xaf915d,0x296973],5,(x-.054,.028+.046*j),(x+.016,.103+.011*j),
              (.241+x,-.181+.022*j))
    for r,c,d in [(.052,saffron,3),(.026,ink,4)]:
        inset(c,d,(-.27-r,.317),(-.27,.317+r),(-.27+r,.317),(-.27,.317-r))


def hangings():
    m = Inlay('S7_Parakeet brocade')
    for s in sides:
        for mid,length in [(4.5,4.36),(17,9.36)]:
            def panel(u,y,d=0):
                return s*(3.13-d*.003),y,mid+u
            w = length/2
            for k in sides:
                for u,d,c in [(.048,.11,0xa06648),(.109,.048,0xe9a858),(.206,.024,0xa57652)]:
                    m.face([wood,c,c,wood],panel(k*(w-u),.126),panel(k*(w-u-d),.126),
                           panel(k*(w-u-d),4.16),panel(k*(w-u),4.16))
                for i in range(13):
                    h = .585+i*.269
                    m.face([0xd59a59,0x44586a,0xbf733d],panel(k*(w-.21),h+.12),
                           panel(k*(w-.36),h),panel(k*(w-.21),h-.12))
            # Matching pairs across the folds. Keep a dark central field at eye level.
            n = 3 if length>5 else 1
            for j in range(n):
                u = (j-(n-1)/2)*2.77
                for k in sides:
                    bird_print(m,lambda x,y,d:panel(u+k*(.583+x*.78),2.56+.83*y,d))
                    for i in range(6):
                        a = (i+.5)*pi/12
                        f = lambda b,r:panel(u+k*r*cos(b),2.38+1.10*r*sin(b),1)
                        m.face([0x164352,0x4c7674,0x81966c,0x285565],
                               f(a,.935),f(a-.081,1.073),f(a,1.241),f(a+.082,1.073))
                        m.face([0x224359,0xb27e48,0x9d744d],f(a,.956),f(a-.032,1.09),f(a,1.202))
                    m.face([0x23696e,0x629484,0x2a656b],panel(u,2.32),panel(u+.086*k,2.23),panel(u,1.93))
            for y in (.845,.918,3.755,3.812):
                m.face([0x38626a,0xba945b,0x8f7959,0x33576c],
                       panel(-w+.13,y),panel(w-.13,y),panel(w-.13,y+.022),panel(-w+.13,y+.022))
    m.finish()
    m = Inlay('Hall_Carved entrance panels')
    for i in range(-3,4):
        x = 2*i
        def at(u,y,d=0):
            return x+u,y,-2.793+.003*d
        m.face([ink,blue,lake,0x135663],at(-.98,.37),at(.98,.37),at(.98,2.94),at(-.98,2.94))
        for s in sides:
            bird_print(m,lambda u,y,d:at(s*(.477+.676*u),1.59+.693*y,d))
            for h,t in [(.39,1),(2.926,-1)]:
                for j in range(4):
                    u = s*(.125+.236*j)
                    m.face([0xaf6942,0x31817a,0x3d7a74,0x1b4050],at(u,h,1),
                           at(u-.112,h+.216*t,1),at(u,h+.439*t,1),at(u+.112,h+.216*t,1))
        for y in (.33,.42,2.863,2.934):
            m.face([wood,0x94503e,0xc48b51,0x916348],
                   at(-.997,y,2),at(.997,y,2),at(.997,y+.04,2),at(-.997,y+.04,2))
    m.finish()


def gallery():
    # The cut through the arch in 07 already has a row of three bare cages.
    # Reuse the actual enamel work to match the reverse in the following room.
    for obj in groups['S8'].objects:
        if obj.name in ('S8_Lotus parasol', 'S8_Enamel tray', 'S8_Peacock blue chintz'):
            twin = bpy.data.objects.new(obj.name.replace('S8_', 'S7_'), obj.data)
            groups['S7'].objects.link(twin)
            twin.location = obj.location + Vector(blender((0,.01,33-8.8)))
    m = Inlay('S7_Far gallery')
    for z in (29.2,33):
        m.stem((-5,6.17,z),(5,6.17,z),.16,wood,4)
        m.stem((-5,6.04,z),(5,6.04,z),.034,honey,4)
    for i in range(-8,9):
        x = i*.61
        m.face([blue,lake,0x539a83,0x33847c],(x,0,36.81),(x+.61,0,36.81),
               (x+.61,6.2,36.81),(x,6.2,36.81))
        m.stem((x,.05,36.76),(x,6.3,36.76),.041,0x336668,4)
    for y in (.52,1.3,4.37,5.3):
        m.stem((-5.1,y,36.78),(5.1,y,36.78),.042,0x559885,4)
    m.finish()
    # Turned fittings on each doorway, beyond the navigable limit on the outer jamb.
    for stage,z in [('S7',27), ('S8',17), ('S9',22)]:
        m = Inlay(stage+'_Lotus jambs')
        for s in sides:
            for h in (1.25,3.84):
                m.band([(-.16,.204,ink),(-.098,.219,copper),(-.076,.226,honey),
                        (-.065,.22,blue),(.038,.216,lake),(.074,.233,gilt),
                        (.102,.23,honey),(.122,.199,wood)],12,(s*2.53,h,z-.34))
            for j in range(5):
                x = s*(3.18+j*.91)
                for y,d in [(.22,1),(4.41,-1)]:
                    for k in sides:
                        def point(u,v,r=0):
                            return x+k*u,y+d*v,z-.27-r
                        m.face([0x264457,0x93523f,0x225b62],point(0,0),point(.372,.36),point(0,1.04))
                        m.face([0x753d38,0xd59244,0xac5c35],point(0,.13,.01),
                               point(.23,.37,.01),point(0,.833,.01))
                        m.face([blue,jade,lake],point(0,.25,.02),point(.147,.36,.02),point(0,.644,.02))
        m.finish()


def riverbank():
    # The river in the escape set is at -44 cm. The first two metres on each
    # side stay clear all the way through the departure, even at the lowest exit.
    m = Inlay('S9_Lotus shallows')
    for s in sides:
        for j in range(43):
            x = s*rng.uniform(2.5,5.45)
            z = rng.uniform(24.75,38.69)
            h = rng.uniform(-.374,-.285)
            r = rng.uniform(.144,.431)
            angle = rng.random()*tau
            def pad(i,rad,y):
                a = angle+i*tau/10
                return x+rad*cos(a),y,z+rad*sin(a)
            shadow = 0x2d706e
            for k in range(10):
                m.face([0x285961,shadow,0x387677],(x,-.413,z),
                       pad(k,r*1.21,-.413),pad(k+1,r*1.21,-.413))
                if k==0:
                    continue
                c = mix(jade,0x89b745,.5+.43*cos(angle+k*tau/10))
                m.face([lake,c,mix(c,gilt,.25)],(x,h-.038,z),
                       pad(k,r,h+.025*cos(k*2.4)),pad(k+1,r,h+.025*cos((k+1)*2.4)))
            if j%3==0:
                p = (x,h+rng.uniform(.215,.566),z+.084)
                m.stem((x,-.442,z),p,.012,0x568852,4)
                bloom(m,p,r*.61,0xb93958,0xffdfac if j%2 else 0xff9d92)
            if j%2==0:
                for i in range(4):
                    frond(m,(x,-.437,z),2.4*i,rng.uniform(.15,.48),.072,
                          rng.uniform(.13,.45),.21,0x197475,0xb1cc60)
    # A tongue of water closes the black gaps under the distant hills.
    m.face([0x61acaa,0x61acaa,0x8eb4ac,0x8eb4ac],(-20,-.454,39),(20,-.454,39),
           (20,-.454,47),(-20,-.454,47))
    m.finish()


def fishing_craft():
    # A tied-up wooden skiff at the outer edge of the final shot.
    m = Inlay('S9_Saffron skiff', (2.47,-.41,38.23),.74)
    def gunwale(t,s,v):
        x = (t-.5)*3.14
        z = sin(t*pi)*s*.51
        sheer = (2*t-1)**4*.42
        return x, v+sheer, z+.185*x
    for s in sides:
        for i in range(12):
            a, b = i/12, (i+1)/12
            for lo,hi,c,d in [(-.51,-.078,0x2e6970,0x477e73),(-.078,.18,0x234957,wood),
                              (.18,.24,copper,coral),(.24,.361,0x204954,lake),
                              (.361,.413,honey,0xffce74)]:
                m.face([c,c,d,d],gunwale(a,s,lo),gunwale(b,s,lo),gunwale(b,s,hi),gunwale(a,s,hi))
        m.stem(gunwale(.21,s,.366),gunwale(.79,s,.366),.024,0xa16a47,5)
    m.stem((1.88,-.1,.28),(1.88,1.06,.28),.045,wood)
    m.stem((1.57,.76,.29),(1.88,.617,.28),.015,honey)
    m.stem((.28,0,.04),(.34,2.18,.04),.034,0x704438)
    m.stem((-1.01,.387,-.16),(.55,2.067,.14),.032,0xbc814e)
    # A little sun catches the folded edge.
    for i in range(7):
        a,b = i/7,(i+1)/7
        def fold(t,k):
            return -1+1.53*t+k*.31*sin(pi*t),.414+1.63*t-k*.32*sin(pi*t),.29*t-.2-.08*k*sin(pi*t)
        if i<6:
            m.face([0xdf7240,0xfca049,0xbd3f32],fold(a,0),fold(b,0),fold(b,.96))
        if i>0:
            m.face([0xdf7240,0xbd3f32,0x8f3536],fold(a,0),fold(b,.96),fold(a,.96))
    m.face([0xb6383b,0xec5b38,0xffb05b],(.34,2.19,.04),(.995,2.086,.04),(.34,1.952,.04))
    for j in range(48):
        x = rng.uniform(-1.4,1.38)
        z = rng.uniform(-1.12,-.04)
        m.face([0x387e78,0x498582,0x736752 if j%4 else 0xc79758],(x,-.001,z),
               (x+rng.uniform(.17,.51),-.002,z+.013),(x+.12,0,z-.054))
    m.finish()


def studio():
    # The existing structural cage and the moving actors are supplied by the game.
    # A proxy for the brass ribs makes the spacing apparent when editing in isolation.
    m = Inlay('Study_Brass cage proxy', hero, scale)
    for i in range(30):
        a = (i+.5)*tau/30
        m.stem(polar(a,.63,-.54),polar(a,.63,.52),.008,gilt)
        for h in (-.46,.43):
            m.stem(polar(a,.636,h), polar(a+tau/30,.636,h),.014,honey)
    m.band([(-.536,.625,wood),(-.536,.52,plum),(-.533,.001,0x463344)], 28)
    m.band([(-.536,.093,jade),(-.424,.156,gilt),(-.415,.127,blue),
            (-.415,.001,lake)],12,(.31,0,.244))
    m.stem((0,1.16,0),(0,2.67,0),.01,wood)
    m.finish()
    m = Inlay('Study_Swing at rest and outer rail brackets')
    for s in sides:
        m.stem((s*.75,2.237,7.72),(s*.75,1.81,8.22),.016,honey)
    for x in (-.48,-.166):
        m.stem((x,3.047,8.28),(x,2.237,8.28),.005,gilt)
        m.pearl((x,2.237,8.28),.021,.037,honey)
    m.stem((-.496,2.237,8.28),(-.15,2.237,8.28),.013,wood)
    m.finish()
    def mark(name, eye, target, angle):
        data = bpy.data.cameras.new(name)
        data.sensor_fit = 'VERTICAL'
        data.angle = angle*pi/180
        data.clip_start, data.display_size = .005, .032
        obj = bpy.data.objects.new(name, data)
        obj.location = blender(eye)
        obj.rotation_euler = (Vector(blender(target))-obj.location).to_track_quat('-Z','Y').to_euler()
        groups['Study'].objects.link(obj)
        return obj
    scene.camera = mark('Studio | The birdhouse',(-1.62,2.92,5.07),(0,2.53,8.74),50)
    mark('08 | The big cage',(.062,3.08,3.68),(0,2.31,8.4),46)
    mark('08 | The parakeet',(-.128,2.362,7.975),(.015,2.336,8.237),36)
    mark('08 | Pip and Kili',(-.685,2.46,7.68),(0,2.31,7.97),37)
    mark('08 | The swing',(-.167,2.298,7.93),(-.179,2.294,8.26),49)
    mark('08 | Lost feather',(.37,.593,3.936),(.026,.098,4.193),40)
    mark('07 | First guard',(.27,1.43,8.5),(-.49,1.35,10),37)
    mark('09 | The net',(1.06,.54,5.31),(0,2.29,8),57)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.shading.light = 'FLAT'
            view.shading.color_type = 'VERTEX'
            view.overlay.show_overlays = False
            view.clip_start = .002
            view.region_3d.view_location = blender(hero)
            view.region_3d.view_distance = 4.0
            view.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
            view.region_3d.view_perspective = 'CAMERA'


def export():
    # Exclude studio references even on a manual re-export. Export hidden scenes too.
    for coll in bpy.context.scene.collection.children:
        coll.hide_viewport = False
    bpy.context.view_layer.update()
    for obj in bpy.context.scene.objects:
        obj.select_set(obj.type == 'MESH' and obj.name.startswith(('S7_', 'S8_', 'S9_', 'Hall_')))
    glb.parent.mkdir(exist_ok=True, parents=True)
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_selection=True,
        export_materials='VIEWPORT', export_vertex_color='ACTIVE', export_normals=False,
        export_texcoords=False, export_yup=True, export_animations=False)


def build():
    canopy()
    lining()
    grips()
    offerings()
    drain()
    lattice()
    hangings()
    gallery()
    riverbank()
    fishing_craft()
    export()
    studio()
    bpy.ops.object.select_all(action='DESELECT')
    for key in ('S7','S9','Hall'):
        groups[key].hide_viewport = groups[key].hide_render = True
    groups['Extras'] = bpy.data.collections.new('08 | Door, grate and neighbours')
    scene.collection.children.link(groups['Extras'])
    groups['Extras'].hide_viewport = groups['Extras'].hide_render = True
    for obj in list(groups['S8'].objects):
        if obj.name in ('S8_River bronze and raised catches', 'S8_First cage flowers', 'S8_Lotus jambs'):
            groups['S8'].objects.unlink(obj)
            groups['Extras'].objects.link(obj)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(here/'Aviary.blend'), compress=True)



if '--export-only' in sys.argv:
    bpy.ops.wm.open_mainfile(filepath=str(here/'Aviary.blend'), load_ui=False)
    export()
else:
    build()
