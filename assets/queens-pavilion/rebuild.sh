#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p work textures views
export BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
export TMPDIR="$PWD/work" UV_CACHE_DIR="$PWD/work/uv" UV_PYTHON_INSTALL_DIR="$PWD/work/py"
export npm_config_cache="$PWD/work/npm-cache" OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
if [ ! -x work/env/bin/python ]; then
  uv venv work/env --python "${BLENDER_PYTHON:-/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13}"
fi
uv pip install --python work/env/bin/python numpy==2.6.0 scipy==1.18.1 pillow==13.0.0
npm install --no-audit --no-fund --prefix work @resvg/resvg-js@2.6.2 gltf-validator@2.0.0-dev.3.10
work/env/bin/python src/paint.py
work/env/bin/python src/wash.py
c++ -std=c++17 -O3 -ffast-math src/day.cpp -o work/day
src/run.sh build export save final alone canopy shade bolster jasmine throat reedwater breeze refuge shore island north west south east step fern lintel mat heart lanyard glide floor bud water paper tail rake
src/run.sh build export far
node src/validate.cjs Reedwater.glb Reedwater-skyline.glb
src/run.sh check far proof
src/run.sh check proof flight
work/env/bin/python src/match.py
src/movie.sh
