"""Pip's windowsill. Build in Blender with --background --factory-startup."""
from math import cos, sin, pi, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector as V

HERE = Path(__file__).resolve().parent
BLEND = HERE / "workshop.blend"
GLB = HERE.parents[3] / "web/models/sets/workshop.glb"

# Layout in millimetres, measured from the basket lining in the game.
# +Z points out of the window. Blender and the glTF both use metres.
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
BENCH = -153
SUN = V((-.63, .84, .51)).normalized()
INK, TEA, STRAW = 0x281f32, 0x71382e, 0xf6b858
rnd = Random(418).uniform


def xyz(p):
    return V((p.x, -p.z, p.y)) * .001


def rgb(c):
    return tuple((c >> n) & 255 for n in (16, 8, 0)) if isinstance(c, int) else c


def wash(a, b, t):
    t = max(0., min(1., t))
    return tuple(i + (j-i)*t for i, j in zip(rgb(a), rgb(b)))


def lit(c, t):
    return wash(c, 0xffdf98 if t > 0 else INK, abs(t))


def radial(a):
    return X*cos(a) + Z*sin(a)


def frame(axis, ref):
    a = axis.normalized()
    u = ref - a * a.dot(ref)
    if u.length < .001:
        u = a.orthogonal()
    u.normalize()
    return u, a.cross(u)


class Paint:
    """One editable prop with continuous vertex paint and deliberate hard edges."""
    def __init__(self):
        self.points, self.colors, self.faces = [], [], []

    def dot(self, p, c):
        self.points.append(p)
        self.colors.append((*[n/255 for n in rgb(c)], 1.))
        return len(self.points)-1

    def face(self, *points):
        self.faces.append(tuple(self.dot(p, c) for p, c in points))

    def bridge(self, rows, cycle=False):
        for a, b in zip(rows, rows[1:]):
            for i in range(0 if cycle else 1, len(a)):
                self.faces.append((a[i-1], a[i], b[i], b[i-1]))

    def finish(self, group, name, origin):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([xyz(p-origin) for p in self.points], [], self.faces)
        assert not mesh.validate(), name
        paint = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
        paint.data.foreach_set('color_srgb', [f for c in self.colors for f in c])
        mesh.update()
        mesh.materials.append(paper)
        obj = bpy.data.objects.new(name, mesh)
        obj.location = xyz(origin)
        group.objects.link(obj)
        self.__init__()
        return obj


pen = Paint()


def turned(base, rings, count=12, axis=Y, wobble=0, caps=True):
    """A potter's section, or a little turned handle."""
    axis = axis.normalized()
    u, v = frame(axis, X)
    rows = []
    for h, r, c in rings:
        row = []
        for i in range(count):
            a = i*tau/count
            d = u*cos(a) + v*sin(a)
            out = d * (r+wobble*(.56*sin(3*a+.2)+.39*sin(7*a+.04*h)))
            p = base + out + axis*(h+wobble*.63*sin(2*a+.02*h))
            load = d.dot(SUN)*.36 - .15 + .04*cos(6*a+.13*h)
            row.append(pen.dot(p, lit(c, load)))
        rows.append(row)
    pen.bridge(rows, True)
    if caps:
        pen.faces += [rows[0][::-1], rows[-1]]


def cord(path, radius, c, n=5, caps=True, stripe=0):
    """Carry the section along the path so even a tight knot keeps its twist."""
    rows, u = [], X
    for i, p in enumerate(path):
        tangent = path[min(i+1, len(path)-1)] - path[max(i-1, 0)]
        u, v = frame(tangent, u)
        r = radius[i] if isinstance(radius, list) else radius
        row = []
        for j in range(n):
            a = tau*j/n
            d = u*cos(a) + v*sin(a)
            tone = .41*SUN.dot(d)-.13 + stripe*cos(2*a-2.4*i)
            row.append(pen.dot(p + r*d, lit(c, tone)))
        rows.append(row)
    pen.bridge(rows, True)
    if caps:
        pen.faces += [rows[0][::-1], rows[-1]]


def arc(controls, n):
    def at(t):
        a, b, c, d = controls
        return a*(1-t)**3 + 3*b*t*(1-t)**2 + 3*c*t*t*(1-t) + d*t**3
    return [at(i/n) for i in range(n+1)]


