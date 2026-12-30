import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { OtpSent } from '@/api/types';
import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isEmail } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { Button, Card, Chip, Col, Field, Page, Pill, Row, Section, T, TopBar } from '@/ui/kit';
import { ProfilePhoto } from '@/ui/ProfilePhoto';
import { color, space } from '@/ui/theme';

export default function EditProfile() {
  const router = useRouter();
  const { me, setMe } = useSession();
  const [name, setName] = useState(me?.name ?? '');
  const [gender, setGender] = useState(me?.gender ?? '');
  const [email, setEmail] = useState(me?.email ?? '');
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [code, setCode] = useState('');
  const save = useAction(() => api.common.updateMe({ name: name.trim(), ...(gender ? { gender } : {}) }), { done: 'Profile saved', onDone: (next) => { setMe(next); router.back(); } });
  const send = useAction(() => api.guest.sendEmailCode(email.trim()), { onDone: (next) => { setSent(next); setCode(''); } });
  const confirm = useAction(() => api.guest.confirmEmail(sent?.challengeId!, code), { done: 'Email verified', onDone: (next) => { setMe(next); setSent(null); } });
  const verified = !!me?.emailVerified && email.trim() === me.email;
  return (
    <Page header={<TopBar title="Edit profile" onBack={() => router.back()} />}>
      <Card style={{ gap: space.l }}>
        <Row gap={space.l}><ProfilePhoto size={72} /><Col grow><T v="strong">Profile photo</T><T v="small" c={color.slate}>Only you can see it.</T></Col></Row>
        <Field label="Full name" value={name} onChange={setName} maxLength={80} autoComplete="name" />
        <View style={{ gap: 6 }}><T v="label" c={color.slate}>Gender (optional)</T><Row wrap>{[['F', 'Female'], ['M', 'Male'], ['O', 'Other']].map(([v, l]) => <Chip key={v} label={l!} on={gender === v} onPress={() => setGender(v!)} />)}</Row></View>
        <Button title="Save" busy={save.busy} disabled={name.trim().length < 2} onPress={() => save.run()} />
      </Card>
      <Section title="Email">
        <Card style={{ gap: space.m }}>
          <Field label="Email for invoices" value={email} onChange={(v) => { setEmail(v); setSent(null); }} keyboardType="email-address" autoCapitalize="none" />
          {verified ? <Pill tone="good" icon="check" label="Verified" /> : sent ? (
            <><Field label={`Code sent to ${sent.sentTo}`} value={code} onChange={(v) => setCode(digits(v, 6))} keyboardType="number-pad" /><Button title="Verify email" busy={confirm.busy} disabled={code.length < 6} onPress={() => confirm.run()} /></>
          ) : <Button kind="secondary" title="Send a code to verify it" busy={send.busy} disabled={!isEmail(email.trim())} onPress={() => send.run()} />}
        </Card>
      </Section>
    </Page>
  );
}
