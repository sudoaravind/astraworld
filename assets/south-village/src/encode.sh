set -eu
ffmpeg -hide_banner -loglevel error -y -threads 2 -framerate 24 -start_number 1 -i .work/frames/%04d.png -frames:v 180 -an -c:v libx264 -crf 16 -pix_fmt yuv420p -preset medium -threads 3 -movflags +faststart review/Flight.mp4
ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames,width,height,duration -of json review/Flight.mp4
