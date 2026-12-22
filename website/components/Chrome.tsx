import Link from 'next/link';
import { site } from '@/lib/site';

export function Top({ children, home = '/' }: { children?: React.ReactNode; home?: string }) {
  return <header className="dark"><div className="wrap top"><Link className="logo" href={home}>{site.name}</Link><nav aria-label="Main">{children}</nav></div></header>;
}
export function Foot({ dark, credit }: { dark?: boolean; credit?: boolean }) {
  return (
    <footer className={dark ? 'dark' : undefined}><div className="wrap">
      <Link href="/dealers">For dealers</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>
      {credit && <span>Sample images are generic stand-ins. Wheel and mirror models by Eric Chadwick, Darmstadt Graphics Group (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), modified.</span>}
    </div></footer>
  );
}
