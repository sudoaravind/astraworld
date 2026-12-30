# Kadali · Queen’s Garden

[Open the packed Blender source](Kadali.blend) · [Use the GLB](Kadali.glb) · [Compare both passes](views/gallery.html)

One old flowering tree for the western approach to the garden island. Place the origin on soil. Rotate the long local +X limb toward the water. Seen from the landing, the high crown and low arm frame a gap of sky. Closer in, fallen petals mark the bend in the low arm.

## Look around

| View | What to look for |
| --- | --- |
| [Landing](views/crown.png) · [High reverse](views/reverse.png) | Overall spread and distribution of green among the flowers |
| [Below the crown](views/flight.png) · [Above the limb](views/gate.png) · [Flight path](views/tunnel.png) | The two forks and the light between them |
| [Shade](views/silk.png) · [Sun](views/pollen.png) | Folded petals, gold stamens, closed buds and paired blades |
| [Root flare](views/foot.png) | Bark grading into moss, new shoots and trapped petals |
| [GLB reimport](views/glb-check.png) | The exported materials with a simple sky and one sun |

The [comparison viewer](views/gallery.html) switches between [the earlier tree](first-pass/Kadali.blend) and this revision at the same camera positions. The images come from Blender Cycles. The studio collection includes a painted sweep, lights for its shadows and eight inspection cameras. The GLB contains only the tree. The pale background in the GLB check belongs to a separate Blender scene.

## How the paint works

The light pattern travels with the model. From the landing, pale peach is concentrated on the high west crest and the returning end of the river arm. A band of gold across the saddle leads through the shadow of the fork. At bird scale the largest marks resolve into overlapping curved patches, upright panicles, cupped flowers, pollen and leaf blades folded along their veins.

- [Canopy](src/canopy.py) holds the rose and green palettes and assigns light to the major branch ends. Edit `exposure` to shift the pools of sun. The trailing shoots have their own keys. [Gouache](src/gouache.py) draws the broad, dry-edged marks and the smaller broken impressions on the [crown atlas](textures/Gouache.png).
- [Wood](src/wood.py) places the reflected blues, amber streaks, moss and a broken ridge of light on the moving grain of the bark. Adjust `beam` to move the main shaft across the arm. The projection and light precede the shared bend in [Build](src/build.py), so the paint follows the wood.
- For direct edits in Blender, change the `Pigment` colour attribute on the crown, stems and nearby flowers. Edit the packed [Heartwood](textures/Heartwood.png) for the trunk. Save a copy before rebuilding from the scripts. Material Preview and Rendered modes show the paint.

## Scale and rendering

- Metres, Z up in Blender and Y up in glTF. The common parent and all six mesh origins are at the centre of the trunk base. The lowest vertex is at ground level. Including card corners, the tree measures **19.85 m wide × 12.69 m deep × 12.43 m tall**.
- The GLB has **139,362 triangles, 128,961 exported vertices, six primitives, four materials and three embedded 2048 × 2048 PNGs**. File size is 15,580,816 bytes. [Inspection data](inspection.json) lists counts per mesh including UV splits.
- All four materials use `KHR_materials_unlit`. Match the Blender Standard view with sRGB output, linear vertex colours multiplied by the decoded sRGB base maps, two-sided surfaces and an alpha cutoff of 0.39 on the crown and [spray](textures/Sprays.png) atlases. Preserve coverage in the mip chain. The studio uses emission with a hard transparency mask. The export script writes the equivalent unlit extension after exporting the colour inputs. When re-exporting an edited blend, check that the exporter retained this extension, both masks and `COLOR_0`.
- Painted light stays fixed relative to the branches when the world light moves. A renderer that ignores the extension may shade the paint twice. The asset is a static hero tree with overlapping surfaces that can be costly at close range. Some sprays appear thin edge-on. It has no wind rig, collider or distance LOD. The live game is unchanged.
- The [Khronos glTF Validator report](validation.json) has zero errors and zero warnings. Blender's exporter warned about shared samplers while resolving colour and alpha from each RGBA atlas. A fresh import verified the unlit materials, masks, embedded maps, pivot and geometry.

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

The photograph of the river arch and the shaded columns at Darasuram in [the first moodboard](../../Chola-water-gardens.html) suggested the negative space between forks. The dark crown and strong side light in [the second moodboard](../../Chola-water-gardens-02.html) informed the placement of highlights. [The map](../../Chola-water-gardens-map.html) guided the approach from the west and the pink silhouette.

**Process precedent.** [David Holland’s _Meadows_ breakdown and process images for 80 Level](https://80.lv/articles/meadows-creating-stylized-nature-in-ue4) show how grouped normals can make many small leaf surfaces read as a continuous canopy. The first pass blended normals across bent sprays. This revision groups the values directly in the painted crown. The warm edge of the fallen trunk in the _Wild Robot_ moodboard image guided the narrow gold band through the fork. The unified dark crown in [Wayne Tsay’s work for _The Last Wish_](https://cargocollective.com/waynetsay/Puss-in-Boots-The-Last-Wish) guided the linked masses of indigo, plum and petrol in the lower branches. The source images are for study only. All geometry and texture marks were made specifically for this tree.

## Edit or rebuild

The first collection in the blend is the export set. The six meshes are directly editable. All three model textures and the [studio sweep](textures/Studio.png) are packed. [Wash](src/wash.py) paints the sweep for inspection only. Changes in the blend should be saved separately before regenerating, as the script rewrites the outputs.

- [Scaffold](src/scaffold.py) sets the 18 main paths and root profiles. Smooth distance unions join the old wood before simplification.
- [Paint](src/paint.py) draws the leaf and flower atlas and a [bark brush tile](textures/Cambium.png). [Bake](src/bake.py) unwraps the old wood and blends projections from adjacent branch frames across the forks.
- [Build](src/build.py) arranges the branchlets, bends the sprays, assigns materials and establishes the cameras. [Corolla](src/corolla.py) makes the nearest six-petal flowers and stamens. [Accents](src/accents.py) raycasts onto wood to place fallen petals and young shoots.

The [rebuild script](rebuild.sh) was tested with Blender 5.3.0 and uv on Apple Silicon. It uses factory-startup background sessions and installs [generation dependencies](requirements.txt) under the ignored local work directory. Run `./rebuild.sh` from this directory to regenerate both files and the reimport check. Use `./rebuild.sh all` to render every camera, or `./rebuild.sh crown gate silk` for selected views. The default macOS paths can be overridden with `BLENDER` and `BLENDER_PYTHON`. The saved validator report covers the supplied GLB.
