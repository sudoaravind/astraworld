# The Third Note · Release playtest

The [player guide](The-Third-Note.md) lists the route, alternatives, controls and recording workflow. Run `make run` from the project root for the links on this page. Each numbered rehearsal uses temporary progress. Start a [fresh story](http://localhost:8080/?mode=story) in a new browser profile to check how earlier choices change later scenes.

## What changed after review

Independent GPT-6.3 High reviewers assessed the writing and flight loop, then the staging and transitions. They used the script, simulated routes, reference boards, rendered chapters and selected frame sequences. The story and gameplay review passed both routes. The visual review passed chapters 1–21 and held the sanctuary for a second pass. The first bird crossed the bowl, the swallow left too abruptly and the camera clipped the bench. The revised departure passed the follow-up review.

A separate phone review found two missing pieces of action. The first whistle left Mullai and Pip outside the frame. At the palace steps, the tracking shot lost both the drain and the bird as the water rose. Both revised shots passed reinspection. A projection test now checks those two shots at every simulation frame on seven aspect ratios.

A final review of Free Flight found one approach to the water gate that could trap Pip above the inner arch. Both faces of the arch and the crossing now share one clearance rule, including room to spread her wings. The follow-up passed 368 approaches in Free Flight and 60 story transitions through the arch. A separate sweep across the curve in both directions found clear space on the far side for all 1,307,840 crossings it admitted.

These were AI critiques. First-time human playtesting is still valuable.

| Rehearsal | What to look for |
| --- | --- |
| [The wet leaf](http://localhost:8080/?mode=story&rehearse=1) | Peep. Lift the hurt wing a little at a time. Watch the copper loop slide off the wing as Mullai’s fingers come underneath. The chick shares Pip’s crest, cheek markings and slender bill. The basket goes dark before the healed wing opens. |
| [A day at home](http://localhost:8080/?mode=story&rehearse=4) | Race, practise a missed gate, find the child’s kite or stay out on the river. Progress without winning. |
| [The visitor](http://localhost:8080/?mode=story&rehearse=5) | A pair of elephants walks the bank while the light changes. Listen from the eaves or the sill. The Keeper has a reason to recognise the whistle if Pip answered him at the falls. |
| [The lower river](http://localhost:8080/?mode=story&rehearse=10) | Fly through the red silk arch, follow the call and try the bolt. Fly straight out again. Go to the temple or take what Pip knows home to Mullai. |
| [The broken snare](http://localhost:8080/?mode=story&rehearse=14) | Watch the wire and Mullai’s hands. Stay on the branch or sit closer. Investigate the ferry rope before deciding. |
| [Under the palace](http://localhost:8080/?mode=story&rehearse=17) | Carry a flower through to the next scene. Repeat without it. Check the Keeper’s eyes and withdrawing hand. Give the bird room and let him decide when to fly. |
| [The shutter](http://localhost:8080/?mode=story&rehearse=20) | Let the people take the weight. Pull the silk yourself or accept help. The pin should come free and fall before anyone can leave. |
| [Back on the river](http://localhost:8080/?mode=story&rehearse=21) | Go back for the parakeet, skim the water or go straight to Mullai. Try a silent reunion. In the [open garden](http://localhost:8080/?mode=story&rehearse=22), give the swallow a drink, then take off across the bench. |
| [Free Flight](http://localhost:8080/?mode=free&start=sluice) | Fly through the same arch in both directions. Visit the quay, palace swing and cottage at will. In Story pause the elephant crossing or the underground flight and choose **Free Flight from here** to explore that location. |

## Continuous play

Both 60 Hz routes start from an empty save and reach the open garden. The times include player movement, reaction shots, choices and captions through the credits. The garden has no time limit and is excluded. These inputs already know the route and measure pace and continuity. A new player can spend longer exploring.

| Route | Through chapter 21 | Free steering | Flight distance | Spoken or written lines |
| --- | ---: | ---: | ---: | ---: |
| Races, market, river investigation, nectar, return for the parakeet | 12 min 15 s | 6 min 11 s | 2.26 km | 79 |
| Ferry, no early cage visit, quiet approach and branch reunion | 9 min 7 s | 3 min 17 s | 1.27 km | 71 |

[Continuous flight inputs](../tools/playthrough.json) override the [individual scene performances](../tools/performances.json) where the arriving position or an earlier choice matters. The [quiet route](../tools/quiet-playthrough.json) changes only the affected chapters. Both keep steering on the same 60 Hz clock even when exporting fewer frames. Separate tests cover going straight home and returning later to Nandhi.

## Repeat the checks

Use Node 22 or newer with the packages in `tools`, Chrome and FFmpeg including FFprobe. Run `make run` in a separate terminal for the browser checks. Change the port if necessary. For the older flight and loading checks, set `CHROMIUM` to the Chrome executable or install Chromium with Playwright.

```sh
npm --prefix tools ci
make test
make check-films
node tools/playtest-story.cjs 8080
QUIET=1 node tools/playtest-story.cjs 8080
PLAYBACK=1 node tools/playtest-story.cjs 8080
WIDTH=390 HEIGHT=844 TOUCH=1 node tools/playtest-story.cjs 8080
node tools/playtest-controls.cjs 8080
node tools/playtest-layout.mjs 8080
node tools/playtest-films.cjs 8080
# On macOS with Google Chrome installed
export CHROMIUM="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node tools/playtest-flight.cjs 8080
node tools/playtest-flight.cjs 8080 --touch
node tools/playtest-loading.cjs 8080
```

The continuous flight, layout and film checks also run with `ASTRA_BROWSER=webkit` or `ASTRA_BROWSER=firefox` when those Playwright engines are installed. For example, use `ASTRA_BROWSER=webkit WIDTH=844 HEIGHT=390 TOUCH=1 node tools/playtest-story.cjs 8080` to check a phone in landscape.

- **Film delivery.** The game ships 100 conversation clips across 22 chapter indexes, including alternate takes. The 349 shots use H.264 at 1920 × 1080, 60 fps. The media check matches the script, cuts, file hashes, frame counts, colour tags and durations. Captions, bird calls, whistles and effects run separately. Human dialogue is captioned. The playback checks cover a slow download, a manual hold, switching tabs, a simulated graphics reset where supported, a mid-shot answer, interrupting two kinds of dissolve and the return to flight.
- **Real-time playback.** `PLAYBACK=1` flies a new save with the production video decoder, normal asset streaming and a 16:9 camera. It reports the 95th percentile and slowest frame in each scene. Try `PLAYBACK=1 QUIET=1` for the quieter route. Check the time jump from the basket to the falls, the turn away from the elephants and the departure from the workbench. Playback needs H.264 decoding. Run it separately from video exports when measuring performance.
- **Live direction.** Compare the same scenes with `&live=1`. The game uses live angles on narrow and ultrawide displays, for custom plumage and when a film is unavailable. Use `FRAME_DIR=recordings/check STRIDE=1 FPS=30 CLIPS=18,20,22` before the story command to inspect motion with controls visible. Use `make journey` for the continuous movie with sound.
- **Input and saves.** The browser checks cover keyboard, touch emulation, two-finger braking, tucking, wing lift, nest weaving, the cage bolt, actions, checkpoints, replays, crossing the water gate and entering Free Flight beneath the palace. The last check flies out through the arch and returns to the saved story. It also checks that borrowing the morning light leaves the saved Free Flight sky alone. The layout check uses choices and captions from both routes across 14 touch sizes and 13 pointer sizes.

## Before shipping to a new device

I verified continuous play, layout and media playback in desktop Chrome, Firefox and WebKit, with touch layouts and input emulated on the development machine. The gesture checks use Chrome. Verify performance, thermal behaviour, safe areas, audio unlock, orientation changes and recovery from backgrounding on the target hardware. Ask a new player where they expect the returning note to come from, how they know when to back off at the cage and whether they notice the silk under the shutter. Leave enough space for them to choose their own route.
