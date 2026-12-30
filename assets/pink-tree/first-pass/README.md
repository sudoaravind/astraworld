# Kadali · Queen’s Garden

[Open the packed Blender source](Kadali.blend) · [Use the GLB](Kadali.glb) · [View the study](views/gallery.html)

One old flowering tree for the western approach to the garden island. Place the origin on soil. Rotate the long local +X limb toward the water. Seen from the landing, the high crown and low arm frame a gap of sky. Closer in, fallen petals mark the bend in the low arm.

## Look around

| View | What to look for |
| --- | --- |
| [Landing](views/crown.png) · [High reverse](views/reverse.png) | Overall spread and distribution of green among the flowers |
| [Below the crown](views/flight.png) · [Above the limb](views/gate.png) · [Flight path](views/tunnel.png) | The two forks and the light between them |
| [Shade](views/silk.png) · [Sun](views/pollen.png) | Folded petals, gold stamens, closed buds and paired blades |
| [Root flare](views/foot.png) | Bark grading into moss, new shoots and trapped petals |
| [GLB reimport](views/glb-check.png) | The exported materials with a simple sky and one sun |

The inspection shots are local Blender Cycles renders of the model. The studio collection contains the matte sweep, lights and eight cameras. The hero camera is active on opening. The scripted inspection adjusts the sweep, fill, depth of field and backlight by view. The GLB excludes the studio and uses the painted base colours without the studio’s extra bounce. The neutral reimport shows how the same foliage looks with less fill.

## Scale and rendering

- Blender uses metres with Z up. The GLB uses metres with Y up. The common parent and all five mesh origins are at the centre of the trunk base, with the lowest vertex at ground level. The asymmetric canopy measures **19.01 m wide × 13.00 m deep × 12.11 m tall** including leaf-card corners.
- The GLB has **121,801 triangles, 125,825 exported vertices, five primitives, three materials and two embedded 2048 × 2048 PNGs**. File size is 12,591,552 bytes. The vertex count includes UV splits. [Inspection data](inspection.json) lists counts per mesh.
- Preserve custom normals, UV0 and linear vertex colour. The bark uses [Heartwood](textures/Heartwood.png) multiplied by a vertex glaze. Young stems, close petals and pollen use vertex colour. Foliage and most flowers use [Sprays](textures/Sprays.png) multiplied by vertex colour. Use two-sided rendering, an alpha cutoff of 0.39 and alpha-tested shadows. The optional glTF specular extension softens highlights. Preserve alpha coverage when generating mipmaps.
- This is a static close-view asset. Dense overlapping leaf surfaces can cost more to draw than their triangle count suggests. Some sprays will look thin exactly edge-on. There is no wind rig, collider or distance LOD. The Blood/WASM prototype has no integration with this asset.
- The [Khronos glTF Validator report](validation.json) has zero errors and zero warnings. Blender's exporter reported a shared texture sampler while resolving colour and alpha. Both come from the same RGBA atlas. A fresh Blender import verified the mask, both images, the pivot and the geometry.

## Flight checks

Two straight routes cross the actual exported mesh. In the formulas below, let `s` run from −8 to +8 metres. Coordinates are local to the tree before any island rotation.

| Route | GLB coordinates (X, Y, Z) | Conservative clear diameter |
| --- | --- | --- |
| River opening | `(1.54 + 0.18s, 5.02, −s)` | 0.95 m |
| Inner fork | `(−0.68 − 0.18s, 4.91, −s)` | 0.52 m |

[The clearance check](src/inspect_glb.py) reimports the GLB and measures distance to the nearest triangle every 4 cm of depth. It subtracts half the diagonal sample spacing from the smallest distance, then rounds the radius down to the nearest millimetre. It treats even the transparent margins of the foliage as solid. These values describe geometric room for a moving sphere. Camera behaviour and game collision remain untested.

## Botanical and artistic choices

**Queen’s crape myrtle, _Lagerstroemia speciosa_.** The [Indian Institute of Science Trees Portal](https://indiatrees-ces.iisc.ac.in/herbsheet.php?cat=16&id=1458) lists a native tree found along streams. The [CMC Vellore field sheet compiled by Dr K. S. Jacob](https://www.cmch-vellore.edu/wp-content/uploads/sites/14/2023/11/Pride-of-India.pdf) gives Kadali among the Tamil names. Its photographs informed the wide branching and patches of pale, exfoliating bark. The riverbank setting is plausible. I found no historical evidence for this specific tree in a Chola garden.

The [NParks Flora & Fauna Web photographs and species account](https://www.nparks.gov.sg/florafaunaweb/flora/2/9/2991) guided the opposite leaves, copper flush, flower stalks, six crinkled petals and yellow centres. The shoots open from the bottom up. I enlarged the flowers, warmed the pink, increased simultaneous bloom and lowered one major limb so that individual sprays meet the bird. [Tropengarten’s photograph of a related species, _L. indica_](https://www.tropengarten.de/Pflanzen/lagerstroemia-indica.html), informed the fluted root transition. I extended those ridges for a more prominent base.

The photograph of the river arch and the shaded columns at Darasuram in [the first moodboard](../../../Chola-water-gardens.html) suggested the negative space between forks. The dark crown and strong side light in [the second moodboard](../../../Chola-water-gardens-02.html) informed the placement of highlights. [The map](../../../Chola-water-gardens-map.html) guided the approach from the west and the pink silhouette.

**Process precedent.** [David Holland’s _Meadows_ breakdown and process images for 80 Level](https://80.lv/articles/meadows-creating-stylized-nature-in-ue4) show how grouped normals can make many small leaf surfaces read as a continuous canopy. Here each bent spray blends its normal with the direction of its own branch group. The source images are for study only. All geometry and texture marks were made specifically for this tree.

## Edit or rebuild

The first collection in the blend is the export set. The five meshes are directly editable. Both final maps are packed. Changes in the blend should be saved separately before regenerating, as the script rewrites the outputs.

- [Scaffold](src/scaffold.py) sets the 18 main paths and root profiles. Smooth distance unions join the old wood before simplification.
- [Paint](src/paint.py) draws the leaf and flower atlas and a [bark brush tile](textures/Cambium.png). [Bake](src/bake.py) unwraps the old wood and blends projections from adjacent branch frames across the forks.
- [Build](src/build.py) arranges the branchlets, bends the sprays, assigns materials and establishes the cameras. [Corolla](src/corolla.py) makes the nearest six-petal flowers and stamens. [Accents](src/accents.py) raycasts onto wood to place fallen petals and young shoots.

The [rebuild script](rebuild.sh) was tested with Blender 5.3.0 and uv on Apple Silicon. It uses factory-startup background sessions and installs [generation dependencies](requirements.txt) under the ignored local work directory. Run `./rebuild.sh` from this directory to regenerate both files and the reimport check. Use `./rebuild.sh all` to render every camera, or `./rebuild.sh crown gate silk` for selected views. The default macOS paths can be overridden with `BLENDER` and `BLENDER_PYTHON`. A clean rebuild produced a byte-identical GLB. The saved validator report covers the supplied GLB.
