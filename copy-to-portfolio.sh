#!/bin/sh
# Copies the playable game (no notes or documents) into the portfolio, where it is served at smudgeman.com/vacuum-racers/
set -e
cd "$(dirname "$0")"
to="${1:?Usage: ./copy-to-portfolio.sh path/to/portfolio}/vacuum-racers"
rm -rf "$to"; mkdir -p "$to"
cp -R fonts img js models "$to/"
cp index.html sw.js manifest.webmanifest three.min.js GLTFLoader.js LICENSE-three.txt poster.jpg og-image.jpg icon.svg icon-192.png icon-512.png apple-touch-icon.png "$to/"
