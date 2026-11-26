import Link from "next/link";
import { BackIcon } from "./icons";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-1 rounded-lg pr-3 pl-1 text-eucalipto hover:underline"
    >
      <BackIcon />
      {children}
    </Link>
  );
}
