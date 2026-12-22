import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { site, siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${site.name}. ${site.tagline}`, template: `%s | ${site.name}` },
  description: 'Used cars with the full cash price on every listing. Dealer fees included, tax shown.',
  openGraph: { siteName: site.name, type: 'website' },
  robots: connected ? undefined : { index: false },
};
export const viewport: Viewport = { themeColor: '#08090A' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={GeistSans.variable} style={{ ['--font' as string]: 'var(--font-geist-sans)' }}>
      <body>
        {!connected && <div className="demo">Preview with sample cars. Connect the database to go live.</div>}
        {children}
      </body>
    </html>
  );
}
