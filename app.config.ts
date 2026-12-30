import type { ConfigContext, ExpoConfig } from 'expo/config';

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
  // Set by `eas init`. Without it, updates stay off and local builds run as before.
  // One EAS project per app: EAS_PROJECT_ID_GUEST, EAS_PROJECT_ID_PARTNER, EAS_PROJECT_ID_ADMIN (EAS_PROJECT_ID as fallback).
  const projectId = process.env[`EAS_PROJECT_ID_${variant.toUpperCase()}`] ?? process.env.EAS_PROJECT_ID;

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
    updates: projectId
      ? {
          url: `https://u.expo.dev/${projectId}`,
          enabled: true,
          checkAutomatically: 'ON_LOAD',
          fallbackToCacheTimeout: 0,
        }
      : { enabled: false },
    extra: {
      variant,
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://kailash-backend-ivpi.onrender.com/api/v1/',
      eas: projectId ? { projectId } : undefined,
    },
  };
};
