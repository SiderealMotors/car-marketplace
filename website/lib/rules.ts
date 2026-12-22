import type { Car } from './types';

// The same checks run again in the database, so they can't be skipped.
const HIDDEN = /(finance (customers|clients|buyers|price|only)|financing only|cash (price|buyers?|customers?)[^.]{0,20}(extra|more|higher)|cash extra|admin(istration)? fee|(plus|\+) *(all )?(dealer |other )?fees)/i;

export type Check = { ok: boolean; text: string };
export function checks(c: Car): Check[] {
  const missing = ([['year', c.year], ['make', c.make], ['model', c.model], ['kilometres', c.km ?? null], ['body', c.body], ['drivetrain', c.drivetrain], ['fuel', c.fuel]] as [string, unknown][]).filter(x => x[1] === null || x[1] === '').map(x => x[0]);
  const hit = HIDDEN.exec(c.description);
  const list: Check[] = [
    { ok: !missing.length, text: missing.length ? `Still needed: ${missing.join(', ')}.` : 'Car details are complete.' },
    { ok: c.photos.length > 0, text: c.photos.length ? `${c.photos.length} photo${c.photos.length > 1 ? 's' : ''} added.` : 'Add at least one photo.' },
    { ok: !!c.cash_price, text: c.cash_price ? 'Cash price is set and shows first.' : 'Add a cash price. A car can\u2019t go live without one.' },
  ];
  if (c.finance_price) {
    const lower = !!c.cash_price && c.finance_price < c.cash_price;
    list.push({ ok: lower && c.finance_apr !== null && !!c.finance_term, text: !lower ? 'The finance price has to be lower than the cash price. Otherwise leave it empty.' : c.finance_apr === null || !c.finance_term ? 'Add the interest rate and loan length for the finance price.' : 'Finance price shows beside the cash price.' });
  }
  if (hit) list.push({ ok: false, text: `Take \u201c${hit[0]}\u201d out of the description. Price conditions belong in the price boxes.` });
  return list;
}
