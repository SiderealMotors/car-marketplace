import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { lookup } from 'canada-postal-codes';
import { publicDb } from '@/lib/supabase/server';
import { SUPABASE_URL } from '@/lib/supabase/env';

export type NearbyRadius = 25 | 50 | 100;
export type NearbyDealer = { dealerId: string; distanceKm: number };
export type NearbyLookup =
  | { ok: true; postalCode: string; radiusKm: NearbyRadius; dealers: NearbyDealer[] }
  | { ok: false; error: string };

export function resolveCanadianPostalCode(value: string) {
  if (typeof value !== 'string' || value.length > 10) return null;
  const record = lookup(value.trim());
  return record ? { postal_code: record.postalCode, latitude: record.latitude, longitude: record.longitude } : null;
}

export async function findNearbyDealers(value: string, radiusKm: NearbyRadius): Promise<NearbyLookup> {
  if (typeof value !== 'string' || value.length > 10) return { ok: false, error: 'Enter a valid Canadian postal code.' };
  const origin = lookup(value.trim());
  if (!origin) return { ok: false, error: 'Enter a valid Canadian postal code.' };

  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !serviceKey) return { ok: false, error: 'Nearby search is unavailable right now.' };

  const { data: liveCars, error: carsError } = await publicDb().from('cars').select('dealer_id').eq('status', 'live').limit(1000);
  if (carsError) {
    console.error('Nearby inventory lookup failed:', carsError.message);
    return { ok: false, error: 'Nearby search is unavailable right now.' };
  }
  const dealerIds = [...new Set((liveCars ?? []).map(car => car.dealer_id))];
  if (!dealerIds.length) return { ok: true, postalCode: origin.postalCode, radiusKm, dealers: [] };

  const privateDb = createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: locations, error: locationError } = await privateDb.from('dealer_private').select('dealer_id,latitude,longitude').in('dealer_id', dealerIds);
  if (locationError) {
    console.error('Nearby dealer location lookup failed:', locationError.message);
    return { ok: false, error: 'Nearby search is unavailable right now.' };
  }

  const dealers: NearbyDealer[] = [];
  for (const location of (locations ?? []) as { dealer_id: string; latitude: number | null; longitude: number | null }[]) {
    if (location.latitude === null || location.longitude === null) continue;
    const radians = (value: number) => value * Math.PI / 180;
    const latitudeDelta = radians(location.latitude - origin.latitude);
    const longitudeDelta = radians(location.longitude - origin.longitude);
    const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(radians(origin.latitude)) * Math.cos(radians(location.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
    const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (distanceKm <= radiusKm) dealers.push({ dealerId: location.dealer_id, distanceKm: Math.round(distanceKm / 5) * 5 });
  }
  dealers.sort((a, b) => a.distanceKm - b.distanceKm);
  return { ok: true, postalCode: origin.postalCode, radiusKm, dealers };
}
