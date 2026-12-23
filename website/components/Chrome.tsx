import Link from 'next/link';
import { site } from '@/lib/site';

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link className="logo" href={href} aria-label={`${site.name} home`}>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19.5 7" /></svg>
      </span>
      {site.name}
    </Link>
  );
}

export function Top({ children, home = '/' }: { children?: React.ReactNode; home?: string }) {
  return (
    <header className="site-head">
      <div className="wrap top">
        <Logo href={home} />
        <nav aria-label="Main">{children}</nav>
      </div>
    </header>
  );
}

export function Foot({ credit }: { dark?: boolean; credit?: boolean }) {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <Logo />
            <p>The used-car marketplace where every listing shows the full cash price, dealer fees included and {site.taxLabel} calculated.</p>
          </div>
          <div className="foot-cols">
            <div><strong>Shop</strong><Link href="/">Search cars</Link><Link href="/cars">Browse inventory</Link></div>
            <div><strong>Dealers</strong><Link href="/dealers">List your cars</Link><Link href="/login">Dealer log in</Link></div>
            <div><strong>Company</strong><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><a href={`mailto:${site.contactEmail}`}>Contact</a></div>
          </div>
        </div>
        <div className="foot-base">
          <span>&copy; {new Date().getFullYear()} {site.company}. Registered Ontario dealers only.</span>
          {credit && <span>Sample images are generic stand-ins. Wheel and mirror models by Eric Chadwick, Darmstadt Graphics Group (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), modified.</span>}
        </div>
      </div>
    </footer>
  );
}
