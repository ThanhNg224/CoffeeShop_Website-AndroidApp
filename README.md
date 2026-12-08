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
| [Mobile app](reactNative-app/package.json) | Expo 51.0.39, React Native 0.74.5 | `npm start` in `reactNative-app` |
| [API](backend/package.json) | Node.js, Express, MySQL | `npm start` in `backend` |

## Run locally

1. Use Node.js 22.18 or newer on Node 22 LTS and run `npm ci` separately in each package you need.
2. Start the API with an isolated MySQL instance. This checkout does not include schema or seed files; arrange a compatible local database before testing real requests. The default API port is **8080**.
3. Start the web client or open the mobile client with an Expo SDK 51-compatible runtime. Set the API origin before starting the client when the defaults do not match your setup.

| Client | Default API origin | Override in that package's `.env.local` |
| --- | --- | --- |
| Web | `http://localhost:8080` | `REACT_APP_API_URL` |
| Android emulator | `http://10.0.2.2:8080` | `EXPO_PUBLIC_API_URL` |
| iOS simulator or Expo web | `http://localhost:8080` | `EXPO_PUBLIC_API_URL` |

On a physical phone, use the development machine's reachable LAN address. Client environment variables are public build configuration, not a place for secrets. The mobile app keeps the standard Expo 51 runtime and its native OS minimums; Expo 52 raises those minimums. Use an SDK 51-compatible runtime for this demo.

## Mobile structure

Expo Router composes typed feature screens from the [mobile routes](reactNative-app/app/). The root injects the transport and in-memory session; [shared contracts and response validation](reactNative-app/src/shared/) isolate the existing API. Separate features handle [sign-in](reactNative-app/src/features/auth/), [menu](reactNative-app/src/features/menu/), and the [single-item cart and order](reactNative-app/src/features/cart/). The current API places one product and quantity per order; checkout does not auto-retry when the response is uncertain.

## Verification and limits

```sh
(cd backend && npm test)
(cd frontend && npm run build)
(cd reactNative-app && npm run typecheck && npm run lint && npm test && npm run build:android)
```

The API check validates syntax; the two builds validate client bundles. The mobile [CI workflow](.github/workflows/mobile.yml) performs a locked install, type-checks and lints the mobile code, runs offline request and cart tests with fake responses, and exports an Android bundle. The session is in memory only and orders use the signed-in user ID; this does not replace backend authentication. Use HTTPS for any non-local host, and use only disposable demo credentials. These checks do not cover live MySQL data, real payments, or device behavior. Keep this a local learning project until authentication, access controls, and password storage have been reviewed for production.

Thanks to **Mai Vinh** and **Vu Minh Trung** for helping build the project.
