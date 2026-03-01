import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';


function readFromWindow() {
  const cfg = window.__UPTIME_CONFIG__ || {};
  return {
    url: cfg.SUPABASE_URL || cfg.supabaseUrl || '',
    anonKey: cfg.SUPABASE_ANON_KEY || cfg.supabaseAnonKey || '',
    adminApiUrl: cfg.ADMIN_API_URL || cfg.adminApiUrl || '',
  };
}

function readFromLocalStorage() {
  return {
    url: localStorage.getItem('SUPABASE_URL') || '',
    anonKey: localStorage.getItem('SUPABASE_ANON_KEY') || '',
    adminApiUrl: localStorage.getItem('ADMIN_API_URL') || '',
  };
}

function pickConfig() {
  const fromWindow = readFromWindow();
  if (fromWindow.url && fromWindow.anonKey) return fromWindow;

  const fromStorage = readFromLocalStorage();
  if (fromStorage.url && fromStorage.anonKey) return fromStorage;

  return { url: '', anonKey: '' };
}

const cfg = pickConfig();

if (!cfg.url || !cfg.anonKey) {
  throw new Error('Missing Supabase config (url / anonKey).');
}

export const supabase = createClient(cfg.url, cfg.anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function getSupabaseConfig() {
  return { ...cfg };
}
