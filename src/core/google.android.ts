import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';

export const googleAvailable: boolean = true;

/** Opens Google's account chooser. Returns null when the person closes it. */
export async function googleIdToken(webClientId: string): Promise<string | null> {
  GoogleSignin.configure({ webClientId });
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    // Forget the last account, so that people who share a phone can choose.
    await GoogleSignin.signOut().catch(() => undefined);
    const result = await GoogleSignin.signIn();
    if (result.type !== 'success') return null;
    if (!result.data.idToken) throw new Error('no ID token');
    return result.data.idToken;
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return null;
    if (isErrorWithCode(error) && error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google Play services are missing or too old on this phone. Sign in with your mobile number.');
    throw new Error('Google sign-in did not work. Try again, or sign in with your mobile number.');
  }
}
