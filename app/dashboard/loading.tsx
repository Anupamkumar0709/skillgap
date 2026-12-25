export default function DashboardLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-10 sm:px-8" role="status" aria-live="polite">
      <section className="mx-auto max-w-7xl">
        <div className="h-16 animate-pulse rounded-2xl bg-white/80" />
        <div className="mt-6 h-56 animate-pulse rounded-3xl bg-gradient-to-br from-indigo-100 to-teal-50" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => <div key={item} className="h-32 animate-pulse rounded-2xl bg-white/90" />)}
        </div>
        <p className="mt-6 text-sm font-medium text-slate-500">Loading your workspace…</p>
      </section>
    </main>
  )
}
