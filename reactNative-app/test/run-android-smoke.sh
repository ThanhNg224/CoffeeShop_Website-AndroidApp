#!/usr/bin/env bash
set -euo pipefail
# A debug APK loads the real Expo Router entry from Metro. Only this process uses the mock URL.
if curl --silent --fail --max-time 2 http://127.0.0.1:8081/status >/dev/null; then
  echo 'Port 8081 already has a Metro server; stop it before running the offline smoke test.' >&2
  exit 1
fi
log="$(mktemp)"
EXPO_PUBLIC_API_URL=http://127.0.0.1:18880 EXPO_NO_TELEMETRY=1 EXPO_OFFLINE=1 \
  node node_modules/expo/bin/cli start --host localhost --port 8081 >"$log" 2>&1 &
metro=$!
cleanup() {
  code=$?
  if (( code != 0 )); then tail -n 120 "$log"; fi
  kill "$metro" 2>/dev/null || true
  wait "$metro" 2>/dev/null || true
  rm -f "$log"
}
trap cleanup EXIT
for ((i = 0; i < 90; i++)); do
  if curl --silent --fail --max-time 2 http://127.0.0.1:8081/status | grep -qx 'packager-status:running'; then
    python3 test/android-smoke.py "${1:-android/app/build/outputs/apk/debug/app-debug.apk}"
    exit
  fi
  kill -0 "$metro"
  sleep 1
done
echo 'Metro did not become ready in time.' >&2
exit 1
