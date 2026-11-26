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
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-grafite first-letter:uppercase">{subtitle}</p>}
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
