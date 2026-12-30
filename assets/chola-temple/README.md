# Lotus Court · Astra World

[Painted edition and source](pigment/README.md) · [See the brushwork up close](pigment/gallery.html)

The temple occupies the east bank with the water to its south. Start at the [tank](images/approach.png), pass around [Nandi](images/nandi.png), climb to the porch and turn in the [shadow of the hall](images/hall.png). From a little above the stone floor, the court at the other end is just a slit of light.

[Browse 11 Blender renders](gallery.html) · [Exterior](images/tower.png) · [Nandi's face](images/face.png) · [Sanctuary carving](images/relief.png) · [Overhead](images/plan.png)

## Files and coordinates

- [Lotus Court.blend](Lotus%20Court.blend) is the editable Blender 5.3 master. All three texture images are packed. Press F12 for the exterior view. Disable the **STUDY** collection to isolate the model. It contains the cameras, light, air, court paving, tank steps, water and simple vegetation used to judge scale and reflections. The seven numbered collections contain the export. Shared meshes are linked, so editing one painted pier edits its siblings. Make the mesh single-user for a unique variation.
- [temple.glb](temple.glb) is the close model. [temple-far.glb](temple-far.glb) is a separately built, single-mesh silhouette for the distant skyline. They share the same origin. Choose one at a time. The far version omits most fine work and simplifies the bull, door and stair treads.
- The GLBs use metres, right-handed Y up, +Z south. Blender uses +Z up and −Y south. The origin sits on the ground at the middle of the asset's overall footprint. Width is 31.17 m, depth 61.81 m, height 52.865 m. The 26 m square sanctuary base is centred at X 0, Z −17.576. Nandi faces north from X 0, Z 28.424.
- The Blender preview includes lighting and landscape. The GLBs supply only the architecture, its own paving, sculpture, lamps, flowers and other fittings. Terrain should meet the bases at Y 0. The game still uses its own scene. No map placement, collision, level switching or renderer changes are included.

## Flight through the mandapa

The stone floor is at Y 2.52. Start with the bird at Y 3.04. Pass beside Nandi before joining the main axis. The sanctuary doors stay closed.

| Path in exported coordinates | Start (X, Y, Z) | End (X, Y, Z) |
| --- | --- | --- |
| [South steps to the doors](images/threshold.png) | 0, 3.04, 24.884 | 0, 3.04, −5.226 |
| [Side stairs through the hall](images/crossing.png) | −16.27, 3.04, 4.124 | 16.27, 3.04, 4.124 |

The six rows of six piers leave a cross-aisle at the side stairs. A lower porch adds eight more. [verify.py](verify.py) reimports each GLB, tests the bounds and casts nine rays along each path at three lateral offsets (−0.27, 0, 0.27 m) and three heights (2.98, 3.18, 3.38 m). All 18 rays cleared each export. These are samples along straight paths. A game collision volume still needs its own checks.

## Geometry and shading

| Export | File size | Meshes | Mesh nodes | Stored triangles | Triangles with all instances visible | Materials |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Close | 23.06 MB | 61 | 425 | 148,566 | 528,438 | 9 |
| Distant | 1.49 MB | 1 | 1 | 14,110 | 14,110 | 1 |

Both passed Khronos glTF Validator with zero errors and zero warnings. The close file has informational notices for unused UVs and tangents on some plain materials. Each GLB was also imported into a new Blender process and rendered. Runtime performance has yet to be measured. Batch or instance repeated mesh nodes where the renderer allows. Use the far model only when the carved details are too small to see.

Use glTF 2.0 metallic-roughness shading with sRGB colour, linear tangent-space normals, mipmaps, smooth normals where supplied and a light that casts shadows. The close model embeds a [2304 × 2304 colour atlas](pigments.jpg), [normal atlas](chisel.png) and [384 × 384 dark stone](stone.jpg). The nine materials cover painted stone, two dark stone finishes, deep incisions, bronze, gold, lamp wicks, ivory and vermilion. The wicks use optional KHR_materials_emissive_strength. Supply local light separately for the warm pool at the doors. The distant material uses one 512 × 512 colour texture.

The plates use Cycles, AgX, a low warm sun from the southwest, cool skylight and a thin scattering volume. The interior exposures are raised for the floor-level cameras. The colour and surface marks in the textures are drawn procedurally. Broad directional strokes, small mineral flecks and nested lines around each carved motif share the same palette. No photograph, third-party model or game texture is embedded.

## Historical evidence and interpretation

**Plan.** The [Thanjavur measured ground plan at 1:1000 and vertical section at 1:200](https://ignca.gov.in/Asi_data/73821.pdf#page=80) on printed page 87 separate the sanctuary (A), halls (B and C), Nandi pavilion (D) and entrance gopura (E). The [second site plan](https://ignca.gov.in/Asi_data/11617.pdf#page=22) shows the long approach through the precinct. Both scans are hosted by IGNCA. I followed the sequence and the paired lower wall registers. For the flight map I turned the approach south, shortened the halls, opened the side aisles and left Nandi under the sky. The rest of the precinct and a gateway are outside this study.

**Silhouette.** The vimana rises directly above the sanctuary. Compare [Arunkumar1995's view of the Thanjavur sanctuary](https://commons.wikimedia.org/wiki/File:Brihadishvara_temple_back_view.jpg) with [Vbmindia's view of its gateways](https://commons.wikimedia.org/wiki/File:Brihadisvara_Temple,_Thanjavur,_Tamil_Nadu,_India_%282017%29.jpg). The separate gateway has a long ridged top. Here a square mass resolves into an octagonal crown and one gold kalasha. [UNESCO's description](https://whc.unesco.org/en/list/250/) and photographs by [QiNi](https://commons.wikimedia.org/wiki/File:Gangaikondacholapuram_Temple_4.jpg) and [Lavanya lavie](https://commons.wikimedia.org/wiki/File:Gangaikondacholapuram_view01.jpg) informed the gentler change of slope above the broad base at Gangaikondacholapuram. The ten-tier rhythm, corner shrines, dimensions and precise curve are my synthesis.

**Close work.** The [French Institute of Pondicherry's Darasuram archive](https://www.ifpindia.org/digitaldb/online/darasuram/) and [Uma Srinivasan's photographs of small reliefs](https://umasrinivasan.wordpress.com/2021/07/06/dazzling-darasuram-part-2/) informed the changing pillar sections, recessed figures and small scenes close to the floor. The two poses repeated in 48 niches, painted dancers, elephant bands, lotus coffers and looped flour pattern are original designs. The figures are imagined attendants without specific historical identities.

**Nandi.** [Nittavinoda's Thanjavur profile](https://commons.wikimedia.org/wiki/File:Nandi_Brihadeeswara.jpg) informed the raised chin, compact horns and heavy shoulder hump. [Thamizhpparithi Maari's Darasuram view](https://commons.wikimedia.org/wiki/File:%22A_beauty_of_Nandi_%28Bull%29_in_Airavatesvara_Temple%22.JPG) informed the carved lids, folded front legs and cloth gathered at the chest. The photographs show present-day adornment. The red-edged silk, jasmine, bell and offerings are an interpretation of a cared-for shrine. The Commons photos above are credited at their source pages under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) except Maari's [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) image.

**Light and colour.** The shaded hall and ochre figures in the [first moodboard](../../Chola-water-gardens.html) set the range between the dark stone and amber light. The radial cuts on the wheel, warm night illumination and dense greens in the [second moodboard](../../Chola-water-gardens-02.html) informed the ornament and courtyard contrast. The [painted map](../../Chola-water-gardens-map.html) sets the orientation and the relationship to the tank.

## How it was built

[Bart de Vries's breakdown for 80 Level](https://80.lv/articles/001agt-structural-approach-to-texturing-a-temple) describes planning repeatable trim separately from singular forms. I used a six-by-six atlas for stone courses, borders and framed panels. Projecting eaves, recesses, column profiles, figures and the [crown](images/crown.png) are modelled so the sun can move across them. The miniature shrines and piers share mesh data.

- [atelier.py](atelier.py) builds rings, profile sweeps, turned and stepped shapes, atlas UVs and material nodes. The scripts use design coordinates measured from the sanctuary. Subtract 17.57591 from design Z to obtain exported Z.
- [temple.py](temple.py) assembles the architecture and furnishings. [nandi.py](nandi.py) joins the bull's changing cross-sections into one sculpture using a 23 mm voxel remesh, then smooths and decimates it. Rays cast back against the resulting stone fit the eyelids, jewellery, garland and cloth to the surface.
- [study.py](study.py) and [garden.py](garden.py) supply cameras, light and surroundings. [distant.py](distant.py) builds the lighter geometry independently. [pigments.py](pigments.py) redraws the textures if needed using Pillow 13 and NumPy 2.6. Building from the supplied textures needs only Blender.

### Rebuild and check

Run from this directory in a fresh background process. The first two commands overwrite the generated master and exports. Keep manual Blender edits in a separate copy.

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --python-exit-code 1 --python temple.py -- save
"$BLENDER" -b --factory-startup --python-exit-code 1 --python distant.py
"$BLENDER" -b --factory-startup --python-exit-code 1 --python verify.py -- temple render
"$BLENDER" -b --factory-startup --python-exit-code 1 --python verify.py -- temple-far render
```

To reproduce the gallery without saving over the master, run the following command. Omit `final` for small studies in `.work/`. The verification renders also go there.

```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python temple.py -- final nandi tower approach hall threshold relief crown plan crossing porch face
```
