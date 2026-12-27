# Development progress

## Version 10, 26 December 2026

### How it's built

- **Two kinds of road.** Driving always happens in "road space": z along the road, x from the middle, y above the surface. On rally tracks that is the real world. On circuits, `js/circuit.js` moves everything into the world with `W()` (points) and `toWorld()` (objects). Laps simply carry on along z.
- **Bends** turn the car relative to the road, so the inside line really is shorter. Banking stops at the road's edge, so side routes stay level.
- **Course pieces** are copied for each lap; scenery is built once.
- **Scenery** on circuits uses the same `Kit` and `place()` as the rally tracks. `side()`, `around()` and `PATH.near()` keep it off the road.
- **Randomness:** scenery uses fixed random numbers. Obstacles vary: about a third are left out each race and the rest pick from set lanes.
- **Vehicles** are all `TRUCKS` entries with a model, pads, nozzle and exhaust points. If a model can't load, a plain pod in the same colours races instead.

### Changes by round

| Round | What changed |
| --- | --- |
| 1. Build | Circuits, six tracks, power-ups, drifting, cups, options, controllers, music |
| 2. First reviews (art and levels, gameplay, bugs and speed) | 38 findings. Fixed: racers flung away by round hazards, walls that could be skipped near side routes, side routes below the floor, an undodgeable press, a tilted train crossing, drifting that cost time, an Easy that wasn't easy, an unreachable ball star, R restarting by accident, short laser warnings, no shortcut signs |
| 3. Second review | 9 findings, all but one fixed: a held key skipped the results, rivals missed shortcuts, name boards hidden by their beams, blocks at shortcut exits, Mega Vacuum bouncing off moving hazards, tips hidden from returning players, a jolt at the end of side routes, old empty saves |
| 4. New vehicles | Dragon, Avocado and Pineapple replaced the trucks; wheels, wheel code and old models removed; oil now affects everyone; new title poster, icon, portraits and track pictures; rivals eased because they now use shortcuts properly |
| 5. Third review | 10 findings, all worked on: side-route bends, see-through rivals, balance, phone layout, icon. See `PLAYTEST_REPORT.md` |

### Picking this up again

Read `DESIGN-RULES.md`, then `KNOWN_ISSUES.md`. To test without a player, step the game's clock and let `aiInput(player)` drive.

## Version 12, 26 December 2026

- Four more vehicles, unlocked with points: Coco 1,500, Grape 3,000, Mite 6,000, Dune 20,000.
- Dune won 39 of 40 test races with a clumsy automated driver before a last easing of its rivals, and all 16 after it.
- Three drivers for any vehicle, with their own stats, outfits, reactions and celebrations. Posing five drivers takes about 0.14 ms a frame on the test computer.
- After the finish the camera swings round to show the driver.
- Checked by automated races and pictures. Not yet played by a person, and not yet independently reviewed.

## Version 13, 26 December 2026

- New title poster and link preview: Bobby in Grape, Lupe in Dune and Milo in Coco, with Mite behind. The cars and drivers are the game's own models.
- All ten cars and all three drivers started as Michael's own paintings.

## Version 14, 26 December 2026

- Full screen: the F key, plus a labelled button on the title poster, in the garage, during a race and in the pause menu. Leaving full screen with Esc during a race pauses it. The buttons are hidden where the browser has no full screen (iPhone) and in the installed app.
- Garage: fits windows from 641 to 1240 px wide again (the driver cards had made it too wide), and RACE! stays on screen on tablets.

## Version 15, 26 December 2026

- The game's main address is now https://smudgeman.com/vacuum-racers/, inside the portfolio repository (`vacuum-racers/`). The GitHub Pages address still works. This repository stays the original: after a change here, run `./copy-to-portfolio.sh ../portfolio`, then commit and push both.
- The offline clean-up only removes this game's own caches, so other sites and games on the same address keep theirs.

## Version 16, 27 December 2026

- **Freezes in the cups fixed.** Three causes, all of them the graphics card rebuilding every material at once: rivals' real headlights switching on and off on night tracks (Neon District, Scrapyard Night), "auto" graphics turning shadows off mid-race, and everything being rebuilt on the first frame of each race. Measured over two full cups: up to 85 rebuilds in one race before, none now.
- A loading card ("Turbo Cup, race 2 of 3") prepares a track completely before the countdown: pictures, materials and shapes (`js/load.js`). Materials are kept between races.
- One bad frame can no longer stop the game loop.
- Night tracks have one real light instead of five; rivals throw a painted pool of light.
- New picture finish (`js/post.js`): glow on neon, flames and lamps, a colour finish per track, speed blur at the edges while boosting (off with reduced motion). It steps down by itself on slow devices, and very sharp screens draw a sensible number of pixels.
- Cup rivals are picked from cars that have finished loading, so no plain stand-ins.
- Rule: never change the number of lights, or switch shadows on or off, during a race.

## Version 17, 27 December 2026

- Same game as 16 under new file addresses, because a web cache had kept a wrong copy of one file. After publishing, wait for the deployment to finish before opening a new `?v=` address.
