import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { site, siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
import { demoInventoryEnabled } from '@/lib/cars';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${site.name}. ${site.tagline}`, template: `%s | ${site.name}` },
  description: 'The used-car marketplace with the full cash price on every listing. Dealer fees included, tax shown, ranking that can’t be bought.',
  openGraph: { siteName: site.name, type: 'website' },
  robots: connected && process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview' ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: '#F3F5F8', colorScheme: 'light' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" data-scroll-behavior="smooth" className={`${GeistSans.variable} ${GeistMono.variable}`} style={{ ['--font' as string]: 'var(--font-geist-sans)', ['--mono' as string]: 'var(--font-geist-mono)', background: '#F3F5F8' }}>
      <body>
        {demoInventoryEnabled && <div className="demo" role="status">Preview mode. Sample cars appear when live inventory is empty, and inquiries are disabled for them.</div>}
        {children}
      </body>
    </html>
  );
}
