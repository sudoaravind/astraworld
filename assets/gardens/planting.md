# Planting for the Chola Water Gardens

Open the [browser map](http://localhost:8080/) with `make run` at the project root. Press M for the survey view. Use the flight view to judge forms. The camera trails the bird by roughly a quarter of a metre.

## Editing a planting

[Groves](../../web/gardens/groves.mjs) assembles the planting, stones and water. Each site uses a point in the [map painting](../../Chola-water-gardens-map.png). One pixel measures 0.3 metres. In a planting point `[u, h, v]`, u goes east in pixels, v goes south in pixels and h measures metres above the water. Sample the relief at `height(west(u),north(v))` to anchor a new stem.

| Area | Editable source |
| --- | --- |
| Western forest and spring | [Forest](../../web/gardens/forest.mjs), [banyan](../../web/gardens/banyan.mjs), [spring](../../web/gardens/spring.mjs) |
| Queen’s Garden | [Flowering trees](../../web/gardens/flowering.mjs), [shrub beds](../../web/gardens/parterres.mjs), [pond edge](../../web/gardens/pond.mjs), [island shore](../../web/gardens/islet.mjs) |
| Water and shade | [Lotus](../../web/gardens/lotus.mjs), [ripples and floating petals](../../web/gardens/ripples.mjs), [cascades](../../web/gardens/cascades.mjs), [palms](../../web/gardens/palms.mjs) |
| Flowering banks and village doors | [Orchids, jasmine and ixora](../../web/gardens/blossoms.mjs), [kolams and leaf litter](../../web/gardens/paths.mjs), [brass lamps](../../web/gardens/lamps.mjs) |
| North and east | [Lake](../../web/gardens/lakeside.mjs), [orchards](../../web/gardens/orchards.mjs), [hedges](../../web/gardens/hedges.mjs) |
| Lawns and paths | [Meadow](../../web/gardens/meadow.mjs), [granite chips](../../web/gardens/rubble.mjs), [grass texture source](turf.mjs) |
| River and terraces | [Riverbanks](../../web/gardens/riverbanks.mjs), [mangroves](../../web/gardens/delta.mjs), [rice](../../web/gardens/paddies.mjs) |

The [Kadali source](../pink-tree/README.md) supplies the original Gouache and Sprays atlases inside the browser GLB. Keep the names when re-exporting. [Brushwork](../../web/gardens/brush.mjs) builds curved surfaces with cutout pigment, folded blades, cupped flowers and rice. [Wood](../../web/gardens/wood.mjs) carries a tapered cross-section around bends. The [renderer](../../web/gardens/world.js) uses two-sided WebGL materials, a static shadow pass and mirrored water. The bird position controls detail in both views. Thin painted surfaces can still look flat when seen edge-on.

The static planting contributes 148 mesh batches and 1,157,500 triangles before frustum culling, measured by traversing the output of `groves()` and counting indexed and unindexed triangles. This excludes terrain, glTF files, moving surface marks and streamed detail. Broad colour masses contract while individual shoots open from 54 to 27 m away. Rice uses 36 to 18 m. Both prefetch up to 12 m before the transition. Returning to the same bed restores the same plants. Opening the survey hides their fine geometry.

## The meadow

[Fly at wing height](http://localhost:8080/?start=meadow) or [compare the two flight angles](views/meadow.html). The camera starts on the eastern bank at plan (957, 577), altitude 1.44 m and heading −0.22 radians. Also see the [earlier sparse planting](views/meadow-sparse.png), [fallen petals](views/meadow-petals.png), [trail stones](views/granite-grass.png) and [rice undergrowth](views/rice-grass.png).

The grass occupies a continuous field. The [tile generator](turf.mjs) draws 19,200 overlapping, folded strokes across a periodic square. From the repository root, run `node assets/gardens/turf.mjs` with the garden dependencies installed to regenerate [turf.webp](../../web/gardens/turf.webp). The ground shader layers it at two angles and scales, sharing a mask with the meshes. The paint stays in place in flight. It carries the grass between the blades, with shorter ground cover among dry rice rows.

Each 10 cm square on an open lawn has one instance containing five separate curved blades. This gives 500 blades per square metre at full detail. The placement grid extends through 9 m streaming boundaries. Height, pigment and lean vary in broad swaths. Sparse seed heads rise above the weave. The tall layer starts to open at 48 m, the regular blades at 32 m and the finest at 25 m. Each grows from the same foot in the main and reflected views. The grass receives lighting from the sun map. A moving texture snapped to whole cells paints soft ground contact at stones and tall tufts. Individual blades do not cast dynamic shadows.

[Meadow tests](../../tests/meadow.test.mjs) check the shared mask, all 16,200 samples across two adjacent tiles, the water exclusion, flattened grass under litter, repeat visits, survey visibility, disposal and early loading. The vendor entry exposes Three.js instanced buffer types. Rebuild it with the command in the root README if changing exports.

## The pool fig and the waterline

Fly to [the banyan](http://localhost:8080/?start=banyan), [the jasmine](http://localhost:8080/?start=jasmine) or [the lotus pool](http://localhost:8080/?start=pond). Press R to return to the chosen starting point. The default starting point is unchanged.

The visual guide is the water-level clearing in [the second moodboard](../../Chola-water-gardens-02.html), credited there to *The Wild Robot*. Its sweeping grasses, small groups of pads, broken highlights and cool background informed the pool. The old tree and waterfall studies on the same board informed the vaulted silhouette and narrow light along the root. The riverbank photograph on [the first board](../../Chola-water-gardens.html) informed the framing of the channel. These are references only. The artwork is original.

[Aal.blend](banyan/Aal.blend) and [aal.glb](../../web/models/aal.glb) contain the fused wood of the western banyan. The 74,500 triangles use a single 3072 px baked sRGB bark atlas. The GLB uses KHR_materials_unlit and metres, with Y up and the pivot on the bank at plan (160, 490). Place it with a half turn around Y. [Banyan](../../web/gardens/banyan.mjs) adds the crown, aerial roots, ferns and figs. The large tree and oversized cupped flowers are deliberate exaggerations for the flight camera. The real geometry and contact shadows remain in place in the water reflection.

Run [rebuild.sh](banyan/rebuild.sh) to generate the wood in background Blender 5.3 with uv. Set BLENDER and BLENDER_PYTHON to use other installation paths. Adjust the guides in [heart.py](banyan/heart.py) for changes to the silhouette. [Light](banyan/light.py) paints the wood in world space. The optional argument `paint` reuses an existing sculpt cache. Regenerating replaces the Blender source and GLB, so preserve any manual sculpt revisions separately.

[Water](../../web/water.js) softens reflections in the two sheltered pools and the lotus lake. [Lotus](../../web/gardens/lotus.mjs) follows the height field to build short stands of sedge, with openings for the stream and waterfall. The near foliage uses original painted cutouts, so individual surfaces can still read thin when seen along the edge.

## Flight checks

Start at the [waterfall](http://localhost:8080/?start=falls), [Lotus Lake](http://localhost:8080/?start=lake) or [rice fields](http://localhost:8080/?start=rice) to check the detail from a low approach. Press **H** for a clear view. Press **T** in Free Flight to change the light. At night, look for the reflections of the brass lamps along the temple steps. The fallen petals at each pool use the colour and location of the open blooms. Their ripples sit outside the mirrored scene so they appear only once on the water.

[Compare the original and revised views](views/compare.html) or open the [overhead map](views/map.png). The screen captures use the browser renderer. The bird’s wing position changes between frames.

Run `make test` from the project root. [Planting tests](../../tests/planting.test.mjs) check mesh data, returning to a bed after streaming, map visibility, disposal and the two measured gaps in the surrounding planting at Kadali. [Banyan tests](../../tests/banyan.test.mjs) load the exported collision mesh and check a 0.75 m radius along 38 m of the root arch and stream.

For comparison views, use these plan positions in the browser flight camera. Heading is in radians clockwise from north, altitude in metres above water.

| View | u | v | Altitude | Heading |
| --- | ---: | ---: | ---: | ---: |
| Jasmine walk | 590 | 491 | 4.4 | −0.58 |
| Flowering canopy | 646 | 382 | 12.6 | 0.94 |
| Lotus pool | 842 | 628 | 4.1 | 0.98 |
| Island fall | 753 | 550 | 2.2 | −0.04 |
| Banyan roots | 289 | 604 | 3 | −0.98 |
| Fig from the pool | 300 | 618 | 6.3 | −0.8 |
| Pond looking west | 875 | 588 | 2.7 | −1.3 |
| Rice terrace | 284 | 826 | 1.9 | 1.0 |
