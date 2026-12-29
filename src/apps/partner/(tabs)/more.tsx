import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { callPhone, sendMail } from '@/core/device';
import { useAction } from '@/core/hooks';
import { api, appName, appVersion } from '@/core/services';
import { useSession } from '@/core/session';
import { useCan, useLodges } from '@/features/partner/lodge';
import { AppLockRow } from '@/ui/AppLock';
import { Button, Card, Col, Menu, MenuRow, Page, Pill, Row, Section, T, TopBar } from '@/ui/kit';
import { ConfirmSheet, useConfig } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function More() {
  const router = useRouter();
  const { me, signOut } = useSession();
  const { owner } = useCan();
  const { lodge } = useLodges();
  const config = useConfig();
  const reviews = useQuery({ queryKey: ['reviews', lodge?.id], queryFn: () => api.owner.reviews(lodge?.id!), enabled: owner && !!lodge });
  const unanswered = reviews.data?.filter((r) => !r.ownerReply).length ?? 0;
  const [ask, setAsk] = useState(false);
  const out = useAction(signOut);
  return (
    <Page header={<TopBar title="More" />} gap={space.xl}>
      <Card>
        <Row gap={space.m}>
          <Col style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color.indigo, alignItems: 'center', justifyContent: 'center' }}><T v="title" c={color.white}>{(me?.name?.[0] ?? 'K').toUpperCase()}</T></Col>
          <Col grow><T v="heading" lines={1}>{me?.owner?.businessName ?? me?.name}</T><T v="small" c={color.slate}>{me?.name} · +91 {me?.mobile}</T></Col>
          <Pill tone={owner ? 'info' : 'neutral'} label={owner ? 'Owner' : 'Reception'} />
        </Row>
      </Card>
      {owner ? (
        <>
          <Section title="Your lodge">
            <Menu>
              <MenuRow icon="home-city-outline" title="My lodge" text="Details, location, photos, rooms and house rules" onPress={() => router.push('/lodge')} />
              <MenuRow icon="star-outline" title="Guest reviews" text="Read and reply" badge={unanswered} onPress={() => router.push('/reviews')} />
              <MenuRow icon="tag-outline" title="Offers" text="Discounts for slow weeks" onPress={() => router.push('/offers')} />
              <MenuRow icon="home-plus-outline" title="Add another lodge" onPress={() => router.push('/add-lodge')} />
            </Menu>
          </Section>
          <Section title="Business">
            <Menu>
              <MenuRow icon="account-group-outline" title="Staff logins" text="Give reception its own access" onPress={() => router.push('/staff')} />
              <MenuRow icon="chart-box-outline" title="Occupancy report" onPress={() => router.push('/reports')} />
              <MenuRow icon="shield-check-outline" title="KYC documents" onPress={() => router.push('/kyc')} />
              <MenuRow icon="bank-outline" title="Bank account and UPI" onPress={() => router.push('/bank')} />
            </Menu>
          </Section>
        </>
      ) : null}
      <Section title="Account">
        <Menu>
          <MenuRow icon="bell-outline" title="Notifications" onPress={() => router.push('/notifications')} />
          <MenuRow icon="cellphone-link" title="Signed-in devices" onPress={() => router.push('/devices')} />
          {config.data?.supportPhone ? <MenuRow icon="phone-outline" title="Call partner support" text={config.data.supportPhone} onPress={() => callPhone(config.data?.supportPhone!)} /> : null}
          {config.data?.supportEmail ? <MenuRow icon="email-outline" title="Email partner support" text={config.data.supportEmail} onPress={() => sendMail(config.data?.supportEmail!)} /> : null}
        </Menu>
        <AppLockRow />
      </Section>
      <Button kind="secondary" icon="logout" title="Log out" onPress={() => setAsk(true)} />
      <T v="small" c={color.slate} center>{appName} {appVersion} · SRR Smart Solutions Pvt. Ltd.</T>
      <ConfirmSheet open={ask} title="Log out?" text="You will need a new code to sign in again." confirm="Log out" busy={out.busy} onClose={() => setAsk(false)} onConfirm={() => out.run()} />
    </Page>
  );
}
