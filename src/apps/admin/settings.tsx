import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { AdminSettings, AppConfig } from '@/api/types';
import { addDays, digits, longDate, money, today, words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isEmail } from '@/core/rules';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { DateField } from '@/ui/dates';
import { Button, Card, Chip, Field, InfoRow, Loaded, Notice, Row, Section, T, Toggle } from '@/ui/kit';
import { ConfirmSheet, useConfig } from '@/ui/shared';
import { color, space } from '@/ui/theme';

const number = (text: string, max: number, min = 0) => /^\d+(\.\d{1,2})?$/.test(text) && Number(text) >= min && Number(text) <= max;

function Business({ s }: { s: AdminSettings }) {
  const [hold, setHold] = useState(String(s.holdMinutes));
  const [commission, setCommission] = useState(String(s.defaultCommissionPct));
  const [gateway, setGateway] = useState(String(s.paymentGatewayFeePct));
  const [surcharge, setSurcharge] = useState(String(s.payAtHotelSurchargePct));
  const [radius, setRadius] = useState(String(s.nearMeRadiusKm));
  const [uplift, setUplift] = useState(String(s.festivalUpliftPct));
  const [dates, setDates] = useState(s.festivalDates);
  const [day, setDay] = useState(addDays(today(), 1));
  const save = useAction(() => api.admin.saveSettings({
    holdMinutes: Number(hold), defaultCommissionPct: Number(commission), paymentGatewayFeePct: Number(gateway), payAtHotelSurchargePct: Number(surcharge),
    nearMeRadiusKm: Number(radius), festivalUpliftPct: Number(uplift), festivalDates: dates,
  }), { refresh: ['settings', 'config'], done: 'Settings saved' });
  const bad = !/^\d+$/.test(hold) || !number(hold, 60, 5) ? 'Hold time must be 5 to 60 minutes' : !number(commission, 40) ? 'Commission must be 0 to 40%' : !number(gateway, 5) ? 'The payment fee must be 0 to 5%'
    : !number(surcharge, 50) ? 'The pay at hotel fee must be 0 to 50%' : !number(radius, 100, 0.1) ? 'Near me must be up to 100 km' : !number(uplift, 200) ? 'The festival increase must be 0 to 200%' : null;
  return (
    <>
      <Section title="Bookings and fees">
        <Card style={{ gap: space.m }}>
          <Row top><Field grow label="Payment hold, minutes" value={hold} onChange={(v) => setHold(digits(v, 2))} keyboardType="number-pad" hint="5 to 60" /><Field grow label="Near me, km" value={radius} onChange={setRadius} keyboardType="decimal-pad" hint="Search distance" /></Row>
          <Row top><Field grow label="Commission, %" value={commission} onChange={setCommission} keyboardType="decimal-pad" hint="Unless a lodge has its own" /><Field grow label="Pay at hotel fee, %" value={surcharge} onChange={setSurcharge} keyboardType="decimal-pad" hint="Added for the guest" /></Row>
          <Row top><Field grow label="Payment gateway fee, %" value={gateway} onChange={setGateway} keyboardType="decimal-pad" hint="0 to 5" /><Field grow label="Festival increase, %" value={uplift} onChange={setUplift} keyboardType="decimal-pad" hint="On festival nights" /></Row>
        </Card>
      </Section>
      <Section title="Festival nights">
        <Card style={{ gap: space.m }}>
          <Row wrap>{dates.length ? [...dates].sort().map((d) => <Chip key={d} icon="close" label={longDate(d)} onPress={() => setDates(dates.filter((x) => x !== d))} />) : <T c={color.slate}>No festival nights set.</T>}</Row>
          <Row style={{ alignItems: 'flex-end' }}><DateField grow label="Add a night" value={day} min={today()} onChange={setDay} /><Button kind="secondary" title="Add" disabled={dates.includes(day)} onPress={() => setDates([...dates, day])} /></Row>
        </Card>
      </Section>
      {bad ? <Notice tone="bad">{bad}</Notice> : null}
      <Button title="Save settings" busy={save.busy} disabled={!!bad} onPress={() => save.run()} />
      <Section title="Tax and payouts">
        <Card><InfoRow label={`GST up to ${money(s.gstThresholdPaise)} a night`} value={`${s.gstRateUpToThresholdPct}%`} /><InfoRow label="GST above that" value={`${s.gstRateAboveThresholdPct}%`} /><InfoRow label="TDS on payouts" value={`${s.tdsDeductionPct}%`} /><InfoRow label="Payout cycle" value={words(s.payoutCycle)} /><T v="label" c={color.slate}>Shown for reference only.</T></Card>
      </Section>
    </>
  );
}

