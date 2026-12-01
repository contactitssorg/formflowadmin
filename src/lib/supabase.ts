import { createClient } from '@supabase/supabase-js';

const url =
  (import.meta.env.VITE_SUPABASE_URL as string) || 'https://rxmcsutmvpshotgjzauf.supabase.co';
const anonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) ||
  'sb_publishable_M6OYtR-DfG_gy_LOZuoQ4g__cbW7ixf';

if (!url || !anonKey) console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');

// Anon key only. All privileges come from the signed-in user's is_admin flag via RLS.
export const supabase = createClient(url ?? '', anonKey ?? '');

export const PUBLIC_APP_URL = ((import.meta.env.VITE_PUBLIC_APP_URL as string) ?? '').replace(/\/+$/, '');
export const publicFormUrl = (slug: string) => `${PUBLIC_APP_URL}/f/${slug}`;
