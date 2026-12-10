#!/usr/bin/env bash
# Isolated test APK, no production signing key, EAS, or real saves.
set -euo pipefail
cd "$(dirname "$0")/.."
test -f package-lock.json
test -n "${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
export CI=1 EXPO_NO_TELEMETRY=1
npx --no-install expo prebuild --platform android --no-install
# The generated Expo preview template must sign with its debug key.
# Do not generate or publish a production signing identity.
grep -Eq 'signingConfig signingConfigs\.debug' android/app/build.gradle
abis=${GODSEED_REVIEW_ABIS:-arm64-v8a}
case "$abis" in arm64-v8a|arm64-v8a,x86_64) ;; *) echo "Unsupported review ABI set" >&2; exit 1;; esac
(cd android && ./gradlew :app:assembleRelease "-PreactNativeArchitectures=$abis" --no-daemon)
apk=android/app/build/outputs/apk/release/app-release.apk
test -s "$apk"
build_tools="$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n 1)"
test -x "$build_tools/apksigner"
test -x "$build_tools/aapt"
test -x "$build_tools/zipalign"
mkdir -p godseed-preview-output
# Verify alignment without modifying the signed APK.
"$build_tools/zipalign" -c -v 4 "$apk" > godseed-preview-output/alignment.txt
"$build_tools/apksigner" verify --verbose --print-certs "$apk" > godseed-preview-output/signature.txt
"$build_tools/aapt" dump badging "$apk" > godseed-preview-output/apk-info.txt
grep -F "package: name='com.godseed.p02review'" godseed-preview-output/apk-info.txt
# This branch is isolated review-only; no shared UID, no backup restore of legacy data.
"$build_tools/aapt" dump xmltree "$apk" AndroidManifest.xml > godseed-preview-output/android-manifest.txt
if grep -q 'android:sharedUserId' godseed-preview-output/android-manifest.txt; then echo 'Unexpected shared UID' >&2; exit 1; fi
grep -Eq 'android:allowBackup.*0x0([[:space:]]|$)' godseed-preview-output/android-manifest.txt
if grep -q 'android:process' godseed-preview-output/android-manifest.txt; then echo 'Unexpected explicit process declaration' >&2; exit 1; fi
if grep -Eq 'android:debuggable.*0xffffffff' godseed-preview-output/android-manifest.txt; then echo 'Unexpected debuggable release' >&2; exit 1; fi
unzip -Z1 "$apk" > godseed-preview-output/apk-entries.txt
grep -Fx 'assets/index.android.bundle' godseed-preview-output/apk-entries.txt
grep -Eq '^lib/arm64-v8a/[^/]+\.so$' godseed-preview-output/apk-entries.txt
if [[ "$abis" == arm64-v8a,x86_64 ]]; then
  grep -Eq '^lib/x86_64/[^/]+\.so
cp package-lock.json godseed-preview-output/package-lock.json
{ git rev-parse HEAD; node --version; npm --version; java -version 2>&1; } > godseed-preview-output/build-environment.txt
(cd godseed-preview-output && sha256sum Godseed-preview-arm64.apk package-lock.json > SHA256SUMS)
printf '%s\n' 'APK assembled and static alignment, signature, package, embedded JavaScript and requested ABI checks passed. Device installation NOT tested.'
 godseed-preview-output/apk-entries.txt
fi
cp "$apk" godseed-preview-output/Godseed-preview-arm64.apk
cp package-lock.json godseed-preview-output/package-lock.json
{ git rev-parse HEAD; node --version; npm --version; java -version 2>&1; } > godseed-preview-output/build-environment.txt
(cd godseed-preview-output && sha256sum Godseed-preview-arm64.apk package-lock.json > SHA256SUMS)
printf '%s\n' 'APK assembled and static alignment, signature, package, embedded JavaScript and ARM64 checks passed. Device installation NOT tested.'
