#!/bin/bash
set -u
ids_file="${1:-all_videos.txt}"
stats_out="${2:-data/video_stats.txt}"
log="${3:-meta/stats.log}"
batch_size=100
rate_limit_pause=3600
max_rounds=40
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
touch "$stats_out"

pending_urls() {
  awk -F'|' 'NR == FNR { done[$1] = 1; next } !($1 in done) { print "https://www.youtube.com/watch?v=" $1 }' "$stats_out" "$ids_file"
}

fetch_stats() {
  uvx yt-dlp --skip-download --ignore-errors --js-runtimes node \
    --sleep-requests 2 --sleep-interval 5 --max-sleep-interval 10 \
    --print-to-file "%(id)s|%(view_count)s|%(timestamp)s|%(like_count)s" "$stats_out" \
    --batch-file "$1" >> "$log" 2>&1
}

was_rate_limited() {
  tail -n "+$(($1 + 1))" "$log" | grep -q "rate-limited"
}

batch_file="$(mktemp)"
for round in $(seq 1 "$max_rounds"); do
  pending_urls | head -n "$batch_size" > "$batch_file"
  [ -s "$batch_file" ] || break
  echo "round $round: $(pending_urls | wc -l) pending at $(date +%H:%M:%S)" >> "$log"
  log_lines="$(wc -l < "$log")"
  fetch_stats "$batch_file"
  if was_rate_limited "$log_lines"; then
    echo "rate limited, pausing $rate_limit_pause s" >> "$log"
    sleep "$rate_limit_pause"
  fi
done
rm -f "$batch_file"
echo "stats finished at $(date +%H:%M:%S)" >> "$log"
