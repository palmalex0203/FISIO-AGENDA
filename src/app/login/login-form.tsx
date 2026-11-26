"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

const field =
  "mt-1.5 block h-14 w-full rounded-xl border border-linea bg-foglio px-4 text-[1.0625rem] " +
  "text-inchiostro placeholder:text-grafite/60 focus:border-primario focus:outline-none " +
  "focus:ring-2 focus:ring-primario/30";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [showPassword, setShowPassword] = useState(false);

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

      <div>
        <label htmlFor="password" className="font-bold">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            className={`${field} pr-24`}
          />
          {/* Sul telefono è facile sbagliare una lettera: così si controlla cosa si è scritto */}
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            className="absolute top-1.5 right-1.5 h-11 rounded-lg px-3 text-[0.9375rem] font-bold text-primario hover:bg-primario-tenue"
          >
            {showPassword ? "Nascondi" : "Mostra"}
          </button>
        </div>
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-14 w-full rounded-xl bg-primario text-lg font-bold text-white transition-colors hover:bg-primario-scuro disabled:opacity-70"
      >
        {pending ? "Accesso in corso…" : "Entra"}
      </button>
    </form>
  );
}
