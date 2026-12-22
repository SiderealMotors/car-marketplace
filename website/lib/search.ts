import type { Car } from './types';
import { money, num, withTax } from './format';

export type Need = 'snow' | 'family' | 'fuel' | 'parking' | 'loads';
export const NEEDS: { id: Need; label: string; why: string; test: (c: Car) => boolean; words: RegExp }[] = [
  { id: 'snow', label: 'Snow', why: 'drives all four wheels for snow', test: c => c.drivetrain === 'AWD' || c.drivetrain === '4WD', words: /\b(snow|winter|ice|awd|4x4|4wd|all.wheel)\b/ },
  { id: 'family', label: 'Family', why: 'has family space', test: c => ['SUV', 'Van', 'Wagon'].includes(c.body ?? '') || (c.seats ?? 0) >= 7, words: /\b(famil\w*|kids?|children|baby|space|spacious)\b/ },
  { id: 'fuel', label: 'Low fuel use', why: 'is a hybrid or electric', test: c => ['Hybrid', 'Plug-in hybrid', 'Electric'].includes(c.fuel ?? ''), words: /\b(hybrid|electric|ev|good on gas|fuel|cheap to run)\b/ },
  { id: 'parking', label: 'Easy parking', why: 'is short enough to park easily', test: c => c.body === 'Hatchback', words: /\b(park|parking|small|compact|downtown|city car)\b/ },
  { id: 'loads', label: 'Big loads', why: 'can carry big loads', test: c => c.body === 'Truck' || c.body === 'Van', words: /\b(tow|towing|haul|hauling|cargo|loads?)\b/ },
];
export type Filter = { label: string; test: (c: Car) => boolean };
export type Parsed = { needs: Need[]; budget: number | null; filters: Filter[] };

const val = (n: string, k?: string) => parseFloat(n) * (k ? 1000 : 1);

// Turns "AWD SUV under 28k, less than 120,000 km" into filters the buyer can see.
export function parse(text: string, cars: Car[]): Parsed {
  let q = ` ${text.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1')} `;
  const filters: Filter[] = [];
  let budget: number | null = null;
  const km = q.match(/(?:under|below|less than|max|up to)?\s*(\d+(?:\.\d+)?)\s*(k)?\s*(?:kms?|kilomet\w+)\b/);
  if (km) { const v = val(km[1], km[2]); filters.push({ label: `Under ${num(v)} km`, test: c => (c.km ?? Infinity) <= v }); q = q.replace(km[0], ' '); }
  const newer = q.match(/\b((?:19|20)\d\d)\s*(\+|or newer|and up|and newer)/) || q.match(/\b(newer than|after|since)\s+((?:19|20)\d\d)\b/);
  if (newer) { const y = Number(/^\d/.test(newer[1]) ? newer[1] : newer[2]); filters.push({ label: `${y} or newer`, test: c => (c.year ?? 0) >= y }); q = q.replace(newer[0], ' '); }
  else { const y = q.match(/(?<!\$)(?<!under )(?<!below )\b(19[89]\d|20[0-3]\d)\b/); if (y) { const v = Number(y[1]); filters.push({ label: String(v), test: c => c.year === v }); q = q.replace(y[0], ' '); } }
  const price = q.match(/(?:under|below|less than|max|up to|around)\s*\$?\s*(\d+(?:\.\d+)?)\s*(k)?\b/) || q.match(/\$\s*(\d+(?:\.\d+)?)\s*(k)?\b/) || q.match(/\b(\d+(?:\.\d+)?)\s*(k)\b/);
  if (price) { const v = val(price[1], price[2]); if (v >= 1000) { budget = v; q = q.replace(price[0], ' '); } }
  for (const [w, body] of [['suvs?', 'SUV'], ['sedans?', 'Sedan'], ['hatch(?:back)?s?', 'Hatchback'], ['trucks?|pickups?', 'Truck'], ['vans?|minivans?', 'Van'], ['wagons?', 'Wagon'], ['coupes?', 'Coupe'], ['convertibles?', 'Convertible']]) {
    const m = q.match(new RegExp(`\\b(?:${w})\\b`)); if (m) { filters.push({ label: body, test: c => c.body === body }); q = q.replace(m[0], ' '); }
  }
  const manual = q.match(/\b(manual|stick)\b/); if (manual) { filters.push({ label: 'Manual', test: c => c.transmission === 'Manual' }); q = q.replace(manual[0], ' '); }
  if (/\bgerman\b/.test(q)) { const g = ['audi', 'bmw', 'mercedes-benz', 'volkswagen', 'porsche', 'mini']; filters.push({ label: 'German', test: c => g.includes((c.make ?? '').toLowerCase()) }); }
  q = q.replace(/\bvw\b/g, 'volkswagen').replace(/\bmercedes\b(?!-)/g, 'mercedes-benz').replace(/\bchevy\b/g, 'chevrolet');
  const names = new Map<string, string>();
  for (const c of cars) for (const [f, v] of [['make', c.make], ['model', c.model]] as const) if (v) names.set(v.toLowerCase(), `${f}:${v}`);
  for (const [w, tag] of [...names].sort((a, b) => b[0].length - a[0].length)) {
    if (q.replace(/[^a-z0-9-]+/g, ' ').includes(` ${w.replace(/[^a-z0-9-]+/g, ' ')} `)) {
      const [f, v] = [tag.slice(0, tag.indexOf(':')) as 'make' | 'model', tag.slice(tag.indexOf(':') + 1)];
      filters.push({ label: v, test: c => (c[f] ?? '').toLowerCase() === v.toLowerCase() });
    }
  }
  return { needs: NEEDS.filter(n => n.words.test(q)).map(n => n.id), budget, filters };
}

export const total = (c: Car) => withTax(c.cash_price ?? 0);
export function rank(cars: Car[], needs: Need[], budget: number, filters: Filter[]) {
  const tests = [...NEEDS.filter(n => needs.includes(n.id)).map(n => n.test), ...filters.map(f => f.test)];
  const fits = (c: Car) => total(c) <= budget && tests.every(t => t(c));
  const good = cars.filter(fits).sort((a, b) => total(a) - total(b));
  const near = [...cars].sort((a, b) => tests.filter(t => t(b)).length - tests.filter(t => t(a)).length || Math.abs(total(a) - budget) - Math.abs(total(b) - budget)).slice(0, 4);
  return { good, near, fits };
}
export function reason(c: Car, needs: Need[], budget: number, limited: boolean) {
  const on = NEEDS.filter(n => needs.includes(n.id)), yes = on.filter(n => n.test(c)).map(n => n.why), no = on.filter(n => !n.test(c)).map(n => n.label.toLowerCase());
  const out = [yes.length ? `It ${yes.join(' and ')}.` : `${num(c.km ?? 0)} km, listed with its full cash price.`];
  if (no.length) out.push(`Not the best for ${no.join(' or ')}.`);
  if (limited) out.push(total(c) > budget ? `${money(total(c) - budget)} over your limit.` : `${money(budget - total(c))} under your limit.`);
  return out.join(' ');
}
