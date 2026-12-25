import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import ResultsDashboard, { type CategoryResult } from '@/components/ResultsDashboard'
import { getCourseRecommendations } from '@/lib/course-recommendations'

type AssessmentResult = {
  id: string
  status: string
  score: number | null
  question_limit: number
  category_scores: Record<string, { correct: number; total: number }>
  attempt_type: 'practice' | 'formal'
}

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
  const { data, error } = await db.from('assessments').select('id, status, score, question_limit, category_scores, attempt_type')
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
    />
  )
}