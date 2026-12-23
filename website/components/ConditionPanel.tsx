'use client';
import { useState } from 'react';
import { money } from '@/lib/format';
import type { ConditionGrade } from '@/lib/types';

type WearItem = { label: string; note: string | null; grade: ConditionGrade | null };

export function ConditionPanel({ items, safetyFee, safetyIncluded }: { items: WearItem[]; safetyFee: number | null; safetyIncluded: boolean }) {
  const [dealerSafety, setDealerSafety] = useState(safetyIncluded);
  const grade = (value: ConditionGrade | null) => dealerSafety ? 'green' : value;
  const label = (value: ConditionGrade | null) => {
    const current = grade(value);
    return current ? `${current[0].toUpperCase()}${current.slice(1)}` : 'Not rated';
  };

  return (
    <section className="stack condition-panel" aria-labelledby="condition-heading">
      <h2 id="condition-heading">Condition, from the dealer</h2>
      <div className="condition-options" role="group" aria-label="Compare condition options">
        <button type="button" className="condition-option" aria-pressed={!dealerSafety} onClick={() => setDealerSafety(false)}>
          <span>As-is condition</span><strong>Dealer-selected colors</strong><span className="soft small">See the listed notes; repair costs are not estimated</span>
        </button>
        <button type="button" className="condition-option" aria-pressed={dealerSafety} onClick={() => setDealerSafety(true)}>
          <span>Dealer-provided safety</span><strong>{safetyIncluded ? 'Included' : safetyFee === null ? 'Fee not listed' : money(safetyFee)}</strong><span className="soft small">Safety certificate and green wear items</span>
        </button>
      </div>
      {dealerSafety && safetyIncluded && <p className="safety-note" role="status">The dealer has chosen to cover the cost of safety for free.</p>}
      <div className="condition-list">
        {items.map(item => {
          const currentGrade = grade(item.grade);
          return <div className="condition-item" key={item.label}>
            <div className="condition-item-heading"><strong>{item.label}</strong><span className={`condition-grade${currentGrade ? ` grade-${currentGrade}` : ''}`}><i aria-hidden="true" />{label(currentGrade)}</span></div>
            {item.note && <p className="soft">{dealerSafety ? `As-is note: ${item.note}` : item.note}</p>}
          </div>;
        })}
      </div>
      <p className="soft small">Safety Certificate Fee: {safetyFee === null ? 'Not listed' : safetyIncluded && dealerSafety ? `${money(safetyFee)} — covered by the dealer` : money(safetyFee)}{safetyIncluded && dealerSafety ? ' · no charge to you' : ''}</p>
    </section>
  );
}
