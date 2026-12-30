> Archived first study. [Revised model](../README.md) and [current renders](../gallery.html).

# Reedwater · Queen’s Garden

[Review gallery](gallery.html) · [Six-second flight](views/flight.mp4) · [Packed Blender master](Reedwater.blend) · [Flight GLB](Reedwater.glb) · [Skyline GLB](Reedwater-skyline.glb)

A single secular garden mandapa for Astra World, awaiting approval before placement. All views were made in an independent Blender studio. The [waterline](views/shore.png), [four elevations](views/south.png) and [flight](views/flight.mp4) use a shallow reflecting pool and a painted cylindrical backdrop. These are isolated presentation elements. Neither is in either GLB. No scene has been placed on the game map.

Twelve turned posts stand in pairs near the corners. The flights through the middle bays pass below a pair of herons, while the upper beams frame a hanging waterlily. A worn inlay echoes it on the deck. Two small fish from the lintel reappear on the rush mat beside a bronze vessel and a celadon bowl.

## Viewing and editing

Open the blend in Blender 5.3. Use Material Preview or Rendered, with the scene world enabled. The **refuge** camera is the default. The **bolster**, **reedwater**, **heart**, **mat** and **lanyard** cameras are detail views. Switch off collection 08 for the model in isolation. Keep the cameras in collection 09. The seven preceding collections contain 49 editable mesh objects. Each column, bracket assembly and roof slope can be addressed separately. Embedded maps are packed in the blend. Moving a part does not repaint cast shadows.

[South](views/south.png) · [East](views/east.png) · [North](views/north.png) · [West](views/west.png) · [Aerial](views/island.png) · [Under the eaves](views/throat.png) · [Capital](views/bolster.png) · [Herons](views/reedwater.png) · [Ceiling](views/heart.png) · [Mat](views/mat.png)

### Scale and future anchor

Metres. Blender +Z is up and −Y is south. Local glTF +X points east, +Y up and +Z south. Both pivots are centred horizontally at **soil level**, with 0.57 m of footing below the pivot. The studio exposes this skirt for inspection.

- The intended plan centre is (930, 483). At 0.3 m per pixel the eventual game anchor would be (−48.6, 1.6875, 8.7), with a half turn around Y for the game's west-positive X and north-positive Z. These numbers come from the read-only plan and height field.
- The lower tread ends at +0.13625 m and the deck at +0.2725 m, or 1.96 m above water at that anchor. The footprint is nominally 17.10 × 15.00 m. The small gap at the outer stone joints leaves a measured 17.095 × 14.995 m in the full model.
- The tiled roof spans about 16.2 × 14.1 m. The bud ends at local +9.8925 m, or 11.58 m above water. Including buried masonry the model is 10.4625 m high.
- Main south and north post centres are at X = ±5.94 and ±3.14 m, Z = ±4.98 m. East and west intermediate post centres are at X = ±5.94 m, Z = ±2.56 m. The four approach midpoints are (0, 0.13625, ±7.27) and (±8.32, 0.13625, 0). The rush mat is centred on (4.48, 0.2885, 4.13).

### Measured routes

The [full-model report](Reedwater-check.json) and [distance-model report](Reedwater-skyline-check.json) use local glTF coordinates. The [test](src/check.py) opens the saved master in a fresh background process, checks the packed images, removes the source geometry from that process and imports one GLB. It builds a nearest-triangle index, samples every segment at intervals of at most 3 cm, subtracts half the actual spacing and rounds down to the millimetre. This gives a conservative radius for a moving sphere. The camera measurement follows every line segment connecting the 144 rendered positions.

| Route | Start → end (m) | Clear radius, full |
|---|---|---:|
| Low skim | (−10, .61, 0) → (10, .61, 0) | .323 m |
| Pond approach through north | (0, 1.52, 9) → (0, 1.52, −9) | 1.232 m |
| Under the brackets | (−2.12, 3.30, 8.8) → (−2.12, 3.30, −8.8) | .300 m |
| Between ties and rose | (−2.55, 5.55, 1.83) → (2.55, 5.55, 1.83) | .451 m |
| Towards bridge entrance | (0, 1.4, 0) → (10.1, 1.4, 3) | .499 m |
| Towards ivory tree | (0, 1.4, 0) → (−3.8, 1.4, −10.2) | .930 m |
| Towards near tree | (0, 1.4, 0) → (−3, 1.4, −9.4) | 1.112 m |
| Northwest side bay | (0, 1.4, 0) → (−8, 1.4, −9) | .693 m |
| Filmed traverse | South to north in a shallow climbing curve | 1.151 m |

The intermediate heading from (0, 1.4, 0) towards (−6.66, 1.4, −9.8) hits the inner northwest post. This is retained as a positive collision check. The two tree bearings follow the plantings at plan (892, 381) and (915, 436). Tests stop outside the architecture. Terrain, vegetation, actual controls, collision integration and chase camera behaviour remain untested.

## Pigment, light and export

