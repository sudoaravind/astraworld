"""Background only. Run from the river-market folder."""

import bpy

assert bpy.app.background
from pathlib import Path
import os, sys

base = Path(__file__).resolve().parent
os.chdir(base.parent)


def read(file):
    exec(compile((base / file).read_text(), str(base / file), "exec"), globals())


read("form.py")
read("goods.py")
read("vents.py")
read("offering.py")
read("scallop.py")
read("houses.py")
read("quay.py")
print("forms", sum(len(x) for x in forms.values()), flush=True)
unit("STUDY", 938, 938, 0, 0)
for i in range(16):
    for j in range(5):
        x = (i - 8) * 10
        y = -52.04 + j * 10
        face(
            [(x, y, 1.187), (x + 10, y, 1.187), (x + 10, y + 10, 1.187), (x, y + 10, 1.187)],
            "lime",
            hue("e2c599", 1),
            bake=12,
            flag=3,
        )
for i in range(80):
    box(2 * i - 79, -2.104, -0.15, 1.998, 0.13, 1.336, "lime", "8d7869", flag=3)
print("packing", flush=True)
data = np.array([a for group in forms.values() for a, b in group], dtype="f")
bake = np.array([b for group in forms.values() for a, b in group], dtype="f")
sections = {}
ix = 0
for sub, group in forms.items():
    sections[sub] = slice(ix, ix + len(group))
    ix += len(group)
forms.clear()


def pack():
    ix = np.where(bake > 0)[0]
    w = np.linalg.norm(data[ix, :3] - data[ix, 5:8], axis=1) * bake[ix]
    h = np.linalg.norm(data[ix, :3] - data[ix, 15:18], axis=1) * bake[ix]
    f = min(1, np.sqrt(4096 * 2048 * 0.795 / ((w + 4) * (h + 4)).sum()))
    while True:
        sizes = np.stack([np.maximum(3, np.int32(w * f)), np.maximum(3, np.int32(h * f))], axis=1)
        x, y, high = 2, 2050, 0
        for j in np.argsort(-sizes[:, 1]):
            a, b = map(int, sizes[j])
            if x + a > 4094:
                x = 2
                y += high + 4
                high = 0
            data[ix[j], 23:27] = x, y, a, b
            x += a + 4
            high = max(high, b)
        if y + high <= 4094:
            break
        f *= 0.97
    print("bake scale", f, y + high, flush=True)


pack()
data.tofile("cache/forms.bin")
subprocess.run(["cache/day"], check=True)
name = "Egret" if not far else "Egret-skyline"
subprocess.run([os.environ["BLENDER_PYTHON"], "src/encode.py", name], check=True)
col = np.fromfile("cache/color.bin", dtype="f").reshape(-1, 4, 3)
col = np.where(col > 0.04045, ((col + 0.055) / 1.055) ** 2.4, col / 12.92).astype("f")
pts = data[:, :20].reshape(-1, 4, 5)
uv = pts[:, :, 3:5].copy()
idx = np.where(bake > 0)[0]
uv[idx, :, :] = data[idx, None, 23:25] + (data[idx, None, 25:27] - 1) * np.array(
    [[0, 0], [1, 0], [1, 1], [0, 1]]
)
uv = (uv + 0.5) / 4096
xyz = pts[:, :, :3]
# In the saved file, individual trades have local, ground-level origins.
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
scene.unit_settings.system = "METRIC"
scene.view_settings.view_transform = "Standard"
scene.render.engine = "CYCLES"
scene.cycles.samples = 10
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 2
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.threads_mode = "FIXED"
scene.render.threads = 3


def node(nt, kind, x, y):
    ob = nt.nodes.new("ShaderNode" + kind)
    ob.location = x, y
    return ob


def blank(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    return m, nt, node(nt, "OutputMaterial", 440, 150)


mat, nt, out = blank("River colours | indigo and fired clay")
vc = node(nt, "VertexColor", -710, -60)
vc.layer_name = "Daylight"
tex = node(nt, "TexImage", -710, 295)
tex.image = bpy.data.images.load(str(root / "exports" / f"{name}.jpg"))
tex.image.pack()
mix = node(nt, "MixRGB", -296, 169)
mix.blend_type = "MULTIPLY"
mix.inputs[0].default_value = 1
nt.links.new(tex.outputs[0], mix.inputs[1])
nt.links.new(vc.outputs[0], mix.inputs[2])
em = node(nt, "Emission", 33, 150)
nt.links.new(mix.outputs[0], em.inputs[0])
nt.links.new(em.outputs[0], out.inputs[0])
collections = {}
for key, (u, v, a, h) in anchors.items():
    co = bpy.data.collections.new(key)
    scene.collection.children.link(co)
    collections[key] = co


def bm(p):
    return V((p[0], -p[1], p[2]))


def add(sub, arr):
    key, part = sub
    u, v, a, h = anchors[key]
    o = np.array([0.3 * (u - 938), 0.3 * (v - 938), h])
    p = xyz[arr] - o
    p[:, :, 1] *= -1
    tr = np.array([[cos(a), -sin(a), 0], [sin(a), cos(a), 0], [0, 0, 1]])
    p = np.float32(p @ tr.T)
    p, indices = np.unique(p.reshape(-1, 3), return_inverse=True, axis=0)
    indices = indices.reshape(-1, 4)
    polys = []
    loop = []
    for j, row in enumerate(indices):
        row = list(map(int, row))
        ids = [i for i in [0, 3, 2, 1] if row[i] not in row[:i]]
        if len(ids) < 3:
            continue
        polys.append([row[i] for i in ids])
        loop.extend(j * 4 + i for i in ids)
    mesh = bpy.data.meshes.new(key + " · " + part)
    mesh.from_pydata(p.tolist(), [], polys)
    mesh.materials.append(mat)
    mesh.uv_layers.new(name="Pigment")
    st = uv[arr].reshape(-1, 2)[loop].copy()
    st[:, 1] = 1 - st[:, 1]
    mesh.uv_layers[0].data.foreach_set("uv", st.ravel())
    tint = mesh.color_attributes.new(name="Daylight", type="FLOAT_COLOR", domain="CORNER")
    tint.data.foreach_set(
        "color", np.column_stack((col[arr].reshape(-1, 3)[loop], np.ones(len(loop), "f"))).ravel()
    )
    mesh.update()
    ob = bpy.data.objects.new(mesh.name, mesh)
    collections[key].objects.link(ob)
    ob.location = bm(o)
    ob.rotation_euler.z = -a
    ob["part"] = key


for sub, arr in sections.items():
    add(sub, arr)
print("meshed", flush=True)
read("export.py")
read("studio.py")
