import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Only for Google sign-in and signed uploads. PKCE: Google's answer comes
 * back as a one-time code, not a token in the address bar (where it stayed in
 * the history). The session it makes lives only until the API has traded it
 * for its own cookie (app/auth/callback).
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { flowType: "pkce" },
});
