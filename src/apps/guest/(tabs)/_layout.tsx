import { AppTabs } from '@/ui/AppTabs';

export default function TabsLayout() {
  return (
    <AppTabs
      tabs={[
        { name: 'index', title: 'Home', icon: 'home-outline', iconOn: 'home' },
        { name: 'bookings', title: 'Bookings', icon: 'calendar-blank-outline', iconOn: 'calendar-check' },
        { name: 'wishlist', title: 'Wishlist', icon: 'heart-outline', iconOn: 'heart' },
        { name: 'profile', title: 'Profile', icon: 'account-outline', iconOn: 'account' },
      ]}
    />
  );
}
