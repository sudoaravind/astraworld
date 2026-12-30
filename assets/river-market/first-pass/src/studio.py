def camera(title, p, t, l=45, w=1440, h=864):
    cam = bpy.data.cameras.new(title)
    cam.lens = l
    cam.clip_end = 650
    cam.clip_start = 0.02
    ob = bpy.data.objects.new(title, cam)
    scene.collection.objects.link(ob)
    ob.location = bm(p)
    ob.rotation_euler = (bm(t) - bm(p)).to_track_quat("-Z", "Y").to_euler()
    cam["w"] = w
    cam["h"] = h
    return ob


sky = scene.world = bpy.data.worlds.new("Mist")
sky.use_nodes = True
bg = next(n for n in sky.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.35, 0.58, 0.68, 1)
read("stage.py")
cams = {}
for shot in [
    ("reach", (-8, 18.65, 3.08), (-25, -14.7, 3.3), 41),
    ("shade", (-21.35, -10.31, 3.22), (-24.66, 3, 1.56), 26),
    ("weave", (-22.47, -10.27, 2.96), (-21.4, -11.92, 2.31), 45),
    ("joinery", (-21.03, -17.39, 3.03), (-22.73, -19.55, 4.02), 42),
    ("egret", (-25.86, -24.94, 2.81), (-23.03, -24.52, 2.94), 29, 1120, 1120),
    ("landing", (-5.98, 10.04, 1.08), (-0.62, 2.37, 1.41), 32),
    ("wharf", (-33, 25, 8.73), (-13, -12, 2.55), 36, 1650, 930),
    ("aisle", (-24.83, -26.6, 2.61), (-24, -8, 2.26), 24),
    ("trade", (-21, -3, 2.3), (-26, -11, 2.5), 36),
    ("hall", (-29, -12, 2.68), (-21, -24, 3.5), 26),
    ("clay", (-26.4, -17.25, 2.31), (-27.85, -20, 2.06), 49),
    ("lash", (-25.76, 2.67, 2.35), (-24.68, 1.64, 1.45), 42),
    ("loom", (-23.94, -5.37, 2.61), (-26.03, -6.65, 2.99), 46),
    ("bank", (-23.9, -7.51, 2.84), (-21.46, 3, 0.64), 31),
    ("dock", (17.5, 17.4, 4.9), (-5.6, 0, 1.5), 33),
    ("flight", (-16, 89, 66), (0, -14, 1.91), 29, 1600, 768),
    ("proof", (-33, 29, 12), (-19, -13, 2), 38, 1240, 700),
    ("proof-close", (-26.41, -17.31, 2.54), (-27.78, -20.48, 2.44), 42, 1080, 720),
]:
    cams[shot[0]] = camera(*shot)
for i, (key, (u, v, a, h)) in enumerate(list(anchors.items())[:-1]):
    W = sites[i][3] * 0.3 if i < 7 else 8.4
    off = (-1) ** i * 0.39

    def local(X, Y, H):
        return (
            (u - 938) * 0.3 + X * cos(a) - Y * sin(a),
            (v - 938) * 0.3 + X * sin(a) + Y * cos(a),
            H + h,
        )

    nm = "unit-%02d" % (i + 1)
    if i == 13:
        cams[nm] = camera(nm, (19.5, 62, 39.8), (0, 3, 1), 30, 1600, 720)
    else:
        cams[nm] = camera(
            nm,
            local(off * W, 1.47 * W + 1, 0.307 * W + 1.07),
            local(0, 0, 2.41 if i < 7 else 1.46),
            39,
            1200,
            652 if i != 1 else 535,
        )
scene.camera = cams["wharf"]
scene.render.resolution_x = 1650
scene.render.resolution_y = 930
scene.render.filepath = "//renders/wharf.png"
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.region_3d.view_perspective = "CAMERA"
        space.shading.color_type = "TEXTURE"
        space.shading.type = "MATERIAL"
        space.shading.use_scene_world = True
        space.overlay.show_overlays = False
        space.clip_end = 650
bpy.ops.wm.save_as_mainfile(filepath=str(root / (name + ".blend")), compress=True)
read("render.py")
