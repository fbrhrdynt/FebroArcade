#!/usr/bin/env bash
# Builds the GhaffiLand Android app (Capacitor, all content inside the APK) on the Febro VPS.
# Needs: JDK 21, Android SDK in /opt/play/workspace/android-sdk, signing key in /opt/play/storage/android (never in git).
# The VPS is small: a temporary swap file protects the other services while Gradle runs.
set -euo pipefail
cd "$(dirname "$0")"
export PATH=/opt/febro-one/runtime/node/bin:$PATH ANDROID_HOME=/opt/play/workspace/android-sdk JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 GRADLE_USER_HOME=/opt/play/workspace/tmp/gradle-home
SWAP=/opt/play/workspace/tmp/build.swap
cleanup() { sudo swapoff "$SWAP" 2>/dev/null || true; sudo rm -f "$SWAP"; }
trap cleanup EXIT
sudo fallocate -l 3G "$SWAP" && sudo chmod 600 "$SWAP" && sudo mkswap "$SWAP" >/dev/null && sudo swapon -p 5 "$SWAP"
rm -rf dist && npx vite build && rm -f dist/sw.js   # the app serves its own files; no service worker inside
npx cap sync android
(cd android && nice -n 15 ./gradlew --no-daemon -q assembleRelease 2>&1 | grep -v "^Note:" || true)
ls -la android/app/build/outputs/apk/release/app-release.apk
