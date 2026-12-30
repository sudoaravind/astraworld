# Pip

Run `make run` with Python 3 and open [Pip](http://localhost:8080/). The game is a static WebGL 2 site in [web](web/). All runtime files are local and no build step is required. Use `make test` with Node 22 or newer. To run another checkout alongside this one, use `make run PORT=8081` and open http://localhost:8081/.

## Graphics

Choose **Graphics** on the loading screen or in **Pause**. **Auto** shows the level chosen for this device. It starts phones, touch-first devices, data savers and computers with limited memory or CPU cores on **Low**. Other devices start on **Balanced** or **High**.

- **Low** uses smaller downloads, simpler plants and buildings, and sky reflections. It skips the extra brush pass and caps the 3D view at one sample per CSS pixel and a 720p pixel budget. Menus stay sharp.
- **Balanced** restores the brushwork, close-up scenery and live reflections with a smaller rendering budget than High.
- **High** uses full-resolution reflections and adds extra samples on lower-density displays.

Changing the level during loading reloads immediately. In Pause, choose **Apply & reload**. Free Flight restarts and stories return to their last save. The browser remembers your choice for this site. Choose Auto to go back to device detection.

If the game struggles to start, [open Low directly](http://localhost:8080/?quality=low). Links with `quality=auto`, `quality=low`, `quality=balanced` or `quality=high` override the saved setting for that visit. Every level requires WebGL 2.

## The Third Note

Choose **Begin story** in Free Flight, press **Enter**, or [play The Third Note](http://localhost:8080/?mode=story). Mullai once nursed Pip through a broken wing. Three years later, a bird under the palace finishes their private whistle.

Call with **X**, then hold **Space** to lift Pip’s wing. Fly with **WASD**, rise with **Space** and dive with **Shift**. Hold **B** for a power stroke or **V** to tuck. Drag on the sky on a touchscreen. **Enter** chooses the first action or advances a caption. **P** toggles autoplay, **K** skips the conversation and **Esc** pauses.

Pause a scene and choose **Free Flight from here** to explore its location. The [player guide](docs/The-Third-Note.md) includes routes, checkpoints and rehearsal links. Visit the [window](http://localhost:8080/?mode=free&start=window), [quay](http://localhost:8080/?mode=free&start=quay), [gallery](http://localhost:8080/?mode=free&start=gallery) or [river gate](http://localhost:8080/?mode=free&start=sluice) in Free Flight. Go under the red cloth and turn back toward daylight to fly out.

Read the [script and alternate scenes](docs/The-Third-Note-Script.md) for both endings. Use the [cast guide](docs/Note-Cast.md) to rebuild Mullai B and the other actors or try a new performer. See [Edit the scenery](docs/The-Third-Note.md#edit-the-scenery) for the playable locations. `make films SCENES=1` updates the in-game opening. `make journey` records one continuous flight with chapter markers, captions and sound. The [playtest report](docs/The-Third-Note-Playtest.md) lists checks, review findings and remaining limits.

## The Garden That Let the River Through

Fly as Pip, the sunbird of the Chola Water Gardens. Choose the earlier flood story from Pause to visit Mullai, or [open the flood story directly](http://localhost:8080/?mode=flood). It has its own save and flight guide. The [story outline](STORY.md) and [50-second game reel](assets/story/garden-flight.mp4) include the ending.

Follow the gold marker to the red-leafed twig. Press **Enter** or tap the highlighted action when you get close. At the nest, thread the twig over and under the loops using ↑ and ↓, W and S, or the two buttons. You can also swipe up and down across the nest. Try again at the same loop if you miss.

Press **G** or tap the guide button to line up for a flight. Steer at any time to take over. In **Navigation**, you fly the last stretch across Lotus Lake and circle the first rooftop yourself. Choose **Flight guide · Full** in Pause for automatic weaving, skimming and circling.

- After the duet, fly straight to the palace with **2** or follow the lake route for a pair of pink lotuses. At the reeds, hold W or touch and hold to skim. Travel at least 9 m below 2 m near the lake marker and finish within 10 m of it.
- After the bell, fly to Ravi or press **2** to have Dev signal the crew. If Pip collected flowers, visiting Ravi gives him one for his hat. If Dev rings the retreat, Kayal holds the second flower until her father returns.
- Above the first roof, follow the gold ring in either direction. After lining up, hold W and A together or drag left while flying. Leaving the ring gradually drains progress. Tara keeps the ground she has gained. In the overhead view, steer Pip around the fence into the gold ring with **WASD**, the arrow keys or a drag. Lead the boat back to the jetty. Follow the red cloth or press **X** when you recognize the whistle. At the landing, answer the children’s two notes.
- At the gate, choose **1** to open immediately or **2** to brace the ferry and recover the binding. Both paths save the passengers. Opening immediately costs Pip his tree and gives Ravi one last crossing home. Steer Pip toward the children on the dock to bring the boat in. Bracing saves the tree but breaks the oar, leaving Ravi across the river when the pass closes. At the sapling, choose Over or Under to set the direction of the leaf, even with Full guide. When Ravi waits across the river, press **X** or tap to whistle, or choose **S** to stay silent for a different reply.

Use **Pause** to switch between the story and Free Flight, replay scenes, or change the sound. The game saves each completed action in this browser on the current site. Stick with the same address and port to keep using the same save. **After the rain** keeps the changes to the valley. **Sunny Free Flight** takes you back to spring. Both stay available if you choose **Play story again**.

Sound starts on your first keypress, click or tap. Try **X** near Mullai and listen for her answer. Turn the camera by the waterfall to hear the cascades move across the stereo field. [Listen to a 21-second sample](assets/story/garden-sounds.m4a).

## Walk with Mullai

[Open the garden walk](http://localhost:8080/?start=mullai) or [watch the 15-second recording](assets/story/mullai-b/Mullai-B-in-game.mp4). Mullai follows the path from the waterfall. Press **W** to take over and **A** or **D** to turn. Drag to look around, press **Space** to pause, **R** to restart or **Esc** to return to Free Flight. On touchscreens, hold to walk and slide sideways to steer.

This start loads its own 3D figure and baked cloth animation. The game follows the terrain and advances the animation by distance travelled. To rebuild the clip with Blender 5.3, run `blender -b assets/story/mullai-b/Mullai-B-greeting.blend -P assets/story/mullai-b/export_walk.py` from the project root.

## Free Flight

Choose a destination on the map for a guided flight, or steer on your own. Call at landmarks to collect garden petals. Try riding on the bow of Tara’s ferry, visiting the basket in Mullai’s cottage or getting closer to Reed at the lake.

Balanced and High include a gouache finish. Hold **W** and **B** to see short streaks of gold and turquoise lift from Pip’s wingtips. Press **H** to hide the controls. [Watch a 12-second flight](exports/Astra-World-Gouache.mp4) or [download 13 views of the gardens](assets/gardens/views/Astra-World-Gouache.zip). The trails follow your device’s reduced motion setting.

Press **T** or tap the rising sun to preview eight times of day, from pre-dawn to night. **Auto** mist gathers over the water at dawn and thins toward midday. You can also choose **Off**, **Light** or **Thick** at any time. Try flying low under the west bridge to see the mist reflected in the river.

Turn on **Cycle through the day** to let the light change over six minutes of Free Flight. Opening a menu or the map pauses the cycle. The browser remembers your settings. Story scenes keep their own weather. [Watch a 12-second time-lapse at the west bridge](exports/Astra-World-Daylight.mp4).

To keep the full scenery and skip the extra colour and depth buffers, [turn off the brush pass](http://localhost:8080/?quality=balanced&paint=off) or append `&paint=off` to a start link.

[Try Jade Mirror at the west bridge](http://localhost:8080/?start=bridge&water=jade) or [watch the flight](assets/jade-mirror/flight.mp4). Hover to see each downstroke disturb the surface, hold W to skim, then tap Space to lift away. Add `water=jade` to any start URL for the reflective water and lower flight over the river.

Start over the pool in Banyan Grove, facing the west bridge and Queen’s Garden. Fly under a bridge, follow the river north to the palace, or cross the island toward the temple. The bird follows rising ground and can climb to 72 m above water.

[Start over the river](http://localhost:8080/?start=valley) at 13 m to see Lotus Court against the mountains and clouds. The distant ridges are a painted backdrop. You can still fly beyond the gardens.

Fly towards the [west](http://localhost:8080/?start=bridge), [east](http://localhost:8080/?start=bridge-east) or [south](http://localhost:8080/?start=bridge-south) bridge. Hold W from each start to pass under the centre arch.

[Start over the lotus pond](http://localhost:8080/?start=pavilion) in the Queen’s Garden. Hold W to fly through the pavilion beneath its painted ceiling.

[Start over the temple tank](http://localhost:8080/?start=temple) to face Lotus Court directly. Rise to about 4.1 m on the approach and steer past Nandi to enter the central aisle.

[Start in the west cloister](http://localhost:8080/?start=cloister) and hold W to fly north past the peacock mural. Turn right under the hipped roof at the far end. [See the four shrines and the west bank shelter](assets/temple-precinct/map/gallery.html).

[Start at the Royal Palace](http://localhost:8080/?start=palace) to hover over the north river. Hold W at the starting height to pass under the garland, through the audience hall and out to the inner pool.

[Start in the south village](http://localhost:8080/?start=village) to look across the painted houses toward Lotus Court. Descend to 2.4 m beside the tiled veranda to fly between the posts and the painted doors.

[Start at the river market](http://localhost:8080/?start=market). Hold W to cross the quay, slip between the first red and cream awnings and fly through Egret Hall.

| Action | Controls |
| --- | --- |
| Fly forward | W or ↑ |
| Turn | A and D or ← and → |
| Brake, then back up | S or ↓ |
| Rise / dive | Space / Shift or E / Q |
| Boost | Hold B while flying forward |
| Perch or take off | L |
| Give Pip’s three-note call | X |
| Begin or continue the story, or use the action shown | Enter |
| Guide Pip to an objective or release the guide | G, or steer to take over |
| Skip a scene | K or Esc |
| Look around the bird | Drag with the left mouse button |
| Recenter camera | Double-click the scene |
| Reset position | R |
| Pause for a north-up map / return to flight | Map button or M |
| Time of day and mist in Free Flight | Rising sun button or T |
| Pip’s colors | Feather button or C |
| Pause / help | Esc or P / ? |
| Toggle HUD / fullscreen | H / F |

On desktop, use the keyboard to fly. Dragging the mouse orbits the camera independently of the bird’s flight path. Release to keep the viewing angle. On touchscreens, hold to fly, drag sideways to turn, drag up or down to change height, and release to coast to a hover. The five plumage colors persist in local storage for the current site.

## Implementation

- [Graphics](web/graphics.mjs) chooses a level before WebGL starts. Run `make low` after updating individual models or sky paintings to rebuild [the lightweight assets](web/low/). `make gardens` and `make sunbird` include this step. With the local server running and Playwright installed under tools, run `node tools/playtest-graphics.cjs` to test the selector and mobile downloads in Chrome.
- [The Third Note](web/note/scenes.mjs) brings together six sets of scenes. The [campaign](web/note/campaign.mjs) handles checkpoints and dialogue, and the [runtime](web/note/runtime.mjs) connects flight, actors, cameras and sound.

- [Chola Water Gardens](web/gardens/) uses the [painting](Chola-water-gardens-map.png) and [plan](Chola-water-gardens-map.html) at 0.3 m per pixel. The plan's upper left is northwest. The [relief](web/gardens/ground.mjs) drives both the terrain mesh and the flight floor. Structures and trunks are solid, and the bird can pass through foliage. [Lotus Court](assets/chola-temple/map/README.md) loads the painted flight model on approach and uses the skyline model in the distance and on the overhead map.
- The [south village](assets/south-village/README.md) shares five painted designs across 22 sites. Run `make village` to refresh both detail levels from the Blender exports.
- The [river market](assets/river-market/README.md) includes Egret Hall, six shops, six cloth booths, landing steps and three jetties. Run `make market` to refresh both models.
- The [Royal Palace](assets/royal-palace/README.md) streams the painted hall, galleries and three courts on approach from any side. Run `make palace` to refresh both models.
- [Reedwater](assets/queens-pavilion/README.md) stands between the lotus pond and the east bridge. Run `make pavilion` to refresh its flight and skyline models.
- The [garden crossings](assets/garden-crossings/README.md) use the painted timber models on approach and lighter geometry in the distance and overhead. Run `make crossings` to refresh all six GLBs.
- [Garden planting](assets/gardens/planting.md) lists the sources for the trees, flowers, banks, cascades and rice. On approach, broad painted strokes give way to curved foliage and blossoms. The flight and reflection cameras share the same level of detail.
- To edit the banks, paths or fields, change [sculpt.mjs](assets/gardens/sculpt.mjs). The [plan](web/gardens/plan.mjs) supplies coordinates to the [bridges](web/gardens/crossings.mjs) and [buildings](web/gardens/build.mjs). Run `npm ci --prefix assets/gardens` once, then `make gardens` to regenerate the height field and ground paint, copy the temple, village and Kadali tree, and test.
- [Flight dynamics](web/loop.mjs) run at 60 ticks per second with at most six catch-up ticks.
- [Browser loop](web/main.js) manages input, the chase camera, controls and color settings.
- The [renderer](web/renderer.mjs) uses floating-point reverse Z for painted views when supported and logarithmic depth elsewhere. To check for flicker, run `npm ci --prefix tools` once and then `node tools/playtest-depth.cjs` with the game running. The [Chrome test](tools/playtest-depth.cjs) freezes the scene and moves the camera in half-millimetre steps across the skyline and temple garden.
- [Journey](web/story/journey.mjs) defines objectives, carrying, scenes and checkpoints. [Play](web/story/play.mjs) connects the flight controls and map to the people, ferry, garden, water, wildlife, sound and cameras.
- [Sound](web/story/audio.mjs) uses Web Audio to synthesize the garden in real time. The wingbeats and ripples follow the bird rig and wake, and the rain follows the visible showers.
- [Sunbird](web/bird.js) blends the Blender wingbeat with a glide, steering, gaze and tail movement. The flight feathers catch glints as the wings tilt. The game and model viewer share [five editable colors](web/pigments.js).
- [Water and sky](web/water.js) sample the same painted panorama for the horizon and reflections. The [textures](web/paint/) are ready to use. To repaint them after editing [the generator](assets/horizon/paint.mjs), run `npm ci --ignore-scripts && npm run paint` in `assets/horizon`.
- [Tests](tests/) cover flight dynamics, the bird rig, world geometry, the story route, flood levels and rescues.

## Blender assets

Use Blender MCP to inspect and edit the live Blender scene. Keep editable scenes and references under `assets/<name>/`. Follow the [sunbird build instructions](assets/sunbird/README.md) and run `make sunbird` to copy the GLB into the browser game and run the tests.

The bundled [Three.js](web/vendor/three.LICENSE.txt) runtime includes GLTFLoader. The [bundler](tools/build-renderer.cjs) lets static story atlases use a single WebGL texture upload. Free Flight keeps its existing upload path. To regenerate the runtime with the [sunbird viewer dependencies](assets/sunbird/README.md), run this command from the project root.

```sh
NODE_PATH="$PWD/assets/sunbird/.work/node_modules" node tools/build-renderer.cjs
```
