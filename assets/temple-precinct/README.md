# The Peacock Walk · Lotus Court

[Revised gallery and downloads](gallery.html) · [Crown from the water](Crown-bank.blend) · [Tank shelter](Pool-bank.blend) · [Three-section Blender study](Passage.blend) · [Long aisle](views/long-walk.png) · [Painted wall](views/monsoon.png) · [Flight at 63 cm](views/wings.png)

[Fly the west cloister](http://localhost:8080/?start=cloister) · [In-game gallery](map/gallery.html) · [Close comparisons](map/near/gallery.html) · [Roof pass at quarter speed](map/near/flight.mp4) · [Approach across the tank](http://localhost:8080/?start=temple)

All ten designs are in the playable world. The [placement module](../../web/gardens/precinct.mjs) uses fourteen straight galleries, four hipped returns, twelve wall sections, ten threshold piers, four court shrines and one tank shelter. From the cloister start, hold W to fly north through the four connected bays. At the hipped return, turn right towards the palms behind the temple. The original temple, Nandi, lamps, paths, steps, water and planting remain in place. Compare the protected [launch](../chola-temple/map/launch.png) and [reach](../chola-temple/map/reach.png) cameras with the new [flight](map/launch.png) and [waterline](map/reach.png) views.

## Second paint study

The [same-lens comparisons](gallery.html#light) keep the [first study](first-pass/gallery.html) available. The hall and water-level paintings led to three changes.

- One diagonal opening in the canopy carries warm light across several stone courses. Near the ground, the shadow shifts toward the jade of the water. The passage stays blue-black, with narrow bands of warm light to guide the eye towards the openings.
- Broad bristle marks turn with the long axis of the facing stone, pan tiles, timbers and plinth faces. Thin chips break selected edges. The red oxide, patinated copper and tiny flower colours sit in smaller areas. The peacock's halo is the brightest place along the shaded wall.
- On the four shrines and flower seat the projecting eave widens, the neck draws in, and the upper roof swells into a higher finial. The small, folded mango leaves and three groups of flower drops are geometry. Both silhouette levels share the same profile. The ground courses, flight routes and modular joint pitch are preserved.

[Water-level crown](views/Crown-bank.png) · [Open tank shelter](views/Pool-bank.png) · [Aisle with petals](views/underwing.png) · [End of the gallery](views/from-shade.png)

The [bank studio](src/bank.py) imports one GLB at its origin. It adds a shallow reflective surface, lotus flowers, a ground strip and two original [painted studio flats](src/backdrop.py) for sky, leaves and palms. The background is camera-specific. Blender's imported unlit shader uses a camera-ray switch. In this studio only, its original emission output is linked straight to the surface so the same colour reaches the reflected rays. The files in models/ retain their standard materials. Both packed bank scenes were [reopened and rendered](studio.json) with zero pixel difference. Use F12 for the water reflection. The three-section study adds distance haze over the imported paint. Neither set is a game placement.

## Models

Open the first column for the editable Blender file. Each triangle count links to the corresponding GLB. Dimensions are full width × depth × height in metres, including steps and projection of the eaves. The colour atlas column gives the side of the square texture in pixels. Sizes use decimal MB.

| Packed file | Metres | Atlas | Flight triangles | MB | Skyline triangles | MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Peacock walk](models/Walk.blend) | 14.40 × 6.40 × 5.37 | 4096 | [30,948](models/Walk.glb) | 9.54 | [1,560](models/Walk-far.glb) | 0.61 |
| [Plain bays](models/Quiet.blend) | 14.40 × 6.40 × 5.37 | 3072 | [25,152](models/Quiet.glb) | 6.28 | [1,560](models/Quiet-far.glb) | 0.60 |
| [Hipped return](models/Turn.blend) | 6.80 × 6.80 × 6.72 | 2048 | [10,968](models/Turn.glb) | 2.84 | [684](models/Turn-far.glb) | 0.23 |
| [Outer wall](models/Wall.blend) | 6.40 × 1.23 × 3.29 | 1024 | [1,000](models/Wall.glb) | 0.56 | [308](models/Wall-far.glb) | 0.23 |
| [Lotus threshold](models/Threshold.blend) | 2.31 × 2.31 × 5.25 | 1536 | [6,912](models/Threshold.glb) | 1.55 | [664](models/Threshold-far.glb) | 0.26 |
| [Octagonal crown](models/Crown.blend) | 5.13 × 7.51 × 7.76 | 3584 | [38,952](models/Crown.glb) | 9.68 | [1,756](models/Crown-far.glb) | 0.32 |
| [Three finials](models/Vault.blend) | 5.13 × 7.51 × 7.09 | 2560 | [47,368](models/Vault.glb) | 7.79 | [2,100](models/Vault-far.glb) | 0.34 |
| [Copper petals](models/Lotus.blend) | 5.13 × 7.51 × 7.29 | 2560 | [37,584](models/Lotus.glb) | 6.78 | [1,964](models/Lotus-far.glb) | 0.33 |
| [Square cap](models/Square.blend) | 5.13 × 7.51 × 7.61 | 2560 | [46,032](models/Square.glb) | 7.55 | [1,676](models/Square-far.glb) | 0.31 |
| [Flower seat](models/Pool.blend) | 4.10 × 5.11 × 6.16 | 2560 | [32,052](models/Pool.glb) | 5.85 | [1,708](models/Pool-far.glb) | 0.34 |

Each Blender file opens with an inspection camera, grouped editable stone, timber and ornament meshes, a packed colour atlas and a separate STUDIO collection. In Blender use Material Preview or F12. The first group alone is exported. The [long set](Passage.blend) also contains study-only brush foliage, haze and pale ground. Its four views use the same two gallery models as the downloads. The models contain no birds, game terrain, tank, existing garden or principal temple.

## Scale and map anchors

The 1536 × 1024 plan has 0.3 m pixels. Near and far models use metres with the same datum. The origin is the centre of the plinth at paving level, excluding the projecting stair. The straight walk uses its longitudinal midpoint on the aisle axis. The corner uses its paving centre. Walls and threshold piers use the centre of the ground course.

Blender +X goes east, −Y south, +Z up. Raw GLB +X goes east, +Z south, +Y up. The unrotated porch and open gallery face +Z. In the game's west/north frame the south-facing yaw is π about Y. East is −π/2 total yaw, west +π/2, north 0. For a plan point (u, v) the game anchor is ((768−u) × 0.3, 1.0625, (512−v) × 0.3).

| Piece | Plan u, v | Facing | Intention |
| --- | --- | --- | --- |
| Crown | 1239, 349 | west | High octagonal neck in the northwest |
| Vault | 1459, 349 | east | Long roof and triple finial |
| Lotus | 1239, 492 | west | Patinated petals nearest the bridge |
| Square | 1459, 492 | east | Red square cap on the southeast side |
| Pool | 1178, 638 | north | Flower seat beside the path on the west bank |

The four court centres match the painting. The porches face the flanking galleries to clear the established foliage. The tank shelter moved 2.10 m west of its initial proposed centre. The stair faces north along the bank, clear of the banyan.

The [plan](../../web/gardens/plan.mjs) and [terrain](../../web/gardens/build.mjs) use the centre of the paving as a datum. The offsets here are E = (u−1349) × 0.3 m and S = (v−419) × 0.3 m.

- The corners pivot at E = ±47.85 and S = −36.16 or +35.84. Each has two open sockets 3.20 m from the centre. The hipped cap overhangs the socket by 0.20 m. Low footings at the northwest bend cover a 12.5 cm fall in the bank.
- The straight section has a nominal 14.40 m pitch. Four spans of 13.4225 m cover each side from S = −32.96 to +20.73. The painted peacock appears once, just north of the west landing. On the north, two 13.25 m centre spans and two 11.93 m end spans leave room for palm gardens. The wall follows S = −38.65 and steps in to −37.52 on the west.
- The short south galleries each cover 14.77 m. Wall sections meet the two terminals at E = ±18.20 and S = 38.33. These end posts are largely screened by the existing shrubs at the water's edge. No beam or gate crosses the centre. Each bridge-side break has a pair of piers at E = ±50.34 and S = 21.43 and 29.79. The short wall returns preserve the width of the carved centre pier.
- The [extent audit](audit.json) checks both mesh levels. The south opening measures 34.06 m, including the 15.59 m sanctuary half-width and 15.25 m launch offset on either side of the axis. The bridge opening is 6.02 m wide. The nearest shelter projection stops 8.13 m west of the first tank step at u = 1212.

## Playable map

Run `make precinct` at the project root to refresh just this family. Both `make temple` and `make gardens` include it. Run `make test` for the project or `node --test tests/precinct.test.mjs` for the [district checks](../../tests/precinct.test.mjs). The checks compare all delivered bytes, sample the transformed flight routes with the existing trunks and bank, fly the game through over 53 m of connected bays, verify the far end of the gallery and bridge approach, toggle the map and exercise eviction and reload.

The [capture script](map/capture.mjs) runs against the existing local game. With Chrome installed, point `PLAYWRIGHT` at the local playwright-core index.mjs and run `node assets/temple-precinct/map/capture.mjs` from the project root. Override `GAME_URL` if needed. Optional shot names restrict the capture. Both launch views, takeoff, reset and map use the normal game. The other views use test cameras in the same WebGL scene with the bird hidden. Camera access exists only in the test process. The script checks the live collision function on the temple axes, waterline, bridge arrival, both galleries and both paths through the shelter.

## Flight and export checks

[Mesh tests](checks.json) · [Three connected sections](passage.json) · [Direct GLB audit](audit.json) · [Khronos validator](validation.json)

[check.py](src/check.py) reopens every master, checks packed images and mesh validity, then imports the two exports in separate empty background scenes. It compares ground, bounding box and close triangle count. [review.py](src/review.py) reopens the three-section set and tests across joins. The tests query the nearest triangle at intervals of at most 25 mm and subtract half a step to bound the continuous clearance. The listed diameters are rounded down. The routes are straight and use Blender coordinates, with height measured from ground.

| Path | Height | Conservative clear diameter |
| --- | --- | --- |
| Aisle across 43.2 m, centred | 1.57 m | 2.26 m |
| Gallery near the carved feet | 0.78 m | 0.70 m |
| Right-angle corner, each arm | 1.57 m | 2.32 m |
| Across the porches of the four court shrines | 1.875 m | 0.74 m |
| Above the tank shrine's flower seat | 1.91 m | 0.73 m |
| Sideways past the tank shrine's columns | 1.97 m | 0.61 m |

The two levels passed 36 route tests at 9,586 sample points, plus 1,729 samples across the linked walk. All 20 files passed Khronos validation with zero errors or warnings. At the same lens and exposure with the studio floor hidden, [Blender](views/Crown-source.png) and [GLB](views/Crown-proof.png) matched exactly in RGB, as did the [Blender gallery](views/Walk-source.png) and [GLB gallery](views/Walk-proof.png). The skyline versions simplify ornaments, tiles, offerings and column profiles. Compare the enlarged [far crown](views/Crown-far-proof.png) with the [close crown](views/Crown-proof.png).

## Surface quality at wing height

The [comparison viewer](map/near/gallery.html) pairs 15 frames from before and after the close pass. Both use the full-resolution game renderer, the actual sunbird, the same position, lens and orbit, and the normal collision-aware chase camera. They include the [paving](map/near/feet.png) at a hover height of 15.6 cm, a [flower relief](map/near/gate.png), [copper](map/near/copper.png) and the [hip](map/near/hip.png). The columns, steps and paths retain their original positions. Adjacent roof pans share their edge vertices and the hip slopes meet at the same cap corners.

The old gallery slopes had roughly 53–86 samples per metre along the fall of the roof. The light bake now integrates four samples inside each painted texel before extending the edge colour through a two- or three-pixel gutter. The nine overlaps use one course coordinate across the flutes. The eave geometry shares endpoints and the overlapping ridges have a separate pitch. [grain.py](src/grain.py) adds an eight-byte signed normalised `_REED` attribute per close vertex. It carries two physical brush coordinates, a surface code and a span. The [game material](../../web/gardens/precinct-paint.mjs) uses these to align the brush with wood, clay, copper and stone. It reconstructs the magnified wash with a cubic spline, then adds a loaded brush, a split liner and dry flecks from one [1024² plate](art/Filament.png). Its channels store separate tools. The extra pigment fades continuously from 1.15 to 7.5 m, with filtered mipmaps through the transition. The plate costs about 1.19 MB on disk and 5.33 MiB expanded with mipmaps. It is shared across all ten close designs. There are no new draw calls. Standard glTF viewers and Blender display the revised base bake. The fine second layer is specific to the game.

[The motion check](map/surface.mjs) drives W at 60 Hz and turns the camera 0.36 radians over 36 frames. The [clip](map/near/flight.mp4) plays those frames at 15 fps. It covers 1.804 m of the west gallery roof. [Measurements](map/near/flight.json) follow points on its triangles between frames, discarding the screen border and the area around the bird. The median absolute change in display luma was 0.41 on a 0–255 scale across 12,757 pairs. A point can move behind a neighbouring roll. This check describes the sampled pass only. It does not measure frame rate.

To repeat the stills, run `node assets/temple-precinct/map/surface.mjs` with the same Playwright setup as above. Use `DRAFT=1 OUT=assets/temple-precinct/.work/flight node assets/temple-precinct/map/surface.mjs flight` for the 960 × 600 sequence. Set `STATIC=1` to serve the checkout's web files directly to the test page if the shared server is busy. The capture hook is applied only in the test. No game source is modified. Older frames have the suffix `-before.png` and are kept on disk.

## Light, paint and cost

[stone.py](src/stone.py) defines the courses, tier profiles, rafters, tile flutes, cut stone, relief and garlands. [gild.py](src/gild.py) draws the [peacock](art/Monsoon.svg), [paired fish](art/Current.svg), [lotus](art/Wheel.svg) and [scroll](art/Tendril.svg). [draw.cjs](src/draw.cjs) rasterises those paths. [paint.cpp](src/paint.cpp) paints every module in its own coordinates with an oblique key and twelve sky depth maps. Broad marks follow each face's longer axis. Split bristles, changing pressure, smaller dry marks, oxide abrasion and worn edges break the surface. Extra texels go to the mural, door leaves and painted borders. Small facets get their colour directly at vertices. [studio.py](src/studio.py) builds the editable objects, packs the pigment, exports one mesh and one material per GLB and sets up the Cycles cameras. [passage.py](src/passage.py) makes the independent long view.

Use Blender Standard at exposure zero. The double-sided KHR_materials_unlit shader expects the embedded sRGB JPEG decoded to linear, multiplied by linear COLOR_0, then encoded once for display. The painted light stays fixed when turned. The gallery has stronger grazing light from the open side, and the peacock receives a deliberately directed shaft. The colour does not respond to time of day. The game uses the same painted material and distance haze as the main sanctuary. It retains trilinear mipmaps and uses the device anisotropy limit at full quality.

One of each close model totals 276,968 triangles and 58.42 MB. Ten distinct close textures simultaneously expanded to RGBA8 with mipmaps would use about 371 MiB before geometry. The game shares geometry, textures and collision data for identical spans. The detailed model appears within 62 m for galleries and corners, 49 m for shrines and 44 m for walls and threshold piers. Streaming begins 13 m earlier. A 7 m buffer prevents rapid switches at the boundary. When every copy is more than 21 m beyond the entry range, the shared close resources are released. The overhead map uses the skyline geometry without disturbing flight choices. One of each distant version totals 13,980 triangles and 3.56 MB. Distant atlases are 1024² on the walks and 512² elsewhere. Each GLB is self-contained. The visual relief uses intersecting solids and thin ornament faces and is intended for rendering, not fabrication.

## Evidence and interpretation

- The [IGNCA enclosure record](https://ndl.iitkgp.ac.in/ch_document/ignca_brihadiswara_temple/ignca_tanjavur/2_04) describes Thanjavur's cloister, shrines facing the court and the lost upper storey. The [scaled ground plan, page 22](https://ignca.gov.in/Asi_data/11617.pdf#page=22) informed the distinction between the continuous edge and separate secondary buildings. The precinct proportions and the open south side follow Astra World's layout.
- [Sindugab's photograph of the Thanjavur cloister](https://commons.wikimedia.org/wiki/File:Cloister_of_big_temple_Thanjavur.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), informed the rhythm of plain shafts and sunlit capitals. [Original reference](refs/cloister.jpg). [Girish Gopi's Chandeshvara shrine](https://commons.wikimedia.org/wiki/File:Chandeshvara_shrine_at_the_Brihadisvara_Temple.jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), informed the raised foot, porch projection and concentrated crown. [Original reference](refs/shrine.jpg). Both photographs are retained unmodified for study.
- [Darasuram at the French Institute of Pondicherry](https://www.ifpindia.org/digitaldb/online/darasuram/) and the two local boards guided the changing pier sections, small discoveries at knee level and iron-red mural ground. I reopened the actual embedded frames. The water-level framing from Flow, the broken masses of foliage and alternating sun and shadow from The Wild Robot, and the sweeping colour shapes from The Last Wish informed this pass. The shaded corridor in [board one](../../Chola-water-gardens.html) and the branch light and chariot wheel in [board two](../../Chola-water-gardens-02.html) informed the light bands and carved flowers. Padmanabhapuram's tile and timber and Kalkulam's waterside pavilion are later regional comparisons. The [map painting](../../Chola-water-gardens-map.png) and [annotated plan](../../Chola-water-gardens-map.html) guided only the spatial reading.
- The one-storey roof combination, paired terminals, four specific crowns, open flower seat, bird and fish designs, colours and arrangement of offerings are inventions. The buildings do not claim particular dedications. All geometry and paint are original. No photograph, film frame, existing model or game texture was embedded.
- [Bart de Vries's production breakdown](https://80.lv/articles/001agt-structural-approach-to-texturing-a-temple) distinguishes reusable trim from individually mapped focal work. Here the recurring vine and individually drawn mural are baked into each module's light. The local [Lotus Court pigment studies](../chola-temple/pigment/README.md), especially the [dark hall](../chola-temple/pigment/hall.png), [sunlit cornice](../chola-temple/pigment/cornice.png) and [view over the water](../chola-temple/map/reach.png), guided the cool shadow colour, fixed sun and export convention. [Kadali](../pink-tree/README.md) guided the grouping of leaf strokes in the freestanding study.

## Rebuild

Run [rebuild.sh](rebuild.sh) from this folder with Blender 5.3, uv, Node/npm and a C++17 compiler. Override BLENDER for a different executable. The script generates the artwork from source, rebuilds the assets in three-thread factory-startup background sessions, reopens them, validates the exports and refreshes the [gallery](gallery.html). It writes only within this folder and replaces the generated files, so save manual revisions separately. The plate is generated by [filament.cpp](src/filament.cpp) and [filament.sh](src/filament.sh). After changing its design, copy [Filament.png](art/Filament.png) to [precinct-brush.png](../../web/gardens/precinct-brush.png) along with the regular `make precinct` step. The submitted builds were launched with Blender MCP in separate background processes. Source and deliverables do not depend on the live scene.
