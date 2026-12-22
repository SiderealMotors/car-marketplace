import { site } from './site';
import type { Car } from './types';

export const money = (n: number) => '$' + Math.round(n).toLocaleString('en-CA');
export const num = (n: number) => n.toLocaleString('en-CA');
export const withTax = (n: number) => n * (1 + site.taxRate);
export const carName = (c: Pick<Car, 'year' | 'make' | 'model' | 'trim'>) => [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ') || 'Untitled car';
export const daysSince = (iso: string | null) => iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)) : 0;
export const drive = (d: string | null) => ({ AWD: 'all-wheel drive', '4WD': 'four-wheel drive', FWD: 'front-wheel drive', RWD: 'rear-wheel drive' } as Record<string, string>)[d ?? ''] ?? '';
export const niceDay = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

// Sample images live in /public. Real ones live in Supabase storage, saved in two sizes.
export function photoUrl(path: string, small = false) {
  if (path.startsWith('/')) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/car-photos/${small ? path.replace(/\.(webp|jpg)$/, '_s.$1') : path}`;
}

export function loan(price: number, down: number, apr: number, months: number) {
  const total = withTax(price), d = Math.min(Math.max(0, down), total), p = total - d, r = apr / 1200;
  const payment = p === 0 ? 0 : r === 0 ? p / months : (p * r) / (1 - Math.pow(1 + r, -months));
  const interest = payment * months - p;
  return { payment, interest, total: total + interest };
}
