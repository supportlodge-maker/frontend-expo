import { useRouter } from 'expo-router';
import { useState } from 'react';

import { digits } from '@/core/format';
import { useAction } from '@/core/hooks';
import { isEmail, isMobile } from '@/core/rules';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Field, Notice, Section, T, Toggle } from '@/ui/kit';
import { PickerField, useCities } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function NewOwner() {
  const router = useRouter();
  const cities = useCities();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [withLodge, setWithLodge] = useState(false);
  const [lodge, setLodge] = useState('');
  const [city, setCity] = useState(0);
  const [address, setAddress] = useState('');
  const add = useAction(() => api.admin.createOwner({
    name: name.trim(), mobile, email: email.trim() || undefined,
    ...(withLodge ? { lodgeName: lodge.trim(), cityId: city, address: address.trim() || undefined } : {}),
  }), { inline: true, refresh: ['owners', 'lodges', 'queue'], done: 'Owner registered. The invitation is on its way.', onDone: () => (router.canGoBack() ? router.back() : router.replace('/')) });
  const problem = name.trim().length < 2 ? "Enter the owner's name" : !isMobile(mobile) ? 'Enter a valid 10-digit mobile number' : email && !isEmail(email.trim()) ? 'Check the email address'
    : withLodge && lodge.trim().length < 3 ? 'Enter the lodge name' : withLodge && !city ? 'Choose the city' : null;
  return (
    <Screen title="Register an owner" need={['ONBOARDING_MANAGE', 'OWNER_REGISTER']}>
      <T c={color.slate}>The owner gets an invitation, confirms the mobile number with a code, and signs in to the partner app.</T>
      <Card style={{ gap: space.m }}>
        <Field label="Owner's name" value={name} onChange={setName} maxLength={120} />
        <Field label="Mobile number" prefix="+91" value={mobile} onChange={(v) => setMobile(digits(v, 10))} keyboardType="phone-pad" />
        <Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" hint="Optional. The invitation is also sent here." />
      </Card>
      <Section title="First lodge">
        <Card style={{ gap: space.m }}>
          <Toggle label="Add a lodge now" hint="A draft that the owner completes" value={withLodge} onChange={setWithLodge} />
          {withLodge ? <><Field label="Lodge name" value={lodge} onChange={setLodge} maxLength={150} /><PickerField label="City" value={city || null} options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.state }))} onChange={setCity} /><Field label="Address" value={address} onChange={setAddress} multiline maxLength={300} hint="Optional" /></> : null}
        </Card>
      </Section>
      {add.error ? <Notice tone="bad">{add.error}</Notice> : problem && name ? <Notice tone="neutral">{problem}</Notice> : null}
      <Button title="Register and invite" icon="email-fast-outline" busy={add.busy} disabled={!!problem} onPress={() => add.run()} />
    </Screen>
  );
}
