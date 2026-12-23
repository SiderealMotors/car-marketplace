import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { site } from '@/lib/site';
import { connected } from '@/lib/supabase/env';

export const metadata: Metadata = { title: 'For dealers', description: `List your used cars on ${site.name}. Honest cash prices, fair ranking, and leads that stay yours.` };

const icon = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

const FEATURES = [
  { title: 'The cash price comes first', body: 'Every listing needs one, with your fees included. You can show a lower finance price beside it, with its rate and length.', d: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' },
  { title: 'Rank can’t be bought', body: 'Results follow what the buyer asked for, then price. Nothing else moves a car up, so a sharp price is your best ad.', d: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  { title: 'Your requests stay yours', body: `Other dealers can’t see who asked about your cars. ${site.name}’s owner also owns Sidereal Motors, which follows the same rules and ranking as everyone else.`, d: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z' },
  { title: 'Registered dealers only', body: 'We check your OMVIC registration before your first car goes live, so buyers know every seller is legitimate.', d: 'M9 12l2 2 4-4M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9L3.3 14.7l1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z' },
];

export default function Dealers() {
  const cta = connected ? <Link className="btn" href="/login?new=1">Create a dealer account</Link> : <span className="soft">Sign-up opens once the database is connected.</span>;
  return (
    <>
      <Top><Link href="/cars">Browse cars</Link>{connected && <Link href="/login">Log in</Link>}{connected && <Link className="btn" href="/login?new=1">Get started</Link>}</Top>
      <main>
        <section className="wrap d-hero" aria-labelledby="d-title">
          <div className="d-hero-copy">
            <p className="eyebrow">{site.name} for dealers</p>
            <h1 id="d-title">Buyers trust the price, so they show up ready.</h1>
            <p>Enter a VIN, add photos, set your cash price. Every request to see a car goes straight to your inbox. No bidding for placement, no shared leads.</p>
            <div className="row" style={{ gap: 12 }}>{cta}<Link className="btn line" href="/cars">See live listings</Link></div>
          </div>
          <div className="d-hero-media">
            <Image src="/brand/dealer.png" alt="A dealer photographing inventory on a modern lot" fill priority sizes="(max-width: 900px) 100vw, 640px" />
            <div className="d-float"><i aria-hidden="true" /><span><b>New visit request</b><span className="soft">Saturday, 11:00 a.m.</span></span></div>
          </div>
        </section>

        <section className="wrap section" aria-labelledby="why-title" style={{ paddingTop: 0 }}>
          <div className="stack" style={{ gap: 10, marginBottom: 28, maxWidth: 640 }}>
            <p className="eyebrow">Why dealers list here</p>
            <h2 id="why-title">A marketplace built on rules buyers can see.</h2>
          </div>
          <div className="features">
            {FEATURES.map(f => <article className="feature" key={f.title}><span className="feature-icon">{icon(f.d)}</span><h3>{f.title}</h3><p>{f.body}</p></article>)}
          </div>
        </section>

        <section className="dark section" aria-labelledby="steps-title">
          <div className="wrap stack" style={{ gap: 36 }}>
            <div className="stack" style={{ gap: 10, maxWidth: 640 }}>
              <p className="eyebrow">How it works</p>
              <h2 id="steps-title">From VIN to live listing in one sitting.</h2>
            </div>
            <ol className="steps">
              <li><h3>Verify your dealership</h3><p>Create an account and add your OMVIC registration. We confirm it before anything goes live.</p></li>
              <li><h3>Enter the VIN</h3><p>We decode year, make, model and specs so you only fill in what matters.</p></li>
              <li><h3>Add photos and condition</h3><p>Upload exterior and interior shots, tag features, and note tires, brakes and battery.</p></li>
              <li><h3>Set your cash price</h3><p>Fees included. Publish, and buyers can request a visit right away.</p></li>
            </ol>
          </div>
        </section>

        <section className="wrap section">
          <div className="cta-band">
            <div><h2>Ready to list your lot?</h2><p>Free to set up. Questions? Write to {site.contactEmail}.</p></div>
            {connected ? <Link className="btn" href="/login?new=1">Create a dealer account</Link> : <a className="btn" href={`mailto:${site.contactEmail}`}>Contact us</a>}
          </div>
        </section>
      </main>
      <Foot />
    </>
  );
}
