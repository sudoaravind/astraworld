# Egret Hall · Southern river market

[Open the render gallery](gallery.html) · [Fly through the imported GLB](renders/passage.mp4) · [Editable study](Egret.blend) · [Flight GLB](exports/Egret.glb) · [Skyline GLB](exports/Egret-skyline.glb)

**Standalone review.** The market has seven roofed buildings, six cloth booths and one wharf assembly. No map placement or game changes have been made. The [studio view](renders/wharf.png) uses the planned spacing so that the passage, merchandise, gaps and pier approaches can be judged together. Hide **STUDY** to remove the floor, pool, painted horizon and foliage. The cameras are separate. F12 renders the wharf. The film follows the last part of the first measured route from the north threshold, using the imported flight GLB plus the studio collection. All stills are model renders.

## Reading the street

Coming off the south bridge, a bird turns east, crosses the shade of the hall and sees the landing between a red roof and a cream one. Two lamps flank the opening. Follow the egret's gaze down to a fish in dark blue water. There is a second version of the bird folded over a trade cloth. Three cargo jars stand just to one side of the way out. The route drops over the edge of the quay.

The [first board](../../../Chola-water-gardens.html) suggested the abrupt change from a dark frame to bright water, warm iron red outlines and lateral slits of light. The [second board](../../../Chola-water-gardens-02.html) informed the staggered blue silhouettes, broken highlights and low roof over the steps. The [painting](../../../Chola-water-gardens-map.png) and [plan](../../../Chola-water-gardens-map.html) locate the market. The painted [Lotus Court gallery](../../chola-temple/pigment/gallery.html), [flight captures](../../chola-temple/map/gallery.html) and [Kadali](../../pink-tree/README.md) guided shadow colour, mark direction and the change of scale between the skyline and the nearest joint.

## Evidence and interpretation

