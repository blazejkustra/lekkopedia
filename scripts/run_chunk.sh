#!/bin/bash
set -u
chunk="$1"
usage_out="$2"
new_titles="$3"
workdir="$4"
log="$5"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

is_fetched() {
  grep -q "^$1|" "$new_titles" meta/titles.txt || grep -q "^$1 " meta/unavailable.txt 2>/dev/null
}

chunk_fetched() {
  cut -d'|' -f1 "$chunk" | while read -r id; do
    is_fetched "$id" || return 1
  done
}

download_reached() {
  chunk_fetched || ! pgrep -f fetch_subs.sh > /dev/null
}

merge_new_titles() {
  awk -F'|' 'NR==FNR { seen[$1] = 1; next } !seen[$1]++' meta/titles.txt "$new_titles" >> meta/titles.txt
}

until download_reached; do sleep 30; done
merge_new_titles
python3 -I scripts/json3_to_text.py subs transcripts "$chunk"
env -u ANTHROPIC_API_KEY python3 scripts/outline.py . "$workdir" "$chunk" >> "$log" 2>&1
claude -p "/usage" --output-format json > "$usage_out"
