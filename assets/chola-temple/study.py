"""Preview lighting and cameras. This collection is excluded from glTF."""

from atelier import *

PRE = "STUDY | Sun, cameras and context"


def light(kind, name, loc, lum, rgb, dest=(0, 0, 0), radius=0.2):
    li = bpy.data.lights.new(name, kind)
    li.energy = lum
    li.color = rgb
    lamp = place(li, tr(*loc), collection=PRE)
    lamp.rotation_euler = (world(dest) - world(loc)).to_track_quat("-Z", "Y").to_euler()
    if kind == "SUN":
        li.angle = radians(2.1)
    else:
        li.shadow_soft_size = radius
    return lamp


def setup():
    try:
        scene.render.engine = "CYCLES"
    except TypeError:
        raise RuntimeError("Cycles required")
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.refresh_devices()
        if any(d.type == "METAL" for d in prefs.devices):
            for dev in prefs.devices:
                dev.use = dev.type == "METAL"
            scene.cycles.device = "GPU"
    except Exception:
        pass
    scene.cycles.samples = 12
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 2
    scene.cycles.use_denoising = True
    scene.cycles.sample_clamp_indirect = 4
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 1050
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    scene.world = bpy.data.worlds.new("Jade air")
    w = scene.world
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")

    def node(kind, x, y):
        n = nt.nodes.new("ShaderNode" + kind)
        n.location = (x, y)
        return n

    def join(a, b):
        nt.links.new(a, b)

    tc = node("TexCoord", -1160, 0)
    sep = node("SeparateXYZ", -950, 220)
    join(tc.outputs["Normal"], sep.inputs[0])
    noise = node("TexNoise", -950, -120)
    join(tc.outputs["Normal"], noise.inputs[0])
    noise.inputs["Scale"].default_value = 6.5
    noise.inputs["Detail"].default_value = 6.0
    ma = node("Math", -720, 0)
    ma.operation = "MULTIPLY_ADD"
    join(noise.outputs[0], ma.inputs[0])
    ma.inputs[1].default_value = 0.34
    ma.inputs[2].default_value = -0.16
    sub = node("Math", -520, 80)
    sub.operation = "SUBTRACT"
    join(ma.outputs[0], sub.inputs[0])
    join(sep.outputs[2], sub.inputs[1])
    ramp = node("ValToRGB", -290, 120)
    join(sub.outputs[0], ramp.inputs[0])
    cr = ramp.color_ramp
    cr.elements[0].color = (1.9, 2.2, 2.18, 1)
    cr.elements[1].color = (0.071, 0.24, 0.43, 1)
    for p, col in [(0.073, (0.91, 1.36, 1.46)), (0.20, (0.227, 0.81, 1.074)), (0.48, (0.104, 0.404, 0.72))]:
        cr.elements.new(p).color = (*col, 1)
    l = node("LightPath", -550, -285)
    mix = node("MixRGB", -25, 160)
    join(l.outputs["Is Camera Ray"], mix.inputs[0])
    mix.inputs[1].default_value = (0.24, 0.48, 0.89, 1)
    join(ramp.outputs[0], mix.inputs[2])
    join(mix.outputs[0], bg.inputs[0])
    bg.location = (200, 160)
    light("SUN", "Sun through humid air", (-54, 25, 27), 9.4, (1.0, 0.758, 0.49))
    # The volumes are cut off at the foot of the sampling ground.
    vol = bpy.data.materials.new("Air • study only")
    vol.use_nodes = True
    out = next(n for n in vol.node_tree.nodes if n.type == "OUTPUT_MATERIAL")
    vol.node_tree.nodes.remove(next(n for n in vol.node_tree.nodes if n.type == "BSDF_PRINCIPLED"))
    fog = vol.node_tree.nodes.new("ShaderNodeVolumeScatter")
    fog.inputs["Color"].default_value = (0.53, 0.77, 0.91, 1)
    fog.inputs["Density"].default_value = 0.0013
    fog.inputs["Anisotropy"].default_value = 0.33
    vol.node_tree.links.new(fog.outputs[0], out.inputs["Volume"])
    m = Cut()
    m.block(0, -2, 10, 260, 93, 260)
    ob = m.emit("Air • hide for modelling", PRE, material=vol)
    ob.display_type = "WIRE"
    ob.hide_set(True)
    from garden import context

    context()
    for x in sides:
        light("POINT", "Inner lamps", (x * 1.86, 4.2, 13), 76, (1, 0.42, 0.09), radius=0.34)
    views = {
        "tower": ((52, 19, 84), (-1, 21.6, 14.6), 40, 1510, 1340),
        "porch": ((3.7, 3.17, 24.24), (1.7, 4.83, 38.1), 22, 1560, 964),
        "hall": ((0.54, 3.04, 16.12), (-0.59, 5.22, 30), 17, 1440, 930),
        "approach": ((-6.88, 0.39, 69.2), (-1.61, 16.47, 9), 31, 1170, 1410),
        "threshold": ((-0.73, 3.1, 25.3), (0, 5.19, 11), 19, 1420, 910),
        "relief": ((-17.45, 3.35, 6.2), (-11.2, 5.13, 4.13), 29, 1350, 1040),
        "crown": ((-16.4, 36, 18), (0, 44.7, 0), 44, 1220, 1120),
        "nandi": ((-5.31, 3.16, 41.37), (0.12, 2.434, 45.71), 40, 1440, 1090),
        "face": ((-2.43, 3.58, 40.05), (0, 2.49, 45.6), 37, 1240, 1160),
        "crossing": ((-7.54, 3.03, 21.71), (9, 4.82, 21.7), 17, 1470, 935),
        "plan": ((30, 101, 58), (0, 16.7, 12.5), 39, 1280, 1190),
    }
    for name, (eye, target, lens, w, h) in views.items():
        c = bpy.data.cameras.new(name)
        c.lens = lens
        c.clip_start = 0.05
        c.clip_end = 360
        ob = place(c, tr(*eye), collection=PRE)
        ob.rotation_euler = (world(target) - world(eye)).to_track_quat("-Z", "Y").to_euler()
        c["width"] = w
        c["height"] = h
        if name == "tower":
            scene.camera = ob
    # Match the saved file's first F12 render to the exterior plate.
    choose_camera("tower", 100, 36)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                sp = area.spaces.active
                sp.overlay.show_overlays = False
                sp.shading.color_type = "TEXTURE"
                sp.shading.show_cavity = True
                sp.region_3d.view_distance = 84
                sp.region_3d.view_location = world((0, 23, 10))
                sp.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()


def choose_camera(name, pct, samples):
    scene.view_settings.exposure = (
        0.84 if name in ("hall", "threshold", "porch") else -0.03 if name in ("nandi", "face") else -0.19
    )
    scene.camera = bpy.data.objects[name]
    c = scene.camera.data
    scene.cycles.samples = samples
    scene.render.resolution_percentage = pct
    scene.render.resolution_x = c["width"]
    scene.render.resolution_y = c["height"]


def render(name, pct=60, samples=7):
    choose_camera(name, pct, samples)
    out = ROOT / ("images" if pct == 100 else ".work")
    out.mkdir(exist_ok=True)
    scene.render.filepath = str(out / (name + ".png"))
    bpy.ops.render.render(write_still=True)
