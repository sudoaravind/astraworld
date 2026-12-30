"""A studio-only distance cue. The packing/export path never traverses this network."""


def distance_cue(material, control):
    t = material.node_tree
    emit = next((m for m in t.nodes if m.type == "EMISSION"), None)
    if emit is None or not emit.inputs[0].is_linked:
        return
    src = emit.inputs[0].links[0].from_socket
    camera = node(t, "CameraData", -710, -481)
    distance = node(t, "MapRange", -487, -413)
    t.links.new(camera.outputs["View Distance"], distance.inputs[0])
    for k, v in [(1, 4.0), (2, 95.0), (3, 0.0), (4, 0.272)]:
        distance.inputs[k].default_value = v
    drive = distance.inputs[4].driver_add("default_value").driver
    arg = drive.variables.new()
    arg.name = "off"
    arg.type = "SINGLE_PROP"
    arg.targets[0].id_type = "COLLECTION"
    arg.targets[0].id = control
    arg.targets[0].data_path = "hide_render"
    drive.expression = "0.272*(1-off)"
    # Make the roll-off gentle in log space, preserving deep shade nearby.
    curve = node(t, "Gamma", -83, 50)
    curve.inputs[1].default_value = 0.51
    t.links.new(src, curve.inputs[0])
    wash = node(t, "MixRGB", 116, 55)
    wash.label = "Studio mist • hide STUDY for proof"
    t.links.new(distance.outputs[0], wash.inputs[0])
    t.links.new(curve.outputs[0], wash.inputs[1])
    wash.inputs[2].default_value = (0.59, 0.815, 0.843, 1)
    end = node(t, "Gamma", 370, 11)
    end.inputs[1].default_value = 1 / 0.51
    t.links.new(wash.outputs[0], end.inputs[0])
    t.links.new(end.outputs[0], emit.inputs[0])
    emit.location = (603, 11)
    next(m for m in t.nodes if m.type == "OUTPUT_MATERIAL").location = (844, 11)


for material in list(bpy.data.materials):
    if material.name.startswith(("Coconut fronds", "Folded leaves", "River colours", "Bank litter")):
        distance_cue(material, study)
