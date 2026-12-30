#!/bin/sh
set -eu
. ./env.sh
PYTHONPATH=cache/lib "$BLENDER_PYTHON" src/paint.py
