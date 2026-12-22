import type { MetadataRoute } from 'next';
import { isDemoCar, liveCars } from '@/lib/cars';
import { siteUrl } from '@/lib/site';
import { connected } from '@/lib/supabase/env';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ['', '/dealers'].map(p => ({ url: siteUrl + p }));
  return connected ? [...pages, ...(await liveCars()).filter(c => !isDemoCar(c.id)).map(c => ({ url: `${siteUrl}/cars/${c.id}`, lastModified: c.published_at ?? undefined }))] : pages;
}
