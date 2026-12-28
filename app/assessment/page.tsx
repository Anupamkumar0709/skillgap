import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import Questionnaire, { type AssessmentQuestion } from '@/components/Questionnaire'
import { COMPETENCIES, createOptionOrder, getOptionOrder, type OptionLetter } from '@/lib/assessment-question-bank.mjs'

type AssessmentRecord = {
  id: string
  status: string
  question_limit: number
  question_ids: string[]
  option_orders: Record<string, OptionLetter[]> | null
  learning_platform_used: boolean | null
  learning_platform_name: string | null
  learning_platform_help: string | null
}
type ResponseRecord = { question_id: string; selected_option: string }
type InstrumentRecord = { version: string; bank_type: 'formal' | 'practice'; status: string; review_status: string }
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
  const [profileResult, surveyResult, instrumentResult] = await Promise.all([
    supabase.from('profiles').select('consent_given').eq('id', user.id).maybeSingle(),
    db.from('survey_responses').select('id').eq('user_id', user.id).maybeSingle(),
    adminDb.from('assessment_instruments')
      .select('version, bank_type, status, review_status')
      .eq('bank_type', attemptType)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(10),
  ])
  throwOnError(profileResult.error)
  throwOnError(surveyResult.error)
  throwOnError(instrumentResult.error)
  const profile = profileResult.data
  if (!profile?.consent_given) redirect('/dashboard')
  const survey = surveyResult.data
  if (!survey) redirect('/survey')

  const instruments = (instrumentResult.data ?? []) as InstrumentRecord[]
  const instrument = instruments.find((candidate) =>
    attemptType === 'practice' || candidate.review_status === 'expert_reviewed',
  )
  if (!instrument) {
    return (
      <main className="app-canvas min-h-screen px-5 py-12 text-slate-950 sm:px-8">
        <section className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-white p-6 shadow-lg shadow-amber-950/5 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Assessment unavailable</p>
          <h1 className="mt-2 text-2xl font-semibold">
            {attemptType === 'formal' ? 'Formal instrument awaiting academic approval' : 'Practice question set is not configured'}
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {attemptType === 'formal'
              ? 'The revised P102 question bank is a draft. Formal assessments will be available after the administrator records academic review.'
              : 'A separate active practice question set is not available yet.'}
          </p>
          <a href="/assessment/setup" className="mt-5 inline-flex rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white">Return to assessment setup</a>
        </section>
      </main>
    )
  }

  const { data: questionData, error: questionError } = await adminDb.from('mcq_questions')
    .select('id, category, question_text, option_a, option_b, option_c, option_d')
    .eq('instrument_version', instrument.version)
    .eq('bank_type', attemptType)
    .eq('status', 'active')
    .order('question_number').order('id')
  throwOnError(questionError)
  const allQuestions = (questionData ?? []) as AssessmentQuestion[]
  const categoryCounts = new Map<string, number>()
  for (const question of allQuestions) categoryCounts.set(question.category, (categoryCounts.get(question.category) ?? 0) + 1)
  if (allQuestions.length !== 50 || categoryCounts.size !== COMPETENCIES.length || [...categoryCounts.values()].some((count) => count !== 10)) {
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
    .select('id, status, question_limit, question_ids, option_orders, learning_platform_used, learning_platform_name, learning_platform_help')
    .eq('user_id', user.id).eq('status', 'in_progress').eq('question_limit', questionLimit).eq('attempt_type', attemptType)
    .eq('instrument_version', instrument.version)
    .order('started_at', { ascending: false }).limit(1).maybeSingle()
  throwOnError(existingError)

  let assessment = existingData as AssessmentRecord | null
  const questionMap = new Map(allQuestions.map((question) => [question.id, question]))
  const validExistingIds = assessment?.question_ids?.length === questionLimit &&
    new Set(assessment.question_ids).size === questionLimit &&
    assessment.question_ids.every((id) => questionMap.has(id))

  if (!assessment || !validExistingIds) {
    const perCategory = questionLimit === 10 ? 2 : questionLimit === 20 ? 4 : 10
    const selectedIds = shuffle([...categoryCounts.keys()].flatMap((category) =>
      shuffle(allQuestions.filter((question) => question.category === category))
        .slice(0, perCategory)
        .map((question) => question.id),
    ))
    const optionOrders = Object.fromEntries(selectedIds.map((id) => [id, createOptionOrder()]))
    const { data, error } = await adminDb.from('assessments').insert({
      user_id: user.id,
      status: 'in_progress',
      question_limit: questionLimit,
      question_ids: selectedIds,
      option_orders: optionOrders,
      attempt_type: attemptType,
      instrument_version: instrument.version,
      is_primary_research_attempt: false,
    }).select('id, status, question_limit, question_ids, option_orders, learning_platform_used, learning_platform_name, learning_platform_help').single()
    throwOnError(error)
    assessment = data as AssessmentRecord
  }

  const optionOrders = assessment.option_orders ?? {}
  const questions = assessment.question_ids.map((id) => {
    const question = questionMap.get(id)
    if (!question) throw new Error(`Question ${id} is unavailable in instrument ${instrument.version}.`)
    const order = getOptionOrder(optionOrders, id)
    const sourceOptions: Record<OptionLetter, string> = {
      A: question.option_a,
      B: question.option_b,
      C: question.option_c,
      D: question.option_d,
    }
    return {
      ...question,
      option_a: sourceOptions[order[0]],
      option_b: sourceOptions[order[1]],
      option_c: sourceOptions[order[2]],
      option_d: sourceOptions[order[3]],
    }
  })
  const { data: responseData, error: responseError } = await db.from('mcq_responses')
    .select('question_id, selected_option').eq('assessment_id', assessment.id)
  throwOnError(responseError)

  return (
    <main className="app-canvas min-h-screen px-5 py-8 text-slate-950 sm:px-8 sm:py-10">
      <Questionnaire
        assessmentId={assessment.id}
        questions={questions}
        initialResponses={(responseData ?? []) as ResponseRecord[]}
        attemptType={attemptType}
        initialLearningContext={attemptType === 'formal' ? {
          usedPlatform: assessment.learning_platform_used,
          platformName: assessment.learning_platform_name ?? '',
          learningHelp: assessment.learning_platform_help ?? '',
        } : null}
      />
    </main>
  )
}