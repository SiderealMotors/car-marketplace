import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { site } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
export const metadata: Metadata = { title: 'For dealers', description: 'List your used cars with honest cash prices.' };

export default function Dealers() {
  return (
    <><Top><Link href="/cars">Browse cars</Link>{connected && <Link href="/login">Log in</Link>}</Top>
      <main>
        <div className="dark"><div className="wrap page" style={{ gap: 20 }}><h1 style={{ maxWidth: 760 }}>Buyers trust the price, so they show up</h1><p className="soft" style={{ fontSize: 19, maxWidth: 600 }}>Enter a VIN, add photos, set your cash price. Every request to see a car goes straight to you.</p>
          <p>{connected ? <Link className="btn" href="/login?new=1">Create a dealer account</Link> : <span className="soft">Sign-up opens once the database is connected.</span>}</p></div></div>
        <div className="wrap page"><div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,280px),1fr))', gap: '32px 48px' }}>
          <div><h3>The cash price comes first</h3><p className="soft" style={{ marginTop: 8 }}>Every listing needs one, with your fees included. You can show a lower finance price beside it, with its rate and length.</p></div>
          <div><h3>Rank can&rsquo;t be bought</h3><p className="soft" style={{ marginTop: 8 }}>Results follow what the buyer asked for, then price. Nothing else moves a car up.</p></div>
          <div><h3>Your requests stay yours</h3><p className="soft" style={{ marginTop: 8 }}>Other dealers can&rsquo;t see who asked about your cars. {site.name}&rsquo;s owner also owns a dealership, Sidereal Motors. It follows the same rules and ranking as everyone else.</p></div>
          <div><h3>Registered dealers only</h3><p className="soft" style={{ marginTop: 8 }}>We check your OMVIC registration before your first car goes live.</p></div>
        </div></div>
      </main><Foot /></>
  );
}
