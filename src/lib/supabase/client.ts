import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

/** Client Supabase per i componenti che girano nel browser. */
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
