"""Packed Blender masters and matching one-draw-call glTFs."""

import bpy, sys, os, struct, json
from pathlib import Path
from mathutils import Vector
import numpy as np

assert bpy.app.background
here = Path(__file__).resolve().parents[1]
args = sys.argv[sys.argv.index("--") + 2 :]
work = here / ".work"
models = here / "models"
views = here / "views"
opts = {
    "Turn": ((-9.37, -11.44, 5.54), (0, 0, 3.012), 44, 1408, 1184),
    "Walk": ((-14.1, -18.8, 9.11), (-0.44, 0, 2.35), 47, 1760, 960),
    "Quiet": ((11.66, -19, 7.3), (0, 0, 2.19), 43, 1760, 960),
    "Wall": ((5.73, -9.712, 3.44), (0, 0, 1.56), 46, 1480, 880),
    "Threshold": ((4.88, -8.84, 3.46), (0, 0, 2.54), 47, 1152, 1040),
    "Crown": ((-8.8, -12.87, 6.28), (0, -0.19, 3.27), 50, 1280, 1280),
    "Vault": ((8.8, -12.87, 6.98), (0, -0.19, 3.17), 51, 1280, 1280),
    "Lotus": ((-8.8, -12.87, 4.41), (0, -0.19, 3.16), 51, 1280, 1280),
    "Square": ((9.2, -12.87, 5.28), (0, -0.19, 3.16), 52, 1280, 1280),
    "Pool": ((-6.5, -10.62, 3.56), (0, -0.3, 2.82), 51, 1260, 1310),
}
extras = {
    "Walk": {
        "passage": ((6.81, -0.777, 1.18), (-3.06, 0.05, 2.11), 22, 1792, 1088),
        "monsoon": ((-0.506, -0.622, 1.82), (-1.82, 2.196, 2.066), 35, 1376, 1392),
        "clay": ((-7.39, -4.94, 5.93), (-1, -2.642, 4), 48, 1680, 904),
        "light": ((-3.48, 0.753, 1.37), (-1.06, -2.84, 2.16), 28, 1664, 1056),
    },
    "Crown": {
        "wings": ((-0.965, -7.63, 0.63), (0, -0.445, 3.29), 26, 1492, 1520),
        "bud": ((-0.536, -4.23, 1.347), (-1.382, -2.216, 1.442), 44, 1456, 1064),
        "offering": ((0.52, -3.55, 1.351), (-0.146, -0.929, 1.906), 35, 1492, 1120),
        "scroll": ((-2.551, -6.883, 4.903), (-0.268, -2.198, 4.265), 52, 1648, 936),
    },
    "Vault": {"vault-roof": ((3.328, -5.598, 6.247), (0, 0.218, 5.725), 49, 1712, 1040)},
    "Pool": {"pool-eye": ((2.21, -4.764, 1.058), (0.102, -0.36, 1.601), 27, 1632, 1024)},
    "Square": {"niche": ((5.88, -0.622, 1.349), (1.847, 0.997, 2.37), 40, 1344, 1184)},
    "Lotus": {"back": ((-7.06, 10.078, 7.37), (0, 0, 3.49), 42, 1304, 1304)},
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.length_unit = "METERS"
    sc.view_settings.view_transform = "Standard"
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 6
    sc.cycles.max_bounces = 0
    sc.cycles.use_denoising = False
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 3
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.world = bpy.data.worlds.new("Salt haze")
    sc.world.use_nodes = True
    t = sc.world.node_tree
    bg = next(n for n in t.nodes if n.type == "BACKGROUND")

    def create(kind, x):
        node = t.nodes.new("ShaderNode" + kind)
        node.location = (x, 260)
        return node

    tc = create("TexCoord", -984)
    sep = create("SeparateXYZ", -756)
    m = create("MapRange", -555)
    t.links.new(tc.outputs["Generated"], sep.inputs[0])
    t.links.new(sep.outputs[2], m.inputs[0])
    m.inputs["From Min"].default_value = -0.79
    m.inputs["From Max"].default_value = 0.22
    ramp = create("ValToRGB", -311)
    r = ramp.color_ramp
    r.elements[0].color = (0.058, 0.167, 0.242, 1)
    r.elements[1].color = (0.238, 0.38, 0.374, 1)
    r.elements.new(0.51).color = (0.487, 0.677, 0.636, 1)
    r.elements.new(0.719).color = (0.314, 0.468, 0.445, 1)
    r.elements[3].color = (0.314, 0.468, 0.445, 1)
    t.links.new(m.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], bg.inputs[0])
    return sc


