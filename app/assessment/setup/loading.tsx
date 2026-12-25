export default function AssessmentSetupLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-12 sm:px-8" role="status" aria-live="polite">
      <section className="mx-auto max-w-5xl">
        <div className="h-4 w-32 animate-pulse rounded-full bg-indigo-100" />
        <div className="mt-5 h-10 w-80 max-w-full animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-3 h-5 w-full max-w-xl animate-pulse rounded bg-slate-100" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-white/90" />)}
        </div>
        <p className="mt-5 text-sm font-medium text-slate-500">Loading assessment options…</p>
      </section>
    </main>
  )
}
