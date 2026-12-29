import { useLocalSearchParams } from 'expo-router';

import { SupportScreen } from '@/ui/shared';

export default function Support() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  return <SupportScreen bookingId={bookingId ? Number(bookingId) : undefined} />;
}
