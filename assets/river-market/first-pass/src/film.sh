#!/bin/sh
set -eu
ffmpeg -nostdin -v error -y -framerate 24 -start_number 0 -i cache/flight/%04d.png -frames:v 144 -an -c:v libx264 -crf 15 -preset fast -threads 2 -pix_fmt yuv420p -movflags +faststart renders/passage.mp4
