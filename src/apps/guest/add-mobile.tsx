import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import type { OtpSent } from '@/api/types';
import { digits } from '@/core/format';
import { useAction, useCountdown } from '@/core/hooks';
import { isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { useSession } from '@/core/session';
import { Button, Card, Field, Notice, Page, Row, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

/** Adds or changes the number a guest signs in with. Also opens right after a first Google sign-in. */
export default function AddMobile() {
  const router = useRouter();
  const { me, setMe, signIn } = useSession();
  const [mobile, setMobile] = useState('');
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const wait = useCountdown(resendAt);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const send = useAction(() => api.guest.sendMobileCode(mobile), {
    inline: true,
    onDone: (next) => { setSent(next); setCode(''); setResendAt(Date.now() + next.resendAfter * 1000); confirm.reset(); },
  });
  const confirm = useAction(
    async () => {
      const { account, session } = await api.guest.confirmMobile(sent?.challengeId!, code);
      // The number already had an account: the two are one now, with a new sign-in.
      if (session) await signIn(session);
      else setMe({ ...me!, ...account });
    },
    { inline: true, done: 'Mobile number saved', onDone: leave },
  );
  useEffect(() => {
    if (code.length === 6 && sent && !confirm.busy) void confirm.run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  const error = confirm.error ?? send.error;
  return (
    <Page header={<TopBar title={me?.mobile ? 'Change mobile number' : 'Add your mobile number'} onBack={leave} />}>
      <Card style={{ gap: space.l }}>
        <T c={color.slate}>
          {me?.mobile
            ? `You sign in with +91 ${me.mobile} now. After this change you sign in with the new number.`
            : 'Next time you can sign in with Google or with this number and a code. The lodge also uses it to reach you about your stay.'}
        </T>
        {sent ? (
          <Field label={`Code sent to ${sent.sentTo || `+91 ${mobile}`}`} value={code} onChange={(v) => setCode(digits(v, 6))} keyboardType="number-pad" autoFocus autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} />
        ) : (
          <Field label="Mobile number" value={mobile} onChange={(v) => setMobile(digits(v, 10))} prefix="+91" keyboardType="phone-pad" autoComplete="tel-national" />
        )}
        {error ? <Notice tone="bad" icon="alert-circle-outline">{error}</Notice> : null}
        {sent ? (
          <>
            <Button title="Verify and save" busy={confirm.busy} disabled={code.length < 6} onPress={() => confirm.run()} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Button small kind="quiet" title="Change number" onPress={() => { setSent(null); setCode(''); confirm.reset(); send.reset(); }} />
              <Button small kind="quiet" title={wait > 0 ? `Send again in ${wait}s` : 'Send again'} disabled={wait > 0 || send.busy} onPress={() => send.run()} />
            </Row>
          </>
        ) : (
          <Button title="Get the code" busy={send.busy} disabled={!isMobile(mobile)} onPress={() => send.run()} />
        )}
        {me?.mobile ? null : <T v="small" c={color.slate}>If you already have an account with this number, the two become one account, with all your bookings.</T>}
      </Card>
      {me?.mobile ? null : <Button kind="quiet" title="Not now" onPress={leave} />}
    </Page>
  );
}
