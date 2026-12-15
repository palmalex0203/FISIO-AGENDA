/** Cerchio con le iniziali: si riconosce il paziente a colpo d'occhio. */

const TONES = [
  "bg-primario-tenue text-primario-scuro",
  "bg-turchese-tenue text-turchese",
  "bg-ambra-tenue text-ambra",
  "bg-[#ece6f6] text-[#5a3d8a]",
  "bg-[#e3eef0] text-[#2f5d66]",
];

function toneOf(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export function Avatar({
  id,
  firstName,
  lastName,
  size = "md",
}: {
  id: string;
  firstName: string;
  lastName: string;
  size?: "md" | "lg";
}) {
  const initials = `${firstName.trim()[0] ?? ""}${lastName.trim()[0] ?? ""}`.toUpperCase();
  const dim = size === "lg" ? "h-16 w-16 text-[1.375rem]" : "h-11 w-11 text-[0.9375rem]";
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-bold ${dim} ${toneOf(id)}`}>
      {initials}
    </span>
  );
}
