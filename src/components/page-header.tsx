/** Titolo di pagina con una riga secondaria e, se serve, un'azione a destra. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-5 flex items-start justify-between gap-4">
      <div>
        {subtitle && <p className="text-[0.9375rem] font-bold text-grafite first-letter:uppercase">{subtitle}</p>}
        <h1 className="text-[2rem] leading-tight font-bold tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

/** Riquadro per le sezioni non ancora costruite. */
export function ComingSoon({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-linea bg-foglio px-4 py-6 text-grafite">
      {children}
    </p>
  );
}
