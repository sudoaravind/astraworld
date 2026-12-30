#!/bin/sh
# Run only in this folder. Regeneration overwrites the two studies, exports and renders.
set -eu
cd "$(dirname "$0")"
mkdir -p cache/tmp cache/user exports renders
. ./env.sh
uv pip install --python "$BLENDER_PYTHON" --target "$PWD/cache/lib" --only-binary :all: --no-deps -r requirements.txt
npm install --prefix cache --no-fund --no-audit gltf-validator@2.0.0-dev.3.10
c++ -std=c++17 -O3 src/day.cpp -o cache/day
sh src/paint.sh
run_study() {
   "$BLENDER" -b --factory-startup -t 3 --python-exit-code 1 -P "$@"
}
run_study src/build.py -- far
run_study src/build.py -- units wharf aisle hall tide breeze egret light shade trade reach clay weave joinery landing dock loom bank lash mango palm sari float
sh src/surfaces.sh
node src/validate.cjs Egret Egret-skyline
run_study src/check.py -- stills film
sh src/film.sh
"$BLENDER_PYTHON" src/catalogue.py