[Drawings](src/patterns.py) describe the [herons](textures/Reedwater.svg), [creeper](textures/Runner.svg), [bracket](textures/Bracket.svg), [collar](textures/Petal.svg), [flower](textures/Open-lily.svg) and [woven fish](textures/Reeds.svg) with original paths. [Paint](src/paint.py) adds irregular chisel strokes, whiskers, fine grain and wear. The strokes are authored procedurally. The [geometry](src/loom.py) directs them along the shafts, boards, tiles, metal facets and the long edges of each stone. [Daylight](src/day.cpp) projects the actual triangles into a sun depth buffer, adds broken pools of light and shifts reflected colour toward the water. The pavement has a separate per-texel shadow pass on the same atlas. Most other light is stored at face corners.

| Export | File size | Draws | Vertices | Triangles | Embedded JPEG | Approx. RGBA8 with mipmaps |
|---|---:|---:|---:|---:|---:|---:|
| [Flight](Reedwater.glb) | 13.04 MB | 7 | 166,669 | 97,634 | 4096² | 85.3 MiB |
| [Skyline](Reedwater-skyline.glb) | 1.31 MB | 1 | 21,232 | 13,302 | 1024² | 5.3 MiB |

Use one at a time. The [skyline](src/skyline.py) simplifies capitals, roof, floor and inner framing and omits the mat. Keep the full mesh for close flight and authoritative clearance. The estimates exclude geometry. No runtime performance claim is made.

Both GLBs have one double-sided KHR_materials_unlit material. Decode the JPEG as sRGB and multiply by linear COLOR_0 before display conversion. The Blender master uses emission with Standard view, exposure zero. Directional lighting is fixed in object space. The [export step](src/exporter.py) batches copies and converts emission to unlit. If exporting manual changes, preserve this conversion and vertex colours.

The Khronos validator returned zero errors and warnings for [flight](Reedwater-validator.json) and [skyline](Reedwater-skyline-validator.json). Compare [Blender](views/alone.png), [reimported flight](views/alone-glb.png) and [reimported skyline](views/alone-skyline.png). [Pixel checks](appearance.json) compare full-resolution RGB in the isolated camera, bracket and south opening against the reimport. Each has mean absolute channel error below 0.01 on a 0–255 scale.

## Evidence and interpretation

- **Chola palace construction.** The Tamil Nadu [Department of Archaeology account of Maligaimedu](https://www.tnarch.gov.in/gangaikondacholapuram) reports granite bases, flat tiles and celadon fragments. It suggests polished wooden pillars. These guided the material choices. The department records a 2 m spacing in the excavated palace. I widened the bays here for flight.
- **Plan and massing.** [Thanjavur ground plan, printed page 87, IGNCA scan](https://ignca.gov.in/Asi_data/73821.pdf#page=80) shows a separate pavilion D on the axis. [Study page](../refs/thanjavur.png). [Darasuram at night](https://commons.wikimedia.org/wiki/File:Darasuram,_Airavatesvara_Temple,_Mandapa_at_night,_India.jpg) informed the broad seats above narrower supports. [Photo](../refs/darasuram.jpg) by Vyacheslav Argenberg, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as embedded in the second project board. These are temple precedents. No measured plan of this hypothetical garden building is claimed.
- **Regional comparisons.** The [Kalkulam water mandapa](https://www.kanyakumarians.com/neelakandeswarar-temple-kalkulam) suggested the rhythm of the open perimeter. [Photograph](../refs/kalkulam.jpg) marked Limelight Photography, via Kanyakumarians. The [Padmanabhapuram corridor](https://www.endlessexplorer.in/post/padmanabhapuram-palace-india-s-largest-wooden-palace) suggested the exposed rafters and warm tile undersides. [Photo](../refs/corridor.jpg) by Dev Anand Paul. These comparisons have later building histories.
- **Painting.** The [first board](../../../Chola-water-gardens.html) suggested a low camera, Thanjavur red grounds and fine outlines. The [second board](../../../Chola-water-gardens-02.html) suggested organising the shadows as a canopy. The [map detail](../refs/plan.png) guides the outline. The [SIGGRAPH production description of light-responsive brushwork in The Wild Robot](https://s2025.conference-schedule.org/presentation/?id=gensub_241&sess=sess172) suggested placing the sharpest strokes in response to large light shapes. Its subject is character look development. I adapted that principle to painted timber. [Chris Sanders on painted environments](https://www.motionpictures.org/2024/10/the-wild-robot-writer-director-chris-sanders-on-kindness-as-a-survival-skill/) informed the studio sweep. [Lotus Court](../../chola-temple/pigment/README.md) and [Kadali](../../pink-tree/README.md) informed colour handling, brush scale and close inspection.
- The post arrangement, swept profile, copper bud, bells, fish, herons, inlay, bracket design and intimate setting are inventions. All reference images are for local study only. Both GLBs and the studio use original geometry and paint.

## Rebuild

Run `./rebuild.sh` here using Blender 5.3, uv, Node and npm, a C++17 compiler and FFmpeg with libx264. The script uses the macOS Blender paths by default. Override BLENDER and BLENDER_PYTHON if needed. [Rebuild](rebuild.sh) pins generation dependencies and writes caches to the ignored work directory. Save manual edits separately before regeneration. Generation replaces the blend, drawing sheets, exports, stills, checks and flight. The original was built through isolated, factory-startup Blender processes launched with Blender MCP. No running scene is needed to regenerate it.
