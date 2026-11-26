import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Accedi · Fisio Agenda" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <h1 className="self-center">
        <Image
          src="/logo.png"
          alt="Fisio Agenda"
          width={720}
          height={437}
          priority
          className="h-auto w-64"
        />
      </h1>
      <p className="mt-4 mb-8 text-center text-grafite">Accedi per vedere le sedute di oggi.</p>
      <LoginForm />
    </main>
  );
}
