# The Parakeet Hall · North-bank Royal Palace

[Review gallery](gallery.html) · [10-second flight](render/Flight.mp4) · [Blender master](Palace.blend) · [Flight GLB](export/Palace.glb) · [Skyline GLB](export/Palace-skyline.glb)

**Placed on the north bank.** [Launch at the palace](http://localhost:8080/?start=palace) and fly straight ahead at the starting height of 3.74 m above water. The gateway, raised hall and reading gallery share one clear axis. The default game start is unchanged.

## In the game

[Arrival](map/approach.png) · [River standard](map/river.png) · [Steps](map/steps.png) · [Entrance](map/gateway.png) · [Audience hall](map/audience.png) · [Inner pool](map/inner.png) · [Three courts](map/courts.png) · [Overhead map](map/overhead.png)

The first and last frames in this list are gameplay captures. The others use the game renderer with fixed cameras. The earlier [review gallery](gallery.html) is the standalone Blender study. Its painted sky and presentation board stay in the studio. The three basins are open to the game’s existing water and reflections.

The [palace loader](../../web/gardens/palace.mjs) measures horizontal distance from the compound's bounds. It requests the detailed model once inside 110 m, switches to it inside 86 m when available and keeps it until 96 m on departure. This gives the download about 2.5 seconds at full boost. The overhead map uses the skyline model and remembers the last flight level on return. Detailed collision remains active after loading. A small filled strip under the projecting coping lets a bird climb past the edge while flying into the wall. The [renderer](../../web/gardens/world.js) matches the studio distance tint in linear light and shares the visible model with the river reflection.

At 68 m from the landing, compare the [2K skyline](map/island-skyline.png) and [8K flight model](map/island-flight.png) in the game. The old 55 m switch kept the simpler version here. The new range resolves the gate garlands, shutters and brackets from the island. The skyline remains visible during a slow download.

Run `make palace` at the project root to copy both approved GLBs to the game. The [terrain generator](../gardens/sculpt.mjs) cuts a shallow inlet at the landing, darkens the two sloping sides and turns the shore path onto the upper stair. Run `make gardens` to refresh terrain and assets together. With the game running on port 8080, the [capture and flight check](map/capture.mjs) uses Playwright and Chrome to exercise both starts, the map and reset, sample the twelve routes against the live terrain and collisions, and capture the local views. From this directory use `PLAYWRIGHT="$PWD/../sunbird/.work/node_modules/playwright-core/index.mjs" node map/capture.mjs` with the sunbird viewer dependencies installed. Set GAME_URL for a different local origin.

Append `--detail` to run just the island comparison. It holds the flight camera and time fixed, captures the skyline during streaming and the detailed model after streaming, and checks texture dimensions, mipmaps, visible level and request count. The two captures use the same game renderer and exclude the bird and HUD.

## At wing height

The [south walk before](map/before-walk.png) and [after](map/surface-walk.png) use the same game camera, reconstructed from the two finials across the west pool and the roof angles. The long face used to get about 18 texels per metre for both its light and all its marks. Its three sections used independent patches. Each of the 84 main slopes now shares one light chart across its three pieces. The bake takes four samples per texel on the roofs and on coarsely sampled surfaces. Three texels of edge extension surround the light charts.

[Low pass](map/roof-pass.mp4) · [Clay before](map/before-tile.png) · [Clay after](map/surface-tile.png) · [15 cm pass](map/surface-lip.png) · [Ridge](map/surface-ridge.png) · [Hall hip](map/surface-hall.png) · [Transverse roof](map/surface-side.png) · [Teak](map/surface-wood.png) · [Threshold before](map/before-sill.png) · [Threshold after](map/surface-sill.png) · [Court paving](map/surface-paving.png) · [Pool steps](map/surface-steps.png)

The [game material](../../web/gardens/palace-paint.mjs) adds the close strokes to the shared paint shader. The GLB carries an unsigned short pair named `_CRAFT` per vertex. It stores the material family and metres along and across the surface, including a continuous run up each roof. The [three-channel drawing](src/surface.cjs) holds 12 × 8 overlapping clay tiles, longitudinal grain and bristle strokes in one repeating 1536 × 1536 linear [texture](export/Palace-grain.png). The tiles use about 574 × 561 texels per metre. Finer strokes layer over these as the eye approaches. The increments fade smoothly with distance, with mipmaps and up to 8× anisotropy. All marks follow the surface. Tile thickness is painted. No triangle positions or flight clearances changed.

The texture adds 2,655,565 bytes on disk and about 12 MiB with mipmaps on the GPU. It ships alongside the game at [web/paint/palace-grain.png](../../web/paint/palace-grain.png). The skyline needs no extra texture. Blender and standard glTF viewers display the new continuous underpainting. The extra strokes, fascia repeats and fine kolam belong to the game. If the grain image fails to load the palace falls back to that underpainting.

After regenerating the artwork, run `cp export/Palace-grain.png ../../web/paint/palace-grain.png` here in addition to the ordinary model copy. Append `--surface` to the capture command to check the ten close views. Append `--surface --pass` for the [orbit test and four-second roof run](map/surface.mjs) using FFmpeg. The camera samples one fixed point from nine directions, then crosses both pitch changes, dipping to about 15 cm above the clay. On this run the ranges of the four-pixel mean were 0.50 red, 0.25 green and 0.25 blue in 8-bit levels. The [validator](src/validate.cjs) checks the medium of every triangle and all 168 roof joins.

## Second paint study

Use **Colour studies** in the [gallery](gallery.html) to switch between the two versions at six fixed cameras. The new [river view](render/Standard.png) frames the hall from beyond the entrance stair. The [low entrance](render/Lintel.png) passes between the red panels, the [silks](render/Silk.png) show how the drawing folds around the cloth, and the [floor detail](render/Kolam.png) catches the sun partway across the sill.

I revisited all 22 pictures in the [first](../../Chola-water-gardens.html) and [second](../../Chola-water-gardens-02.html) boards and compared the palace with the painted temple in its [river](../chola-temple/map/reach.png) and [hall](../chola-temple/map/hall.png) views. The water-level frame from *Flow* suggested the silhouette of a very dark opening around something warm. The green clearing and edge light from *The Wild Robot* suggested breaking the sunlight into individual clusters. The much cooler forest distance in *Puss in Boots — The Last Wish* suggested the bands of atmosphere behind the ridge. The Padmanabhapuram corridor and roof photographs still guide the structure.

The [light pattern](src/canopy.cjs) is an original drawing in a horizontal catch plane. Each baked surface looks up the pattern along the sun direction so a single opening in the shade can pick out tile, cornice and step. Occlusion by the actual beams and screens is computed separately. Brush direction follows the courses, shafts, rafters and paving. Sienna and rose tile slip into blue-violet shade. The wall and damp masonry pick up jade. There are three separate continuous designs for the folded textiles in the atlas. The white garlands, scattered petals, new ridge curve and rubbed floor kolam are artistic interpretations. They are not archaeological claims.

The palm horizon, streaked sky, soft distance colour and reflective teal studio board are only for the review. The three pool apertures remain empty. Compare the [Blender object](render/Proof.png) with the [imported GLB](render/GLB-Proof.png) for the baked colours on their own. The Proof render uses a constant background with the board and distance tint disabled. The two exported assets need no lighting to show their brushwork or cast shadows. Studio distance colour is added to the Blender material after export. In the master the node named Studio distance controls that effect. To regenerate an asset after editing the procedural design, run the provided build so the studio collection and distance tint stay out of the GLB.

## Follow the bird

- [Look across the three courts](render/Three%20courts.png) from above the southern approach. The staggered pools help distinguish each court. The [long view](render/Long%20view.png) shows the pair of standards, raised hall and perimeter together.
- Climb the [outer stair](render/Gate.png) into the [painted gateway](render/Threshold.png). The standards have long drops of red silk with woven borders. Under the second roof, a line of sunlight reaches almost to the middle of the [audience aisle](render/Aisle.png).
- Turn west to see the [royal seat](render/Durbar.png) under a scalloped parasol, with a foot dais and a pair of lamps. The central flight line stays open. The [parakeet on the gate](render/Parakeet.png) reappears as the [small brass handle](render/Lantern.png) of each entrance lamp.
- Pass the [inner steps](render/North%20court.png), turn under the [screen walk](render/Screen.png) or circle the [east basin](render/Water%20stairs.png). Look inside an [apartment](render/East%20doorway.png) for the low stand, tied leaf bundles and mat. Four long spines join two cross walks. Small lower links serve the reading gallery and eastern apartments.
- For close inspection, the [roof](render/Ridge.png), [bracket](render/Joinery.png) and [parakeet’s eye](render/Frieze.png) are individual cameras. In Blender, the first view is Hall. Select a camera in STUDY, make it active and render with F12. Use the scene world in Material Preview. Keep the STUDY collection out of exports.

## Evidence and interpretation

**Chola-period evidence.** The [Tamil Nadu Department of Archaeology’s excavation summary](https://www.tnarch.gov.in/gangaikondacholapuram) describes the Maligaimedu palace brickwork, flat tiles and granite supports spaced about 2 m apart on a foundation. It suggests wooden posts. [Indian Archaeology 1979–80, A Review](https://nmma.nic.in/nmma/NAS1/nmma_doc/IAR/Indian%20Archaeology%201979-80%20A%20Review.pdf#page=79) records the substantial baked-brick remains. [The Cultural Heritage of Tamilnadu](https://www.tnarch.gov.in/Library%20BOOk%20PDF/The%20Cultural%20Heritage%20of%20Tamilnadu.pdf#page=12) describes phases of construction, beam fastenings and blue and green pigment on plaster. I used those colours in the secluded wings. The [Rajendracholan Site Museum](https://www.tnarch.gov.in/rajendracholan-site-museum) connects inscriptional references to a royal seat and a portico. The [trench photograph](references/trench.jpg) by [Perumalism, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Maligaimedu_Chola_Palace_-_Excavation_Site_3.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), shows the masonry under a modern cover. The local photograph is unmodified and for reference only.

**Later comparison.** The [Padmanabhapuram Mantrashala](https://www.padmanabhapurampalace.org/explore/mantrashala/5) shows how a council room can have a rich overhead surface within a restrained timber envelope. The [UNESCO tentative-list description](https://whc.unesco.org/en/tentativelists/5897/) gives the much later context. The corridor photograph by [Dev Anand Paul](https://www.endlessexplorer.in/post/padmanabhapuram-palace-india-s-largest-wooden-palace) in the [first moodboard](../../Chola-water-gardens.html) informed the angled louvres, exposed roof framing and slender stripes of light. The court photograph reproduced by [D Traveler’s World](https://dtravelersworld.blogspot.com/2013/04/padmanabhapuram-palace-nagercoil.html) in the [second moodboard](../../Chola-water-gardens-02.html) informed the overlapping hips. The galleries, shutters, vents, joinery and lotus ceiling take these as regional comparisons.

**Invention.** I found no measured plan that establishes a complete Chola royal compound or its roof profile. This is an imagined palace. The in-game [plan](../../web/gardens/plan.mjs) and original placeholder coordinates set the footprint. The [painting](../../Chola-water-gardens-map.png) guided the silhouette and staggered courts where the [schematic](../../Chola-water-gardens-map.html) generalises them. The wide bays, generally about 4 m, interpret two smaller intervals as an open span for flight. The lateral seat, repeated parakeet, woven borders, brasswork, lamp, sloping screen housings, corner caps, roof fans, room uses and textile colours are original design choices. The royal chamber and gate use related details at different scales. No historical reconstruction of an individual room is claimed.

**Paint and light.** The low view in *Flow*, luminous openings in *The Wild Robot*, and broad value groups in *The Last Wish* on the two moodboards informed the shots. [Academy Software Foundation’s DreamWorks breakdown](https://www.aswf.io/blog/how-animated-blockbuster-the-wild-robot-utilized-open-source/) describes adapting detail to illumination, simplifying interior shading and breaking up edges. I used that approach in the fixed light bake. [Lotus Court](../chola-temple/pigment/README.md) supplied the local benchmark for directed colour, sharp on-axis detail and matching unlit exports. [Kadali](../pink-tree/README.md) suggested the graduated changes of scale from broad shapes to small discoveries. No photographs or frames supply texture pixels.

## Editing and paint

[Architecture](src/architecture.py) makes the editable parts. Reuse the post, screen, roof and circuit functions to vary the spans. The Blender objects are grouped by location and function with a common origin. The joining faces on adjacent lengths are deduplicated in [Build](src/build.py). The hall separates its stair, posts, ceiling, roof tiers, cloth and western seat. Use linked geometry selection within a mesh to adjust smaller components. Back up hand edits before regenerating.

[Parakeet drawing](src/art.cjs) uses original paths for the bill, eye, feathers, buds and lily stems. [Clean artwork](export/Parakeet.png) is supplied. [Bake](src/bake.cpp) projects the assembled surfaces into a sun map and nine sky maps. Larger surfaces receive dedicated patches. Grain and split, tapered marks follow timbers and facet axes. Each hip carries the tile courses across the changing slope. Flagstone joints use a continuous frame. The smallest fittings use a shared field of bristle marks with per-corner value and hue. The mural and narrow woven borders have their own reserved areas. The surrounding air and matte are separate [studio paintings](src/backdrop.cjs).

The source has three packed images including the two studio paintings. Each GLB has one double-sided **KHR_materials_unlit** material, one embedded sRGB JPEG and linear **COLOR_0**. Multiply the decoded base colour by vertex colour in linear space and display once in sRGB. The reference renderer is Blender 5.3 Cycles, Standard, exposure 0, with no added lights. Sunlight, patina, wick highlights and shadows are fixed. Banners and flames are static. Moving pieces independently will leave old shadows behind until the bake is repeated.

| Asset | Bytes | Meshes | Triangles | Exported vertices | Colour atlas | RGBA8 with mips |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Flight](export/Palace.glb) | 45,608,328 | 39 | 336,716 | 634,488 | 8192 × 8192 | ≈341 MiB |
| [Skyline](export/Palace-skyline.glb) | 3,737,180 | 1 | 28,431 | 56,243 | 2048 × 2048 | ≈21 MiB |

The skyline retains the footprints, seven drops at each basin and the main roof profiles. It simplifies the columns and shutters and omits small interior fittings. Select one LOD at a time. The close texture requires an 8192-capable device. The memory estimates cover decoded texture storage only. Up close, some secondary walls and narrow shadows are softer than the reserved panel art. No game performance measurement has been made.

## Dimensions and map anchors

Metres. The origin is the terrace datum below the centre of the front audience hall at plan (778, 205). Blender +X points east, +Y north, +Z up. GLB +X points east, +Y up, +Z south. The map rotates the GLB by π about Y at unit scale and places the origin at world **(−3, 1.8, 92.1)**.

For plan pixels (u, v) and terrace-relative height h, local glTF coordinates are **(0.3 × (u − 778), h, 0.3 × (v − 205))**. The walls run from u 454 to 1102 and v 15 to 251. The corner roofs and landing project past those lines. The complete flight model measures **198.186 m east–west × 79.139 m north–south**. Its highest finial is **13.550 m** above the terrace. The foundations descend to **−2.094 m**. The nominal waterline is −1.8 m. The game plan’s 1.8 m terrace datum is the anchor even though the bottom of the mesh is lower.

| Feature | Plan u, v | Local GLB X, Z in m | Size or intent |
| --- | --- | --- | --- |
| Audience hall | 778, 205 | 0, 0 | Main eaves 31.8 × 16.2 m, floor +1.04 m |
| South gate | 778, 251 | 0, 13.8 | Entrance faces local +Z |
| Banner bases | 686 and 870, 257 | ±27.6, 15.6 | Two standards |
| Reading gallery | 793, 164 | 4.5, −12.3 | Central passage |
| East apartments | 984, 102 | 61.8, −30.9 | Three chambers |
| Western pool | 609, 135 | −50.7, −21 | 24 × 22.5 m |
| Inner pool | 800, 110 | 6.6, −28.5 | 24.6 × 18 m |
| Eastern pool | 981, 171 | 60.9, −10.2 | 22.8 × 18.6 m |

The risers descend 1.8 / 7 m per step. The top rim is +0.07 m. Treads are 0.54 m deep. The lowest tread top is −1.73 m and the bottom extends below the nominal surface. The central and eastern shaded routes use short linking roofs. The stepped pool proxies and placeholder buildings were removed. The original plan coordinates still control the three terrain openings.

## Independent checks

[Check](src/check.py) reopens the saved Blender file, checks the three packed images, compares triangle counts and imports each export into an empty background scene. For each route a BVH gives distance to the nearest triangle at intervals of at most 4 cm. Subtracting half the interval and rounding down to the nearest millimetre gives a conservative clear radius for a sphere along the tested polyline. Results include all architecture, screens and fittings. These model measurements exclude the backdrop, game terrain and the game camera. The in-game check separately sampled 21,571 positions across all 12 paths with the surrounding scenery and terrain enabled.

| Flight line | Clear radius, close GLB |
| --- | ---: |
| Gate, audience hall and reading gallery to inner basin | 0.753 m |
| Western outer and inner north–south walks | 1.490 and 1.370 m |
| Eastern inner and outer north–south walks | 1.330 and 1.460 m |
| North verandas and south walk | 0.975 and 1.140 m |
| Turn to the seat and reading gallery crossing | 0.981 and 1.295 m |
| Western basin, east basin approach, east suite link | 1.006, 1.078 and 1.054 m |

The lowest clearance is under the south garland, near 16.36 m south of the origin. The axis in GLB coordinates runs from (0, 1.94, 23) to (0, 1.94, −19), then descends to (0, −0.38, −27). The [movie](render/Flight.mp4) covers this route starting slightly nearer the gate. Full polylines in Blender XYZ, bottlenecks and counts are in [flight inspection](export/Palace-inspection.json) and [skyline inspection](export/Palace-skyline-inspection.json).

Khronos glTF Validator reported zero errors and zero warnings for [flight](export/Palace-validator.json) and [skyline](export/Palace-skyline-validator.json). [Pixel checks](export/colour-check.json) compare five Blender master views and one skyline view against their reimported GLBs. The solid-background proof, entrance, seat and parakeet close-up matched pixel for pixel in Cycles. The hall and skyline studio views have mean absolute differences of 0.040 and 0.284 respectively on a scale of 0–255, concentrated in the presentation board. The [gallery](gallery.html) lets you inspect each pair. A browser or engine may use different texture filtering.

## Reproduction

Run `./rebuild.sh flight` from this directory with Blender 5.3, Node with npm, a C++17 compiler named c++ and FFmpeg with libx264. Omit `flight` to skip the video. The script regenerates the master, exports, stills and checks. It replaces generated outputs. The default Blender executable is the macOS app. Set BLENDER for another installation. The only npm dependencies are locked in [src/package-lock.json](src/package-lock.json). The scratch directory is local and disposable. Original modeling and all Blender renders ran in dedicated background processes launched through the Blender MCP with factory startup and two or three threads. No changes to the live Blender session were needed.
