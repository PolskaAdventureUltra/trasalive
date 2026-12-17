#!/usr/bin/env bash
# Uruchamiane na emulatorze w GitHub Actions: instalacja, start i zrzuty ekranu.
set -e
mkdir -p zrzuty
adb install -r native-rolnik/android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell pm grant pl.polskaadventureultra.rolnik android.permission.ACCESS_COARSE_LOCATION
adb shell pm grant pl.polskaadventureultra.rolnik android.permission.ACCESS_FINE_LOCATION
(while true; do adb emu geo fix 22.57 51.25 >/dev/null 2>&1; sleep 2; done) & GPS=$!
adb shell am start -W -n pl.polskaadventureultra.rolnik/.MainActivity
for i in $(seq 1 12); do sleep 8; adb exec-out screencap -p > "zrzuty/android-$i.png"; done
kill $GPS || true
adb shell ls -la '/sdcard/Documents/Rolnik\ PAU/' > zrzuty/dokumenty.txt 2>&1 || true
adb shell dumpsys package com.google.android.webview | grep -m1 versionName > zrzuty/webview.txt || true
adb logcat -d > zrzuty/logcat.txt
adb shell dumpsys package pl.polskaadventureultra.rolnik | grep -i permission > zrzuty/uprawnienia.txt || true
