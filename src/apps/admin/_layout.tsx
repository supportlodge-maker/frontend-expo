import { Stack } from 'expo-router';

import { AppRoot } from '@/ui/AppRoot';
import { color } from '@/ui/theme';

export const unstable_settings = { anchor: '(tabs)' };

const SCREENS = [
  '(tabs)', 'lodge/[id]', 'owner/[id]', 'booking/[id]', 'user/[id]', 'lodges', 'bookings', 'owners', 'new-owner', 'requests', 'users', 'team', 'agents',
  'settings', 'reports', 'banners', 'tickets', 'reviews', 'broadcast', 'cities', 'amenities', 'pages', 'audit', 'devices',
];

export default function Layout() {
  return (
    <AppRoot>
      {(signedIn) => (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
          <Stack.Protected guard={signedIn} redirectTo="login">
            {SCREENS.map((name) => <Stack.Screen key={name} name={name} />)}
          </Stack.Protected>
          <Stack.Protected guard={!signedIn} redirectTo="(tabs)">
            <Stack.Screen name="login" options={{ animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
      )}
    </AppRoot>
  );
}
