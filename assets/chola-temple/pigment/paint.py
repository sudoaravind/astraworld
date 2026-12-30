"""Paint the Lotus Court in three dimensions. Run in a fresh, background Blender."""

import bpy, sys, subprocess, json, struct
from pathlib import Path
import numpy as np
import OpenImageIO as oiio

if not bpy.app.background:
    raise RuntimeError("Open this script with background Blender")
here = Path(__file__).resolve().parent
root = here.parent
work = root / ".work"
work.mkdir(exist_ok=True)
sys.path.insert(0, str(here))
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
final = "final" in args
save = "save" in args
far = "far" in args
name = "temple-paint" + ("-far" if far else "")
bpy.ops.wm.open_mainfile(filepath=str(root / "Lotus Court.blend"))
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
study = next(c for c in scene.collection.children if c.name.startswith("STUDY"))
study.name = "STUDY | Light and landscape"


def discard(o):
    bpy.data.objects.remove(o, do_unlink=True)


for o in list(study.objects):
    if o.type != "CAMERA" and not o.name.startswith(("Sanded", "Ghat", "Procession", "Low granite")):
        discard(o)
    elif o.type == "MESH" and (far or "clean" in args):
        discard(o)

hero = [o for o in scene.objects if o.type == "MESH" and o.name not in study.objects]
if far:
    for ob in hero:
        discard(ob)
    bpy.ops.import_scene.gltf(filepath=str(root / "temple-far.glb"))
    hero = list(bpy.context.selected_objects)


def array(collection, key, n, dtype=np.float32):
    data = np.empty(len(collection) * n, dtype)
    collection.foreach_get(key, data)
    return data.reshape(-1, n)


def rotate(P):
    return np.column_stack((P[:, 0], P[:, 2], -P[:, 1]))


def shape(p):
    x, h, z = p.T
    water = z + 17.57591

    def ease(a):
        t = np.clip(a, 0, 1)
        return t * t * (3 - 2 * t)

    # Broad ledges, an inward bow above the wall and a flared stone cap.
    lift = ease((h - 12.3) / 3)
    waist = ease((h - 13) / 14) * ease((44.4 - h) / 8)
    bulb = ease((h - 42) / 3.5)
    breadth = 1 + 0.020 * lift - 0.078 * waist + 0.167 * bulb
    # One shared distortion field keeps joints across different mesh pieces close.
    scale = (0.002 + 0.014 * lift + 0.001 * ease((h - 3) / 2)) * ease(h / 0.28) * ease((43 - water) / 5)
    scale += 0.008 * bulb
    crown = ease((h - 50) / 2)
    x1 = x * breadth + scale * (
        np.sin(x * 2.1 + h * 1.79) + 0.69 * np.sin(z * 0.83 - h * 4.1) + 0.25 * np.sin(x * 12.1 + z * 8.13)
    )
    z1 = (
        water * breadth
        - 17.57591
        + scale
        * (
            np.sin(z * 2.21 + h * 2.04)
            + 0.76 * np.sin(x * 1.13 + h * 4.32)
            + 0.28 * np.sin(z * 12.7 + x * 12.3)
        )
    )
    h1 = h + scale * (
        0.81 * np.sin(x * 1.36 + z * 0.52)
        + 0.38 * np.sin(2.37 * z - 3.81 * x)
        + 0.27 * np.cos(h * 6.8 + z * 13.63)
    ) * (1 - crown)
    return np.column_stack((x1, h1, np.maximum(z1, -30.90409)))


