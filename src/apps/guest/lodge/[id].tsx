import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { callPhone, directionsTo, openUrl } from '@/core/device';
import { dayMonth, daysBetween, money, moneyRounded, monthTitle, clock12, plural, words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { amenityIcon, amenityName, Heart, LodgeTile, Rating, roomFacts } from '@/features/guest/cards';
import { GuestsSheet } from '@/features/guest/GuestsSheet';
import { useAccount } from '@/features/guest/account';
import { PriceTable } from '@/features/guest/PriceTable';
import { useRecentLodges } from '@/features/guest/recent';
import { useStay } from '@/features/guest/stay';
import { LodgePicture } from '@/ui/brand';
import { RoomPhotos } from '@/ui/RoomPhotos';
import { StaySheet } from '@/ui/dates';
import { Button, Card, Col, Divider, Empty, Footer, Icon, IconButton, InfoRow, Loaded, Loading, Pill, Row, Section, Sheet, Stars, T } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { ReasonSheet, useConfig } from '@/ui/shared';
import { color, radius, space } from '@/ui/theme';

export default function LodgePage() {
  const router = useRouter();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { me } = useSession();
  const { stay, change } = useStay();
  const inset = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 760);
  const withAccount = useAccount();
  const { add: remember } = useRecentLodges();
  const [breakup, setBreakup] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'dates' | 'guests' | 'report' | null>(null);
  const [allReviews, setAllReviews] = useState(false);
  const lodge = useQuery({ queryKey: ['lodge', id], queryFn: () => api.guest.lodge(id) });
  const roomQuery = { check_in: stay.checkIn, check_out: stay.checkOut, rooms: stay.rooms, guests: stay.guests };
  const rooms = useQuery({ queryKey: ['rooms', id, roomQuery], queryFn: () => api.guest.rooms(id, roomQuery), staleTime: 0 });
  const reviews = useQuery({ queryKey: ['reviews', id], queryFn: () => api.guest.reviews(id) });
  const amenities = useQuery({ queryKey: ['amenities'], queryFn: api.common.amenities, staleTime: 3_600_000 });
  const config = useConfig();
  const report = useAction((comment: string) => api.guest.reportLocation(id, comment), { done: 'Thank you. Our team will check the pin.', inline: true, onDone: () => setSheet(null) });

  const l = lodge.data;
  const nearby = useQuery({
    queryKey: ['nearby-lodge', id, stay.checkIn, stay.checkOut], enabled: !!l, staleTime: 300_000,
    queryFn: () => api.guest.nearby({ lat: l?.latitude!, lng: l?.longitude!, radius_km: 15, check_in: stay.checkIn, check_out: stay.checkOut, guests: stay.guests }),
  });
  const others = (nearby.data ?? []).filter((x) => x.id !== id && x.available).slice(0, 6);
  useEffect(() => {
    if (l) void remember({ id: l.id, name: l.name, area: l.area, rating: l.rating });
  }, [l, remember]);
  if (!l) {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: inset.top }}>
        <IconButton name="arrow-left" label="Back" onPress={() => router.back()} />
        {lodge.error ? <Empty icon="cloud-off-outline" title="Could not open this lodge" text={lodge.error.message} action="Try again" onAction={() => lodge.refetch()} /> : <Loading />}
      </View>
    );
  }
  const open = (rooms.data ?? []).filter((r) => r.available && r.roomsLeft >= stay.rooms);
  const chosen = open.find((r) => r.id === roomId) ?? open[0];
  const pictures = l.photos.length ? l.photos : [null];
  const nights = daysBetween(stay.checkIn, stay.checkOut);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} scrollEventThrottle={64} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 230)}>
        <View style={{ width, alignSelf: 'center' }}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}>
            {pictures.map((p, i) => <View key={p?.id ?? i} style={{ width }}><LodgePicture url={p?.url} seed={l.id} height={280} /></View>)}
          </ScrollView>
          {pictures.length > 1 ? <View style={{ position: 'absolute', right: 14, bottom: 40, backgroundColor: 'rgba(16,26,71,0.75)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 }}><T v="label" c={color.white}>{photo + 1} of {pictures.length}</T></View> : null}
        </View>
        <View style={{ marginTop: -24, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: color.paper, padding: space.l, gap: space.xl, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
          <View style={{ gap: 10 }}>
            <Row top><Col grow><T v="title">{l.name}</T><T c={color.slate}>{[l.address, l.area].filter(Boolean).join(', ')}</T></Col><Rating value={l.rating} count={l.reviewCount || reviews.data?.total} /></Row>
            <Row wrap>
              {l.offerPct > 0 ? <Pill tone="warn" icon="tag-outline" label={`${l.offerPct}% off`} /> : null}
              {l.payAtLodge ? <Pill tone="good" icon="cash" label="Pay at hotel" /> : null}
              {l.instantConfirm ? <Pill tone="info" icon="lightning-bolt-outline" label="Instant confirmation" /> : null}
              {l.coupleFriendly ? <Pill icon="account-heart-outline" label="Couple friendly" /> : null}
            </Row>
          </View>

          <Card pad={0} style={{ flexDirection: 'row' }}>
            <Pressable accessibilityRole="button" onPress={() => setSheet('dates')} style={{ flex: 1.3, padding: 14 }}><T v="label" c={color.slate}>{plural(nights, 'night')}</T><T v="strong" lines={1}>{dayMonth(stay.checkIn)} – {dayMonth(stay.checkOut)}</T></Pressable>
            <View style={{ width: 1, backgroundColor: color.line }} />
            <Pressable accessibilityRole="button" onPress={() => setSheet('guests')} style={{ flex: 1, padding: 14 }}><T v="label" c={color.slate}>{plural(stay.rooms, 'room')}</T><T v="strong" lines={1}>{plural(stay.guests, 'guest')}</T></Pressable>
          </Card>

          <Section title="Choose a room">
            <Loaded query={rooms} empty={{ when: (d) => !d.length, icon: 'bed-empty', title: 'No rooms listed', text: 'This lodge has not added its rooms yet.' }}>
              {(list) => list.map((r) => {
                const soldOut = !r.available || r.roomsLeft < stay.rooms;
                const on = chosen?.id === r.id;
                const night = r.quote.nights ? Math.round(r.quote.taxablePaise / r.quote.nights / r.quote.rooms) : r.basePricePaise;
                const plain = r.quote.nights ? Math.round(r.quote.subtotalPaise / r.quote.nights / r.quote.rooms) : r.basePricePaise;
                return (
                  <Card key={r.id} style={{ borderWidth: 2, borderColor: on ? color.indigo : 'transparent', opacity: soldOut ? 0.6 : 1, gap: 12 }}>
                    {r.photos?.length ? <RoomPhotos name={r.name} seed={r.id} photos={r.photos} /> : null}
                    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on, disabled: soldOut }} disabled={soldOut} onPress={() => setRoomId(r.id)} style={{ gap: 8 }}>
                      <Row top>
                        <Col grow><T v="strong" style={{ fontSize: 16 }}>{r.name}</T><T v="small" c={color.slate}>{roomFacts(r)}</T></Col>
                        <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} tint={on ? color.indigo : '#A3A9BB'} />
                      </Row>
                      <Row wrap>
                        <T v="heading">{moneyRounded(night)}</T>
                        {plain > night ? <T v="small" c={color.slate} style={{ textDecorationLine: 'line-through' }}>{moneyRounded(plain)}</T> : null}
                        <T v="small" c={color.slate}>a night + GST</T>
                        <View style={{ flex: 1 }} />
                        {soldOut ? <Pill tone="bad" label={!r.roomsLeft ? 'Sold out' : r.roomsLeft < stay.rooms ? `Only ${r.roomsLeft} left` : 'Too small'} /> : r.roomsLeft <= 3 ? <Pill tone="warn" label={`${r.roomsLeft} left`} /> : null}
                      </Row>
                      {stay.guests > r.maxGuests * stay.rooms ? <T v="small" c={color.red}>Fits {plural(r.maxGuests * stay.rooms, 'guest')} in {plural(stay.rooms, 'room')}. Add a room.</T> : null}
                    </Pressable>
                  </Card>
                );
              })}
            </Loaded>
          </Section>

          {l.description ? <Section title="About this lodge"><T>{l.description}</T></Section> : null}

          {l.amenities.length ? (
            <Section title="What you get">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.m }}>
                {l.amenities.map((a) => <Row key={a} style={{ width: '50%' }}><Icon name={amenityIcon(a)} tint={color.royal} /><T v="small" style={{ flex: 1 }}>{amenityName(a, amenities.data)}</T></Row>)}
              </View>
            </Section>
          ) : null}

          <Section title="Good to know">
            <Card>
              <Row><Col grow><T v="label" c={color.slate}>Check-in from</T><T v="heading">{clock12(l.checkInTime)}</T></Col><Col grow><T v="label" c={color.slate}>Check-out by</T><T v="heading">{clock12(l.checkOutTime)}</T></Col></Row><Divider />
                           {(config.data?.cancellationSlabs ?? []).map((s) => <InfoRow key={s.hoursBefore} label={s.hoursBefore ? `Cancel ${s.hoursBefore} hours or more before` : 'Cancel later than that'} value={`${s.refundPct}% back`} />)}
              <Divider />
              {(l.houseRules.length ? l.houseRules : ['Every guest shows a government photo ID at check-in']).map((r) => <Row key={r} top style={{ paddingVertical: 3 }}><Icon name="check" size={18} tint={color.green} /><T v="small" style={{ flex: 1 }}>{r}</T></Row>)}
            </Card>
          </Section>

          <Section title="Location">
            <Card pad={0} style={{ overflow: 'hidden' }}>
              <View style={{ height: 190 }}><MapView state={{ center: { lat: l.latitude, lng: l.longitude }, zoom: 15, pins: [{ id: l.id, lat: l.latitude, lng: l.longitude, label: l.name }] }} /></View>
              <View style={{ padding: 14, gap: space.m }}>
                <T>{[l.address, l.landmark, l.area, l.pincode].filter(Boolean).join(', ')}</T>
                {(l.landmarks ?? []).slice(0, 6).map((m) => <InfoRow key={`${m.category}${m.name}`} label={`${m.name} (${words(m.category).toLowerCase()})`} value={m.distanceM < 1000 ? `${m.distanceM} m` : `${(m.distanceM / 1000).toFixed(1)} km`} />)}
                <Row><Button grow small kind="secondary" icon="directions" title="Directions" onPress={() => (l.directionsUrl ? openUrl(l.directionsUrl) : directionsTo(l))} />
                  {config.data?.supportPhone ? <Button grow small kind="secondary" icon="phone-outline" title="Call us" onPress={() => callPhone(config.data?.supportPhone!)} /> : null}</Row>
                <Button small kind="quiet" title="The pin is in the wrong place" onPress={() => withAccount(() => setSheet('report'))} />
              </View>
            </Card>
          </Section>

          <Section title="Guest reviews" action={(reviews.data?.items.length ?? 0) > 3 ? (allReviews ? 'Show fewer' : 'Show all') : undefined} onAction={() => setAllReviews(!allReviews)}>
            <Loaded query={reviews} empty={{ when: (d) => !d.items.length, icon: 'star-outline', title: 'No reviews yet', text: 'Guests can review after they check out.' }}>
              {(d) => d.items.slice(0, allReviews ? undefined : 3).map((r) => (
                <Card key={r.reviewId} style={{ gap: 6 }}>
                  <Row gap={space.m}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.indigoTint, alignItems: 'center', justifyContent: 'center' }}><T v="strong" c={color.indigo}>{(r.reviewerName[0] ?? 'G').toUpperCase()}</T></View><Col grow><T v="strong">{r.reviewerName}</T><T v="label" c={color.slate}>{r.createdAt ? monthTitle(r.createdAt) : ''}</T></Col><Stars value={r.rating} /></Row>
                  {r.comment ? <T>{r.comment}</T> : null}
                  {r.ownerReply ? <View style={{ backgroundColor: color.indigoTint, borderRadius: radius.m, padding: 12 }}><T v="label" c={color.royal}>Reply from the lodge</T><T v="small">{r.ownerReply}</T></View> : null}
                </Card>
              ))}
            </Loaded>
          </Section>

          {others.length ? (
            <Section title="Other stays nearby">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.l }} contentContainerStyle={{ gap: space.m, paddingHorizontal: space.l, paddingBottom: 8 }}>
                {others.map((o) => <LodgeTile key={o.id} lodge={o} />)}
              </ScrollView>
            </Section>
          ) : null}
        </View>
      </ScrollView>

      <Row style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: inset.top + 8, paddingBottom: 8, paddingHorizontal: 12, justifyContent: 'space-between', backgroundColor: scrolled ? color.white : 'transparent', borderBottomWidth: scrolled ? 1 : 0, borderBottomColor: color.line }}>
        <IconButton name="arrow-left" label="Back" bg="rgba(255,255,255,0.94)" onPress={() => router.back()} />
        {scrolled ? <T v="heading" lines={1} style={{ flex: 1 }}>{l.name}</T> : null}
        <Row><IconButton name="share-variant-outline" label="Share this lodge" tint={color.indigo} bg="rgba(255,255,255,0.94)" onPress={() => { void Share.share({ message: `${l.name}, ${l.area}. Rated ${l.rating.toFixed(1)} on Kailash Stays.${l.directionsUrl ? ` ${l.directionsUrl}` : ''}` }).catch(() => undefined); }} /><Heart lodgeId={l.id} /></Row>
      </Row>

      <Footer>
        <Row gap={space.l}>
          <Col grow>{chosen ? <><T v="heading">{money(chosen.quote.totalPaise)}</T><Pressable accessibilityRole="button" hitSlop={8} onPress={() => setBreakup(true)}><T v="label" c={color.royal} style={{ textDecorationLine: 'underline' }}>{plural(nights, 'night')}, with GST</T></Pressable></> : <T v="small" c={color.slate}>{rooms.isPending ? 'Checking rooms' : 'No rooms for these dates'}</T>}</Col>
          <Button title={!chosen ? 'Change dates' : me ? 'Book this room' : 'Sign in to book'} onPress={() => (chosen ? withAccount(() => router.push({ pathname: '/checkout', params: { lodgeId: l.id, roomTypeId: chosen.id } })) : setSheet('dates'))} />
        </Row>
      </Footer>

      {chosen ? (
        <Sheet open={breakup} title="Price details" onClose={() => setBreakup(false)}>
          <T c={color.slate}>{chosen.name}, {plural(stay.rooms, 'room')}</T>
          <PriceTable quote={chosen.quote} />
        </Sheet>
      ) : null}
      {sheet === 'dates' ? <StaySheet open checkIn={stay.checkIn} checkOut={stay.checkOut} onClose={() => setSheet(null)} onDone={(checkIn, checkOut) => { change({ checkIn, checkOut }); setSheet(null); }} /> : null}
      {sheet === 'guests' ? <GuestsSheet open onClose={() => setSheet(null)} /> : null}
      <ReasonSheet open={sheet === 'report'} title="Wrong location?" label="Tell us where it really is" confirm="Send" danger={false} busy={report.busy} error={report.error} onClose={() => setSheet(null)} onConfirm={report.run} />
    </View>
  );
}
