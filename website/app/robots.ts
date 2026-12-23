import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
export default function robots(): MetadataRoute.Robots {
  const preview = !connected || process.env.NODE_ENV !== 'production' || process.env.VERCEL_ENV === 'preview';
  return preview
    ? { rules: { userAgent: '*', disallow: '/' } }
    : { rules: { userAgent: '*', allow: '/', disallow: ['/portal', '/admin', '/login', '/auth'] }, sitemap: `${siteUrl}/sitemap.xml` };
}
