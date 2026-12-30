import { useRouter } from 'expo-router';
import { useState } from 'react';

import { usePaged } from '@/core/hooks';
import { api } from '@/core/services';
import { KycPill, Screen } from '@/features/admin/pieces';
import { Button, Card, Chips, Col, Empty, Field, Loaded, Row, ShowMore, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

const STATES = [{ value: null, label: 'All' }, { value: 'SUBMITTED', label: 'To review' }, { value: 'VERIFIED', label: 'Verified' }, { value: 'PENDING', label: 'No KYC yet' }, { value: 'REJECTED', label: 'Refused' }];
export default function Owners() {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [text, setText] = useState('');
  const list = usePaged(['owners', status], (page) => api.admin.owners(status ?? undefined, page));
  return (
    <Screen title="Owners" need={['KYC_MANAGE']} onRefresh={list.refetch}>
      <Field label="Search" icon="magnify" placeholder="Business, name or mobile" value={text} onChange={setText} />
      <Chips options={STATES} value={status} onChange={setStatus} />
      <Loaded query={list}>
        {(p) => {
          const rows = p.items.filter((o) => `${o.businessName} ${o.contactName} ${o.mobile}`.toLowerCase().includes(text.trim().toLowerCase()));
          return rows.length ? rows.map((o) => (
            <Card key={o.ownerId} label={`${o.businessName ?? o.contactName}, open`} onPress={() => router.push({ pathname: '/owner/[id]', params: { id: o.ownerId } })}>
              <Row gap={space.m}><Col grow><T v="strong">{o.businessName || o.contactName || `Owner ${o.ownerId}`}</T><T v="small" c={color.slate}>{[o.businessName ? o.contactName : '', o.mobile, o.email].filter(Boolean).join(' · ') || 'No contact yet'}</T></Col><KycPill status={o.kycStatus} /></Row>
            </Card>
          )) : <Empty icon="account-tie-outline" title="No owner found" text="Change the search, or register a new owner." />;
        }}
      </Loaded>
      <ShowMore list={list} />
      <Button kind="secondary" icon="account-plus-outline" title="Register an owner" onPress={() => router.push('/new-owner')} />
    </Screen>
  );
}
