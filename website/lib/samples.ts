import type { Car } from './types';

// Shown only until the site is connected to a database.
const s = (id: string, year: number, make: string, model: string, trim: string, body: string, drivetrain: string, fuel: string, km: number, cash: number, colour: string, more: Partial<Car> = {}): Car => ({
  id, dealer_id: 'sample', status: 'live', vin: null, year, make, model, trim, km, body, drivetrain, fuel, transmission: 'Automatic', colour, seats: 5,
  cash_price: cash, finance_price: null, finance_apr: null, finance_term: null, description: 'This is a sample listing. It shows how a real one will look.', history_url: null,
  tires: 'Good for about two more winters', brakes: 'Replaced this fall', battery: 'Ageing. Plan to replace it next year', history: 'One owner, no accidents reported',
  safety_fee: null, safety_included: false, tires_status: 'green', brakes_status: 'green', battery_status: 'yellow', tires_cost: null, brakes_cost: null, battery_cost: null,
  features: [], photos: [{ path: `/samples/${id}.webp`, studio: true }], published_at: null, sold_at: null, created_at: '2026-01-01T00:00:00Z',
  dealers: { name: 'Sample dealer', omvic: 'Sample', city: 'Vaughan' }, ...more,
});
export const samples: Car[] = [
  s('x3', 2020, 'BMW', 'X3', 'xDrive30i', 'SUV', 'AWD', 'Gas', 98000, 25900, 'Blue', { finance_price: 23900, finance_apr: 9, finance_term: 72, safety_fee: 599, safety_included: true, tires_cost: 1100, brakes_cost: 700, battery_cost: 300 }),
  s('a4', 2019, 'Audi', 'A4', 'Quattro', 'Sedan', 'AWD', 'Gas', 104000, 21900, 'Silver'),
  s('cx5', 2020, 'Mazda', 'CX-5', 'GS', 'SUV', 'AWD', 'Gas', 92000, 22500, 'Red'),
  s('gti', 2018, 'Volkswagen', 'Golf GTI', '', 'Hatchback', 'FWD', 'Gas', 112000, 19800, 'Grey'),
  s('c300', 2019, 'Mercedes-Benz', 'C 300', '', 'Sedan', 'AWD', 'Gas', 110000, 24700, 'Green'),
  s('rav4', 2021, 'Toyota', 'RAV4 Hybrid', '', 'SUV', 'AWD', 'Hybrid', 89000, 29900, 'Silver'),
];
