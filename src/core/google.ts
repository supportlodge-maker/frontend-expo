/** Google sign-in needs the Android app. Everywhere else there is no button. */
export const googleAvailable: boolean = false;
export async function googleIdToken(_webClientId: string): Promise<string | null> {
  return null;
}
