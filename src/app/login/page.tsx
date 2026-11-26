import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Accedi · Fisio Agenda" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <Image src="/icon-192.png" alt="" width={56} height={56} className="rounded-2xl" priority />
      <h1 className="mt-5 text-[1.75rem] font-bold leading-tight">Fisio Agenda</h1>
      <p className="mt-1 mb-8 text-grafite">Accedi per vedere le sedute di oggi.</p>
      <LoginForm />
    </main>
  );
}
