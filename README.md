# Kailash apps (Expo)

The three Kailash apps in one Expo project, rebuilt from the Kotlin project `lodge_frontend`.

| App | For | Package | Start |
| --- | --- | --- | --- |
| Kailash Stays | Guests | `com.srrsmart.user` | `npm run guest` |
| Kailash Partner | Lodge owners and reception | `com.srrsmart.partner` | `npm run partner` |
| Kailash Admin | Platform team | `com.srrsmart.admin` | `npm run admin` |

All three use the live backend unless you point them somewhere else.

## Run on your computer

You need Node 22 or newer.

```
npm install
npm run guest
```

Press `w` to open the app in a browser, which is the quickest way to look at it. On a phone the apps need their own
development build, because payments and maps use native code that Expo Go does not have:

```
npx cross-env APP_VARIANT=guest expo run:android
```

That needs Android Studio, or a phone with USB debugging and the Android SDK.

To use another backend, create a file called `.env.local`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.5:8000/api/v1/
```

## Build the APKs

With an Expo account, in the cloud:

```
npx eas-cli build --platform android --profile guest-apk
npx eas-cli build --platform android --profile partner-apk
npx eas-cli build --platform android --profile admin-apk
```

Without an Expo account, on a computer with the Android SDK (Windows uses `gradlew.bat`):

```
npx cross-env APP_VARIANT=guest expo prebuild --platform android --clean
cd android
gradlew.bat assembleRelease
```

A release that should replace the old Kotlin apps on phones must be signed with the same key as those apps.
A local release build is signed with the debug key until you set your own in `android/app/build.gradle`.

## Over-the-air updates

Every build contains its app's own update address and channel (`guest`, `partner` or `admin`). An app looks for an update
when it is opened, downloads it in the background and uses it from the next start.

To send one, sign in with `npx eas-cli login` and run the script for each app that should get it:

```
npm run update:guest -- "What changed"
npm run update:partner -- "What changed"
npm run update:admin -- "What changed"
```

An update can change screens, texts and logic. A new permission, native package, Expo version, icon or app name needs a
new APK, and a higher `version` in `app.config.ts`, because updates reach only builds with the same `version`.

## Where things are

```
app.config.ts          names, icons, permissions of each app (APP_VARIANT picks one)
assets/<app>/          icon and splash screen
src/apps/<app>/        the screens; every file is a route
src/features/<app>/    parts shared by screens of one app
src/api/               every backend endpoint and its types
src/core/              sign-in, network, money, dates, rules (no screens)
src/ui/                design: colours, type, components, artwork, map
tests/                 npm test
```

## Checks

```
npm run typecheck
npm test
```

## What the backend must have first

- **Photos, KYC and guest ID uploads** need file storage on the server. Check-in in the partner app needs the ID photo.
- **Online payment** needs real Razorpay keys on the server. Until then the guest app says so and offers paying at the hotel.
- **Push messages** need a Firebase project. Until then notices show inside the apps.

## Google sign-in (guest app, Android)

The button appears once the backend knows the Google client. No app rebuild is needed for that.

1. In Google Cloud Console, set up the OAuth consent screen, then create two OAuth client IDs in the same project:
   - **Web application**: its client ID goes into `GOOGLE_CLIENT_IDS` on the backend.
   - **Android**: package `com.srrsmart.user` and the SHA-1 of the key that signs the app. Add one for each signing key, including the Play Store's.
2. Restart the backend. `app/config` then returns `googleClientId`, and the sign-in page shows the button.

There is no secret in the app. The backend checks every Google token itself.
