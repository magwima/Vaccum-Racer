# Playtest report

Tested on 26 December 2026 on a computer without a graphics card, by automated drivers, screenshots and independent reviewers. **Nobody has played this version by hand yet**, so feel, sound and real frame rate are not judged here.

## Final build, automated

| Check | Result |
| --- | --- |
| Every vehicle on every track (60 full races) | All finished. No racer under the road, no broken positions |
| Jumps in position (48 races, human-like driver) | None |
| Speed on side routes | Close to true speed, no wall contact by rivals. The largest spikes, 1.6 to 1.7 times on Kitchen Chaos and Dust Devil, last one frame; their cause wasn't traced (before the fix, up to 2.6 times) |
| Old saves (Dave, Rosie, Dasz, empty, unknown vehicle) | Load, and upgrades move to the new vehicles |
| Offline after the first visit | Works, all 40 files cached |
| All models blocked | The race still runs, with plain pods |
| Whole Home Cup | Runs from the first race to the trophy |
| Garage and results at 1280×720, 844×390, 390×844 | Nothing cut off |
| Rivals and shortcuts | On all six circuits, rivals that want a shortcut now nearly always get in (before: 7 of 25 on Dust Devil, 2 of 27 on Vacuum Factory) |

## Difficulty, human-like driver in Avocado, no drifting, 16 races each

| Rivals | Average place (of 5) |
| --- | --- |
| Easy | 2.6 |
| Normal | 3.1 |
| Hard | 3.8 |

## Drawing cost, low graphics (average / highest triangles, thousands)

Vacuum Factory 203 / 303, Garden Mayhem 182 / 237, Dust Devil 138 / 181, Toybox Turbo 122 / 182, Kitchen Chaos 114 / 192, Neon District 78 / 102. Real frames per second: not measured. Taken before the vehicles changed; the new ones are about the same size as the hover cars.

## Reviews

Three rounds, by separate reviewers that hadn't built the parts they judged. They can't feel or hear the game either.

1. **Art and levels, gameplay, bugs and speed (three reviewers):** 38 findings. The serious ones are fixed.
2. **Whole game (one reviewer):** 9 findings. Eight fixed, one small one is in `KNOWN_ISSUES.md`.
3. **New vehicles and the fixes (one reviewer):** 10 findings, all worked on:

| Finding | What was done |
| --- | --- |
| Vehicles lurched sideways in side-route bends | The road now turns vehicles along the side route; two of the bends are gentler |
| Rivals hid the player at the start | A rival between the camera and you turns see-through |
| Citrus had no weak side | Less suction. Still the fastest with the best control |
| Upgrades removed the challenge | Rivals gain part of the speed you buy |
| Bodies cut into side-route barriers | Barriers moved out by 1.3 m |
| Garage and results cut off on a phone held sideways | Both rearranged |
| Icon didn't match the game | New one with Dragon |
| "GO!" shown twice, name boards behind the timer, two bars too short | Fixed |

After these fixes the automated checks above were run again. The reviewers have not scored the fixed version.
