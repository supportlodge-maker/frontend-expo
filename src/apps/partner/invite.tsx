import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import type { OtpSent } from '@/api/types';
import { digits, longDate } from '@/core/format';
import { useAction } from '@/core/hooks';
import { inviteToken, isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { Button, Card, Check, Field, Notice, Page, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function Invite() {
  const router = useRouter();
  const { signIn } = useSession();
  const params = useLocalSearchParams<{ token?: string }>();
  const [link, setLink] = useState(params.token ?? '');
  const [mobile, setMobile] = useState('');
  const [agree, setAgree] = useState(false);
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [code, setCode] = useState('');
  const [info, setInfo] = useState<Record<string, string | null> | null>(null);
  const token = inviteToken(link);
  const check = useAction(() => api.auth.invite(token), { inline: true, onDone: setInfo });
  const send = useAction(() => api.auth.sendOtp(mobile), { inline: true, onDone: setSent });
  const accept = useAction(async () => signIn(await api.auth.acceptInvite(token, sent?.challengeId!, code)), { inline: true });
  return (
    <Page header={<TopBar title="Accept an invitation" onBack={() => router.back()} />}>
      {!info ? (
        <Card style={{ gap: space.m }}>
          <T>Paste the invitation link that the Kailash team sent you.</T>
          <Field label="Invitation link" value={link} onChange={setLink} autoCapitalize="none" autoCorrect={false} multiline />
          {check.error ? <Notice tone="bad">{check.error}</Notice> : null}
          <Button title="Continue" busy={check.busy} disabled={token.length < 10} onPress={() => check.run()} />
        </Card>
      ) : (
        <Card style={{ gap: space.m }}>
          <T v="title">Welcome, {info.ownerName}</T>
          <T c={color.slate}>{info.lodgeName ? `Invitation for ${info.lodgeName}. ` : ''}{info.expiresAt ? `Valid until ${longDate(info.expiresAt)}.` : ''}</T>
          <Field label={`Mobile number${info.mobileHint ? `, ending in ${info.mobileHint.slice(-4)}` : ''}`} prefix="+91" value={mobile} onChange={(v) => setMobile(digits(v, 10))} keyboardType="phone-pad" editable={!sent} />
          {sent ? <Field label="6-digit code" value={code} onChange={(v) => setCode(digits(v, 6))} keyboardType="number-pad" autoFocus autoComplete="sms-otp" /> : null}
          <Check label="I accept the Kailash partner terms" value={agree} onChange={setAgree} />
          {send.error ?? accept.error ? <Notice tone="bad">{accept.error ?? send.error}</Notice> : null}
          {sent ? <Button title="Accept and sign in" busy={accept.busy} disabled={code.length < 6 || !agree} onPress={() => accept.run()} /> : <Button title="Get the code" busy={send.busy} disabled={!isMobile(mobile)} onPress={() => send.run()} />}
        </Card>
      )}
    </Page>
  );
}
