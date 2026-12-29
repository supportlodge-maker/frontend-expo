import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { useSession } from '../../core/session';
import { Dawn } from '../../ui/brand';
import { Button, type IconName, Icon, T } from '../../ui/kit';
import { color, radius, space } from '../../ui/theme';

/** Guests can look around without an account. Anything that needs one opens the sign-in page and comes back here. */
export function useAccount() {
  const { me } = useSession();
  const router = useRouter();
  return (then: () => void) => (me ? then() : router.push('/login'));
}

export function SignInPrompt({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const router = useRouter();
  return (
    <View style={{ borderRadius: radius.xl, overflow: 'hidden', backgroundColor: color.white, borderWidth: 1, borderColor: color.line }}>
      <View style={{ height: 170 }}><Dawn /></View>
      <View style={{ padding: space.xl, gap: space.m, alignItems: 'center' }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, marginTop: -56, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={30} tint={color.royal} /></View>
        <T v="title" center>{title}</T>
        <T center c={color.slate}>{text}</T>
        <View style={{ alignSelf: 'stretch' }}><Button title="Sign in" icon="cellphone" onPress={() => router.push('/login')} /></View>
      </View>
    </View>
  );
}
