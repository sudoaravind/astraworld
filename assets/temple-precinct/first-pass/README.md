# The Peacock Walk · Lotus Court

[Render gallery and downloads](gallery.html) · [Three-section Blender study](Passage.blend) · [Long aisle](views/long-walk.png) · [Painted wall](views/monsoon.png) · [Flight at 63 cm](views/wings.png)

**Standalone review only.** All ten modules and both levels of detail are local to this folder. The long study uses reimported gallery meshes on a freestanding set. The game, the existing sanctuary, its furnishings and planting, and the protected [launch](../../chola-temple/map/launch.png) and [reach](../../chola-temple/map/reach.png) views are untouched. Placement requires approval here.

## Models

Open the first column for the editable Blender file. Each triangle count links to the corresponding GLB. Dimensions are full width × depth × height in metres, including steps and projection of the eaves. The colour atlas column gives the side of the square texture in pixels. Sizes use decimal MB.

| Packed file | Metres | Atlas | Flight triangles | MB | Skyline triangles | MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Peacock walk](models/Walk.blend) | 14.40 × 6.38 × 5.37 | 4096 | [26,684](models/Walk.glb) | 8.69 | [1,560](models/Walk-far.glb) | 0.50 |
| [Plain bays](models/Quiet.blend) | 14.40 × 6.38 × 5.37 | 3072 | [22,352](models/Quiet.glb) | 5.79 | [1,560](models/Quiet-far.glb) | 0.50 |
| [Hipped return](models/Turn.blend) | 6.80 × 6.80 × 6.72 | 2048 | [10,968](models/Turn.glb) | 2.65 | [684](models/Turn-far.glb) | 0.19 |
| [Outer wall](models/Wall.blend) | 6.40 × 1.23 × 3.29 | 1024 | [1,000](models/Wall.glb) | 0.49 | [308](models/Wall-far.glb) | 0.16 |
| [Lotus threshold](models/Threshold.blend) | 2.31 × 2.31 × 5.25 | 1536 | [6,912](models/Threshold.glb) | 1.40 | [664](models/Threshold-far.glb) | 0.20 |
| [Octagonal crown](models/Crown.blend) | 4.97 × 7.43 × 7.47 | 3584 | [35,736](models/Crown.glb) | 8.23 | [1,756](models/Crown-far.glb) | 0.28 |
| [Three finials](models/Vault.blend) | 4.97 × 7.43 × 6.90 | 2560 | [41,224](models/Vault.glb) | 6.17 | [2,100](models/Vault-far.glb) | 0.29 |
| [Copper petals](models/Lotus.blend) | 4.97 × 7.43 × 7.07 | 2560 | [34,368](models/Lotus.glb) | 5.81 | [1,964](models/Lotus-far.glb) | 0.28 |
| [Square cap](models/Square.blend) | 4.97 × 7.43 × 7.34 | 2560 | [39,888](models/Square.glb) | 6.24 | [1,676](models/Square-far.glb) | 0.27 |
| [Flower seat](models/Pool.blend) | 3.88 × 5.00 × 6.01 | 2560 | [25,908](models/Pool.glb) | 4.67 | [1,708](models/Pool-far.glb) | 0.29 |

Each Blender file opens with an inspection camera, grouped editable stone, timber and ornament meshes, a packed colour atlas and a separate STUDIO collection. In Blender use Material Preview or F12. The first group alone is exported. The [long set](Passage.blend) also contains study-only brush foliage, haze and pale ground. Its three views use the same two gallery models as the downloads. The models contain no birds, game terrain, tank, existing garden or principal temple.

## Scale and proposed anchors

All coordinates below are design measurements. No instance has been added to a map or placed in a copy of the game. The 1536 × 1024 plan has 0.3 m pixels. Near and far models use metres with the same datum. The origin is the centre of the plinth at paving level, excluding the projecting stair. The straight walk uses its longitudinal midpoint on the aisle axis. The corner uses its paving centre. Walls and threshold piers use the centre of the ground course.

Blender +X goes east, −Y south, +Z up. Raw GLB +X goes east, +Z south, +Y up. The unrotated porch and open gallery face +Z. In the game's west/north frame the south-facing yaw is π about Y. East is −π/2 total yaw, west +π/2, north 0. For a plan point (u, v) the game anchor would be ((768−u) × 0.3, 1.0625, (512−v) × 0.3).

