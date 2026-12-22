import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
export default function robots(): MetadataRoute.Robots {
  return { rules: connected ? { userAgent: '*', allow: '/', disallow: ['/portal', '/admin', '/login', '/auth'] } : { userAgent: '*', disallow: '/' }, sitemap: `${siteUrl}/sitemap.xml` };
}
