from pathlib import Path


def render(q):
    scene.camera = cams[q]
    scene.render.resolution_x = scene.camera.data["w"]
    scene.render.resolution_y = scene.camera.data["h"]
    scene.render.filepath = str(root / "renders" / ((q if not far else q + "-far") + ".png"))
    bpy.ops.render.render(write_still=True)


for q in args:
    if q in cams:
        render(q)
if "units" in args:
    # Separate studio surface for the catalogue. Only the visible asset casts a shadow.
    study = scene.collection.children["STUDY"]
    for ob in study.objects:
        ob.hide_render = True
    study.hide_render = True
    m = bpy.data.materials.new("Proof ground")
    m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (0.139, 0.151, 0.113, 1)
    bg.inputs[0].default_value = (0.097, 0.216, 0.23, 1)
    # Blend the matte base to a seamless petrol-blue backdrop.
    mnt = m.node_tree
    where = node(mnt, "NewGeometry", -1030, 195)
    dist = node(mnt, "VectorMath", -850, 180)
    dist.operation = "DISTANCE"
    mnt.links.new(where.outputs["Position"], dist.inputs[0])
    ramp = node(mnt, "MapRange", -650, 135)
    mnt.links.new(dist.outputs["Value"], ramp.inputs[0])
    ramp.interpolation_type = "SMOOTHERSTEP"
    rise = node(mnt, "MixRGB", -396, 10)
    mnt.links.new(ramp.outputs[0], rise.inputs[0])
    rise.inputs[1].default_value = (0.036, 0.069, 0.066, 1)
    rise.inputs[2].default_value = (0.097, 0.216, 0.23, 1)
    mnt.links.new(rise.outputs[0], bs.inputs["Emission Color"])
    fall = node(mnt, "MixRGB", -415, 389)
    mnt.links.new(ramp.outputs[0], fall.inputs[0])
    fall.inputs[1].default_value = (0.235, 0.201, 0.126, 1)
    fall.inputs[2].default_value = (0, 0, 0, 1)
    mnt.links.new(fall.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 1
    bs.inputs["Emission Color"].default_value = (0.05, 0.095, 0.119, 1)
    bs.inputs["Emission Strength"].default_value = 1.0
    mesh = bpy.data.meshes.new("Proof ground")
    mesh.from_pydata(
        [(-180, -180, 0), (180, -180, 0), (180, 180, 0), (-180, 180, 0)], [], [(0, 1, 2, 3)]
    )
    mesh.materials.append(m)
    ground = bpy.data.objects.new("Proof ground", mesh)
    scene.collection.objects.link(ground)
    ground.location.z = 1.192
    sun = bpy.data.lights.new("Warm side", "SUN")
    sun.energy = 4.7
    sun.angle = 0.084
    sun.color = (1, 0.84, 0.64)
    sunob = bpy.data.objects.new("Side", sun)
    scene.collection.objects.link(sunob)
    sunob.rotation_euler = V((0.88, 1.37, -1)).to_track_quat("-Z", "Y").to_euler()
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 0
    for q in cams:
        if not q.startswith("unit-"):
            continue
        for c in scene.collection.children:
            if c.name != "STUDY":
                c.hide_render = not c.name.startswith(q[-2:])
        ix = int(q[-2:]) - 1
        u, v, a, h = list(anchors.values())[ix]
        w = sites[ix][3] * 0.3 if ix < 7 else 8.4
        dist.inputs[1].default_value = ((u - 938) * 0.3, -(v - 938) * 0.3, 1.19)
        ramp.inputs[1].default_value = 0.32 * w
        ramp.inputs[2].default_value = 1.19 * w
        if q.endswith("14"):
            ground.hide_render = True
            study.hide_render = False
            for ob in study.objects:
                ob.hide_render = ob.name not in ("Pool", "Painted sweep")
            scene.cycles.max_bounces = 2
        render(q)
