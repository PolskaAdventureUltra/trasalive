#!/usr/bin/env bash
# Uruchamiane na emulatorze w GitHub Actions: instalacja, start i zrzuty ekranu.
set -e
mkdir -p zrzuty
adb install -r native-rolnik/android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n pl.polskaadventureultra.rolnik/.MainActivity
for i in $(seq 1 12); do sleep 8; adb exec-out screencap -p > "zrzuty/android-$i.png"; done
adb logcat -d > zrzuty/logcat.txt
adb shell dumpsys package pl.polskaadventureultra.rolnik | grep -i permission > zrzuty/uprawnienia.txt || true