def dab(p, length, width, c, edge, tip=None):
    h = length*.5
    pen.face((p-h, edge), (p-width*.45, c), (p+h, tip or edge), (p+width*.55, c))


def shadow(x, z, rx, rz, y=-151.9, c=0x492634, edge=0xa95e36):
    p = V((x, y, z))
    mid = pen.dot(p, c)
    rim = [pen.dot(p+V((rx*cos(i*tau/13), 0, rz*sin(i*tau/13))), edge) for i in range(13)]
    for j in range(len(rim)):
        pen.faces.append((mid, rim[j], rim[j-1]))


def knot(p, a, radius, width, color, wraps):
    # Bound end of a tapering bundle. The last turn climbs across the others.
    u, v = frame(a, X)
    path = []
    for i in range(wraps*16+1):
        t = i/(wraps*16)
        q = i*tau/16 + .13
        path.append(p + (v*sin(q)+u*cos(q))*(radius+.45*cos(q*3))
                    + a*width*(t-.5-.08*sin(q+.81*t)))
    cord(path, width/(wraps*1.65), color, stripe=.13)


def jar():
    foot = V((713, BENCH, 83))
    shadow(703, 78, 94, 81)
    # Coarse fired foot, iron-red clay, a brushed indigo slip and an open lip.
    turned(foot, [(0,52,INK),(4,57,0x853938),(10,57,0xb45437),(13,55,0x732836),
                  (22,70,0xc25033),(42,83,0xeb763e),(56,86,0xd95432),
                  (59,86,0x782c2a),(61,86,0xe99649),(64,86,0xf6b152),
                  (66,86,0x17353e),(95,81,0x348682),(98,80,0xf4bb60),
                  (102,78,0xd76a32),(117,68,0xe5773e),(130,54,0xa03a29),
                  (151,53,0x753131),(155,62,0xb73c25),(160,65,0xea7744),
                  (168,64,0xf39152),(172,60,0xffc771),(172,50,0xffca81),
                  (169,46,0xa04b31),(164,44,0x682637),(156,44,0x372032),
                  (131,46,0x221d2d),(109,57,0x221926)], 28, wobble=1.2)
    # Lotus-point brush marks follow the slope of the belly.
    for j in range(14):
        a = j*tau/14
        def point(t, h):
            return foot + radial(a+t)*(87.8-.17*(h-66)) + Y*h
        light = -.23 + .34*radial(a).dot(SUN)
        pen.face((point(0,69), lit(0xe39745, light)), (point(-.133,82),lit(0xfbc476,light)),
                 (point(.009,93),lit(0xffda8d,light)), (point(.13,82),lit(0xc1692f,light)))
        dab(point(.224,81), Y*7, radial(a+.224+pi/2)*5, lit(0xffda8a, light), 0xce893c)
    # A few unglazed scars left behind by the wheel, just below the slip.
    for j in range(36):
        a = j*2.41
        h = rnd(39,54)
        q = foot+radial(a)*(85.6+.19*(h-39))+Y*h
        shade = radial(a).dot(SUN)*.28-.17
        dab(q, radial(a+pi/2)*rnd(5,19), (Y+radial(a)*.19)*rnd(.8,2.9),
            lit(0xffac61 if j%3 else 0xb23e2c,shade),lit(0xe36030,shade))
    pen.finish(tools, "Burnished clay • lotus slip", foot)
    knot(foot+Y*142, Y, 56, 20, 0xca8a43, 4)
    root = foot+V((-34,141,48))
    for j, side in enumerate([-1, 1]):
        controls = [root, root+V((40*side,26,9+22*side)),
                    root+V((50*side,-15,13+19*side)), root+V((1,-4,3))]
        cord(arc(controls,13), 2.25, 0xeead64, stripe=.14)
        path = arc([root,root+V((15*side,-29,21)),root+V((21*side,-46,46)),
                    root+V((22*side-9,-88+22*j,39+14*side))],11)
        cord(path, 2.3, 0xd58942, stripe=.14)
        for s in [-1,0,1]:
            cord([path[-1],path[-1]+V((s*2,-5,0)),path[-1]+V((4*s-2,-11+s*2,s))],
                 [1.1,1,.4],0xf9be73,4)
    turned(root, [(-6,3,0xbc7837),(0,8,0xe7ac67),(6,4,0xf3ac57)], 7, Z)
    pen.finish(tools, "Coir • four winds and a loose bow", root)
    return foot


