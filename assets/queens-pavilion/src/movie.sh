#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
ffmpeg -nostdin -loglevel error -y -framerate 24 -i work/frames/%04d.png -frames:v 144 -c:v libx264 -crf 16 -preset medium -threads 3 -pix_fmt yuv420p -movflags +faststart views/flight.mp4
