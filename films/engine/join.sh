#!/bin/bash
# 把几次渲染留下的无损分段拼成一条，不用重渲。用法：SND=混音.wav bash engine/join.sh 输出.mp4 分段目录1 分段目录2 …
# 分段目录就是 render.js 的 SEG；按片中先后排列。SND 不写就是无声
set -e; out=$1; shift; L=$(mktemp); trap 'rm -f "$L"' EXIT
for d in "$@"; do cat "$d/l.txt"; echo; done > "$L"
A=(); M=(); [ -n "$SND" ] && { A=(-i "$SND"); M=(-map 1:a -c:a aac -b:a 320k -ar 48000); }
ffmpeg -v error -y -f concat -safe 0 -i "$L" "${A[@]}" -map 0:v "${M[@]}" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -profile:v high -preset slow -crf "${CRF:-19}" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart "$out"
echo "完成 $out"
