#!/bin/sh
# Run from a terminal in a copy of the asset folder. Never drives a foreground Blender.
set -eu
cd "$(dirname "$0")"
mkdir -p .work views
export TMPDIR="$PWD/.work" PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export npm_config_cache="$PWD/.work/npm"
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
cp src/package.json src/package-lock.json .work/
npm ci --prefix .work --no-fund --no-audit --ignore-scripts
run_background_blender() {
    nice -n 8 "$BLENDER" --background --factory-startup --threads 3 --python-exit-code 1 -P src/studio.py -- "$@"
}
run_background_blender all finish
run_background_blender all check film
node src/validate.cjs
sh src/reel.sh
