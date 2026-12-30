"""Plant the tank and courtyard in background Blender. The game supplies the water and sky."""

from pathlib import Path
import sys
import bpy

if not bpy.app.background:
    raise RuntimeError("Run this script in background Blender")
here = Path(__file__).resolve().parent
root = here.parent
(root / ".work").mkdir(exist_ok=True)
sys.path.insert(0, str(root / "pigment"))
import garden_light as garden

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
garden.rand.seed(3641)
trunks, leaves, crowns, flowers = [garden.Paint() for _ in range(4)]
woodland = garden.woodland_painter(leaves)
palm = garden.palm_painter(crowns, trunks)

# Layout uses the same X, height, Z axes as the Blender study, measured from
# the sanctuary. The south steps and the eastern bridge have clear approaches.
for x, z, h in [
    (-16, -19, 16), (-19, 40, 19), (-22, 49, 14), (-24, 24, 12),
    (20, -17, 16), (23, -20, 20), (20, 18, 9), (27, 8, 16), (24, 40, 10),
    (-22, 55, 13), (26, 52, 12), (24, 50, 9),
    (-28, -16, 14), (-29, 6, 13), (-31, -21, 9), (30, 4, 14),
    (-15, 110, 17), (-7, 112, 18), (14, 111, 14), (29, 111, 19),
    (-44, 70, 11), (-44, 91, 13), (44, 80, 18), (44, 98, 11),
]:
    palm(x, z, h, garden.R(.89, 1.22))

for x, z, h, w in [
    (-22, 44, 5, 7), (-21, 50, 2, 5), (-21, 29, 3, 5),
    (22, -12, 5, 7), (18, -20, 5, 6), (20, 19, 3, 6), (22, 26, 3, 7),
    (26, 39, 5, 7), (-24, -20, 5, 8), (18, 50, 1, 5), (-18, -17, 2, 7),
    (20, 50, 4, 6), (-19, 40, 3, 6), (-23, 2, 3, 7), (23, -2, 5, 8),
    (-28, -10, 4, 9), (-25, 12, 4, 7), (26, 8, 6, 9), (17, -8, 1.7, 5),
    (29, 111, 4, 6), (-19, 111, 4, 7), (-7, 112, 4, 7),
]:
    woodland(x, z, h, w, "94aa41")
    woodland(x, z, .55, w*.83, "497143")
for side in [-1, 1]:
    for x,z,h,w in [(18,58,3,5),(22,58.8,4,6.9),(24,58.5,4,5),(28,58.6,4,6),
                    (34,58,5,7),(39,59,5,6),(18.5,58.9,1.2,5.2),(23,59,1,7),
                    (29,59,1,7),(38,59,1,7)]:
        woodland(side*x - (.62 if side<0 else 0),z,h,w,"759447")
    for i in range(15):
        woodland(side*garden.R(18, 26), garden.R(-18, 39), garden.R(.25, 1.6),
                 garden.R(2.2, 4.2), garden.pick(["809832","4e752b","639447"]))
    for z in range(65, 110, 5):
        woodland(side*44, z, garden.R(.4, 3.2), garden.R(3, 6), "91ac4f")

# Extend the oldest limb to the west bank. The hanging ends remain over
# the water and the trunk starts just outside the last stone step.
roots = garden.Paint()
crown = garden.Paint()
def overhang(x, h, z):
    # Move the branch joints before growing the limb rings and leaves.
    reach = min(1, max(0, (-x-17)/6))
    return garden.V(x-18*reach-2.95, h+.54, z)

def bank(x, z, *args):
    woodland(x-21, z, *args)

garden.banyan(roots, crown, bank, overhang)
for x in (-42, -36, -32, -28):
    woodland(x, 82, 5.2, 6, "4e752b")

# The world waterline is 17/16 m below the paving. Only the floating
# clusters follow that datum. Keep the flowers away from the risers.
for x,z,r in [(5.75,84,1.9),(10.65,83.5,1.5),(8.8,81.6,.8),(-13.5,86,1.75),(-13.6,85.6,2.1),
              (-22,74,4),(-19,79,2.7),(18,73,3.8),(16,78,4),(-4.2,81,2.5),
              (7,72,1.6),(-28,96,3),(25,95,4),(-21,92,2.4),(24,74,4)]:
    garden.lotuses(flowers,x,z,r)
flowers.v = [(x,y,h+1.076-17/16) for x,y,h in flowers.v]

# The flowers are just above the surface. Keep the large blossoms nearest
# the viewer clear of the reflection through the middle of the tank.
for x,z in [(-14.9,85.4), (-14.55,85.3),(5.8,83.9)]:
    p = garden.V(x, -1.01, z)
    q = p + garden.Y*.214
    w = garden.V(.014, 0, 0)
    flowers.quad([p-w,p+w,q+w,q-w],[garden.rgb("587645")]*4)
    for i in range(17):
        axis=garden.radial(i*2.4)
        width=garden.radial(i*2.4+1.57)*.05
        tip=q+axis*garden.R(.078,.17)+garden.Y*garden.R(.14,.232)
        colors=[garden.rgb(v) for v in ("ac3044","ef6d60","fff5c9","ff9283")]
        flowers.quad([q,(q+tip)*.5-width,tip,(q+tip)*.5+width],colors)


# Bind the last spray of leaves to the canopy over the western lotuses.
for i in range(52):
    p = garden.V(garden.R(-17.62,-16.13),garden.R(7.93,9.7),garden.R(76.35,77.16))
    crown.dab(p,garden.V(1.22,-.22,.22),garden.V(.04,.96,-.4),
              "07191c",garden.pick(["163d3a", "21433e", "112a2d"]),i%8)


def emit(data, name, mask=False):
    mat = bpy.data.materials.new(name)
    if mask:
        mat.use_nodes = True
        tree = mat.node_tree
        shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(garden.tufts()))
        tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
        tree.links.new(tex.outputs[1],shader.inputs['Alpha'])
        mat.surface_render_method='DITHERED'
    data.emit(name,scene.collection,mat)
    mesh = bpy.data.objects[name].data
    mesh.color_attributes.active_color = mesh.color_attributes["Wash"]

emit(trunks,"Palm stems")
emit(roots,"Banyan limbs")
emit(crowns,"Palm leaves")
emit(flowers,"Tank lotuses")
leaves_offset = len(leaves.v)
leaves.v.extend(crown.v)
leaves.c.extend(crown.c)
leaves.uv.extend(crown.uv)
leaves.f.extend(tuple(i+leaves_offset for i in face) for face in crown.f)
emit(leaves,"Broken foliage",True)
bpy.ops.export_scene.gltf(
    filepath=str(here/"court-garden.glb"), export_yup=True, export_animations=False,
    export_vertex_color="ACTIVE", export_normals=False, export_materials="EXPORT"
)

# Use just the original painted cloud layer from the packed sky cylinder.
# Neither the studio backdrop mesh nor its artificial horizon is exported.
with bpy.data.libraries.load(str(root/"pigment"/"Lotus Court - Pigment.blend")) as (src,dst):
    dst.images = ["sky.png"]
image = dst.images[0]
assert image.packed_file
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 92
scene.render.image_settings.color_mode = "RGB"
image.save_render(str(here / "monsoon.webp"), scene=scene)
