'use client';
import { useState } from 'react';
import { loan, money, withTax } from '@/lib/format';
import { site } from '@/lib/site';

export function PayCompare({ cash, finance, apr0, term0 }: { cash: number; finance: number; apr0: number; term0: number }) {
  const [mode, setMode] = useState<'cash' | 'loan'>('cash');
  const [down, setDown] = useState(0), [apr, setApr] = useState(apr0), [term, setTerm] = useState(term0);
  const l = loan(finance, down, apr, term), cashTotal = withTax(cash), diff = l.total - cashTotal, max = Math.max(l.total, cashTotal), w = (v: number) => `${(v / max) * 100}%`;
  const set = (f: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { f(Number(e.target.value)); setMode('loan'); };
  const isLoan = mode === 'loan', shown = isLoan ? l.total : cashTotal;
  const years = term % 12 ? `${term} months` : `${term / 12} year${term === 12 ? '' : 's'}`;
  return (
    <section className="stack" style={{ gap: 22 }}>
      <div className="row between end"><div className="grow"><h2>What you&rsquo;ll actually pay</h2><p className="soft" style={{ marginTop: 6 }}>This dealer lists a lower price with their loan. Compare the two.</p></div>
        <div className="seg"><button type="button" aria-pressed={!isLoan} onClick={() => setMode('cash')}>Pay cash</button><button type="button" aria-pressed={isLoan} onClick={() => setMode('loan')}>Dealer&rsquo;s loan</button></div></div>
      <div className="row" style={{ alignItems: 'baseline', gap: '4px 18px' }}><strong className="big num" data-testid="total">{money(shown)}</strong><span style={{ fontSize: 17, fontWeight: 500, color: isLoan && diff > 0 ? 'var(--warn)' : undefined }}>{Math.abs(diff) < 1 ? 'Both cost the same' : `${money(Math.abs(diff))} ${isLoan === diff > 0 ? 'more' : 'less'} than ${isLoan ? 'cash' : 'the loan'}`}</span></div>
      <div className="stack num small" style={{ gap: 14 }}>
        {([['Cash', cash, 0, cashTotal, !isLoan], ['Dealer\u2019s loan', finance, l.interest, l.total, isLoan]] as const).map(([t, p, i, sum, on]) => <div key={t}><div className="row between" style={{ fontWeight: on ? 500 : 400, paddingBottom: 6 }}><span>{t}</span><span>{money(sum)}</span></div><div className={on ? 'meter on' : 'meter'}><i style={{ width: w(p) }} /><i style={{ width: w(p * site.taxRate) }} /><i style={{ width: w(i) }} /></div></div>)}
        <div className="row soft" style={{ gap: '8px 24px' }}><span className="key"><i style={{ background: 'var(--ink)' }} />Car, fees included</span><span className="key"><i style={{ background: '#8D99A3' }} />{site.taxLabel}</span><span className="key"><i style={{ background: 'var(--hot)' }} />Interest</span></div>
      </div>
      <div className="grid2 soft small" style={{ borderTop: '1px solid var(--line)', paddingTop: 18, gap: '12px 28px' }}>
        <label>Down payment <strong className="num" style={{ color: 'var(--ink)', fontWeight: 500 }}>{money(down)}</strong><input type="range" min={0} max={Math.floor(withTax(finance) / 500) * 500} step={500} value={down} onChange={set(setDown)} /></label>
        <label>Interest rate <strong className="num" style={{ color: 'var(--ink)', fontWeight: 500 }}>{apr.toFixed(2)}%</strong><input type="range" min={0} max={Math.max(30, Math.ceil(apr0))} step={0.01} value={apr} onChange={set(setApr)} /></label>
        <label>Loan length <strong style={{ color: 'var(--ink)', fontWeight: 500 }}>{years}</strong><input type="range" min={6} max={120} step={6} value={term} onChange={set(setTerm)} /></label>
      </div>
      <p className="soft small num">With the loan: {money(l.payment)} a month for {years} at {apr.toFixed(2)}% APR, {money(l.interest)} cost of borrowing. Cash price {money(cash)}. Licensing and any lender fees are extra. The dealer&rsquo;s listed terms are {apr0.toFixed(2)}% over {term0} months.</p>
    </section>
  );
}
