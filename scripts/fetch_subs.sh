#!/bin/bash
set -u
ids_file="$1"
titles_out="$2"
log="$3"
sleep_seconds="${4:-1}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

pending_urls() {
  cut -d'|' -f1 "$ids_file" | while read -r id; do
    if ! ls "subs/$id".*.json3 >/dev/null 2>&1 && ! grep -q "^$id " meta/unavailable.txt 2>/dev/null; then
      echo "https://www.youtube.com/watch?v=$id"
    fi
  done
}

urls_file="$(mktemp)"
pending_urls > "$urls_file"
echo "pending: $(wc -l < "$urls_file")" >> "$log"
uvx yt-dlp --skip-download --no-simulate --ignore-errors \
  --write-auto-subs --write-subs --sub-langs "pl,pl-orig" --sub-format json3 \
  --sleep-requests "$sleep_seconds" --js-runtimes node \
  --extractor-args "youtube:lang=pl" \
  -o "subs/%(id)s.%(ext)s" \
  --print-to-file "%(id)s|%(upload_date)s|%(duration)s|%(title)s" "$titles_out" \
  --batch-file "$urls_file" >> "$log" 2>&1
rm -f "$urls_file"
