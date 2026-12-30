# Pip’s windowsill

Open `workshop.blend` in Blender 5.3. The first five collections contain 18 editable pieces. Collection 06 shows the existing cottage in muted colours for alignment. Its guides stay out of the GLB.

The origin is the centre of the basket lining. One unit is one metre. Game `(x, y, z)` maps to Blender `(x, -z, y)`. The shelf top is at Blender Z −0.153 m. Keep the front right clear for the severed wire in scene 14.

Paint the active `Color` attribute in flat vertex colour view. After saving manual edits, run this from the repository root to refresh `web/models/sets/workshop.glb`.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python assets/story/sets/workshop/rebuild.py -- --export-only
```

Omit `-- --export-only` to regenerate **both files** from the script, overwriting manual edits. The exporter joins copies in memory, preserving the editable source. The two Y-up meshes use baked linear `COLOR_0` and the default white tint.

Check the little stitched repair (`S1_Mending`) during the whistle lesson. It belongs to the basket the gardener gave the wrens and disappears on Pip’s return. The seed dish rests on a scrap with the two saffron lines from her bandage.
