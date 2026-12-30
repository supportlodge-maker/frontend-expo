import type { ConfigContext, ExpoConfig } from 'expo/config';

// The Expo (EAS) project that serves each app's over-the-air updates. These ids are not secret.
const EAS_PROJECTS = {
  guest: 'f573201c-ce54-4d34-b13f-ca32fe444cf8',
  partner: 'f104c98d-084a-49ca-979c-ead36a9cc138',
  admin: '48ca5664-a8dc-46c1-a87f-133a8c3a796c',
} as const;

/**
 * One codebase, three apps. APP_VARIANT picks which one is started or built:
 * guest (Kailash Stays), partner (Kailash Partner) or admin (Kailash Admin).
 */
const VARIANTS = {
  guest: { name: 'Kailash Stays', id: 'com.srrsmart.user', scheme: 'kailashstays', iconBackground: '#1B2A6B' },
  partner: { name: 'Kailash Partner', id: 'com.srrsmart.partner', scheme: 'kailashpartner', iconBackground: '#1B2A6B' },
  admin: { name: 'Kailash Admin', id: 'com.srrsmart.admin', scheme: 'kailashadmin', iconBackground: '#1A1D2E' },
} as const;

type Variant = keyof typeof VARIANTS;

function currentVariant(): Variant {
  const value = process.env.APP_VARIANT ?? 'guest';
  if (value in VARIANTS) return value as Variant;
  throw new Error(`APP_VARIANT must be guest, partner or admin, not "${value}"`);
}

export default (_: ConfigContext): ExpoConfig => {
  const variant = currentVariant();
  const app = VARIANTS[variant];
  const usesLocation = variant !== 'admin';
  // EAS_PROJECT_ID_GUEST, EAS_PROJECT_ID_PARTNER and EAS_PROJECT_ID_ADMIN replace the project of one app.
  const projectId = process.env[`EAS_PROJECT_ID_${variant.toUpperCase()}`] || EAS_PROJECTS[variant];

  return {
    name: app.name,
    slug: `kailash-${variant}`,
    scheme: app.scheme,
    version: '2.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    icon: `./assets/${variant}/icon.png`,
    android: {
      package: app.id,
      // The Kotlin apps ended at version code 8.
      versionCode: 100,
      adaptiveIcon: {
        foregroundImage: `./assets/${variant}/adaptive.png`,
        backgroundColor: app.iconBackground,
      },
      permissions: usesLocation
        ? ['android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION']
        : [],
      blockedPermissions: [
        'android.permission.RECORD_AUDIO',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.SYSTEM_ALERT_WINDOW',
      ],
    },
    ios: {
      bundleIdentifier: app.id,
      supportsTablet: true,
      infoPlist:
        variant === 'guest'
          ? { LSApplicationQueriesSchemes: ['tez', 'phonepe', 'paytmmp', 'gpay', 'upi', 'credpay', 'bhim'] }
          : {},
    },
    web: { output: 'single', favicon: `./assets/${variant}/icon.png` },
    plugins: [
      ['expo-router', { root: `./src/apps/${variant}`, asyncRoutes: { web: false } }],
      ['expo-splash-screen', { image: `./assets/${variant}/splash.png`, imageWidth: 160, backgroundColor: app.iconBackground }],
      'expo-font',
      'expo-image',
      'expo-secure-store',
      'expo-sharing',
      'expo-web-browser',
      ...(usesLocation
        ? ([
            [
              'expo-location',
              {
                locationWhenInUsePermission:
                  variant === 'guest'
                    ? 'Kailash Stays uses your location to show lodges near you.'
                    : 'Kailash Partner uses your location to place the pin on your lodge.',
              },
            ],
          ] as [string, object][])
        : []),
      ...(variant === 'partner'
        ? ([
            [
              'expo-image-picker',
              {
                photosPermission: 'Choose photos of your lodge.',
                cameraPermission: 'Take a photo of the guest ID at check-in.',
                microphonePermission: false,
              },
            ],
          ] as [string, object][])
        : []),
      ...(variant === 'guest'
        ? ([['expo-image-picker', { photosPermission: 'Choose your profile photo.', cameraPermission: false, microphonePermission: false }]] as [string, object][])
        : []),
      ...(variant === 'guest' ? [] : ([['expo-local-authentication', { faceIDPermission: `${app.name} uses Face ID to open the app lock.` }]] as [string, object][])),
      [
        'expo-build-properties',
        {
          android: {
            // Razorpay's checkout finds its classes by name, so code shrinking must leave them alone.
            extraProguardRules:
              variant === 'guest'
                ? '-keep class com.razorpay.** { *; }\n-dontwarn com.razorpay.**\n-keepattributes *Annotation*\n-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }'
                : '',
          },
        },
      ],
    ],
    experiments: { reactCompiler: true },
    // Over-the-air updates. The runtime version is the app version: an update reaches only builds with the same
    // version, so bump `version` above whenever a native change (permission, native module, SDK) ships.
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      url: `https://u.expo.dev/${projectId}`,
      enabled: true,
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 0,
      // EAS Build adds the channel by itself. A build made with Gradle has none, and gets no updates, without this.
      requestHeaders: { 'expo-channel-name': variant },
    },
    extra: {
      variant,
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://kailash-backend-ivpi.onrender.com/api/v1/',
      eas: { projectId },
    },
  };
};
