'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { recordConsent } from '@/app/actions/consent'
import { ArrowRight, Check, ShieldCheck } from 'lucide-react'

export default function ConsentModal() {
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function submitConsent() {
    setError(null)
    startTransition(async () => {
      const result = await recordConsent()
      if (result.error) {
        setError(result.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <section className="motion-rise my-auto w-full max-w-2xl rounded-3xl border border-white bg-white p-6 shadow-2xl shadow-slate-950/25 sm:p-9">
        <div className="flex items-start gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-100 to-teal-100 text-indigo-700"><ShieldCheck size={22} /></span><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Privacy and participation</p><h2 id="consent-title" className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">Before you begin</h2></div></div>
        <div className="mt-6 space-y-4 text-sm leading-7 text-slate-600">
          <p>This project studies how digital learning platforms relate to student employability skills. Your assessment responses and derived skill scores will be used for learning recommendations and academic analysis. <strong className="font-semibold text-slate-900">Access is limited to authorized project administrators</strong>, and results should not be treated as a hiring decision or professional evaluation.</p>
          <p>You may choose not to participate. If you consent, you can stop using the assessment at any time; contact the project supervisor to ask about your stored research data or applicable deletion options.</p>
        </div>
        <label className={`quiz-choice mt-6 flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm leading-6 transition ${accepted ? 'border-indigo-300 bg-indigo-50/70 text-slate-900' : 'border-slate-200 text-slate-700 hover:border-slate-300'}`}>
          <input className="peer sr-only" type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded border transition ${accepted ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-transparent'}`}><Check size={13} strokeWidth={3} /></span>
          <span>I have read this information and voluntarily consent to the use of my assessment data for this academic project.</span>
        </label>
        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        <button className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-700/15 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none" type="button" disabled={!accepted || pending} onClick={submitConsent}>
          {pending ? 'Recording consent...' : <>Agree and continue<ArrowRight size={17} /></>}
        </button>
      </section>
    </div>
  )
}