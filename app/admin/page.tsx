import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import { mean as statisticalMean, median as statisticalMedian } from '@/lib/statistics'
import { approveFormalQuestionBank } from '@/app/actions/question-bank'

type ProfileRow = { id: string }
type GroupRow = { user_id: string; group_type: 'Group A' | 'Group B' }
type AssessmentRow = { id: string; user_id: string; score: number | null; status: string; question_limit: number; attempt_type: string; is_primary_research_attempt: boolean }
type InstrumentRow = { version: string; title: string; bank_type: 'formal' | 'practice'; status: 'draft' | 'active' | 'archived'; review_status: 'pending' | 'expert_reviewed' | 'pilot_tested'; created_at: string; approved_at: string | null }
type QuestionMetadata = { instrument_version: string; difficulty: string | null; status: string }

const disclaimer = 'This is a cross-sectional comparative study. Differences may be associated with prior knowledge, motivation, or other factors. No causal claims are made.'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') redirect('/dashboard')

  const db = dynamicSupabase(createAdminClient() as never)
  const [profilesResult, groupsResult, assessmentsResult, instrumentsResult, questionMetadataResult] = await Promise.all([
    db.from('profiles').select('id').eq('role', 'student'),
    db.from('research_groups').select('user_id, group_type'),
    db.from('assessments').select('id, user_id, score, status, question_limit, attempt_type, is_primary_research_attempt').eq('status', 'completed').order('completed_at', { ascending: false }),
    db.from('assessment_instruments').select('version, title, bank_type, status, review_status, created_at, approved_at').order('created_at', { ascending: false }),
    db.from('mcq_questions').select('instrument_version, difficulty, status'),
  ])
  throwOnError(profilesResult.error)
  throwOnError(groupsResult.error)
  throwOnError(assessmentsResult.error)
  throwOnError(instrumentsResult.error)
  throwOnError(questionMetadataResult.error)

  const profiles = (profilesResult.data ?? []) as ProfileRow[]
  const groups = (groupsResult.data ?? []) as GroupRow[]
  const assessments = (assessmentsResult.data ?? []) as AssessmentRow[]
  const instruments = (instrumentsResult.data ?? []) as InstrumentRow[]
  const questionMetadata = (questionMetadataResult.data ?? []) as QuestionMetadata[]
  const difficultyByVersion = new Map<string, Map<string, number>>()
  for (const question of questionMetadata) {
    if (!question.difficulty) continue
    const counts = difficultyByVersion.get(question.instrument_version) ?? new Map<string, number>()
    counts.set(question.difficulty, (counts.get(question.difficulty) ?? 0) + 1)
    difficultyByVersion.set(question.instrument_version, counts)
  }
  const studentIds = new Set(profiles.map((profile) => profile.id))
  const studentGroups = groups.filter((group) => studentIds.has(group.user_id))
  const bestFormalByStudent = new Map<string, AssessmentRow>()
  for (const assessment of assessments) {
    if (
      !studentIds.has(assessment.user_id)
      || assessment.attempt_type !== 'formal'
      || assessment.score === null
      || !Number.isFinite(assessment.score)
      || assessment.question_limit <= 0
    ) continue
    const percentage = assessment.score / assessment.question_limit
    const existing = bestFormalByStudent.get(assessment.user_id)
    const existingPercentage = existing?.score != null
      ? existing.score / existing.question_limit
      : -1
    if (!existing || percentage > existingPercentage) bestFormalByStudent.set(assessment.user_id, assessment)
  }
  const studentAssessments = [...bestFormalByStudent.values()]
  const scores = studentAssessments.map((assessment) =>
    (assessment.score! / assessment.question_limit) * 50,
  )
  const groupMap = new Map(studentGroups.map((group) => [group.user_id, group.group_type]))
  const groupScores = new Map<'Group A' | 'Group B', number[]>([['Group A', []], ['Group B', []]])
  const countedGroupParticipants = new Set<string>()
  for (const assessment of studentAssessments) {
    const type = groupMap.get(assessment.user_id)
    if (type && assessment.score !== null && !countedGroupParticipants.has(assessment.user_id)) {
      groupScores.get(type)?.push((assessment.score / assessment.question_limit) * 50)
      countedGroupParticipants.add(assessment.user_id)
    }
  }
  const completedParticipants = new Set(studentAssessments.map((assessment) => assessment.user_id)).size
  const metrics = [
    { label: 'Registered participants', value: profiles.length },
    { label: 'Completed participants', value: completedParticipants },
    { label: 'Completed assessments', value: scores.length },
    { label: 'Mean score (/50 equivalent)', value: statisticalMean(scores)?.toFixed(2) ?? 'N/A' },
    { label: 'Median score (/50 equivalent)', value: statisticalMedian(scores)?.toFixed(2) ?? 'N/A' },
    { label: 'Highest score (/50 equivalent)', value: scores.length ? Math.max(...scores).toFixed(2) : 'N/A' },
  ]

  return (
    <main className="app-canvas min-h-screen px-5 py-8 text-slate-950 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-indigo-800"><ArrowLeft size={16} />Workspace</Link>
        <header className="motion-rise mt-7 flex flex-wrap items-end justify-between gap-5 border-b border-slate-200/80 pb-6">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-indigo-700"><Users size={15} />Research overview</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Study data</h1>
          </div>
          <a href="/admin/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"><Download size={16} />Download CSV</a>
        </header>

        <section className="motion-stagger mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => <article key={metric.label} className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{metric.label}</p><p className="mt-2 text-3xl font-semibold tracking-tight text-indigo-950">{metric.value}</p></article>)}
        </section>

        <section className="motion-rise mt-7 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-lg font-semibold">Assessment instruments</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">Answer keys and rationales remain server-side. Difficulty counts are shown here for administrators only.</p>
          </div>
          {instruments.length ? (
            <div className="mt-4 space-y-3">
              {instruments.map((instrument) => {
                const difficulties = difficultyByVersion.get(instrument.version)
                const hasDifficultyData = Boolean(
                  difficulties && [...difficulties.values()].some((count) => count > 0),
                )
                return (
                  <article key={instrument.version} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-900">{instrument.title}</h3>
                        <p className="mt-1 text-xs text-slate-500">{instrument.version} · {instrument.bank_type} · {instrument.review_status.replace('_', ' ')}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${instrument.status === 'active' ? 'bg-emerald-50 text-emerald-800' : instrument.status === 'draft' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>{instrument.status}</span>
                    </div>
                    {hasDifficultyData
                      ? <div className="mt-4 flex flex-wrap gap-2" aria-label={`Difficulty counts for ${instrument.version}`}>
                          {(['easy', 'medium', 'difficult'] as const).map((difficulty) => (
                            <span key={difficulty} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${difficulty === 'easy' ? 'bg-emerald-50 text-emerald-800' : difficulty === 'medium' ? 'bg-amber-50 text-amber-900' : 'bg-rose-50 text-rose-800'}`}>
                              {difficulty}: {difficulties?.get(difficulty) ?? 0}
                            </span>
                          ))}
                        </div>
                      : <p className="mt-4 text-xs text-slate-500">Difficulty estimates have not been assigned.</p>}
                    {instrument.bank_type === 'formal' && instrument.status === 'draft' && instrument.review_status === 'pending' && (
                      <form action={approveFormalQuestionBank} className="mt-4 border-t border-slate-100 pt-4">
                        <input type="hidden" name="version" value={instrument.version} />
                        <label className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                          <input className="mt-1" type="checkbox" name="academic_approval" value="confirmed" required />
                          I confirm academic approval and expert review are complete.
                        </label>
                        <button type="submit" className="mt-3 min-h-10 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800">
                          Activate formal instrument
                        </button>
                        <p className="mt-2 text-xs leading-5 text-slate-500">Activation applies only to future attempts; existing assessment records and their instrument versions are retained.</p>
                      </form>
                    )}
                    {instrument.approved_at && <p className="mt-3 text-xs text-slate-500">Approved {new Date(instrument.approved_at).toLocaleDateString()}</p>}
                  </article>
                )
              })}
            </div>
          ) : <p className="mt-4 text-sm text-slate-600">No assessment instruments are registered yet. Apply the additive question-bank migration, then seed the private draft bank.</p>}
        </section>

        <section className="motion-rise mt-7 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold">Platform-use comparison</h2>
          <p className="mt-1 text-sm text-slate-500">Completed assessment scores grouped by survey response.</p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-3 pr-4 font-medium">Research group</th><th className="py-3 pr-4 font-medium">Participants</th><th className="py-3 font-medium">Mean score / 50 equivalent</th></tr></thead>
              <tbody>
                {(['Group A', 'Group B'] as const).map((type) => <tr key={type} className="border-b border-slate-100 last:border-0"><th className="py-4 pr-4 font-semibold">{type} <span className="font-normal text-slate-500">{type === 'Group A' ? 'Users' : 'Non-users'}</span></th><td className="py-4 pr-4">{studentGroups.filter((group) => group.group_type === type).length}</td><td className="py-4 font-semibold">{groupScores.get(type)?.length ? statisticalMean(groupScores.get(type)!)?.toFixed(2) ?? 'N/A' : 'N/A'}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-7 border-l-2 border-amber-700 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">{disclaimer}</p>
      </div>
    </main>
  )
}