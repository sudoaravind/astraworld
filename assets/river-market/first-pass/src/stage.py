# A painted studio sweep and reflective pool, both excluded from exports.
study = collections["STUDY"]


def canvas(name, p, f, m, uv=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([bm(a) for a in p], [], f)
    if uv:
        mesh.uv_layers.new(name="Stage").data.foreach_set("uv", np.asarray(uv, "f").ravel())
    mesh.materials.append(m)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    study.objects.link(ob)
    return ob


m, nt, out = blank("Backdrop | estuary")
pic = node(nt, "TexImage", -435, 160)
pic.image = bpy.data.images.load(str(root / "cache/estuary.jpg"))
pic.image.pack()
em = node(nt, "Emission", -120, 150)
nt.links.new(pic.outputs[0], em.inputs[0])
nt.links.new(em.outputs[0], out.inputs[0])
p = []
f = []
uv = []
for i in range(160):
    a = tau * i / 160
    p.extend([(168 * sin(a), -168 * cos(a), z) for z in (-15, 109)])
    f.append([2 * i, 2 * i + 1, (2 * i + 3) % 320, (2 * i + 2) % 320])
    uv.extend([(i / 160, 0), (i / 160, 1), ((i + 1) / 160, 1), ((i + 1) / 160, 0)])
canvas("Painted sweep", p, f, m, uv)
water = bpy.data.materials.new("Studio only | water")
water.use_nodes = True
nt = water.node_tree
bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
bs.inputs["Metallic"].default_value = 1
bs.inputs["Base Color"].default_value = (0.37, 0.62, 0.57, 1)
bs.inputs["Roughness"].default_value = 0.013
bs.inputs["Emission Color"].default_value = (0.003, 0.054, 0.066, 1)
bs.inputs["Emission Strength"].default_value = 1
st = node(nt, "TexCoord", -1200, 245)
mul = node(nt, "VectorMath", -952, 220)
mul.operation = "MULTIPLY"
mul.inputs[1].default_value = (0.47, 3.12, 1)
nt.links.new(st.outputs["Object"], mul.inputs[0])
n = node(nt, "TexNoise", -660, 245)
n.inputs["Scale"].default_value = 1.74
n.inputs["Detail"].default_value = 1.7
nt.links.new(mul.outputs[0], n.inputs[0])
b = node(nt, "Bump", -425, 245)
b.inputs["Strength"].default_value = 0.57
b.inputs["Distance"].default_value = 0.012
nt.links.new(n.outputs["Fac"], b.inputs["Height"])
nt.links.new(b.outputs[0], bs.inputs["Normal"])
canvas("Pool", [(-164, -161, 0), (-164, 165, 0), (164, 165, 0), (164, -161, 0)], [(0, 1, 2, 3)], water)


# A few articulated leaves on either side of the frame. No trees in the model.
def emission(name, col):
    m, t, output = blank(name)
    e = node(t, "Emission", -120, 121)
    e.inputs[0].default_value = (*col, 1)
    t.links.new(e.outputs[0], output.inputs[0])
    return m


def linear(c):
    return tuple(i**2.2 for i in hue(c))


leaves = [
    emission("Gouache " + str(j), linear(v))
    for j, v in enumerate(["173b37", "2a6250", "669047", "9dad4b", "488355", "cbbe61", "2b5350"])
]
banks = [([], []) for j in leaves]


def leaf(a, b, c, ix):
    p, f = banks[ix]
    i = len(p)
    p.extend([a, b, c])
    f.append((i, i + 1, i + 2))


def spray(x, y, h, s):
    for j in range(12):
        a = j * 2.4
        d = V((cos(a), sin(a), 0))
        u = V((-d.y, d.x, 0))
        start = V((x, y, h))
        l = s * r(0.71, 1.42)

        def blade(t):
            return start + d * (l * t) + V((0, 0, l * (t * (2.4 - j * 0.119) - 1.23 * t * t)))

        for i in range(12):
            t = i / 12
            A = blade(t)
            B = blade(t + 1 / 12)
            for k in (-1, 1):
                p = A + d * (0.093 * l) + u * (k * sin(pi * t) * 0.151 * l) + V((0, 0, -0.07 * l))
                q = (
                    B
                    + d * (0.093 * l)
                    + u * (k * sin(pi * (t + 0.081)) * 0.151 * l)
                    + V((0, 0, -0.07 * l))
                )
                n = ([0, 1, 4] if k > 0 else [1, 4, 2])[j % 3] if t < 0.7 else [2, 3, 5, 4][j % 4]
                leaf(A, B, p, n)
                leaf(B, p, q, n)


for x, y, size in [
    (-39, -18, 2),
    (-10, -29, 1.75),
    (-45, -12, 4.3),
    (-51, -6, 2.7),
    (-8.1, -18, 1.35),
    (9, -23, 2),
    (24, -20, 2.7),
    (37, -15, 2.3),
    (57, -11, 1.7),
    (68, -8, 3),
    (23.5, -4.5, 1.5),
]:
    spray(x, y, 1.18, size)
for j, (p, f) in enumerate(banks):
    canvas("Studio • leaves " + str(j), p, f, leaves[j])
