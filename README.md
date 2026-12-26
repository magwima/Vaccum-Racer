# Vacuum Racers

A 3D arcade racing game in the browser. Pick one of ten hovering vacuum racers and race four rivals over ten tracks and three cups. Suck up balls to charge your boost, drift through the bends, and use ten vacuum-powered power-ups to get ahead.

| Cup | Tracks |
| --- | --- |
| Home Cup | Kitchen Chaos, Toybox Turbo, Garden Mayhem (three laps each) |
| Turbo Cup | Dust Devil, Neon District, Vacuum Factory (three laps each) |
| Rally Cup | Dusty Dunes, Canyon Twist, Scrapyard Night, Stunt Peaks (start to finish) |

Play: https://smudgeman.com/vacuum-racers/ (also at https://magwima.github.io/Vaccum-Racer/)

## Vehicles

None of them has wheels. They float on their pads, lean into bends and can steer a little in the air.

| Vehicle | Best at | Talent |
| --- | --- | --- |
| Avocado | Good at everything, easy to drive | Lucky: gets better power-ups |
| Pineapple | Heavy, strongest suction | Shoves everyone harder |
| Dragon | Second fastest | Balls give 25% more boost |
| Citrus Zing | Fastest, best control | Longer drift boosts |
| Sunset Sprint | Smooth, good suction | Mud, oil and slicks do less |
| Mantis Moto | Quickest start, slim | Stronger tow behind rivals |
| Coco (1,500 points) | Tough and quick | Hits barely slow it |
| Grape (3,000 points) | Strongest suction | Balls earn double points |
| Mite (6,000 points) | Sharp start and handling | Boost refills by itself |
| Dune (20,000 points) | Everything | The perfect car: every talent, smashes blocks, ignores tricks |

The last four are locked until you buy them in the garage with points from racing. Prices are `price` in `TRUCKS`.

## Drivers

Any driver can sit in any vehicle. Each one changes how it drives a little.

| Driver | Style | Effect |
| --- | --- | --- |
| Milo "The Duke" Hatch | Heavy, stays cool | Faster and hard to shove, slower off the line |
| Lupe "Lucky" Vega | Light, throws herself into bends | Sharper in bends, easy to shove |
| Bobby "Bolt" Rivet | Quick, never sits still | Jumps off the line, sucks harder |

Their movement isn't recorded. Springs react to the car's real motion, and arms and legs reach for the wheel and pedals by themselves (`js/drivers.js`). To fit a new vehicle, add its seat and steering wheel to `SEATS`.

## Controls

| | Keyboard | Controller |
| --- | --- | --- |
| Steer, gas, brake | W A S D or the arrow keys | Left stick, A or right trigger, B or left trigger |
| Drift | K or X (or brake while steering) | Right bumper |
| Use a power-up | E, L or C | Left bumper |
| Vacuum | Space | X |
| Boost | Shift | Y |
| Pause, restart, sound | P, R, M | Start |
| Full screen | F, or the Full screen button | |

- **Phone or tablet:** use the on-screen buttons. The gas is always on. Sideways works best.
- **Change the keys:** Options, then Controls.
- **Make it easier or harder:** Options has easy, normal and hard rivals, steering help and always-on gas.
- **Install it:** open the game in Chrome or Safari and choose "Add to Home Screen" or "Install app". After the first visit it also works offline.

## Power-ups

Drive through a canister to get one. The further back you are, the stronger they tend to be.

| Power-up | What it does | How to deal with it |
| --- | --- | --- |
| Dust Bomb | Throws a blinding cloud ahead (behind you when you lead) | Drive round the cloud, or use a shield |
| Turbo Suction | A big burst of speed | |
| Suction Missile | Chases the racer in front | Shield, a jump, or put an obstacle in its way |
| Static Shock | Slows everyone near you and stops their power-ups | Keep your distance |
| Bubble Shield | Blocks one hit | |
| Trash Trap | Drops junk behind you | Steer round it |
| Reverse Suction | Blows nearby rivals away | Keep your distance |
| Magnetic Pulse | Pulls balls and canisters in from far away | |
| Soap Slick | Leaves a slippery trail | Steer round it |
| Mega Vacuum | Huge, heavy and hard to stop | Keep out of the way |

After a hit you can't be hit again for a moment.

## Points and upgrades

Every race earns points for balls, tricks, drifts, hits, new stars and your place (more on harder tracks). They are added at the finish. A cup pays 300, 180, 100, 40 or 20 extra.

Spend them in the garage. Each vehicle has five upgrade levels for top speed, start, handling and suction, costing 100, 150, 250, 400 and 600 points. The numbers are in `UP_COST`, `STATS` and the `_POINTS` values near the top of `index.html`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Styles, screens and the core of the game: driving, rivals, rally tracks, camera |
| `js/circuit.js` | The closed 3D circuits: laps, hills, banked bends and side routes |
| `js/build.js` | Builds a circuit's road, barriers, floor and tunnels, and the tools for placing scenery |
| `js/tracks.js` | The six circuits: layout, colours, scenery and hazards |
| `js/items.js` | Power-ups, drifting, slipstreams, hazard areas and how rivals use them |
| `js/music.js` | Music and place sounds, made in code |
| `js/grandprix.js` | Cups, options, keys, controllers and the race display |
| `three.min.js`, `GLTFLoader.js` | three.js r128 and its model loader (MIT licence, see `LICENSE-three.txt`) |
| `js/drivers.js` | The three drivers: seats, movement, outfits, picker |
| `models/*.glb` | The ten vehicles and three drivers. `pads` in `TRUCK_GLB` says where they float |
| `img/` | Track pictures and vehicle portraits for the garage and results |
| `fonts/` | Bungee and Nunito (SIL Open Font License, see `LICENSE-fonts.txt`) |
| `poster.jpg`, `og-image.jpg` | The poster on the title screen, and its crop for link previews |
| `sw.js` | Lets the game work offline after the first visit |
| `manifest.webmanifest`, icons | App name and icons for installing |
| `DESIGN-RULES.md` | The look and the rules to keep when changing the game |
| `.nojekyll` | Tells GitHub Pages to publish the files exactly as they are |

The scenery, music and sounds aren't files. They are made in code, so they add very little to the download.

## Updating the game

Change the files, then raise the version number in three places, all the same: `VERSION` and the `?v=` list in `sw.js`, and `?v=` after each `js/` file in `index.html`. That tells players' browsers to fetch the new version. Add any new file to the `CORE` list in `sw.js`, so it works offline.

## Project notes

`DEVELOPMENT_PLAN.md`, `DEVELOPMENT_PROGRESS.md`, `QUALITY_SCORECARD.md`, `PLAYTEST_REPORT.md` and `KNOWN_ISSUES.md` record what was built, how it was tested and what is left.

Game design by Dasz. 3D graphics: three.js, © 2010–2021 three.js authors, MIT licence.