| Proposed piece | Plan u, v | Facing | Intention |
| --- | --- | --- | --- |
| Crown | 1239, 349 | east | High octagonal neck in the northwest |
| Vault | 1459, 349 | west | Long roof and triple finial |
| Lotus | 1239, 492 | east | Patinated petals nearest the bridge |
| Square | 1459, 492 | west | Red square cap on the southeast side |
| Pool | 1185, 638 | east | One small shelter west of the tank, as in the painting |

For the perimeter only, use metre offsets E = (u−1349) × 0.3 and S = (v−419) × 0.3. These are proposed construction lines to review after approval. The [plan](../../../web/gardens/plan.mjs) and [existing layout](../../../web/gardens/build.mjs) supplied the limits.

- Corner pivots sit at E = ±47.85 and S = −36.10 or +35.84. The basic turn opens to the west and south, suitable for the northeast corner. Rotate around the other corners with openings towards the runs. Its paving sockets are 3.20 m either side of the pivot. The hipped cap projects 0.20 m past them.
- Each straight run has a 14.40 m joint pitch, ends at local X = ±7.20 and a back wall centred 2.49 m behind its axis. Use the painted run once as a discovery. Use the quiet run elsewhere. Six equal sections between E = ±44.65 on the north would have a 14.883 m pitch. Four sections from S = −32.90 to +20.73 on each side give a 13.408 m pitch. These proposed axial adjustments apply to the length alone. Keep piers vertical.
- On the south, leave the whole centre open. Two shorter runs on each side from |E| = 19.05 to 44.65 would have 12.80 m pitch. Centre the standalone piers at (±18.20, 38.33) with the flower facing the water. No lintel, roof, railing or centre gate crosses the view.
- Side piers can mark the breaks near E = ±50.34, at S = 21.43 and 29.79. The 6.40 m bare wall is a cut-to-length infill for the short returns to the corners. Preserve the centred buttress and trim the two plain fields equally. Match rear plaster faces to their neighbours when fitting returns. These junctions and perimeter stretches have not been tested in the game.
- [Extent checks](audit.json) read both GLB levels directly. The two southern piers leave 34.06 m free. The documented temple half-width of 15.59 m and launch offset of 15.25 m both fit inside the 17.03 m half-opening. A straight line from the eye to any point within that temple width remains inside this strip. The posts would leave 6.02 m at the side arrival, spanning the existing v = 495–514 break. The tank shelter's stair stops 5.04 m west of the outermost step at u = 1212. This checks horizontal envelopes only. Tree contact, terrain joins, full camera framing, performance and collision in the live game remain untested.

## Flight and export checks

[Mesh tests](checks.json) · [Three connected sections](passage.json) · [Direct GLB audit](audit.json) · [Khronos validator](validation.json)

[check.py](src/check.py) reopens every master, checks packed images and mesh validity, then imports the two exports in separate empty background scenes. It compares ground, bounding box and close triangle count. [review.py](src/review.py) reopens the three-section set and tests across joins. The tests query the nearest triangle at intervals of at most 25 mm and subtract half a step to bound the continuous clearance. The listed diameters are rounded down. The routes are straight and use Blender coordinates, with height measured from ground.

| Path | Height | Conservative clear diameter |
| --- | --- | --- |
| Aisle across 43.2 m, centred | 1.57 m | 2.26 m |
| Gallery near the carved feet | 0.78 m | 0.68 m |
| Right-angle corner, each arm | 1.57 m | 2.32 m |
| Across the porches of the four court shrines | 1.875 m | 0.74 m |
| Above the tank shrine's flower seat | 1.91 m | 0.93 m |
| Sideways past the tank shrine's columns | 1.97 m | 0.81 m |

The two levels passed 36 route tests at 9,586 sample points, plus 1,729 samples across the linked walk. All 20 files passed Khronos validation with zero errors or warnings. At the same lens and exposure with the studio floor hidden, [Blender](views/Crown-source.png) and [GLB](views/Crown-proof.png) matched exactly in RGB, as did the [Blender gallery](views/Walk-source.png) and [GLB gallery](views/Walk-proof.png). The skyline versions simplify ornaments, tiles, offerings and column profiles. Compare the enlarged [far crown](views/Crown-far-proof.png) with the [close crown](views/Crown-proof.png).

## Light, paint and cost