def material(name, export=False):
    m = bpy.data.materials.new("Mineral colour • " + name)
    m.use_nodes = True
    m.use_backface_culling = False
    t = m.node_tree
    t.nodes.clear()

    def node(kind, x, y):
        n = t.nodes.new("ShaderNode" + kind)
        n.location = (x, y)
        return n

    tx = node("TexImage", -727, 239)
    if not export:
        tx.image = bpy.data.images.load(str(work / (name + ".jpg")))
        tx.image.pack()
    else:
        tx.image = bpy.data.images[name + ".jpg"]
    out = node("OutputMaterial", 257, 200)
    if export:
        em = node("BsdfPrincipled", -165, 211)
        t.links.new(tx.outputs[0], em.inputs["Base Color"])
    else:
        attr = node("VertexColor", -706, -123)
        attr.layer_name = "Glaze"
        mix = node("MixRGB", -323, 201)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        t.links.new(tx.outputs[0], mix.inputs[1])
        t.links.new(attr.outputs[0], mix.inputs[2])
        em = node("Emission", -68, 188)
        t.links.new(mix.outputs[0], em.inputs[0])
    t.links.new(em.outputs[0], out.inputs[0])
    return m


def geometry(name, sc):
    m = material(name)
    a = work / name
    geo = np.fromfile(str(a) + ".geo", dtype="f").reshape(-1, 16)
    uv = np.fromfile(str(a) + ".uv", dtype="f").reshape(-1, 7)
    groups = json.loads(a.with_suffix(".json").read_text())
    assets = bpy.data.collections.new(name + " • Flight model")
    study = bpy.data.collections.new("STUDIO • Floor and cameras")
    for g in (assets, study):
        sc.collection.children.link(g)
    for obj, i, j in groups:
        p = geo[i:j, :12].reshape(-1, 4, 3)
        count = geo[i:j, 14].copy().view("i")
        use = np.arange(4)[None, :] < count[:, None]
        pts, idx = np.unique(p[use], axis=0, return_inverse=True)
        mesh = bpy.data.meshes.new(obj)
        mesh.vertices.add(len(pts))
        mesh.vertices.foreach_set("co", pts.astype("f").ravel())
        mesh.loops.add(idx.size)
        mesh.loops.foreach_set("vertex_index", idx.astype("i").ravel())
        mesh.polygons.add(j - i)
        mesh.polygons.foreach_set("loop_start", (np.cumsum(count) - count).astype("i"))
        mesh.update()
        A = uv[i:j]
        coords = A[:, [0, 1, 2, 1, 2, 3, 0, 3]].reshape(-1, 4, 2)
        mesh.uv_layers.new(name="Local brushwork").data.foreach_set("uv", coords[use].ravel())
        color = mesh.color_attributes.new(name="Glaze", type="BYTE_COLOR", domain="CORNER")
        rgba = np.ones((len(mesh.loops), 4), "f")
        rgba[:, :3] = np.minimum(1, np.repeat(A[:, 4:] / 255, count, axis=0))
        color.data.foreach_set("color_srgb", rgba.ravel())
        mesh.color_attributes.active_color = color
        mesh.materials.append(m)
        ob = bpy.data.objects.new(obj, mesh)
        (study if obj.startswith("STUDIO") else assets).objects.link(ob)
    if not name.endswith("-far"):
        mesh = bpy.data.meshes.new("Horizon")
        mesh.from_pydata(
            [(-150, -150, -0.02), (150, -150, -0.02), (150, 150, -0.02), (-150, 150, -0.02)],
            [],
            [(0, 1, 2, 3)],
        )
        ground = bpy.data.objects.new("STUDIO • Horizon", mesh)
        study.objects.link(ground)
        m = bpy.data.materials.new("STUDIO • Verdigris")
        m.use_nodes = True
        t = m.node_tree
        out = next(n for n in t.nodes if n.type == "OUTPUT_MATERIAL")
        e = t.nodes.new("ShaderNodeEmission")
        e.inputs[0].default_value = (0.314, 0.468, 0.445, 1)
        t.links.new(e.outputs[0], out.inputs[0])
        mesh.materials.append(m)
    return assets, study


