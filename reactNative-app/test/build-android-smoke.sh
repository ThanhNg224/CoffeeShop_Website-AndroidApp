#!/usr/bin/env bash
set -euo pipefail
# The production-mode bundle exercises Expo Router without a dev server. This
# overlay belongs only to the ignored, disposable native project for the fixture.
overlay=android/app/src/release
if [[ -e "$overlay" || -L "$overlay" ]]; then
  echo 'Expected a clean generated Android project; refusing to overwrite an existing release overlay.' >&2
  exit 1
fi
mkdir -- "$overlay"
cleanup() { rm -rf -- "$overlay"; }
trap cleanup EXIT
mkdir -p "$overlay/res/xml"
cat >"$overlay/AndroidManifest.xml" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:networkSecurityConfig="@xml/coffee_test_network" />
</manifest>
XML
cat >"$overlay/res/xml/coffee_test_network.xml" <<'XML'
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
  </domain-config>
</network-security-config>
XML
(
  cd android
  EXPO_PUBLIC_API_URL=http://127.0.0.1:18880 EXPO_NO_TELEMETRY=1 EXPO_OFFLINE=1 \
    ./gradlew --no-daemon :app:assembleRelease -PreactNativeArchitectures=x86_64
)
python3 - <<'PY'
from zipfile import ZipFile
with ZipFile("android/app/build/outputs/apk/release/app-release.apk") as apk:
    bundle = apk.read("assets/index.android.bundle")
    assert b"http://127.0.0.1:18880" in bundle, "Fixture URL not embedded; refusing to launch"
    assert "res/xml/coffee_test_network.xml" in apk.namelist(), "Fixture-only network policy not packaged"
PY
