# FormFlow Admin

Standalone super-admin console for the FormFlow platform. It talks to the **same Supabase project** as the main app, using only the public anon key; all access is granted by RLS to users whose `profiles.is_admin = true`.

## Setup
1. **Database:** run `supabase/migrations/002_super_admin_access.sql` in the Supabase SQL editor (after `001_formflow_mvp.sql`).
2. **Promote yourself** (SQL editor):
   ```sql
   UPDATE public.profiles SET is_admin = true WHERE email = 'your-admin-email@example.com';
   ```
   The account must already exist (sign up once in the main FormFlow app).
3. **Run locally:**
   ```bash
   cp .env.example .env    # fill the 3 variables
   npm install
   npm run dev             # http://localhost:5174
   ```

## Deploy (separate Netlify site)
- New site from this folder/repo. Build `npm run build`, publish `dist`.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PUBLIC_APP_URL` (URL of the main app, no trailing slash).
- Optionally attach a subdomain such as `admin.yourdomain.com`.
- In Supabase → Auth → URL Configuration, add the admin URL to the allowed redirect URLs.

## Notes
- No service-role key or Google secret exists in this app.
- Non-admin accounts that sign in see "Access Denied"; RLS blocks their data requests anyway.
- Totals and per-user counts come from three admin-only SQL functions (`admin_user_stats`, `admin_form_stats`, `admin_daily_growth`) that return nothing to non-admins.
- "Remove Record" and "Delete Form" delete database rows only. Files already uploaded to Google Drive are not deleted; remove them in Drive to free space.
- The 200-user capacity on the Overview card is the `USER_CAPACITY` constant in `src/pages/Overview.tsx`.
