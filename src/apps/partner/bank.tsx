import { useRouter } from 'expo-router';
import { useState } from 'react';

import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { bankProblem } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { Button, Card, Field, InfoRow, Notice, Page, Pill, Section, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function Bank() {
  const router = useRouter();
  const { me, setMe } = useSession();
  const [holder, setHolder] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [again, setAgain] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [upi, setUpi] = useState('');
  const problem = bankProblem({ holder, accountNo, ifsc, upi }) ?? (accountNo && accountNo !== again ? 'The two account numbers do not match' : null);
  const save = useAction(() => api.owner.saveBank({ accountHolder: holder.trim(), ...(accountNo ? { accountNo, ifsc } : {}), ...(upi ? { upiId: upi } : {}) }), {
    inline: true, done: 'Saved. Our team verifies it before the next payout.', onDone: () => { setAccountNo(''); setAgain(''); setIfsc(''); setUpi(''); void api.common.me().then(setMe); },
  });
  return (
    <Page header={<TopBar title="Bank account and UPI" onBack={() => router.back()} />}>
      {me?.owner?.bankMasked ? <Card><InfoRow label="Payouts go to" value={me.owner.bankMasked} /></Card> : <Notice tone="info" icon="bank-outline">Tell us where to send your payouts.</Notice>}
      <Section title={me?.owner?.bankMasked ? 'Change it' : 'Add your account'}>
        <Card style={{ gap: space.m }}>
          <Field label="Account holder, as in the bank" value={holder} onChange={setHolder} maxLength={120} />
          <Field label="Account number" value={accountNo} onChange={(v) => setAccountNo(digits(v, 18))} keyboardType="number-pad" secureTextEntry />
          <Field label="Account number again" value={again} onChange={(v) => setAgain(digits(v, 18))} keyboardType="number-pad" />
          <Field label="IFSC" placeholder="SBIN0001234" value={ifsc} onChange={(v) => setIfsc(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))} autoCapitalize="characters" />
          <Field label="UPI ID (or use this instead)" placeholder="name@bank" value={upi} onChange={(v) => setUpi(v.trim())} autoCapitalize="none" keyboardType="email-address" />
        </Card>
      </Section>
      {holder && problem ? <Notice tone="neutral">{problem}</Notice> : null}
      {save.error ? <Notice tone="bad">{save.error}</Notice> : null}
      <Button title="Save" busy={save.busy} disabled={!!problem} onPress={() => save.run()} />
      <Pill tone="info" icon="shield-lock-outline" label="Only the last 4 digits are shown after saving" />
      <T v="small" c={color.slate}>New details replace the old ones and are verified again.</T>
    </Page>
  );
}
