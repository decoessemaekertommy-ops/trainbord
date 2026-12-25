#!/usr/bin/env bash
# Prepares a demo video for the app: no sound, 960x540, small, with a poster from halfway (the lowest point of a squat).
# Usage: scripts/add-exercise-video.sh <video.mp4> <slug of the exercise> [second for the poster]
# Copies it to the live build (v2) too, so no rebuild is needed. Then: migration that sets exercises.media, commit, push.
set -euo pipefail
in=$1 slug=$2; cd "$(dirname "$0")/.."
[[ $slug =~ ^[a-z0-9-]+$ ]] || { echo "bad slug: $slug" >&2; exit 1; }
at=${3:-$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in" | awk '{print $1/2}')}
out=apps/web/public/media/exercises; vf="scale=960:540:force_original_aspect_ratio=increase,crop=960:540"
ffmpeg -v error -y -i "$in" -an -map_metadata -1 -vf "$vf" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart "$out/$slug.mp4"
ffmpeg -v error -y -ss "$at" -i "$in" -vf "$vf" -frames:v 1 -q:v 4 "$out/$slug.jpg"
mkdir -p v2/media/exercises; cp "$out/$slug".{mp4,jpg} v2/media/exercises/
ls -l "$out/$slug".*