def hand_tools(foot):
    # Two worn handles share the mouth. The steel has a cold core, warm reflected edges.
    for i, axis in enumerate([V((-.24,.962,-.115)), V((.39,.917,.098))]):
        a = axis.normalized()
        p = foot + Y*52 + (-5 if i else 6)*X
        u, v = frame(a, V((.78,0,.63)))
        turned(p, [(0,12,INK),(73,17,0x6e3430),(109,14,0xb25833),(133,18,0xdc8243),
                   (142,17,0x923e2b),(145,13,0x622e31),(148,14,0xf4b650),
                   (159,13,0xae6931),(162,11,0xffd986),(165,8,0x483742),
                   (171,6,0x766460),(192,6,0x33414c),(197,6,0x94957d)], 10, a)
        if i == 0:
            # Concave scoop with a planished spine and a thin ground edge.
            root = p+a*191
            rows = []
            for h, w, d, tone in [(0,7,0,-.45),(10,26,3,-.13),(22,37,9,.04),
                                   (61,35,13,.11),(90,22,8,-.04),(110,3,2,.14)]:
                row = []
                for t, c in zip([-1,-.92,-.56,-.1,0,.19,.79,.94,1],
                                [0xffdda0,0x8d9985,0x496578,0x203e50,0x91afac,
                                 0x618494,0x314359,0x6e797a,0xdab473]):
                    bend = d*t*t - 7*sin(h*.026)
                    q = root + a*h + u*(w*t) - v*bend
                    row.append(pen.dot(q,lit(c,tone+.047*sin(t*5+h))))
                rows.append(row)
            pen.bridge(rows)
            for k in [-1,1]:
                dab(root+a*55+u*12*k+v*6.5, a*29, u*1.7, 0xbec1a4, 0x5d777c)
            pen.finish(tools, "Transplanting trowel • scooped blade", p)
        else:
            root = p+a*195
            cord([root-u*33, root-u*21, root, root+u*21, root+u*33],
                 [4,6,8,6,4], 0x6f8887, 6)
            for j in [-1,0,1]:
                q = root+u*j*32
                tine = arc([q,q+a*38,q+a*62-v*3,q+a*(78-6*abs(j))-v*26], 7)
                cord(tine, [5,5,4.6,4.4,4.1,3.6,2.7,.95],0x78918d,6)
            pen.finish(tools, "Three-tine weeder • swept tips", p)


# Each side of a leaf catches a different wash. Hook the tip and roll the
# section about the midrib, lifting even the silhouette off the plane.
DRY = [(0x174442,0x428168,0xaaa246), (0x364430,0x918e36,0xe9a841),
       (0x23393a,0x61723b,0xd79b3f), (0x2b3946,0x237362,0x92aa4a)]
LIVE = [(0x123a38,0x228764,0x9ec849), (0x134341,0x56913f,0xcfda55),
        (0x163249,0x22715d,0x89bd5b)]


def leaf(path, width, side, palette, turn, veins=False):
    dark, green, gold = palette
    rows = []
    for i, p in enumerate(path):
        t = i/(len(path)-1)
        tangent = path[min(len(path)-1,i+1)] - path[max(0,i-1)]
        u, v = frame(tangent,side)
        a = turn*(t-.2)
        span, normal = u*cos(a)+v*sin(a), v*cos(a)-u*sin(a)
        w = width*(.018+sin(pi*t)**.78)*(1.23-.55*t)
        value = -.36*(1-t)**3 + .11*sin(5*t+turn)
        hue = wash(green,gold,t**2)
        row = []
        # Paint the ribs directly into the leaf. No coplanar decals in a close-up.
        rib = [(-.058,green),(0,gold),(.056,hue)] if veins else [(0,wash(gold,green,.22))]
        stroke = .28 if i%2 and veins else 0
        samples = [(-1,dark),(-.54,wash(green,gold,stroke)),*rib,
                   (.58,wash(hue,gold,stroke)),(1,wash(gold,green,.61))]
        for j, (s,c) in enumerate(samples):
            q = p+span*s*w+normal*w*(s*s*.37+.056*sin(t*17)*abs(s))
            q += tangent.normalized()*w*.47*abs(s)
            col = wash(c, gold, t**4)
            row.append(pen.dot(q,lit(col,value+.05*cos(t*26+j))))
        rows.append(row)
    pen.bridge(rows)


