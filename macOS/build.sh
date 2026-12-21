#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
app="release/末日囤货.app"
contents="$app/Contents"
resources="$contents/Resources"
cache="${TMPDIR:-/private/tmp}/cold-front-swift"
iconset="$cache/GameIcon.iconset"
mkdir -p "$contents/MacOS" "$resources" "$iconset"
xcrun swiftc -swift-version 5 -parse-as-library -O -module-cache-path "$cache" \
  -target arm64-apple-macos14 macOS/Main.swift -o "$contents/MacOS/ColdFront"
if [[ ! -f "$resources/GameIcon.icns" || macOS/Icon.swift -nt "$resources/GameIcon.icns" ]]; then
  xcrun swift -module-cache-path "$cache" macOS/Icon.swift "$iconset"
  iconutil --convert icns --output "$resources/GameIcon.icns" "$iconset"
fi
cp macOS/Info.plist "$contents"
cp macOS/Verify.js "$resources"
cp public/models/CREDITS.txt "$resources"
cp dist/末日囤货.html "$resources/Game.html"
plutil -lint "$contents/Info.plist"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict "$app"
echo "$app"
