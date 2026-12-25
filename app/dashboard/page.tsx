import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, BarChart3, BookOpenCheck, LogOut, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import ConsentModal from '@/components/ConsentModal'
import { signOut } from '@/app/actions/auth'

type AssessmentSummary = { id: string; status: string; score: number | null; question_limit: number }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const [profileResult, assessmentResult, surveyResult] = await Promise.all([
    supabase.from('profiles').select('full_name, consent_given, role').eq('id', user.id).maybeSingle(),
    db.from('assessments').select('id, status, score, question_limit').eq('user_id', user.id).order('completed_at', { ascending: false }),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
  ])
  const profile = profileResult.data
  const displayName = profile?.full_name?.trim().split(/\s+/)[0] || user.email?.split('@')[0] || 'Student'
  const assessmentData = assessmentResult.data
  const surveyData = profile?.consent_given ? surveyResult.data : null
  const assessments = (assessmentData ?? []) as AssessmentSummary[]
  const completedAssessments = assessments.filter((assessment) => assessment.status === 'completed')
  const latest = completedAssessments[0]
  const hasSurvey = Boolean(surveyData)

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      {!profile?.consent_given && <ConsentModal />}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/dashboard" className="flex items-center gap-2.5"><span className="grid size-9 place-items-center bg-teal-800 text-white"><BarChart3 size={18} /></span><span className="text-sm font-semibold tracking-tight">Skill Gap Analyzer</span></Link>
          <div className="flex items-center gap-4"><Link href="/dashboard" className="hidden text-sm font-medium text-slate-600 hover:text-slate-950 sm:block">Workspace</Link>{profile?.role === 'admin' && <Link href="/admin" className="hidden text-sm font-medium text-slate-600 hover:text-slate-950 sm:block">Research</Link>}<form action={signOut}><button className="flex items-center gap-2 border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:border-slate-300 hover:text-slate-950" type="submit"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button></form></div>
        </nav>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 sm:flex-row sm:items-end">
          <div><p className="flex items-center gap-2 text-sm font-semibold text-teal-800"><Sparkles size={16} />Student workspace</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back, {displayName}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Review your learning survey and scenario-based assessment results.</p></div>
          {profile?.consent_given && <Link href={hasSurvey ? '/assessment/setup' : '/survey'} className="inline-flex min-h-11 items-center justify-center gap-2 bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"><Sparkles size={17} />{hasSurvey ? 'Start assessment' : 'Complete learning survey'}<ArrowRight size={16} /></Link>}
        </div>
        {profile?.consent_given ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <article className="border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Assessments completed</span><BookOpenCheck size={18} className="text-teal-800" /></div><p className="mt-5 text-3xl font-semibold tracking-tight">{completedAssessments.length}</p><p className="mt-1 text-xs text-slate-500">Completed assessment attempts</p></article>
            <article className="border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Latest score</span><BarChart3 size={18} className="text-amber-700" /></div><p className="mt-5 text-3xl font-semibold tracking-tight">{latest?.score ?? '—'}{latest && <span className="ml-1 text-base font-medium text-slate-400">/ {latest.question_limit}</span>}</p><p className="mt-1 text-xs text-slate-500">{latest ? 'Most recent completed assessment' : 'Complete the assessment to see your score'}</p></article>
          </div>
        ) : <p className="mt-8 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Review and accept the research consent notice to continue.</p>}
        {latest && <div className="mt-8 border border-slate-200 bg-white p-5 sm:flex sm:items-center sm:justify-between"><div><h2 className="font-semibold">Your latest assessment</h2><p className="mt-1 text-sm text-slate-500">View your overall and category scores.</p></div><Link href={`/results/${latest.id}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950 sm:mt-0">View results<ArrowRight size={16} /></Link></div>}
      </section>
    </main>
  )
}