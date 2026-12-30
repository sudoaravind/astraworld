#!/bin/sh
set -eu
ffmpeg -loglevel error -y -framerate 24 -i cache/flight/%04d.png -frames:v 240 -an -c:v libx264 -threads 3 -preset medium -crf 16 -pix_fmt yuv420p -movflags +faststart render/Flight.mp4
