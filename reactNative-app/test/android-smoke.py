"""Exercise the installed Expo app on a dedicated Android emulator using a loopback backend."""
import json
import os
import re
import subprocess
import sys
import threading
import time
import xml.etree.ElementTree as ET
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PACKAGE = "com.thanhng224.coffeeshop"
EMAIL = "coffee-smoke@example.invalid"
PASSWORD = "test-only-password"
CUSTOMER = {"id": 84, "username": "Smoke Customer"}
ITEM = {"id": 71, "name": "Fixture Latte", "price": 23000, "description": "Fixture only"}
PORT = 18880
COUNTS = Counter()
ORDER = {"userId": 84, "quantity": 2}


class Fixture(BaseHTTPRequestHandler):
    def reply(self, status, payload=None):
        data = json.dumps(payload).encode() if payload is not None else b""
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        COUNTS[("GET", self.path)] += 1
        if self.path == "/menu":
            self.reply(200, [ITEM])
        elif self.path == "/menu/71":
            self.reply(200, ITEM)
        else:
            self.reply(404)

    def do_POST(self):
        COUNTS[("POST", self.path)] += 1
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= 2048:
                self.reply(400)
                return
            data = json.loads(self.rfile.read(length))
        except ValueError:
            self.reply(400)
            return
        if self.path == "/":
            self.reply(200, [CUSTOMER] if data == {"email": EMAIL, "password": PASSWORD} else [])
        elif self.path == "/menu/71/order":
            if data != ORDER or COUNTS[("POST", self.path)] != 1:
                self.reply(422)
                return
            self.reply(204)
        else:
            self.reply(404)


def adb(*args, timeout=25):
    return subprocess.run(
        ["adb", *args], check=True, timeout=timeout, text=True, stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    ).stdout


def find(label, timeout=35, enabled=False, widget=None):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            adb("shell", "rm", "-f", "/sdcard/coffee-smoke.xml")
            adb("shell", "uiautomator", "dump", "/sdcard/coffee-smoke.xml", timeout=12)
            xml = adb("shell", "cat", "/sdcard/coffee-smoke.xml", timeout=6)
            root = ET.fromstring(xml)
            for node in root.iter("node"):
                if node.get("package") != PACKAGE or (enabled and node.get("enabled") != "true"):
                    continue
                if widget is not None and node.get("class") != widget:
                    continue
                # React Native renders Android Button titles in uppercase.
                labels = (node.get("text", ""), node.get("content-desc", ""))
                if label.casefold() in (value.casefold() for value in labels):
                    return node
        except (ET.ParseError, subprocess.SubprocessError):
            pass
        time.sleep(1)
    raise AssertionError(f"Expected app UI element did not appear: {label!r}")


def tap(label, widget=None):
    node = find(label, enabled=True, widget=widget)
    coords = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
    if not coords:
        raise AssertionError(f"Missing screen bounds for {label!r}")
    x0, y0, x1, y1 = map(int, coords.groups())
    assert x1 > x0 and y1 > y0, f"{label!r} is not visible"
    adb("shell", "input", "tap", str((x0 + x1) // 2), str((y0 + y1) // 2))


def flow(apk):
    adb("install", "-r", str(apk), timeout=90)
    adb("shell", "pm", "clear", PACKAGE)
    adb("shell", "settings", "put", "secure", "show_ime_with_hard_keyboard", "0")
    adb("reverse", f"tcp:{PORT}", f"tcp:{PORT}")
    result = adb("shell", "am", "start", "-W", "-n", f"{PACKAGE}/.MainActivity", timeout=60)
    if "Status: ok" not in result:
        raise AssertionError(f"Failed launching packaged app: {result}")
    print("Opened Coffee Shop app", flush=True)
    find("Sign in with your demo account.", timeout=120)
    tap("Email", widget="android.widget.EditText")
    adb("shell", "input", "text", EMAIL)
    tap("Password", widget="android.widget.EditText")
    adb("shell", "input", "text", PASSWORD)
    tap("Sign in")
    find("Welcome, Smoke Customer!")
    find(ITEM["name"])
    print("Signed in and loaded the synthetic menu", flush=True)
    tap(f"Details for {ITEM['name']}")
    find(ITEM["description"])
    tap("Quantity", widget="android.widget.EditText")
    adb("shell", "input", "keyevent", "KEYCODE_MOVE_END")
    adb("shell", "input", "keyevent", "KEYCODE_DEL")
    adb("shell", "input", "text", "2")
    tap("Place demo order")
    find("Order submitted.")
    assert COUNTS == {
        ("POST", "/"): 1,
        ("GET", "/menu"): 1,
        ("GET", "/menu/71"): 1,
        ("POST", "/menu/71/order"): 1,
    }, f"Unexpected fixture request sequence: {COUNTS}"
    print("Placed exactly one synthetic order for signed-in customer 84, item 71, quantity 2", flush=True)


if __name__ == "__main__":
    apk = Path(sys.argv[1]).resolve(strict=True)
    serial = os.environ.get("ANDROID_SERIAL", "")
    if not re.fullmatch(r"emulator-\d+", serial) or not any(adb("shell", "getprop", prop).strip() == "1" for prop in ("ro.kernel.qemu", "ro.boot.qemu")):
        sys.exit("Set ANDROID_SERIAL to a dedicated emulator; refusing to clear app data on another device.")
    with ThreadingHTTPServer(("127.0.0.1", PORT), Fixture) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            flow(apk)
        except Exception:
            try:
                activities = adb("shell", "dumpsys", "activity", "activities")
                for line in activities.splitlines():
                    if "mResumedActivity" in line or "topResumedActivity" in line:
                        print(line.strip(), file=sys.stderr)
                print(adb("logcat", "-d", "-t", "1200", "-s", "AndroidRuntime:E", "ReactNative:W", "ReactNativeJS:W"), file=sys.stderr)
            except subprocess.SubprocessError:
                pass
            raise
        finally:
            server.shutdown()
            try:
                adb("reverse", "--remove", f"tcp:{PORT}")
            except subprocess.SubprocessError:
                pass
