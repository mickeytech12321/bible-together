#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -d "$temp" src/main/java/app/bibletogether/mobile/ReminderTime.java src/main/java/app/bibletogether/mobile/AssetPaths.java tests/ReminderTimeTest.java tests/AssetPathsTest.java
java -cp "$temp" app.bibletogether.mobile.ReminderTimeTest
java -cp "$temp" app.bibletogether.mobile.AssetPathsTest