def read(o, offset):
    o.data = o.data.copy()
    m = o.data
    matrix = np.array(o.matrix_world, dtype="f")
    p = array(m.vertices, "co", 3)
    p = rotate(p @ matrix[:3, :3].T + matrix[:3, 3])
    lamp_shape = array(m.vertices, "co", 3) if o.name.startswith("Standing oil lamp") else None
    stage = o.name in study.objects
    if not stage:
        p = shape(p)
        back = np.column_stack((p[:, 0], -p[:, 2], p[:, 1]))
        back = (back - matrix[:3, 3]) @ np.linalg.inv(matrix[:3, :3]).T
        m.vertices.foreach_set("co", back.astype("f").ravel())
        m.update()
    loops = array(m.loops, "vertex_index", 1, np.int32).ravel()
    normals = array(m.corner_normals, "vector", 3)
    normals = rotate(normals @ np.linalg.inv(matrix[:3, :3]))
    normals /= np.maximum(np.linalg.norm(normals, axis=1)[:, None], 0.00001)
    while len(m.uv_layers) > 1:
        m.uv_layers.remove(m.uv_layers[0])
    uv = array(m.uv_layers[0].data, "uv", 2) if m.uv_layers else np.zeros((len(loops), 2))
    k = int(m.materials[0].name[:2]) if m.materials[0].name[:2].isdigit() else 1
    sec = 8 if stage else int(m.get("section", "01")[:2])
    starts = array(m.polygons, "loop_start", 1, np.int32).ravel()
    lengths = np.diff(np.append(starts, len(loops)))
    face = np.column_stack((starts + offset, lengths, np.full_like(starts, k), np.full_like(starts, sec)))
    if lamp_shape is not None:
        x, y, z = lamp_shape[loops].T
        azimuth = np.arctan2(x, -y) / (np.pi * 2) + 0.5
        seam = np.maximum.reduceat(azimuth, starts) - np.minimum.reduceat(azimuth, starts) > 0.5
        azimuth[np.repeat(seam, lengths) & (azimuth < 0.5)] += 1
        uv = np.stack([azimuth, z], axis=-1)
    if o.name.startswith("Nandi • ears"):
        # These are the two shallow almond-shaped inserts. They are the
        # disconnected quads in the carved trim, surrounded by swept lids.
        uses = np.bincount(loops)
        separate = np.maximum.reduceat(uses[loops], starts) == 1
        inset = separate & (lengths == 4)
        assert inset.sum() == 120
        face[inset, 2] = 9
    elif o.name.startswith("Nandi • continuous"):
        face[:, 2] = 10
    return face.astype(np.int32), np.column_stack((p[loops], normals, uv)).astype("f")


def geometry(objects, width):
    faces, pts = [], []
    offset = 0
    for ob in objects:
        a, b = read(ob, offset)
        faces.append(a)
        pts.append(b)
        offset += len(b)
    paper = oiio.ImageInput.open(str(root / "pigments.jpg"))
    paint = paper.read_image(format=oiio.UINT8)
    paper.close()
    all_faces = np.concatenate(faces)
    with (work / "geometry.bin").open("wb") as f:
        f.write(f"{len(all_faces)} {offset} {len(paint)} {width}!".encode())
        all_faces.tofile(f)
        np.concatenate(pts).tofile(f)
        paint.tofile(f)
        dancer = oiio.ImageInput.open(str(here / "dance.png"))
        wall = dancer.read_image(format=oiio.UINT8)[:, :, :3]
        dancer.close()
        assert wall.shape == (1925, 1024, 3)
        wall.tofile(f)
    engine = work / "paint"
    src = here / "light.cpp"
    if (
        not engine.exists()
        or max(p.stat().st_mtime for p in (src, here / "sky.hpp", here / "brush.hpp"))
        > engine.stat().st_mtime
    ):
        subprocess.check_call(["c++", "-std=c++17", "-O3", "-ffast-math", str(src), "-o", str(engine)])
    subprocess.check_call([str(engine)], cwd=work)
    with (work / "paint.bin").open("rb") as f:
        data = np.fromfile(f, "f", count=offset * 5).reshape(-1, 5)
        pic = np.fromfile(f, "uint8").reshape(width, width, 3)
    target = (here if save else work) / (name + ".jpg")
    spec = oiio.ImageSpec(width, width, 3, oiio.UINT8)
    spec.attribute("CompressionQuality", 94)
    spec.attribute("jpeg:subsampling", "4:4:4")
    im = oiio.ImageOutput.create(str(target))
    im.open(str(target), spec)
    im.write_image(pic)
    im.close()
    offset = 0
    for ob in objects:
        mesh = ob.data
        count = len(mesh.loops)
        vals = data[offset : offset + count]
        uv = mesh.uv_layers[0] if mesh.uv_layers else mesh.uv_layers.new()
        uv.name = "Brush atlas"
        uv.data.foreach_set("uv", vals[:, :2].ravel())
        color = mesh.color_attributes.new(name="Ochre", type="BYTE_COLOR", domain="CORNER")
        rgba = np.ones((count, 4), "f")
        rgba[:, :3] = vals[:, 2:]
        color.data.foreach_set("color_srgb", rgba.ravel())
        mesh.color_attributes.active_color = color
        offset += count
    return target


