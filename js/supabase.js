// Add your Supabase project URL and anon/publishable key here. Never use service_role in browser code.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
export const SUPABASE_URL = 'https://tcvzpqluucnpguullayb.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_SEvM3xLNN8mOiP_K_XWa3A_fxru4VIb';
export const isConfigured = !SUPABASE_URL.startsWith('YOUR_') && !SUPABASE_ANON_KEY.startsWith('YOUR_');
export const supabase = isConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
