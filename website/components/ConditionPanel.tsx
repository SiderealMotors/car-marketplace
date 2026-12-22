'use client';
import { useState } from 'react';
import { money } from '@/lib/format';
import type { ConditionGrade } from '@/lib/types';

type WearItem = { label: string; note: string | null; grade: ConditionGrade | null; cost: number | null };

export function ConditionPanel({ items, safetyFee, safetyIncluded }: { items: WearItem[]; safetyFee: number | null; safetyIncluded: boolean }) {
  const [dealerSafety, setDealerSafety] = useState(safetyIncluded);
  const repairTotal = items.reduce((sum, item) => sum + (item.cost ?? 0), 0);
  const asIsTotal = repairTotal + (safetyFee ?? 0);
  const dealerTotal = safetyIncluded ? 0 : (safetyFee ?? 0);
  const hasAsIsEstimate = safetyFee !== null || items.some(item => item.cost !== null);
  const grade = (value: ConditionGrade | null) => dealerSafety ? 'green' : value;
  const label = (value: ConditionGrade | null) => dealerSafety ? 'Green indication (Good)' : value ? `${value[0].toUpperCase()}${value.slice(1)} indication` : 'Not rated';

  return (
    <section className="stack condition-panel" aria-labelledby="condition-heading">
      <h2 id="condition-heading">Condition, from the dealer</h2>
      <div className="condition-options" role="group" aria-label="Compare condition options">
        <button type="button" className="condition-option" aria-pressed={!dealerSafety} onClick={() => setDealerSafety(false)}>
          <span>As-is</span><strong>{hasAsIsEstimate ? money(asIsTotal) : 'Not fully estimated'}</strong>          <span className="soft small">Known estimates only; unlisted costs aren&rsquo;t included</span>
        </button>
        <button type="button" className="condition-option" aria-pressed={dealerSafety} onClick={() => setDealerSafety(true)}>
          <span>Dealer-provided safety</span><strong>{safetyIncluded ? 'Included' : safetyFee === null ? 'Fee not listed' : money(dealerTotal)}</strong><span className="soft small">Safety certificate and green wear items</span>
        </button>
      </div>
      {dealerSafety && safetyIncluded && <p className="safety-note" role="status">The dealer has chosen to cover the cost of safety for free.</p>}
      <div className="condition-list">
        {items.map(item => {
          const currentGrade = grade(item.grade);
          return <div className="condition-item" key={item.label}>
            <div className="condition-item-heading"><strong>{item.label}</strong><span className={`condition-grade${currentGrade ? ` grade-${currentGrade}` : ''}`}><i aria-hidden="true" />{label(currentGrade)}</span></div>
            {item.note && <p className="soft">{dealerSafety ? `As-is note: ${item.note}` : item.note}</p>}
            <p className="soft small">As-is estimate: {item.cost === null ? 'Not listed' : money(item.cost)}</p>
          </div>;
        })}
      </div>
      <p className="soft small">Safety Certificate Fee: {safetyFee === null ? 'Not listed' : safetyIncluded && dealerSafety ? `${money(safetyFee)} — covered by the dealer` : money(safetyFee)}{safetyIncluded && dealerSafety ? ' · no charge to you' : ''}</p>
    </section>
  );
}
