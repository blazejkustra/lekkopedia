#!/bin/bash
set -euo pipefail
label="com.lekkopedia.update"
root="$(cd "$(dirname "$0")/../.." && pwd)"
template="$root/scripts/launchd/$label.plist"
target="$HOME/Library/LaunchAgents/$label.plist"
log_dir="$HOME/Library/Logs/lekkopedia"
domain="gui/$(id -u)"

bin_dir() {
  dirname "$(command -v "$1")"
}

python_bin() {
  dirname "$(python3 -c 'import sys; print(sys.executable)')"
}

mkdir -p "$log_dir" "$HOME/Library/LaunchAgents"
sed -e "s|__ROOT__|$root|g" \
  -e "s|__NODE_BIN__|$(bin_dir node)|g" \
  -e "s|__PYTHON_BIN__|$(python_bin)|g" \
  -e "s|__CLAUDE_BIN__|$(bin_dir claude)|g" \
  -e "s|__LOG_DIR__|$log_dir|g" \
  "$template" > "$target"
plutil -lint "$target"
launchctl bootout "$domain/$label" 2> /dev/null || true
launchctl bootstrap "$domain" "$target"
echo "installed $label, log: $log_dir/update.log"
