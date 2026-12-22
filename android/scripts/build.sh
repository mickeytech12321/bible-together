#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK root}"
: "${BT_ANDROID_KEYSTORE:?Set BT_ANDROID_KEYSTORE to your private release keystore}"
: "${BT_ANDROID_STORE_PASS:?Set BT_ANDROID_STORE_PASS in the environment}"
BT_ANDROID_KEY_ALIAS="${BT_ANDROID_KEY_ALIAS:-bible-together}"
BT="$ANDROID_HOME/build-tools/35.0.0"
PLATFORM="$ANDROID_HOME/platforms/android-35/android.jar"
OUT="${1:-build/Bible-Together-v2.4.0.apk}"
WEB_DIST="${WEB_DIST:-../dist}"
mkdir -p "$(dirname "$OUT")"
JAVA="${JAVA_HOME:+$JAVA_HOME/bin/}java"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/generated" "$WORK/classes" "$WORK/dex"
bash scripts/test.sh
# Standalone bundle: copy the built web app into APK assets and add a CSP meta
# tag (the production site sends CSP as a header; bundled assets need the meta).
if [ ! -f "$WEB_DIST/index.html" ]; then echo "Web build not found at $WEB_DIST (run npm run build first, or set WEB_DIST)" >&2; exit 1; fi
mkdir -p "$WORK/assets/web"
cp -R "$WEB_DIST/." "$WORK/assets/web/"
CSP="default-src 'self' https://app.bibletogether.local; script-src 'self' 'sha256-A89mGQfZCZJmFptjIg5bf+7KvvwnErvao/E2GhEes3Y='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://tcqhxcivhomxqgpzjsxy.supabase.co wss://tcqhxcivhomxqgpzjsxy.supabase.co; media-src 'self' https://ebible.org https://*.ebible.org; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
python3 - "$WORK/assets/web/index.html" "$CSP" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1]); html = p.read_text()
meta = '<meta http-equiv="Content-Security-Policy" content="' + sys.argv[2] + '">'
if 'Content-Security-Policy' not in html:
    html = html.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />' + meta, 1)
    if 'Content-Security-Policy' not in html:
        html = html.replace('<head>', '<head>' + meta, 1)
p.write_text(html)
PY
"$BT/aapt2" compile --dir src/main/res -o "$WORK/resources.zip"
"$BT/aapt2" link -I "$PLATFORM" --manifest src/main/AndroidManifest.xml --java "$WORK/generated" -A "$WORK/assets" -o "$WORK/unsigned.apk" "$WORK/resources.zip"
find src/main/java "$WORK/generated" -name '*.java' -print0 | xargs -0 "$JAVA" -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -cp "$PLATFORM" -d "$WORK/classes"
"$JAVA" -m jdk.jartool/sun.tools.jar.Main cf "$WORK/classes.jar" -C "$WORK/classes" .
"$BT/d8" --lib "$PLATFORM" --min-api 26 --output "$WORK/dex" "$WORK/classes.jar"
zip -q -j "$WORK/unsigned.apk" "$WORK/dex/classes.dex"
"$BT/zipalign" -f -p 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign --ks "$BT_ANDROID_KEYSTORE" --ks-key-alias "$BT_ANDROID_KEY_ALIAS" --ks-pass env:BT_ANDROID_STORE_PASS --key-pass env:BT_ANDROID_STORE_PASS --v4-signing-enabled false --out "$OUT" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$OUT"
"$BT/aapt" dump badging "$OUT" | head -n 15
sha256sum "$OUT"
