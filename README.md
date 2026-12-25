# Vacuum Racers

A 3D racing game in the browser. Pick Dave, Rosie or Dasz and race across four tracks: Dusty Dunes, Canyon Twist, Scrapyard Night and Stunt Peaks. Suck up balls to charge your boost, smash rivals to make them spill, fly over ramps and drive round the loops.

Play: https://magwima.github.io/Vaccum-Racer/

## Controls

- **Computer:** W A S D or the arrow keys to drive, Space to vacuum, Shift or E to boost, P to pause, M for sound, R to restart.
- **Phone or tablet:** use the on-screen buttons. The gas is always on. Sideways works best.
- **Install it:** open the game in Chrome or Safari and choose "Add to Home Screen" or "Install app". After the first visit it also works offline.
- **Options:** graphics level (Auto lowers it by itself if the game runs slowly) and reduced camera shake.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The game: styles, screens and code |
| `three.min.js`, `GLTFLoader.js` | three.js r128 and its model loader (MIT licence, see `LICENSE-three.txt`) |
| `models/mini.glb`, `mini-wheel.png`, `mini-tread.jpg` | Dave's yellow rally Mini, MOONBEAM, and its wheel pictures |
| `models/rosie.glb` | Rosie |
| `models/dasz.glb`, `dasz-wheel.glb` | Dasz and his red wheel |
| `models/dave.glb` | Dave's first truck. Not used by the game now |
| `img/` | Track pictures and truck portraits for the garage and results |
| `fonts/` | Bungee and Nunito (SIL Open Font License, see `LICENSE-fonts.txt`) |
| `poster.jpg`, `og-image.jpg` | The poster on the title screen, and its crop for link previews |
| `sw.js` | Lets the game work offline after the first visit |
| `manifest.webmanifest`, icons | App name and icons for installing |
| `DESIGN-RULES.md` | The look and the rules to keep when changing the game |
| `.nojekyll` | Tells GitHub Pages to publish the files exactly as they are |

The scenery isn't in files. It is built in code from bevelled parts (section 5 of `index.html`), so it adds nothing to the download.

## Updating the game

Change the files, then open `sw.js` and raise the number in `VERSION` (for example `vacuum-racer-v7` to `vacuum-racer-v8`). That tells players' browsers to fetch the new version. Add any new file to the `CORE` list there, so it works offline.

Game design and characters by Dasz. 3D graphics: three.js, © 2010–2021 three.js authors, MIT licence.
