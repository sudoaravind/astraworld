# Cast for The Third Note

[The cast registry](../web/note/cast.mjs) controls the people and supporting birds. The default models are built locally. They use the existing painted [figure rig](../web/story/human.mjs) and a separate feathered bird rig. Pip retains her own [flight controller](../web/bird.js).

## Refresh the in-game films

Add `&live=1` to a rehearsal URL to see model edits immediately. With the example preset below, use `make films SCENES="1 5 14 18" RECORD_FLAGS="--cast realistic"`. Reopen with `&cast=realistic` and omit `&live=1` to see the new clips. The [film workflow](The-Third-Note.md#replace-an-in-game-cutscene) explains how to publish a default and how to make separate review copies with sound.

## Try a replacement

Run `make run` and open [the opening scene with the alternate Gardener](http://localhost:8080/?mode=story&rehearse=1&castDemo=Gardener). His indigo cloth and plum tunic replace his cream and green outfit. Press **Enter** to advance dialogue. Remove `&castDemo=Gardener` to see the production costume. Rehearsal uses temporary progress.

Other useful checks are [the Captain and guards](http://localhost:8080/?mode=story&rehearse=5), [the aviary](http://localhost:8080/?mode=story&rehearse=8) and [the royal bird](http://localhost:8080/?mode=story&rehearse=18). Check the feet against the floor, the direction of each face, the speaking mouth or bill and the silhouette from behind.

## Try your own Gardener without changing the code

Put your self-contained model at `web/models/cast/gardener.glb`. Save the following as `web/models/cast/realistic.json`.

```json
{
  "Gardener": {
    "file": "cast/gardener.glb",
    "scale": 1,
    "yaw": 0,
    "offset": [0, 0, 0],
    "mouth": "jawOpen"
  }
}
```

Open [the cottage reunion with your Gardener](http://localhost:8080/?mode=story&rehearse=14&cast=realistic). Replace the file and reload to compare another version. Use different filenames for different takes if you want to keep both available. Rehearsal keeps your main progress safe.

```sh
make record SCENES="1 3 5 6 9 14 15 16 17 18 19 20 21 22" RECORD_FLAGS="--cast realistic --out recordings/realistic"
```

The preset name is the filename without `.json`. Only listed roles change. For one shot, shorten the list to its scene number. To test the process before your model is ready, [preview the bundled bird swap](http://localhost:8080/?mode=story&rehearse=18&cast=sunbird) or run the following command. The [example file](../web/models/cast/sunbird.json) puts the player bird's flight model in the Royal role. It has no separate perching clip.

```sh
make record SCENES=18 RECORD_FLAGS="--cast sunbird --clean --seconds 3 --out recordings/alternate"
```

Use the default cast again by leaving out `--cast` or the `cast` URL parameter. For a permanent change, set the entry in the registry as shown below.

## Place a character

```js
const guard = c.actor('Guard2', {x:3, y:0, z:4}, Math.PI/2, 'walk', .8)
const royal = c.bird('Royal', {x:1, y:1.53, z:5}, Math.PI, true, 1)
```

Each call returns a Three group. A name keeps the same group for the scene. Call again to move it, change the action or bring it back after setting `group.visible = false`. The rig keeps animating between calls, including during dialogue. Scene code controls travel.

- `actor(name, position, heading = 0, action = 'idle', amount = 1)` places the feet at the supplied position in metres. Adult figures stand about 1.65 m tall before headgear. Actions are `idle`, `walk`, `whistle`, `wave`, `kneel`, `reach`, `row` and `point`. The amount runs from 0 to 1.
- `bird(name, position, heading = 0, perched = false, scale = 1)` places the body centre. The perch surface sits about `0.03 * scale` metres below it. Wingbeats, folding, breathing and glance timing belong to the rig.
- Both face +Z with zero heading. Positive radians turn toward +X. For a target, use `Math.atan2(target.x - p.x, target.z - p.z)`.
- People are `Gardener`, `Captain`, `Guard`, `Scout`, `Catcher`, `Merchant`, `Child` and `Villager`. Birds are `Royal`, `Parrot` and `Flock`. A numeric suffix creates a separate performer. `Parakeet` dialogue activates `Parrot`. A generic role speaks through the first visible matching performer when there is no exact match.

## Use a local GLB

Place a self-contained GLB under `web/models/`. Edit one entry in `registry` or set `c.castModels` before first placement for a scene override. An exact name such as `Guard2` takes priority over the base role within each registry. This example assumes the model and named clips exist.

```js
registry.Gardener = {
  file: 'cast/gardener.glb',
  scale: 1,
  yaw: 0,
  offset: [0, 0, 0],
  mouth: 'jawOpen',
  clips: {idle:'Breathe', walk:'Stride', wave:'Greet', reach:'Extend'},
  playback: {wave:'hold', reach:'progress'},
}
```

Author in metres with +Y up, +Z forward and in-place motion. Use `yaw: Math.PI` for a model facing −Z. The offset is in metres in the placement group's coordinates. The shared [GLB loader](../web/story/cast-glb.mjs) creates independent skeletons and animation mixers while sharing geometry and textures for the same file within a scene. Embed all buffers and images. Clips match case-insensitively by action name unless remapped. Birds use `fly` and `perch`. Missing actions use an available idle clip. Explicitly mapping a missing clip reports an error.

| Playback | Sampling |
| --- | --- |
| `progress` | Sample the clip at the supplied amount. Decreasing the amount reverses the gesture. This is the default for `reach`, `point` and `kneel`. |
| `hold` | Start on entry, play once and keep the final pose. |
| `loop` | Repeat from the time of entry. This is the default for all other actions. |

Repeated placements of the same action preserve its clock. A morph target matching `mouth` follows the current speaker. Keep it clear of any keyed jaw animation.

## Supply a rig factory

A registry function receives `{name, model, index}`, for example `Guard2`, `Guard`, `2`. Return a fresh unparented Three object and a pose method as `{root, pose(frame)}`, directly or by promise. The frame provides `time` in seconds with an individual phase, `dt`, `action`, seconds since entry in `actionTime`, `amount`, `perched`, an optional world-space `look` target, the speaking character's `dialogue` and a 0–1 `speech` value. The same frame object is reused. Supply a `dispose()` method to take charge of custom resource lifetime. Otherwise the cast disposes the model's geometry, materials, textures and skeletons.

`makeActors(c)` creates one cast per scene. Call `update(dt)` after scene placement and `dispose()` on exit. The runtime does both. While a replacement loads, the painted performer stays visible. Recorders can `await cast.ready` after drawing each frame to wait for pending replacements. Check `cast.failures` for `{name, message}` entries before accepting the frame. The placement group's `userData.castModel` identifies the active model. A failure leaves the painted performer in place.

Run `node --test tests/note-cast.test.mjs` to check the rig, replacement and playback contracts with a generated in-memory GLB.
