#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:?Set ANDROID_HOME to Android SDK}"
tools="$sdk/build-tools/36.0.0"
api="$sdk/platforms/android-36/android.jar"
bundletool="${BUNDLETOOL_JAR:?Set BUNDLETOOL_JAR to bundletool-all-1.18.2.jar}"
out="$PWD/android/out"
mkdir -p "$out"
work=$(mktemp -d "$out/build.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
module="$work/base"
mkdir -p "$module/dex" "$module/assets/game" "$work/classes" "$work/res/drawable-nodpi"
cp -R android/res/. "$work/res/"
cp public/icons/android/ic_launcher_{background,foreground}.png "$work/res/drawable-nodpi/"
"$tools/aapt2" compile --dir "$work/res" -o "$work/resources.zip"
"$tools/aapt2" link --proto-format -I "$api" --manifest android/AndroidManifest.xml \
  -o "$work/base.apk" "$work/resources.zip"
unzip -q "$work/base.apk" -d "$module"
mkdir "$module/manifest"
mv "$module/AndroidManifest.xml" "$module/manifest/"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$api" -d "$work/classes" \
  android/src/com/jjaem/chimeradefense/MainActivity.java
"$tools/d8" --lib "$api" --min-api 26 --output "$module/dex" "$work/classes"/com/jjaem/chimeradefense/*.class
node tools/pack-art.mjs
node_modules/.bin/vite build --mode android --outDir android/out/web
cp -R "$out/web"/{index.html,manifest.webmanifest,assets,icons,fonts,data} "$module/assets/game/"
(cd "$module" && zip -q -0 -r "$work/base.zip" .)
java -jar "$bundletool" build-bundle --modules="$work/base.zip" --output="$work/game.aab"
java -jar "$bundletool" validate --bundle="$work/game.aab"
id=$(java -jar "$bundletool" dump manifest --bundle="$work/game.aab" --xpath=/manifest/@package)
test "$id" = com.jjaem.chimeradefense
mv "$work/game.aab" "$out/$id-unsigned.aab"
echo "$out/$id-unsigned.aab"
