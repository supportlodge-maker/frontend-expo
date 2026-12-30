import { useQueues } from '@/features/admin/pieces';
import { AppTabs } from '@/ui/AppTabs';

export default function TabsLayout() {
  const { lodges, bookings, kyc } = useQueues().counts;
  return (
    <AppTabs
      tabs={[
        { name: 'index', title: 'Overview', icon: 'view-dashboard-outline', iconOn: 'view-dashboard' },
        { name: 'approvals', title: 'Approvals', icon: 'check-decagram-outline', iconOn: 'check-decagram', badge: lodges + bookings + kyc },
        { name: 'finance', title: 'Finance', icon: 'bank-outline', iconOn: 'bank' },
        { name: 'coupons', title: 'Coupons', icon: 'ticket-percent-outline', iconOn: 'ticket-percent' },
        { name: 'more', title: 'More', icon: 'dots-grid', iconOn: 'dots-grid' },
      ]}
    />
  );
}
