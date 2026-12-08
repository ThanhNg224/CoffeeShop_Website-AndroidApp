# Coffee Shop Website & Android App
 
This Coffee Shop project includes a website and Android app with a Node.js backend and MySQL database. Users can register, log in, browse products, add items to a cart, and check out via an online payment system. Admins have role-based access to manage inventory, sales data, and user feedback. Additional features include a rating/comment system, responsive design, and a shared REST API for both web and mobile clients, creating a seamless end-to-end e-commerce experiences.
- Shout out to my brother Mai vinh and Vu Minh Trung for gave me a hand in this big project!!
![cofffeeshop](https://github.com/user-attachments/assets/7e0b9c32-10c6-4e1b-b5b8-fbf888034644)

## Local development

Use Node.js 22 LTS and MySQL. Install each package separately with `npm ci` in
`backend`, `frontend`, and `reactNative-app`.

- API: run `npm start` from `backend`. It defaults to port 8080 and requires
  a correctly provisioned local MySQL schema and connection. A schema or seed
  is not bundled here.
- Web: run `npm start` from `frontend`. Set `REACT_APP_API_URL` in
  `frontend/.env.local` if the API is not at `http://localhost:8080`.
- Mobile: run `npm start` from `reactNative-app` using the matching Expo SDK.
  The Android emulator defaults to `http://10.0.2.2:8080`; iOS simulator/web
  default to `http://localhost:8080`. On a physical device, set
  `EXPO_PUBLIC_API_URL` in `reactNative-app/.env.local` to your development
  machine's reachable LAN address and restart Expo. These client settings are
  public build configuration, not places to store secrets.

Run `npm test` in `backend` for a syntax smoke check, and `npm run build` in
`frontend` for a production bundle. These do not verify MySQL or payment flows.
Treat this historical demo as local-only until authentication and password storage
are independently reviewed for a production deployment.
