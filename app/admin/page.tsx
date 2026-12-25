import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import { mean as statisticalMean, median as statisticalMedian } from '@/lib/statistics'

type ProfileRow = { id: string }
type GroupRow = { user_id: string; group_type: 'Group A' | 'Group B' }
type AssessmentRow = { id: string; user_id: string; score: number | null; status: string; question_limit: number; attempt_type: string; is_primary_research_attempt: boolean }

const disclaimer = 'This is a cross-sectional comparative study. Differences may be associated with prior knowledge, motivation, or other factors. No causal claims are made.'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') redirect('/dashboard')

  const db = dynamicSupabase(createAdminClient() as never)
  const [profilesResult, groupsResult, assessmentsResult] = await Promise.all([
    db.from('profiles').select('id').eq('role', 'student'),
    db.from('research_groups').select('user_id, group_type'),
    db.from('assessments').select('id, user_id, score, status, question_limit, attempt_type, is_primary_research_attempt').eq('status', 'completed').order('completed_at', { ascending: false }),
  ])
  throwOnError(profilesResult.error)
  throwOnError(groupsResult.error)
  throwOnError(assessmentsResult.error)

  const profiles = (profilesResult.data ?? []) as ProfileRow[]
  const groups = (groupsResult.data ?? []) as GroupRow[]
  const assessments = (assessmentsResult.data ?? []) as AssessmentRow[]
  const studentIds = new Set(profiles.map((profile) => profile.id))
  const studentGroups = groups.filter((group) => studentIds.has(group.user_id))
  const studentAssessments = assessments.filter((assessment) =>
    studentIds.has(assessment.user_id)
    && assessment.attempt_type === 'formal'
    && assessment.is_primary_research_attempt,
  )
  const scores = studentAssessments
    .filter((assessment) => assessment.score !== null && Number.isFinite(assessment.score))
    .map((assessment) => (assessment.score! / assessment.question_limit) * 50)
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