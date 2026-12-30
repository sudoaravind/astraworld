#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p cache export render
export TMPDIR="$PWD/cache" PYTHONDONTWRITEBYTECODE=1
export BLENDER_USER_CONFIG="$PWD/cache/config" BLENDER_USER_EXTENSIONS="$PWD/cache/extensions"
export XDG_CACHE_HOME="$PWD/cache" OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
cp src/package.json src/package-lock.json cache/
npm ci --prefix cache --cache "$PWD/cache/npm" --ignore-scripts --no-fund --no-audit
node src/art.cjs
node src/surface.cjs
node src/canopy.cjs
node src/backdrop.cjs
sh src/compile.sh
palace_studio() {
  "$BLENDER" --background --factory-startup --threads 3 --python-exit-code 1 --python "$PWD/src/background.py" -- "$@"
}
palace_studio build far Three_courts
palace_studio build
palace_studio check far still
palace_studio check still
node src/validate.cjs
node src/measure.cjs
palace_studio render Standard Lintel River Silk North_court Screen Gate Aisle Three_courts Threshold Lantern Portico Banners Wing Rooms East_doorway Water_stairs Courtyard The_turn Parakeet Ridge Joinery Pool Audience Long_view West_gallery Kolam First_light
if [ "${1:-}" = "flight" ]; then
  palace_studio check flight
  sh src/encode.sh
  shasum -a 256 Palace.blend export/*.glb export/Palace-grain.png render/Flight.mp4 > export/SHA256SUMS
  node src/gallery-check.cjs
fi
