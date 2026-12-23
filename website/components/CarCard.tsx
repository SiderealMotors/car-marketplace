import Link from 'next/link';
import type { Car } from '@/lib/types';
import { carName, money, num, photoUrl } from '@/lib/format';
import { total } from '@/lib/search';
import { site } from '@/lib/site';

type Props = { car: Car; badge?: string; highlight?: boolean; reason?: string };

export function CarCard({ car, badge, highlight, reason }: Props) {
  const photo = car.photos[0];
  const name = carName(car);
  const specs = [
    car.km != null ? `${num(car.km)} km` : null,
    car.body,
    car.drivetrain,
    car.distanceKm != null ? `~${car.distanceKm} km away` : car.dealers?.city,
  ].filter(Boolean) as string[];
  return (
    <Link href={`/cars/${car.id}`} className="lot-card">
      <div className="lot-media">
        {photo ? <img src={photoUrl(photo.path, true)} alt={name} loading="lazy" /> : <span className="lot-empty">Photos coming soon</span>}
        {badge && <span className={highlight ? 'lot-badge fit' : 'lot-badge'}>{badge}</span>}
      </div>
      <div className="lot-body">
        <h3 className="lot-title">{name}</h3>
        {specs.length > 0 && <div className="lot-specs">{specs.map(spec => <span key={spec}>{spec}</span>)}</div>}
        {reason && <p className="lot-reason">{reason}</p>}
        <div className="lot-price">
          <div><small>All-in with {site.taxLabel}</small><strong className="num">{money(total(car))}</strong></div>
          <div className="lot-cash"><b className="num">{money(car.cash_price ?? 0)}</b>cash, fees incl.</div>
        </div>
      </div>
    </Link>
  );
}
