#!/bin/sh
set -eu

source_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
html_file="${1:?Usage: build.sh offline-html output-directory}"
output_dir="${2:?Usage: build.sh offline-html output-directory}"
app="$output_dir/Metaphysics.app"
if [ -e "$app" ]; then
    printf '%s\n' "Choose an output directory without Metaphysics.app." >&2
    exit 1
fi

mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$source_dir/Info.plist" "$app/Contents/Info.plist"
cp "$html_file" "$app/Contents/Resources/metaphysics-offline.html"
xattr -c "$app/Contents/Resources/metaphysics-offline.html"

cp "$source_dir/self-test.js" "$app/Contents/Resources/self-test.js"
xcrun clang -arch x86_64 -arch arm64 -mmacosx-version-min=13.0 -fobjc-arc -O2 \
    -framework Cocoa -framework WebKit "$source_dir/main.m" \
    -o "$app/Contents/MacOS/Metaphysics"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
printf '%s\n' "$app"
