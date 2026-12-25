export default function AssessmentLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-8 sm:px-8 sm:py-10" role="status" aria-live="polite">
      <section className="mx-auto max-w-4xl">
        <div className="h-3 w-36 animate-pulse rounded-full bg-indigo-200" />
        <div className="mt-4 h-9 w-72 max-w-full animate-pulse rounded-lg bg-indigo-100" />
        <div className="mt-8 h-2 w-full animate-pulse rounded-full bg-slate-200" />
        <p className="mt-6 text-sm text-slate-600">Preparing your balanced assessment…</p>
        <div className="mt-6 space-y-5">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
              <div className="h-4 w-40 animate-pulse rounded-full bg-indigo-100" />
              <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {[0, 1].map((option) => <div key={option} className="h-12 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
