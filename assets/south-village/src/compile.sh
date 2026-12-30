set -eu
export TMPDIR="$PWD/.work" CLANG_MODULE_CACHE_PATH="$PWD/.work/clang"
c++ -std=c++17 -O3 -ffast-math src/wash.cpp -o .work/wash
sh src/grain.sh
node src/art.cjs
