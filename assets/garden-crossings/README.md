# Queen’s Garden crossings

[Studio gallery](gallery.html) · [12-second flight reel](views/crossings.mp4) · [Dimensions and survey](anchors.json) · [Khronos validation](validation.json)

All three routes are in the [garden map](map/overview.png). The pool, painted forest, floating leaves and cameras stay in the Blender masters. The [first pass](first-pass/gallery.html) is preserved alongside this revision. Only the crossings and their structural landings are in the GLBs.

| Route | Master | Close model | Distance model | Water level | Painted joint | Test report |
| --- | --- | --- | --- | --- | --- | --- |
| West · Kingfisher | [Blend](west.blend) | [GLB](west.glb) | [GLB](west-far.glb) | [Flight](views/west-flight.mp4) | [Post](views/west-joint.png) | [Checks](west-checks.json) |
| East · Lotus | [Blend](east.blend) | [GLB](east.glb) | [GLB](east-far.glb) | [Flight](views/east-flight.mp4) | [Post](views/east-joint.png) | [Checks](east-checks.json) |
| South · Two fish | [Blend](south.blend) | [GLB](south.glb) | [GLB](south-far.glb) | [Flight](views/south-flight.mp4) | [Post](views/south-joint.png) | [Checks](south-checks.json) |

## In the game

Start the game with `make run` at the project root. Follow a flight link and hold W to pass through the middle opening. Toggle M for the overview. The first two image columns use the regular chase camera. The remaining images use fixed cameras in the game.

