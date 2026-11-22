#!/bin/bash
set -u
ids_file="${1:-meta/titles.txt}"
out_dir="${2:-app/public/thumbs}"
log="${3:-meta/thumbs.log}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
mkdir -p "$out_dir"

is_done() {
  [ -s "$out_dir/$1-320.webp" ] && [ -s "$out_dir/$1-640.webp" ]
}

download() {
  curl -sf --max-time 20 -o "$2" "https://i.ytimg.com/vi/$1/$3"
}

crop_args() {
  case "$1" in
    hqdefault.jpg) echo "-crop 0 45 480 270" ;;
    *) echo "" ;;
  esac
}

quality_for() {
  case "$1" in
    320) echo 70 ;;
    *) echo 50 ;;
  esac
}

encode() {
  local source="$1" video_id="$2" crop="$3"
  for width in 320 640; do
    cwebp -quiet -q "$(quality_for "$width")" -m 6 $crop -resize "$width" "$((width * 9 / 16))" "$source" -o "$out_dir/$video_id-$width.webp" || return 1
  done
}

fetch() {
  local video_id="$1" source
  source="$(mktemp).jpg"
  for name in maxresdefault.jpg hqdefault.jpg; do
    if download "$video_id" "$source" "$name" && encode "$source" "$video_id" "$(crop_args "$name")"; then
      echo "ok $video_id $name" >> "$log"
      rm -f "$source"
      return 0
    fi
  done
  echo "failed $video_id" >> "$log"
  rm -f "$source"
}

cut -d'|' -f1 "$ids_file" | while read -r video_id; do
  is_done "$video_id" && continue
  fetch "$video_id"
  sleep 0.3
done
echo "thumbs finished $(date +%H:%M:%S)" >> "$log"
