# Queen’s Garden crossings

[Studio gallery](gallery.html) · [12-second flight reel](views/crossings.mp4) · [Dimensions and survey](anchors.json) · [Khronos validation](validation.json)

Three independent sets for design review. The studio pool, atmosphere and cameras stay in the Blender masters. Only the crossings and their structural landings are in the GLBs. No route has been placed or tested on the game map.

| Route | Master | Close model | Distance model | Water level | Painted joint | Test report |
| --- | --- | --- | --- | --- | --- | --- |
| West · Kingfisher | [Blend](west.blend) | [GLB](west.glb) | [GLB](west-far.glb) | [Flight](views/west-flight.mp4) | [Post](views/west-joint.png) | [Checks](west-checks.json) |
| East · Lotus | [Blend](east.blend) | [GLB](east.glb) | [GLB](east-far.glb) | [Flight](views/east-flight.mp4) | [Post](views/east-joint.png) | [Checks](east-checks.json) |
| South · Two fish | [Blend](south.blend) | [GLB](south.glb) | [GLB](south-far.glb) | [Flight](views/south-flight.mp4) | [Post](views/south-joint.png) | [Checks](south-checks.json) |

## The three routes

**West** rises out of deep shade. The two curves on either side of each post echo a fork of the river trees. The shorter one wears green pigment. Follow the [double curve](views/west-under.png) to a [flower boss](views/west-capital.png) under the crosshead. The kingfisher sits high on the handrail in a shaft of sun.

**East** has short, carved knees, hanging drops under the ends of the beams, a lozenge frieze and groups of three [turned spindles](views/east-walk.png). A lotus on the painted panel opens again as a faceted finial. The [granite shoes](views/east-under.png) are taller and lighter than on the west route.

**South** has [straight braces](views/south-profile.png), short caps and extra rail uprights. Pale replacement planks break up the darker worn deck. Crossed turns hold a bound rail alongside the [two fish](views/south-detail.png). The fish are a water motif with no claimed heraldic meaning.

## Anchors in metres

Each model has its own local axes. The origin is water level directly below midspan. In Blender +X runs from A to B, +Z is up and −Y is to the right of someone walking from A to B. In glTF +X still points to B, +Y is up and +Z is to the right. Local deck anchors are (−L/2, A deck, 0) and (+L/2, B deck, 0). They are centreline points on the deck surface. The wider post caps overhang the end planes by about 0.27 m. The boards are 4.20 m wide with small edge variations. The total width across projecting fittings is about 5.17 m. Stonework continues to about 0.54 m below water.

| Route | Plan A → B in pixels | L | A soil / B soil | A deck / B deck | Rise | Midpoint deck |
| --- | --- | ---: | --- | --- | ---: | ---: |
| West | (362,399) → (516,410) | 46.3177 | 1.0625 / 1.0625 | 1.1625 / 1.1625 | 4.4 | 5.5625 |
| East | (1031,513) → (1168,505) | 41.1700 | 1.15625 / 1.0000 | 1.25625 / 1.1000 | 3.8 | 4.978125 |
| South | (803,641) → (770,763) | 37.9153 | 1.125 / 1.125 | 1.225 / 1.225 | 3.2 | 4.425 |

The [survey script](src/measure.mjs) reads the [plan](../../../web/gardens/plan.mjs), height bytes and the same [triangle interpolation](../../../web/gardens/ground.mjs) as the game. Each anchor is 0.10 m above its terrain sample. With t = x/L + 0.5 the deck follows (1−t) A deck + t B deck + 4 rise t (1−t), matching [Arched timber crossings](../../../web/gardens/build.mjs). Individual boards vary by millimetres. The end blocks descend into the terrain envelope. No soil or extra approach is supplied.

### Future orientation only

These coordinates describe the intended fit if approved. In a conventional east/south asset frame the route bearing is φ = atan2(Δv, Δu) clockwise from east. A right-handed rotation of −φ about glTF Y aims +X down the span. Add the temple convention’s π turn for the game, then translate to the centre at water level. Scale stays 1. The survey file stores φ, the centre in game X/Z, bank samples across each end and 41 centreline ground heights. Recheck both edges if the terrain changes.

