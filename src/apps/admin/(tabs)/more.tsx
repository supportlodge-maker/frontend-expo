import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';

import { useAction } from '@/core/hooks';
import { appName, appVersion } from '@/core/services';
import { useSession } from '@/core/session';
import { type Permission, ROLES, useAllowed } from '@/features/admin/access';
import { useQueues } from '@/features/admin/pieces';
import { AppLockRow } from '@/ui/AppLock';
import { Button, Card, Col, type IconName, Menu, MenuRow, Page, Pill, Row, Section, T, TopBar } from '@/ui/kit';
import { ConfirmSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

type Item = [href: Href, icon: IconName, title: string, text: string, need: Permission[], badge?: 'requests' | 'tickets'];
const GROUPS: [string, Item[]][] = [
  ['Lodges and owners', [
    ['/lodges', 'home-city-outline', 'All lodges', 'Search, commission, suspend', ['LODGE_MANAGE']],
    ['/owners', 'account-tie-outline', 'Owners', 'KYC, bank, invites and new lodges', ['KYC_MANAGE']],
    ['/new-owner', 'account-plus-outline', 'Register an owner', 'Sends an invitation to sign in', ['ONBOARDING_MANAGE', 'OWNER_REGISTER']],
    ['/requests', 'inbox-arrow-down-outline', 'Lodge applications', 'Owners who applied from the app or website', ['ONBOARDING_MANAGE'], 'requests'],
  ]],
  ['Guests', [
    ['/bookings', 'clipboard-text-search-outline', 'Bookings', 'Find, cancel or refund any booking', ['BOOKING_MANAGE']],
    ['/users', 'account-search-outline', 'Users', 'Details, bookings, block', ['USER_MANAGE']],
    ['/tickets', 'lifebuoy', 'Support tickets', 'Reply and close', ['SUPPORT_MANAGE'], 'tickets'],
    ['/reviews', 'star-outline', 'Reviews', 'Hide abusive or fake ones', ['SUPPORT_MANAGE']],
  ]],
  ['Marketing and website', [
    ['/broadcast', 'bullhorn-outline', 'Send a message', 'To guests, owners or one city', ['MARKETING_MANAGE']],
    ['/banners', 'image-multiple-outline', 'Home banners', 'What guests see first', ['MARKETING_MANAGE']],
    ['/pages', 'file-document-edit-outline', 'Website pages', 'Terms, privacy and cancellation', ['SETTINGS_MANAGE']],
  ]],
  ['Business', [
    ['/reports', 'chart-box-outline', 'Reports', 'GST and Excel exports', ['FINANCE_MANAGE']],
    ['/cities', 'city-variant-outline', 'Cities', 'Where guests can search', ['MASTER_MANAGE']],
    ['/amenities', 'format-list-checks', 'Amenities', 'What lodges can offer', ['MASTER_MANAGE']],
    ['/settings', 'tune-variant', 'Settings', 'Commission, holds, fees, app versions', ['SETTINGS_MANAGE']],
  ]],
  ['Team', [
    ['/team', 'account-key-outline', 'Sub-admins', 'Logins and roles', ['STAFF_MANAGE']],
    ['/agents', 'briefcase-account-outline', 'Field agents', 'Applications to join', ['STAFF_MANAGE']],
    ['/audit', 'history', 'Activity log', 'Who changed what', ['STAFF_MANAGE']],
  ]],
];

export default function More() {
  const router = useRouter();
  const { me, signOut } = useSession();
  const allowed = useAllowed();
  const { counts } = useQueues();
  const [ask, setAsk] = useState(false);
  const out = useAction(signOut);
  return (
    <Page header={<TopBar title="More" />} gap={space.xl}>
      <Card>
        <Row gap={space.m}>
          <Col style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: color.indigo, alignItems: 'center', justifyContent: 'center' }}><T v="title" c={color.white}>{(me?.name?.[0] ?? 'A').toUpperCase()}</T></Col>
          <Col grow><T v="heading" lines={1}>{me?.name}</T><T v="small" c={color.slate} lines={1}>{me?.email}</T></Col>
          <Pill tone="info" label={allowed('STAFF_MANAGE') ? 'Super admin' : (ROLES.find((r) => r.value === me?.role)?.label ?? 'Sub-admin')} />
        </Row>
      </Card>
      {GROUPS.map(([title, items]) => {
        const mine = items.filter((i) => allowed(...i[4]));
        return mine.length ? (
          <Section key={title} title={title}><Menu>{mine.map(([href, icon, name, text, , badge]) => <MenuRow key={name} icon={icon} title={name} text={text} badge={badge ? counts[badge] : undefined} onPress={() => router.push(href)} />)}</Menu></Section>
        ) : null;
      })}
      <Section title="Account"><Menu><MenuRow icon="cellphone-link" title="Signed-in devices" onPress={() => router.push('/devices')} /></Menu><AppLockRow /></Section>
      <Button kind="secondary" icon="logout" title="Log out" onPress={() => setAsk(true)} />
      <T v="small" c={color.slate} center>{appName} {appVersion} · SRR Smart Solutions Pvt. Ltd.</T>
      <ConfirmSheet open={ask} title="Log out?" text="You will need your password and a new code to sign in again." confirm="Log out" busy={out.busy} onClose={() => setAsk(false)} onConfirm={() => out.run()} />
    </Page>
  );
}