def blossom(p, direction, r, dyes, phase, layers=2):
    # Crimped petal edges rise around a tuft of stamens.
    a = direction.normalized()
    u, v = frame(a,X)
    base, mid, high = dyes
    for k in range(layers):
        count = 7-2*k
        for i in range(count):
            b = phase+i*tau/count+k*.51
            out = (u*cos(b)+v*sin(b))*r*(1-.4*k)*rnd(.88,1.07)
            side = (v*cos(b)-u*sin(b))*r*(1-.3*k)
            h = p+a*r*k*.27
            tip = h+out+a*r*rnd(.16,.42)
            paper = lit(high, rnd(-.16,.09))
            ridge = h+out*.54 + a*r*.08
            t = h+out*.73 + a*r*.27
            pen.face((h,base),(t-side*.32,mid),(tip-side*.21,paper),
                     (tip,mid),(ridge,mid))
            pen.face((h,base),(ridge,mid),(tip,paper),(tip+side*.24,paper),
                     (t+side*.35,mid))
    turned(p, [(0,r*.18,base),(.33*r,.32*r,0xf4801d),(.61*r,.24*r,0xffc54a),
               (.65*r,r*.12,0xffde80)], 7, a)


MADDER = (0x821b2b,0xdc3d2c,0xff9051)
TURMERIC = (0x982e21,0xee6a18,0xffc442)
JASMINE = (0xa96542,0xf0bd74,0xffedb9)


def drying():
    # Bamboo spans the shadowed bay left of the flame. A dowel pin on
    # the underside of the lintel takes the free end.
    start, end = V((-633,765,-121)), V((-24,741,-121))
    axis = (end-start).normalized()
    length = (end-start).length
    turned(start, [(0,15,0x602e2f),(47,15,0x8f4929),(52,19,0x512d26),
                   (59,18,0xe29947),(65,14,0xc07d3f),(319,13,0xc78139),
                   (323,17,0x814126),(327,17,0xe6aa5d),(335,13,0xbe7437),
                   (length-34,12,0xcc813c),(length-28,15,0x7b4126),
                   (length-20,16,0xe7ae68),(length,13,0xa3572d)], 9, axis, .6)
    for x in [-620,-62]:
        p = V((x,973,-189))
        turned(p, [(0,23,INK),(12,25,0x89442c),(22,17,0xd7943b),
                   (66,10,0x95552a),(72,14,0xffcb62),(82,9,TEA)], 9, Z)
        q = start+axis*(x-start.x)
        for s in [-1,1]:
            cord([p+Z*60+X*(s*10), q+Z*17*s, q-Y*16],3.1,0xe2a861)
        knot(q,axis,16,26,0xcc8c42,5)
    pen.finish(herbs, "Split bamboo rail and teak pegs", start)

    for i, (dist, length, lean, hue, size) in enumerate([
            (137,249,-28,TURMERIC,1.04), (312,343,24,MADDER,1.15),
            (467,205,29,JASMINE,.77)]):
        hook = start + axis*dist
        tie = hook + V((lean*.22,-51-17*(i%2),16))
        bottom = tie + V((lean,-length,12))
        for s in [-1,1]:
            pts = [hook+X*s*6+Z*14, hook+Y*15+X*s*4,
                   hook-Z*15, tie-Y*3+X*s*9, tie+X*s*7+Z*12, hook+X*s*6+Z*14]
            cord(pts,2.2,0xb3753c,4)
        for j in range(5):
            a = 2.4*j+.9*i
            p = bottom+V((sin(a)*57,44*j,cos(a)*29))
            path = arc([tie+V((sin(a)*17,39,cos(a)*9)),tie-Y*20,
                        tie.lerp(p,.69)+X*31*sin(a),p],8)
            cord(path, [3.2]*3+[2.1]*4+[1.6,1.2],0xb78e44,5)
            for side in [-1,1]:
                h = path[3+(j+side)%3]
                d = V((side*rnd(37,86),-rnd(80,138),rnd(7,32)))
                tip = h+d*size
                fold = arc([h,h+V((side*32,-13,0)),tip+V((-side*9,11,16)),
                            tip+V((-side*14,4,-11))],7)
                leaf(fold,rnd(14,26)*size,X+Z*rnd(-1,1),DRY[(i+j+side)%4],
                     side*rnd(.55,1.94),j<2)
            if j < 3:
                direction = V((sin(a)*.66,-.88,.5+.42*cos(a)))
                turned(p, [(-19,3,0x72442b),(-7,11,0x907c2d),(2,14,0xaf8531)],7,direction)
                blossom(p,direction,rnd(22,33)*size,hue,i+2*j)
            else:
                for k in range(3):
                    pod = p+V(((k-1)*9,8*k,8))
                    turned(pod,[(-15,1,0x955623),(-11,5,0xc08243),(-4,6,0xe8ab4d),
                                (3,2,0xa5803c)],5)
        knot(tie, Y, 13, 19, 0xeab462,4)
        pen.finish(herbs, ["Marigolds • seed heads", "Red flowers • curing leaves",
                           "Jasmine • golden pods"][i], hook)


