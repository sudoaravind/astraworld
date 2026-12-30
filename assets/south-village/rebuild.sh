#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p .work/frames review models study
export TMPDIR="$PWD/.work" XDG_CACHE_HOME="$PWD/.work" UV_CACHE_DIR="$PWD/.work/uv"
export PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
npm install --prefix "$PWD/.work" --cache="$PWD/.work/npm" --no-audit --no-fund --ignore-scripts gltf-validator@2.0.0-dev.3.10 @resvg/resvg-js@2.6.2
sh src/compile.sh
"$BLENDER" -b --factory-startup -t 3 --python-exit-code 1 --python src/batch.py -- 'build Reed 2560 all proof,build Rain 3072 all proof,build Indigo 2560 all proof,build Sheaf 3072 all proof,build Lac 3072 all proof,build Lane 4096 stills,verify check,skyline check,flight movie'
node src/validate.cjs
python3 src/routes.py
uv run --no-project --python /usr/bin/python3 --with pillow==11.3.0 --with numpy==2.0.2 src/compare.py
sh src/encode.sh
