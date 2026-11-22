#!/bin/bash
set -u
name="$1"
new_titles="$2"
workdir="$3"
shift 3
weekly_limit="${WEEKLY_LIMIT:-60}"
min_free_gb="${MIN_FREE_GB:-5}"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
log="meta/outline_$name.log"

weekly_used() {
  python3 -I -c '
import json, re, sys
result = json.load(open(sys.argv[1]))["result"]
print(re.search(r"Current week \(all models\): (\d+)% used", result).group(1))
' "$1"
}

over_limit() {
  local used
  used="$(weekly_used "$1")" || { echo "cannot read usage from $1" >> "$log"; return 0; }
  echo "weekly usage $used% ($1)" >> "$log"
  [ "$used" -gt "$weekly_limit" ]
}

free_gb() {
  df -g "$root" | awk 'NR == 2 { print $4 }'
}

low_disk() {
  local free
  free="$(free_gb)"
  echo "free disk ${free} GB" >> "$log"
  [ "$free" -lt "$min_free_gb" ]
}

rm -f meta/throttled
for chunk in "$@"; do
  low_disk && { echo "stop: low disk before $chunk" >> "$log"; break; }
  label="${name}_$(basename "$chunk" .txt)"
  claude -p "/usage" --output-format json > "meta/usage_${label}_before.json"
  over_limit "meta/usage_${label}_before.json" && { echo "stop: weekly limit before $chunk" >> "$log"; break; }
  echo "chunk $chunk start $(date +%H:%M:%S)" >> "$log"
  scripts/run_chunk.sh "$chunk" "meta/usage_${label}_after.json" "$new_titles" "$workdir" "$log"
  echo "chunk $chunk end $(date +%H:%M:%S)" >> "$log"
  [ -e meta/throttled ] && { echo "stop: throttled in $chunk" >> "$log"; break; }
  over_limit "meta/usage_${label}_after.json" && { echo "stop: weekly limit after $chunk" >> "$log"; break; }
done
echo "chunks finished $(date +%H:%M:%S)" >> "$log"
