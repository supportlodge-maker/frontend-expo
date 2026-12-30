import type { ReactNode } from 'react';

import { useSession } from '@/core/session';
import { Empty } from '@/ui/kit';

export type Permission =
  | 'DASHBOARD_VIEW' | 'LODGE_MANAGE' | 'USER_MANAGE' | 'BOOKING_MANAGE' | 'FINANCE_MANAGE' | 'MARKETING_MANAGE' | 'MASTER_MANAGE'
  | 'SUPPORT_MANAGE' | 'STAFF_MANAGE' | 'SETTINGS_MANAGE' | 'ONBOARDING_MANAGE' | 'KYC_MANAGE' | 'OWNER_REGISTER';

/** The server checks every call as well. This only keeps screens a sub-admin cannot use out of the way. */
export function useAllowed() {
  const held = useSession().me?.permissions ?? [];
  return (...any: Permission[]) => held.includes('*') || any.some((p) => held.includes(p));
}

export function Guard({ need, children }: { need: Permission[]; children: ReactNode }) {
  const allowed = useAllowed();
  return allowed(...need) ? <>{children}</> : <Empty icon="lock-outline" title="Not part of your role" text="Ask a super admin if you need this section." />;
}

export const ROLES = [
  { value: 'SUB_ADMIN_OPS', label: 'Operations', hint: 'Lodges, bookings, KYC, cities and support' },
  { value: 'SUB_ADMIN_FINANCE', label: 'Finance', hint: 'Payouts, refunds, bookings and coupons' },
  { value: 'SUB_ADMIN_SUPPORT', label: 'Support', hint: 'Tickets, users and bookings' },
  { value: 'SUB_ADMIN_KYC', label: 'KYC', hint: 'Owner documents and bank details only' },
  { value: 'FIELD_AGENT', label: 'Field agent', hint: 'Registers new owners only' },
];
