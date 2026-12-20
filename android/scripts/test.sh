#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -d "$temp" src/main/java/app/bibletogether/mobile/ReminderTime.java tests/ReminderTimeTest.java
java -cp "$temp" app.bibletogether.mobile.ReminderTimeTest
