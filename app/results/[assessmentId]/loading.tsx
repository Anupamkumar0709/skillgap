export default function ResultsLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-8 sm:px-8 sm:py-10" role="status" aria-live="polite">
      <section className="mx-auto max-w-6xl">
        <div className="h-4 w-28 animate-pulse rounded-full bg-indigo-100" />
        <div className="mt-5 h-10 w-72 max-w-full animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-7 grid gap-4 xl:grid-cols-[1fr_2fr]">
          <div className="h-56 animate-pulse rounded-3xl bg-gradient-to-br from-indigo-100 to-teal-50" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-white/90" />)}
          </div>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {[0, 1].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-white/90" />)}
        </div>
        <p className="mt-5 text-sm font-medium text-slate-500">Preparing your performance report…</p>
      </section>
    </main>
  )
}
