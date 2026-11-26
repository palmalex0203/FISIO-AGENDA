"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const field =
  "mt-1.5 block h-14 w-full rounded-xl border border-linea bg-foglio px-4 text-[1.0625rem] " +
  "text-inchiostro placeholder:text-grafite/60 focus:border-eucalipto focus:outline-none " +
  "focus:ring-2 focus:ring-eucalipto/30";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="space-y-5" noValidate>
      <label className="block">
        <span className="font-bold">Email</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.email}
          className={field}
        />
      </label>

      <label className="block">
        <span className="font-bold">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={field}
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-xl bg-eucalipto text-lg font-bold text-white transition-colors hover:bg-eucalipto-scuro disabled:opacity-70"
      >
        {pending ? "Accesso in corso…" : "Entra"}
      </button>
    </form>
  );
}
