import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { focusManager, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { openUrl } from '../core/device';
import { updateKind } from '../core/rules';
import { api, appName, appVersion, queries, variant } from '../core/services';
import { SessionProvider, useSession } from '../core/session';
import { AppLock } from './AppLock';
import { Emblem, Hero } from './brand';
import { Button, Empty, Loading, Sheet, T } from './kit';
import { color } from './theme';
import { ToastHost } from './toast';

void SplashScreen.preventAutoHideAsync();

/** Everything around the screens of an app: fonts, sign-in state, update notice. `children` is its navigator. */
export function AppRoot({ children }: { children: (signedIn: boolean) => ReactNode }) {
  const [fontsReady, fontError] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  useEffect(() => {
    const listener = AppState.addEventListener('change', (status) => {
      if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
    });
    return () => listener.remove();
  }, []);
  if (!fontsReady && !fontError) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queries}>
        <SessionProvider>
          <ToastHost>
            <StatusBar style="auto" />
            <Gate>{children}</Gate>
            <UpdateNotice />
          </ToastHost>
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function Gate({ children }: { children: (signedIn: boolean) => ReactNode }) {
  const { phase, retry } = useSession();
  useEffect(() => {
    SplashScreen.hide();
  }, []);
  if (phase === 'starting' || phase === 'offline') {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper }}>
        <Hero tall><View style={{ height: 120 }} /><Emblem size={76} /><T v="hero" c={color.white}>{appName}</T></Hero>
        {phase === 'starting' ? <Loading text="Connecting to Kailash. The first start of the day can take up to a minute." /> : (
          <Empty icon="cloud-off-outline" title="Could not reach the server" text="You are still signed in. Check your connection and try again." action="Try again" onAction={retry} />
        )}
      </View>
    );
  }
  const app = <>{children(phase === 'signedIn')}</>;
  // Guests browse freely; the apps that hold guest and payment details can be locked.
  return phase === 'signedIn' && variant !== 'guest' ? <AppLock>{app}</AppLock> : app;
}

function UpdateNotice() {
  const config = useQuery({ queryKey: ['config'], queryFn: api.common.config, staleTime: 3_600_000 });
  const [later, setLater] = useState(false);
  if (!config.data) return null;
  const kind = updateKind(appVersion, config.data);
  const required = kind === 'required';
  return (
    <Sheet open={kind !== 'none' && (required || !later)} title={required ? 'Update required' : 'Update available'} onClose={() => { if (!required) setLater(true); }}>
      <T>{required ? 'This version of the app is no longer supported. Update to continue.' : 'A newer version of the app is ready with the latest fixes.'}</T>
      {config.data.appUpdateUrl ? <Button title="Download the update" icon="download" onPress={() => openUrl(config.data.appUpdateUrl)} /> : <T c={color.slate}>The download link is not ready yet. Please contact support.</T>}
      {required ? null : <Button kind="quiet" title="Later" onPress={() => setLater(true)} />}
    </Sheet>
  );
}
