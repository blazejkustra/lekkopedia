#!/bin/bash
set -euo pipefail
target="dev"
[ "${1:-}" = "--prod" ] && target="prod"
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
channel_url="https://www.youtube.com/channel/UC8JbbaZ_jgdsoUqrZ2bXtQQ/videos"
work="meta/update"
log="$work/update.log"
lock="$work/lock"
queue="$work/pending_$target.txt"
mkdir -p "$work"
touch "$work/pending_dev.txt" "$work/pending_prod.txt"

acquire_lock() {
  if mkdir "$lock" 2> /dev/null; then
    echo $$ > "$lock/pid"
    trap 'rm -rf "$lock"' EXIT
    return 0
  fi
  if kill -0 "$(cat "$lock/pid" 2> /dev/null)" 2> /dev/null; then
    echo "another update is running"
    exit 0
  fi
  rm -rf "$lock"
  acquire_lock
}

latest_videos() {
  uvx yt-dlp --flat-playlist --js-runtimes node --playlist-end 50 \
    --print "%(id)s|%(duration)s|%(title)s" "$channel_url" 2> /dev/null
}

rows_missing_from() {
  awk -F'|' 'NR == FNR { known[$1] = 1; next } !($1 in known)' "$1" "$2"
}

rows_known_in() {
  awk -F'|' 'NR == FNR { known[$1] = 1; next } ($1 in known)' "$1" "$2"
}

append_unique() {
  cat "$2" "$1" | awk -F'|' '!seen[$1]++' > "$1.tmp"
  mv "$1.tmp" "$1"
}

skipped_ids() {
  cat meta/age_restricted.txt meta/no_speech.txt | cut -d'|' -f1 | grep -v '^$'
}

is_incomplete() {
  [ ! -s "data/transcripts/$1.json" ] || [ ! -s "outlines/$1.json" ]
}

incomplete_recent() {
  rows_known_in all_videos.txt "$work/latest.txt" \
    | grep -v -F -f <(skipped_ids) \
    | while IFS='|' read -r id rest; do
        is_incomplete "$id" && echo "$id|$rest"
      done || true
}

queue_videos() {
  latest_videos > "$work/latest.txt"
  [ -s "$work/latest.txt" ] || { echo "channel listing failed"; exit 1; }
  { rows_missing_from all_videos.txt "$work/latest.txt"; incomplete_recent; } > "$work/fresh.txt"
  append_unique "$work/pending_dev.txt" "$work/fresh.txt"
  append_unique "$work/pending_prod.txt" "$work/fresh.txt"
  cat "$work/fresh.txt" "$queue" | awk -F'|' '!seen[$1]++' > "$work/batch.txt"
}

add_to_video_list() {
  rows_missing_from all_videos.txt "$work/batch.txt" > "$work/to_add.txt"
  cat "$work/to_add.txt" all_videos.txt > "$work/all_videos.txt"
  mv "$work/all_videos.txt" all_videos.txt
}

merge_titles() {
  rows_missing_from meta/titles.txt "$work/titles.txt" >> meta/titles.txt
}

upload_day() {
  grep "^$1|" meta/titles.txt | head -1 | cut -d'|' -f2
}

ready_for_whisper() {
  cut -d'|' -f1 "$work/batch.txt" | while read -r id; do
    if ! ls subs/"$id".*.json3 > /dev/null 2>&1 && [ -n "$(upload_day "$id")" ] && [ "$(upload_day "$id")" \< "$(date +%Y%m%d)" ]; then
      echo "$id"
    fi
  done
}

process_batch() {
  add_to_video_list
  : > "$work/titles.txt"
  scripts/fetch_subs.sh "$work/batch.txt" "$work/titles.txt" "$log"
  merge_titles
  ready_for_whisper > "$work/whisper.txt"
  if [ -s "$work/whisper.txt" ]; then
    scripts/whisper_transcribe.sh "$work/whisper.txt" "$log"
  fi
  python3 -I scripts/json3_to_text.py subs transcripts "$work/batch.txt" >> "$log"
  local outline_cwd
  outline_cwd="$(mktemp -d)"
  env -u ANTHROPIC_API_KEY python3 scripts/outline.py . "$outline_cwd" "$work/batch.txt" >> "$log" 2>&1
  rm -rf "$outline_cwd"
  python3 scripts/apply_transcript_fixes.py . >> "$log"
  scripts/fetch_stats.sh "$work/batch.txt" data/video_stats.txt "$log"
  scripts/fetch_thumbnails.sh "$work/batch.txt" app/public/thumbs "$log"
  python3 scripts/build_data.py .
}

env_file() {
  if [ "$target" = "prod" ]; then
    echo ".env.prod.local"
  else
    echo ".env.local"
  fi
}

import_batch() {
  (
    cd app
    set -a
    . "./$(env_file)"
    set +a
    npm run -s import -- $(cut -d'|' -f1 "../$work/batch.txt")
    npm run -s import:stats
  )
  : > "$queue"
}

data_paths() {
  echo all_videos.txt meta/titles.txt data/episodes.json data/video_stats.txt data/transcripts \
    outlines outlines.json app/public/thumbs app/public/data/game-pool.json \
    data/lore.json data/phrases.json data/quotes.json data/timeline.json
}

refresh_lore() {
  python3 scripts/export_derived.py . >> "$log"
  (
    cd app
    set -a
    . "./$(env_file)"
    set +a
    npm run -s import:derived -- loreEntries loreOccurrences loreRedirects phrases
  )
}

commit_message() {
  local added
  added="$(cut -d'|' -f1 "$work/to_add.txt")"
  if [ "$(echo "$added" | grep -c .)" -eq 1 ]; then
    echo "Add episode $(grep "^$added|" meta/titles.txt | head -1 | cut -d'|' -f4)"
  elif [ -n "$added" ]; then
    echo "Add $(echo "$added" | grep -c .) episodes"
  else
    echo "Update episode data"
  fi
}

commit_and_push() {
  local paths
  read -r -a paths <<< "$(data_paths)"
  git add -- "${paths[@]}"
  if git diff --cached --quiet -- "${paths[@]}"; then
    echo "no data changes to commit"
    return 0
  fi
  git commit -q -m "$(commit_message)" -- "${paths[@]}"
  if ! git pull -q --rebase --autostash || ! git push -q; then
    echo "push failed; data is in Convex, commit $(git rev-parse --short HEAD) is local only"
    exit 1
  fi
  echo "pushed $(git rev-parse --short HEAD)"
}

report_incomplete() {
  cut -d'|' -f1 "$work/batch.txt" | while read -r id; do
    is_incomplete "$id" && echo "still without transcript or outline: $id"
  done || true
}

acquire_lock
echo "update $target started $(date '+%Y-%m-%d %H:%M:%S')"
queue_videos
if [ ! -s "$work/batch.txt" ]; then
  echo "nothing to do for $target"
  exit 0
fi
echo "videos for $target: $(cut -d'|' -f1 "$work/batch.txt" | tr '\n' ' ')"
process_batch
import_batch
refresh_lore
report_incomplete
commit_and_push
echo "update $target finished $(date '+%Y-%m-%d %H:%M:%S')"
