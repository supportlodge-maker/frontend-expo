import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { addDays, addMonths, dayLabel, daysBetween, daysInMonth, firstOfMonth, longDate, monthTitle, plural, today, weekday } from '../core/format';
import { Button, Col, Icon, IconButton, Row, Sheet, T } from './kit';
import { color, radius, space } from './theme';

/** Month grid starting on Monday. Null cells pad the first week. */
export function monthCells(month: string): (string | null)[] {
  const first = firstOfMonth(month);
  const lead = (weekday(first) + 6) % 7;
  return [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i))];
}

function Month({ month, from, to, min, max, onPick }: { month: string; from: string; to: string | null; min?: string; max?: string; onPick: (d: string) => void }) {
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <T key={i} v="label" c={color.slate} center style={{ width: `${100 / 7}%`, paddingVertical: 6 }}>{d}</T>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {monthCells(month).map((day, i) => {
          if (!day) return <View key={i} style={{ width: `${100 / 7}%`, height: 46 }} />;
          const edge = day === from || day === to;
          const inside = to !== null && day > from && day < to;
          const off = (min !== undefined && day < min) || (max !== undefined && day > max);
          return (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={dayLabel(day)} accessibilityState={{ selected: edge, disabled: off }} disabled={off} onPress={() => onPick(day)}
              style={{ width: `${100 / 7}%`, height: 46, justifyContent: 'center', backgroundColor: inside ? color.indigoTint : 'transparent' }}>
              <View style={{ alignSelf: 'center', width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? color.indigo : 'transparent' }}>
                <T v={edge ? 'strong' : 'body'} c={edge ? color.white : off ? '#B4B9C8' : color.ink}>{Number(day.slice(8))}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function MonthBar({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  return (
    <Row>
      <IconButton name="chevron-left" label="Previous month" onPress={() => setMonth(addMonths(month, -1))} />
      <T v="heading" center style={{ flex: 1 }}>{monthTitle(month)}</T>
      <IconButton name="chevron-right" label="Next month" onPress={() => setMonth(addMonths(month, 1))} />
    </Row>
  );
}

/** Check-in and check-out in one calendar. */
export function StaySheet({ open, checkIn, checkOut, onClose, onDone, maxNights = 30 }: { open: boolean; checkIn: string; checkOut: string; onClose: () => void; onDone: (a: string, b: string) => void; maxNights?: number }) {
  const [from, setFrom] = useState(checkIn);
  const [to, setTo] = useState<string | null>(checkOut);
  const [month, setMonth] = useState(firstOfMonth(checkIn));
  const pick = (day: string) => {
    if (to !== null || day <= from) {
      setFrom(day);
      setTo(null);
    } else setTo(daysBetween(from, day) > maxNights ? addDays(from, maxNights) : day);
  };
  return (
    <Sheet open={open} title="Choose your dates" onClose={onClose}
      footer={<Button title={to ? `Done · ${plural(daysBetween(from, to), 'night')}` : 'Choose the check-out date'} disabled={!to} onPress={() => { if (to) onDone(from, to); }} />}>
      <Row>
        <Col grow><T v="label" c={color.slate}>Check-in</T><T v="strong">{dayLabel(from)}</T></Col>
        <Icon name="arrow-right" />
        <Col grow style={{ alignItems: 'flex-end' }}><T v="label" c={color.slate}>Check-out</T><T v="strong">{to ? dayLabel(to) : 'Choose a day'}</T></Col>
      </Row>
      <View><MonthBar month={month} setMonth={setMonth} /><Month month={month} from={from} to={to} min={today()} onPick={pick} /></View>
    </Sheet>
  );
}

/** A form field that opens a calendar for one date. */
export function DateField({ label, value, onChange, min, max, grow }: { label: string; value: string; onChange: (d: string) => void; min?: string; max?: string; grow?: boolean }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(firstOfMonth(value));
  return (
    <View style={[{ gap: 6 }, grow && { flex: 1 }]}>
      <T v="label" c={color.slate}>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${longDate(value)}`} onPress={() => { setMonth(firstOfMonth(value)); setOpen(true); }}
        style={{ minHeight: 50, borderWidth: 1.5, borderColor: color.line, borderRadius: radius.m, backgroundColor: color.white, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: space.s }}>
        <Icon name="calendar-blank-outline" size={19} /><T lines={1} style={{ flex: 1 }}>{longDate(value)}</T>
      </Pressable>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <View><MonthBar month={month} setMonth={setMonth} /><Month month={month} from={value} to={null} min={min} max={max} onPick={(d) => { onChange(d); setOpen(false); }} /></View>
      </Sheet>
    </View>
  );
}