def write_glb(name, objects):
    path = models / (name + ".glb")
    bpy.ops.object.select_all(action="DESELECT")
    mat = material(name, True)
    for o in objects:
        b = o.copy()
        b.data = o.data.copy()
        b.data.materials[0] = mat
        bpy.context.scene.collection.objects.link(b)
        b.select_set(True)
        bpy.context.view_layer.objects.active = b
    bpy.ops.object.join()
    b = bpy.context.view_layer.objects.active
    b.name = name
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_yup=True,
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_normals=False,
        export_materials="EXPORT",
    )
    bpy.data.objects.remove(b, do_unlink=True)
    data = path.read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    js = json.loads(data[20 : 20 + n])
    assert len(js["materials"]) == 1 and "COLOR_0" in js["meshes"][0]["primitives"][0]["attributes"]
    js["materials"] = [
        dict(
            name="Sun and reflected jade",
            doubleSided=True,
            extensions={"KHR_materials_unlit": {}},
            pbrMetallicRoughness=dict(
                baseColorTexture={"index": 0}, metallicFactor=0, roughnessFactor=1
            ),
        )
    ]
    js["extensionsUsed"] = ["KHR_materials_unlit"]
    encoded = json.dumps(js, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    path.write_bytes(
        struct.pack("<4sIII4s", b"glTF", 2, len(data) - n + len(encoded), len(encoded), b"JSON")
        + encoded
        + data[20 + n :]
    )
    if not name.endswith("-far"):
        import grain
        grain.attach(path, bpy.data.images[name + ".jpg"].size[0])


def lens(sc, group, key, desc):
    p, t, l, w, h = desc
    c = bpy.data.cameras.new(key)
    c.lens = l
    c.clip_start = 0.01
    c.clip_end = 425
    c.sensor_fit = "HORIZONTAL"
    c["width"] = w
    c["height"] = h
    o = bpy.data.objects.new("Eye • " + key, c)
    group.objects.link(o)
    o.location = p
    o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    return o


def setshot(sc, key, final=True):
    sc.camera = bpy.data.objects["Eye • " + key]
    c = sc.camera.data
    sc.render.resolution_x = c["width"]
    sc.render.resolution_y = c["height"]
    sc.render.resolution_percentage = 100 if final else 53
    sc.cycles.samples = 12 if final else 4
    sc.render.filepath = "//../views/" + key + ".png"


def make(name, far):
    sc = reset()
    tag = name + ("-far" if far else "")
    assets, study = geometry(tag, sc)
    if "save" in args:
        write_glb(tag, list(assets.objects))
    if far:
        return
    shots = {name: opts[name], **extras.get(name, {})}
    for key, a in shots.items():
        lens(sc, study, key, a)
    setshot(sc, name)
    if "save" in args:
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        for screen in bpy.data.screens:
            for a in screen.areas:
                if a.type == "VIEW_3D":
                    s = a.spaces.active
                    s.region_3d.view_perspective = "CAMERA"
                    s.region_3d.view_camera_zoom = -4
                    s.shading.type = "MATERIAL"
                    s.shading.use_scene_world = True
                    s.overlay.show_overlays = False
        bpy.ops.wm.save_as_mainfile(filepath=str(models / (name + ".blend")), compress=True)
    for key in shots:
        if "all" in args or ("render" in args and (key in args or "every" in args)):
            final = "final" in args
            setshot(sc, key, final)
            sc.render.filepath = str((views if final else work) / (key + ".png"))
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    for name in opts:
        if name in args or "every" in args:
            make(name, False)
            if "save" in args:
                make(name, True)