* **Imperial Chola evidence.** The [Tamil Nadu Department of Archaeology report on Gangaikondacholapuram](https://www.tnarch.gov.in/gangaikondacholapuram) records flat tiles, brick, granite bases, probable timber uprights and imported celadon and porcelain at Maligaimedu. Those are palace finds. I used the materials and a few prized green bowls. No excavated market elevation is asserted here.
* **Trade.** The [e-PG Pathshala study of Chola commerce, p. 7](https://epgp.inflibnet.ac.in/epgpdata/uploads/epgp_content/S000829IC/P001687/M024945/ET/1510563797P12-M19-Cholas-TradeandCommerce-ET.pdf#page=7) discusses merchant settlements, weavers and oil dealers. [Pondicherry University, History of South India, p. 28](https://dde.pondiuni.edu.in/files/StudyMaterials/UG/BA-History/3year/BAHS1935HistoryofSouthIndia650-1565CE.pdf#page=28) includes pepper, areca, cotton and oil among traded goods. These informed the different trades and the small number of goods on each counter.
* **Earlier waterfront comparison.** The [Kaveripoompattinam excavation account, p. 6](https://www.tnarch.gov.in/Library%20BOOk%20PDF/Kaveripoompattinam.pdf#page=6) relates wooden wharf posts at Kilaiyur to the literary account of tying up boats carrying paddy. The timber superstructure, three fingers and stone stair are an interpretation of the project brief. The report does not date this design.
* **Later regional comparisons.** [Vijayalaxmi and Arathy, Built Heritage, figs. 13–14](https://built-heritage.springeropen.com/track/pdf/10.1186/s43238-022-00050-4#page=11) supplied a measured house plan and section in Kanchipuram. The thinnai, aligned openings, threshold kolam and timber under the tiles inform the public side of the shops. [The Tamil Nadu grain storage survey](https://nopr.niscpr.res.in/handle/123456789/3944) informed small earthen paanai and the distinction between display and larger stores. Plaited baskets here serve as measures and open display.
* **Photographs.** [Koshy Koshy, Chettinad Mansion Kanadukathan](https://commons.wikimedia.org/wiki/File:Chettinad_Mansion_Kanadukathan.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), [original photo](refs/kanadukathan.jpg), informed the repeated carved beam ends. The [Kayamkulam pond photograph](refs/board_1.webp) from the first board, [via Yappe](https://yappe.in/kerala/kayamkulam/temple-pond/853128), suggested the stair descending into shade. Individual photographer unconfirmed. Both photographs are later comparisons.
* **Process.** [Alexander Maznev's Last Days of Warmth breakdown for 80 Level](https://80.lv/articles/breakdown-making-3d-landscape-look-like-painting) informed grouping knots, broad wood strokes and smaller edge accents. The [hand-painted food breakdown](https://80.lv/articles/the-craft-of-hand-painted-food-for-games) informed fixed highlights and coloured shadows on small objects.
* **Designed here.** The egret, floral bands, clay patterns, vent shapes, turned capitals, scale, hanging lamps, shop assignments, screens and sail rigging are original designs. The booths have stitched cotton-like covers in madder, cream and saffron hues. These colours describe the palette, without specifying actual dye chemistry. All surface art comes from authored curves and seeded brush routines. No reference pixels occur in the model.

## Coordinates and modules

The studio origin is the middle of the long quay at **water level**, corresponding to plan (938, 938). One unit is one metre. Blender uses X east, −Y south, Z up. GLB uses X east, Y up, Z south. Each of 14 independently selectable mesh nodes has a translation from that origin. Roof angles are already in their GLB vertex positions. Objects grouped by collection in Blender use local axes, so they can be edited in the building's own frame.

For a future approved placement only, the entire asset would turn by π around world Y with origin **(−51, 0, −127.8)**. For a plan anchor (u,v) and height h, the local translation is (0.3(u−938), h, 0.3(v−938)). Positive plan angle rotates east toward south. Avoid applying the plan angles a second time. World X is west and world Z north. Dimensions below are nominal eaves in metres. The end caps, finials and rafter tips project slightly. Heights are relative to the 1.20 m shop datum. Posts and foundation skirts go below grade.

| Module and render | Plan centre | Width × depth | Plan rad | Eave / highest point |
|---|---|---|---:|---:|
| [01 Paddy store](renders/unit-01.png) | 790, 922 | 10.2 × 6.3 | 0.29 | 3.18 / 5.63 |
| [02 Egret Hall](renders/unit-02.png) | 873, 859 | 29.4 × 9.6 | −0.07 | 3.44 / 6.90 |
| [03 Cotton merchant](renders/unit-03.png) | 956, 850 | 13.8 × 6.9 | 0.24 | 3.70 / 6.34 |
| [04 Celadon shop](renders/unit-04.png) | 1028, 828 | 12.0 × 7.8 | 0.40 | 2.92 / 5.83 |
| [05 Pepper merchant](renders/unit-05.png) | 1073, 854 | 14.7 × 8.4 | 0.66 | 3.18 / 6.28 |
| [06 Oil merchant](renders/unit-06.png) | 1110, 883 | 10.5 × 7.5 | 0.19 | 3.44 / 6.26 |
| [07 Chandlery](renders/unit-07.png) | 1150, 902 | 14.1 × 7.8 | −0.13 | 4.38 / 7.29 |

The last two nominal roof rectangles overlap by 0.31 m in plan. A 0.68 m increase in the chandlery's eave height keeps both footprints and rotations intact and separates the two roofs. The selling floors are 0.36 m above the market. The shop backs are closed storage volumes. The arcade and cross-passage are open.

| Booth and render | Centre | Cloth |
|---|---|---|
| [08 Panai jars](renders/unit-08.png) | 842, 908 | Iron red |
| [09 Rice and measures](renders/unit-09.png) | 874, 900 | Cream |
| [10 Folded cloth](renders/unit-10.png) | 906, 908 | Saffron |
| [11 Betel and fruit](renders/unit-11.png) | 938, 900 | Iron red |
| [12 Bowls](renders/unit-12.png) | 970, 908 | Cream |
| [13 Oil and grain](renders/unit-13.png) | 1002, 900 | Saffron |

Each awning runs from −4.2 to +4.2 m east and −3.0 to +2.7 m south of its anchor, zero rotation. The fabric falls from about 4.43 to 3.78 m above water before the catenary-like dips and hems. Adjacent fabric envelopes leave 1.20 m laterally.

[14 Wharf](renders/unit-14.png) has a 75.90 × 4.20 m timber deck at 1.33 m, deeper bearers below, piles to −0.47 m and post heads at about 1.73 m. The three planned fingers are centred at (903,959), (973,947) and (1049,943). Nominal extents are 5.10 × 10.80 m, 4.50 × 10.20 m and 4.80 × 11.10 m. The overlapping roots share the quay surface up to v=945. The second and third fingers continue inland of the quay's north edge by 0.30 and 1.95 m respectively. The tips reach v=977, 964 and 961.5. The separate granite stair starts at u=937.5 between the first two fingers. Ten courses descend 0.157 m each, with the bottom below water. No boat or bridge geometry.

## Paint and performance

| Version | GLB | Triangles | Vertices | Atlas | RGBA8 + mipmaps |
|---|---:|---:|---:|---|---:|
| [Flight](exports/Egret.glb) | 21.53 MB | 234,467 | 451,029 | 4096 × 4096 | 85.3 MiB |
| [Skyline](exports/Egret-skyline.glb) | 1.43 MB | 14,193 | 30,083 | 1024 × 1024 | 5.3 MiB |

One two-sided KHR_materials_unlit material and 14 primitives per file. Decode the embedded JPEG as sRGB, multiply by linear normalized 16-bit COLOR_0 and convert once for display. In Blender use the Standard view transform with exposure zero. The glTF batches omit normals. Sun, skylight, water staining and painted bounce are static. Both versions have an embedded atlas. The flat JPEGs alongside them are convenient editing copies. Texture budgets exclude geometry and runtime overhead. Load one level at a time. The skyline model drops most goods, joinery, folds and individually stepped edges. It is for distance, with no benchmark in the game. Use the close version for collision. No rig, physics or game logic is included.

[Paint](src/paint.py) builds tile, timber, basket, textile, ceramic and mural plates. [Daylight](src/day.cpp) projects the actual mesh toward a sun and seven sky directions. Floors, counters, wall faces and the deck receive dedicated shadow patches. The remaining surfaces use per-corner colour over reusable paintings. Grain follows members, reed strips alternate over and under, and ceramic borders wrap the lathe. The up-close trade between memory and resolution is most visible on the planks and smaller wrapped cords. The cloth can shimmer when viewed edge-on. The atlas includes the studio floor's paint patches, though its geometry is excluded.

## Checks

The flight mesh spans 121.49 m east–west and 50.72 m north–south, from −0.47 m to 8.492 m above water. [Near](exports/Egret.json) and [far](exports/Egret-skyline.json) manifests list each local bounding box, translation inputs and mesh counts. Both packed Blender files were reopened, followed by fresh empty-file GLB imports. The [flight validator](exports/Egret-validator.json) and [skyline validator](exports/Egret-skyline-validator.json) found zero errors and warnings. A triangle overlap test found no intersections between any two distinct modules. Internal joinery intersects intentionally. The [unlit comparison](exports/appearance.json) measured less than 0.11 mean absolute levels per channel on a 0–255 scale in the two isolated proof pairs.

[Flight routes](exports/Egret-checks.json) and [skyline routes](exports/Egret-skyline-checks.json) give exact XYZ polylines. The nearest-triangle check samples at intervals no longer than 4 cm, subtracts half the interval and rounds the radius down to millimetres. The following are conservative clear radii for the flight mesh alone.

| Path | Clear radius |
|---|---:|
| From the bridge landing through the hall, first gap and quay | 0.853 m |
| Along the hall veranda | 0.653 m |
| Over the landing steps | 0.741 m |
| Between timber fingers, climbing in time for the deck | 1.270 m |
| Across all five individual high cloth-gap tests | ≥0.580 m |

These are clearances to this market's geometry only. The bridge, game terrain, trees, neighbours, flight floor, camera follow and game collision are outside this study. The first path begins at the bridge's plan endpoint without instantiating a bridge.

## Reopen or reproduce

Open [Egret.blend](Egret.blend) or [Egret-skyline.blend](Egret-skyline.blend) directly. All required images are packed. Edit timber and vessel profiles in [form](src/form.py), [goods](src/goods.py), [houses](src/houses.py), [vents](src/vents.py) and [quay](src/quay.py). [Build](src/build.py) constructs the scene, [export](src/export.py) writes batches from the same painted faces, and [check](src/check.py) independently imports and measures them. Source regeneration replaces the generated blends, renders, GLBs and gallery. Save manual edits separately. The procedural exporter reads generated faces, so it will not pick up hand edits made directly in the blend.

From this directory run `./rebuild.sh` with Blender 5.3, its bundled Python and NumPy, uv, a C++17 compiler, Node, npm and FFmpeg with libx264. Set BLENDER and BLENDER_PYTHON to override the default macOS paths in [env.sh](env.sh). The script installs the pinned Pillow and validator in the local cache. It launches background factory sessions only. The original sessions were launched through Blender MCP from this folder. [Studio](src/studio.py) holds the camera list. [Stage](src/stage.py) makes the isolated set.
