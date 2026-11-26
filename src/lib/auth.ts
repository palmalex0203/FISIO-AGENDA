import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Da chiamare all'inizio di ogni pagina protetta e di ogni Server Action.
 * Se non c'è un utente collegato manda al login; altrimenti restituisce
 * il client Supabase (che lavora con i permessi dell'utente) e il suo id.
 */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
  };
}
