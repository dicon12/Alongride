# Along Ride (mobile)

Expo / React Native app for Along Ride, a neighbourhood ride-sharing platform for Abuja.

## Run

```
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --web    # web preview
```

## API base URL

The app reads `EXPO_PUBLIC_API_BASE_URL`. Defaults: `http://10.0.2.2:4000` on the Android emulator, `http://localhost:4000` elsewhere.

On a physical phone, `localhost` is the phone itself. Use your computer's LAN IP (same Wi-Fi):

```
$env:EXPO_PUBLIC_API_BASE_URL = "http://192.168.1.20:4000"
npx expo start
```

**No backend needed.** If `EXPO_PUBLIC_API_BASE_URL` is not set, the app runs in frontend-only mode: accounts, rides and bookings are stored on the device (`src/mockApi.js`) with a few seeded sample rides. Sign up (Create an account) as a *driver*, then sign in with the same email (passwords aren't verified in this offline demo) to publish rides and use the dashboard; create a passenger account (or another browser profile) to book them. Set the variable to talk to a real server instead, where a missing server shows "Can't reach the server".

## Notes

Only the `/api/bookings` endpoints are confirmed. Auth, ride search/detail/publish and "my rides" paths are assumptions; see `src/api.js`.

## Google Maps

Ride detail shows a map. Set a key to use Google Maps (otherwise it falls back to OpenStreetMap):

```
$env:EXPO_PUBLIC_GOOGLE_MAPS_API_KEY = "your-key"
npx expo start
```

In Google Cloud Console enable **Maps JavaScript API** (and **Directions API** for the driving route), and restrict the key (HTTP referrers for web). `EXPO_PUBLIC_` values are bundled into the app, so never use an unrestricted key.

## Google sign-in

Create OAuth client IDs in Google Cloud Console (Credentials) and set any that apply:

```
$env:EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = "...apps.googleusercontent.com"
$env:EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = "..."
$env:EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = "..."
```

The app sends Google's ID token to `POST /api/auth/google` (assumed endpoint), which must verify it and return `{ token, user }`. Add the app's redirect URI to the web client's authorised redirect URIs. Google sign-in generally needs a development build rather than Expo Go on phones.
