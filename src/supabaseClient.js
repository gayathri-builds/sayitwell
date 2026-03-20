// src/supabaseClient.js
// ─────────────────────────────────────────────────────────
// STEP 1: Replace these two values with your own from:
//   https://supabase.com → Your Project → Settings → API
// ─────────────────────────────────────────────────────────

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://lstybykayhxdlydekcdh.supabase.co";   // ← paste here
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxzdHlieWtheWh4ZGx5ZGVrY2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4NjkxMzcsImV4cCI6MjA4ODQ0NTEzN30.aWqeo5RVsEot-HcPIgoAg34eYqsedTwKjuAxlzS54rs";              // ← paste here

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
