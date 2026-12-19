export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat data" className="animate-pulse space-y-6">
      <div className="h-9 w-64 rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-80 rounded-xl bg-muted" />
    </div>
  );
}
