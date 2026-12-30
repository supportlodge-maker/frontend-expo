import { Stack } from 'expo-router';

import { StayProvider } from '@/features/guest/stay';
import { AppRoot } from '@/ui/AppRoot';
import { color } from '@/ui/theme';

export const unstable_settings = { anchor: '(tabs)' };

export default function Layout() {
  return (
    <AppRoot>
      {(signedIn) => (
        <StayProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="search" />
            <Stack.Screen name="lodge/[id]" />
            <Stack.Screen name="page/[slug]" />
            <Stack.Screen name="login" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Protected guard={signedIn} redirectTo="login">
              <Stack.Screen name="checkout" options={{ gestureEnabled: false }} />
              <Stack.Screen name="booking/[id]" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="support" />
              <Stack.Screen name="saved-guests" />
              <Stack.Screen name="edit-profile" />
              <Stack.Screen name="add-mobile" />
              <Stack.Screen name="devices" />
            </Stack.Protected>
          </Stack>
        </StayProvider>
      )}
    </AppRoot>
  );
}
