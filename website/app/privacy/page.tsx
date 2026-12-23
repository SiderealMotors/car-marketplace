import type { Metadata } from 'next';
import { Foot, Top } from '@/components/Chrome';
import { site } from '@/lib/site';
export const metadata: Metadata = { title: 'Privacy' };
export default function Privacy() {
  return <><Top /><main className="wrap page"><div className="prose"><h1>Privacy</h1>
    <h2>If you&rsquo;re buying</h2><p>You can search without an account. When you ask to see a car, we collect your name, your phone or email, the time you picked and any message. We give these to the dealer selling that car so they can answer you, and to nobody else.</p><p>When you report a price, we collect your contact details and what you were quoted. The dealer sees the report but not your contact details.</p><p>If you search by postal code, we process it to find nearby listings. We do not save it or share it with dealers. Distances are approximate, based on postal-code area centroids.</p>
    <h2>If you&rsquo;re a dealer</h2><p>We collect your email, business name, OMVIC registration number, city, phone and dealership postal code. Your business name, registration number and city are public. Your email, phone and postal code are private. We use the postal code and its approximate centroid only to calculate nearby-search distances; neither is shown on listings.</p>
    <h2>Cookies</h2><p>We use cookies only to keep dealers logged in. We don&rsquo;t use advertising trackers. We count how many times each car is viewed, without recording who viewed it.</p>
    <h2>Where it&rsquo;s kept</h2><p>Our hosting and database providers store this information for us. It may be kept on servers outside Canada.</p>
    <h2>Seeing, fixing or deleting your information</h2><p>Write to <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> and we will help.</p></div></main><Foot /></>;
}
