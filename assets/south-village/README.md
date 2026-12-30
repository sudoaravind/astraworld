# South village · The rice lane

[Five houses and the export comparisons](gallery.html) · [Veranda flight](review/Flight.mp4) · [Lane set](models/Lane.blend) · [Site assignments](anchors.json)

[Fly into the south village](http://localhost:8080/?start=village) · [Close comparison](map/wing.html) · [In-game views](map/game.html) · [Overhead map](map/map.png)

The 22 homes and work bays are in the game. The direct link starts above the rice lane, looking past the tiled veranda toward Lotus Court. Press M to see the whole island and R to reset. The studio gallery uses Cycles. Its independent lane contains three reimported GLBs, a painted sky, the path and planting.

## Five households

| House | What to look for | Editable | Flight | Skyline |
|---|---|---|---|---|
| [Lac](review/Lac.png) | Deep tiled thinnai, twin sitting platforms, rice ear and parakeet, lamp, clay jars and swept kolam | [Blend](models/Lac.blend) | [GLB](models/Lac.glb) | [GLB](models/Lac-far.glb) |
| [Reed](review/Reed.png) | Hipped thatch, a slatted bamboo shade, low wall in earth colours and a grain measure | [Blend](models/Reed.blend) | [GLB](models/Reed.glb) | [GLB](models/Reed-far.glb) |
| [Rain](review/Rain.png) | Two white gables and a cross gallery opening into a small sky court | [Blend](models/Rain.blend) | [GLB](models/Rain.glb) | [GLB](models/Rain-far.glb) |
| [Indigo](review/Indigo.png) | A high front gable and a woven return, drying cloth and a low mat | [Blend](models/Indigo.blend) | [GLB](models/Indigo.glb) | [GLB](models/Indigo-far.glb) |
| [Sheaf](review/Sheaf.png) | Tied bundles, three baskets of paddy, a hollow mortar and pestle, open trusses and an adjacent tiled room | [Blend](models/Sheaf.blend) | [GLB](models/Sheaf.glb) | [GLB](models/Sheaf-far.glb) |

The sitting places, passage, court and open work bays are navigable. Private rooms are closed volumes with shutter and door assemblies. The same masters can recur at several sites. The five English names are working titles. The houses carry no signs.

## Evidence and invention

- **Chola period.** The Tamil Nadu Department of Archaeology describes [brick construction at Maligaimedu](https://www.tnarch.gov.in/gangaikondacholapuram) and lists [roof tiles, nails, clamps, ceramics and other finds](https://www.tnarch.gov.in/rajendracholan-site-museum). The [state archaeology account of the palace](https://www.tnarch.gov.in/Library%20BOOk%20PDF/Gangaikonda%20cholapuram%20varalaru.pdf#page=52) discusses stone pillar bases and the inference of timber above them. These are elite contexts. They support a material vocabulary. They cannot establish the plans or the roof profiles of neighbouring family houses.
- **Work and grain.** The [Virarajendra inscription summary](https://www.tnarch.gov.in/Library%20BOOk%20PDF/Gangaikonda%20cholapuram%20varalaru.pdf#page=81) describes villages measuring and delivering paddy. This suggested giving the largest work floor to grain. The quantities in the baskets and the distribution of tasks around the house are imagined.
- **Later Tamil comparisons.** T. P. Ganesan, B. Glaeser, P. Kalyanasundaram and M. S. Mathews, [Appropriate Technology for Rural Housing, 1992, chapter 7](https://bibliothek.wzb.eu/pdf/1992/ii92-303.pdf#page=136), pp. 122–127. [Figure 7.1](study/fig137.png) shows the protected raised seat in an earth house. [Figure 7.2](study/fig138.png) gives a tiled house, subsidiary roof, axial doors and open court. The text provides dimensions for the type. I shortened and broadened the axial arrangement for Rain, and used a side return at Indigo. This is a twentieth-century account, with a typological drawing rather than a measured medieval house.
- **Photography.** [Megha Sreeram at DakshinaChitra, 2017](https://meghasreeram.wordpress.com/2017/11/03/a-glimpse-of-the-past-dakshinachitra/) shows [timber on a stone foot](study/thinnai.jpg) and [a bright court enclosed by shaded walks](study/court.jpg). The pots and shutter proportions in these models are my own. The three external reference images in [the study notes](study/notes.html) and the additional diagram are for local study only. They are excluded from every model and render.
- **Interpretation.** The paired parakeets, ear of rice, flowers, brass pulls, curtain stripes, white floor drawing, plaster borders, slat spacing, roof ties, saturated tile lips and colours are authored inventions or later analogies. No house is a dated reconstruction. The two project moodboards informed the view under the eaves, the narrow light through timber, the cool dark foliage and broken marks in the sky. The bright map guided roof alternation, the opening by the bridge and the change of scale next to the fields.
- **Process.** [Rémy Lauret’s breakdown of a fully unlit painted scene](https://80.lv/articles/creating-a-hand-painted-fully-unlit-scene-in-maya-zbrush-substance-3d-painter) informed the painted colour accents and shadows. The team's [Lotus Court](../chola-temple/pigment/README.md) guided the fixed light, dark interiors and pigment export. [Kadali](../pink-tree/README.md) suggested grouping leaf shapes and selecting a few illuminated edges. No reference pixels are used as paint. The original [parakeet drawing](src/parrot.svg) has a [clean proof](study/parrot.png) and a [painted surface view](review/Parakeet.png).

## Paint and export

[Joinery](src/house.py) defines reusable parts in metres. Most of the tile courses are painted. Curved tile mouths, ridge caps, battens and projecting rafters carry the edges. The thatch has overlapping planes, individual cut ends, binding poles and an inner skin. [Wash](src/wash.cpp) draws broken strokes with side hairs, then projects the geometry from the sun and ten sky directions. Blade direction, tile channels, clay turns, timber grain, plaster and the worn edges of the drawing have different coordinates. Colour comes from the SVG, authored palettes, procedural brush marks and projected light. Direct sunlight, dapple and blue fill are fixed in local space. Rotating a building also rotates its light.

[Build](src/build.py) gives each house separate editable mesh groups, its own packed pigment atlas, a second packed studio ground map and several named cameras. Use Material Preview or Rendered shading. F12 renders the main camera. The STUDY collection is excluded from GLB export. The lane contains four packed images. Choose the animated camera called **06 Passing the parakeets** there to scrub the flight.

Each GLB has one mesh, one primitive, one embedded sRGB JPEG and one double-sided KHR_materials_unlit material. Multiply decoded colour by linear COLOR_0 and use sRGB display output. Blender is set to Standard, exposure zero. Avoid a second directional lighting pass. The atlas has four pixels of edge padding. Anisotropic filtering helps grazing views. Very distant mip levels may mix neighbouring islands. Use the skyline editions there. The flat, two-sided distant geometry omits small utensils, strips of thatch, much of the joinery and undersides. Use the detailed mesh to determine collisions.

| Master | Width × depth × height, m | Vertices | Triangles | Atlas | MB | Skyline triangles | Skyline MB |
|---|---|---:|---:|---:|---:|---:|---:|
| Lac | 11.579 × 6.943 × 5.301 | 32,122 | 15,926 | 3072² | 5.18 | 2,432 | 0.78 |
| Reed | 9.569 × 6.437 × 5.475 | 30,324 | 14,500 | 2560² | 4.01 | 1,102 | 0.76 |
| Rain | 12.754 × 8.401 × 5.222 | 47,796 | 23,358 | 3072² | 6.01 | 4,292 | 0.99 |
| Indigo | 9.384 × 6.381 × 5.238 | 24,127 | 11,827 | 2560² | 3.70 | 1,646 | 0.74 |
| Sheaf | 14.421 × 8.074 × 6.022 | 64,503 | 31,055 | 3072² | 7.03 | 2,336 | 0.83 |

The five flight GLBs total 25.94 MB. The game adds one 2.70 MB brush sheet for 28.65 MB combined, down from 28.79 MB. Loading each atlas once in RGBA8 with mipmaps would take about 211 MiB before geometry. The five 1024² skyline editions total 4.11 MB on disk and about 27 MiB of texture memory. The game shares each mesh and atlas among its instances. The nine added houses draw 17,400 more skyline triangles with no new GLB or texture downloads. The estimates exclude driver overhead.

## Map placement

Blender is Z up, X east, −Y south. The GLB origin is the centre of the rectangular raised base projected onto the ground, with +X east, +Y up and +Z south towards the principal veranda. Slight asymmetries from eaves and steps are included in [the measured bounds](review/checks.json). The walking surface is 0.43 m above the origin. At plan angle a the long axis in pixels is (cos a, sin a). In game coordinates the centre is X = (768 − u) × 0.3, Z = (512 − v) × 0.3 and the Y rotation is π − a. Keep Y scale at one.

| Original u,v | Plot in metres | a in radians | House | Placed u,v |
|---|---|---:|---|---|
| 597,756 | 12 × 7.5 | 0.30 | Lac | same |
| 651,761 | 13.8 × 9.6 | 0.40 | Rain | same |
| 707,785 | 15.3 × 8.4 | −0.47 | Sheaf | same |
| 839,779 | 10.2 × 6.6 | −0.28 | Reed | 839,773 with 92% horizontal scale |
| 882,778 | 9.6 × 6.6 | −0.17 | Indigo | same |
| 932,796 | 12.6 × 8.1 | 0.32 | Lac | same |
| 975,806 | 10.5 × 8.4 | 0.14 | Indigo | same |
| 638,831 | 13.2 × 7.2 | −0.16 | Lac | same |
| 699,863 | 10.2 × 7.8 | 0.34 | Reed | same |
| 754,815 | 10.2 × 8.1 | −0.27 | Indigo | same |
| 576,894 | 12.9 × 9.3 | 0.38 | Rain | same |
| 646,891 | 18.9 × 9.6 | 0.22 | Sheaf | same |
| 742,914 | 11.1 × 9 | −0.54 | Reed | 742,916 |

Nine more homes fill the spaces shown in the [painted map](../../Chola-water-gardens-map.png). Two flank the bridge landing. Paired verandas face each other on the field lane. The long tile roof at the fork faces the return from the paddies, with a courtyard house tucked behind the east row. Seven shade and flowering trees gather around the bends and the southern edge. Compare the [earlier view](map/earlier.png) with the [current view](map/roofs.png) from the same camera. The market, crossings and distant scenery also changed independently between captures.

| New centre u,v | Plot in metres | a in radians | House | Horizontal scale |
|---|---|---:|---|---:|
| 599,822 | 9 × 6.3 | 3.11 | Indigo | 88% |
| 550,856 | 9.9 × 6.9 | -1.41 | Reed | 94% |
| 677,834 | 8.4 × 6 | -2.53 | Indigo | 85% |
| 693,896 | 9 × 6.3 | -0.40 | Indigo | 89% |
| 737,864 | 10.2 × 6.3 | 0.19 | Lac | 85% |
| 627,782 | 8.7 × 6 | 0.22 | Reed | 85% |
| 803,769 | 10.5 × 6.6 | 1.08 | Lac | 87% |
| 744,758 | 9 × 6.3 | 0.05 | Reed | 86% |
| 994,779 | 12.3 × 8.4 | 0.18 | Rain | 91% |

[Route study](src/routes.py) uses the plan curves and samples the existing relief numerically. It never instantiates a house. [Anchor notes](anchors.json) record both centres, placed X/Z and yaw, centre elevation, sampled ground range, and the distance from a conservative eave rectangle to the lane centre lines. The lanes are painted 4.8 m wide. At the original centres one corner approaches the paddy return to 2.18 m and another comes within 0.48 m of a side spur. The two setbacks increase those distances to 2.69 m and 2.62 m. Each path segment was sampled at 801 points. The closest new roof reaches 2.542 m from a centre line. The closest pair of village roof rectangles has a gap of 0.835 m or more. Run `python3 src/routes.py` here to refresh the survey.

[Village placement](../../web/gardens/village.mjs) puts the bases at the market datum of 1.2 m. Recessed footings run down from the plinths and steps into the unmodified terrain. At 597,756 the sampled ground falls from 1.19 to 0.49 m. A few low flowering clumps meet the outer corners of the verandas. The seven waterfront sites, stalls and docks remain separate.

## Under the wing

[Drag across five matched views](map/wing.html) or [watch the three-second flight](map/wing-glide.mp4). The first pair uses the default chase camera and bird over the tiled veranda house at 638,831. The other pairs move the inspection camera in close. The [earlier](map/before-poses.json) and [current](map/wing-poses.json) frames use the same lens and locations. Other views show the [ridge](map/wing-ridge.png), [tile lip](map/wing-roof.png), [plaster](map/wing-plaster.png), [door hardware](map/wing-pull.png) and [rice shed](map/wing-grain.png).

The previous roof had about 93 texels per metre on Lac. At 17 cm a single centimetre of paint can pass across dozens of screen pixels. The new [bake](src/wash.cpp) evaluates four subpixel positions, filters the visibility tests and uses a 4096² sun map and ten 1152² sky maps for each detailed house. The white drawing now has about 704 texels per metre and the two parakeets 711. This reserves more of each atlas for the line work. The base colour on broad planes uses fewer texels, including about 74 per metre on the Lac roof.

Each flight mesh carries a corner attribute called `_FIBRE`. Its first two numbers orient a [shared brush sheet](../../web/gardens/village-grain.png) along each material. Its third selects a recipe. The red channel covers six overlapping clay tiles by three courses, about 1,470 × 1,640 texels per metre. The green carries long, split wood and palm strokes. The blue contains short and wide lime strokes. On hipped roofs the taper is part of the UV outline, so the two triangles in a narrowing sheet share one planar projection. Painted lips follow the same curved boundaries as the base bake. The tile mouths, caps, bound thatch and joinery retain their real relief. The broad slopes retain painted relief.

The [village material](../../web/gardens/village-paint.mjs) combines the strokes in linear light. It reconstructs magnified base lighting within the chart padding and retains standard filtering on the ornaments. Both brush scales use texture gradients, mipmaps and the paint material's anisotropy. Detail fades continuously between 0.9 and 4.5 m from the eye. The close strokes are a game layer. The Blender masters and generic GLB viewers show the underlying painted bake. The village uses no extra draw calls for this layer. Its close shading costs two filtered brush reads and up to four base reads per visible fragment. No combined-map frame rate was measured.

[Wing checks](map/wing.mjs) capture the live WebGL canvas. In a 17-frame orbit at a 24 cm radius the script tracked 1,271 fixed surface points over a 12 × 8 cm patch, projecting them into each frame and comparing consecutive RGB samples. The average change was 0.28 per channel out of 255 and the 99th percentile was 1.15. This checks registration on one roof. The separate 90-frame chase clip uses the game flight controls, wingbeats and orbit at 30 fps. The bird travelled 1.06 m along the slope at 17.2 cm normal clearance. These are simulated distances and playback times.

With the game running and PLAYWRIGHT set as below, run `MOTION=1 node assets/south-village/map/wing.mjs` at project root. Set `LOCAL_MODELS=1` to have the test browser read GLB requests directly from the checkout if the shared server is busy. Both captures used this option. The earlier shader and GLBs can be supplied in a directory with `BEFORE` and `PREFIX=before-`. The paired PNGs are saved independently.

## Detail in flight

The [game renderer](../../web/gardens/world.js) uses the painted shader with anisotropic filtering, the same model for flight and water reflections, and the skyline meshes for the static bank shadows and map. The [village module](../../web/gardens/village.mjs) measures distance to each house’s bounding box. Detailed geometry appears at six scaled roof widths, with a 60 m minimum. This gives the wide rice shed about 87 m. The previous switch at 32 m from the centre could remove the thatch bindings, window bars and baskets while they were still easy to see. The full models now stay visible for another 9 m on departure. Using the overhead map leaves the flight selection intact.

Each design starts loading 20 m before its first house reaches that range. Its instances share the GLB, texture and local collision index. Once every instance is at least 44 m beyond its detail range the village releases that design’s detailed resources. The skyline remains available. Returning starts a fresh load. The five close atlases together cost roughly 211 MiB with mipmaps while resident. The shared brush adds 12 MiB. It is released with the last loaded house design.

[Compare the two levels](map/quality.html) in the live scene. In the [paddy view](map/rice-lane.png) the nearest centre was 47 m away. All 22 would previously have shown [skyline meshes](map/skyline.png) in this view. Coming from the village start, 12 now use the original flight exports. A fresh inward approach selects 10 here because of the 9 m transition band. The selected village geometry totals 239,491 triangles before frustum culling, up from 46,196. The [capture report](map/quality.json) includes both views at 1728 × 1080 with the same renderer and filtering. The [game doorway](map/threshold.png) uses the [Blender camera](review/Threshold.png) at 1590 × 996. Its [mean absolute channel difference](map/threshold.json) was 1.14 on a 0–255 scale with the extra brush layer enabled. This measures one frame. It does not measure performance or temporal aliasing.

Run `node --test assets/south-village/map/levels.test.mjs tests/village.test.mjs` at the project root for the [distance and resource tests](map/levels.test.mjs) and the flight checks. To repeat the quality comparison with the game already running, set PLAYWRIGHT as below and run [quality.mjs](map/quality.mjs) instead of capture.mjs, followed by [map/compare.py](map/compare.py) with Pillow and NumPy. The test browser holds the village at its skyline level for the first frame only. All other captures use normal selection.

After rebuilding from this folder, `cp .work/village-grain.png ../../web/gardens/` installs the [generated sheet](src/grain.sh). From the project root, run `make village` to refresh the ten runtime GLBs and `make test` to verify them. [Map tests](../../tests/village.test.mjs) check the files, transforms, detail changes and solid floors. They check all 27 passage segments against the homes, trunks, market and bridge, fly the horizontal passages with the game controls, and check the descent from the south bridge and low return to the paddies at 2.4 m above water.

[Capture](map/capture.mjs) runs in headless Chrome against the local game. With the game running and the sunbird tools installed, run `PLAYWRIGHT="$PWD/assets/sunbird/.work/node_modules/playwright-core/index.mjs" node assets/south-village/map/capture.mjs` at the project root. [Start](map/start.png) and [map](map/map.png) are ordinary game frames. The remaining pictures use a test-only camera in the same renderer, including the [veranda](map/flight.png), [court](map/court.png), [drying porch](map/drying.png), [thatch](map/field.png), [rice shed](map/sheaves.png) and [view from the fields](map/paddies.png).

## Verification

[Verify](src/verify.py) reopens each master, checks the packed images and imports each GLB into a fresh factory session. It samples the distance to the nearest triangle at intervals of at most 25 mm along seven segments, subtracts half a spacing and rounds down. Coordinates below are local **GLB** metres. The [machine-readable checks](review/checks.json) use Blender coordinates. The numbers are clear radii for a moving sphere.

| Route | Start → end | Clear radius |
|---|---|---:|
| Lac across the veranda | (−6.9, 1.164, 2.082) → (6.85, 1.164, 2.082) | 0.341 m |
| Reed above the seat | (−5.49, 1.532, 1.792) → (5.49, 1.532, 1.792) | 0.257 m |
| Rain through the gallery | (0, 1.34, 5.28) → (0, 1.34, 0) | 0.886 m |
| Rain up from the court | (0, 1.34, 0) → (0, 6.32, 0) | 0.886 m |
| Indigo to the drying porch | (−5.13, 1.539, 1.747) → (3.23, 1.539, 1.747) | 0.265 m |
| Sheaf between measures | (−1.98, 1.538, 4.665) → (−1.98, 1.538, −4.665) | 0.969 m |
| Sheaf across the shed | (−7.77, 1.087, −0.203) → (1.56, 1.087, −0.203) | 0.519 m |

[All ten Khronos reports](review/validator.json) have zero errors and warnings, with informational notes about non-power-of-two near atlases. [Full-frame comparisons](review/comparison.json) between isolated Blender and imported flight-model renders at 1260 × 798 give less than 0.04 average absolute channel error on a byte scale. [Flight check](review/flight.json) includes scenery in the reopened lane. The 180-frame, 24 fps silent flight stays 1.164 m above grade, 0.734 m above the veranda.

## Rebuilding

Run [rebuild.sh](rebuild.sh) from this folder on macOS with Blender 5.3, a C++17 compiler, Node with npm, Python 3.9, uv, FFmpeg and ffprobe. Override BLENDER for a different executable. The script installs local tools under the ignored .work directory, regenerates the original design from [source](src/), and replaces the generated models, images, video and reports. Keep manual edits elsewhere before rebuilding. Blender's bundled NumPy and OpenImageIO do the bake handoff. Scene builds run in series with three CPU threads. The delivered files were built through Blender MCP in private background processes with factory startup. The live scene was never used to hold these assets.
