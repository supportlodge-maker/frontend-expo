import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { callPhone, openUrl } from '@/core/device';
import { dateTime, money, plural, words } from '@/core/format';
import { useAction, usePaged } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen, useCityName } from '@/features/admin/pieces';
import { Button, Card, Chips, Col, Divider, InfoRow, Loaded, Notice, Pill, Row, Sheet, ShowMore, T } from '@/ui/kit';
import { MapView } from '@/ui/map/MapView';
import { ConfirmSheet, ReasonSheet } from '@/ui/shared';
import { color, radius, space, type Tone } from '@/ui/theme';

const STATES = [{ value: 'SUBMITTED', label: 'New' }, { value: 'INFO_REQUESTED', label: 'Asked for more' }, { value: 'APPROVED', label: 'Approved' }, { value: 'REJECTED', label: 'Rejected' }];
const TONES: Record<string, Tone> = { SUBMITTED: 'warn', INFO_REQUESTED: 'info', APPROVED: 'good', REJECTED: 'bad' };
export default function Requests() {
  const city = useCityName();
  const [status, setStatus] = useState('SUBMITTED');
  const [open, setOpen] = useState<number | null>(null);
  const [ask, setAsk] = useState<'info' | 'approve' | 'reject' | null>(null);
  const list = usePaged(['requests', status], (page) => api.admin.requests(status, page));
  const one = useQuery({ queryKey: ['request', open], queryFn: () => api.admin.request(open ?? 0), enabled: open !== null });
  const id = open ?? 0;
  const [target, setTarget] = useState(0);
  const refresh = ['requests', 'request', 'queue', 'owners', 'lodges'];
  const done = () => setAsk(null);
  const view = useAction(async (docId: number) => openUrl((await api.admin.requestDocument(id, docId)).url), { inline: true });
  const start = (a: 'info' | 'approve' | 'reject') => { setTarget(id); setOpen(null); info.reset(); approve.reset(); reject.reset(); setAsk(a); };
  const info = useAction((note: string) => api.admin.askInfo(target, note), { inline: true, refresh, done: 'Question sent to the applicant', onDone: done });
  const approve = useAction(() => api.admin.approveRequest(target), { inline: true, refresh, done: 'Approved. The owner gets an invitation.', onDone: done });
  const reject = useAction((reason: string) => api.admin.rejectRequest(target, reason), { inline: true, refresh, done: 'Application rejected', onDone: done });
  return (
    <Screen title="Lodge applications" need={['ONBOARDING_MANAGE']} onRefresh={list.refetch}>
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'inbox-outline', title: 'Nothing here', text: 'Owners who apply from the partner app or the website show here.' }}>
        {(p) => p.items.map((r) => (
          <Card key={r.id} label={`${r.lodgeName ?? r.applicantName}, open`} onPress={() => { view.reset(); setOpen(r.id); }} style={{ gap: 4 }}>
            <Row><T v="strong" style={{ flex: 1 }} lines={1}>{r.lodgeName ?? 'Lodge without a name'}</T><Pill tone={TONES[r.status] ?? 'neutral'} label={STATES.find((s) => s.value === r.status)?.label ?? words(r.status)} /></Row>
            <T v="small" c={color.slate}>{[r.applicantName, city(r.cityId)].filter(Boolean).join(' · ')}</T><T v="label" c={color.slate}>{r.reference} · {dateTime(r.createdAt)}</T>
          </Card>
        ))}
      </Loaded>
      <ShowMore list={list} />
      <Sheet open={open !== null} title={one.data?.lodgeName ?? 'Application'} onClose={() => setOpen(null)}>
        <Loaded query={one} rows={1}>
          {(r) => {
            const p = r.payload ?? {};
            return (
              <>
                <Card><InfoRow label="Applicant" value={r.applicantName} /><InfoRow label="Mobile" value={r.mobile ?? '–'} /><InfoRow label="Email" value={r.email ?? '–'} /><InfoRow label="City" value={city(r.cityId) || '–'} />{r.address ? <InfoRow label="Address" value={r.address} /> : null}
                  {p.rooms?.length ? <><Divider />{p.rooms.map((x, i) => <InfoRow key={i} label={`${x.name}, ${plural(x.totalRooms, 'room')}`} value={money(x.basePricePaise)} />)}</> : null}
                </Card>
                {r.latitude && r.longitude ? <View style={{ height: 180, borderRadius: radius.l, overflow: 'hidden' }}><MapView state={{ center: { lat: r.latitude, lng: r.longitude }, zoom: 15, picking: false, pins: [{ id: r.id, lat: r.latitude, lng: r.longitude, label: r.lodgeName ?? 'Lodge' }], accuracyM: null }} /></View> : null}
                {r.documents?.map((d) => <Button key={d.id} kind="secondary" icon="file-document-outline" title={`Open ${words(d.docType)}`} busy={view.busy && view.input === d.id} disabled={view.busy} onPress={() => view.run(d.id)} />)}
                {view.error ? <Notice tone="bad">{view.error}</Notice> : null}
                {['SUBMITTED', 'INFO_REQUESTED'].includes(r.status) ? (
                  <Col gap={space.m}>
                    {r.mobile ? <Button kind="secondary" icon="phone-outline" title="Call the applicant" onPress={() => callPhone(r.mobile ?? '')} /> : null}
                    <Button kind="secondary" icon="comment-question-outline" title="Ask for more information" onPress={() => start('info')} />
                    <Row><Button grow kind="danger" title="Reject" onPress={() => start('reject')} /><Button grow icon="check" title="Approve" onPress={() => start('approve')} /></Row>
                  </Col>
                ) : null}
              </>
            );
          }}
        </Loaded>
      </Sheet>
      <ReasonSheet open={ask === 'info'} title="Ask for more information" label="Your question" confirm="Send question" min={5} danger={false} busy={info.busy} error={info.error} onClose={done} onConfirm={info.run} />
      <ReasonSheet open={ask === 'reject'} title="Reject this application?" text="The applicant is told the reason." confirm="Reject" min={5} busy={reject.busy} error={reject.error} onClose={done} onConfirm={reject.run} />
      <ConfirmSheet open={ask === 'approve'} title="Approve this application?" text="This makes an owner account and a draft lodge, and sends the invitation to sign in. The lodge still needs photos, KYC and your review before it goes live." confirm="Approve" busy={approve.busy} error={approve.error} onClose={done} onConfirm={() => approve.run()} />
    </Screen>
  );
}
