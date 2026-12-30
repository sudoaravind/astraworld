# Lotus Court on the east bank

[Fly from the tank](http://localhost:8080/?start=temple) · [Compare in-game detail](close/index.html) · [Compare the map and Blender](gallery.html) · [Model, sources and painting process](../pigment/README.md)

Run the main game as described in the [project README](../../../README.md). The normal start remains in Banyan Grove. The temple link opens the same map facing north across the lotuses. Use W to fly and Space to rise to about 4.1 m. Steer around Nandi, then line up with the open aisle between the lamps. M shows the location on the overhead map. R resets to the chosen start.

## Placement and lighting

The GLB origin lies on the paving at plan coordinates (1349, 419), or (−174.3, 1.0625, 27.9) m in the game. A half turn around Y points the entrance south toward the stepped tank. The central opening between the southern cloisters is wide enough to read the silhouette at water level. The paving is 1.0625 m above water and six steps descend into the tank.

The flight and skyline exports are byte-for-byte copies of the [painted models](../pigment/README.md#renderer-and-checks). The game multiplies the sRGB texture decoded to linear light by the vertex pigments, adds the same distance veil as the Blender study and encodes for display once. The sun and shade on the masonry were painted in Blender's coordinate system and stay fixed. The temple casts a static shadow using the skyline geometry.

The planting follows the map's real banks. [garden.py](garden.py) reuses the original palm, leaf, lotus and banyan brushes and exports the painted cloud layer from the packed Blender file. The real-time sky blends back into the estuary beyond the court. Reflections use a second camera and animated water. The plants, steps, flagstones, horizon and reflections differ from the studio set.

## Loading and checks

The [level switch](../../../web/gardens/temple.mjs) requests the 63.43 MB close model inside 295 m or when you open the overhead map. The temple link preloads it. The detailed court appears in the map and within 245 m in flight. It stays visible out to 260 m on departure. [Balanced mode](http://localhost:8080/?start=temple&quality=balanced) loads inside 225 m, uses 155 m and 170 m for the switch, and retains the 1.94 MB skyline for the map. The skyline also covers loading and failed requests. Both modes keep the detailed mesh in memory for collision once loaded. Its 8192² texture can use about 341 MiB with mipmaps.

For close passes, [the stone shader](../../../web/gardens/lotus-paint.mjs) borrows the 2048² dry brush swatch already in the temple atlas. It samples the strokes at three scales fixed to the stone, softens enlarged lighting texels and fades the extra paint out between 2.5 and 10 m from the camera. Fine artwork such as the dancer keeps its original detail. This extra layer is specific to the game. The Blender file and GLB retain the baked light and colour. The default game uses the full display resolution for both the scene and the reflection. This costs extra GPU time and memory. The comparison was tested in desktop Chrome.

Run `make temple` from the project root to refresh the game files, then `make test`. Changes to terrain also need `make gardens`. To regenerate the planting and sky from this folder, use a background Blender 5.3 process before copying the files.

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python garden.py
```

[The capture script](capture.mjs) records the normal HUD and overhead map first. For the hall flight shot it places the bird in the aisle. For the six paired views it steps the game renderer manually, hides the bird, and uses the original lens, eye and target. All map geometry, shaders and water remain active. No Blender frame is used inside the game.

To refresh the images, start the local game separately. Run the following here with Chrome and Node installed. The test dependency lives in the ignored working folder.

```sh
npm install --prefix ../.work --no-save playwright-core@1.66.1
PLAYWRIGHT="$PWD/../.work/node_modules/playwright-core/index.mjs" node capture.mjs
```
