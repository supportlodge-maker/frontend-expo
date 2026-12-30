import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useAction } from '@/core/hooks';
import { api, appName, appVersion } from '@/core/services';
import { useSession } from '@/core/session';
import { openUrl } from '@/core/device';
import { SignInPrompt } from '@/features/guest/account';
import { Hero } from '@/ui/brand';
import { Button, Col, Menu, MenuRow, Page, Pill, Row, Section, T, TopBar } from '@/ui/kit';
import { ProfilePhoto } from '@/ui/ProfilePhoto';
import { ConfirmSheet, useNotices } from '@/ui/shared';
import { color, space } from '@/ui/theme';

function Policies({ signedIn }: { signedIn?: boolean }) {
  const router = useRouter();
  const page = (slug: string) => router.push({ pathname: '/page/[slug]', params: { slug } });
  return (
    <Section title="Help and policies">
      <Menu>
        {signedIn ? <MenuRow icon="lifebuoy" title="Help & support" text="Ask us, call or email" onPress={() => router.push('/support')} /> : null}
        <MenuRow icon="cash-refund" title="Cancellation and refunds" onPress={() => page('cancellation')} />
        <MenuRow icon="file-document-outline" title="Terms of service" onPress={() => page('terms')} />
        <MenuRow icon="shield-lock-outline" title="Privacy policy" onPress={() => page('privacy')} />
        <MenuRow icon="storefront-outline" title="List your lodge" text="Open the partner website" onPress={() => openUrl('https://kailash-stays-partner-3u95.onrender.com')} />
      </Menu>
    </Section>
  );
}

export default function Profile() {
  const router = useRouter();
  const { me, signOut, forget } = useSession();
  const notices = useNotices();
  const unread = notices.data?.pages[0]?.items.filter((n) => !n.isRead).length ?? 0;
  const [ask, setAsk] = useState<'out' | 'delete' | null>(null);
  const out = useAction(signOut);
  const remove = useAction(() => api.common.deleteMe(), { inline: true, onDone: () => { void forget(); } });
  if (!me) return <Page header={<TopBar title="Profile" />} gap={space.xl}><SignInPrompt icon="account-circle-outline" title="Welcome to Kailash Stays" text="One account for the app and the website." /><Policies /></Page>;
  return (
    <ScrollView style={{ backgroundColor: color.paper }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Hero>
        <Row gap={space.l}>
          <ProfilePhoto />
          <Col grow gap={2}><T v="title" c={color.white} lines={1}>{me?.name || 'Add your name'}</T>{me?.mobile ? <T c="#DCE1F7">+91 {me.mobile}</T> : null}
            {me?.email ? <Pill tone={me.emailVerified ? 'good' : 'warn'} label={me.emailVerified ? me.email : 'Email not verified'} /> : null}</Col>
        </Row>
      </Hero>
      <View style={{ padding: space.l, gap: space.xl, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <Section title="Your account">
          <Menu>
            <MenuRow icon="account-edit-outline" title="Edit profile" text="Name, gender and email" onPress={() => router.push('/edit-profile')} />
            <MenuRow icon="cellphone" title={me.mobile ? 'Mobile number' : 'Add your mobile number'} text={me.mobile ? `+91 ${me.mobile}, used to sign in` : 'To sign in with a code as well as Google'} onPress={() => router.push('/add-mobile')} />
            <MenuRow icon="account-multiple-outline" title="Saved guests" text="Family and friends you book for" onPress={() => router.push('/saved-guests')} />
            <MenuRow icon="bell-outline" title="Notifications" badge={unread} onPress={() => router.push('/notifications')} />
            <MenuRow icon="shield-account-outline" title="Signed-in devices" text="See where your account is open" onPress={() => router.push('/devices')} />
          </Menu>
        </Section>
        <Policies signedIn />
        <Button kind="secondary" icon="logout" title="Log out" onPress={() => setAsk('out')} />
        <Button kind="quiet" title="Delete my account" onPress={() => setAsk('delete')} />
        <T v="small" c={color.slate} center>{appName} {appVersion} · SRR Smart Solutions Pvt. Ltd.</T>
      </View>
      <ConfirmSheet open={ask === 'out'} title="Log out?" text="You will need to sign in again." confirm="Log out" busy={out.busy} onClose={() => setAsk(null)} onConfirm={() => out.run()} />
      <ConfirmSheet open={ask === 'delete'} danger title="Delete your account?" text="Your profile, saved guests and wishlist are removed. This cannot be undone. Finish or cancel upcoming bookings first." confirm="Delete" busy={remove.busy} error={remove.error} onClose={() => { setAsk(null); remove.reset(); }} onConfirm={() => remove.run()} />
    </ScrollView>
  );
}