def planted():
    for i, s in enumerate([-1,1]):
        base = V((s*500,-151,0))
        # Slip line and comb marks on the two existing pots.
        for j in range(12):
            def point(k,h):
                return base + radial((j+k)*tau/12)*(84+(h-30)*.438)+Y*h
            shade = -.17+.28*SUN.dot(radial((j+.5)*tau/12))
            pen.face((point(.08,77),lit(0x85402a,shade)),
                     (point(.51,48),lit(0xad452c,shade)),
                     (point(.92,77),lit(0x974628,shade)),
                     (point(.51,68),lit(0xcf6040,shade)))
            pen.face((point(.19,78),lit(0xe9b553,shade)),
                     (point(.5,58),lit(0xffdf87,shade)),
                     (point(.79,78),lit(0xfada8b,shade)))
        turned(base, [(79,105,0x8d3c2c),(81,106,0xffda8b),(85,107,0xed9643)], 12, caps=False)
        # Drooping nursery shoots soften the stiff, upright leaves in the landmark.
        root = base+Y*116
        for j in range(10):
            a = .25 + j*tau/10+i*.4
            d = radial(a)
            q = root+d*rnd(107,141)+Y*rnd(-21,27)
            path = arc([root+d*6, root+d*46+Y*rnd(108,164),q+Y*66,q],8)
            width, curl = rnd(15,28), rnd(-1.3,1.3)
            if not (s>0 and j in (5,6)):
                leaf(path, width,radial(a+pi*.5),LIVE[j%3],curl,j in [1,2,3])
        for j in range(3):
            # Keep the tiny bead on Pip's leaf the only light spot by her bill.
            if s > 0 and j == 0:
                continue
            d = V((s*(-35+52*j),[175,224,192][j]-(42 if i else 0),32*j-52))
            path = arc([root,root+Y*109,root+d*.79+X*s*54,root+d],8)
            cord(path,[3.1,3,2.8,2.5,2.3,2.1,1.9,1.7,1.5],0x8da038,4)
            a = V((s*.4,.9,.7))
            turned(path[-1], [(-10,2,0x405f32),(-2,9,0x76913d),(4,6,0x8da044)],6,a)
            if j == 1:
                blossom(path[-1], a, 25 if i else 31, JASMINE if i else MADDER, i*.45)
            else:
                turned(path[-1], [(0,5,0xaa5d35),(7,10,0xdf622d if not i else 0xecc778),
                                  (18,7,0xff9b51 if not i else 0xffebac),
                                  (24,1,0xffd586)],7,a)
        pen.finish(plants, ("Nursery • young shoots", "Nursery • pale buds")[i], base)


