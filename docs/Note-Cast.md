# Cast for The Third Note

Mullai is the gardener. [Mullai B](../assets/story/mullai-b/Mullai-B-greeting.blend) supplies the face, body, sari, plait and walk used in the story and on her Free Flight path. The Keeper, ferryman, traders, customers, carpenter and child share her rig. [Portraits](../web/note/portrait.mjs) define their proportions, faces and pigments. [Wardrobe](../web/note/wardrobe.mjs) adds distinct hair, facial hair, jewellery and cloth.

## Rebuild the cast

```sh
make cast
make run
```

The [exporter](../assets/story/mullai-b/export_cast.py) reads the saved greeting with Blender 5.3 and writes [the compressed game rig](../web/models/note-cast.bin.gz). Set `BLENDER=/path/to/blender` if needed. The export leaves the working blend untouched. [Performance data](../assets/story/mullai-b/performance.npz) contains the arm weights, hand pairings and facial shapes for this mesh, derived from the CC0 MakeHuman game engine weights and expression targets. Preserve the control mesh vertex order. To rebuild the weights from those sources, set `MPFB_DATA` to the MPFB data directory containing `rigs/standard` and `targets/expression` before running `make cast`.

Check the [opening rescue](http://localhost:8080/?mode=story&rehearse=1&live=1), [quay](http://localhost:8080/?mode=story&rehearse=6&live=1), [shutter rehearsal](http://localhost:8080/?mode=story&rehearse=9&live=1), [confession](http://localhost:8080/?mode=story&rehearse=14&live=1) and [cage latch](http://localhost:8080/?mode=story&rehearse=18&live=1). Watch both hands, feet against the deck, sightlines, cloth clearance and the gap between the bill and the flower. Press **P** to hold a line and **Enter** to advance. Rehearsal uses temporary progress.

## Place the cast

| Story role | Placement name |
| --- | --- |
| Mullai | `Gardener` |
| Palace bird keeper | `Keeper` |
| Child with the kite | `Child` |
| Fruit seller, coppersmith, flower seller | `Merchant0`, `Merchant1`, `Merchant2` |
| Customers, ferryman, carpenter | `Villager0` through `Villager2`, `Villager3`, `Villager4` |
| First bird, parakeet | `Royal`, `Parrot` |

Pip uses the [flight rig](../web/bird.js). The [first bird](../web/note/first-bird.mjs) uses an independent copy with ochre plumage, its own wing clock and bill contact. The [ringneck](../web/note/ringneck.mjs) folds his own wings. An actor’s placement name can differ from the name in dialogue. See the voice mapping in the [cast registry](../web/note/cast.mjs). A few older roles and the [indigo demo](http://localhost:8080/?mode=story&rehearse=1&castDemo=Gardener) remain available for testing substitutions.

## Refresh the in-game films

Use `&live=1` to see model edits immediately. For the example preset below, use `make films SCENES="1 5 14 18" RECORD_FLAGS="--cast realistic"`. Reopen with `&cast=realistic` and omit `&live=1` to see the new clips. When making a change to the shared rig, rebuild every affected film. The [film workflow](The-Third-Note.md#replace-an-in-game-cutscene) covers publishing and separate review copies with sound.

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

## Direct a performance

```js
const mark = {x:3.44, y:1.29, z:4.16}
const keeper = c.actor('Keeper', {x:3, y:0, z:4}, Math.PI/2, 'reach', .8, {
  look:mark, lean:.09, hands:[{mark, weight:.9, tip:true, curl:.27}]
})
const royal = c.bird('Royal', {x:1, y:1.53, z:5}, Math.PI, true, 1)
```

Each call returns a Three group. A name keeps the same group for the scene. Call again to move it, change the action or bring it back after setting `group.visible = false`. The rig keeps animating between calls, including during dialogue. Scene code controls travel.

- `actor(name, position, heading = 0, action = 'idle', amount = 1, blocking)` places the feet at the supplied position in metres. Actions include `idle`, `walk`, `whistle`, `wave`, `kneel`, `reach`, `row`, `sit`, `steady` and `work`. The amount runs from 0 to 1.
- `bird(name, position, heading = 0, perched = false, scale = 1)` places the body centre. The perch surface sits about `0.03 * scale` metres below it. Wingbeats, folding, breathing and glance timing belong to the rig.
- Both face +Z with zero heading. Positive radians turn toward +X. For a target, use `Math.atan2(target.x - p.x, target.z - p.z)`.
- [Performance](../web/note/performance.mjs) reads `blocking.look` and `hands` in world coordinates. Hands are ordered right then left. Ease each `weight` into contact. Use `support:1` to offer a palm, or put a second point on a prop in `shaft` to turn a grip along its handle. A fist closes with `curl`. Watch the `Right fingers`, `Right palm`, `Right grip` and `Right pinch` markers or their left equivalents.
- A custom GLB needs its own gestures or a compatible pose adapter for close work. The general GLB mixer can follow clips and a speech morph. It cannot infer the finger and grip targets of an unfamiliar skeleton.

## Use a local GLB

Place a self-contained GLB under `web/models/`. Edit one entry in `registry` or set `c.castModels` before first placement for a scene override. An exact name such as `Merchant2` takes priority over the base role within each registry. This example assumes the model and named clips exist.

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

A registry function receives `{name, model, index}`, for example `Merchant2`, `Merchant`, `2`. Return a fresh unparented Three object and a pose method as `{root, pose(frame)}`, directly or by promise. The frame provides `time` in seconds with an individual phase, `dt`, `action`, seconds since entry in `actionTime`, `amount`, `perched`, optional scene `blocking`, an optional world-space `look` target, the speaking character's `dialogue` and a 0–1 `speech` value. The same frame object is reused. Supply a `dispose()` method to take charge of custom resource lifetime. Otherwise the cast disposes the model's geometry, materials, textures and skeletons.

`makeActors(c)` creates one cast per scene. Call `update(dt)` after scene placement and `dispose()` on exit. The runtime does both. While a replacement loads, the painted performer stays visible. Recorders can `await cast.ready` after drawing each frame to wait for pending replacements. Check `cast.failures` for `{name, message}` entries before accepting the frame. The placement group's `userData.castModel` identifies the active model. A failure leaves the painted performer in place.

Run `node --test tests/note-cast.test.mjs` to check the rig, replacement and playback contracts with a generated in-memory GLB.
