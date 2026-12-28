import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'
import ResultsDashboard, { type CategoryResult, type ReviewQuestion } from '@/components/ResultsDashboard'
import { getCourseRecommendations } from '@/lib/course-recommendations'
import { getReferenceCohortBenchmark } from '@/lib/reference-cohort'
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

type BenchmarkAssessment = {
  id: string
  user_id: string
  score: number | null
  question_limit: number
  completed_at: string | null
  learning_platform_used: boolean | null
}

type BenchmarkProfile = {
  id: string
  pseudonymous_participant_code: string | null
}

type RankedParticipant = {
  id: string
  anonymous_id: string
  percentage: number
  completed_at: string | null
  learning_platform_used: boolean | null
}

type AssessmentResponse = {
  question_id: string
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
  top_candidates: { anonymous_id: string; percentage: number; rank: number }[]
  platform_users_count: number
  platform_non_users_count: number
  platform_users_average: number | null
  platform_non_users_average: number | null
  platform_users_best: number | null
  platform_non_users_best: number | null
}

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
  const [responseResult, questionResult, profilesResult, assessmentsResult] = await Promise.all([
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
      ? adminDb.from('profiles').select('id, pseudonymous_participant_code').eq('role', 'student')
      : Promise.resolve({ data: [] as BenchmarkProfile[], error: null }),
    assessment.attempt_type === 'formal'
      ? adminDb.from('assessments')
        .select('id, user_id, score, question_limit, completed_at, learning_platform_used')
        .eq('status', 'completed')
        .eq('attempt_type', 'formal')
      : Promise.resolve({ data: [] as BenchmarkAssessment[], error: null }),
  ])
  throwOnError(responseResult.error)
  throwOnError(questionResult.error)
  throwOnError(profilesResult.error)
  throwOnError(assessmentsResult.error)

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

  let benchmark: BenchmarkData | null = null
  if (assessment.attempt_type === 'formal') {
    const profiles = (profilesResult.data ?? []) as BenchmarkProfile[]
    const studentIds = new Set(profiles.map((profile) => profile.id))
    const bestAttemptByStudent = new Map<string, BenchmarkAssessment>()
    for (const attempt of (assessmentsResult.data ?? []) as BenchmarkAssessment[]) {
      if (
        !studentIds.has(attempt.user_id)
        || attempt.score === null
        || !Number.isFinite(attempt.score)
        || attempt.question_limit <= 0
      ) continue
      const percentage = (attempt.score / attempt.question_limit) * 100
      const existing = bestAttemptByStudent.get(attempt.user_id)
      const existingPercentage = existing ? (existing.score ?? 0) / existing.question_limit * 100 : -1
      if (!existing || percentage > existingPercentage) bestAttemptByStudent.set(attempt.user_id, attempt)
    }
    if (studentIds.has(user.id)) {
      const current = bestAttemptByStudent.get(user.id)
      const currentPercentage = (assessment.score ?? 0) / assessment.question_limit * 100
      const existingPercentage = current ? (current.score ?? 0) / current.question_limit * 100 : -1
      if (!current || currentPercentage >= existingPercentage) {
        bestAttemptByStudent.set(user.id, {
          id: assessment.id,
          user_id: user.id,
          score: assessment.score,
          question_limit: assessment.question_limit,
          completed_at: assessment.completed_at,
          learning_platform_used: assessment.learning_platform_used,
        })
      }
    }
    const participants: RankedParticipant[] = []
    for (const profile of profiles) {
      const attempt = bestAttemptByStudent.get(profile.id)
      if (!attempt || attempt.score === null) continue
      participants.push({
        id: profile.id,
        anonymous_id: profile.pseudonymous_participant_code?.trim()
          || `Participant-${profile.id.slice(0, 6).toUpperCase()}`,
        percentage: (attempt.score / attempt.question_limit) * 100,
        completed_at: attempt.completed_at,
        learning_platform_used: attempt.learning_platform_used,
      })
    }

    participants.sort((a, b) =>
      b.percentage - a.percentage
      || (a.completed_at ?? '').localeCompare(b.completed_at ?? '')
      || a.id.localeCompare(b.id),
    )

    const yourParticipant = participants.find((participant) => participant.id === user.id)
    if (yourParticipant && participants.length) {
      const lowerScores = participants.filter((participant) => participant.percentage < yourParticipant.percentage).length
      const tiedScores = participants.filter((participant) => participant.percentage === yourParticipant.percentage).length
      const higherScores = participants.filter((participant) => participant.percentage > yourParticipant.percentage).length
      const rank = higherScores + 1
      const percentile = participants.length === 1
        ? 100
        : ((lowerScores + (tiedScores - 1) / 2) / (participants.length - 1)) * 100
      const topCandidates = participants.slice(0, 5).map((participant) => ({
        anonymous_id: participant.anonymous_id,
        percentage: Math.round(participant.percentage * 10) / 10,
        rank: participants.filter((candidate) => candidate.percentage > participant.percentage).length + 1,
      }))
      const platformUsers = participants.filter((participant) => participant.learning_platform_used === true)
      const platformNonUsers = participants.filter((participant) => participant.learning_platform_used === false)
      const averageFor = (group: RankedParticipant[]) => group.length
        ? Math.round((group.reduce((total, participant) => total + participant.percentage, 0) / group.length) * 10) / 10
        : null
      const highestFor = (group: RankedParticipant[]) => group.length
        ? Math.round(Math.max(...group.map((participant) => participant.percentage)) * 10) / 10
        : null
      benchmark = {
        participant_count: participants.length,
        average_percentage: Math.round(
          (participants.reduce((total, participant) => total + participant.percentage, 0) / participants.length) * 10,
        ) / 10,
        highest_percentage: Math.round(participants[0].percentage * 10) / 10,
        your_rank: rank,
        your_percentile: Math.round(percentile * 10) / 10,
        top_candidates: topCandidates,
        platform_users_count: platformUsers.length,
        platform_non_users_count: platformNonUsers.length,
        platform_users_average: averageFor(platformUsers),
        platform_non_users_average: averageFor(platformNonUsers),
        platform_users_best: highestFor(platformUsers),
        platform_non_users_best: highestFor(platformNonUsers),
      }
    }
  }

  const recommendations = getCourseRecommendations(categories)
  const referenceBenchmark = assessment.attempt_type === 'formal'
    ? getReferenceCohortBenchmark(assessment.score, assessment.question_limit)
    : null

  return (
    <ResultsDashboard
      score={assessment.score}
      questionLimit={assessment.question_limit}
      categories={categories}
      benchmark={benchmark}
      referenceBenchmark={referenceBenchmark}
      recommendations={recommendations}
      attemptType={assessment.attempt_type}
      reviewQuestions={reviewQuestions}
    />
  )
}