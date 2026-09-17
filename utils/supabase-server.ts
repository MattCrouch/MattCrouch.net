import { createClient } from "@supabase/supabase-js";

// Server-only Supabase client. Uses the service role key, which bypasses
// Row-Level Security — never import this from client-side/browser code,
// and never prefix its env var with NEXT_PUBLIC_.
export const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export default supabaseServer;
