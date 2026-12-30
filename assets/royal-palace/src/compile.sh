#!/bin/sh
set -eu
export TMPDIR="$PWD/cache"
export CLANG_MODULE_CACHE_PATH="$PWD/cache/modules"
c++ -ffast-math -O3 -std=c++17 src/bake.cpp -o cache/bake