def timber():
    # Raised edge, small dowels and the burnished line made by years of use.
    section = [(312,-154,0xb96533),(319,-151.8,0xf0a95b),(324,-157,0xcd7136),
               (324,-162,0x853628),(320,-165,0x662932),(320,-214,0xa0432a),
               (323,-218,0x632930),(324,-223,0xcb6d35),(322,-230,0x833329),
               (317,-237,0x482232),(312,-237,0x351d29)]
    rows = []
    for i in range(26):
        x = 820*(i/12.5-1)
        row = []
        for z,y,c in section:
            q = V((x,y+sin(x*.014),z))
            row.append(pen.dot(q,lit(c,rnd(-.14,.1))))
        rows.append(row)
    pen.bridge(rows)
    pen.faces += [rows[0][::-1],rows[-1]]
    for x in [-786,-590,0,590,786]:
        turned(V((x,-192,319)),[(0,15,0x321d2b),(3,15,0x612a20),(5,11,0xc2793a),
                                 (7,10,0xd8904c),(9,8,0xefb566)],9,Z)
    for i in range(48):
        p = V((rnd(-709,709),-190+rnd(-20,20),321))
        dab(p,X*rnd(21,129),Y*rnd(.6,3.7),0x693034 if rnd(0,1)<.4 else 0xc46536,0x8c412d)
    for i in range(128):
        x, z = rnd(-765,765), rnd(-146,305)
        if (x/249)**2+(z/189)**2 < 1 or 173<x<521 and z>39:
            continue
        dab(V((x,-152.48,z)),V((rnd(19,100),0,rnd(-1.5,1.5))),Z*rnd(.7,3.5),
            0xd5884a if rnd(0,1)<.48 else 0xa55131,0xbd713e)
    pen.finish(joinery, "Teak lip • dowels and wear", V((0,-195,316)))
    # Brass nailheads and rubbed corners on the teak jambs.
    for s in [-1,1]:
        x = 630*s
        for y in [771,869]:
            p = V((x,y,-173))
            if y != 771:
                for j in range(4):
                    a = j*pi/2
                    d = X*cos(a)+Y*sin(a)
                    e = -X*sin(a)+Y*cos(a)
                    pen.face((p+Z*3,0x643029),(p+Z*3+d*28+e*11,0xab542b),
                             (p+Z*3+d*40,0xed983c),(p+Z*3+d*31-e*11,0xf7b355))
            turned(p,[(0,18,0x512532),(6,21,0x6e2f24),(9,17,0xc87b3d),
                      (11,13,0xefaf4c),(15,10,0xfcd580)],9,Z)
        for j in range(17):
            p = V((x+rnd(-43,43),rnd(36,697),-169.7))
            dab(p,Y*rnd(39,178),X*rnd(.6,3.5),j%2 and 0x9b4e2c or 0x643036,0x74342a)
        pen.finish(joinery, "Casement • brass pins " + ("L" if s<0 else "R"),V((x,0,-170)))


def silk():
    # A short remnant. Double saffron weft and an uneven, hand-torn fringe.
    # The crease clears the rounded edge of the ledge.
    profile = [(79,-149),(137,-148),(177,-149),(236,-147),(273,-146),
               (302,-145),(317,-144),(326,-147),(330,-156),(332,-172),
               (332,-200),(331,-228),(332,-252),(333,-257),(333,-264),
               (333,-269),(332,-277),(331,-282),(332,-288)]
    def at(i, j):
        z, y = profile[j]
        t = i/16
        wave = .78*sin(t*14+j*.17)+.28*sin(t*25+.08*j)
        fold = min(1,max(0,(j-6)*.4))
        x = -441+141*t + 29*sin(j*.11) + 5*cos(j*.36)
        q = V((x,y+(1-fold)*(4+4*wave)+fold*(7*t+3*sin(t*8)),
               z+fold*(6+(5+j*.22)*wave)))
        distance = ((x+370)**2+(z-187)**2)**.5
        contact = max(0.,min(1.,(91-distance)/47))
        q.y += (-146-q.y)*contact
        return q, wave, contact
    for j in range(len(profile)-1):
        rows = []
        for k in [j,j+1]:
            row = []
            for i in range(17):
                p, wave, contact = at(i,k)
                c = 0xc1582c if j in (12,14) else 0xe99644 if j == 16 else 0xffdfa8
                if i in (0,16):
                    c = 0xbb683d
                shade = -.2+.15*wave+.12*cos(i*.92+k*.31)
                shade += -.1 if j>=8 else .08
                row.append(pen.dot(p,lit(c,shade-.52*contact)))
            rows.append(row)
        pen.bridge(rows)
    for i in range(17):
        p, _, _ = at(i,18)
        y = rnd(8,18)
        cord([p,p+V((2,-y*.54,1)),p+V((rnd(-4,5),-y,3))],
             [1.8,1.5,.6],0xf5c789 if i%3 else 0xd27639,4)
    pen.finish(bench, "Bandage offcut • two saffron stripes", V((-350,-150,300)))


