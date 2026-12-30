#!/bin/sh
set -eu
cd "$(dirname "$0")"
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
PYTHON=${BLENDER_PYTHON:-/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13}
WORK="$PWD/../.work/fig"
export BLENDER_USER_RESOURCES="$WORK/resources" TMPDIR="$WORK/tmp"
export UV_CACHE_DIR="$WORK/cache" PYTHONPYCACHEPREFIX="$WORK/pycache"
mkdir -p "$TMPDIR"
uv pip install --python "$PYTHON" --target "$WORK/lib" --only-binary :all: --no-deps -r requirements.txt
build() {
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python "$1"
}
if [ "${1:-}" != paint ]; then
  build sculpt.py
fi
build pigment.py
build pack.py
