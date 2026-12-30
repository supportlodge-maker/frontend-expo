import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { LodgeCard } from '../../api/types';
import { money, moneyRounded, plural, words } from '../../core/format';
import { useAction } from '../../core/hooks';
import { api } from '../../core/services';
import { useSession } from '../../core/session';
import { amenityIcon } from '../../ui/amenities';
import { LodgePicture } from '../../ui/brand';
import { Card, Col, Icon, Pill, Row, T } from '../../ui/kit';
import { color, radius } from '../../ui/theme';
import { useAccount } from './account';

export const useWishlist = () => useQuery({ queryKey: ['wishlist'], queryFn: api.guest.wishlist, enabled: useSession().phase === 'signedIn' });

export function Heart({ lodgeId, plain }: { lodgeId: number; plain?: boolean }) {
  const list = useWishlist();
  const saved = !!list.data?.some((w) => w.lodgeId === lodgeId);
  const toggle = useAction(() => (saved ? api.guest.removeWish(lodgeId) : api.guest.addWish(lodgeId)), {
    refresh: ['wishlist'], done: saved ? 'Removed from your wishlist' : 'Saved to your wishlist',
  });
  const withAccount = useAccount();
  const on = toggle.busy ? !saved : saved;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={saved ? 'Remove from wishlist' : 'Save to wishlist'} accessibilityState={{ selected: saved }} hitSlop={6} onPress={() => withAccount(() => toggle.run())}
      style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: plain ? 'transparent' : 'rgba(255,255,255,0.94)' }}>
      <Icon name={on ? 'heart' : 'heart-outline'} size={22} tint={on ? color.red : color.indigo} />
    </Pressable>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  if (!value) return <Pill label="New" tone="info" />;
  return (
    <Row gap={3}><Icon name="star" size={16} tint={color.gold} /><T v="strong" style={{ fontSize: 14 }}>{value.toFixed(1)}</T>{count ? <T v="small" c={color.slate}>({count})</T> : null}</Row>
  );
}

function Price({ lodge }: { lodge: LodgeCard }) {
  if (!lodge.available || lodge.fromPricePaise === null) return <T v="strong" c={color.red}>Sold out for these dates</T>;
  const before = lodge.originalPricePaise && lodge.originalPricePaise > lodge.fromPricePaise ? lodge.originalPricePaise : null;
  return (
    <Row gap={6} style={{ alignItems: 'baseline' }}>
      <T v="heading">{moneyRounded(lodge.fromPricePaise)}</T>
      {before ? <T v="small" c={color.slate} style={{ textDecorationLine: 'line-through' }}>{moneyRounded(before)}</T> : null}
      <T v="small" c={color.slate}>a night</T>
    </Row>
  );
}

const photoOf = (l: LodgeCard) => l.coverPhotoUrl ?? l.photoUrl;
export const distanceText = (km: number | null) => (km === null ? '' : km < 1 ? `${Math.round(km * 1000)} m away` : `${km.toFixed(1)} km away`);

/** The heart sits beside the pressable card, not inside it: a button within a button confuses screen readers. */
function Frame({ lodge, width, children }: { lodge: LodgeCard; width?: number | `${number}%`; children: ReactNode }) {
  const router = useRouter();
  return (
    <View style={width ? { width } : undefined}>
      <Card pad={0} label={lodge.name} onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: lodge.id } })} style={{ overflow: 'hidden' }}>{children}</Card>
      <View style={{ position: 'absolute', right: 10, top: 10 }}><Heart lodgeId={lodge.id} /></View>
      {lodge.offerPct > 0 ? <View pointerEvents="none" style={{ position: 'absolute', left: 12, top: 14, flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: color.sunrise, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4 }}><Icon name="tag" size={13} tint={color.ink} /><T v="label" c={color.ink} style={{ fontWeight: '600' }}>{lodge.offerPct}% off</T></View> : null}
    </View>
  );
}

/** Large card for search results. */
export function LodgeRow({ lodge }: { lodge: LodgeCard }) {
  const facts = [lodge.amenities.includes('AC') ? 'AC' : null, lodge.payAtLodge ? 'Pay at hotel' : null, lodge.coupleFriendly ? 'Couple friendly' : null].filter(Boolean);
  return (
    <Frame lodge={lodge}>
      <LodgePicture url={photoOf(lodge)} seed={lodge.id} height={172} />
      <View style={{ padding: 14, gap: 6 }}>
        <Row top>
          <Col grow><T v="heading" lines={1}>{lodge.name}</T><T v="small" c={color.slate} lines={1}>{[lodge.area, distanceText(lodge.distanceKm)].filter(Boolean).join(' · ')}</T></Col>
          <Rating value={lodge.rating} count={lodge.reviewCount} />
        </Row>
        {facts.length ? <T v="small" c={color.slate}>{facts.join(' · ')}</T> : null}
        <Row wrap style={{ justifyContent: 'space-between' }}>
          <Price lodge={lodge} />
          {lodge.available && lodge.roomsLeft > 0 && lodge.roomsLeft <= 3 ? <Pill tone="bad" label={`Only ${lodge.roomsLeft} left`} /> : lodge.instantConfirm ? <Pill tone="good" icon="lightning-bolt" label="Instant" /> : null}
        </Row>
      </View>
    </Frame>
  );
}

/** Small card for the sideways lists on Home and the map. */
export function LodgeTile({ lodge, width = 248 }: { lodge: LodgeCard; width?: number | `${number}%` }) {
  return (
    <Frame lodge={lodge} width={width}>
      <LodgePicture url={photoOf(lodge)} seed={lodge.id} height={136} />
      <View style={{ padding: 12, gap: 4 }}>
        <T v="strong" lines={1}>{lodge.name}</T>
        <Row><T v="small" c={color.slate} lines={1} style={{ flex: 1 }}>{distanceText(lodge.distanceKm) || lodge.area}</T><Rating value={lodge.rating} /></Row>
        <Price lodge={lodge} />
      </View>
    </Frame>
  );
}

export { amenityIcon };
export const amenityName = (code: string, names?: { code: string; name: string }[]) => names?.find((a) => a.code === code)?.name ?? words(code);

export const roomFacts = (r: { ac: boolean; bedType: string; sizeSqft: number; maxGuests: number }) =>
  [r.ac ? 'AC' : 'Non-AC', r.bedType, r.sizeSqft ? `${r.sizeSqft} sq ft` : '', `up to ${plural(r.maxGuests, 'guest')}`].filter(Boolean).join(' · ');
export { money };
