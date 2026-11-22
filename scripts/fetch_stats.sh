#!/bin/bash
set -u
ids_file="${1:-all_videos.txt}"
stats_out="${2:-data/video_stats.txt}"
log="${3:-meta/stats.log}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
touch "$stats_out"

pending_urls() {
  cut -d'|' -f1 "$ids_file" | while read -r id; do
    grep -q "^$id|" "$stats_out" || echo "https://www.youtube.com/watch?v=$id"
  done
}

fetch_stats() {
  uvx yt-dlp --skip-download --ignore-errors --js-runtimes node \
    --sleep-requests 1 --sleep-interval 2 --max-sleep-interval 4 \
    --print-to-file "%(id)s|%(view_count)s|%(timestamp)s|%(like_count)s" "$stats_out" \
    --batch-file "$1" >> "$log" 2>&1
}

urls_file="$(mktemp)"
for pass in 1 2; do
  pending_urls > "$urls_file"
  [ -s "$urls_file" ] || break
  echo "pass $pass: $(wc -l < "$urls_file") pending at $(date +%H:%M:%S)" >> "$log"
  fetch_stats "$urls_file"
done
rm -f "$urls_file"
echo "stats finished at $(date +%H:%M:%S)" >> "$log"
