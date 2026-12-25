import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Award, ArrowRight, ListChecks, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase } from '@/lib/supabase/dynamic'

const options = [
  { limit: 10, title: 'Quick Scan', subtitle: '10 Questions', detail: 'A short check-in across the five skill areas.', icon: Zap, accent: 'border-amber-600 text-amber-800' },
  { limit: 20, title: 'Standard', subtitle: '20 Questions', detail: 'A broader snapshot with more scenarios to consider.', icon: ListChecks, accent: 'border-teal-700 text-teal-800' },
  { limit: 50, title: 'Full Assessment', subtitle: '50 Questions', detail: 'The complete scenario-based assessment.', icon: Award, accent: 'border-indigo-700 text-indigo-800' },
]

export default async function AssessmentSetupPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const [profileResult, surveyResult] = await Promise.all([
    supabase.from('profiles').select('consent_given').eq('id', user.id).maybeSingle(),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
  ])
  const { data: profile, error: profileError } = profileResult
  const { data: survey, error: surveyError } = surveyResult
  if (profileError) throw new Error(profileError.message)
  if (surveyError) throw new Error(surveyError.message)
  if (!profile?.consent_given) redirect('/dashboard')
  if (!survey) redirect('/survey')

  return (
    <main className="app-canvas min-h-screen px-5 py-12 text-slate-950 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-indigo-800">Back to workspace</Link>
        <header className="motion-rise mt-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Assessment setup · P102</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Choose your assessment length</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Formal assessments use the standardized P102 instrument. Practice attempts remain separate from research analysis.</p>
        </header>
        <div className="motion-stagger mt-8 grid gap-4 md:grid-cols-3">
          {options.map(({ limit, title, subtitle, detail, icon: Icon, accent }) => (
            <Link key={limit} href={`/assessment?limit=${limit}&attempt_type=formal`} className={`motion-rise hover-lift group flex min-h-64 flex-col rounded-2xl border border-white border-t-4 bg-white/95 p-6 shadow-sm transition ${accent.split(' ')[0]}`}>
              <span className={`grid size-12 place-items-center rounded-2xl bg-slate-50 ${accent}`}><Icon size={22} /></span>
              <h2 className="mt-7 text-xl font-semibold">{title}</h2>
              <p className={`mt-1 text-sm font-bold ${accent.split(' ')[1]}`}>{subtitle}</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-indigo-700 group-hover:text-teal-800">Begin assessment<ArrowRight size={16} /></span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}