#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export TMPDIR="$PWD/work/" OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1 BLENDER_USER_CONFIG="$PWD/work/config" BLENDER_USER_RESOURCES="$PWD/work/user"
exec nice -n 10 "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup -t 3 --python-exit-code 1 -P "src/$1.py" -- "$@"