| Route | Centre X,Y,Z | Y rotation, rad | Future deck A, game X,Y,Z | Future deck B, game X,Y,Z |
| --- | --- | ---: | --- | --- |
| West | (98.70, 0, 32.25) | 3.070285 | (121.8, 1.1625, 33.9) | (75.6, 1.1625, 30.6) |
| East | (−99.45, 0, 0.90) | 3.199921 | (−78.9, 1.25625, −0.3) | (−120, 1.1, 2.1) |
| South | (−5.55, 0, −57) | 1.306626 | (−10.5, 1.225, −38.7) | (−0.6, 1.225, −75.3) |

## Clearance

[Verification](src/verify.py) reopens each saved master, checks both packed images, then loads each GLB into a fresh, empty background scene. The following values come from the close exports. Centre height is the lowest underside hit along the line x = 0 sampled across the width every centimetre. The other columns are conservative sphere radii to the nearest structural triangle along each sampled route, in metres. **Water is separate.** A flight 0.34 m above water also has only 0.34 m below it.

| Route | Centre height | Centre at 1 m | Centre at 0.34 m | Adjacent bays at 1 m, A side / B side | Film route | Above deck |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| West | 4.899 | 3.886 | 4.056 | 3.143 / 3.143 | 1.979 | 0.467 |
| East | 4.314 | 3.301 | 3.500 | 2.696 / 2.630 | 1.666 | 0.471 |
| South | 3.761 | 2.748 | 3.216 | 2.215 / 2.214 | 1.538 | 0.476 |

The straight crossings run from local glTF Z = +8 to −8 m at X = 0 or ±0.2L, sampled every 25 mm. In the JSON, westOfCrown and eastOfCrown refer to the negative and positive local X sides on every route. The over-deck line is 0.525 m above the analytic deck. The film follows an oblique line and looks back towards the pier, 0.315 to 0.525 m above water. The test subtracts half the longest sample spacing from the nearest distance, rounding down to the millimetre. All close and distant routes clear the 0.105 m radius in the project’s obstacle code. This tests the standalone geometry. Terrain intersections, surrounding trees, chase camera behaviour and live performance still need integration testing after approval.

## Paint and cost

Open a master and press F12 for the full view. Other useful cameras are **under**, **walk**, **joint** and **capital**. Disable **STUDY** to hide the water. The environment is a separate packed panorama on the world. The isolated proof uses a neutral world. Each editable master has separate landing, girder, deck, pier, rail and post meshes. Select linked geometry in Edit Mode to work on individual pieces. Preserve the UV layer **Cut** and the corner colour **Wash**.

| GLB | MB | Triangles | Vertices after UV splits | Draws | JPEG |
| --- | ---: | ---: | ---: | ---: | --- |
| West | 12.05 | 55,704 | 111,408 | 14 | 4096² |
| East | 14.22 | 65,416 | 130,832 | 14 | 4096² |
| South | 12.99 | 59,544 | 119,088 | 14 | 4096² |
| West far | 0.86 | 3,928 | 7,856 | 1 | 1024² |
| East far | 1.11 | 5,736 | 11,472 | 1 | 1024² |
| South far | 0.89 | 3,464 | 6,928 | 1 | 1024² |

Use one version per crossing. A 4096² texture at RGBA8 with mipmaps costs about 85.3 MiB in GPU memory. A 1024² texture costs 5.3 MiB. The distant models simplify the deck into one ribbon and leave out carvings and small fittings. They are intended for the skyline and overhead views. Each export contains one double-sided KHR_materials_unlit material. Decode the base texture as sRGB, multiply by linear COLOR_0, then convert to the display colour space. Blender uses Standard at exposure zero. Light, reflections painted onto stone, and shadows stay attached to the structure. The darkest hidden areas have less texture resolution than the crown paintings. No separate physics meshes or moving parts are included.

The [builder](src/build.py) uses emission for the Blender material and writes the equivalent unlit base colour after glTF export. A manual Blender export needs that conversion too. Matching isolated views in the gallery compare the master to the unmodified reimport. Across all three close-ups the mean absolute channel error is below 0.14 on an 8-bit scale. The film alone allows the imported emission to appear in glossy reflections, since Blender's importer normally shows unlit materials to camera rays only. No geometry, texture or GLB changes are involved.

## Historical basis and interpretation

