'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import {
  getOptionOrder,
  sourceOptionForDisplay,
  type OptionLetter,
} from '@/lib/assessment-question-bank.mjs'

type MCQQuestion = {
  id: string
  category: string
  correct_option: OptionLetter
}

type AssessmentSubmission = {
  id: string
  status: string
  question_ids: string[]
  question_limit: number
  attempt_type: 'practice' | 'formal'
  instrument_version: string
  option_orders: Record<string, OptionLetter[]> | null
}

function isOptionLetter(value: string): value is OptionLetter {
  return ['A', 'B', 'C', 'D'].some((letter) => letter === value)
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

type LearningContext = {
  usedPlatform: boolean | null
  platformName: string
  learningHelp: string
}

function normalizeLearningContext(context: LearningContext) {
  if (context.usedPlatform !== true && context.usedPlatform !== false && context.usedPlatform !== null) {
    throw new Error('The learning-platform response is invalid.')
  }
  return {
    learning_platform_used: context.usedPlatform,
    learning_platform_name: context.usedPlatform === true ? context.platformName.trim().slice(0, 120) : null,
    learning_platform_help: context.usedPlatform === true ? context.learningHelp.trim().slice(0, 300) : null,
  }
}

export async function saveFormalLearningContext(
  assessmentId: string,
  context: LearningContext,
) {
  const authorized = await getAuthenticatedUser()
  if ('error' in authorized) return { error: authorized.error }
  if (!assessmentId) return { error: 'Assessment submission is invalid.' }

  try {
    const values = normalizeLearningContext(context)
    const db = dynamicSupabase(createAdminClient() as never)
    const { error } = await db.from('assessments').update({
      ...values,
      learning_context_updated_at: new Date().toISOString(),
    }).eq('id', assessmentId).eq('user_id', authorized.user.id).eq('attempt_type', 'formal')
    if (error) return { error: error.message }
    return { error: null }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save the learning context.' }
  }
}

export async function submitMCQAssessment(
  assessmentId: string,
  answers: Record<string, string>,
  learningContext: LearningContext | null = null,
) {
  const authorized = await getAuthenticatedUser()
  if ('error' in authorized) return { error: authorized.error }
  if (!assessmentId || !answers || typeof answers !== 'object' || Array.isArray(answers)) {
    return { error: 'Assessment submission is invalid.' }
  }

  const db = dynamicSupabase(createAdminClient() as never)
  const { data: assessmentData, error: assessmentError } = await db.from('assessments')
    .select('id, status, question_ids, question_limit, attempt_type, instrument_version, option_orders')
    .eq('id', assessmentId)
    .eq('user_id', authorized.user.id)
    .maybeSingle()
  if (assessmentError) return { error: assessmentError.message }
  const assessment = assessmentData as AssessmentSubmission | null
  if (!assessment) return { error: 'Assessment not found.' }
  if (assessment.status !== 'in_progress') return { error: 'This assessment is no longer accepting responses.' }
  if (!Array.isArray(assessment.question_ids) || ![10, 20, 50].includes(assessment.question_limit) || assessment.question_ids.length !== assessment.question_limit) {
    return { error: 'The selected question set is invalid. Please start a new assessment.' }
  }

  const { data: questionData, error: questionError } = await db.from('mcq_questions')
    .select('id, category, correct_option')
    .in('id', assessment.question_ids)
    .eq('instrument_version', assessment.instrument_version)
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
  if (questions.some((question) => !isOptionLetter(answers[question.id]))) {
    return { error: 'Every question must have one valid answer.' }
  }

  const categoryTotals = new Map<string, { correct: number; total: number }>()
  const responseRows = questions.map((question) => {
    const displayedAnswer = answers[question.id]
    const order = getOptionOrder(assessment.option_orders, question.id)
    const sourceAnswer = sourceOptionForDisplay(displayedAnswer, order)
    const isCorrect = sourceAnswer === question.correct_option
    const total = categoryTotals.get(question.category) ?? { correct: 0, total: 0 }
    total.correct += Number(isCorrect)
    total.total += 1
    categoryTotals.set(question.category, total)
    return {
      assessment_id: assessmentId,
      user_id: authorized.user.id,
      question_id: question.id,
      selected_option: displayedAnswer,
      is_correct: isCorrect,
    }
  })

  const { error: responseError } = await db.from('mcq_responses').upsert(responseRows, {
    onConflict: 'assessment_id,question_id',
  })
  if (responseError) return { error: responseError.message }

  const score = responseRows.filter((response) => response.is_correct).length
  const categoryScores = Object.fromEntries(categoryTotals)
  const learningContextValues = learningContext && assessment.attempt_type === 'formal'
    ? normalizeLearningContext(learningContext)
    : null
  const { error: updateError } = await db.from('assessments').update({
    score,
    category_scores: categoryScores,
    status: 'completed',
    completed_at: new Date().toISOString(),
    ...(learningContextValues ?? {}),
    ...(learningContextValues ? { learning_context_updated_at: new Date().toISOString() } : {}),
  }).eq('id', assessmentId).eq('user_id', authorized.user.id)
  if (updateError) return { error: updateError.message }

  return { error: null, score }
}
