#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to Android SDK}"
bundletool="${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR to bundletool-all.jar}"
out="$PWD/android-play/out"
res="$out/generated/res/drawable-nodpi"
mkdir -p "$res" "$out/generated/assets"
cp public/icons/android/ic_launcher_{background,foreground}.png "$res/"
node tools/pack-art.mjs
node_modules/.bin/vite build --mode android --outDir android-play/out/web --emptyOutDir
game="$out/generated/assets/game"
if [[ -d "$game" ]]; then node -e 'require("node:fs").rmSync("android-play/out/generated/assets/game", { recursive: true })'; fi
node android-play/package-game.mjs "$out/web" "$game"
cp android-play/media/boss-themes.png "$game/"
gradle -p android-play bundleRelease
aab=$(find android-play/build/outputs/bundle/release -name '*.aab' -print -quit)
java -jar "$bundletool" validate --bundle="$aab"
id=$(java -jar "$bundletool" dump manifest --bundle="$aab" --xpath=/manifest/@package)
test "$id" = com.jjaem.chimeradefense
java -jar "$bundletool" dump manifest --bundle="$aab" > "$out/merged-manifest.xml"
grep -q 'com.android.vending.BILLING' "$out/merged-manifest.xml"
grep -q 'com.google.android.play.billingclient.version' "$out/merged-manifest.xml"
cp "$aab" "$out/$id-unsigned.aab"
echo "$out/$id-unsigned.aab"
