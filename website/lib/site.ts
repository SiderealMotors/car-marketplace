// Change the name, contact and tax rate here. Every page picks it up.
export const site = {
  name: 'Plainlot',
  tagline: 'Find the right car. See the real price.',
  // Shown on the privacy, terms and dealer pages.
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@example.com',
  company: 'Plainlot',
  // Ontario HST.
  taxRate: 0.13,
  taxLabel: 'HST',
  // A car on the lot longer than this is flagged to the dealer.
  targetDays: 45,
};
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/$/, '');
