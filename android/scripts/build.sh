#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK root}"
: "${BT_ANDROID_KEYSTORE:?Set BT_ANDROID_KEYSTORE to your private release keystore}"
: "${BT_ANDROID_STORE_PASS:?Set BT_ANDROID_STORE_PASS in the environment}"
BT_ANDROID_KEY_ALIAS="${BT_ANDROID_KEY_ALIAS:-bible-together}"
BT="$ANDROID_HOME/build-tools/35.0.0"
PLATFORM="$ANDROID_HOME/platforms/android-35/android.jar"
OUT="${1:-build/Bible-Together-v1.0.0.apk}"
mkdir -p "$(dirname "$OUT")"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/generated" "$WORK/classes" "$WORK/dex"
bash scripts/test.sh
"$BT/aapt2" compile --dir src/main/res -o "$WORK/resources.zip"
"$BT/aapt2" link -I "$PLATFORM" --manifest src/main/AndroidManifest.xml --java "$WORK/generated" -o "$WORK/unsigned.apk" "$WORK/resources.zip"
find src/main/java "$WORK/generated" -name '*.java' -print0 | xargs -0 java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -cp "$PLATFORM" -d "$WORK/classes"
java -m jdk.jartool/sun.tools.jar.Main cf "$WORK/classes.jar" -C "$WORK/classes" .
"$BT/d8" --lib "$PLATFORM" --min-api 26 --output "$WORK/dex" "$WORK/classes.jar"
zip -q -j "$WORK/unsigned.apk" "$WORK/dex/classes.dex"
"$BT/zipalign" -f -p 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign --ks "$BT_ANDROID_KEYSTORE" --ks-key-alias "$BT_ANDROID_KEY_ALIAS" --ks-pass env:BT_ANDROID_STORE_PASS --key-pass env:BT_ANDROID_STORE_PASS --v4-signing-enabled false --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$OUT"
"$BT/aapt" dump badging "$OUT" | head -n 15
sha256sum "$OUT"
