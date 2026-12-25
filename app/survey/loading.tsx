export default function SurveyLoading() {
  return (
    <main className="app-canvas min-h-screen px-5 py-10 sm:px-8" role="status" aria-live="polite">
      <section className="mx-auto max-w-3xl">
        <div className="h-4 w-36 animate-pulse rounded-full bg-indigo-100" />
        <div className="mt-3 h-9 w-3/4 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-6 h-16 animate-pulse rounded-2xl bg-white/90" />
        <div className="mt-5 space-y-4 rounded-2xl bg-white/90 p-6">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
        <p className="mt-5 text-sm font-medium text-slate-500">Preparing your research survey…</p>
      </section>
    </main>
  )
}