def seed_dish():
    # A shallow sorting dish and a pair of split pods weigh down the offcut.
    p = V((-370,-146,187))
    turned(p,[(0,43,0x412536),(6,48,0x723429),(16,66,0xbb492a),
              (26,73,0xe58043),(31,76,0x7d3424),(35,76,0xe8933f),
              (37,73,0xfec568),(36,68,0xffc877),(29,65,0xc34829),
              (15,49,0x692735),(10,29,0x4c2933)],19,wobble=1.1)
    for j in range(30):
        a, r = 2.4*j, 8*(j**.5)
        b = p+radial(a)*r+Y*(16+5*cos(j)+.08*r)
        shade = [0xeea748,0xae512d,0xfcce79,0x713030][j%4]
        turned(b,[(-5,2,0x532b2c),(0,rnd(6,10),shade),(6,3,lit(shade,.36))],6)
    for s in [-1,1]:
        start = p+V((-55,35,-50*s))
        path = arc([start,start+V((10,12,7*s)),p+V((26,12,-13*s)),
                    p+V((78,44,18*s))],8)
        leaf(path,14,Z,(0x6f3323,0xbc702c,0xfddb76),s*.9)
    pen.finish(bench, "Seed sorting • split pods and red clay",p)
    # Several nested, still-empty seed pots at the far end, in cool shadow.
    p = V((-709,BENCH,-55))
    shadow(-706,-57,86,87)
    for j in range(3):
        q = p+Y*32*j
        turned(q,[(0,41,INK),(5,46,0x7b3333),(54,64,0xc75a33),
                  (68,67,0xe98541),(70,70,0x702330),(76,73,0xeb8d47),
                  (85,73,0xb94c26),(88,70,0xffb25c),(88,64,0xf59d52),
                  (74,62,0x8e352a),(20,39,0x44202c)],18,wobble=.8)
    pen.finish(bench,"Terracotta • three thumb pots",p)


