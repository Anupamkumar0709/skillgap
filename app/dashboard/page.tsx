import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, BarChart3, BookOpen, BookOpenCheck, ExternalLink, LogOut, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import ConsentModal from '@/components/ConsentModal'
import { signOut } from '@/app/actions/auth'
import { getCourseRecommendations } from '@/lib/course-recommendations'

type AssessmentSummary = {
  id: string
  status: string
  score: number | null
  question_limit: number
  category_scores: Record<string, { correct: number; total: number }>
  completed_at: string | null
  attempt_type: 'practice' | 'formal'
}

function formatAssessmentDate(value: string | null) {
  if (!value) return 'Completion date unavailable'
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value))
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const [profileResult, assessmentResult, surveyResult] = await Promise.all([
    supabase.from('profiles').select('full_name, consent_given, role').eq('id', user.id).maybeSingle(),
    db.from('assessments').select('id, status, score, question_limit, category_scores, completed_at, attempt_type')
      .eq('user_id', user.id).eq('status', 'completed').order('completed_at', { ascending: false }),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
  ])
  throwOnError(profileResult.error)
  throwOnError(assessmentResult.error)
  throwOnError(surveyResult.error)
  const profile = profileResult.data
  const displayName = profile?.full_name?.trim().split(/\s+/)[0] || user.email?.split('@')[0] || 'Student'
  const assessmentData = assessmentResult.data
  const surveyData = profile?.consent_given ? surveyResult.data : null
  const assessments = (assessmentData ?? []) as AssessmentSummary[]
  const latest = assessments[0]
  const hasSurvey = Boolean(surveyData)
  const latestCategories = Object.entries(latest?.category_scores ?? {}).map(([category, result]) => ({
    category,
    percentage: result.total ? Math.round((result.correct / result.total) * 100) : 0,
  }))
  const courseRecommendations = getCourseRecommendations(latestCategories)

  return (
    <main className="app-canvas min-h-screen text-slate-950">
      {!profile?.consent_given && <ConsentModal />}
      <header className="sticky top-0 z-20 border-b border-white/80 bg-white/80 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/dashboard" className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-600 text-white shadow-md shadow-indigo-900/15"><BarChart3 size={18} /></span><span className="text-sm font-semibold tracking-tight">Skill Gap Analyzer</span></Link>
          <div className="flex items-center gap-4"><Link href="/dashboard" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-800 sm:block">Workspace</Link>{profile?.role === 'admin' && <Link href="/admin" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-800 sm:block">Research</Link>}<form action={signOut}><button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700" type="submit"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button></form></div>
        </nav>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="motion-rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-teal-900 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-9">
          <div aria-hidden="true" className="motion-glow absolute -right-16 -top-24 size-72 rounded-full bg-indigo-400/20 blur-3xl" />
          <div aria-hidden="true" className="motion-float absolute bottom-[-5rem] right-1/3 size-48 rounded-full bg-teal-300/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div><p className="flex items-center gap-2 text-sm font-semibold text-teal-200"><Sparkles size={16} />Your student workspace</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome back, {displayName}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100">Every attempt is a step forward. Review your progress, explore your strengths, and decide what to learn next.</p></div>
            {profile?.consent_given && <Link href={hasSurvey ? '/assessment/setup' : '/survey'} prefetch className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 shadow-lg shadow-indigo-950/20 transition hover:-translate-y-0.5 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-900"><Sparkles size={17} />{hasSurvey ? 'Start a new assessment' : 'Complete learning survey'}<ArrowRight size={16} /></Link>}
          </div>
        </div>
        {profile?.consent_given ? (
          <div className="motion-stagger mt-5 grid gap-4 sm:grid-cols-2">
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Assessments completed</span><span className="grid size-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><BookOpenCheck size={19} /></span></div><p className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">{assessments.length}</p><p className="mt-1 text-xs text-slate-500">Completed assessment attempts</p></article>
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">Latest score</span><span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700"><BarChart3 size={19} /></span></div><p className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">{latest?.score ?? '—'}{latest && <span className="ml-1 text-base font-medium text-slate-400">/ {latest.question_limit}</span>}</p><p className="mt-1 text-xs text-slate-500">{latest ? 'Most recent completed assessment' : 'Complete the assessment to see your score'}</p></article>
          </div>
        ) : <p className="mt-8 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Review and accept the research consent notice to continue.</p>}
        {profile?.consent_given && (
          <>
            <section className="motion-rise mt-10">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Assessment archive</p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight">Your completed papers</h2>
                  <p className="mt-1 text-sm text-slate-500">Open any attempt to review each question, your answers, and the correct answers.</p>
                </div>
                <span className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 shadow-sm">{assessments.length} {assessments.length === 1 ? 'paper' : 'papers'}</span>
              </div>
              {assessments.length ? (
                <div className="motion-stagger mt-4 space-y-3">
                  {assessments.map((assessment, index) => (
                    <article key={assessment.id} className="motion-rise hover-lift flex flex-col gap-4 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">Assessment {assessments.length - index}</h3>
                          {index === 0 && <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-800">Latest</span>}
                          <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{assessment.attempt_type}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-500">{formatAssessmentDate(assessment.completed_at)} · Score {assessment.score ?? '—'}/{assessment.question_limit}</p>
                      </div>
                      <Link href={`/results/${assessment.id}`} prefetch={index === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50">
                        Review paper <ArrowRight size={15} />
                      </Link>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 border border-slate-200 bg-white p-5 text-sm text-slate-600">Your completed assessment papers will appear here.</p>
              )}
            </section>

            <section className="motion-rise mt-10">
              <div className="border-b border-slate-200/80 pb-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-teal-800"><BookOpen size={15} />Personalized learning</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">Courses to strengthen your skills</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  Recommendations use your latest completed paper and prioritize its lower-scoring categories. Coursera links and current pricing are shown by the provider.
                </p>
                {latest && <p className="mt-2 text-xs font-medium text-indigo-700">Based on your latest completed paper: <Link href={`/results/${latest.id}`} className="underline underline-offset-2 hover:text-indigo-950">Assessment {assessments.length}</Link> · {latest.attempt_type} · {formatAssessmentDate(latest.completed_at)}</p>}
                <p className="mt-1 text-xs text-slate-500">Course completion is not tracked because these external courses are not connected to this account.</p>
              </div>
              {courseRecommendations.length ? (
                <div className="motion-stagger mt-4 grid gap-4 lg:grid-cols-3">
                  {courseRecommendations.map((course) => (
                    <article key={`${course.category}-${course.title}`} className="motion-rise hover-lift flex min-h-64 flex-col rounded-2xl border border-white border-t-4 border-t-amber-500 bg-white/95 p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-teal-800">{course.category}</span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold leading-6">{course.title}</h3>
                      <p className="mt-1 text-sm text-slate-500">{course.provider}</p>
                      <p className="mt-3 text-sm leading-6 text-slate-700">{course.why}</p>
                      <p className="mt-2 text-xs text-slate-500">{course.duration} · {course.difficulty} · {course.price}</p>
                      <a href={course.url} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold text-teal-800 hover:text-teal-950">
                        Open course on Coursera <ExternalLink size={14} />
                      </a>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 border border-slate-200 bg-white p-5 text-sm text-slate-600">
                  {latest ? 'Course suggestions are unavailable because category scores were not saved for your latest assessment.' : 'Complete an assessment to get course suggestions based on your skill profile.'}
                </p>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  )
}