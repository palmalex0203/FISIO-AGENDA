"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Scrivi email e password.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const wrongCredentials = error.code === "invalid_credentials" || error.status === 400;
    return {
      email,
      error: wrongCredentials
        ? "Email o password non corrette. Controlla e riprova."
        : "Accesso non riuscito: controlla la connessione e riprova.",
    };
  }

  redirect("/");
}
