// Public Supabase settings. The anon key is a publishable key (safe in the browser);
// data is protected by Row Level Security. Env vars override these if set on Vercel.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xrnvawkiowtvfxtqpkkr.supabase.co";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_8PGfiL1pSHKlbw4bhrbIIw_CjtPy_Zu";

// Only these emails can sign in (owner first; add team emails later).
export const OWNER_EMAILS = ["contact.socialpalette@gmail.com"];
