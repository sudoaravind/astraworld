#!/bin/sh
# Run after the full-detail study, which leaves the exact source faces in cache.
set -eu
cd "$(dirname "$0")/.."
. ./env.sh
for input in cache/forms.bin cache/sun.dat cache/plates.raw exports/Egret.glb; do
  test -s "$input" || { echo "Missing $input. Rebuild the study first." >&2; exit 1; }
done
node src/check-axes.mjs
c++ -std=c++17 -O3 src/roof-light.cpp -o cache/roof-light
node src/field.mjs
node src/strokes.mjs
if [ "${1:-}" = "--install" ]; then
  cp exports/river-market-light.png exports/river-market-strokes.png ../../web/models/
fi