def material(texture):
    m = bpy.data.materials.new("01 | Broken light • mineral colour")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()

    def node(typ, x, y):
        a = t.nodes.new("ShaderNode" + typ)
        a.location = (x, y)
        return a

    c = node("VertexColor", -620, -100)
    c.layer_name = "Ochre"
    tex = node("TexImage", -650, 230)
    tex.image = bpy.data.images.load(str(texture))
    tex.image.pack()
    mix = node("MixRGB", -254, 130)
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1
    t.links.new(tex.outputs[0], mix.inputs[1])
    t.links.new(c.outputs[0], mix.inputs[2])
    ink = node("Emission", 0, 150)
    t.links.new(mix.outputs[0], ink.inputs[0])
    out = node("OutputMaterial", 232, 150)
    t.links.new(ink.outputs[0], out.inputs[0])
    m.use_backface_culling = False
    return m


def export():
    bpy.ops.object.select_all(action="DESELECT")
    # Make temporary render batches. Preserve all of the source objects in the .blend.
    from collections import defaultdict
    from mathutils import Matrix

    sets = defaultdict(list)
    for ob in hero:
        section = ob.users_collection[0].name
        if section.startswith("07"):
            section = "Nandi" if ob.name.startswith("Nandi") else "Court fittings"
        sets[section].append(ob)
    packed = []
    for section, group in sets.items():
        for original in group:
            ob = original.copy()
            ob.data = original.data.copy()
            scene.collection.objects.link(ob)
            ob.data.transform(ob.matrix_world)
            ob.matrix_world = Matrix.Identity(4)
            ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        if len(group) > 1:
            bpy.ops.object.join()
        ob.name = section
        ob.data.name = section
        ob.select_set(False)
        packed.append(ob)
    for ob in packed:
        ob.select_set(True)
    path = here / (name + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_yup=True,
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_normals=False,
        export_materials="EXPORT",
    )
    for ob in packed:
        discard(ob)
    # The emissive Blender preview and glTF unlit rendering carry identical paint.
    blob = path.read_bytes()
    size = struct.unpack_from("<I", blob, 12)[0]
    doc = json.loads(blob[20 : 20 + size])
    assert len(doc["materials"]) == len(doc["textures"]) == 1
    assert all("COLOR_0" in p["attributes"] for m in doc["meshes"] for p in m["primitives"])
    doc["materials"] = [
        {
            "name": "Mineral colour",
            "doubleSided": True,
            "extensions": {"KHR_materials_unlit": {}},
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicFactor": 0,
                "roughnessFactor": 1,
            },
        }
    ]
    doc["extensionsUsed"] = ["KHR_materials_unlit"]
    encoded = json.dumps(doc, separators=(",", ":")).encode()
    encoded += b" " * ((-len(encoded)) % 4)
    path.write_bytes(
        struct.pack("<4sIII4s", b"glTF", 2, len(blob) - size + len(encoded), len(encoded), b"JSON")
        + encoded
        + blob[20 + size :]
    )


objects = hero + [o for o in study.objects if o.type == "MESH"]
paint = material(geometry(objects, 8192 if not far else 2048))
for ob in objects:
    ob.data.materials.clear()
    ob.data.materials.append(paint)
bpy.context.view_layer.update()
if save:
    export()
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0
scene.cycles.samples = 6
scene.cycles.max_bounces = 0
scene.cycles.use_denoising = False
scene.world = bpy.data.worlds.new("Sea air")
scene.world.color = (0.49, 0.77, 0.83)
scene.world.use_nodes = True
next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (
    0.49,
    0.77,
    0.83,
    1,
)
if "clean" not in args:
    import garden_light

    garden_light.stage(scene, study)


def camera(key):
    scene.camera = bpy.data.objects[key]
    c = scene.camera.data
    scene.render.resolution_x = c["width"]
    scene.render.resolution_y = c["height"]
    scene.render.resolution_percentage = 100 if final else 62
    scene.cycles.samples = 32 if final else 9
    scene.cycles.use_denoising = key in (
        "bank",
        "pond",
        "low",
        "nandi",
        "flight",
        "under",
        "shore",
        "roots",
        "reach",
        "shade",
    )
    if scene.cycles.use_denoising and final:
        scene.cycles.samples = 55
    scene.render.filepath = str((here if final else work) / (key + ("-far" if far else "") + ".png"))


if save and not far:
    camera("pond" if "pond" in bpy.data.objects else "tower")
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    scene.render.filepath = "//pond.png"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                sp = area.spaces.active
                sp.region_3d.view_perspective = "CAMERA"
                sp.region_3d.view_camera_zoom = -3
                sp.shading.type = "MATERIAL"
                sp.shading.use_scene_world = True
                sp.shading.use_scene_lights = True
    bpy.ops.wm.save_as_mainfile(filepath=str(here / "Lotus Court - Pigment.blend"), compress=True)
for key in args:
    if key in {"save", "final", "clean", "far"}:
        continue
    camera(key)
    bpy.ops.render.render(write_still=True)
