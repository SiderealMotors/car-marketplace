import 'server-only';
import { cache } from 'react';
import { publicDb } from './supabase/server';
import { connected } from './supabase/env';
import { samples } from './samples';
import type { Car } from './types';

const PUBLIC = 'id,dealer_id,status,vin,year,make,model,trim,km,body,drivetrain,fuel,transmission,colour,seats,cash_price,finance_price,finance_apr,finance_term,description,history_url,tires,brakes,battery,history,features,photos,published_at,sold_at,created_at,dealers(name,omvic,city)';

export async function liveCars(): Promise<Car[]> {
  if (!connected) return samples;
  const { data, error } = await publicDb().from('cars').select(PUBLIC).eq('status', 'live').order('published_at', { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return data as unknown as Car[];
}

export const liveCar = cache(async (id: string): Promise<{ car: Car; prices: { price: number; at: string }[] } | null> => {
  if (!connected) { const car = samples.find(c => c.id === id); return car ? { car, prices: [] } : null; }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = publicDb();
  const { data, error } = await db.from('cars').select(PUBLIC).eq('id', id).eq('status', 'live').maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const { data: prices } = await db.from('price_history').select('price,at').eq('car_id', id).order('at');
  return { car: data as unknown as Car, prices: prices ?? [] };
});
