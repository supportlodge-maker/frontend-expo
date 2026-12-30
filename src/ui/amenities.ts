import type { IconName } from './kit';

const ICONS: Record<string, IconName> = {
  AC: 'air-conditioner', WIFI: 'wifi', PARKING: 'parking', HOT_WATER: 'water-boiler', TV: 'television', LIFT: 'elevator-passenger', RESTAURANT: 'silverware-fork-knife',
  POWER_BACKUP: 'battery-charging', CCTV: 'cctv', LAUNDRY: 'washing-machine', ROOM_SERVICE: 'room-service-outline', BREAKFAST: 'coffee-outline', TEMPLE_SHUTTLE: 'bus',
};
export const amenityIcon = (code: string): IconName => ICONS[code] ?? 'check-circle-outline';
