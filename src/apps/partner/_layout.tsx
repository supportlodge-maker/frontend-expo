import { Stack } from 'expo-router';

import { LodgeProvider } from '@/features/partner/lodge';
import { AppRoot } from '@/ui/AppRoot';
import { color } from '@/ui/theme';

export const unstable_settings = { anchor: '(tabs)' };

const SCREENS = ['(tabs)', 'booking/[id]', 'walk-in', 'add-lodge', 'lodge', 'lodge-details', 'location', 'photos', 'rooms', 'pricing', 'amenities', 'policies', 'offers', 'staff', 'kyc', 'bank', 'reports', 'reviews', 'notifications', 'devices'];

export default function Layout() {
  return (
    <AppRoot>
      {(signedIn) => (
        <LodgeProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
            <Stack.Protected guard={signedIn} redirectTo="login">
              {SCREENS.map((name) => <Stack.Screen key={name} name={name} />)}
            </Stack.Protected>
            <Stack.Protected guard={!signedIn} redirectTo="(tabs)">
              <Stack.Screen name="login" options={{ animation: 'fade' }} />
              <Stack.Screen name="apply" />
              <Stack.Screen name="invite" />
            </Stack.Protected>
          </Stack>
        </LodgeProvider>
      )}
    </AppRoot>
  );
}
