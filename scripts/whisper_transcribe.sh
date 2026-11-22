#!/bin/bash
set -u
ids_file="$1"
log="$2"
model="${WHISPER_MODEL:-$HOME/.cache/whisper-cpp/ggml-large-v3-turbo.bin}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

download_audio() {
  uvx yt-dlp --no-playlist --sleep-requests 1 \
    -f "249/250/139/worstaudio/bestaudio" \
    -o "$2/audio.%(ext)s" \
    "https://www.youtube.com/watch?v=$1" >> "$log" 2>&1
}

transcribe() {
  local work="$1"
  ffmpeg -nostdin -loglevel error -i "$work"/audio.* -ar 16000 -ac 1 "$work/audio.wav" >> "$log" 2>&1 \
    && whisper-cli -m "$model" -l pl -oj -of "$work/whisper" -f "$work/audio.wav" >> "$log" 2>&1
}

process() {
  local video_id="$1"
  local work
  work="$(mktemp -d)"
  if download_audio "$video_id" "$work" && transcribe "$work"; then
    python3 -I scripts/whisper_to_json3.py "$work/whisper.json" "subs/$video_id.whisper.json3" >> "$log" 2>&1
  else
    echo "whisper failed: $video_id" >> "$log"
  fi
  rm -rf "$work"
}

cut -d'|' -f1 "$ids_file" | while read -r video_id; do
  if [ -e "subs/$video_id.whisper.json3" ]; then
    continue
  fi
  echo "whisper $video_id at $(date +%H:%M:%S)" >> "$log"
  process "$video_id" < /dev/null
  sleep $((3 + RANDOM % 4))
done
