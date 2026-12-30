# The royal aviary

Open `Aviary.blend` in Blender 5.3. The opening camera isolates the large birdhouse. Turn on the other collections in the Outliner to inspect the gallery, the blinds in 07, the grate in 08 and the river exit in 09. The studio collection contains camera marks and stand-ins for the existing brass ribs, swing and brackets. These stay out of the GLB.

One unit is one metre. Game `(x, y, z)` becomes Blender `(x, -z, y)`. The main cage is centred at game `(0, 2.30, 8.80)`. Keep the opening between the fixed perch and the empty swing clear for the two close-ups. The near bronze catch on the grate supports Pip at `(0.13, 0.135, 4.04)`.

Edit the active `Pigment` corner colours in flat vertex colour view. The shutters and the two views of the large cage use linked meshes. Preserve the object prefixes `Hall_` for shared pieces or `S7_`, `S8_`, `S9_` for a single scene. Run from the project root to publish the saved Blender edits to `web/models/sets/aviary.glb`.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python assets/story/sets/aviary/rebuild.py -- --export-only
```

Omit `-- --export-only` to rebuild **both files**, replacing any hand edits. The static Y-up GLB carries linear `COLOR_0` with white base tint. The game supplies the animated parts and collision geometry.
