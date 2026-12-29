#!/bin/bash
# 渲染里海小样：分两段同时渲，再接起来。
python3 film.py v 0 2 & python3 film.py v 1 2; wait
printf "file part0.mp4\nfile part1.mp4\n" > l.txt
ffmpeg -y -v error -f concat -safe 0 -i l.txt -c copy -movflags +faststart caspian.mp4
