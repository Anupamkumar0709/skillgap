import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import ResultsDashboard, { type CategoryResult } from '@/components/ResultsDashboard'
import { getCourseRecommendations } from '@/lib/course-recommendations'

type AssessmentResult = {
  id: string
  status: string
  score: number | null
  question_limit: number
  question_ids: string[]
  category_scores: Record<string, { correct: number; total: number }>
  attempt_type: 'practice' | 'formal'
}

type AssessmentResponse = {
  question_id: string
  selected_option: 'A' | 'B' | 'C' | 'D'
  is_correct: boolean
}

type ReviewQuestion = {
  id: string
  category: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option: 'A' | 'B' | 'C' | 'D'
  selected_option: 'A' | 'B' | 'C' | 'D'
  is_correct: boolean
}

type MCQQuestion = Omit<ReviewQuestion, 'selected_option' | 'is_correct'>

export type BenchmarkData = {
  participant_count: number
  average_percentage: number | null
  highest_percentage: number | null
  your_rank: number | null
  your_percentile: number | null
  top_candidates: { anonymous_id: string; percentage: number }[]
}

export default async function ResultsPage({ params }: PageProps<'/results/[assessmentId]'>) {
  const { assessmentId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const db = dynamicSupabase(supabase)
  const { data, error } = await db.from('assessments')
    .select('id, status, score, question_limit, question_ids, category_scores, attempt_type')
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

  const { data: responseData, error: responseError } = await db.from('mcq_responses')
    .select('question_id, selected_option, is_correct')
    .eq('assessment_id', assessmentId)
    .eq('user_id', user.id)
  throwOnError(responseError)
  const responses = (responseData ?? []) as AssessmentResponse[]

  let reviewQuestions: ReviewQuestion[] = []
  if (assessment.question_ids?.length && responses.length) {
    const questionDb = dynamicSupabase(createAdminClient() as never)
    const { data: questionData, error: questionError } = await questionDb.from('mcq_questions')
      .select('id, category, question_text, option_a, option_b, option_c, option_d, correct_option')
      .in('id', assessment.question_ids)
    throwOnError(questionError)
    const questionMap = new Map(((questionData ?? []) as MCQQuestion[]).map((question) => [question.id, question]))
    const responseMap = new Map(responses.map((response) => [response.question_id, response]))
    reviewQuestions = assessment.question_ids.flatMap((questionId) => {
      const question = questionMap.get(questionId)
      const response = responseMap.get(questionId)
      return question && response ? [{ ...question, ...response, id: question.id }] : []
    })
  }

  let benchmark: BenchmarkData | null = null
  if (assessment.attempt_type === 'formal') {
    const benchmarkResult = await db.rpc('get_assessment_benchmark', { assessment_id_input: assessmentId })
    if (!benchmarkResult.error && benchmarkResult.data) {
      benchmark = benchmarkResult.data as BenchmarkData
    }
  }

  const recommendations = getCourseRecommendations(categories)

  return (
    <ResultsDashboard
      score={assessment.score}
      questionLimit={assessment.question_limit}
      categories={categories}
      benchmark={benchmark}
      recommendations={recommendations}
      attemptType={assessment.attempt_type}
      reviewQuestions={reviewQuestions}
    />
  )
}