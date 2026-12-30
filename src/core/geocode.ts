import Constants from 'expo-constants';

/** Address lookups from OpenStreetMap, used only to pre-fill the lodge address form. */
const BASE = 'https://nominatim.openstreetmap.org/';

async function lookup(path: string): Promise<unknown> {
  try {
    const id = Constants.expoConfig?.android?.package;
    const response = await fetch(BASE + path, { headers: { 'Accept-Language': 'en', 'User-Agent': `${id}/${Constants.expoConfig?.version}` } });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export function parseAddress(raw: unknown): { address: string; pincode: string } | null {
  const root = raw as { display_name?: string; address?: Record<string, string | undefined> } | null;
  if (!root) return null;
  const a = root.address ?? {};
  const road = [a.house_number, a.road].filter(Boolean).join(' ');
  const text = [road, a.neighbourhood ?? a.suburb, a.city ?? a.town ?? a.village ?? a.county].filter(Boolean).join(', ') || root.display_name || '';
  if (!text) return null;
  const pin = (a.postcode ?? '').replace(/\D/g, '');
  return { address: text.slice(0, 200), pincode: pin.length === 6 ? pin : '' };
}
export const addressAt = async (lat: number, lng: number) => parseAddress(await lookup(`reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`));

export async function pincodeCentre(pincode: string): Promise<{ lat: number; lng: number } | null> {
  const hits = (await lookup(`search?format=jsonv2&postalcode=${pincode}&country=India&limit=1`)) as { lat: string; lon: string }[] | null;
  const hit = hits?.[0];
  const lat = Number(hit?.lat);
  const lng = Number(hit?.lon);
  return hit && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}
