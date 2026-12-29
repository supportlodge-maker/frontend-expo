import * as LocalAuthentication from 'expo-local-authentication';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';

import { useSession } from '../core/session';
import { phoneList } from '../core/storage';
import { Emblem } from './brand';
import { Button, Card, T, Toggle } from './kit';
import { color, space } from './theme';
import { useToast } from './toast';

const AWAY_MS = 60_000;
const setting = { read: async () => (await phoneList.read<boolean>('lock'))[0] === true, write: (on: boolean) => phoneList.write('lock', [on]) };
const unlock = async () => (await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Kailash', cancelLabel: 'Cancel' })).success;
const available = async () => Platform.OS !== 'web' && (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

/** The switch in More. It asks for the fingerprint or phone PIN once before it changes. */
export function AppLockRow() {
  const toast = useToast();
  const [on, setOn] = useState(false);
  useEffect(() => { void setting.read().then(setOn); }, []);
  const change = async (next: boolean) => {
    if (next && !(await available())) return toast.fail(new Error('Set a fingerprint, face or PIN on this phone first.'));
    if (!(await unlock())) return;
    await setting.write(next);
    setOn(next);
  };
  if (Platform.OS === 'web') return null;
  return <Card pad={14}><Toggle label="App lock" hint="Ask for your fingerprint, face or phone PIN when the app opens" value={on} onChange={(v) => void change(v)} /></Card>;
}

/** Covers the app when it starts, and after a minute in the background. */
export function AppLock({ children }: { children: ReactNode }) {
  const { signOut } = useSession();
  const [locked, setLocked] = useState<boolean | null>(Platform.OS === 'web' ? false : null);
  const left = useRef<number | null>(null);
  const open = useCallback(async () => { if (await unlock()) setLocked(false); }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    void setting.read().then(async (on) => {
      // A phone whose screen lock was removed can no longer be asked, so the app opens.
      if (!on || !(await available())) return setLocked(false);
      setLocked(true);
      void open();
    });
    const listener = AppState.addEventListener('change', (status) => {
      if (status === 'background') left.current = Date.now();
      else if (status === 'active' && left.current !== null) {
        const away = Date.now() - left.current;
        left.current = null;
        if (away > AWAY_MS) void setting.read().then((on) => { if (on) setLocked(true); });
      }
    });
    return () => listener.remove();
  }, [open]);
  return (
    <View style={{ flex: 1 }}>
      {locked === null ? null : children}
      {locked ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.indigo, alignItems: 'center', justifyContent: 'center', gap: space.l, padding: space.xl }}>
          <Emblem size={96} /><T v="title" c={color.white}>Kailash is locked</T>
          <Button title="Unlock" icon="fingerprint" onPress={() => void open()} />
          <Button kind="secondary" title="Log out instead" onPress={() => { void signOut(); }} />
        </View>
      ) : null}
    </View>
  );
}
