import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { LodgeCard } from '@/api/types';
import { currentFix } from '@/core/device';
import { dayLabel, daysBetween, firstName, longDate, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { LodgeTile } from '@/features/guest/cards';
import { GuestsSheet } from '@/features/guest/GuestsSheet';
import { useAccount } from '@/features/guest/account';
import { useRecentLodges } from '@/features/guest/recent';
import { useStay } from '@/features/guest/stay';
import { Emblem, Hero, LodgePicture } from '@/ui/brand';
import { StaySheet } from '@/ui/dates';
import { Button, Card, Chips, Col, Empty, Icon, IconButton, type IconName, Loaded, Row, Section, Sheet, Menu, MenuRow, T } from '@/ui/kit';
import { useCities, useNotices } from '@/ui/shared';
import { color, radius, space } from '@/ui/theme';
import { useToast } from '@/ui/toast';

function Slot({ icon, label, value, onPress, children }: { icon: IconName; label: string; value: string; onPress: () => void; children?: ReactNode }) {
  return (
    <Row style={{ borderRadius: radius.m, borderWidth: 1, borderColor: color.line, paddingRight: children ? 4 : 0 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} onPress={onPress} style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.m, backgroundColor: pressed ? color.indigoTint : 'transparent' })}>
        <Icon name={icon} size={22} tint={color.royal} />
        <Col grow><T v="label" c={color.slate}>{label}</T><T v="strong" lines={1}>{value}</T></Col>
      </Pressable>
      {children}
    </Row>
  );
}

function Strip({ lodges }: { lodges: LodgeCard[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.l }} contentContainerStyle={{ gap: space.m, paddingHorizontal: space.l, paddingBottom: 8 }}>
      {lodges.map((l) => <LodgeTile key={l.id} lodge={l} />)}
    </ScrollView>
  );
}

const STEPS: [IconName, string, string][] = [
  ['magnify', 'Choose a room', 'Pick your dates. The total for the whole stay, with GST, is shown before you book.'],
  ['wallet-outline', 'Choose how to pay', 'Pay online, or at the reception where the lodge allows it.'],
  ['card-account-details-outline', 'Show your booking', 'Carry a photo ID. The reception checks both when you arrive.'],
];
const BANNER: Record<string, [string, string]> = { saffron: ['#8A2E07', '#D9660F'], indigo: ['#1B2A6B', '#3F55BD'], teal: ['#0B4F4A', '#17877E'], maroon: ['#5B1230', '#A02B55'], gold: ['#6B4E0B', '#A97F16'] };

