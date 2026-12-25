export default function AdminLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-8 sm:px-8 sm:py-10" role="status" aria-live="polite">
      <section className="mx-auto max-w-7xl">
        <div className="h-4 w-32 animate-pulse rounded-full bg-indigo-100" />
        <div className="mt-5 h-10 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl bg-white/90" />)}
        </div>
        <div className="mt-7 h-72 animate-pulse rounded-2xl bg-white/90" />
        <p className="mt-5 text-sm font-medium text-slate-500">Loading study data…</p>
      </section>
    </main>
  )
}
