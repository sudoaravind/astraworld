# The Third Note · Playtest report

**All 21 individual scores met the 9.0/10 requirement.** The lowest was the competitive pilot’s 9.0 for storyline. Each judge scored each category independently.

| Category, out of 10 | Explorer | Competitive pilot | Film director |
| --- | ---: | ---: | ---: |
| Graphics | 9.3 | 9.1 | 9.3 |
| Storyline | 9.4 | 9.0 | 9.4 |
| Plot coherence | 9.6 | 9.1 | 9.5 |
| Fun | 9.5 | 9.2 | 9.4 |
| Ease of use | 9.5 | 9.2 | 9.5 |
| Intuitiveness | 9.5 | 9.2 | 9.4 |
| Visual storytelling | 9.6 | 9.2 | 9.5 |

Three Astra 6.3 agents at medium reasoning played in GPU Chrome. The explorer looked for readable goals and room to wander. The pilot tested steering, timing and recovery. The director judged acting, composition and the handoff from film to flight. They combined earlier campaign play with focused replays, including fixed-step flight inputs. These scores reflect AI playtests. First-time human players may experience the controls, pacing and difficulty differently.

## What to try

Start with **Begin story**. For a short review, use the links below after running `make run` on the default port. Rehearsals use temporary progress. The [player guide](The-Third-Note.md) includes controls and a scene-by-scene walkthrough.

1. [Watch Pip return](http://localhost:8080/?mode=story&rehearse=2). The camera moves under a **Three years later** card. Pip remembers the Gardener’s whistle, then the player takes over for the waterfall dive.
2. [Race the swallows](http://localhost:8080/?mode=story&rehearse=4). Follow three garlands, unlock the five-gate course and try to beat your own turquoise trail. Miss a gate and practice it. The clock labels the target before you cross and shows your split afterward.
3. [Hear the confession](http://localhost:8080/?mode=story&rehearse=14). The Captain sent the Gardener home for his snares. Watch what he did to them and where Pip looks. Choose how close she sits.
4. [Fly the escape](http://localhost:8080/?mode=story&rehearse=19). Call early and try the low left turn into the high right turn. When the Gardener is trapped, bank back or call Royal. The parakeet explains what the keeper did. Look for the red silk, then help lift the brass ring.
5. [Try both reunions](http://localhost:8080/?mode=story&rehearse=21). In continuous play, the earlier choice sets Pip’s first perch. Switch with **2** before the duet. The Gardener waits for her and the garden remembers the final perch.

## What the final checks covered

- A fresh scripted run completed scenes 1–21 and reached open-ended play in scene 22. It took about **14 min 32 s** of simulated game time to enter the garden, or **15 min 18 s** including the first 45 seconds there. That route already knew where to fly and spent little time exploring.
- All **226 automated tests** and **22 scene film checks** passed. The 72 in-game MP4s include alternate takes. They use H.264 at 1280 × 720 and 60 fps. Captions, effects and player choices run separately. Dialogue is captioned without voice acting.
- Chrome checks covered pause, resume, advance, skip, early responses, alternate takes, live fallback, keyboard, touch emulation, save recovery, switching stories and Free Flight. A separate playback sample recorded two dropped frames and one 83 ms gap. Playback speed depends on the device.
- The pilot’s last pass found that practice could trigger race-loss dialogue. After scoring, practice received its own completion message. A Chrome replay confirmed a 0.73 s practice split against a 2.36 s target, with no winner declared or record changed. The automated suite and continuous route passed again. The scores above are the judges’ reported values.

## Where a human playtest would help

Watch whether a new player can recover from a missed gate unaided and find the silk on a very close approach. The ghost can blend into Pip when both fly the same line. The silk can move off the edge of the screen at point-blank range, where the action prompt remains available. The panel also flagged close-up hands and preferred the window ending’s framing over the branch’s.

For new models, use the [cast guide](Note-Cast.md) and [re-record only the affected scenes](The-Third-Note.md#replace-an-in-game-cutscene). The current game loads the short clips under `web/films/`. The older full-length export under `recordings/` predates this pass.
