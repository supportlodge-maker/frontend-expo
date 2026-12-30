import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useSession } from '@/core/session';
import Login from '@/ui/Login';

export default function GuestLogin() {
  const router = useRouter();
  const { phase, me } = useSession();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  useEffect(() => {
    if (phase !== 'signedIn') return;
    // Google gives no number, and without one there is no second way to sign in.
    if (me && !me.mobile) router.replace('/add-mobile');
    else leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  return <Login onSkip={leave} />;
}
