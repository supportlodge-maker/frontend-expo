import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import type { OwnerInvite } from '@/api/types';
import { openUrl } from '@/core/device';
import { dateTime, words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { lodgeDraftProblem } from '@/core/rules';
import { api } from '@/core/services';
import { useAllowed } from '@/features/admin/access';
import { KycPill, Screen } from '@/features/admin/pieces';
import { EMPTY_DRAFT, LodgeForm } from '@/features/partner/LodgeForm';
import { Button, Card, Col, Empty, Icon, IconButton, InfoRow, Loaded, Menu, MenuRow, Notice, Pill, Row, Section, Sheet, T } from '@/ui/kit';
import { ConfirmSheet, ReasonSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

/** What the admin reads about the invitation. The owner can sign in with the mobile number whatever its state is. */
function inviteText(invite: OwnerInvite) {
  switch (invite.status) {
    case 'SENT': return `Invitation sent ${dateTime(invite.sentAt)}. The link works until ${dateTime(invite.expiresAt)}.`;
    case 'CANCELLED': return `Invitation cancelled ${dateTime(invite.cancelledAt)}. The link no longer works.`;
    case 'EXPIRED': return `The invitation expired ${dateTime(invite.expiresAt)}.`;
    case 'USED': return 'The owner accepted the invitation.';
  }
}

type Ask = 'kyc-ok' | 'kyc-no' | 'bank-ok' | 'bank-no' | 'revoke' | 'lodge';
export default function Owner() {
  const router = useRouter();
  const allowed = useAllowed();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const detail = useQuery({ queryKey: ['owner', id], queryFn: () => api.admin.kyc(id), enabled: allowed('KYC_MANAGE') });
  const [ask, setAsk] = useState<Ask | null>(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const close = () => setAsk(null);
  const refresh = ['owner', 'owners', 'queue', 'admin-lodge'];
  const kyc = useAction((d: { ok: boolean; remarks: string }) => api.admin.decideKyc(id, d.ok, d.remarks), { inline: true, refresh, done: (_, d) => (d.ok ? 'KYC verified' : 'KYC refused, the owner sees why'), onDone: close });
  const bank = useAction((d: { ok: boolean; remarks: string }) => api.admin.decideBank(id, d.ok, d.remarks), { inline: true, refresh, done: (_, d) => (d.ok ? 'Bank details verified' : 'Bank details refused'), onDone: close });
  const invite = useAction((a: 'send' | 'resend' | 'revoke') => api.admin.invite(id, a), { refresh, done: (_, a) => (a === 'revoke' ? 'Invitation cancelled' : 'Invitation sent'), onDone: close });
  const add = useAction(() => api.admin.addLodgeToOwner(id, { ...draft, name: draft.name.trim(), area: draft.area.trim(), description: draft.description.trim() }), {
    inline: true, refresh: ['lodges'], done: 'Draft lodge added', onDone: (l) => { close(); setDraft(EMPTY_DRAFT); if (allowed('LODGE_MANAGE')) router.push({ pathname: '/lodge/[id]', params: { id: l.id } }); },
  });
  const problem = lodgeDraftProblem(draft);
  return (
    <Screen title="Owner" subtitle={detail.data?.owner.businessName ?? undefined} need={['KYC_MANAGE']} onRefresh={detail.refetch}>
      <Loaded query={detail}>
        {(d) => (
          <>
            <Card style={{ gap: space.m }}>
              <Row gap={space.m}><Col grow><T v="title">{d.owner.businessName || `Owner ${id}`}</T><T v="small" c={color.slate}>{d.owner.gstNo ? `GST ${d.owner.gstNo}` : 'No GST number given'}</T></Col><KycPill status={d.owner.kycStatus} /></Row>
              {d.owner.status !== 'ACTIVE' ? <Notice tone="neutral" icon="email-outline">Account: {words(d.owner.status)}</Notice> : null}
            </Card>
            <Section title={`Documents (${d.documents.length})`}>
              {d.documents.length ? (
                <Card style={{ gap: space.m }}>
                  {d.documents.map((doc) => (
                    <Row key={doc.docId} gap={space.m}>
                      <Icon name="file-document-outline" size={26} tint={color.royal} />
                      <Col grow><T v="strong">{words(doc.docType)}</T><T v="small" c={color.slate}>{[dateTime(doc.createdAt), words(doc.status), doc.remarks].filter(Boolean).join(' · ')}</T></Col>
                      {doc.url ? <IconButton name="open-in-new" label={`Open ${words(doc.docType)}`} tint={color.royal} onPress={() => openUrl(doc.url ?? '')} /> : null}
                    </Row>
                  ))}
                  <T v="label" c={color.slate}>Links work for five minutes. Pull down to refresh them.</T>
                </Card>
              ) : <Card><Empty icon="file-alert-outline" title="No documents yet" text="The owner adds them in the partner app under KYC documents." /></Card>}
              {d.owner.kycStatus !== 'VERIFIED' || d.documents.length ? <Row><Button grow kind="danger" title="Refuse" onPress={() => { kyc.reset(); setAsk('kyc-no'); }} />{d.owner.kycStatus !== 'VERIFIED' ? <Button grow icon="shield-check-outline" title="Verify KYC" disabled={!d.documents.length} onPress={() => { kyc.reset(); setAsk('kyc-ok'); }} /> : null}</Row> : null}
            </Section>
            <Section title="Bank or UPI">
              {d.bank ? (
                <Card style={{ gap: space.m }}>
                  <Col><InfoRow label="Account holder" value={d.bank.holderName ?? '–'} />{d.bank.accountLast4 ? <InfoRow label="Account" value={`•••• ${d.bank.accountLast4}`} /> : null}{d.bank.ifsc ? <InfoRow label="IFSC" value={d.bank.ifsc} /> : null}{d.bank.upiId ? <InfoRow label="UPI ID" value={d.bank.upiId} /> : null}</Col>
                  {d.bank.verified ? <Pill tone="good" icon="check" label="Verified" /> : <Row><Button grow small kind="danger" title="Refuse" onPress={() => { bank.reset(); setAsk('bank-no'); }} /><Button grow small title="Mark verified" onPress={() => { bank.reset(); setAsk('bank-ok'); }} /></Row>}
                </Card>
              ) : <Notice tone="neutral" icon="bank-off-outline">The owner has not added bank or UPI details yet.</Notice>}
            </Section>
            <Section title="Help this owner">
              {d.invite ? <Notice tone={d.invite.status === 'CANCELLED' ? 'bad' : d.invite.status === 'USED' ? 'good' : 'neutral'} icon={d.invite.status === 'CANCELLED' ? 'link-off' : 'email-outline'}>{inviteText(d.invite)}</Notice> : null}
              <Menu>
                {allowed('LODGE_MANAGE') ? <MenuRow icon="home-plus-outline" title="Add a lodge" text="A draft that the owner completes" onPress={() => { add.reset(); setAsk('lodge'); }} /> : null}
                {allowed('ONBOARDING_MANAGE', 'OWNER_REGISTER') ? <MenuRow icon="email-fast-outline" title={d.invite === null || d.invite?.status === 'CANCELLED' ? 'Send a new invitation' : 'Send the invitation again'} text="A new link to sign in for the first time" onPress={() => invite.run('resend')} /> : null}
                {allowed('ONBOARDING_MANAGE', 'OWNER_REGISTER') && (d.invite === undefined || d.invite?.status === 'SENT') ? <MenuRow icon="link-off" tint={color.red} title="Cancel the invitation" onPress={() => setAsk('revoke')} /> : null}
              </Menu>
            </Section>
          </>
        )}
      </Loaded>
      <ConfirmSheet open={ask === 'kyc-ok'} title="Verify this owner's KYC?" text="You have opened the documents, and the names match. The owner's lodges can then be approved and paid." confirm="Verify" busy={kyc.busy} error={kyc.error} onClose={close} onConfirm={() => kyc.run({ ok: true, remarks: '' })} />
      <ReasonSheet open={ask === 'kyc-no'} title="Refuse KYC" text="The owner sees this and sends the documents again." label="What is wrong" confirm="Refuse" busy={kyc.busy} error={kyc.error} onClose={close} onConfirm={(remarks) => kyc.run({ ok: false, remarks })} />
      <ConfirmSheet open={ask === 'bank-ok'} title="Mark bank details as verified?" text="Payouts go to this account. Check that the holder's name matches the KYC documents." confirm="Mark verified" busy={bank.busy} error={bank.error} onClose={close} onConfirm={() => bank.run({ ok: true, remarks: '' })} />
      <ReasonSheet open={ask === 'bank-no'} title="Refuse bank details" label="What is wrong" confirm="Refuse" busy={bank.busy} error={bank.error} onClose={close} onConfirm={(remarks) => bank.run({ ok: false, remarks })} />
      <ConfirmSheet open={ask === 'revoke'} title="Cancel the invitation?" text="Links that were sent stop working. The owner's account stays, and they can still sign in with their mobile number." confirm="Cancel invitation" danger busy={invite.busy} onClose={close} onConfirm={() => invite.run('revoke')} />
      <Sheet open={ask === 'lodge'} title="Add a lodge" onClose={close}>
        <LodgeForm value={draft} onChange={setDraft} />
        {add.error ? <Notice tone="bad">{add.error}</Notice> : problem && draft.name ? <Notice tone="neutral">{problem}</Notice> : null}
        <Button title="Add draft lodge" busy={add.busy} disabled={!!problem} onPress={() => add.run()} />
      </Sheet>
    </Screen>
  );
}