[stone.py](src/stone.py) defines the courses, tier profiles, rafters, tile flutes, cut stone, relief and garlands. [gild.py](src/gild.py) draws the [peacock](art/Monsoon.svg), [paired fish](art/Current.svg), [lotus](art/Wheel.svg) and [scroll](art/Tendril.svg). [draw.cjs](src/draw.cjs) rasterises those paths. [paint.cpp](src/paint.cpp) paints every module in its own coordinates with an oblique key and twelve sky depth maps. Broad marks follow each face's longer axis. Split bristles, changing pressure, smaller dry marks, oxide abrasion and worn edges break the surface. Extra texels go to the mural, door leaves and painted borders. Small facets get their colour directly at vertices. [studio.py](src/studio.py) builds the editable objects, packs the pigment, exports one mesh and one material per GLB and sets up the Cycles cameras. [passage.py](src/passage.py) makes the independent long view.

Use Blender Standard at exposure zero. The double-sided KHR_materials_unlit shader expects the embedded sRGB JPEG decoded to linear, multiplied by linear COLOR_0, then encoded once for display. The painted light stays fixed when turned. The gallery has stronger grazing light from the open side, and the peacock receives a deliberately directed shaft. The colour does not respond to time of day. Before any future in-game use, check the rotated runs for lighting continuity.

One of each close model totals 245,040 triangles and 50.13 MB. Ten distinct close textures simultaneously expanded to RGBA8 with mipmaps would use about 371 MiB before geometry. Reuse shared resources for repeated bays and stream close models by proximity. One of each distant version totals 13,980 triangles and 2.96 MB. Distant atlases are 1024² on the walks and 512² elsewhere. Each GLB is self-contained. The visual relief uses intersecting solids and thin ornament faces and is intended for rendering, not fabrication.

## Evidence and interpretation

- The [IGNCA enclosure record](https://ndl.iitkgp.ac.in/ch_document/ignca_brihadiswara_temple/ignca_tanjavur/2_04) describes Thanjavur's cloister, shrines facing the court and the lost upper storey. The [scaled ground plan, page 22](https://ignca.gov.in/Asi_data/11617.pdf#page=22) informed the distinction between the continuous edge and separate secondary buildings. The precinct proportions and the open south side follow Astra World's layout.
- [Sindugab's photograph of the Thanjavur cloister](https://commons.wikimedia.org/wiki/File:Cloister_of_big_temple_Thanjavur.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), informed the rhythm of plain shafts and sunlit capitals. [Original reference](../refs/cloister.jpg). [Girish Gopi's Chandeshvara shrine](https://commons.wikimedia.org/wiki/File:Chandeshvara_shrine_at_the_Brihadisvara_Temple.jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), informed the raised foot, porch projection and concentrated crown. [Original reference](../refs/shrine.jpg). Both photographs are retained unmodified for study.
- [Darasuram at the French Institute of Pondicherry](https://www.ifpindia.org/digitaldb/online/darasuram/) and the two local boards guided the changing pier sections, small discoveries at knee level and iron-red mural ground. The shaded corridor in [board one](../../../Chola-water-gardens.html) and the branch light and chariot wheel in [board two](../../../Chola-water-gardens-02.html) informed the light bands and carved flowers. Padmanabhapuram's tile and timber and Kalkulam's waterside pavilion are later regional comparisons. The [map painting](../../../Chola-water-gardens-map.png) and [annotated plan](../../../Chola-water-gardens-map.html) guided only the spatial reading.
- The one-storey roof combination, paired terminals, four specific crowns, open flower seat, bird and fish designs, colours and arrangement of offerings are inventions. The buildings do not claim particular dedications. All geometry and paint are original. No photograph, film frame, existing model or game texture was embedded.
- [Bart de Vries's production breakdown](https://80.lv/articles/001agt-structural-approach-to-texturing-a-temple) distinguishes reusable trim from individually mapped focal work. Here the recurring vine and individually drawn mural are baked into each module's light. The local [Lotus Court pigment studies](../../chola-temple/pigment/README.md) guided the cool shadow colour, fixed sun and export convention. [Kadali](../../pink-tree/README.md) guided the grouping of leaf strokes in the freestanding study.

## Rebuild

Run [rebuild.sh](rebuild.sh) from this folder with Blender 5.3, uv, Node/npm and a C++17 compiler. Override BLENDER for a different executable. The script generates the artwork from source, rebuilds the assets in three-thread factory-startup background sessions, reopens them, validates the exports and refreshes the [gallery](gallery.html). It writes only within this folder and replaces the generated files, so save manual revisions separately. The submitted builds were launched with Blender MCP in separate background processes. Source and deliverables do not depend on the live scene.
