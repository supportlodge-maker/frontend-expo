import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { Me } from '../api/types';
import { ApiError, type Tokens } from './client';
import { api, onSessionEnded, queries } from './services';
import { tokenStore } from './storage';

type State = { phase: 'starting' | 'signedOut' | 'offline' } | { phase: 'signedIn'; me: Me };

interface Session {
  phase: State['phase'];
  me: Me | null;
  setMe: (me: Me) => void;
  signIn: (tokens: Tokens, prepare?: () => Promise<unknown>) => Promise<void>;
  signOut: () => Promise<void>;
  forget: () => Promise<void>;
  retry: () => void;
}
const Context = createContext<Session | null>(null);
export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ phase: 'starting' });

  const restore = useCallback(async () => {
    if (!(await tokenStore.read())) return setState({ phase: 'signedOut' });
    try {
      setState({ phase: 'signedIn', me: await api.common.me() });
    } catch (error) {
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
        await tokenStore.write(null);
        setState({ phase: 'signedOut' });
      } else {
        // A server that does not answer is no reason to sign anyone out.
        setState({ phase: 'offline' });
      }
    }
  }, []);

  useEffect(() => {
    onSessionEnded(() => {
      queries.clear();
      setState({ phase: 'signedOut' });
    });
    void restore();
  }, [restore]);

  const forget = useCallback(async () => {
    await tokenStore.write(null);
    queries.clear();
    setState({ phase: 'signedOut' });
  }, []);

  const value = useMemo<Session>(
    () => ({
      phase: state.phase,
      me: state.phase === 'signedIn' ? state.me : null,
      setMe: (me) => setState({ phase: 'signedIn', me }),
      async signIn(tokens, prepare) {
        await tokenStore.write({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
        try {
          await prepare?.();
          const me = await api.common.me();
          queries.clear();
          setState({ phase: 'signedIn', me });
        } catch (error) {
          await tokenStore.write(null);
          throw error;
        }
      },
      async signOut() {
        await api.auth.logout().catch(() => undefined);
        await forget();
      },
      forget,
      retry() {
        setState({ phase: 'starting' });
        void restore();
      },
    }),
    [state, forget, restore],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
