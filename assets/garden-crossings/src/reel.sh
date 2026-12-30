set -eu
mkdir -p .work
printf "file '../views/%s-flight.mp4'\n" west east south > .work/flights.txt
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i .work/flights.txt -c copy -an -movflags +faststart views/crossings.mp4
