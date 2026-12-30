import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import type { Coupon } from '@/api/types';
import { addDays, digits, groupIndian, longDate, money, parseRupees, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Guard } from '@/features/admin/access';
import { DateField } from '@/ui/dates';
import { Button, Card, Chips, Col, Empty, Field, Loaded, Meter, Notice, Page, Pill, Row, Sheet, T, Toggle, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const worth = (c: Coupon) => (c.type === 'PERCENT' ? `${Number(c.value)}% off${c.maxDiscountPaise ? `, up to ${money(c.maxDiscountPaise)}` : ''}` : `${money(c.value)} off`);
const live = (c: Coupon) => c.active && c.validTill >= today() && !(c.usageLimit && c.usedCount >= c.usageLimit);

function List() {
  const list = useQuery({ queryKey: ['coupons'], queryFn: api.admin.coupons });
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [code, setCode] = useState('');
  const [value, setValue] = useState('');
  const [max, setMax] = useState('');
  const [min, setMin] = useState('');
  const [till, setTill] = useState(addDays(today(), 30));
  const [uses, setUses] = useState('');
  const [each, setEach] = useState('1');
  const [text, setText] = useState('');
  const pct = Number(value);
  const flat = parseRupees(value);
  const standard = `${type === 'PERCENT' ? `${pct}% off${parseRupees(max) ? ` up to ${money(parseRupees(max))}` : ''}` : `${money(flat)} off`}${parseRupees(min) ? ` on bookings from ${money(parseRupees(min))}` : ''}`;
  const add = useAction(() => api.admin.createCoupon({
    code, type, value: type === 'PERCENT' ? pct : flat, maxDiscountPaise: type === 'PERCENT' ? (parseRupees(max) ?? 0) : (flat ?? 0), minBookingPaise: parseRupees(min) ?? 0,
    validTill: till, usageLimit: Number(uses) || 0, perUserLimit: Number(each) || 0, description: text.trim() || standard,
  }), { inline: true, refresh: ['coupons'], done: `${code} is on`, onDone: () => { setOpen(false); setCode(''); setValue(''); setMax(''); setMin(''); setUses(''); setText(''); } });
  const toggle = useAction((c: { code: string; on: boolean }) => api.admin.setCouponActive(c.code, c.on), { refresh: ['coupons'], done: (_, c) => `${c.code} is ${c.on ? 'on' : 'off'}` });
  const bad = !/^[A-Z0-9]{4,12}$/.test(code) || (type === 'PERCENT' ? !(pct > 0 && pct <= 100) : !flat) || (!!max && parseRupees(max) === null) || (!!min && parseRupees(min) === null);
  return (
    <>
      <Button icon="plus" title="New coupon" onPress={() => { add.reset(); setOpen(true); }} />
      <Loaded query={list}>
        {(all) => (all.length ? [...all].sort((a, b) => Number(live(b)) - Number(live(a))).map((c) => {
          const ended = c.validTill < today();
          const used = !!c.usageLimit && c.usedCount >= c.usageLimit;
          return (
            <Card key={c.code} pad={0} style={{ overflow: 'hidden' }}>
              <Row gap={0} style={{ alignItems: 'stretch' }}>
                <View style={{ width: 6, backgroundColor: c.active && !ended && !used ? color.sunrise : '#C9CEDB' }} />
                <Col grow gap={6} style={{ padding: space.l }}>
                  <Row><T v="title" style={{ flex: 1, letterSpacing: 1 }}>{c.code}</T><Pill tone={ended || used ? 'neutral' : c.active ? 'good' : 'warn'} label={ended ? 'Ended' : used ? 'Used up' : c.active ? 'On' : 'Off'} /></Row>
                  <T v="strong" c={color.saffron}>{worth(c)}</T>
                  {c.description ? <T v="small" c={color.slate}>{c.description}</T> : null}
                  <T v="small" c={color.slate}>{c.minBookingPaise ? `Bookings from ${money(c.minBookingPaise)} · ` : ''}until {longDate(c.validTill)}</T>
                  {c.usageLimit ? <><Meter value={c.usedCount / c.usageLimit} tint={color.sunrise} /><T v="label" c={color.slate}>{groupIndian(c.usedCount)} of {groupIndian(c.usageLimit)} used</T></> : <T v="label" c={color.slate}>Used {groupIndian(c.usedCount)} times, no limit</T>}
                  {ended || used ? null : <Toggle label="Guests can use it" value={c.active} disabled={toggle.busy} onChange={(on) => toggle.run({ code: c.code, on })} />}
                </Col>
              </Row>
            </Card>
          );
        }) : <Empty icon="ticket-percent-outline" title="No coupons yet" text="A coupon brings guests back in a quiet week." />)}
      </Loaded>
      <Sheet open={open} title="New coupon" onClose={() => setOpen(false)}>
        <Field label="Code" placeholder="STAY10" value={code} onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))} autoCapitalize="characters" hint="4 to 12 letters and digits" />
        <Chips options={[{ value: 'PERCENT' as const, label: 'Percent' }, { value: 'FLAT' as const, label: 'Fixed amount' }]} value={type} onChange={(t) => { setType(t); setValue(''); }} />
        <Row top>
          <Field grow label={type === 'PERCENT' ? 'Discount, %' : 'Discount'} prefix={type === 'FLAT' ? '₹' : undefined} value={value} onChange={setValue} keyboardType="decimal-pad" />
          {type === 'PERCENT' ? <Field grow label="At most" prefix="₹" value={max} onChange={setMax} keyboardType="decimal-pad" hint="Optional" /> : null}
        </Row>
        <Row top><Field grow label="For bookings from" prefix="₹" value={min} onChange={setMin} keyboardType="decimal-pad" hint="Optional" /><DateField grow label="Last day" value={till} min={today()} onChange={setTill} /></Row>
        <Row top><Field grow label="Total uses" value={uses} onChange={(v) => setUses(digits(v, 7))} keyboardType="number-pad" hint="Empty for no limit" /><Field grow label="Uses per guest" value={each} onChange={(v) => setEach(digits(v, 3))} keyboardType="number-pad" hint="0 for no limit" /></Row>
        <Field label="Text for guests" placeholder="10% off your weekend stay" value={text} onChange={setText} maxLength={200} hint={text.trim() || bad ? undefined : `Empty shows: ${standard}`} />
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title="Create coupon" busy={add.busy} disabled={bad} onPress={() => add.run()} />
      </Sheet>
    </>
  );
}
export default function Coupons() {
  return <Page header={<TopBar title="Coupons" />}><Guard need={['MARKETING_MANAGE']}><List /></Guard></Page>;
}
