/** Suspense fallback while a console route renders on the server. */
export default function ConsoleLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="space-y-3">
        <div className="shimmer h-3 w-28 rounded-full" />
        <div className="shimmer h-10 w-72 max-w-full rounded-xl" />
        <div className="shimmer h-4 w-[420px] max-w-full rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-28 rounded-2xl" />)}
      </div>
      <div className="shimmer h-[380px] rounded-2xl" />
    </div>
  );
}
