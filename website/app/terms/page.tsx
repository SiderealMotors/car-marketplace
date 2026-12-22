import type { Metadata } from 'next';
import { Foot, Top } from '@/components/Chrome';
import { site } from '@/lib/site';
export const metadata: Metadata = { title: 'Terms' };
export default function Terms() {
  return <><Top /><main className="wrap page"><div className="prose"><h1>Terms</h1>
    <h2>What we do</h2><p>{site.company} shows cars listed by registered Ontario dealers. We don&rsquo;t own, sell or inspect them. You buy from the dealer, under your agreement with them.</p>
    <h2>Rules for dealers</h2><p>Every listing must show the full cash price, including all your fees except {site.taxLabel} and licensing. A finance price must be lower than the cash price and show its interest rate and length. Photos and details must be accurate and yours to use. If you replace a photo&rsquo;s background, mark it.</p><p>We can hide a listing or suspend an account that breaks these rules.</p>
    <h2>Payment comparisons</h2><p>Loan totals are estimates to help you compare. Your lender sets the final terms.</p>
    <h2>Contact</h2><p><a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></p></div></main><Foot /></>;
}
