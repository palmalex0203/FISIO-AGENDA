import { TabBar } from "@/components/tab-bar";
import { requireUser } from "@/lib/auth";

/** Tutte le pagine dentro (app) richiedono il login e hanno il menu in basso. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();

  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <TabBar />
    </>
  );
}
