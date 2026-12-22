import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { site, siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
import { demoInventoryEnabled } from '@/lib/cars';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${site.name}. ${site.tagline}`, template: `%s | ${site.name}` },
  description: 'Used cars with the full cash price on every listing. Dealer fees included, tax shown.',
  openGraph: { siteName: site.name, type: 'website' },
  robots: connected && process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview' ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#08090A' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" data-scroll-behavior="smooth" className={GeistSans.variable} style={{ ['--font' as string]: 'var(--font-geist-sans)' }}>
      <body>
        {demoInventoryEnabled && <div className="demo" role="status">Preview only · Sample cars appear when live inventory is empty. Inquiries and price reports are disabled for sample listings.</div>}
        {children}
      </body>
    </html>
  );
}
