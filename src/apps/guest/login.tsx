import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useSession } from '@/core/session';
import Login from '@/ui/Login';

export default function GuestLogin() {
  const router = useRouter();
  const { phase } = useSession();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  useEffect(() => {
    if (phase === 'signedIn') leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
  return <Login onSkip={leave} />;
}