- **Chola material evidence.** The [Tamil Nadu Department of Archaeology’s Maligaimedu account](https://www.tnarch.gov.in/gangaikondacholapuram) identifies evenly spaced granite bases and interprets the palace columns as probably polished timber. That informed the change from stone to wood. The [department’s survey, p. 12](https://www.tnarch.gov.in/Library%20BOOk%20PDF/The%20Cultural%20Heritage%20of%20Tamilnadu.pdf#page=12) discusses socketed bases. These are palace remains. [Darasuram, French Institute of Pondicherry](https://www.ifpindia.org/digitaldb/online/darasuram/) informed the change of scale from narrow shaft to deep capital.
- **Crossings.** The evidence for medieval Tamil river transport includes ferries and other watercraft, surveyed in [Inland Watercrafts of Medieval Tamil Nadu and their Cultural Contexts](https://tamiluniversity.academia.edu/Departments/Epigraphy_and_Archaeology/Documents?page=2). I found no measured Chola timber bridge matching these sites. [John M. Fritz, The Bridge at Vitthalapuram, EASAA 2005](https://www.ucl.ac.uk/southasianarchaeology/Conference%20Handbook%20Vol%202.pdf#page=57) describes a much later Vijayanagara crossing, proposing an early sixteenth-century date. He records stone groups of three pillars, braces, pegs, clamps and two levels of beams and capitals. He infers a timber deck. I borrowed the rhythm of supports and the layered beam seat. These garden spans use four pairs of posts.
- **Later carpentry.** [Padmanabhapuram Palace](https://whc.unesco.org/en/tentativelists/5897/) and its [southern palace](https://www.padmanabhapurampalace.org/content/view/20) inform the carved wooden brackets and screened light. The spreading wings and suspended ends below the east bridge use the capital photograph below as a visual analogy.
- **Invention.** The map supplies the arch profiles. The curving braces, colours, joinery, turned balusters, bindings, stone foot shapes and all motif drawings are original design decisions for the game. The model uses overlapping joints and has no engineering load assessment.

### Image credits and process

[Hampi photograph](refs/hampi.jpg) by [Rupesh Sarkar](https://commons.wikimedia.org/wiki/File:Ancient_Bridge_of_Hampi_-Rupesh_Sarkar_-_3.jpg) and [Padmanabhapuram capital](refs/capital.jpg) by [Timothy A. Gonsalves](https://commons.wikimedia.org/wiki/File:Wood_Capital_Poomukhamalika_Padmanabhapuram_Mar24_A7C_10105.jpg) are reduced to 960 px for local study under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Neither photo enters a material.

The [first board](../../../Chola-water-gardens.html) supplied the low view through shadow, the Darasuram column and the Thanjavur pigment. The [second](../../../Chola-water-gardens-02.html) supplied the luminous cuts through fallen branches and the tunnel of Pichavaram roots. The [painting](../../../Chola-water-gardens-map.png) and [layout](../../../Chola-water-gardens-map.html) guide the three simple silhouettes. [Lotus Court](../../chola-temple/pigment/gallery.html) guided the painted shadows and marks that change direction at every joint. [Kadali](../../pink-tree/README.md) informed the double curve in the western supports.

[Lorena Da Silva Pinzón’s mountain look development for The Wild Robot](https://lorelaivfx.com/projects/6LNAx0?album_id=13863308) shows a masked base, hand-painted local detail and silhouette changes in geometry. Here the [brush program](src/pigment.cpp) layers grouped strokes over a palette, varies their direction along the grain and projects the model towards the sun and nine sky directions. The panels are original SVG drawings combined with [their frame](src/frame.svg) by [the rasterizer](src/draw.cjs). The collar wings, nail heads, finials and most lashings have their own geometry. No film image or outside art was sampled for colour or used as a texture.

## Rebuilding

Blender 5.3 with bundled NumPy and OpenImageIO, C++17, Node.js with npm, and FFmpeg with libx264 are required. Run `./rebuild.sh` here in a copy if you want to preserve manual edits. Set `BLENDER` to override the macOS binary. The script installs the locked rasterizer and validator in the local ignored work folder. It regenerates the three masters, six models, proof renders, films and reports sequentially using factory-startup background processes. Each render uses up to three threads. The supplied [anchor snapshot](anchors.json) makes rebuilding independent of the live map. Only run `node src/measure.mjs` to refresh that snapshot from the project.

[Joinery](src/joinery.py) controls the geometry and variants. [Stage](src/stage.py) controls cameras, sky and the reflective pool. [Studio](src/studio.py) accepts one route or all three. For a quick non-delivery study after installing dependencies, use `"$BLENDER" -b --factory-startup -t 3 --python-exit-code 1 -P src/studio.py -- west save under joint`. That leaves the new study in the ignored work folder. The Blender MCP was used only to start private background jobs. All preview and export work took place outside the live session.
