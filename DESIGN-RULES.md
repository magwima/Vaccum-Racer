# Vacuum Racers: rules for changes

- One page, no build step: `index.html` with three.js r128. Don't upgrade three.js or add a framework.
- Look: handcrafted arcade rally. Chunky bevelled shapes, painted metal, warm key light, cool shadows. Vehicles and balls must read first.
- Shared colours: graphite #182034, ivory #FFF3D6, gold #E8B02A, cyan #27C7CF (suction), pink #EF5695, plum #392950. Each track keeps its own palette in `LEVELS`.
- Every colour goes through `lin()`, `smat()`, `bmat()` or `mat()`. r128 shows raw hex colours washed out.
- Scenery is built with `Kit` and stamped with `place()`, which groups copies so hidden ones aren't drawn. Scenery uses `sr()` (fixed), never `Math.random()`, so the course stays independent of it.
- Artwork and collisions are separate. Don't change `hx`, `hz`, `h`, ramp sizes, `cx()` or `loopPoint()` for looks.
- No vehicle has wheels. Bodies, pad positions, nozzle and exhaust points are in `TRUCK_GLB`.
- Saves live under `vacuumRacer-v2`. Add fields, never rename or remove them. Vehicles saved under old names (dave, rosie, dasz) are moved to their replacements when a save loads.
- Vehicles float on a spring in `syncModel`, slide on oil and steer a little in the air. `mass` says how easily they are pushed. Of the free vehicles, Citrus Zing stays the fastest with the best control. Dune costs 20,000 points and always wins: keep it above every fully upgraded vehicle, and never let it race as a rival.
- Upgrades only change the player's own copy of a vehicle (`tuned()`), never `TRUCKS` itself or the rivals.
- Circuits (`path` in a level) are closed 3D roads. Position things in road space and let `toWorld()` or `place()` move them. Use `side()` or `around()` for scenery, never raw offsets on the inside of a bend.
- Every circuit keeps its own palette, floor, barrier shape, set pieces, hazards and music. Leave at least one free lane and about a second of warning before any hazard.
- Green SHORTCUT boards are used for side routes and nothing else.
- A hit gives 3.2 seconds of safety. Don't add anything that can hit a player twice in a row.
- After any change: raise the version in `sw.js` (`VERSION` and the `?v=` list) and in `index.html` (`?v=`), all the same number.

## Drivers

- Every vehicle needs an entry in `SEATS` (`js/drivers.js`). Check both hands touch the wheel for all three drivers.
- Body motion always comes from the car's motion through springs. Don't add recorded animations.
- Milo moves least, Lupe leans most, Bobby bounces most. Keep that difference.
- No two racers in a race wear the same outfit.
