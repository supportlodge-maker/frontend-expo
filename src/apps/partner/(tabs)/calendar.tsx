import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { CalendarDay } from '@/api/types';
import { addDays, addMonths, dayMonth, daysBetween, daysInMonth, firstOfMonth, money, monthTitle, parseRupees, plural, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { leftoverBlocks } from '@/core/rules';
import { api } from '@/core/services';
import { LodgeChips, useCan, useLodges, useRoomTypes } from '@/features/partner/lodge';
import { monthCells } from '@/ui/dates';
import { Button, Card, Chips, Col, Empty, Field, IconButton, InfoRow, Loaded, Notice, Page, Row, Section, Sheet, Stepper, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const short = (paise: number) => { const r = paise / 100; return r >= 10000 ? `${Math.round(r / 1000)}k` : String(Math.round(r)); };

export default function CalendarTab() {
  const router = useRouter();
  const { can } = useCan();
  const { list, lodge } = useLodges();
  const rooms = useRoomTypes(lodge?.id);
  const [roomId, setRoomId] = useState<number | null>(null);
  const [month, setMonth] = useState(firstOfMonth(today()));
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'price' | 'block' | null>(null);
  const [price, setPrice] = useState('');
  const [count, setCount] = useState(1);
  const [reason, setReason] = useState('');
  const room = rooms.data?.find((r) => r.id === roomId) ?? rooms.data?.[0];
  const start = month < today() ? today() : month;
  const days = useQuery({
    queryKey: ['calendar', room?.id, month], enabled: !!room,
    queryFn: () => api.owner.calendar(room?.id!, start, daysInMonth(month) - daysBetween(month, start)),
  });
  const blocks = useQuery({ queryKey: ['blocks', room?.id], queryFn: () => api.owner.blocks(room?.id!), enabled: !!room });
  const byDate = new Map<string, CalendarDay>((days.data ?? []).map((d) => [d.date, d]));
  const end = to ?? from;
  const clear = () => { setFrom(null); setTo(null); };
  const done = { refresh: ['calendar', 'blocks', 'occupancy'], inline: true, onDone: () => { setSheet(null); clear(); } };
  /** The backend's end dates are the morning after the last night. */
  const range = () => ({ from: from!, toExclusive: addDays(end!, 1) });
  const savePrice = useAction((paise: number | null) => api.owner.setPrice(room?.id!, range().from, range().toExclusive, paise), { ...done, done: (_, paise) => (paise === null ? 'Back to the normal price' : 'Price saved') });
  const block = useAction(() => api.owner.block(room?.id!, { fromDate: range().from, toDate: range().toExclusive, rooms: count, reason: reason.trim() }), { ...done, done: 'Rooms blocked' });
  const unblock = useAction(async () => {
    const r = range();
    const hit = (blocks.data ?? []).filter((b) => b.fromDate < r.toExclusive && b.toDate > r.from);
    for (const b of hit) {
      await api.owner.unblock(b.blockId);
      for (const rest of leftoverBlocks({ from: b.fromDate, toExclusive: b.toDate }, r, today())) {
        await api.owner.block(room?.id!, { fromDate: rest.from, toDate: rest.toExclusive, rooms: b.rooms, reason: b.reason ?? '' });
      }
    }
  }, { ...done, inline: false, done: 'Rooms are open again' });
  const removeBlock = useAction((id: number) => api.owner.unblock(id), { ...done, inline: false, done: 'Block removed' });

  const pick = (day: string) => {
    if (!from || to || day < from) { setFrom(day); setTo(null); } else setTo(day);
  };
  const chosen = from && end ? (days.data ?? []).filter((d) => d.date >= from && d.date <= end) : [];
  const free = chosen.length ? Math.min(...chosen.map((d) => d.free)) : 0;
  const overlaps = from && end ? (blocks.data ?? []).some((b) => b.fromDate <= end && b.toDate > from) : false;
  const paise = parseRupees(price);
  const priceOk = paise !== null && paise >= 10_000 && paise <= 10_000_000;

  if (!can('MANAGE_CALENDAR')) return <Page header={<TopBar title="Calendar" />}><Empty icon="lock-outline" title="Ask the owner" text="Your login does not include prices and room blocks." /></Page>;
  return (
    <Page header={<TopBar title="Prices and rooms" />} onRefresh={() => Promise.all([days.refetch(), blocks.refetch()])}
      footer={from && end && room ? (
        <View style={{ gap: space.s }}>
          <Row><Col grow><T v="strong">{from === end ? dayMonth(from) : `${dayMonth(from)} – ${dayMonth(end)}`}</T><T v="label" c={color.slate}>{plural(daysBetween(from, end) + 1, 'night')}, {free} free on every night</T></Col><IconButton name="close" label="Clear the selection" onPress={clear} /></Row>
          <Row>
            <Button grow small title="Set price" onPress={() => { setPrice(''); savePrice.reset(); setSheet('price'); }} />
            <Button grow small kind="secondary" title="Block rooms" disabled={free < 1} onPress={() => { setCount(1); setReason(''); block.reset(); setSheet('block'); }} />
            {overlaps ? <Button grow small kind="secondary" title="Unblock" busy={unblock.busy} onPress={() => unblock.run()} /> : null}
          </Row>
        </View>
      ) : undefined}>
      <LodgeChips />
      {list.data && !list.data.length ? <Empty icon="calendar-blank-outline" title="No lodge yet" text="Add a lodge first." action="Add a lodge" onAction={() => router.push('/add-lodge')} /> : (
        <Loaded query={rooms}>
          {(types) => types.length && room ? (
            <View style={{ gap: space.l }}>
              <Chips options={types.map((r) => ({ value: r.id, label: r.name }))} value={room.id} onChange={(id) => { setRoomId(id); clear(); }} />
              <Card pad={10}>
                <Row>
                  <IconButton name="chevron-left" label="Previous month" onPress={() => { if (month > firstOfMonth(today())) setMonth(addMonths(month, -1)); }} tint={month > firstOfMonth(today()) ? color.ink : '#C9CEDB'} />
                  <T v="heading" center style={{ flex: 1 }}>{monthTitle(month)}</T>
                  <IconButton name="chevron-right" label="Next month" onPress={() => setMonth(addMonths(month, 1))} />
                </Row>
                <Row gap={0}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <T key={d} v="label" center c={color.slate} style={{ width: `${100 / 7}%`, paddingVertical: 6 }}>{d}</T>)}</Row>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {monthCells(month).map((day, i) => {
                    const d = day ? byDate.get(day) : undefined;
                    if (!day) return <View key={i} style={{ width: `${100 / 7}%`, height: 66 }} />;
                    const past = day < today();
                    const on = !!from && !!end && day >= from && day <= end;
                    const full = !!d && d.free === 0;
                    return (
                      <View key={i} style={{ width: `${100 / 7}%`, height: 66, padding: 2 }}>
                        <Pressable accessibilityRole="button" accessibilityState={{ selected: on, disabled: past }} disabled={past || !d} onPress={() => pick(day)}
                          accessibilityLabel={`${dayMonth(day)}${d ? `, ${d.free} free, ${money(d.pricePaise ?? room.basePricePaise)}` : ''}`}
                          style={{ flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: on ? color.indigo : d?.customPrice ? color.gold : 'transparent', backgroundColor: on ? color.indigo : past ? 'transparent' : full ? color.redTint : color.paper }}>
                          <T v="strong" c={on ? color.white : past ? '#B4B9C8' : color.ink} style={{ fontSize: 14, lineHeight: 18 }}>{Number(day.slice(8))}</T>
                          {d ? <><T c={on ? color.white : full ? color.red : color.green} style={{ fontSize: 10, lineHeight: 14 }}>{full ? 'Full' : `${d.free} free`}</T><T c={on ? '#DCE1F7' : color.slate} style={{ fontSize: 10, lineHeight: 14 }}>₹{short(d.pricePaise ?? room.basePricePaise)}</T></> : null}
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </Card>
              <T v="small" c={color.slate}>Tap a night, then the last night. Gold border: a price you set. Red: sold out or blocked.</T>
              <Button kind="secondary" icon="chart-line-variant" title="Weekend and season prices" onPress={() => router.push('/pricing')} />
              {blocks.data?.length ? (
                <Section title="Blocked rooms">
                  {blocks.data.map((b) => (
                    <Card key={b.blockId} pad={12}><Row><Col grow><T v="strong">{plural(b.rooms, 'room')}, {dayMonth(b.fromDate)} – {dayMonth(addDays(b.toDate, -1))}</T><T v="small" c={color.slate}>{b.reason || 'No reason given'}</T></Col>
                      <Button small kind="secondary" title="Remove" busy={removeBlock.busy && removeBlock.input === b.blockId} onPress={() => removeBlock.run(b.blockId)} /></Row></Card>
                  ))}
                </Section>
              ) : null}
            </View>
          ) : <Empty icon="bed-outline" title="No room types yet" text="Add a room type to set prices and block rooms." action="Add a room type" onAction={() => router.push('/rooms')} />}
        </Loaded>
      )}
      <Sheet open={sheet === 'price'} title="Price a night" onClose={() => setSheet(null)}>
        <InfoRow label="Normal price" value={money(room?.basePricePaise)} />
        <Field label="Price in rupees, before GST" prefix="₹" value={price} onChange={setPrice} keyboardType="decimal-pad" hint="From ₹100 to ₹1,00,000" />
        {savePrice.error ? <Notice tone="bad">{savePrice.error}</Notice> : null}
        <Button title="Save price" busy={savePrice.busy} disabled={!priceOk} onPress={() => savePrice.run(paise)} />
        {chosen.some((d) => d.customPrice) ? <Button kind="secondary" title="Go back to the normal price" disabled={savePrice.busy} onPress={() => savePrice.run(null)} /> : null}
      </Sheet>
      <Sheet open={sheet === 'block'} title="Block rooms" onClose={() => setSheet(null)}>
        <T c={color.slate}>For repairs, or rooms you sold elsewhere. Guests cannot book them.</T>
        <Stepper label="Rooms" value={count} onChange={setCount} max={Math.max(1, free)} />
        <Field label="Reason (optional)" placeholder="Maintenance" value={reason} onChange={setReason} maxLength={120} />
        {block.error ? <Notice tone="bad">{block.error}</Notice> : null}
        <Button title="Block" busy={block.busy} onPress={() => block.run()} />
      </Sheet>
    </Page>
  );
}
