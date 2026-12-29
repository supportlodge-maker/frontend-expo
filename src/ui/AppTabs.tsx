import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from './kit';
import { color, font } from './theme';

export interface TabSpec { name: string; title: string; icon: IconName; iconOn: IconName; badge?: number }

export function AppTabs({ tabs }: { tabs: TabSpec[] }) {
  const inset = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.indigo,
        tabBarInactiveTintColor: color.slate,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11, lineHeight: 16 },
        tabBarBadgeStyle: { backgroundColor: color.saffron, color: color.white, fontFamily: font.strong, fontSize: 11 },
        tabBarStyle: { backgroundColor: color.white, borderTopColor: color.line, height: 66 + inset.bottom, paddingTop: 6, paddingBottom: 6 + inset.bottom },
        tabBarHideOnKeyboard: true,
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarBadge: t.badge || undefined,
            tabBarIcon: ({ focused, color: tint }) => <View style={{ width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? color.indigoTint : 'transparent' }}><Icon name={focused ? t.iconOn : t.icon} size={22} tint={String(tint)} /></View>,
          }}
        />
      ))}
    </Tabs>
  );
}
