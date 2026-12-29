import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen, useCityName } from '@/features/admin/pieces';
import { Button, Card, Col, Field, IconButton, Loaded, Notice, Pill, Row, Sheet, T } from '@/ui/kit';
import { ConfirmSheet, PickerField, useCities } from '@/ui/shared';
import { color } from '@/ui/theme';

export default function Banners() {
  const cities = useCities();
  const cityName = useCityName();
  const list = useQuery({ queryKey: ['banners'], queryFn: api.admin.banners });
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState<{ id: number; title: string } | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [city, setCity] = useState(0);
  const [order, setOrder] = useState('1');
  const add = useAction(() => api.admin.addBanner({ title: title.trim(), subtitle: subtitle.trim(), target: '', sortOrder: Number(order) || 0, cityId: city || undefined }), { inline: true, refresh: ['banners'], done: 'Banner added', onDone: () => { setOpen(false); setTitle(''); setSubtitle(''); setCity(0); } });
  const remove = useAction((id: number) => api.admin.removeBanner(id), { inline: true, refresh: ['banners'], done: 'Banner removed', onDone: () => setRemoving(null) });
  return (
    <Screen title="Home banners" need={['MARKETING_MANAGE']} onRefresh={list.refetch}>
      <Button icon="plus" title="New banner" onPress={() => { add.reset(); setOpen(true); }} />
      <Loaded query={list} empty={{ when: (b) => !b.length, icon: 'image-multiple-outline', title: 'No banners', text: 'Guests see banners at the top of the home screen.' }}>
        {(all) => all.map((b) => (
          <Card key={b.id} style={{ backgroundColor: color.indigo, borderColor: color.indigo }}>
            <Row top><Col grow gap={4}><T v="heading" c={color.white}>{b.title}</T>{b.subtitle ? <T v="small" c="#C9D1F2">{b.subtitle}</T> : null}<Row style={{ marginTop: 6 }}><Pill tone="info" label={b.cityId ? `Opens ${cityName(b.cityId)}` : 'All cities'} /><Pill label={`Place ${b.sortOrder}`} /></Row></Col><IconButton name="delete-outline" label={`Remove ${b.title}`} tint={color.white} onPress={() => { remove.reset(); setRemoving({ id: b.id, title: b.title }); }} /></Row>
          </Card>
        ))}
      </Loaded>
      <Sheet open={open} title="New banner" onClose={() => setOpen(false)}>
        <Field label="Title" placeholder="Sankranti stays" value={title} onChange={setTitle} maxLength={80} />
        <Field label="Text below it" value={subtitle} onChange={setSubtitle} maxLength={120} />
        <PickerField label="Opens a search in" value={city} options={[{ value: 0, label: 'All cities' }, ...(cities.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} onChange={setCity} />
        <Field label="Place in the row" value={order} onChange={(v) => setOrder(digits(v, 2))} keyboardType="number-pad" hint="1 is first" />
        {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
        <Button title="Add banner" busy={add.busy} disabled={title.trim().length < 2} onPress={() => add.run()} />
      </Sheet>
      <ConfirmSheet open={!!removing} danger title="Remove this banner?" text={`"${removing?.title ?? ''}" disappears from the guest app.`} confirm="Remove" busy={remove.busy} error={remove.error} onClose={() => setRemoving(null)} onConfirm={() => removing && remove.run(removing.id)} />
    </Screen>
  );
}
