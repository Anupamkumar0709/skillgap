import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Award, ArrowRight, ListChecks, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import { COMPETENCIES } from '@/lib/assessment-question-bank.mjs'

const options = [
  { limit: 10, title: 'Quick Scan', subtitle: '10 Questions', detail: 'A short check-in across the five skill areas.', icon: Zap, accent: 'border-amber-600 text-amber-800' },
  { limit: 20, title: 'Standard', subtitle: '20 Questions', detail: 'A broader snapshot with more scenarios to consider.', icon: ListChecks, accent: 'border-teal-700 text-teal-800' },
  { limit: 50, title: 'Full Assessment', subtitle: '50 Questions', detail: 'The complete scenario-based assessment.', icon: Award, accent: 'border-indigo-700 text-indigo-800' },
]
type Instrument = { version: string; bank_type: 'formal' | 'practice'; status: string; review_status: string }

export default async function AssessmentSetupPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const adminDb = dynamicSupabase(createAdminClient() as never)
  const [profileResult, surveyResult, instrumentResult] = await Promise.all([
    supabase.from('profiles').select('consent_given').eq('id', user.id).maybeSingle(),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
    adminDb.from('assessment_instruments')
      .select('version, bank_type, status, review_status')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(20),
  ])
  const { data: profile, error: profileError } = profileResult
  const { data: survey, error: surveyError } = surveyResult
  if (profileError) throw new Error(profileError.message)
  if (surveyError) throw new Error(surveyError.message)
  throwOnError(instrumentResult.error)
  if (!profile?.consent_given) redirect('/dashboard')
  if (!survey) redirect('/survey')

  const instruments = (instrumentResult.data ?? []) as Instrument[]
  const formalInstrument = instruments.find((instrument) =>
    instrument.bank_type === 'formal' && instrument.review_status === 'expert_reviewed',
  )
  const practiceInstrument = instruments.find((instrument) => instrument.bank_type === 'practice')
  const versions = [...new Set([formalInstrument?.version, practiceInstrument?.version].filter((version): version is string => Boolean(version)))]
  const questionResult = versions.length
    ? await adminDb.from('mcq_questions')
      .select('instrument_version, category')
      .eq('status', 'active')
      .in('instrument_version', versions)
    : { data: [], error: null }
  throwOnError(questionResult.error)
  const questionsByVersion = new Map<string, string[]>()
  for (const question of (questionResult.data ?? []) as { instrument_version: string; category: string }[]) {
    const categories = questionsByVersion.get(question.instrument_version) ?? []
    categories.push(question.category)
    questionsByVersion.set(question.instrument_version, categories)
  }
  const isReady = (version: string | undefined) => {
    if (!version) return false
    const categories = questionsByVersion.get(version) ?? []
    const counts = new Map<string, number>()
    for (const category of categories) counts.set(category, (counts.get(category) ?? 0) + 1)
    return categories.length === 50
      && counts.size === COMPETENCIES.length
      && COMPETENCIES.every((category) => counts.get(category) === 10)
  }
  const formalReady = isReady(formalInstrument?.version)
  const practiceReady = isReady(practiceInstrument?.version)

  return (
    <main className="app-canvas min-h-screen px-5 py-12 text-slate-950 sm:px-8 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-indigo-800">Back to workspace</Link>
        <header className="motion-rise mt-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Assessment setup · P102</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Choose your assessment length</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">Formal assessments use the standardized P102 instrument. Practice attempts remain separate from research analysis.</p>
        </header>
        {!formalReady && (
          <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
            Formal attempts are disabled until the P102 instrument receives academic approval. Practice remains separate from research analysis.
          </p>
        )}
        <div className="motion-stagger mt-8 grid gap-4 md:grid-cols-3">
          {options.map(({ limit, title, subtitle, detail, icon: Icon, accent }) => (
            <article key={limit} className={`motion-rise hover-lift flex min-h-72 flex-col rounded-2xl border border-white border-t-4 bg-white/95 p-6 shadow-sm transition ${accent.split(' ')[0]}`}>
              <span className={`grid size-12 place-items-center rounded-2xl bg-slate-50 ${accent}`}><Icon size={22} /></span>
              <h2 className="mt-7 text-xl font-semibold">{title}</h2>
              <p className={`mt-1 text-sm font-bold ${accent.split(' ')[1]}`}>{subtitle}</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
              <div className="mt-auto grid gap-2 pt-6">
                {formalReady
                  ? <Link href={`/assessment?limit=${limit}&attempt_type=formal`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800">Formal assessment<ArrowRight size={15} /></Link>
                  : <span className="rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-500">Formal assessment awaiting approval</span>}
                {practiceReady
                  ? <Link href={`/assessment?limit=${limit}&attempt_type=practice`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-900 transition hover:bg-teal-100">Practice questions<ArrowRight size={15} /></Link>
                  : <span className="rounded-xl border border-slate-200 px-3 py-2 text-center text-xs font-medium text-slate-500">Practice bank unavailable</span>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}