# Pip in Free Flight

Run `make run` and open [Banyan Grove](http://localhost:8080/?mode=free&quality=balanced). If the server is already running, just open the link. The practice starts below put Pip in the air with zero speed. None starts a route or turns Pip for you.

## First minute

1. Hold **W + Shift** for about two seconds, until you see the twin wakes on the pool. Keep W down, release Shift, then pull up with **Space**. Start a bank with **A** or **D** as the speed falls. Pulling out earlier leaves more room to choose a line.
2. Press **R**. Fly straight with **W** for three seconds, release W and hold **D** in the spiralling gold leaves. Watch the climb rate. Widen the turn or reverse it to work back toward stronger lift as the wind pushes you away.
3. Try the [split](http://localhost:8080/?start=split). Hold W, tuck with **V** just before the rock faces meet, then release V as you emerge. Folding too early costs height and steering. If you stop at the entrance, you can fold there or back out with **S**.
4. Try the [swaying branch](http://localhost:8080/?start=branch), [adult duck](http://localhost:8080/?start=ducks) and [ferry bow](http://localhost:8080/?start=ferry). Aim a little ahead of the support. Hold **W + S** to slow down and look down over the approach. Tap **L** when the perch button lights up. The duck and boat keep moving, so the heading is only a starting point. Take off with L or a flight input.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Forward, turn | W or ↑, A/D or ←/→ | Hold the scene and drag sideways |
| Climb or dive | Space/Shift or E/Q | Drag up or down |
| Coast | Release forward | Lift your finger |
| Power stroke | Tap B, hold for a burst | Tap or hold Flap |
| Fold | Hold V | Hold Fold with a second finger |
| Flare, then reverse | Hold S or ↓ | Hold Brake alone |
| Fine approach | Hold W and S together | Brake while dragging |
| Perch or launch | L | Tap the perch icon |
| Toggle forward thrust | Z, brake to cancel | Hold the scene |

Hold **W** to see gold and turquoise trails at both wingtips. **B** brightens them with each power stroke. They fade when Pip folds his wings or perches. **Pause → Wingtip trails** works with either rendering mode. The trails start off if your device requests reduced motion. You can enable them while keeping the camera steady.

**Z** frees a hand for steering. It supplies forward thrust only. **H** hides the HUD. Drag the mouse to look around and double-click to recenter. **Pause → Steady camera** removes roll, speed-based pullback and automatic pitch changes in manual flight. It defaults to the system reduced-motion preference. Obstacle clearance and heading follow remain active.

[Monsoon air](http://localhost:8080/?start=monsoon) begins above 17 m. Turn into the southwest drift or drop below the canopy. At the [falls](http://localhost:8080/?start=falls), expect alternating lift and sink in the spray. Fold briefly to reduce drift, at the cost of steering. The [thermal start](http://localhost:8080/?start=thermal) gives a longer climb before the wind arrives.

## Biology and design choices

- **Hover and flapping.** [Field observations of sunbirds](https://onlinelibrary.wiley.com/doi/10.1111/j.1600-0706.2010.18612.x/full) document both hovering and perch feeding, with differences between species. [Biewener’s review of flight muscles](https://pmc.ncbi.nlm.nih.gov/articles/PMC3130450/) describes how the large breast muscles drive the downstroke and the smaller elevator helps recover the wing. Pip can always hover, turn and climb. A tap produces a short burst, with faster beats and a finite reserve. Gliding and perching restore it quickly. The reserve measures extra effort only, so hovering never strands the player.
- **Speed and lift.** [Pennycuick’s account of gliding](https://www.sciencedirect.com/science/article/pii/S1875306X08000105) explains the exchange between height, speed and drag. [Instrumented Andean condors](https://pmc.ncbi.nlm.nih.gov/articles/PMC7395523/) spent about 1% of recorded flight time flapping. Pip borrows their ability to soar in rising air. Six fixed areas of lift make it possible to learn where to turn. The game uses a simplified energy exchange, caps forward speed at 15 m/s and keeps ordinary powered flight available. Holding dive at the waterline cannot keep adding speed.
- **Braking and fitting through gaps.** [Chickadees rapidly pitch up to dissipate energy before landing](https://pubmed.ncbi.nlm.nih.gov/26502303/). [Pigeons trade flight efficiency for stability by folding in narrow gaps](https://pmc.ncbi.nlm.nih.gov/articles/PMC4371974/). Pip flares, fans the tail and pauses before reverse. A tuck narrows collision clearance and retracts the wings while leaving the feet up. The split is 11 cm across. Effective collision diameters are 13.6 cm open and 4.2 cm folded.
- **Forgiving contact.** The player chooses the approach, speed and instant of landing. On moving supports the horizontal tolerance is 34 cm and the bird must be within half a metre above the contact point and moving at most 2.2 m/s. The claws settle over 0.18 s and follow the support. This is a generous last reach for a small bird. Boats, ducks and the swaying twig provide discrete landing points. Dry surfaces and solid branches can also be found directly below Pip.
- **Feedback and comfort.** The designers of [AER](https://www.gamedeveloper.com/design/how-i-aer-s-i-fantastic-flying-was-built-off-of-cubism-and-minimalism) made the experience of flight central. The [Paper Glider team](https://www.gamedeveloper.com/marketing/-paper-glider-uses-a-pulley-controller-to-create-a-feeling-of-flight) describes iterating its controls through playtests. Here, the broad channel and the split let the player choose the difficulty. Wing pose, moving seeds, water crests and the sound of wind convey speed and lift without a route marker. [Xbox input guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107) and [camera guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117) informed the forward toggle, alternatives to repeated tapping, fixed field of view and steady view. There is no new camera shake.

## Verification

Run `make test`. With the server running and Playwright plus Chromium available, run `node tools/playtest-flight.cjs 8080` and `node tools/playtest-flight.cjs 8080 --touch`. The browser checks drive the normal keyboard and pointer handlers at a controlled 30 Hz and read the HUD. Set PLAYWRIGHT to a local module path and CHROMIUM to a browser executable if needed. Set FRAMES to an empty directory for numbered JPEGs of a keyboard run.

On the tested build, the first dive reached the water at 13.1 m/s. The pull-up reached 6.0 m while retaining 10.4 m/s total speed. Circling with just D gained 9.4 m in 3.7 seconds. The split stopped open wings and let tucked wings through. All three moving landings and launches succeeded. The touch run used 844 × 390 landscape and 390 × 844 portrait. It included two simultaneous fingers, a branch landing and a dive into a skim.

Tests used Chromium on desktop and simulated touch. A separate real-time run exercised the map, camera setting, story entry and Jade water. There was no physical phone test, full story playthrough or independent player study. Story controls, the existing map guide and cinematic timing retain their original flight model.
