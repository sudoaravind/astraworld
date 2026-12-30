# Lotus Court · Pigment

[Gallery and close comparisons](gallery.html) · [Blender master](Lotus%20Court%20-%20Pigment.blend) · [Flight model](temple-paint.glb) · [Distant model](temple-paint-far.glb)

The tank is south of the temple, along +Z. The bird approaches between two lamps, flies around Nandi, and climbs through the open, pillared mandapa. Turn back from the closed doors and the court is a slit of daylight. In Blender use F12 for the view across the water. Switch to the **mural**, **foot** and **cheek** cameras for the closest studies. The [gallery](gallery.html) has matching views of the earlier paint for comparison.

## From references to the design

- The opening water-level image from *Flow* in the [first board](../../../Chola-water-gardens.html) guided the low camera, a dark overhang above the eye, and the thin gold reflection. The Thanjavur painted figures informed the iron red ground, emphatic line around the eye and small gold accents.
- The blue ridges in *Puss in Boots: The Last Wish*, the grouped greens and slashes of light in *The Wild Robot*, and the view from the boat towards the arches in *Flow* in the [second board](../../../Chola-water-gardens-02.html) guided the separation of near and distant shapes. The [map](../../../Chola-water-gardens-map.html) supplies the bank and orientation. None of these images is used as a texture.
- [Plans, photographs, credits and process references](../README.md#historical-evidence-and-interpretation) document the historical starting points. Thanjavur informed the axial procession and the vimana above the sanctuary. Gangaikondacholapuram inspired the changing slope. Darasuram informed small carvings encountered below the capitals. The south-facing approach, ten terraces, narrowed upper profile, broad octagonal crown, bare court for Nandi, [dancer](dance.svg) and ring of petals behind each [attendant](relief.png) are original interpretations. The building has no entrance gopura.

## Paint

[paint.py](paint.py) reads the original master and makes each occurrence of a pier separately editable. The tower bows inward above its base, then opens out under the crown. A common deformation keeps adjoining parts in register. [light.cpp](light.cpp) projects the stonework from eleven directions to find sun and sky visibility. Broad areas of painted shade, reflected greens, narrow breaks in the canopy and small warm pools near lamps shape the light.

[brush.hpp](brush.hpp) draws curved, tapered marks with companion strokes and split ends. A long edge sets the direction on the smaller stones. Texture space is concentrated on the floor, the pier in the shaft of sunlight and the approach. The bull has distinct strokes flowing around the cheek, carved lid and flank. Cylindrical lamp coordinates keep the cuts running around the bowl and the strokes along the stem. The [original drawing](dance.svg) is rasterized at 1024 × 1925 in [dance.png](dance.png), then weathered and lit during the bake. The aisle mural retains that full resolution. Each paint sample averages four rotated subpixel positions with bilinear interpolation along the eyes and jewellery. The PNG is supplied. If the drawing changes, render the SVG again at its intrinsic size with resvg. The paint is built from authored paths and programmed strokes.

[garden_light.py](garden_light.py) and [sky.hpp](sky.hpp) supply the preview landscape, atmosphere, cameras, water and foliage. Disable **STUDY** for the temple alone. All three Blender images are packed. The GLBs contain the architecture, furnishings, sculpture and offerings. The [east bank integration](../map/README.md) adds the garden, collision and automatic detail switching in the main game.

## Renderer and checks

| Model | File size | Meshes | Triangles | Colour atlas | RGBA8 with mipmaps |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Close](temple-paint.glb) | 63.43 MB | 8 | 528,438 | 8192 × 8192 | ≈341 MiB |
| [Skyline](temple-paint-far.glb) | 1.94 MB | 1 | 14,110 | 2048 × 2048 | ≈21 MiB |

Use one at a time. The last column is the estimated GPU texture allocation if decompressed to four bytes per texel, excluding geometry. Check texture limits before using the close version. There is no game performance measurement yet. The large version trades repeated meshes for unique light and brush placement. The distant version simplifies the tower, sculpture and hall. [Close](proof-tower.png) and [distant](proof-tower-far.png) proof views show the reimported GLBs alone.

Both exports use one double-sided **KHR_materials_unlit** material. Decode the embedded JPEG as sRGB, multiply by linear COLOR_0 and preserve the painted values through display conversion. Blender uses Standard with exposure 0. Sun, shadows and highlights stay fixed as the camera and time of day change. For dynamic lighting the [original edition](../README.md) retains separate PBR materials.

The footprint is centred at ground level in metres, Y up. Width is 31.18 m, depth 61.81 m, height 52.865 m. Blender uses Z up and −Y south. Both GLBs passed the Khronos glTF Validator with no errors or warnings. [check.py](check.py) reopens the master, checks the packed images, imports each export into an empty scene, checks bounds, and tests 18 rays on the [two flight routes](../README.md#flight-through-the-mandapa). All 18 paths cleared each model. These tests sample straight lines. They do not test a swept collision volume. The reimported [mural](proof-mural.png) and [eye](proof-cheek.png) are lit entirely by the exported paint.

## Rebuild

Run sequentially from this folder with Blender 5.3 and a C++17 compiler named `c++`. The build uses Blender's bundled NumPy and OpenImageIO, plus [the original Blender master](../Lotus%20Court.blend), [ornament sheet](../pigments.jpg) and [silhouette](../temple-far.glb). All intermediate files go in `../.work/`. The commands replace the generated Blender file, exports and current views. Save any manual edits separately. The earlier comparison PNGs are retained snapshots.

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --factory-startup --python-exit-code 1 --python paint.py -- far save clean
"$BLENDER" -b --factory-startup --python-exit-code 1 --python paint.py -- save final mural cheek foot cornice relief lantern inside hall nandi threshold reach pond rise tower petals pilgrim crown
"$BLENDER" -b --factory-startup --python-exit-code 1 --python check.py
```
