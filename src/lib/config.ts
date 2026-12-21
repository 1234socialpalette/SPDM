// Public Supabase settings. The anon key is a publishable key (safe in the browser);
// data is protected by Row Level Security. Env vars override these if set on Vercel.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "__SUPABASE_URL__";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "__SUPABASE_ANON_KEY__";

// Only these emails can sign in (owner first; add team emails later).
export const OWNER_EMAILS = ["contact.socialpalette@gmail.com"];
