import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import { addDays, today } from '../../core/format';
import { MAX_ROOMS } from '../../core/rules';

export interface Stay { cityId: number | null; checkIn: string; checkOut: string; rooms: number; guests: number }
const Context = createContext<{ stay: Stay; change: (next: Partial<Stay>) => void } | null>(null);

/** Dates and guests chosen once on Home and kept through search, lodge and checkout. */
export function StayProvider({ children }: { children: ReactNode }) {
  const [stay, setStay] = useState<Stay>(() => ({ cityId: null, checkIn: today(), checkOut: addDays(today(), 1), rooms: 1, guests: 2 }));
  // An app left open overnight must not keep asking for yesterday.
  const day = today();
  const value = useMemo(() => ({ stay: stay.checkIn >= day ? stay : { ...stay, checkIn: day, checkOut: stay.checkOut > day ? stay.checkOut : addDays(day, 1) }, change: (next: Partial<Stay>) => setStay((s) => ({ ...s, ...next })) }), [stay, day]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStay() {
  const value = useContext(Context);
  if (!value) throw new Error('useStay needs a StayProvider');
  return value;
}
export { MAX_ROOMS };
