import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import type { LodgeCard } from '@/api/types';
import { dayMonth, moneyRounded, plural } from '@/core/format';
import { useDebounced } from '@/core/hooks';
import { api } from '@/core/services';
import { amenityIcon, LodgeRow, LodgeTile } from '@/features/guest/cards';
import { GuestsSheet } from '@/features/guest/GuestsSheet';
import { useRecentSearches } from '@/features/guest/recent';
import { useStay } from '@/features/guest/stay';
import { StaySheet } from '@/ui/dates';
import { Button, Chip, Chips, Empty, Field, IconButton, Loading, Row, Sheet, Skeleton, Stars, T, TopBar } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { useCities, useConfig } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const SORTS = [
  { value: 'popularity', label: 'Most popular' }, { value: 'price_asc', label: 'Price: low to high' }, { value: 'price_desc', label: 'Price: high to low' }, { value: 'rating', label: 'Best rated' }, { value: 'distance', label: 'Nearest first' },
];
interface Filters { ac: boolean | null; couple: boolean; payAtHotel: boolean; rating: number; maxPrice: number | null; amenities: string[] }
const NONE: Filters = { ac: null, couple: false, payAtHotel: false, rating: 0, maxPrice: null, amenities: [] };
const PRICES = [1000, 1500, 2000, 3000, 5000, 10000];

