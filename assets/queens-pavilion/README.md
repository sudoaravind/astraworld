# Reedwater · Queen’s Garden

[Review gallery](gallery.html) · [Six-second flight](views/flight.mp4) · [Packed Blender master](Reedwater.blend) · [Flight GLB](Reedwater.glb) · [Skyline GLB](Reedwater-skyline.glb)

The approved garden mandapa stands between the lotus pond and the east bridge in Astra World. [Start over the lotus pond](http://localhost:8080/?start=pavilion) and hold W to fly through both rows of posts.

[Game approach](map/approach.png) · [Flying through](map/inside.png) · [Overhead map](map/map.png) · [Island](map/island.png) · [Ceiling](map/shade.png) · [Capital](map/carving.png)

## In the game

The [pavilion module](../../web/gardens/pavilion.mjs) uses the [shared plan](../../web/gardens/plan.mjs) and terrain height. The skyline model casts the initial shadow. In the default view the game requests the full model at 95 m, shows it inside 75 m, keeps it out to 83 m and releases its resources beyond 120 m. The `?quality=balanced` thresholds remain 65, 45, 53 and 90 m respectively. The overhead map uses the skyline. Toggling the map preserves both the previous flight level and the collision model.

Run `make pavilion` from the project root to copy the Blender exports to the game. The `gardens` target includes this step. Run `make test` to check [asset identity, levels of detail, solid surfaces and the pond route](../../tests/pavilion.test.mjs). To reproduce the [game captures](map/capture.mjs), run `node assets/queens-pavilion/map/capture.mjs` with the game running locally, Chrome installed and playwright-core available in the sunbird viewer dependencies, or set PLAYWRIGHT to its module path. The approach and map are normal game views. The remaining views use the game's renderer with manually stepped flight or test cameras.

### Close flight in the playable map

[Matched game captures](gallery.html#wing) · [Roof and deck passes](map/quality/pass.mp4) · [Capture and motion test](map/quality.mjs)

The upper pavement uses 118 texels per metre for the large composition. The lighting pass now samples each texel four times, then the build extends the finished colour seven pixels into the atlas gutters. Each face of a beam or step uses its own width for the UV crop. The 35 mm riser used to receive a crop calculated for the 14 m wide upper face. Neighbouring clay tiles now share a valley so that the exporter can remove opposing faces. The ridge lips cover the joint. The footprint, flight envelope, palette and original nineteen rows remain.

The pavilion material uses the game's existing [brush sheet](../../web/paint/ripples.webp) twice within the close model. Each stroke follows the atlas direction of the wood, clay or stone, with a second finer pass at an angle. The shader uses the face UV gradients for mip filtering, samples inside covered edges and feathers out the extra strokes from 1.2 to 7 m. This treatment uses no extra texture, draw call or screen-space filter. The fine strokes are specific to the playable map. The GLB and Blender file contain the corrected UVs, joints, pigment and lighting.

The matched frames use the same local Chrome game, resolution and camera with only the pavilion module and its models exchanged. The [roof](map/quality/sunbird.png) and [paving](map/quality/low.png) show the game bird with the regular chase camera. The [ridge](map/quality/hip.png), [tread](map/quality/tread.png) and [sunlit deck](map/quality/deck.png) use inspection cameras. The silent two-second clip uses 48 stepped game frames at 24 fps along two test paths. The capture measures appearance during movement. Frame rate depends on the device.

Run `node map/quality.mjs` from this folder with the same local game and Playwright setup as above. It saves to `work/quality`. Set `FRAMES=48` for the passes, `BALANCED=1` for the lower-cost mode or `BASELINE` to a directory containing the original module and both exports. The test moves the camera 32 framebuffer pixels at 15 cm above the level paving and compares the same surface points. Mean absolute RGB differences after registration measured 0.0077 in full mode and 0.0073 in balanced mode on a 0–255 scale. This check covers a flat patch of stone. It cannot rule out all aliasing along silhouettes or on other GPUs.

## Blender studio

The studio is independent of the game. The [waterline](views/canopy.png), [four elevations](gallery.html#sides) and [flight](views/flight.mp4) use a shallow reflecting pool and a painted cylindrical backdrop. The water, leaves, flowers on the pool, mountains, trees and cameras remain in the studio. They are absent from both GLBs.

Twelve turned posts stand in pairs near the corners. The flights through the middle bays pass below a pair of herons, while the upper beams frame a hanging waterlily. A worn inlay echoes it on the deck. Two small fish from the lintel reappear on the rush mat beside a bronze vessel and a celadon bowl. One string of flowers hangs from two brass pegs in the southwest bay.

## Second study · in the garden light

[First study](first-study/gallery.html) · [Compare the original and revised models](gallery.html#compare) · [Southwest string](views/jasmine.png) · [Under the rose](views/shade.png)

I returned to the waterline passage in *Flow* on the [first board](../../Chola-water-gardens.html), the dark branches around the lit clearing in *The Wild Robot* on the [second](../../Chola-water-gardens-02.html), and the [lotus pond game capture](../gardens/views/lotus.png). The [temple hall](../chola-temple/pigment/hall.png) was the guide for how much to let disappear under the roof. The [temple from the water](../chola-temple/pigment/reach.png) informed the scale of the flowering accents and broken reflection. The reference capture shows the site before placement. The [new pond view](map/pond.png) shows the approved model.

Nineteen courses of flat tiles slope into a single warm ridge. A diagonal pool of light crosses the hips. The rim turns toward copper violet, and the columns pick up petrol green. Three broken washes of honey light reach across cool stone. The tapered shafts, swept corners, five small copper leaves at each hip and southwest string change the silhouette. There is no full-frame colour treatment. The isolated model carries the paint and sunlight.

The studio [panorama](src/wash.py) is a separate original painting, with drifting light, three mountain ranges and bands of flowering trees. The [lilies and bough](src/pool.py) are modelled studio props. The waterline bough is enabled by the render script only for **canopy**. To reproduce this view manually, set the scene camera to **canopy**, and enable rendering for **Bough • pool camera only** in collection 08.

## Viewing and editing

Open the blend in Blender 5.3. Use Material Preview or Rendered, with the scene world enabled. The **refuge** camera is the default. The **jasmine**, **bolster**, **reedwater**, **heart**, **mat** and **lanyard** cameras are detail views. Switch off collection 08 for the model in isolation. Keep the cameras in collection 09. The seven preceding collections contain 50 editable mesh objects. Each column, bracket assembly and roof slope can be addressed separately. Embedded maps are packed in the blend. Moving a part does not repaint cast shadows.

[South](views/south.png) · [East](views/east.png) · [North](views/north.png) · [West](views/west.png) · [Aerial](views/island.png) · [Under the eaves](views/throat.png) · [Capital](views/bolster.png) · [Herons](views/reedwater.png) · [Ceiling](views/heart.png) · [Mat](views/mat.png)

### Scale and map anchor

Metres. Blender +Z is up and −Y is south. Local glTF +X points east, +Y up and +Z south. Both pivots are centred horizontally at **soil level**, with 0.57 m of footing below the pivot. The studio exposes this skirt for inspection.

- The plan centre is (930, 483). At 0.3 m per pixel the game anchor is (−48.6, 1.6875, 8.7), with a half turn around Y for the game's west-positive X and north-positive Z. These numbers come from the plan and height field.
- The lower tread ends at +0.13625 m and the deck at +0.2725 m, or 1.96 m above water at that anchor. The footprint is nominally 17.10 × 15.00 m. The small gap at the outer stone joints leaves a measured 17.095 × 14.995 m in the full model.
- The tiled roof spans about 16.2 × 14.1 m. The bud ends at local +9.8925 m, or 11.58 m above water. Including buried masonry the model is 10.4625 m high.
- Main south and north post centres are at X = ±5.94 and ±3.14 m, Z = ±4.98 m. East and west intermediate post centres are at X = ±5.94 m, Z = ±2.56 m. The four approach midpoints are (0, 0.13625, ±7.27) and (±8.32, 0.13625, 0). The rush mat is centred on (4.48, 0.2885, 4.13).

### Measured routes

The [full-model report](Reedwater-check.json) and [distance-model report](Reedwater-skyline-check.json) use local glTF coordinates. The [test](src/check.py) opens the saved master in a fresh background process, checks the packed images, removes the source geometry from that process and imports one GLB. It builds a nearest-triangle index, samples every segment at intervals of at most 3 cm, subtracts half the actual spacing and rounds down to the millimetre. This gives a conservative radius for a moving sphere. The camera measurement follows every line segment connecting the 144 rendered positions.

| Route | Start → end (m) | Clear radius, full |
|---|---|---:|
| Low skim | (−10, .61, 0) → (10, .61, 0) | .323 m |
| Pond approach through north | (0, 1.52, 9) → (0, 1.52, −9) | 1.232 m |
| Under the brackets | (−2.12, 3.30, 8.8) → (−2.12, 3.30, −8.8) | .282 m |
| Between ties and rose | (−2.55, 5.55, 1.83) → (2.55, 5.55, 1.83) | .484 m |
| Towards bridge entrance | (0, 1.4, 0) → (10.1, 1.4, 3) | .463 m |
| Towards ivory tree | (0, 1.4, 0) → (−3.8, 1.4, −10.2) | .924 m |
| Towards near tree | (0, 1.4, 0) → (−3, 1.4, −9.4) | 1.112 m |
| Northwest side bay | (0, 1.4, 0) → (−8, 1.4, −9) | .658 m |
| Filmed traverse | South to north in a shallow climbing curve | 1.151 m |

The intermediate heading from (0, 1.4, 0) towards (−6.66, 1.4, −9.8) hits the inner northwest post. This is retained as a positive collision check. The two tree bearings follow the plantings at plan (892, 381) and (915, 436). The radii above describe the exported architecture alone. The game capture test also checks the deck, under-eave, crossbeam, bridge and tree routes against the active terrain and surrounding geometry, and flies the actual controller through the central bay.

## Pigment, light and export

[Drawings](src/patterns.py) describe the [herons](textures/Reedwater.svg), [creeper](textures/Runner.svg), [bracket](textures/Bracket.svg), [collar](textures/Petal.svg), [flower](textures/Open-lily.svg) and [woven fish](textures/Reeds.svg) with original paths. [Paint](src/paint.py) adds irregular chisel strokes, whiskers, fine grain and wear. The strokes are authored procedurally. The [geometry](src/loom.py) directs them along the shafts, boards, tiles, metal facets and the long edges of each stone. [Daylight](src/day.cpp) projects the actual triangles into a sun depth buffer, adds broken pools of light and shifts reflected colour toward the water. The pavement has a separate per-texel shadow pass on the same atlas. Most other light is stored at face corners.

| Export | File size | Draws | Vertices | Triangles | Embedded JPEG | Approx. RGBA8 with mipmaps |
|---|---:|---:|---:|---:|---:|---:|
| [Flight](Reedwater.glb) | 11.35 MB | 7 | 174,142 | 102,564 | 4096² | 85.3 MiB |
| [Skyline](Reedwater-skyline.glb) | 1.84 MB | 1 | 41,863 | 22,344 | 1024² | 5.3 MiB |

Use one at a time. The [skyline](src/skyline.py) retains the full tile faces, finial, painted lintels, flower string and mat. The capitals and hidden frame use lighter shapes. A single deck face receives the full model’s painted shadows reduced in linear light, so a second nearly coplanar lid cannot flicker through. Keep the full mesh for close flight and authoritative clearance. The estimates exclude geometry. No runtime performance claim is made.

Both GLBs have one double-sided KHR_materials_unlit material. Decode the JPEG as sRGB and multiply by linear COLOR_0 before display conversion. The Blender master uses emission with Standard view, exposure zero. Directional lighting is fixed in object space. The [export step](src/exporter.py) batches copies and converts emission to unlit. If exporting manual changes, preserve this conversion and vertex colours.

The Khronos validator returned zero errors and warnings for [flight](Reedwater-validator.json) and [skyline](Reedwater-skyline-validator.json). Compare [Blender](views/alone.png), [reimported flight](views/alone-glb.png) and [reimported skyline](views/alone-skyline.png). [Pixel checks](appearance.json) compare full-resolution RGB in the isolated camera, bracket and south opening against the reimport. Mean absolute channel errors are 0.0000, 0.0047 and 0.0059 respectively, on a 0–255 scale, rounded to four decimal places. This tests a Blender glTF round trip. It does not measure the game renderer.

## Evidence and interpretation

- **Chola palace construction.** The Tamil Nadu [Department of Archaeology account of Maligaimedu](https://www.tnarch.gov.in/gangaikondacholapuram) reports granite bases, flat tiles and celadon fragments. It suggests polished wooden pillars. These guided the material choices. The department records a 2 m spacing in the excavated palace. I widened the bays here for flight.
- **Plan and massing.** [Thanjavur ground plan, printed page 87, IGNCA scan](https://ignca.gov.in/Asi_data/73821.pdf#page=80) shows a separate pavilion D on the axis. [Study page](refs/thanjavur.png). [Darasuram at night](https://commons.wikimedia.org/wiki/File:Darasuram,_Airavatesvara_Temple,_Mandapa_at_night,_India.jpg) informed the broad seats above narrower supports. [Photo](refs/darasuram.jpg) by Vyacheslav Argenberg, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as embedded in the second project board. These are temple precedents. No measured plan of this hypothetical garden building is claimed.
- **Regional comparisons.** The [Kalkulam water mandapa](https://www.kanyakumarians.com/neelakandeswarar-temple-kalkulam) suggested the rhythm of the open perimeter. [Photograph](refs/kalkulam.jpg) marked Limelight Photography, via Kanyakumarians. The [Padmanabhapuram corridor](https://www.endlessexplorer.in/post/padmanabhapuram-palace-india-s-largest-wooden-palace) suggested the exposed rafters and warm tile undersides. [Photo](refs/corridor.jpg) by Dev Anand Paul. These comparisons have later building histories.
- **Painting.** The [first board](../../Chola-water-gardens.html) suggested a low camera, Thanjavur red grounds and fine outlines. The [second board](../../Chola-water-gardens-02.html) suggested organising the shadows as a canopy. The [map detail](refs/plan.png) guides the outline. The [SIGGRAPH production description of light-responsive brushwork in The Wild Robot](https://s2025.conference-schedule.org/presentation/?id=gensub_241&sess=sess172) suggested placing the sharpest strokes in response to large light shapes. Its subject is character look development. I adapted that principle to painted timber. [Chris Sanders on painted environments](https://www.motionpictures.org/2024/10/the-wild-robot-writer-director-chris-sanders-on-kindness-as-a-survival-skill/) informed the studio sweep. [Lotus Court](../chola-temple/pigment/README.md) and [Kadali](../pink-tree/README.md) informed colour handling, brush scale and close inspection.
- The post arrangement, swept profile, copper leaves and bud, bells, fish, herons, flower string, inlay, bracket design and intimate setting are inventions. All reference images are for local study only. Both GLBs and the studio use original geometry and paint.

## Rebuild

Run `./rebuild.sh` here using Blender 5.3, uv, Node and npm, a C++17 compiler and FFmpeg with libx264. The script uses the macOS Blender paths by default. Override BLENDER and BLENDER_PYTHON if needed. [Rebuild](rebuild.sh) pins generation dependencies and writes caches to the ignored work directory. Save manual edits separately before regeneration. Generation replaces the blend, drawing sheets, exports, stills, checks and flight. The original was built through isolated, factory-startup Blender processes launched with Blender MCP. No running scene is needed to regenerate it.
