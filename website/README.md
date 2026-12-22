# Putting the site online

You need free accounts at GitHub, Vercel and Supabase. Do the steps in order.

## 1. See it online first (about 10 minutes)

1. In GitHub Desktop, choose **File > New repository**, name it `plainlot`, and copy everything inside the `website` folder into it (including the files whose names start with a dot). Commit, then **Publish repository**. Keep it private.
2. In Vercel, choose **Add New > Project**, pick `plainlot`, and press **Deploy**. Leave every setting as it is.

The site opens with sample cars and a "Preview" bar across the top. Search engines are told to stay away while it is in preview.

## 2. Connect the database

1. In Supabase, create a **new project**. Don't reuse the Sidereal dealer system's project. Pick a Canadian region if one is offered.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**. It should finish with no errors.
3. In **Project Settings > API Keys**, copy the project URL and the **publishable** key. Never put the secret key in these two boxes.
4. In Vercel, open your project's **Settings > Environment Variables** and add:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key |
| `NEXT_PUBLIC_SITE_URL` | Your web address, such as `https://yourdomain.ca` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The email buyers and dealers can write to |

5. In Vercel, open **Deployments** and **Redeploy** the latest one. The new settings only take effect after this.
6. In Supabase, open **Authentication > URL Configuration**. Set **Site URL** to your web address, and add `https://yourdomain.ca/**` under **Redirect URLs**.

The preview bar and sample cars are now gone.

## 3. Make yourself the owner

1. On your site, go to **For dealers > Create a dealer account** and sign up. Use the email of your Supabase account, because Supabase only emails its own team until step 4.
2. Open `supabase/make-me-admin.sql`, change the email to yours, and run it in Supabase's **SQL Editor**.
3. Fill in the Sidereal Motors details, then go to `/admin` on your site and approve it.
4. Add the Q5. The photos are in the `q5-photos` folder, beside `website`. Tick **Background replaced** on the ones ending in `studio`.

## 4. Before you invite other dealers

- **Email.** Supabase's built-in email only reaches your own team, so other dealers can't confirm their accounts yet. Create an account with an email service such as Resend, verify your domain there, and enter its SMTP details in Supabase under **Authentication > Emails > SMTP Settings**.
- **Visit request emails (optional).** Add `RESEND_API_KEY`, `EMAIL_FROM` and `SUPABASE_SECRET_KEY` in Vercel and redeploy. Dealers then get an email for every request. Without these, requests still show in their account.
- **Legal.** Have a lawyer read `/privacy` and `/terms`, and confirm whether the marketplace itself needs OMVIC registration.
- **Vercel plan.** The free plan is for personal projects. Move to a paid plan once this is a business.
- **Backups.** Check what your Supabase plan backs up, and whether free projects pause when idle.

## Changing things

- Name, tagline, tax rate and the 45-day target: `lib/site.ts`
- Colours and spacing: `app/globals.css`
- The words search understands: `lib/search.ts`
- The price wording rules: `lib/rules.ts` **and** `guard_car` in `supabase/schema.sql`. Keep them the same.

To run it on your computer: `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`.

## Not built yet

Dealer billing, automatic background removal, text messages, private sellers, and trade-in bids. Search loads up to 1,000 live cars at once. Past that, move the filtering into the database.
