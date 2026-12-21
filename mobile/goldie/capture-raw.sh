#!/bin/sh
# Raw captures with the globally installed argent, for when goldie's pinned argent cannot keep its connection
# to the app. Writes the out/raw layout `goldie capture` does; then run `goldie frame && goldie preview && goldie verify`.
# DEVICE must be a booted iPhone 17 Pro Max simulator set to Polish. PREVIEW_ONLY=1 re-records only the preview clips.
set -e
cd "$(dirname "$0")"

: "${DEVICE:?Set DEVICE to the udid of a booted iPhone 17 Pro Max simulator}"
APP=out/capture-app/Lekkopedia.app
BUNDLE_ID=com.blazejkustra.lekkopedia
RAW=$PWD/out/raw/iphone-6.9
SCENES="home:store-01-home search:store-02-search episode:store-03-episode lore:store-04-lore higher-lower:store-05-higher-lower quiz:store-06-quiz history:store-07-history"
SEGMENTS="search:store-preview-01-search moment:store-preview-02-moment topics:store-preview-03-topics"

pin_status_bar() {
  xcrun simctl status_bar "$DEVICE" override --time "${1:-9:41}" --dataNetwork wifi --wifiMode active --wifiBars 3 \
    --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100
}

# argent e2e pins the status bar to 9:37 while a flow runs and clears it afterwards, so recordings pin the same time.
keep_status_bar_pinned() {
  while true; do
    pin_status_bar 9:37
    sleep 0.05
  done
}

run_flow() {
  argent e2e run "$PWD/flows/$1.yaml" --device "$DEVICE"
}

json_field() {
  python3 -c "import json, sys; print(json.load(sys.stdin)['$1'])"
}

capture_screenshots() {
  for scene in $SCENES; do
    run_flow "${scene#*:}"
    pin_status_bar
    sleep 1
    xcrun simctl io "$DEVICE" screenshot "$RAW/${scene%%:*}.png"
  done
}

# Drops the clip's last second, where argent has already cleared the status bar.
save_trimmed_clip() {
  ms=$(( $(echo "$1" | json_field durationMs | cut -d. -f1) - 1000 ))
  ffmpeg -loglevel error -y -i "$(echo "$1" | json_field video)" -t "$ms"ms -c:v libx264 -pix_fmt yuv420p "$2.mp4"
  echo "$ms" > "$2.ms"
}

stop_pinner() {
  [ -z "$pinner" ] || kill "$pinner" 2> /dev/null || true
}

capture_preview() {
  argent run restart-app --udid "$DEVICE" --bundleId "$BUNDLE_ID" > /dev/null
  argent run await-screen-idle --udid "$DEVICE" --timeoutMs 60000 > /dev/null || true
  for segment in $SEGMENTS; do
    pin_status_bar 9:37
    keep_status_bar_pinned &
    pinner=$!
    argent run screen-recording-start --udid "$DEVICE" --timeLimitSeconds 120 --trimStatic false --showTouches false > /dev/null
    run_flow "${segment#*:}"
    stopped=$(argent run screen-recording-stop --udid "$DEVICE" --json)
    stop_pinner
    pinner=
    save_trimmed_clip "$stopped" "$RAW/preview-${segment%%:*}"
  done
}

write_manifest() {
  python3 - "$RAW" "$DEVICE" "$SCENES" "$SEGMENTS" <<'EOF'
import datetime, json, os, sys
raw, udid, scenes, segments = sys.argv[1:]
clips = []
for segment in segments.split():
    sid = segment.split(":")[0]
    ms = int(float(open(f"{raw}/preview-{sid}.ms").read()))
    os.remove(f"{raw}/preview-{sid}.ms")
    clips.append({"segmentId": sid, "file": f"{raw}/preview-{sid}.mp4", "durationSeconds": ms / 1000})
manifest = {
    "device": "iphone-6.9",
    "udid": udid,
    "capturedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "screenshots": [{"sceneId": s.split(":")[0], "file": f"{raw}/{s.split(':')[0]}.png"} for s in scenes.split()],
    "preview": {"sceneId": "preview", "clips": clips},
}
json.dump(manifest, open(f"{raw}/manifest.json", "w"), indent=2)
EOF
}

trap stop_pinner EXIT
mkdir -p "$RAW"
xcrun simctl bootstatus "$DEVICE" -b > /dev/null
xcrun simctl ui "$DEVICE" appearance light
xcrun simctl uninstall "$DEVICE" "$BUNDLE_ID" || true
xcrun simctl install "$DEVICE" "$APP"
pin_status_bar
[ -n "$PREVIEW_ONLY" ] || capture_screenshots
capture_preview
write_manifest
