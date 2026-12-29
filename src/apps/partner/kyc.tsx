import { useQuery } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';

import { words } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { upload } from '@/core/upload';
import { Button, Card, Col, Loaded, Notice, Page, Pill, Row, T, TopBar } from '@/ui/kit';
import { color, space, type Tone } from '@/ui/theme';

const DOCS: [string, string, string][] = [
  ['ID_PROOF', 'Owner photo ID', 'Aadhaar, passport or driving licence'], ['PAN', 'PAN card', 'Of the owner or the business'],
  ['GST', 'GST certificate', 'If you are registered'], ['TRADE_LICENCE', 'Trade licence', 'Or lodge registration'], ['BANK_PROOF', 'Bank proof', 'Cancelled cheque or first page of the passbook'],
];
const tone = (s: string): Tone => (['VERIFIED', 'APPROVED'].includes(s) ? 'good' : s === 'REJECTED' ? 'bad' : 'warn');

export default function Kyc() {
  const router = useRouter();
  const status = useQuery({ queryKey: ['kyc'], queryFn: api.owner.kyc });
  const add = useAction(async (docType: string) => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'application/pdf'], copyToCacheDirectory: true });
    const file = result.canceled ? undefined : result.assets[0];
    if (!file) return false;
    const done = await upload('KYC_DOC', { uri: file.uri, mimeType: file.mimeType ?? 'application/octet-stream' });
    await api.owner.attachKyc({ docType, ...done });
    return true;
  }, { refresh: ['kyc'], inline: true, done: (ok) => (ok ? 'Document sent for checking' : undefined) });
  return (
    <Page header={<TopBar title="KYC documents" onBack={() => router.back()} />} onRefresh={status.refetch} gap={space.m}>
      <Loaded query={status}>
        {(k) => (
          <>
            <Card><Row><Col grow><T v="heading">Your KYC</T><T v="small" c={color.slate}>{k.kycStatus === 'VERIFIED' ? 'All done. You can receive payouts.' : 'We need these before we can pay you.'}</T></Col><Pill tone={tone(k.kycStatus)} label={words(k.kycStatus)} /></Row></Card>
            {k.remarks ? <Notice tone="warn" icon="message-alert-outline">{k.remarks}</Notice> : null}
            {add.error ? <Notice tone="bad">{add.error}</Notice> : null}
            {DOCS.map(([type, title, hint]) => {
              const doc = k.documents.filter((d) => d.docType === type).at(-1);
              return (
                <Card key={type} pad={14}>
                  <Row gap={space.m}><Col grow><T v="strong">{title}</T><T v="small" c={color.slate}>{doc?.remarks || hint}</T>{doc ? <Row style={{ marginTop: 6 }}><Pill tone={tone(doc.status)} label={words(doc.status)} /></Row> : null}</Col>
                    <Button small kind="secondary" title={doc ? 'Replace' : 'Upload'} busy={add.busy && add.input === type} disabled={add.busy} onPress={() => add.run(type)} /></Row>
                </Card>
              );
            })}
            <T v="small" c={color.slate}>JPG, PNG or PDF, up to 10 MB each. Only the platform team can open them.</T>
          </>
        )}
      </Loaded>
    </Page>
  );
}
