#!/bin/sh
# Run in a fresh Blender process. Rebuilding replaces the generated files here.
set -eu
cd "$(dirname "$0")"
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
BLENDER_PYTHON=${BLENDER_PYTHON:-/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13}
export UV_CACHE_DIR="$PWD/.work/uv-cache"
mkdir -p .work/tmp views textures
export TMPDIR="$PWD/.work/tmp"
export PYTHONPYCACHEPREFIX="$PWD/.work/pycache"
export BLENDER_USER_RESOURCES="$PWD/.work/user"
if [ ! -f .work/dependencies.txt ] || ! cmp -s requirements.txt .work/dependencies.txt; then
    uv pip install --python "$BLENDER_PYTHON" --target "$PWD/.work/lib" --only-binary :all: --no-deps -r requirements.txt
    cp requirements.txt .work/dependencies.txt
fi
run_blender() {
    "$BLENDER" --background --factory-startup --python-exit-code 1 --python "$@"
}
run_blender src/paint.py
run_blender src/gouache.py
run_blender src/wash.py
run_blender src/scaffold.py
run_blender src/bake.py
run_blender src/build.py -- export save "$@"
run_blender src/inspect_glb.py -- still