function Apps({ c }: { c: AppConfig }) {
  const [phone, setPhone] = useState(c.supportPhone);
  const [email, setEmail] = useState(c.supportEmail);
  const [latest, setLatest] = useState(c.latestAppVersion);
  const [min, setMin] = useState(c.minAppVersion);
  const [url, setUrl] = useState(c.appUpdateUrl);
  const [force, setForce] = useState(c.forceUpdate);
  const [ask, setAsk] = useState(false);
  const save = useAction(() => api.admin.saveAppConfig({ supportPhone: phone.trim(), supportEmail: email.trim(), minAppVersion: min, latestAppVersion: latest || undefined, appUpdateUrl: url.trim() || undefined, forceUpdate: force }), { refresh: ['config'], done: 'App settings saved' });
  const maintenance = useAction((on: boolean) => api.admin.saveAppConfig({ maintenanceMode: on }), { inline: true, refresh: ['config'], done: (_, on) => (on ? 'Maintenance is on' : 'The apps are open again'), onDone: () => setAsk(false) });
  const version = (v: string) => /^\d+\.\d+\.\d+$/.test(v);
  const bad = !isEmail(email.trim()) ? 'Check the support email' : !version(min) || (latest && !version(latest)) ? 'Versions look like 1.2.0' : url && !url.trim().startsWith('https://') ? 'The download link must start with https://' : null;
  return (
    <>
      <Section title="Support contact in the apps"><Card style={{ gap: space.m }}><Field label="Phone" value={phone} onChange={setPhone} keyboardType="phone-pad" maxLength={20} /><Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" /></Card></Section>
      <Section title="App updates">
        <Card style={{ gap: space.m }}>
          <Row top><Field grow label="Newest version" placeholder="1.2.0" value={latest} onChange={setLatest} hint="Offers the update" /><Field grow label="Oldest allowed" value={min} onChange={setMin} hint="Older ones must update" /></Row>
          <Field label="Download link" placeholder="https://" value={url} onChange={setUrl} autoCapitalize="none" keyboardType="url" />
          <Toggle label="Everyone must update" hint="Blocks the apps until the newest version is installed" value={force} onChange={setForce} />
        </Card>
      </Section>
      {bad ? <Notice tone="bad">{bad}</Notice> : null}
      <Button title="Save app settings" busy={save.busy} disabled={!!bad} onPress={() => save.run()} />
      <Card><Toggle label="Maintenance mode" hint="Guests and owners see a notice and cannot use the apps" value={c.maintenanceMode} disabled={maintenance.busy} onChange={(on) => { maintenance.reset(); if (on) setAsk(true); else maintenance.run(false); }} /></Card>
      <ConfirmSheet open={ask} danger title="Turn on maintenance?" text="Nobody can search or book until you turn it off again here." confirm="Turn on" busy={maintenance.busy} error={maintenance.error} onClose={() => setAsk(false)} onConfirm={() => maintenance.run(true)} />
    </>
  );
}

export default function Settings() {
  const settings = useQuery({ queryKey: ['settings'], queryFn: api.admin.settings });
  const config = useConfig();
  return (
    <Screen title="Settings" need={['SETTINGS_MANAGE']}>
      <Loaded query={settings}>{(s) => <Business s={s} />}</Loaded>
      <Loaded query={config}>{(c) => <Apps c={c} />}</Loaded>
    </Screen>
  );
}
