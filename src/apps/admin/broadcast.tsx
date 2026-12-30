import { useState } from 'react';

import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen, useCityName } from '@/features/admin/pieces';
import { Emblem } from '@/ui/brand';
import { Button, Card, Check, Chips, Col, Field, Notice, Row, Section, T } from '@/ui/kit';
import { ConfirmSheet, PickerField, useCities } from '@/ui/shared';
import { color, space } from '@/ui/theme';

type Who = 'ALL_GUESTS' | 'ALL_OWNERS' | 'CITY';
export default function Broadcast() {
  const cities = useCities();
  const cityName = useCityName();
  const [who, setWho] = useState<Who>('ALL_GUESTS');
  const [city, setCity] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sms, setSms] = useState(false);
  const [ask, setAsk] = useState(false);
  const target = who === 'ALL_GUESTS' ? 'every guest' : who === 'ALL_OWNERS' ? 'every lodge owner' : `guests in ${cityName(city) || 'the city'}`;
  const send = useAction(() => api.admin.broadcast({ segment: who === 'CITY' ? `CITY:${city}` : who, title: title.trim(), body: body.trim(), channels: ['IN_APP', 'PUSH', ...(sms ? ['SMS'] : [])] }), { inline: true, done: 'Message sent', onDone: () => { setAsk(false); setTitle(''); setBody(''); setSms(false); } });
  const bad = title.trim().length < 3 || body.trim().length < 3 || (who === 'CITY' && !city);
  return (
    <Screen title="Send a message" need={['MARKETING_MANAGE']}>
      <Section title="To"><Chips options={[{ value: 'ALL_GUESTS' as Who, label: 'All guests' }, { value: 'CITY' as Who, label: 'One city' }, { value: 'ALL_OWNERS' as Who, label: 'All owners' }]} value={who} onChange={setWho} />{who === 'CITY' ? <PickerField label="City" value={city || null} options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.state }))} onChange={setCity} /> : null}</Section>
      <Card style={{ gap: space.m }}>
        <Field label="Title" placeholder="Long weekend at Srisailam" value={title} onChange={setTitle} maxLength={65} hint={`${title.length} of 65`} />
        <Field label="Message" value={body} onChange={setBody} multiline maxLength={240} hint={`${body.length} of 240`} />
        <Check label="Also send as SMS. This costs money for every number." value={sms} onChange={setSms} />
      </Card>
      <Section title="How it looks"><Card><Row top gap={space.m}><Emblem size={40} /><Col grow><T v="strong">{title || 'Your title'}</T><T v="small" c={color.slate}>{body || 'Your message shows here.'}</T></Col><T v="label" c={color.slate}>now</T></Row></Card></Section>
      <Button icon="send" title="Review and send" disabled={bad} onPress={() => { send.reset(); setAsk(true); }} />
      <Notice tone="neutral" icon="information-outline">You can send five messages an hour. People see them under Notifications.</Notice>
      <ConfirmSheet open={ask} title={`Send to ${target}?`} text={`"${title.trim()}" goes out now${sms ? ', also as SMS' : ''}. It cannot be taken back.`} confirm="Send now" busy={send.busy} error={send.error} onClose={() => setAsk(false)} onConfirm={() => send.run()} />
    </Screen>
  );
}
