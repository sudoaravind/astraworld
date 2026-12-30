#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .work/{config,jobs} views models art
export TMPDIR="$PWD/.work" UV_CACHE_DIR="$PWD/.work/cache" UV_PYTHON_INSTALL_DIR="$PWD/.work/py"
export npm_config_cache="$PWD/.work/npm-cache" BLENDER_USER_CONFIG="$PWD/.work/config"
export PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
if [ ! -e .work/venv/bin/python ]; then uv venv --python 3.12 .work/venv; fi
uv pip install --python .work/venv/bin/python pillow==13.0.0 numpy==2.6.0
npm install --prefix .work --no-audit --no-fund @resvg/resvg-js@2.6.2 gltf-validator@2.0.0-dev.3.10
.work/venv/bin/python src/gild.py
node src/draw.cjs
bash src/filament.sh
nice -n 9 .work/venv/bin/python src/backdrop.py
c++ -std=c++17 -O3 src/paint.cpp -o .work/paint
nice -n 9 .work/venv/bin/python src/stone.py Walk Quiet Turn Wall Threshold Crown Vault Lotus Square Pool
function run_precinct_studio {
    nice -n 9 "$BLENDER" --background --factory-startup --threads 3 --python-exit-code 1 --python "$PWD/src/session.py" -- "$@"
}
run_precinct_studio studio every save final all
run_precinct_studio check
run_precinct_studio passage final
run_precinct_studio review
run_precinct_studio bank every final
run_precinct_studio reopen
node src/validate.cjs
.work/venv/bin/python src/catalogue.py
