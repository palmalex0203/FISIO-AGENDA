import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Gira prima di ogni pagina:
 * 1. rinnova la sessione Supabase se sta per scadere (così resti collegato sul telefono);
 * 2. chi non ha fatto il login va a /login, chi l'ha fatto non vede più /login.
 * Le pagine e le Server Actions ricontrollano comunque l'utente: il proxy è la prima barriera, non l'unica.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let cacheHeaders: Record<string, string> = {};
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        cacheHeaders = { ...cacheHeaders, ...headers };
        for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
      },
    },
  });

  // Non mettere codice tra createServerClient e getClaims: è qui che la sessione si rinnova.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);
  const onLogin = request.nextUrl.pathname === "/login";

  if (loggedIn === onLogin) {
    const target = request.nextUrl.clone();
    target.pathname = loggedIn ? "/" : "/login";
    target.search = "";
    const redirect = NextResponse.redirect(target);
    // Porta con sé i cookie appena rinnovati, altrimenti la sessione andrebbe persa
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    for (const [k, v] of Object.entries(cacheHeaders)) redirect.headers.set(k, v);
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    // Tutto tranne file statici, icone e manifest (devono caricarsi anche prima del login)
    "/((?!_next/static|_next/image|favicon\\.ico|icon|apple-icon|manifest\\.webmanifest|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)",
  ],
};
