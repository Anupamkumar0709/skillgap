import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import ResultsDashboard, { type CategoryResult, type ReviewQuestion } from '@/components/ResultsDashboard'
import { getCourseRecommendations } from '@/lib/course-recommendations'
import { getReferenceCohortBenchmark, type ReferenceCohortRecord } from '@/lib/reference-cohort'
import { displayOptionForSource, getOptionOrder, type OptionLetter } from '@/lib/assessment-question-bank.mjs'

type AssessmentResult = {
  id: string
  status: string
  score: number | null
  question_limit: number
  question_ids: string[]
  option_orders: Record<string, OptionLetter[]> | null
  completed_at: string | null
  category_scores: Record<string, { correct: number; total: number }>
  attempt_type: 'practice' | 'formal'
  learning_platform_used: boolean | null
}

type AssessmentResponse = {
  question_id: string
  selected_option: 'A' | 'B' | 'C' | 'D'
  is_correct: boolean
}

type MCQQuestion = Omit<ReviewQuestion, 'selected_option' | 'is_correct'>

export default async function ResultsPage({ params }: PageProps<'/results/[assessmentId]'>) {
  const { assessmentId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const { data, error } = await db.from('assessments')
    .select('id, status, score, question_limit, question_ids, option_orders, category_scores, attempt_type, completed_at, learning_platform_used')
    .eq('id', assessmentId).eq('user_id', user.id).maybeSingle()
  throwOnError(error)
  const assessment = data as AssessmentResult | null
  if (!assessment || assessment.status !== 'completed' || assessment.score === null) notFound()

  const categories = Object.entries(assessment.category_scores ?? {}).map(([category, result]) => ({
    category,
    correct: Number(result.correct),
    total: Number(result.total),
    percentage: result.total ? Math.round((result.correct / result.total) * 100) : 0,
  })) satisfies CategoryResult[]

  const adminDb = dynamicSupabase(createAdminClient() as never)
  const [responseResult, questionResult, referenceRecordsResult] = await Promise.all([
    db.from('mcq_responses')
      .select('question_id, selected_option, is_correct')
      .eq('assessment_id', assessmentId)
      .eq('user_id', user.id),
    assessment.question_ids?.length
      ? adminDb.from('mcq_questions')
        .select('id, category, question_text, option_a, option_b, option_c, option_d, correct_option, rationale')
        .in('id', assessment.question_ids)
      : Promise.resolve({ data: [] as MCQQuestion[], error: null }),
    assessment.attempt_type === 'formal'
      ? adminDb.from('p102_reference_records').select('participant_id, correct_score, platform')
      : Promise.resolve({ data: [] as ReferenceCohortRecord[], error: null }),
  ])
  throwOnError(responseResult.error)
  throwOnError(questionResult.error)
  throwOnError(referenceRecordsResult.error)

  const responses = (responseResult.data ?? []) as AssessmentResponse[]
  let reviewQuestions: ReviewQuestion[] = []
  if (assessment.question_ids?.length && responses.length) {
    const questionMap = new Map(((questionResult.data ?? []) as MCQQuestion[]).map((question) => [question.id, question]))
    const responseMap = new Map(responses.map((response) => [response.question_id, response]))
    reviewQuestions = assessment.question_ids.flatMap((questionId) => {
      const question = questionMap.get(questionId)
      const response = responseMap.get(questionId)
      if (!question || !response) return []
      const order = getOptionOrder(assessment.option_orders, question.id)
      const sourceOptions: Record<OptionLetter, string> = {
        A: question.option_a,
        B: question.option_b,
        C: question.option_c,
        D: question.option_d,
      }
      return [{
        ...question,
        option_a: sourceOptions[order[0]],
        option_b: sourceOptions[order[1]],
        option_c: sourceOptions[order[2]],
        option_d: sourceOptions[order[3]],
        correct_option: displayOptionForSource(question.correct_option, order),
        ...response,
        id: question.id,
      }]
    })
  }

  const recommendations = getCourseRecommendations(categories)
  const referenceRecords = (referenceRecordsResult.data ?? []) as ReferenceCohortRecord[]
  const referenceBenchmark = assessment.attempt_type === 'formal'
    ? getReferenceCohortBenchmark(referenceRecords, assessment.score, assessment.question_limit)
    : null

  return (
    <ResultsDashboard
      score={assessment.score}
      questionLimit={assessment.question_limit}
      categories={categories}
      referenceBenchmark={referenceBenchmark}
      recommendations={recommendations}
      attemptType={assessment.attempt_type}
      reviewQuestions={reviewQuestions}
    />
  )
}