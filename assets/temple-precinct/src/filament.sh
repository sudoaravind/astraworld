#!/bin/bash
# Run in the asset directory. The game shares this texture among all flight meshes.
set -euo pipefail
c++ -O3 -std=c++17 src/filament.cpp -o .work/filament
.work/filament | .work/venv/bin/python -c 'from PIL import Image
import sys
Image.frombytes("RGB",(1024,1024),sys.stdin.buffer.read()).save("art/Filament.png")'
