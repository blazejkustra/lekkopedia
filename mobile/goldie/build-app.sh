#!/bin/sh
set -e
cd "$(dirname "$0")/.."
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8

CAPTURE_APP=goldie/out/capture-app/Lekkopedia.app

npx expo prebuild --platform ios
xcodebuild -workspace ios/Lekkopedia.xcworkspace -scheme Lekkopedia -configuration Release -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/CaptureDerivedData ARCHS=arm64 CODE_SIGNING_ALLOWED=NO -quiet build
rm -rf "$CAPTURE_APP"
mkdir -p "$(dirname "$CAPTURE_APP")"
cp -R build/CaptureDerivedData/Build/Products/Release-iphonesimulator/Lekkopedia.app "$CAPTURE_APP"
