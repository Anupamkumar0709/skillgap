export default function Loading() {
  return (
    <main className="app-canvas grid min-h-screen place-items-center px-5 text-slate-700" role="status" aria-live="polite">
      <div className="motion-rise flex items-center gap-3 rounded-2xl border border-white bg-white/90 px-5 py-4 shadow-lg shadow-indigo-950/5">
        <span className="size-4 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" aria-hidden="true" />
        <span className="text-sm font-medium">Loading your workspace…</span>
      </div>
    </main>
  )
}
