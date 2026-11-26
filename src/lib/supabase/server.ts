import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/**
 * Client Supabase per Server Components, Server Actions e Route Handlers.
 * Legge la sessione dai cookie: le query passano dalla Row Level Security
 * come l'utente collegato.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Chiamato da un Server Component: i cookie qui non si possono scrivere.
          // Li aggiorna il proxy a ogni richiesta, quindi si può ignorare.
        }
      },
    },
  });
}
