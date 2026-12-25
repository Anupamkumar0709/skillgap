import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import Questionnaire, { type AssessmentQuestion } from '@/components/Questionnaire'

type AssessmentRecord = {
  id: string
  status: string
  question_limit: number
  question_ids: string[]
}
type ResponseRecord = { question_id: string; selected_option: string }
type SearchParams = { limit?: string | string[]; attempt_type?: string | string[] }

function shuffle<T>(values: T[]) {
  const shuffled = [...values]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

export default async function AssessmentPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { limit: rawLimit, attempt_type: rawAttemptType } = await searchParams
  const questionLimit = Number(Array.isArray(rawLimit) ? rawLimit[0] : rawLimit)
  const attemptTypeParam = Array.isArray(rawAttemptType) ? rawAttemptType[0] : rawAttemptType
  const attemptType = attemptTypeParam === 'practice' ? 'practice' : 'formal'
  if (![10, 20, 50].includes(questionLimit)) redirect('/assessment/setup')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const adminDb = dynamicSupabase(createAdminClient() as never)
  const [profileResult, surveyResult, questionResult] = await Promise.all([
    supabase.from('profiles').select('consent_given').eq('id', user.id).maybeSingle(),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
    adminDb.from('mcq_questions')
      .select('id, category, question_text, option_a, option_b, option_c, option_d')
      .order('category').order('id'),
  ])
  throwOnError(profileResult.error)
  throwOnError(surveyResult.error)
  throwOnError(questionResult.error)
  const profile = profileResult.data
  if (!profile?.consent_given) redirect('/dashboard')
  const survey = surveyResult.data
  if (!survey) redirect('/survey')

  const questionData = questionResult.data
  const allQuestions = (questionData ?? []) as AssessmentQuestion[]
  const categoryCounts = new Map<string, number>()
  for (const question of allQuestions) categoryCounts.set(question.category, (categoryCounts.get(question.category) ?? 0) + 1)
  if (allQuestions.length !== 50 || categoryCounts.size !== 5 || [...categoryCounts.values()].some((count) => count !== 10)) {
    return (
      <main className="app-canvas min-h-screen px-5 py-12 text-slate-950 sm:px-8">
        <section className="motion-rise mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-white p-6 shadow-lg shadow-amber-950/5 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Assessment unavailable</p>
          <h1 className="mt-2 text-2xl font-semibold">Question set is not configured</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">The research question set must contain 50 questions across five categories. Please contact the study administrator.</p>
        </section>
      </main>
    )
  }

  const { data: existingData, error: existingError } = await db.from('assessments')
    .select('id, status, question_limit, question_ids')
    .eq('user_id', user.id).eq('status', 'in_progress').eq('question_limit', questionLimit).eq('attempt_type', attemptType)
    .order('started_at', { ascending: false }).limit(1).maybeSingle()
  throwOnError(existingError)

  let assessment = existingData as AssessmentRecord | null
  const questionMap = new Map(allQuestions.map((question) => [question.id, question]))
  const validExistingIds = assessment?.question_ids?.length === questionLimit &&
    new Set(assessment.question_ids).size === questionLimit &&
    assessment.question_ids.every((id) => questionMap.has(id))

  if (!assessment || !validExistingIds) {
    const perCategory = questionLimit === 10 ? 2 : questionLimit === 20 ? 4 : 10
    const selectedIds = [...categoryCounts.keys()].flatMap((category) =>
      shuffle(allQuestions.filter((question) => question.category === category))
        .slice(0, perCategory)
        .map((question) => question.id),
    )
    const { data, error } = await adminDb.from('assessments').insert({
      user_id: user.id,
      status: 'in_progress',
      question_limit: questionLimit,
      question_ids: selectedIds,
      attempt_type: attemptType,
      instrument_version: 'P102-MCQ-2026-01',
      is_primary_research_attempt: false,
    }).select('id, status, question_limit, question_ids').single()
    throwOnError(error)
    assessment = data as AssessmentRecord
  }

  const questions = assessment.question_ids.map((id) => questionMap.get(id)!)
  const { data: responseData, error: responseError } = await db.from('mcq_responses')
    .select('question_id, selected_option').eq('assessment_id', assessment.id)
  throwOnError(responseError)

  return (
    <main className="app-canvas min-h-screen px-5 py-8 text-slate-950 sm:px-8 sm:py-10">
      <Questionnaire assessmentId={assessment.id} questions={questions} initialResponses={(responseData ?? []) as ResponseRecord[]} />
    </main>
  )
}