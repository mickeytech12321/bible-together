#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp="$(mktemp -d)"
JAVA="${JAVA_HOME:+$JAVA_HOME/bin/}java"
trap 'rm -rf "$temp"' EXIT
"$JAVA" -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -d "$temp" src/main/java/app/bibletogether/mobile/ReminderTime.java src/main/java/app/bibletogether/mobile/AssetPaths.java src/main/java/app/bibletogether/mobile/BridgePayload.java tests/ReminderTimeTest.java tests/AssetPathsTest.java tests/BridgePayloadTest.java
"$JAVA" -cp "$temp" app.bibletogether.mobile.ReminderTimeTest
"$JAVA" -cp "$temp" app.bibletogether.mobile.AssetPathsTest
"$JAVA" -cp "$temp" app.bibletogether.mobile.BridgePayloadTest
