import { PageHeader } from "@/components/page-header";
import { btnQuiet } from "@/components/ui";
import { formatDateLong, todayISO } from "@/lib/dates";
import { getOccurrences } from "@/lib/sessions";
import { logout } from "./actions";
import { TodayList } from "./today-list";

export default async function OggiPage() {
  const today = todayISO();
  const { occurrences, stats, error } = await getOccurrences(today, today);

  return (
    <>
      <PageHeader
        title="Oggi"
        subtitle={formatDateLong(today)}
        action={
          <form action={logout}>
            <button type="submit" className={`${btnQuiet} -mr-3`}>
              Esci
            </button>
          </form>
        }
      />
      {error ? (
        <p role="alert" className="rounded-xl bg-errore/10 px-4 py-3 text-errore">
          {error}
        </p>
      ) : (
        <TodayList occurrences={occurrences} stats={stats} today={today} />
      )}
    </>
  );
}
