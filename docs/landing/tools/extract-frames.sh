#!/usr/bin/env bash
# Extracts review frames from a scroll recording, matching the layout of reference/frames/.
# Usage: tools/extract-frames.sh <video> <out-dir>
# Needs ffmpeg.
set -euo pipefail
video="${1:?video path}"
out="${2:?output dir}"
mkdir -p "$out/overview" "$out/60fps"

# One frame per second as a contact sheet, plus every frame at 10fps for scanning.
ffmpeg -v error -y -i "$video" -vf "fps=1,scale=400:-1,tile=6x4" -frames:v 1 "$out/contact-sheet.jpg"
ffmpeg -v error -y -i "$video" -vf "fps=10,scale=800:-1" -q:v 3 "$out/overview/f_%04d.jpg"

# Full 60fps frames of a window you want to inspect closely:
#   START=4.2 DUR=0.6 CROP=480:560:600:400 tools/extract-frames.sh video out
if [[ -n "${START:-}" ]]; then
  ffmpeg -v error -y -ss "$START" -t "${DUR:-0.6}" -i "$video" \
    ${CROP:+-vf "crop=$CROP"} -q:v 2 "$out/60fps/f_%04d.jpg"
fi
echo "Frames written to $out"
