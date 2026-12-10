// lib/supabase.ts
// Centralized Supabase client supporting both runtime window injection and server environment variables.

import { createClient } from "@supabase/supabase-js";

// Read credentials from window object on client side or process.env on server side
const supabaseUrl =
  (typeof window !== "undefined" && window.__ENV?.SUPABASE_URL) ||
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://placeholder-build-url.supabase.co";

const supabaseKey =
  (typeof window !== "undefined" && window.__ENV?.SUPABASE_ANON_KEY) ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "placeholder-key-for-build";

// Export synchronous singleton client compatible with all existing components
export const supabase = createClient(supabaseUrl, supabaseKey);
