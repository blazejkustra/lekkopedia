#!/bin/bash
set -u
ids_file="$1"
titles_out="$2"
log="$3"
sleep_seconds="${4:-3}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

unavailable=meta/unavailable.txt
first_backoff=600
max_backoff=1800
max_rate_limit_retries=3
touch "$unavailable" "$titles_out"

is_done() {
  ls "subs/$1".*.json3 >/dev/null 2>&1 \
    || grep -q "^$1|" "$titles_out" \
    || grep -q "^$1 " "$unavailable"
}

pending_urls() {
  cut -d'|' -f1 "$ids_file" | while read -r id; do
    is_done "$id" || echo "https://www.youtube.com/watch?v=$id"
  done
}

run_ytdlp() {
  uvx yt-dlp --skip-download --no-simulate --abort-on-error \
    --write-auto-subs --write-subs --sub-langs "pl,pl-orig" --sub-format json3 \
    --sleep-requests 1 --sleep-interval "$sleep_seconds" --max-sleep-interval "$((sleep_seconds * 2))" \
    --js-runtimes node \
    --extractor-args "youtube:lang=pl" \
    -o "subs/%(id)s.%(ext)s" \
    --print-to-file "%(id)s|%(upload_date)s|%(duration)s|%(title)s" "$titles_out" \
    --batch-file "$1" >> "$log" 2>&1
}

last_error_since() {
  tail -n "+$(($1 + 1))" "$log" | grep '^ERROR' | tail -1
}

error_video_id() {
  sed -n 's/^ERROR: \[youtube\] \([^:]*\):.*/\1/p' <<< "$1"
}

is_sign_in_error() {
  grep -qiE 'potwierdzić swój wiek|confirm your age|age-restricted' <<< "$1"
}

is_rate_limit_error() {
  grep -qiE 'później|try again later|429|rate.limit|botem|not a bot' <<< "$1"
}

mark_unavailable() {
  echo "$1 $2" >> "$unavailable"
  echo "marked $1 unavailable: $2" >> "$log"
}

urls_file="$(mktemp)"
backoff=$first_backoff
last_failed_id=""
same_id_failures=0

while pending_urls > "$urls_file" && [ -s "$urls_file" ]; do
  echo "pending: $(wc -l < "$urls_file") at $(date +%H:%M:%S)" >> "$log"
  log_lines="$(wc -l < "$log")"
  if run_ytdlp "$urls_file"; then
    break
  fi
  error="$(last_error_since "$log_lines")"
  video_id="$(error_video_id "$error")"
  if [ -z "$video_id" ]; then
    echo "unparsed failure, sleeping $backoff s" >> "$log"
    sleep "$backoff"
    continue
  fi
  if is_sign_in_error "$error"; then
    mark_unavailable "$video_id" "sign-in: ${error#*: }"
    continue
  fi
  if [ "$video_id" = "$last_failed_id" ]; then
    same_id_failures=$((same_id_failures + 1))
  else
    last_failed_id="$video_id"
    same_id_failures=1
    backoff=$first_backoff
  fi
  if ! is_rate_limit_error "$error" || [ "$same_id_failures" -gt "$max_rate_limit_retries" ]; then
    mark_unavailable "$video_id" "error: ${error#*: }"
    continue
  fi
  echo "rate limited on $video_id, sleeping $backoff s" >> "$log"
  sleep "$backoff"
  backoff=$((backoff * 2 > max_backoff ? max_backoff : backoff * 2))
done
rm -f "$urls_file"
echo "fetch finished at $(date +%H:%M:%S)" >> "$log"
