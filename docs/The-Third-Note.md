# The Third Note

A gardener nurses Pip back to flight. Three years later she comes home and hears the king's captain ask him to catch a second golden bird. The first one is still alive. Why does he know the whistle Pip thought belonged to her?

## Play

Run `make run` from the project root and [begin the story](http://localhost:8080/?mode=story). You can also choose **Begin story** in [Free Flight](http://localhost:8080/?mode=free). On the first shot, listen to the Gardener and use **Call** to let him find Pip in the rain. Press a key or tap to enable sound. Dialogue is captioned, with bird calls, whistles, weather and other effects.

| When | Keyboard | Touch |
| --- | --- | --- |
| Flying | W forward, S brake or reverse, A and D turn | Hold the sky to fly. Drag sideways to turn. |
| Changing height | Space to climb, Shift to dive | Drag up or down. |
| Hovering | Release W and S. You can still turn, climb and dive. | Release to hover. While dragging, hold a second finger on the sky to steer in place. |
| Sprinting | Hold W and B | Drag well beyond the circle. Release to reset. |
| Interacting | X calls, L lands or takes off | Tap Call, Perch or Take off. |
| Making a choice | Enter or 1 for the first option, 2 for the second, 3 for an inlet rematch | Tap the named action. |
| Reading | Enter or Space advances one line, P toggles autoplay, K skips this exchange | Tap Next, autoplay or Skip. |
| Taking a break | Esc pauses or resumes, R restarts this scene | Use Pause and choose Resume or Restart scene. |

Drag the mouse to look around and double-click to recenter. Pip flies the route you steer. The clues come from the view, the characters, their calls and short situational hints. Some stretches open into free exploration. Others take place inside a hall, a river passage or a cave.

**Saves and replay.** Keep the same browser, host and port. Reopening the game starts at the beginning of your current scene. The garden keeps completed sanctuary tasks. Pause and select **Replay a scene** to try another approach with the choices you had when you first arrived. **Return to story** restores the saved scene from its start. The [older flood story](http://localhost:8080/?mode=flood) has separate progress.

<details>
<summary>All 22 scenes and the ending, with gameplay spoilers</summary>

| Scene | What Pip discovers | What you do |
| --- | --- | --- |
| 01 · A hole in the silk | The Gardener hears an injured chick in the rain. | Peep, sip nectar, finish his two-note whistle and fly out through the window. |
| 02 · Three years later | A scout sees gold beneath Pip's wing. | Dive through the waterfall spray on the way home. |
| 03 · The open window | The cottage is still there. The basket is empty. | Find the pink trees, visit the sill and call among the flowers to locate the Gardener. |
| 04 · By a beak | His old game with the swallows still works. | Beat the swallows through three garlands. After a win, **2** starts the five-gate high course and **3** repeats the inlet. |
| 05 · Three nights later | The scout saw a second golden bird three nights ago. The king wants a pair. The Gardener refuses. | Choose an eavesdropping spot, then call to him or keep quiet. |
| 06 · The king’s quay | Soldiers take him to the palace. | Shadow the ferry or ride its prow. Stop at stalls, ride Valli the elephant or fly to the river gate. |
| 07 · The long hall | The sentries are watching for Pip. | Draw their attention to the aviary, hide behind screens or climb above the lamps. |
| 08 · The captive birds | A parakeet remembers the first golden bird. | Call near the cage, then dive toward a feather and listen through the grate. |
| 09 · A borrowed whistle | The Catcher learned the Gardener's whistle. | Escape the closing net and skim past the second trap. |
| 10 · A lake to myself | Pip can stay away as long as she likes. | Call to frogs, help a duckling, skim with carp or choose Fly on. |
| 11 · The first monsoon | The storm pushes Pip toward a forgotten court. | Read the leaves in the gusts, dive low and lift over the steps. Recover at a sheltered bank. |
| 12 · The forgotten court | A small sound carries across Lotus Court. | Try the echo. Perch or hover by either of Nandhi's ears and whisper. |
| 13 · What Nandhi heard | Nandhi wakes. Shiva asks what the Gardener did once Pip could fly. | Offer two notes or a peep. Linger at the temple or return when ready. |
| 14 · The broken snare | The Gardener admits it was his trap that cut her wing. | Approach him and choose how close to sit as she answers. |
| 15 · Three calls on the water | They need a new way of talking on the river. | Call to bring the skiff forward, warn him to stop and stir the sparrows on the bank. |
| 16 · The secret river | Lanterns can catch the flash of a paddle. | Lead the skiff around the light or draw attention into the reeds. Find the white petals among the roots. |
| 17 · Under the palace | Two watches guard the way to the cavern. | Fly past the white lotuses, distract the watch near each lamp and call the Gardener across. Warn him if the light turns back. |
| 18 · The other side of the bars | The first bird recognises the man who caught him. | Sit quietly, listen or call, then give him space to leave the cage himself. |
| 19 · As low as the river | The first bird needs help past the nets. | Dive under one net, call him through and rise over the next. For a continuous escape, call early, bank left through the low flowers and climb right through the high ones. Royal takes the lead. |
| 20 · A cageful of wings | The Gardener is trapped. | At the cave mouth, bank back or call Royal. Open the parakeet's latch, rally the flock and lift the ring together. Lead everyone out. |
| 21 · Freedom | The Gardener lets both birds go. | Return to the perch you chose after his confession. Sing the first two notes from there, or press 2 to switch between the window and the branch before singing. The last perch you choose carries into the sanctuary. |
| 22 · Life goes on | The story ends and the garden stays open. | Gather straw and down, pull the thread tight, tend an injured swallow, befriend a duckling or revisit Nandhi with your companion. |

</details>

## Practice a race

Follow the numbered flower garlands. The falling petals show which way the course bends. The clock compares your time at each gate with the swallows’ time. Win the inlet race to unlock the higher course.

On a high-course rematch, the bird with turquoise trails follows your best flight. If you miss a gate, that bird disappears so you can concentrate on recovering. Press **Enter** to restart the race with your best flight visible again. After the first gate, **2** lets you practice the missed gate from a short approach. The clock shows the swallows’ target time between gates. When you cross, you’ll see your own time from the retry point alongside that target. Practice leaves your record untouched.

## Rehearse with a new cast

Open [scene 1 in live rehearsal](http://localhost:8080/?mode=story&rehearse=1&live=1) or change the number to any scene from 1 through 22. Rehearsals use temporary storage and start with default choices. For a costume comparison, [try the alternate Gardener](http://localhost:8080/?mode=story&rehearse=1&castDemo=Gardener).

1. Follow the [cast guide](Note-Cast.md) to make a JSON preset for your model. A preset can replace just one performer, such as Guard2. Use `&cast=realistic` to preview a preset called `realistic.json`. The [cast registry](../web/note/cast.mjs) provides the defaults.
2. Reload a rehearsal. Check eye lines, foot placement, headroom and the speaking and listening poses. For the Gardener try scenes 1, 5, 14 and 18.
3. Record those scene numbers into a fresh output directory. The game can fall back to a painted actor when a replacement fails to load. The recorder reports the failure so you can fix it before accepting the take.

## Replace an in-game cutscene

Use `&live=1` while directing. This plays the Three.js camera and actor tracks immediately, including any model substitutions. Omit it to review the recorded version in the game. For example, [watch the time jump](http://localhost:8080/?mode=story&rehearse=2) or [check the live take](http://localhost:8080/?mode=story&rehearse=2&live=1). The [cast guide](Note-Cast.md) covers model placement, scale, pose clips and the animation adapter.

Rebuild only the scenes you changed. The default for in-game films is 1280 × 720 at 60 fps, one frame per simulation step. For a smaller file, use `RECORD_FLAGS="--fps 30"` to sample every second step. Each command renders the actual game on a fixed clock in headless Chrome, then uses FFmpeg to encode the camera frames.

```sh
make films SCENES="1 2 3 4 5"
make films SCENES="1 5 14 18" RECORD_FLAGS="--cast realistic"
make films SCENES=all WIDTH=1920
```

The first command replaces the opening scenes in `web/films/01` through `05`. The second writes to `web/films/cast/realistic/`. Use `&cast=realistic` to review those in the game. Scenes without a take for that cast still run with your model. Keep the preset JSON and model available for live play. When you adopt a model as the default, change the [cast registry](../web/note/cast.mjs) and run the first command with the affected scene numbers, omitting the cast flag.

Each folder holds one short MP4 per conversation and an index of cuts and line start times. A scene publishes its new index only after all of its takes have finished. The player matches the whole conversation and choice of view. Revised dialogue, custom plumage, unpainted rendering, an unrecorded choice or a missing clip can use live animation. When you change only staging, models, lighting or framing, re-record before reviewing without `&live=1`.

The recorder plays [the main route](../tools/performances.json) and [alternate takes](../tools/film-variants.json) for both race courses, eavesdropping, Nandhi, the confession, the skiff, the rescue and both reunion choices. Each alternate can set earlier story choices with `flags` or replace the scene’s controls with `events`. The recorder skips conversations already filmed on another route. Supplying `--performance FILE` records only that custom route, so use `--out` for experiments.

Run `make check-films` to replay those inputs, match each conversation to its published film and check the frame counts, cuts and durations with FFprobe. Use this after rebuilding the default cast.

The game supplies captions, prompts and sound separately from the footage. The MP4s have no baked-in UI or sound. **Enter** seeks to the next shot, **K** returns to play, **Esc** pauses everything, and **P** lets the current line finish and hold. The time card is also drawn by the game. To verify playback with the local server running, use `node tools/playtest-films.cjs 8080`.

## Edit the scenery

Each location has an editable Blender 5.3 source and a separate GLB used in the game. The actors, camera paths, moving doors and collision are separate from the artwork. The models use metres, with Blender Z up. Save a copy of your blend before experimenting with a new design.

| Location | Editable scene | Notes | Scenes to record |
| --- | --- | --- | --- |
| Nursery, cottage and workbench | [workshop.blend](../assets/story/sets/workshop/workshop.blend) | [Shelf origin and mending detail](../assets/story/sets/workshop/README.md) | 1–5, 14, 21, 22 |
| Palace and aviary | [Aviary.blend](../assets/story/sets/aviary/Aviary.blend) | [Camera marks, perches and shutters](../assets/story/sets/aviary/README.md) | 7–9 |
| Underground river | [Cavern.blend](../assets/story/sets/cavern/Cavern.blend) | [Doors, pillars and walking strip](../assets/story/sets/cavern/README.md) | 17–20 |

1. Edit a blend, keep its active colour attribute and save. Use `make sets SETS=aviary` to export just that location, or `make sets` for all three. Set `BLENDER=/path/to/blender` if necessary. These commands read your saved work. Running a builder script directly without `--export-only` **replaces the blend** with the procedural original.
2. Review [the live aviary](http://localhost:8080/?mode=story&rehearse=8&live=1). Check Pip’s feet on the near rail, the empty swing behind the parakeet and the sight line down to the grate. Watch the entire camera move.
3. Run `make films SCENES="7 8 9"` and review [the recorded version](http://localhost:8080/?mode=story&rehearse=8). Only the selected scenes are replaced.

## Record video and captions

Recording uses Node 22 or newer, npm, Python 3, Google Chrome with WebGL 2 and FFmpeg with FFprobe. The make target installs its pinned Playwright dependency under tools on first use. Playing the game requires only the local web server and browser.

```sh
make record SCENES="1 5 14 18" RECORD_FLAGS="--cast realistic --out recordings/new-cast"
make record SCENES=1 RECORD_FLAGS="--demo Gardener --seconds 10 --out recordings/demo"
make record SCENES=13 RECORD_FLAGS="--width 1920 --fps 30 --clean --out recordings/clean"
make record SCENES=all
make movie
```

By default each take produces a 1280 × 720 MP4 at 24 fps with stereo effects and a matching SRT file in `recordings/`. The files for scene 1 are `note-01.mp4` and `note-01.srt`. Repeating the command overwrites that scene's files in the selected directory. Use **--clean** to hide dialogue on the picture and keep the SRT. Controls are hidden in both formats. Each take ends at the scene change. The open-ended final scene records 27 seconds by default. **--seconds N** gives an explicit time limit, up to 180 seconds. Without that option, an unfinished scripted scene reports an error at 120 seconds.

**Rebuild the movie.** Run `make movie` to join the 22 current takes into `recordings/The-Third-Note.mp4`, with chapter markers and a matching SRT. This copies the video without re-encoding it. Use `make movie TAKES=recordings/new-cast` to assemble a different directory containing all 22 takes. Keep the same resolution and frame rate for each scene. You only need to re-record the scenes you changed.

The [performance file](../tools/performances.json) supplies one playable route through each scene. Copy it and pass **--performance my-route.json** for a different take. In each numbered list, **at** is elapsed gameplay time in seconds. Dialogue pauses that clock so edited lines can run longer without moving a flight cue. The 60 Hz simulation is independent of the video frame rate.

- **thrust**, **turn** and **lift** range from −1 to 1. Positive values mean forward, right and up. **boost** is a boolean. A setting stays active until the next change.
- **key** triggers one action. Use **main**, **alt**, **call** or **land**. Actions in the same list run in order.
- To change the words or point the camera elsewhere, edit the corresponding scene in [home](../web/note/home.mjs), [palace](../web/note/palace.mjs), [wilderness](../web/note/wild.mjs), [river](../web/note/river.mjs), [cave](../web/note/cave.mjs) or [freedom](../web/note/freedom.mjs). These modules also link to individual locations.

Run `make test` after changing a scene. The [campaign tests](../tests/note-campaign.test.mjs) exercise both continuous play and independent recording starts, along with replay, save recovery and river timing.
