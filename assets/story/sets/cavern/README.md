# Underground river

Open `Cavern.blend` in Blender 5.3. The wheel relief, carved capitals, wet basalt, mist, hanging roots and both sets of cage fittings are separate meshes. Select a mesh and edit its active `Color` attribute in Vertex Paint. The viewport uses flat vertex colours to match the game.

One unit is a metre. Game coordinates `(x, y, z)` map to Blender `(x, -z, y)`. The river flows toward negative game Z. Keep the walking strip clear between X 1.15 and 3.15. The brass cages at (0, 35) and (−2.9, 19.5) in the XZ plane open toward the river mouth. The geometry in this file dresses the cages. The moving doors, latches, perches, lanterns, water, nets, white lotuses and collision remain in [the game](../../../../web/note/cave-art.mjs).

Save the blend, then run `make sets SETS=cavern` at the repository root. Check scenes 17–20 with `&live=1`. Use `make films SCENES="17 18 19 20"` when the sight lines work. Running the Python builder directly without `--export-only` replaces the editable scene with the original procedural design.
