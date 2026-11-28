import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseKey &&
  /^https?:\/\/.+/.test(supabaseUrl)
);

// Session-level circuit breaker when the Supabase host cannot be resolved or reached
let networkUnavailable = false;

export const isSupabaseReachable = () => isSupabaseConfigured && !networkUnavailable;

export const isNetworkError = (error) => {
  if (!error) return false;
  const msg = String(error.message || error.details || error || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('err_name_not_resolved') ||
    msg.includes('load failed') ||
    msg.includes('fetch')
  );
};

export const markSupabaseNetworkError = (error) => {
  if (isNetworkError(error)) {
    networkUnavailable = true;
  }
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
