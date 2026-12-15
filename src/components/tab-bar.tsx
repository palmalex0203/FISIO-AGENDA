"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = { href: string; label: string; icon: React.ReactNode };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const TABS: Tab[] = [
  {
    href: "/",
    label: "Oggi",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
  {
    href: "/agenda",
    label: "Agenda",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <rect x="3.5" y="5" width="17" height="15" rx="3" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </svg>
    ),
  },
  {
    href: "/pazienti",
    label: "Pazienti",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
      </svg>
    ),
  },
  {
    href: "/accessi",
    label: "Accessi",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M5 20v-6M12 20V9M19 20V4" />
      </svg>
    ),
  },
  {
    href: "/controlli",
    label: "Controlli",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M9 4.5h6M9 4.5a1.5 1.5 0 0 0 0 3h6a1.5 1.5 0 0 0 0-3M9 4.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2h-2" />
        <path d="m9 14 2 2 4-4.5" />
      </svg>
    ),
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu a schede fisso in basso, raggiungibile con il pollice. */
export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Sezioni"
      className="fixed inset-x-0 bottom-0 z-20 print:hidden bg-foglio/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_rgb(19_35_59/0.06),0_-8px_24px_-12px_rgb(19_35_59/0.18)] backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={`tocco flex min-h-16 flex-col items-center justify-center gap-0.5 pt-1.5 pb-1 text-[0.8125rem] ${
                  active ? "font-bold text-primario" : "text-grafite"
                }`}
              >
                <span
                  className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-primario text-white" : ""
                  }`}
                >
                  <span className="h-6 w-6">{tab.icon}</span>
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
