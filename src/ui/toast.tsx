import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { messageOf } from '../core/client';
import { Icon, T } from './kit';
import { color, radius, space } from './theme';

interface Toast { text: string; bad: boolean }
const Context = createContext<{ ok: (text: string) => void; fail: (error: unknown) => void }>({ ok: () => {}, fail: () => {} });
export const useToast = () => useContext(Context);

export function ToastHost({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inset = useSafeAreaInsets();
  const show = useCallback((next: Toast) => {
    clearTimeout(timer.current);
    setToast(next);
    timer.current = setTimeout(() => setToast(null), next.bad ? 6000 : 3500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const ok = useCallback((text: string) => show({ text, bad: false }), [show]);
  const fail = useCallback((error: unknown) => show({ text: typeof error === 'string' ? error : messageOf(error), bad: true }), [show]);
  return (
    <Context.Provider value={{ ok, fail }}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: space.l, right: space.l, top: inset.top + space.m, alignItems: 'center' }}>
          <Pressable accessibilityLiveRegion="polite" accessibilityRole="alert" onPress={() => setToast(null)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, backgroundColor: toast.bad ? '#8C1D18' : color.night, borderRadius: radius.m, paddingHorizontal: space.l, paddingVertical: space.m, maxWidth: 560 }}>
            <Icon name={toast.bad ? 'alert-circle-outline' : 'check-circle-outline'} tint={color.white} />
            <T c={color.white} style={{ flexShrink: 1 }}>{toast.text}</T>
          </Pressable>
        </View>
      ) : null}
    </Context.Provider>
  );
}
