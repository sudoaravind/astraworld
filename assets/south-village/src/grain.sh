#!/bin/sh
# Encode the three linear data fields together. Keep all channels independent.
set -eu
.work/wash plate
ffmpeg -v error -y -f rawvideo -pixel_format rgb24 -video_size 1536x1536 \
  -i .work/grain.rgb -frames:v 1 -threads 1 -pred mixed .work/village-grain.png