export default function Home() {
  const router = useRouter();
  const { me } = useSession();
  const { stay, change } = useStay();
  const [sheet, setSheet] = useState<'city' | 'dates' | 'guests' | null>(null);
  const cities = useCities();
  const notices = useNotices();
  const home = useQuery({ queryKey: ['home', stay.cityId], queryFn: () => api.guest.home(stay.cityId ?? undefined) });
  const toast = useToast();
  const copy = (code: string) => { void Clipboard.setStringAsync(code).then(() => toast.ok(`${code} copied. Paste it when you pay.`)); };
  const unread = notices.data?.pages[0]?.items.some((n) => !n.isRead);
  const city = cities.data?.find((c) => c.id === stay.cityId);
  const withAccount = useAccount();
  const recent = useRecentLodges();
  const near = useAction(() => currentFix(), { onDone: (fix) => router.push({ pathname: '/search', params: { lat: fix.lat, lng: fix.lng } }) });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingBottom: 32 }}>
      <Hero tall scene>
        <Row gap={space.m}>
          <Emblem size={42} />
          <Col grow><T v="heading" c={color.white} lines={1}>Kailash Stays</T></Col>
          {me ? null : <Button small kind="secondary" title="Sign in" onPress={() => router.push('/login')} />}
          <View>
            <IconButton name="bell-outline" label={unread ? 'Notifications, some unread' : 'Notifications'} tint={color.white} bg="rgba(255,255,255,0.14)" onPress={() => withAccount(() => router.push('/notifications'))} />
            {unread ? <View style={{ position: 'absolute', right: 10, top: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: color.sunrise }} /> : null}
          </View>
        </Row>
        <View style={{ marginTop: space.m }}><T c={color.white}>{me?.name ? `Namaste, ${firstName(me.name)}` : 'Namaste'}</T><T v="hero" c={color.white} style={{ maxWidth: 260 }}>Where are you travelling?</T></View>
      </Hero>

      <View style={{ paddingHorizontal: space.l, gap: space.xl, marginTop: -76, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <Card pad={12} style={{ gap: space.s }}>
          <Slot icon="map-marker-outline" label="City" value={city?.name ?? 'All cities'} onPress={() => setSheet('city')}>
            <Button small kind="quiet" title="Near me" icon="crosshairs-gps" busy={near.busy} onPress={() => near.run()} />
          </Slot>
          <Slot icon="calendar-range" label={plural(daysBetween(stay.checkIn, stay.checkOut), 'night')} value={`${dayLabel(stay.checkIn)} – ${dayLabel(stay.checkOut)}`} onPress={() => setSheet('dates')} />
          <Slot icon="account-group-outline" label="Guests and rooms" value={`${plural(stay.guests, 'guest')}, ${plural(stay.rooms, 'room')}`} onPress={() => setSheet('guests')} />
          <Button title="Search stays" icon="magnify" onPress={() => router.push('/search')} />
        </Card>

        {cities.data ? (
          <Chips options={[{ value: null as number | null, label: 'All cities' }, ...cities.data.map((c) => ({ value: c.id as number | null, label: c.name }))]} value={stay.cityId} onChange={(cityId) => change({ cityId })} />
        ) : null}

        <Loaded query={home} picture rows={2}>
          {(h) => (
            <View style={{ gap: space.xl }}>
              {h.banners.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.l }} contentContainerStyle={{ gap: space.m, paddingHorizontal: space.l }}>
                  {h.banners.map((b) => (
                    <Pressable key={b.bannerId} accessibilityRole="button" onPress={() => { if (b.cityId) change({ cityId: b.cityId }); router.push('/search'); }}>
                      <LinearGradient colors={BANNER[b.theme] ?? BANNER.indigo!} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 286, minHeight: 124, borderRadius: radius.l, padding: space.l, justifyContent: 'space-between', gap: space.s }}>
                        <View><T v="heading" c={color.white}>{b.title}</T><T v="small" c="#F3F0EA">{b.subtitle ?? ''}</T></View>
                        {b.cta ? <Row gap={4}><T v="strong" c={color.white}>{b.cta}</T><Icon name="arrow-right" size={18} tint={color.white} /></Row> : null}
                      </LinearGradient>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              {h.nearby.length ? <Section title="Lodges near you"><Strip lodges={h.nearby} /></Section> : null}
              {recent.items.length ? (
                <Section title="Recently viewed" action="Clear" onAction={() => void recent.clear()}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.l }} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.l, paddingBottom: 6 }}>
                    {recent.items.map((r) => (
                      <Card key={r.id} pad={8} label={r.name} onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: r.id } })} style={{ width: 216 }}>
                        <Row gap={10}><View style={{ width: 56 }}><LodgePicture seed={r.id} height={52} round={10} /></View><Col grow><T v="strong" lines={1} style={{ fontSize: 14 }}>{r.name}</T><T v="label" c={color.slate} lines={1}>{r.area}</T></Col></Row>
                      </Card>
                    ))}
                  </ScrollView>
                </Section>
              ) : null}
              {h.topRated.length ? <Section title={city ? `Top rated in ${city.name}` : 'Top rated stays'} action="See all" onAction={() => router.push('/search')}><Strip lodges={h.topRated} /></Section>
                : <Empty icon="bed-outline" title="No lodges here yet" text="We are adding lodges in this city. Try another one." />}
              {h.offers.length ? (
                <Section title="Coupons you can use">
                  {h.offers.map((o) => (
                    <Pressable key={o.code} accessibilityRole="button" accessibilityLabel={`Copy coupon ${o.code}`} onPress={() => copy(o.code)}
                      style={({ pressed }) => ({ borderWidth: 1.2, borderStyle: 'dashed', borderColor: '#E3A47E', borderRadius: radius.l, padding: 14, backgroundColor: pressed ? '#FFE4D0' : '#FFF9F4', flexDirection: 'row', alignItems: 'center', gap: space.m })}>
                      <Col grow><T v="strong" c={color.saffron} style={{ letterSpacing: 0.5 }}>{o.code}</T><T v="small">{o.description}</T>{o.validTill ? <T v="label" c={color.slate}>Until {longDate(o.validTill)}</T> : null}</Col>
                      <Icon name="content-copy" tint={color.royal} />
                    </Pressable>
                  ))}
                </Section>
              ) : null}
            </View>
          )}
        </Loaded>

        <View style={{ backgroundColor: color.indigo, borderRadius: radius.xl, padding: space.xl, gap: space.l }}>
          <T v="title" c={color.white}>How booking works</T>
          {STEPS.map(([icon, title, text]) => <Row key={title} top gap={space.m}><Icon name={icon} size={24} tint="#FFB45C" /><Col grow><T v="strong" c={color.white}>{title}</T><T v="small" c="#D5DBF5">{text}</T></Col></Row>)}
          <Button small kind="secondary" title="Cancellation and refund rules" onPress={() => router.push({ pathname: '/page/[slug]', params: { slug: 'cancellation' } })} />
        </View>
      </View>

      <Sheet open={sheet === 'city'} title="Choose a city" onClose={() => setSheet(null)}>
        <Menu>
          {[<MenuRow key="all" icon="map-outline" title="All cities" onPress={() => { change({ cityId: null }); setSheet(null); }} />,
            ...(cities.data ?? []).map((c) => <MenuRow key={c.id} icon="map-marker-outline" title={c.name} text={c.state} onPress={() => { change({ cityId: c.id }); setSheet(null); }} />)]}
        </Menu>
      </Sheet>
      {sheet === 'dates' ? <StaySheet open checkIn={stay.checkIn} checkOut={stay.checkOut} onClose={() => setSheet(null)} onDone={(checkIn, checkOut) => { change({ checkIn, checkOut }); setSheet(null); }} /> : null}
      {sheet === 'guests' ? <GuestsSheet open onClose={() => setSheet(null)} /> : null}
    </ScrollView>
  );
}
