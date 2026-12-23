'use server';

import { findNearbyDealers, type NearbyRadius } from '@/lib/nearby';

export type NearbySearchState = {
  location: { postalCode: string; radiusKm: NearbyRadius; dealers: { dealerId: string; distanceKm: number }[] } | null;
  error: string | null;
};

export async function searchNearby(previous: NearbySearchState, formData: FormData): Promise<NearbySearchState> {
  if (formData.get('clearNearby') === '1') return { location: null, error: null };
  const postalCode = String(formData.get('postalCode') ?? '').trim();
  if (!postalCode) return { location: null, error: null };

  const requestedRadius = Number(formData.get('radius'));
  const radiusKm: NearbyRadius = requestedRadius === 25 || requestedRadius === 100 ? requestedRadius : 50;
  const result = await findNearbyDealers(postalCode, radiusKm);
  if (!result.ok) return { location: previous.location, error: result.error };
  return { location: { postalCode: result.postalCode, radiusKm: result.radiusKm, dealers: result.dealers }, error: null };
}
