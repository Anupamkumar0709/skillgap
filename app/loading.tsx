export default function Loading() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-5 text-slate-700" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <span className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-teal-800" aria-hidden="true" />
        <span className="text-sm font-medium">Loading your workspace…</span>
      </div>
    </main>
  )
}
