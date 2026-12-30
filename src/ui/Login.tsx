import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { useCountdown } from '../core/hooks';
import { messageOf } from '../core/client';
import { digits } from '../core/format';
import { googleAvailable, googleIdToken } from '../core/google';
import { isEmail, isMobile } from '../core/rules';
import { api, appName, variant } from '../core/services';
import { useSession } from '../core/session';
import type { OtpSent } from '../api/types';
import { Emblem, Hero } from './brand';
import { Button, Check, Chip, Field, Menu, MenuRow, Notice, Pill, Row, T } from './kit';
import { useConfig } from './shared';
import { color, space } from './theme';

const INTRO = {
  guest: 'Lodge rooms for pilgrims, families and travellers.',
  partner: 'Your rooms, guests and payouts in one place.',
  admin: 'Platform team only.',
}[variant];

export default function Login({ onSkip }: { onSkip?: () => void }) {
  const router = useRouter();
  const session = useSession();
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [consent, setConsent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wait = useCountdown(resendAt);
  const admin = variant === 'admin';

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const problem = () => {
    if (admin) return !isEmail(email.trim()) ? 'Enter your work email' : password.length < 8 ? 'Enter your password' : null;
    if (signup && (name.trim().length < 2 || name.trim().length > 80)) return 'Enter your full name';
    if (!isMobile(mobile)) return 'Enter a valid 10-digit mobile number';
    if (signup && !consent) return 'Please agree to the Terms and the Privacy Policy';
    return null;
  };

  const sendCode = () => {
    const issue = problem();
    if (issue) return setError(issue);
    void attempt(async () => {
      const next = admin ? await api.auth.adminLogin(email.trim(), password) : await api.auth.sendOtp(mobile);
      setSent(next);
      setCode('');
      setResendAt(Date.now() + next.resendAfter * 1000);
    });
  };

  const verify = (otp: string) => {
    if (!sent || busy) return;
    void attempt(async () => {
      const tokens = admin
        ? await api.auth.adminVerify(sent.challengeId, otp)
        : await api.auth.verifyOtp(sent.challengeId, otp, variant === 'partner' ? 'owner' : 'user');
      await session.signIn(tokens, tokens.isNewUser && signup ? () => api.common.updateMe({ name: name.trim() }) : undefined);
    });
  };

  const clientId = useConfig().data?.googleClientId;
  const google = () => attempt(async () => {
    const idToken = await googleIdToken(clientId!);
    if (idToken) await session.signIn(await api.auth.google(idToken));
  });

  useEffect(() => {
    if (code.length === 6 && sent) verify(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <Hero tall scene>
          <Row style={{ height: 40, justifyContent: 'flex-end' }}>{onSkip ? <Button small kind="secondary" title="Not now" onPress={onSkip} /> : null}</Row>
          <Emblem size={64} />
          <View style={{ marginBottom: 44 }}>
            <T v="hero" c={color.white} style={{ fontSize: 32, lineHeight: 42 }}>{appName}</T>
            <T c="#DCE1F7" style={{ maxWidth: 250 }}>{INTRO}</T>
          </View>
        </Hero>
        <View style={{ marginTop: -36, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.paper, padding: space.xl, gap: space.l, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          {sent ? (
            <>
              <View style={{ gap: 4 }}>
                <T v="title">Enter the 6-digit code</T>
                <T c={color.slate}>{admin ? 'Open your authenticator app for the current code.' : `Sent by SMS to ${sent.sentTo || `+91 ${mobile}`}.`}</T>
              </View>
              <Field label="Code" value={code} onChange={(v) => setCode(digits(v, 6))} keyboardType="number-pad" autoFocus autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} />
              {error ? <Notice tone="bad" icon="alert-circle-outline">{error}</Notice> : null}
              <Button title={admin ? 'Sign in' : 'Verify and continue'} busy={busy} disabled={code.length < 6} onPress={() => verify(code)} />
              <Row style={{ justifyContent: 'space-between' }}>
                <Button small kind="quiet" title={admin ? 'Use another account' : 'Change number'} onPress={() => { setSent(null); setError(null); setCode(''); }} />
                {admin ? null : <Button small kind="quiet" title={wait > 0 ? `Send again in ${wait}s` : 'Send again'} disabled={wait > 0 || busy} onPress={sendCode} />}
              </Row>
            </>
          ) : (
            <>
              {variant === 'guest' ? (
                <Row>
                  <Chip label="Sign in" on={!signup} onPress={() => { setSignup(false); setError(null); }} />
                  <Chip label="Create account" on={signup} onPress={() => { setSignup(true); setError(null); }} />
                </Row>
              ) : <T v="title">Sign in</T>}
              {admin ? (
                <>
                  <Field label="Work email" value={email} onChange={setEmail} icon="email-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
                  <Field label="Password" value={password} onChange={setPassword} icon="lock-outline" secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={sendCode} />
                </>
              ) : (
                <>
                  {signup ? <Field label="Full name" value={name} onChange={setName} icon="account-outline" autoComplete="name" /> : null}
                  <Field label="Mobile number" value={mobile} onChange={(v) => setMobile(digits(v, 10))} prefix="+91" keyboardType="phone-pad" autoComplete="tel-national" onSubmitEditing={sendCode} />
                  {signup ? <Check label="I agree to the Terms of service and the Privacy policy" value={consent} onChange={setConsent} /> : null}
                </>
              )}
              {error ? <Notice tone="bad" icon="alert-circle-outline">{error}</Notice> : null}
              <Button title={admin ? 'Continue' : 'Get the code'} busy={busy} onPress={sendCode} />
              {variant === 'guest' && googleAvailable && clientId ? (
                <>
                  <Button kind="secondary" icon="google" title="Continue with Google" disabled={busy} onPress={google} />
                  <T v="small" center c={color.slate}>By continuing with Google you agree to the Terms of service and the Privacy policy.</T>
                </>
              ) : null}
              {variant === 'partner' ? (
                <>
                  <T v="small" c={color.slate}>Lodge owners and reception staff use the mobile number from their invitation.</T>
                  <Menu>
                    <MenuRow icon="email-open-outline" title="I have an invitation" text="Accept it and sign in" onPress={() => router.push('/invite')} />
                    <MenuRow icon="home-plus-outline" title="List your lodge" text="Not a partner yet? Apply here" onPress={() => router.push('/apply')} />
                  </Menu>
                </>
              ) : null}
              {admin ? <Pill tone="info" icon="shield-lock-outline" label="Protected by an authenticator code" /> : null}
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
