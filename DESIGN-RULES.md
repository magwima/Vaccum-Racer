# Vacuum Racers: rules for changes

- One page, no build step: `index.html` with three.js r128. Don't upgrade three.js or add a framework.
- Look: handcrafted arcade rally. Chunky bevelled shapes, painted metal, warm key light, cool shadows. Trucks and balls must read first.
- Shared colours: graphite #182034, ivory #FFF3D6, gold #E8B02A, cyan #27C7CF (suction), pink #EF5695, plum #392950. Each track keeps its own palette in `LEVELS`.
- Every colour goes through `lin()`, `smat()`, `bmat()` or `mat()`. r128 shows raw hex colours washed out.
- Scenery is built with `Kit` and stamped with `place()`, which groups copies so hidden ones aren't drawn. Scenery uses `sr()` (fixed), never `Math.random()`, so the course stays independent of it.
- Artwork and collisions are separate. Don't change `hx`, `hz`, `h`, ramp sizes, `cx()` or `loopPoint()` for looks.
- Keep Dave, Rosie and Dasz as they are: bodies, wheel positions and nozzle points in `TRUCK_GLB`.
- Saves live under `vacuumRacer-v2`. Add fields, never rename or remove them.
- After any change: raise `VERSION` in `sw.js` and list new files in `CORE`.
- Hover cars (`hover: true` in `TRUCKS`) have no wheels: they float on a spring in `syncModel`, skip oil, steer in the air and are lighter (`mass`). Citrus Zing stays the fastest with the best control.
- Upgrades only change the player's own copy of a vehicle (`tuned()`), never `TRUCKS` itself or the rivals.