| Flight link | Start | Approach | Span | Waterline | First bank | Second bank | Post |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [West](http://localhost:8080/?start=bridge) | [Launch](map/west-start.png) | [Flight](map/west-approach.png) | [View](map/west-span.png) | [Under](map/west-under.png) | [A](map/west-landing.png) | [B](map/west-end.png) | [Paint](map/west-joint.png) |
| [East](http://localhost:8080/?start=bridge-east) | [Launch](map/east-start.png) | [Flight](map/east-approach.png) | [View](map/east-span.png) | [Under](map/east-under.png) | [A](map/east-landing.png) | [B](map/east-end.png) | [Paint](map/east-joint.png) |
| [South](http://localhost:8080/?start=bridge-south) | [Launch](map/south-start.png) | [Flight](map/south-approach.png) | [View](map/south-span.png) | [Under](map/south-under.png) | [A](map/south-landing.png) | [B](map/south-end.png) | [Paint](map/south-joint.png) |

The [game loader](../../web/gardens/crossings.mjs) requests the three small models on startup. They cast the static bank shadows and appear in the overhead view. Distance is measured to the nearest point on the line joining the two landings, 3 m above the water. The painted model streams within 78 m, appears within 72 m and stays visible on departure until 78 m. Opening the map preserves that choice for the return to flight. The river reflection follows the flight model. The most detailed available mesh supplies collision even while the map is open.

The loader releases geometry, collision data and the 4K atlas beyond 92 m. Each mipmapped atlas costs about 85 MiB. When a third painted span loads, the next flight update releases an idle one. The west and east landings are over 157 m apart, so their 78 m zones cannot overlap.

Compare the west crossing at 58 m in Chrome [before](map/reach-skyline.png) and [after](map/reach-flight.png). Run `node assets/garden-crossings/map/quality.mjs` against the running game to check the active model, texture and filtering. Run `node --test assets/garden-crossings/map/quality.test.mjs tests/crossings.test.mjs` to check both approaches at each crossing, the map toggle, atlas disposal and clearances.

Run `make crossings` to copy both GLB levels from this folder into the game. If you regenerate [the brush sheet](grain.png), also copy it to [the game asset directory](../../web/models/garden-crossings/grain.png). The shared build copies GLBs only. Run `make test` to check the [placements and flight lanes](../../tests/crossings.test.mjs). To refresh the captures with Chrome and the sunbird viewer’s Playwright dependency installed, run `node assets/garden-crossings/map/capture.mjs` against the running game. Set `GAME_URL` to change the local address. The [capture script](map/capture.mjs) changes frame scheduling only in the test page and uses the production game, geometry, foliage and water.

### Close flight

These captures come from the running game in Chrome at 1200 × 680. The first view follows the bird 0.159 m above the deck as the camera rolls down over its back. The remaining views use the same shader with a fixed camera. Compare the earlier [deck](map/west-wing-before.png), [handrail](map/west-rail-before.png), [threshold](map/west-foot-before.png) and [pier](map/west-post-before.png).

| Crossing | Chase | Plank | Rail | Landing | Underside | Pier | Panel | Tracking |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| West | [Deck](map/west-wing-near.png) | [Edge](map/west-plank-near.png) | [Polish](map/west-rail-near.png) | [Stone](map/west-foot-near.png) | [Beam](map/west-soffit-near.png) | [Post](map/west-post-near.png) | [Paint](map/west-joint-near.png) | [Data](map/west-motion.json) |
| East | [Deck](map/east-wing-near.png) | [Edge](map/east-plank-near.png) | [Polish](map/east-rail-near.png) | [Stone](map/east-foot-near.png) | [Beam](map/east-soffit-near.png) | [Post](map/east-post-near.png) | [Paint](map/east-joint-near.png) | [Data](map/east-motion.json) |
| South | [Deck](map/south-wing-near.png) | [Edge](map/south-plank-near.png) | [Polish](map/south-rail-near.png) | [Stone](map/south-foot-near.png) | [Beam](map/south-soffit-near.png) | [Post](map/south-post-near.png) | [Paint](map/south-joint-near.png) | [Data](map/south-motion.json) |

Run `node assets/garden-crossings/map/wing.mjs west` against the running game, substituting `east` or `south` for the other crossings. The [check](map/wing.mjs) tests a 12-pixel camera slide over a crown board at 0.15, 0.45 and 1 m. It compares a patch tracked along the plank with a stationary screen patch. The reports record mean absolute channel differences on a 0–255 scale. The largest mean difference after registration was below 0.015. This tests paint stability on the deck. It does not measure frame rate.

The [bake](src/pigment.cpp) integrates four rotated samples per texel. It projects the sun at 160 samples per metre and interpolates visibility across four depth comparisons for each light direction. Atlas islands retain three texels of copied edge colour on each side. The exposed deck and rail edges are real bevels. No new geometry or draw calls are required.

The [exporter](src/grain.py) writes a normalized signed 16-bit vector called `_CUT` at each corner. Multiply by eight to decode along-grain metres offset by −4, cross-grain metres, face width, and a material index with a fractional stock identifier. An arched rail carries its grain through successive cuts. Stone receives short angular strokes. Brass and enamel keep a lighter touch. The [brush program](src/grain.cpp) packs the three fields into a single seamless 1024² RGB texture. The two scales of paint in the game resolve about 1,000–3,500 samples per metre. They use mipmaps, anisotropic filtering and a continuous fade, with all extra brushwork gone by 7.5 m. The texture costs 5.33 MiB once in RGBA8 with mipmaps. The GLBs carry the full 4K bake, and the fine overlay is specific to the game. Blender proof renders compare the base bake. The flight reel and earlier studio scenery shots predate the close flight revision.

## The three routes

**West** rises out of deep shade. The two curves on either side of each post echo a fork of the river trees. The shorter one wears green pigment. Follow the [double curve](views/west-under.png) to a [flower boss](views/west-capital.png) under the crosshead. A sharp edge of sunlight crosses the kingfisher post. The two curves repeat at the smaller scale of the rail below the hand.

**East** has short, carved knees, hanging drops under the ends of the beams, a lozenge frieze and groups of three [turned spindles](views/east-walk.png). A lotus on the painted panel opens again as a faceted finial above a vermilion and gold collar. Small lobed brackets spread out along the rail below it. The [granite shoes](views/east-under.png) are taller and lighter than on the west route.

**South** has [straight braces](views/south-profile.png), short caps and extra rail uprights. Pale replacement planks break up the darker worn deck. Crossed turns of coir and a folded red binding sit alongside the [two fish](views/south-detail.png). Turquoise on the lower rail shows through the worn ochre. The fish are a water motif with no claimed heraldic meaning.

## How the reference images changed the work

The [first board](../../Chola-water-gardens.html) uses a very low view through heavy architecture towards a luminous opening. Compare [the first waterline](first-pass/views/west-under.png) with [the new one](views/west-under.png). The gap between the paired knees is the brightest part of the river. Cold reflected colour sits in the shadow overhead.

On the [second board](../../Chola-water-gardens-02.html) the fallen trunk has one thin strip of warm light. The [Kadali study](../pink-tree/views/gate.png) takes the shaded part of a trunk from plum to blue. Both ideas inform the transition across the western rails. The [temple cornice](../chola-temple/pigment/cornice.png) informed the change from a squared cap to a flaring, undercut lip. The [garden](../gardens/views/lotus.png) and [temple seen across the water](../chola-temple/map/reach.png) guided the amount of turquoise, yellow green and warm stone around that red. The mountain profiles are studio scenery.

The [pigment pass](src/lacquer.hpp) mixes separate colours for shade, middle tones, light and glints. Groups of marks follow each piece of timber, with shorter marks running across a worn edge or turning horizontally where the water throws light on a pier. The interruption of a sun patch runs across multiple pieces. Compare the [earlier post](first-pass/views/west-glb-detail.png) with the [current export](views/west-glb-detail.png) at the same camera. The gallery includes this comparison for all three bridges.

## Anchors in metres

Each model has its own local axes. The origin is water level directly below midspan. In Blender +X runs from A to B, +Z is up and −Y is to the right of someone walking from A to B. In glTF +X still points to B, +Y is up and +Z is to the right. Local deck anchors are (−L/2, A deck, 0) and (+L/2, B deck, 0). They are centreline points on the deck surface. The wider post caps overhang the end planes by about 0.31 m. The boards are 4.20 m wide with small edge variations. The total width across projecting fittings is about 5.19 m. Stonework continues to about 0.54 m below water.

| Route | Plan A → B in pixels | L | A soil / B soil | A deck / B deck | Rise | Midpoint deck |
| --- | --- | ---: | --- | --- | ---: | ---: |
| West | (362,399) → (516,410) | 46.3177 | 1.0625 / 1.0625 | 1.1625 / 1.1625 | 4.4 | 5.5625 |
| East | (1031,513) → (1168,505) | 41.1700 | 1.15625 / 1.0000 | 1.25625 / 1.1000 | 3.8 | 4.978125 |
| South | (803,641) → (770,763) | 37.9153 | 1.125 / 1.125 | 1.225 / 1.225 | 3.2 | 4.425 |

The [survey script](src/measure.mjs) reads the [plan](../../web/gardens/plan.mjs), height bytes and the same [triangle interpolation](../../web/gardens/ground.mjs) as the game. Each anchor is 0.10 m above its terrain sample. With t = x/L + 0.5 the deck follows (1−t) A deck + t B deck + 4 rise t (1−t), matching the original layout. Individual boards vary by millimetres. The end blocks descend into the terrain envelope. No soil or extra approach is supplied.

### Map orientation

In a conventional east/south asset frame the route bearing is φ = atan2(Δv, Δu) clockwise from east. A right-handed rotation of −φ about glTF Y aims +X down the span. Add the temple convention’s π turn for the game, then translate to the centre at water level. Scale stays 1. The survey file stores φ, the centre in game X/Z, bank samples across each end and 41 centreline ground heights. Recheck both edges if the terrain changes.

| Route | Centre X,Y,Z | Y rotation, rad | Deck A, game X,Y,Z | Deck B, game X,Y,Z |
| --- | --- | ---: | --- | --- |
| West | (98.70, 0, 32.25) | 3.070285 | (121.8, 1.1625, 33.9) | (75.6, 1.1625, 30.6) |
| East | (−99.45, 0, 0.90) | 3.199921 | (−78.9, 1.25625, −0.3) | (−120, 1.1, 2.1) |
| South | (−5.55, 0, −57) | 1.306626 | (−10.5, 1.225, −38.7) | (−0.6, 1.225, −75.3) |

## Clearance

[Verification](src/verify.py) reopens each saved master, checks both packed images, then loads each GLB into a fresh, empty background scene. The following values come from the close exports. Centre height is the lowest underside hit along the line x = 0 sampled across the width every centimetre. The other columns are conservative sphere radii to the nearest structural triangle along each sampled route, in metres. **Water is separate.** A flight 0.34 m above water also has only 0.34 m below it.

| Route | Centre height | Centre at 1 m | Centre at 0.34 m | Adjacent bays at 1 m, A side / B side | Film route | Above deck |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| West | 4.897 | 3.840 | 4.048 | 2.990 / 2.990 | 1.940 | 0.467 |
| East | 4.312 | 3.299 | 3.500 | 2.694 / 2.627 | 1.664 | 0.470 |
| South | 3.759 | 2.712 | 3.204 | 2.212 / 2.211 | 1.498 | 0.474 |

The straight crossings run from local glTF Z = +8 to −8 m at X = 0 or ±0.2L, sampled every 25 mm. In the JSON, westOfCrown and eastOfCrown refer to the negative and positive local X sides on every route. The over-deck line is 0.525 m above the analytic deck. The film follows an oblique line and looks back towards the pier, 0.315 to 0.525 m above water. The test subtracts half the longest sample spacing from the nearest distance, rounding down to the millimetre. All close and distant routes clear the 0.105 m radius in the project’s obstacle code. These measurements describe the standalone geometry. The game capture checks all three flight starts at full boost, three lanes above each deck and three low paths across each channel against the installed scenery.

## Paint and cost

Open a master and press F12 for the full view. Other useful cameras are **under**, **walk**, **joint** and **capital**. Disable **STUDY** to hide the entire set. The [forest](src/clearing.cpp) was drawn for this study with tapered strokes, then wrapped around the pool on a cylinder as a packed JPEG. The only floating leaves and fallen petals on the pool are in this collection. A few folded petals on the deck are part of the close model. The isolated proof uses a neutral world. Each editable master has separate landing, girder, deck, pier, rail and post meshes. Select linked geometry in Edit Mode to work on individual pieces. Preserve the UV layer **Cut** and the corner colour **Wash**.

| GLB | MB | Triangles | Vertices after UV splits | Draws | JPEG |
| --- | ---: | ---: | ---: | ---: | --- |
| West | 15.29 | 65,386 | 130,874 | 14 | 4096² |
| East | 15.42 | 77,018 | 154,138 | 14 | 4096² |
| South | 15.40 | 68,234 | 136,570 | 14 | 4096² |
| West far | 1.18 | 4,376 | 8,752 | 1 | 1024² |
| East far | 1.30 | 5,736 | 11,472 | 1 | 1024² |
| South far | 1.20 | 3,912 | 7,824 | 1 | 1024² |

Use one version per crossing. A 4096² texture at RGBA8 with mipmaps costs about 85.3 MiB in GPU memory. A 1024² texture costs 5.3 MiB. The distant models simplify the deck into one ribbon and leave out carvings and small fittings. They are intended for the skyline and overhead views. Each export contains one double-sided KHR_materials_unlit material. Decode the base texture as sRGB, multiply by linear COLOR_0, then convert to the display colour space. Blender uses Standard at exposure zero. Light, reflections painted onto stone, and shadows stay attached to the structure. The darkest hidden areas have less texture resolution than the crown paintings. No separate physics meshes or moving parts are included.

The [builder](src/build.py) uses emission for the Blender material and writes the equivalent unlit base colour after glTF export. A manual Blender export needs that conversion too. Matching isolated views in the gallery compare the master to the unmodified reimport. Across the nine comparisons the largest mean absolute channel error is 0.1326 on an 8-bit scale. The film alone allows the imported emission to appear in glossy reflections, since Blender's importer normally shows unlit materials to camera rays only. No geometry, texture or GLB changes are involved.

## Historical basis and interpretation

- **Chola material evidence.** The [Tamil Nadu Department of Archaeology’s Maligaimedu account](https://www.tnarch.gov.in/gangaikondacholapuram) identifies evenly spaced granite bases and interprets the palace columns as probably polished timber. That informed the change from stone to wood. The [department’s survey, p. 12](https://www.tnarch.gov.in/Library%20BOOk%20PDF/The%20Cultural%20Heritage%20of%20Tamilnadu.pdf#page=12) discusses socketed bases. These are palace remains. [Darasuram, French Institute of Pondicherry](https://www.ifpindia.org/digitaldb/online/darasuram/) informed the change of scale from narrow shaft to deep capital.
- **Crossings.** The evidence for medieval Tamil river transport includes ferries and other watercraft, surveyed in [Inland Watercrafts of Medieval Tamil Nadu and their Cultural Contexts](https://tamiluniversity.academia.edu/Departments/Epigraphy_and_Archaeology/Documents?page=2). I found no measured Chola timber bridge matching these sites. [John M. Fritz, The Bridge at Vitthalapuram, EASAA 2005](https://www.ucl.ac.uk/southasianarchaeology/Conference%20Handbook%20Vol%202.pdf#page=57) describes a much later Vijayanagara crossing, proposing an early sixteenth-century date. He records stone groups of three pillars, braces, pegs, clamps and two levels of beams and capitals. He infers a timber deck. I borrowed the rhythm of supports and the layered beam seat. These garden spans use four pairs of posts.
- **Later carpentry.** [Padmanabhapuram Palace](https://whc.unesco.org/en/tentativelists/5897/) and its [southern palace](https://www.padmanabhapurampalace.org/content/view/20) inform the carved wooden brackets and screened light. The spreading wings and suspended ends below the east bridge use the capital photograph below as a visual analogy.
- **Invention.** The map supplies the arch profiles. The curving braces, colours, joinery, turned balusters, bindings, stone foot shapes and all motif drawings are original design decisions for the game. The model uses overlapping joints and has no engineering load assessment.

### Image credits and process

[Hampi photograph](refs/hampi.jpg) by [Rupesh Sarkar](https://commons.wikimedia.org/wiki/File:Ancient_Bridge_of_Hampi_-Rupesh_Sarkar_-_3.jpg) and [Padmanabhapuram capital](refs/capital.jpg) by [Timothy A. Gonsalves](https://commons.wikimedia.org/wiki/File:Wood_Capital_Poomukhamalika_Padmanabhapuram_Mar24_A7C_10105.jpg) are reduced to 960 px for local study under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Neither photo enters a material.

The [first board](../../Chola-water-gardens.html) supplied the low view through shadow, the Darasuram column and the Thanjavur pigment. The [second](../../Chola-water-gardens-02.html) supplied the luminous cuts through fallen branches and the tunnel of Pichavaram roots. The [painting](../../Chola-water-gardens-map.png) and [layout](../../Chola-water-gardens-map.html) guide the three simple silhouettes. [Lotus Court](../chola-temple/pigment/gallery.html) guided the painted shadows and marks that change direction at every joint. [Kadali](../pink-tree/README.md) informed the double curve in the western supports.

[Lorena Da Silva Pinzón’s mountain look development for The Wild Robot](https://lorelaivfx.com/projects/6LNAx0?album_id=13863308) shows a masked base, hand-painted local detail and silhouette changes in geometry. Here the [brush program](src/pigment.cpp) layers grouped strokes over a palette, varies their direction along the grain and projects the model towards the sun and nine sky directions. The panels are original SVG drawings combined with [their frame](src/frame.svg) by [the rasterizer](src/draw.cjs). The collar wings, nail heads, finials and most lashings have their own geometry. No film image or outside art was sampled for colour or used as a texture.

## Rebuilding

Blender 5.3 with bundled NumPy and OpenImageIO, C++17 with libpng, Node.js with npm, and FFmpeg with libx264 are required. Run `./rebuild.sh` here in a copy if you want to preserve manual edits. Set `BLENDER` to override the macOS binary. The script installs the locked rasterizer and validator in the local ignored work folder. It regenerates the shared brush sheet, three masters, six models, proof renders, films and reports sequentially using factory-startup background processes. Each render uses up to three threads. The supplied [anchor snapshot](anchors.json) makes rebuilding independent of the live map. Only run `node src/measure.mjs` to refresh that snapshot from the project.

[Joinery](src/joinery.py) controls the geometry and variants. [Stage](src/stage.py) controls cameras, sky and the reflective pool. [Studio](src/studio.py) accepts one route or all three. For a quick non-delivery study after installing dependencies, use `"$BLENDER" -b --factory-startup -t 3 --python-exit-code 1 -P src/studio.py -- west save under joint`. That leaves the new study in the ignored work folder. The Blender MCP was used only to start private background jobs. All preview and export work took place outside the live session.
