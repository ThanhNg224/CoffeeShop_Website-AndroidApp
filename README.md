# Coffee Shop

**One coffee-shop demo, two clients, one API.** A React storefront and an Expo mobile app share an Express API backed by MySQL.

![Coffee Shop project preview](https://github.com/user-attachments/assets/7e0b9c32-10c6-4e1b-b5b8-fbf888034644)

## What to explore

- **Storefront:** browse the menu, open product details, and try account, comment, feedback, and ordering screens.
- **Web admin:** manage menu items and review feedback, comments, and page views.
- **Shared API:** the web and mobile clients use the same menu, user, and order endpoints.

| Component | Stack | Local command |
| --- | --- | --- |
| [Storefront and admin](frontend/package.json) | React, React Router | `npm start` in `frontend` |
| [Mobile app](reactNative-app/package.json) | Expo 58.1.1, React Native 0.88.1 | `npm start` in `reactNative-app` |
| [API](backend/package.json) | Node.js, Express, MySQL | `npm start` in `backend` |

## Run locally

1. Use Node.js 22.18 or newer on Node 22 LTS and run `npm ci` separately in each package you need.
2. Start the API with an isolated MySQL instance. This checkout does not include schema or seed files; arrange a compatible local database before testing real requests. The default API port is **8080**.
3. Start the web client or run the mobile app with `npm run android` or `npm run ios` in `reactNative-app`. Set the API origin before starting the client when the defaults do not match your setup.

| Client | Default API origin | Override in that package's `.env.local` |
| --- | --- | --- |
| Web | `http://localhost:8080` | `REACT_APP_API_URL` |
| Android emulator | `http://10.0.2.2:8080` | `EXPO_PUBLIC_API_URL` |
| iOS simulator or Expo web | `http://localhost:8080` | `EXPO_PUBLIC_API_URL` |

On a physical phone, use the development machine's reachable LAN address. Client environment variables are public build configuration, not a place for secrets. The [Expo SDK 58 runtime](https://docs.expo.dev/versions/v58.0.0/) requires Android 7 (API 24) or iOS 16.4. Native debug development requires Android SDK 37 and JDK 17, or Xcode 26.4 or newer for iOS. Expo generates the native projects from `app.json`; use `npx expo prebuild --clean` to regenerate them after removing local changes you no longer need. The generated Android debug build allows the local HTTP demo API; use HTTPS outside local development.

## Mobile structure

Expo Router composes typed feature screens from the [mobile routes](reactNative-app/app/). The root injects the transport and in-memory session; [shared contracts and response validation](reactNative-app/src/shared/) isolate the existing API. Separate features handle [sign-in](reactNative-app/src/features/auth/), [menu](reactNative-app/src/features/menu/), and the [single-item cart and order](reactNative-app/src/features/cart/). The current API places one product and quantity per order; checkout does not auto-retry when the response is uncertain.

## Verification and limits

### Android app smoke test

The mobile workflow builds and installs a fixture-only APK on a dedicated Android emulator. The APK embeds the real Expo Router entry (no Metro). The test signs in, loads a menu item, changes quantity, and submits one fixture order. A loopback-only server checks the exact item, signed-in customer, and quantity; no real credentials, API, or orders are used. The test APK is not a distributable release.

To run it locally, boot a disposable x86_64 Android emulator with a hardware keyboard and set `ANDROID_SERIAL` to its emulator serial. From `reactNative-app`:

```sh
npm ci
npx expo prebuild --clean --platform android --no-install
bash test/build-android-smoke.sh
python3 test/android-smoke.py android/app/build/outputs/apk/release/app-release.apk
```

This clears the Coffee Shop app data on that emulator. It does not run iOS UI or contact the live backend.

```sh
(cd backend && npm test)
(cd frontend && npm run build)
(cd reactNative-app && npm run typecheck && npm run lint && npm test && npm run build:android && npm run build:ios && npm run build:web)
```

The API check validates syntax. The mobile [CI workflow](.github/workflows/mobile.yml) verifies the locked Expo dependencies, type-checks and lints the code with zero warnings, runs offline request and cart tests, checks native fingerprint generation, exports Android/iOS/web bundles, compiles an Android debug APK for x86_64, and compiles an unsigned iOS Simulator app. The session is in memory only and orders use the signed-in user ID; this does not replace backend authentication. Use HTTPS for any non-local host, and use only disposable demo credentials. These checks do not cover live MySQL data, real payments, or device behavior. Keep this a local learning project until authentication, access controls, and password storage have been reviewed for production.

The scoped `minimatch` override applies only to Expo Fingerprint 0.22.0; drop it once Expo's version uses a patched matcher upstream.

Thanks to **Mai Vinh** and **Vu Minh Trung** for helping build the project.
