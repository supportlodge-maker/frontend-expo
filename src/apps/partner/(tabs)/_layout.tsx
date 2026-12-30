import { useOwnerBookings } from '@/features/partner/bookings';
import { AppTabs } from '@/ui/AppTabs';

export default function TabsLayout() {
  const waiting = useOwnerBookings().data?.filter((b) => b.needsAcceptance && b.status === 'CONFIRMED').length ?? 0;
  return (
    <AppTabs
      tabs={[
        { name: 'index', title: 'Home', icon: 'view-dashboard-outline', iconOn: 'view-dashboard' },
        { name: 'bookings', title: 'Bookings', icon: 'clipboard-text-outline', iconOn: 'clipboard-text', badge: waiting },
        { name: 'calendar', title: 'Calendar', icon: 'calendar-month-outline', iconOn: 'calendar-month' },
        { name: 'earnings', title: 'Earnings', icon: 'wallet-outline', iconOn: 'wallet' },
        { name: 'more', title: 'More', icon: 'dots-grid', iconOn: 'dots-grid' },
      ]}
    />
  );
}
