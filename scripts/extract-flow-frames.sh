#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Cara pakai: ./scripts/extract-flow-frames.sh <path-ke-video-google-flow.mp4>"
  exit 1
fi

INPUT_VIDEO="$1"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_MP4="$ROOT_DIR/public/media/agrosawit-explainer.mp4"
OUT_DIR="$ROOT_DIR/public/media/explainer-frames"
TARGET_FRAMES=63

if [ ! -f "$INPUT_VIDEO" ]; then
  echo "File tidak ditemukan: $INPUT_VIDEO"
  exit 1
fi

DURATION="$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$INPUT_VIDEO")"
FPS="$(python3 -c "d=float('${DURATION}'); print(f'{${TARGET_FRAMES}/max(d,0.5):.4f}')")"

echo "Durasi video: ${DURATION}s -> ekstrak ~${TARGET_FRAMES} frame (fps=${FPS})"

mkdir -p "$OUT_DIR"
rm -f "$OUT_DIR"/*.webp

ffmpeg -y -i "$INPUT_VIDEO" \
  -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0xE4E5DF" \
  -c:v libx264 -preset fast -crf 21 -g 12 -movflags +faststart -an \
  "$OUT_MP4"

ffmpeg -y -i "$OUT_MP4" \
  -vf "fps=${FPS},scale=1280:720" -frames:v "$TARGET_FRAMES" -c:v libwebp -q:v 82 \
  "$OUT_DIR/frame_%03d.webp"

COUNT="$(ls -1 "$OUT_DIR"/*.webp | wc -l)"
echo "Selesai! MP4 tersimpan di $OUT_MP4 dan ${COUNT} frame WebP siap dipakai di ScrollExplainerVideo."
