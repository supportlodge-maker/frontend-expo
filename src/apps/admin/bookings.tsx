import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { addDays, plural, today } from '@/core/format';
import { useDebounced } from '@/core/hooks';
import { api } from '@/core/services';
import { BookingRow, Screen } from '@/features/admin/pieces';
import { Chips, Field, Loaded, T } from '@/ui/kit';
import { color } from '@/ui/theme';

const STATES = [{ value: null, label: 'All' }, { value: 'CONFIRMED', label: 'Confirmed' }, { value: 'CHECKED_IN', label: 'In house' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'CANCELLED', label: 'Cancelled' }, { value: 'NO_SHOW', label: 'No-show' }, { value: 'PENDING_ADMIN', label: 'Waiting for us' }];
const WHEN = [{ value: 'any', label: 'Any date' }, { value: 'today', label: 'Arriving today' }, { value: 'week', label: 'Next 7 days' }, { value: 'past', label: 'Last 30 days' }] as const;
type When = (typeof WHEN)[number]['value'];
export default function Bookings() {
  const [no, setNo] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [when, setWhen] = useState<When>('any');
  const settled = useDebounced(no.trim());
  const day = today();
  const range = { any: {}, today: { from_date: day, to_date: day }, week: { from_date: day, to_date: addDays(day, 6) }, past: { from_date: addDays(day, -30), to_date: day } }[when];
  const search = settled.length >= 4 ? settled : undefined;
  const list = useQuery({ queryKey: ['bookings', search, status, when, day], queryFn: () => api.admin.bookings(search ? { booking_no: search } : { status: status ?? undefined, ...range }), placeholderData: (old) => old });
  return (
    <Screen title="Bookings" need={['BOOKING_MANAGE']} onRefresh={list.refetch}>
      <Field label="Booking number" icon="magnify" placeholder="KS2612180001" value={no} onChange={(v) => setNo(v.toUpperCase())} autoCapitalize="characters" />
      {search ? null : <><Chips options={STATES} value={status} onChange={setStatus} /><Chips options={[...WHEN]} value={when} onChange={setWhen} /></>}
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'calendar-search', title: 'No bookings found', text: search ? 'Check the number and try again.' : 'Change the filters.' }}>
        {(p) => <><T v="small" c={color.slate}>{p.total > p.items.length ? `Newest ${p.items.length} of ${plural(p.total, 'booking')}` : plural(p.total, 'booking')}</T>{p.items.map((b) => <BookingRow key={b.id} b={b} />)}</>}
      </Loaded>
    </Screen>
  );
}
