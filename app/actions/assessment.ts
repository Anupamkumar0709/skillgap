'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase } from '@/lib/supabase/dynamic'

type MCQQuestion = {
  id: string
  category: string
  correct_option: 'A' | 'B' | 'C' | 'D'
}

type PublicMCQQuestion = Omit<MCQQuestion, 'correct_option'> & {
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
}

async function getAuthenticatedUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Please sign in to continue.' as const }

  const { data: profile, error } = await supabase.from('profiles')
    .select('consent_given').eq('id', user.id).maybeSingle()
  if (error) return { error: error.message }
  if (!profile?.consent_given) return { error: 'Record your consent before continuing.' }
  return { user }
}

export async function loadMCQQuestions() {
  const authorized = await getAuthenticatedUser()
  if ('error' in authorized) return { error: authorized.error, questions: [] as PublicMCQQuestion[] }

  const db = dynamicSupabase(createAdminClient() as never)
  const { data, error } = await db.from('mcq_questions')
    .select('id, category, question_text, option_a, option_b, option_c, option_d')
    .order('category').order('id')
  if (error) return { error: error.message, questions: [] as PublicMCQQuestion[] }
  return { error: null, questions: (data ?? []) as PublicMCQQuestion[] }
}

export async function submitMCQAssessment(
  assessmentId: string,
  answers: Record<string, string>,
) {
  const authorized = await getAuthenticatedUser()
  if ('error' in authorized) return { error: authorized.error }
  if (!assessmentId || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { error: 'Assessment submission is invalid.' }
  }

  const db = dynamicSupabase(createAdminClient() as never)
  const [assessmentResult, questionResult] = await Promise.all([
    db.from('assessments')
      .select('id, status, question_ids, question_limit, attempt_type')
      .eq('id', assessmentId)
      .eq('user_id', authorized.user.id)
      .maybeSingle(),
    db.from('mcq_questions').select('id, category, correct_option').order('category').order('id'),
  ])
  const { data: assessmentData, error: assessmentError } = assessmentResult
  if (assessmentError) return { error: assessmentError.message }
  const assessment = assessmentData as { id: string; status: string; question_ids: string[]; question_limit: number; attempt_type: 'practice' | 'formal' } | null
  if (!assessment) return { error: 'Assessment not found.' }
  if (assessment.status !== 'in_progress') return { error: 'This assessment is no longer accepting responses.' }
  if (!Array.isArray(assessment.question_ids) || ![10, 20, 50].includes(assessment.question_limit) || assessment.question_ids.length !== assessment.question_limit) {
    return { error: 'The selected question set is invalid. Please start a new assessment.' }
  }

  const { data: questionData, error: questionError } = questionResult
  if (questionError) return { error: questionError.message }
  const questionMap = new Map(((questionData ?? []) as MCQQuestion[]).map((question) => [question.id, question]))
  const questions = assessment.question_ids.map((id) => questionMap.get(id)).filter((question): question is MCQQuestion => Boolean(question))
  if (questions.length !== assessment.question_limit || new Set(assessment.question_ids).size !== assessment.question_limit) {
    return { error: 'Some selected questions are unavailable. Please start a new assessment.' }
  }

  const questionIds = new Set(questions.map((question) => question.id))
  const answerIds = Object.keys(answers)
  if (answerIds.length !== assessment.question_limit || answerIds.some((id) => !questionIds.has(id))) {
    return { error: `Answer all ${assessment.question_limit} selected questions before submitting.` }
  }
  if (questions.some((question) => !['A', 'B', 'C', 'D'].includes(answers[question.id]))) {
    return { error: 'Every question must have one valid answer.' }
  }

  const categoryTotals = new Map<string, { correct: number; total: number }>()
  const responseRows = questions.map((question) => {
    const isCorrect = answers[question.id] === question.correct_option
    const total = categoryTotals.get(question.category) ?? { correct: 0, total: 0 }
    total.correct += Number(isCorrect)
    total.total += 1
    categoryTotals.set(question.category, total)
    return {
      assessment_id: assessmentId,
      user_id: authorized.user.id,
      question_id: question.id,
      selected_option: answers[question.id],
      is_correct: isCorrect,
    }
  })

  const { error: responseError } = await db.from('mcq_responses').upsert(responseRows, {
    onConflict: 'assessment_id,question_id',
  })
  if (responseError) return { error: responseError.message }

  const score = responseRows.filter((response) => response.is_correct).length
  const categoryScores = Object.fromEntries(categoryTotals)
  let isPrimary = false
  if (assessment.attempt_type === 'formal') {
    const { data: earlierFormal } = await db.from('assessments')
      .select('id')
      .eq('user_id', authorized.user.id)
      .eq('status', 'completed')
      .eq('attempt_type', 'formal')
      .eq('is_primary_research_attempt', true)
      .limit(1)
      .maybeSingle()
    isPrimary = !earlierFormal
  }
  const { error: updateError } = await db.from('assessments').update({
    score,
    category_scores: categoryScores,
    status: 'completed',
    completed_at: new Date().toISOString(),
    is_primary_research_attempt: isPrimary,
  }).eq('id', assessmentId).eq('user_id', authorized.user.id)
  if (updateError) return { error: updateError.message }

  return { error: null, score }
}