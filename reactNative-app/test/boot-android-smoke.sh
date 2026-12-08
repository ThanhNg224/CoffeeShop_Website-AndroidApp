#!/usr/bin/env bash
set -euo pipefail
sdk="${ANDROID_HOME:?runner SDK is required}"
export PATH="$sdk/platform-tools:$PATH"
export ANDROID_SERIAL=emulator-5554
avoid_existing="$(adb devices | cut -f1 | grep -Fx "$ANDROID_SERIAL" || true)"
if [[ -n "$avoid_existing" ]]; then
  echo "Refusing to replace existing device $ANDROID_SERIAL" >&2
  exit 1
fi
avdmanager="$(find "$sdk/cmdline-tools" -type f -name avdmanager | sort -V | tail -1)"
[[ -x "$avdmanager" ]] || avdmanager="$RUNNER_TEMP/android-cli/cmdline-tools/bin/avdmanager"
test -x "$avdmanager"
test -r /dev/kvm && test -w /dev/kvm
export ANDROID_AVD_HOME="$RUNNER_TEMP/coffee-avd"
mkdir -p "$ANDROID_AVD_HOME"
printf 'no\n' | "$avdmanager" create avd --force --name coffee-smoke \
  --package 'system-images;android-35;google_apis;x86_64' --device pixel_6
# Hardware keyboard keeps the on-screen keyboard from obscuring sign-in and modal controls.
sed -i '/^hw.keyboard=/d' "$ANDROID_AVD_HOME/coffee-smoke.avd/config.ini"
echo 'hw.keyboard=yes' >> "$ANDROID_AVD_HOME/coffee-smoke.avd/config.ini"
log="$RUNNER_TEMP/coffee-emulator.log"
"$sdk/emulator/emulator" -avd coffee-smoke -port 5554 -accel on -no-window \
  -no-snapshot -no-audio -no-boot-anim -gpu swiftshader -cores 2 >"$log" 2>&1 &
emulator=$!
cleanup() {
  code=$?
  kill "$emulator" 2>/dev/null || true
  wait "$emulator" 2>/dev/null || true
  if (( code != 0 )); then tail -n 120 "$log"; fi
}
trap cleanup EXIT
timeout 150s adb wait-for-device
for ((i = 0; i < 90; i++)); do
  if [[ "$(timeout 5s adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == 1 ]]; then
    adb shell input keyevent KEYCODE_WAKEUP
    adb shell wm dismiss-keyguard
    for scale in window_animation_scale transition_animation_scale animator_duration_scale; do
      adb shell settings put global "$scale" 0
    done
    python3 test/android-smoke.py android/app/build/outputs/apk/release/app-release.apk
    exit
  fi
  kill -0 "$emulator"
  sleep 2
done
echo 'Android emulator did not boot in time.' >&2
exit 1
