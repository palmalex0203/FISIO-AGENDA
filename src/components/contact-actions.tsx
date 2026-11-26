import { NavigateIcon, PhoneIcon } from "./icons";
import { mapsHref, phoneHref } from "@/lib/format";

const big =
  "flex min-h-14 flex-1 items-center justify-center gap-2 rounded-xl text-lg font-bold transition-colors";

/** Due pulsanti grandi: chiama il paziente, avvia la navigazione verso casa sua. */
export function ContactActions({ phone, address }: { phone: string | null; address: string | null }) {
  if (!phone && !address) return null;
  return (
    <div className="flex gap-3">
      {phone && (
        <a href={phoneHref(phone)} className={`${big} bg-primario-tenue text-primario-scuro hover:bg-[#d0dff0]`}>
          <PhoneIcon />
          Chiama
        </a>
      )}
      {address && (
        <a
          href={mapsHref(address)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${big} bg-primario text-white hover:bg-primario-scuro`}
        >
          <NavigateIcon />
          Naviga
        </a>
      )}
    </div>
  );
}