def sweep():
    # Keep the wire insert and the underside of the basket clear.
    for x,z,a,s in [(-653,105,.5,1),(-566,196,1.5,.82),(-288,-66,-1.23,.78),
                    (-191,232,-.5,.83),(537,175,.18,.55),(692,225,2.9,.8)]:
        p = V((x,-151,z))
        d = radial(a)*107*s
        shadow(x+.51*d.x,z+d.z*.55,49*s,24*s,-152.1,0x773728,0xbb673a)
        path = arc([p,p+d*.26+Y*27,p+d*1.3-Y*15,p+d*.88+Y*23],8)
        leaf(path,19*s,radial(a+pi/2),DRY[int(abs(x))%4],.72,True)
    for j in range(37):
        x, z = [(-666,161),(-227,236),(599,233),(-278,-68)][j%4]
        p = V((x+rnd(-70,70),-151,z+rnd(-55,55)))
        a = j*2.4
        if j%3 == 0:
            d = radial(a)
            o = radial(a+pi/2)
            pen.face((p,0x9f392a),(p+d*13-o*7+Y*4,0xe75e23),
                     (p+d*19+Y*7,0xffaa43),(p+d*14+o*7+Y*2,0xff8032))
        else:
            shade = [0x913726,0xe9a943,0x5e3833][(j//3)%3]
            turned(p,[(0,4,TEA),(3,rnd(3,5),shade),(6,2,lit(shade,.28))],5)
    pen.finish(bench,"Leavings • curls of leaf and petal",V((-216,-151,235)))


def mending():
    # The first basket alone has a mended rim. A scrap of silk folds
    # across it at the front left. Later the wrens inherit that basket.
    rows = []
    for i in range(13):
        a = 2.46+(i-6)*.037
        ripple = sin(i*1.36)
        section = [(146,8),(160,14),(173,15),(182,14),(189,9),
                   (190,0),(187,-8),(181,-20),(177,-37),(173,-46),(171,-52)]
        row = []
        for j,(r,h) in enumerate(section):
            t = j/10
            v = a + .042*t
            d = r + ripple*1.8 + sin(i*3)*t
            p = V((1.2*cos(v)*d,h+1.8*ripple+3*t*cos(2*i),sin(v)*d))
            col = 0xd56a30 if j in [2,7] else 0xffe6af
            if i in [0,12]:
                col = 0xde8436
            row.append(pen.dot(p, lit(col,.11*ripple-.32*t-.08)))
        rows.append(row)
    pen.bridge(rows)
    for i in range(1,12,2):
        p = pen.points[rows[i][9]]
        d = V((-.8,0,.6))
        cord([p-d*7+Y*5,p+d*2+Y*5,p+d*3-Y*3,p+d*3-Y*9,p-d*20-Y*10],1.65,0xad4629,5)
    pen.finish(bench, "S1_Old basket • darned binding", V((-163,0,105)))


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def guides():
    """Viewport-only registration with the procedural landmark. No guides ship."""
    group = collection("06 • Cottage guides (viewport only)")
    group.hide_render = group.hide_select = True

    def plank(x,y,z,w,h,d):
        ends = []
        for side in [-1,1]:
            ends.append([pen.dot(V((x+dx*w*.5,y+h*side*.5,z+dz*d*.5)),
                        0x685759 if side == 1 else 0x392f41)
                        for dx,dz in [(1,1),(1,-1),(-1,-1),(-1,1)]])
        pen.bridge(ends,True)
        pen.faces += [ends[0][::-1],ends[1]]

    plank(0,-196.5,-28,1645,87,688)
    plank(0,987,-256,1490,155,142)
    plank(0,426,-327,1270,1172,129)
    for side in [-1,1]:
        plank(630*side,432.5,-247,98,1185,153)
        turned(V((side*500,-151,0)),[(0,66,INK),(30,82,0x8f5a4a),
               (95,110,0xab7358),(105,110,0xd19564),(115,84,0x6c3e3e)],12)
    turned(V((239,404,-162)),[(-206,7,0x78534a),(-170,44,0x564348),
           (-132,26,0x765743),(-102,92,0x663a31),(-59,127,0xc48951),
           (-47,124,0xe3b666)],10)
    start = len(pen.points)
    turned(V((0,0,0)),[(-153,130,INK),(-125,134,0x6d5140),(-93,153,0x936845),
           (-44,170,0xa98860),(-4,176,0xb38560),(5,181,0xd69c69),
           (9,144,0x98504a),(-6,66,0x692f36)],36)
    for p in pen.points[start:]:
        p.x *= 1.2
    obj = pen.finish(group,"Registration • sill, pots, basket and lamp",V((0,0,0)))
    obj.hide_render = True


def material():
    m = bpy.data.materials.new("Gouache • Color")
    if not m.node_tree:
        m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    color = nodes.new('ShaderNodeVertexColor')
    color.layer_name = 'Color'
    color.location.x = -400
    em = nodes.new('ShaderNodeEmission')
    em.location.x = -190
    links.new(color.outputs['Color'],em.inputs['Color'])
    links.new(em.outputs[0],out.inputs['Surface'])
    return m


def configure():
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.view_settings.view_transform = 'Standard'
    bpy.context.preferences.filepaths.save_version = 0
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.shading.light = 'FLAT'
            view.shading.color_type = 'VERTEX'
            view.clip_start = .001
            view.region_3d.view_location = V((0,0,.32))
            view.region_3d.view_distance = 2.24
            view.region_3d.view_rotation = V((-.38,2.1,-.52)).to_track_quat('-Z','Y')


def export():
    # Join only in the disposable background session, after saving the source.
    groups = {}
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and not obj.hide_render:
            tag = obj.name.split('_',1)[0]
            label = tag+'_Mending' if tag.startswith("S") and tag[1:].isdigit() else 'Workshop'
            groups.setdefault(label,[]).append(obj)
    bpy.ops.object.select_all(action='DESELECT')
    batches = []
    for label,objects in groups.items():
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        if len(objects)>1:
            bpy.ops.object.join()
        obj = bpy.context.object
        obj.name = label
        obj.data.name = label
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        batches.append(obj)
        obj.select_set(False)
    for obj in batches:
        obj.select_set(True)
    GLB.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(GLB),use_selection=True,export_format='GLB',
        export_yup=True,export_materials='NONE',export_vertex_color='ACTIVE',
        export_texcoords=False,export_normals=False,export_animations=False,
        export_skins=False,export_morph=False,export_cameras=False,export_lights=False)


if __name__ == '__main__':
    if '--export-only' in sys.argv:
        bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        paper = material()
        tools = collection("01 • By the shutter")
        herbs = collection("02 • The drying rail")
        plants = collection("03 • Nursery pots")
        bench = collection("04 • At the bench")
        joinery = collection("05 • Joinery")
        hand_tools(jar())
        drying()
        planted()
        timber()
        silk()
        seed_dish()
        sweep()
        mending()
        guides()
        configure()
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),compress=True)
    export()
