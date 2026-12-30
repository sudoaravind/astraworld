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
bs.inputs["Base Color"].default_value = (0.47, 0.72, 0.61, 1)
bs.inputs["Roughness"].default_value = 0.005
bs.inputs["Emission Color"].default_value = (0.001, 0.036, 0.043, 1)
bs.inputs["Emission Strength"].default_value = 1
st = node(nt, "TexCoord", -1200, 245)
mul = node(nt, "VectorMath", -952, 220)
mul.operation = "MULTIPLY"
mul.inputs[1].default_value = (0.41, 2.23, 1)
nt.links.new(st.outputs["Object"], mul.inputs[0])
n = node(nt, "TexNoise", -660, 245)
n.inputs["Scale"].default_value = 1.21
n.inputs["Detail"].default_value = 1.7
nt.links.new(mul.outputs[0], n.inputs[0])
b = node(nt, "Bump", -425, 245)
b.inputs["Strength"].default_value = 0.57
b.inputs["Distance"].default_value = 0.014
nt.links.new(n.outputs["Fac"], b.inputs["Height"])
nt.links.new(b.outputs[0], bs.inputs["Normal"])
canvas("Pool", [(-164, -161, 0), (-164, 165, 0), (164, 165, 0), (164, -161, 0)], [(0, 1, 2, 3)], water)


read("foliage.py")
read("pool.py")
