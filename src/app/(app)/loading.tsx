/** Compare subito al tocco, mentre la pagina arriva: niente schermo fermo. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Caricamento">
      <div className="attesa mb-2 h-4 w-40" />
      <div className="attesa mb-6 h-9 w-48" />
      <div className="space-y-3">
        <div className="attesa h-40 rounded-[1.25rem]" />
        <div className="attesa h-20 rounded-[1.25rem]" />
        <div className="attesa h-20 rounded-[1.25rem]" />
        <div className="attesa h-20 rounded-[1.25rem]" />
      </div>
    </div>
  );
}
