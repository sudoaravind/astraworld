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
if command -v brew >/dev/null; then
    png_root=$(brew --prefix libpng)
else
    png_root=/usr
fi
c++ -std=c++17 -O3 src/grain.cpp -I"$png_root/include" -L"$png_root/lib" -lpng -o .work/grain
.work/grain grain.png
run_background_blender() {
    nice -n 8 "$BLENDER" --background --factory-startup --threads 3 --python-exit-code 1 -P src/studio.py -- "$@"
}
run_background_blender all finish film
node src/validate.cjs
sh src/reel.sh