export default function Search() {
  const router = useRouter();
  const params = useLocalSearchParams<{ lat?: string; lng?: string }>();
  const at = params.lat && params.lng ? { lat: Number(params.lat), lng: Number(params.lng) } : null;
  const { stay, change } = useStay();
  const cities = useCities();
  const config = useConfig();
  const amenities = useQuery({ queryKey: ['amenities'], queryFn: api.common.amenities, staleTime: 3_600_000 });
  const [text, setText] = useState('');
  const q = useDebounced(text.trim());
  const [sort, setSort] = useState('popularity');
  const [filters, setFilters] = useState(NONE);
  const [draft, setDraft] = useState(NONE);
  const [radius, setRadius] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'filters' | 'sort' | 'dates' | 'guests' | null>(null);
  const searches = useRecentSearches();
  const [asMap, setAsMap] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const km = radius ?? config.data?.nearMeRadiusKm ?? 10;

  const input = {
    city_id: at ? undefined : (stay.cityId ?? undefined), q: q || undefined, check_in: stay.checkIn, check_out: stay.checkOut, rooms: stay.rooms, guests: stay.guests, sort,
    ac: filters.ac ?? undefined, couple_friendly: filters.couple || undefined, pay_at_hotel: filters.payAtHotel || undefined, min_rating: filters.rating || undefined,
    max_price_paise: filters.maxPrice ? filters.maxPrice * 100 : undefined, amenities: filters.amenities.join(',') || undefined, lat: at?.lat, lng: at?.lng,
  };
  const results = useInfiniteQuery({
    queryKey: ['search', input], enabled: !at, initialPageParam: 1, queryFn: ({ pageParam }) => api.guest.search({ ...input, page: pageParam, size: 20 }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
  const nearby = useQuery({
    queryKey: ['nearby', at, km, stay], enabled: !!at,
    queryFn: () => api.guest.nearby({ ...at!, radius_km: km, check_in: stay.checkIn, check_out: stay.checkOut, guests: stay.guests }),
  });
  const active = at ? nearby : results;
  const matches = (l: LodgeCard) =>
    (!filters.couple || l.coupleFriendly) && (!filters.payAtHotel || l.payAtLodge) && l.rating >= filters.rating && (filters.ac === null || l.amenities.includes('AC') === filters.ac) &&
    (!filters.maxPrice || (l.fromPricePaise ?? Infinity) <= filters.maxPrice * 100) && filters.amenities.every((a) => l.amenities.includes(a)) &&
    `${l.name} ${l.area}`.toLowerCase().includes(q.toLowerCase());
  const bySort = (a: LodgeCard, b: LodgeCard) =>
    sort === 'price_asc' ? (a.fromPricePaise ?? Infinity) - (b.fromPricePaise ?? Infinity) : sort === 'price_desc' ? (b.fromPricePaise ?? 0) - (a.fromPricePaise ?? 0) : sort === 'rating' ? b.rating - a.rating : 0;
  const lodges = at ? (nearby.data ?? []).filter(matches).sort(bySort) : (results.data?.pages.flatMap((p) => p.items) ?? []);
  const total = at ? lodges.length : (results.data?.pages[0]?.total ?? 0);
  const count = (filters.ac === null ? 0 : 1) + Number(filters.couple) + Number(filters.payAtHotel) + Number(filters.rating > 0) + Number(!!filters.maxPrice) + filters.amenities.length;
  const city = cities.data?.find((c) => c.id === stay.cityId);
  const chosen = lodges.find((l) => l.id === picked) ?? null;
  const centre = at ?? (chosen ? { lat: chosen.latitude, lng: chosen.longitude } : lodges[0] ? { lat: lodges[0].latitude, lng: lodges[0].longitude } : city ? { lat: city.centerLat, lng: city.centerLng } : { lat: 17.385, lng: 78.4867 });
  const toggle = (next: Partial<Filters>) => setFilters((f) => ({ ...f, ...next }));

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <TopBar title={at ? 'Near you' : (city?.name ?? 'All cities')} subtitle={`${dayMonth(stay.checkIn)} – ${dayMonth(stay.checkOut)} · ${plural(stay.guests, 'guest')}, ${plural(stay.rooms, 'room')}`} onBack={() => router.back()}
        right={<IconButton name={asMap ? 'format-list-bulleted' : 'map-outline'} label={asMap ? 'Show as a list' : 'Show on a map'} tint={color.royal} onPress={() => setAsMap(!asMap)} />} />
      <View style={{ padding: space.l, paddingBottom: space.s, gap: space.m, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <Field label="Lodge, area or landmark" value={text} onChange={setText} icon="magnify" placeholder="Try a temple, station or lodge name" returnKeyType="search" autoCorrect={false} onSubmitEditing={() => { if (text.trim().length > 2) void searches.add(text.trim()); }} />
        {!text && searches.items.length ? <Row wrap><T v="label" c={color.slate}>Recent</T>{searches.items.slice(0, 4).map((w) => <Chip key={w} icon="history" label={w} onPress={() => setText(w)} />)}</Row> : null}
        <FlatList horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -space.l }} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.l }} data={[0]} keyExtractor={String} renderItem={() => (
          <Row>
            <Chip icon="tune-variant" label={count ? `Filters (${count})` : 'Filters'} on={count > 0} onPress={() => { setDraft(filters); setSheet('filters'); }} />
            <Chip icon="sort" label={SORTS.find((s) => s.value === sort)?.label ?? 'Sort'} onPress={() => setSheet('sort')} />
            <Chip icon="calendar-range" label="Dates" onPress={() => setSheet('dates')} />
            <Chip icon="account-group-outline" label="Guests" onPress={() => setSheet('guests')} />
            <Chip label="AC" on={filters.ac === true} onPress={() => toggle({ ac: filters.ac === true ? null : true })} />
            <Chip label="Non-AC" on={filters.ac === false} onPress={() => toggle({ ac: filters.ac === false ? null : false })} />
            <Chip label="Couple friendly" on={filters.couple} onPress={() => toggle({ couple: !filters.couple })} />
            <Chip label="Pay at hotel" on={filters.payAtHotel} onPress={() => toggle({ payAtHotel: !filters.payAtHotel })} />
            <Chip icon="star" label="4 and up" on={filters.rating === 4} onPress={() => toggle({ rating: filters.rating === 4 ? 0 : 4 })} />
          </Row>
        )} />
        {at ? <Chips options={[5, 10, 20].map((n) => ({ value: n, label: `Within ${n} km` }))} value={km} onChange={setRadius} /> : null}
      </View>

      {active.isPending ? <View style={{ paddingHorizontal: space.l, width: '100%', maxWidth: 760, alignSelf: 'center' }}><Skeleton picture rows={2} /></View> : active.error && !lodges.length ? (
        <Empty icon="cloud-off-outline" title="Could not load stays" text={active.error.message} action="Try again" onAction={() => active.refetch()} />
      ) : asMap ? (
        <View style={{ flex: 1 }}>
          <MapView onPin={setPicked} state={{ center: centre, zoom: 13, me: at, selected: picked, pins: lodges.map((l) => ({ id: l.id, lat: l.latitude, lng: l.longitude, label: l.fromPricePaise ? moneyRounded(l.fromPricePaise) : 'Sold out' })) }} />
          {chosen ? <View style={{ position: 'absolute', left: space.l, right: space.l, bottom: space.xl, alignItems: 'center' }}><LodgeTile lodge={chosen} width={280} /></View> : null}
        </View>
      ) : (
        <FlatList
          data={lodges} keyExtractor={(l) => String(l.id)} renderItem={({ item }) => <LodgeRow lodge={item} />}
          contentContainerStyle={{ padding: space.l, paddingTop: space.s, gap: space.l, width: '100%', maxWidth: 760, alignSelf: 'center' }} keyboardShouldPersistTaps="handled"
          ListHeaderComponent={lodges.length ? <T v="small" c={color.slate}>{plural(total, 'stay')} found</T> : undefined}
          onEndReached={() => { if (!at && results.hasNextPage && !results.isFetchingNextPage) void results.fetchNextPage(); }}
          ListFooterComponent={results.isFetchingNextPage ? <Loading /> : undefined}
          ListEmptyComponent={<Empty icon="bed-empty" title="No stays match" text="Try other dates, fewer filters or a wider area." action={count ? 'Clear filters' : undefined} onAction={() => setFilters(NONE)} />}
        />
      )}

      <Sheet open={sheet === 'sort'} title="Sort by" onClose={() => setSheet(null)}>
        {SORTS.filter((s) => s.value !== 'distance' || at).map((s) => <Button key={s.value} kind={sort === s.value ? 'dark' : 'secondary'} title={s.label} onPress={() => { setSort(s.value); setSheet(null); }} />)}
      </Sheet>
      <Sheet open={sheet === 'filters'} title="Filters" onClose={() => setSheet(null)} footer={<Row><Button grow kind="secondary" title="Clear all" onPress={() => setDraft(NONE)} /><Button grow title="Show stays" onPress={() => { setFilters(draft); setSheet(null); }} /></Row>}>
        <T v="heading">Price a night</T>
        <Row wrap>{PRICES.map((p) => <Chip key={p} label={`Up to ₹${p.toLocaleString('en-IN')}`} on={draft.maxPrice === p} onPress={() => setDraft({ ...draft, maxPrice: draft.maxPrice === p ? null : p })} />)}</Row>
        <T v="heading">Guest rating</T>
        <Row><Stars value={draft.rating} size={30} onChange={(rating) => setDraft({ ...draft, rating: draft.rating === rating ? 0 : rating })} /><T v="small" c={color.slate}>{draft.rating ? `${draft.rating} and up` : 'Any rating'}</T></Row>
        <T v="heading">Room and rules</T>
        <Row wrap>
          <Chip label="AC" on={draft.ac === true} onPress={() => setDraft({ ...draft, ac: draft.ac === true ? null : true })} />
          <Chip label="Non-AC" on={draft.ac === false} onPress={() => setDraft({ ...draft, ac: draft.ac === false ? null : false })} />
          <Chip label="Couple friendly" on={draft.couple} onPress={() => setDraft({ ...draft, couple: !draft.couple })} />
          <Chip label="Pay at hotel" on={draft.payAtHotel} onPress={() => setDraft({ ...draft, payAtHotel: !draft.payAtHotel })} />
        </Row>
        <T v="heading">Amenities</T>
        <Row wrap>{(amenities.data ?? []).map((a) => <Chip key={a.code} icon={amenityIcon(a.code)} label={a.name} on={draft.amenities.includes(a.code)} onPress={() => setDraft({ ...draft, amenities: draft.amenities.includes(a.code) ? draft.amenities.filter((c) => c !== a.code) : [...draft.amenities, a.code] })} />)}</Row>
      </Sheet>
      {sheet === 'dates' ? <StaySheet open checkIn={stay.checkIn} checkOut={stay.checkOut} onClose={() => setSheet(null)} onDone={(checkIn, checkOut) => { change({ checkIn, checkOut }); setSheet(null); }} /> : null}
      {sheet === 'guests' ? <GuestsSheet open onClose={() => setSheet(null)} /> : null}
    </View>
  );
}
