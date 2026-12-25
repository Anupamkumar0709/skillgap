'use server'

import { createClient } from '@/lib/supabase/server'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import { createAdminClient } from '@/lib/supabase/admin'

const allowedPlatforms = ['Coursera', 'Udemy', 'edX', 'LinkedIn Learning', 'YouTube', 'SWAYAM', 'NPTEL', 'Other']
const allowedFrequencies = ['Less than monthly', '1-3 times per month', 'Weekly', 'Several times per week', 'Daily']
const allowedHours = ['Less than 1 hour', '1-3 hours', '4-6 hours', '7 or more hours']
const allowedReasons = ['Career advancement', 'Academic study', 'Personal interest', 'Skill development', 'Other']

export type SurveyAnswers = {
  uses_platforms: boolean
  platforms: string[]
  frequency: string
  hours_per_week: string
  primary_platform: string
  course_subject_categories: string[]
  preferred_learning_format: string
  completed_course: boolean
  applied_knowledge: boolean
  main_reason: string
  perceived_usefulness: number
  academic_background: Record<string, unknown>
  learning_behaviour: Record<string, unknown>
  career_preparedness: Record<string, unknown>
  certification: Record<string, unknown>
  legal_awareness: Record<string, unknown>
  barriers: Record<string, unknown>
}

export async function saveSurveyResponses(answers: SurveyAnswers) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Please sign in to continue.' }

  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('consent_given').eq('id', user.id).maybeSingle()
  if (profileError) return { error: profileError.message }
  if (!profile?.consent_given) return { error: 'Record your consent before continuing.' }
  if (
    typeof answers?.uses_platforms !== 'boolean' ||
    !Array.isArray(answers.platforms) ||
    !Array.isArray(answers.course_subject_categories) ||
    typeof answers.frequency !== 'string' ||
    typeof answers.hours_per_week !== 'string' ||
    typeof answers.completed_course !== 'boolean' ||
    typeof answers.applied_knowledge !== 'boolean' ||
    typeof answers.main_reason !== 'string' ||
    typeof answers.primary_platform !== 'string' ||
    typeof answers.preferred_learning_format !== 'string' ||
    !['academic_background', 'learning_behaviour', 'career_preparedness', 'certification', 'legal_awareness', 'barriers'].every(
      (key) => typeof answers[key as keyof SurveyAnswers] === 'object' && !Array.isArray(answers[key as keyof SurveyAnswers]),
    ) ||
    !Number.isInteger(answers.perceived_usefulness) ||
    answers.perceived_usefulness < 1 || answers.perceived_usefulness > 5
  ) return { error: 'Please complete each survey question.' }

  if (
    (answers.uses_platforms && answers.platforms.length === 0) ||
    answers.platforms.some((platform) => !allowedPlatforms.includes(platform)) ||
    new Set(answers.platforms).size !== answers.platforms.length ||
    (answers.uses_platforms && !allowedFrequencies.includes(answers.frequency)) ||
    (answers.uses_platforms && !allowedHours.includes(answers.hours_per_week)) ||
    !allowedReasons.includes(answers.main_reason)
  ) return { error: 'Select valid responses for each survey question.' }

  const db = dynamicSupabase(createAdminClient() as never)
  const hasCertificate = answers.certification.has_certificate === true
  const frequent = ['Weekly', 'Several times per week', 'Daily'].includes(answers.frequency)
  const intensive = frequent && answers.hours_per_week === '7 or more hours'
  const subgroup = !answers.uses_platforms
    ? 'Non-user'
    : intensive
      ? 'Intensive learner'
      : frequent
        ? 'Regular learner'
        : 'Occasional learner'
  const { error: surveyError } = await db.from('survey_responses').upsert({
    user_id: user.id,
    ...answers,
    platforms: answers.uses_platforms ? answers.platforms : [],
    frequency: answers.uses_platforms ? answers.frequency : 'Never',
    hours_per_week: answers.uses_platforms ? answers.hours_per_week : '0 hours',
    primary_platform: answers.uses_platforms ? answers.primary_platform : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })
  if (surveyError) return { error: surveyError.message }

  const { error: groupError } = await db.from('research_groups').upsert({
    user_id: user.id,
    group_type: answers.uses_platforms ? 'Group A' : 'Group B',
    subgroup: hasCertificate ? `${subgroup}; Certified learner` : `${subgroup}; Non-certified learner`,
    methodology_version: 'P102-GROUP-2026-01',
    classified_at: new Date().toISOString(),
  }, { onConflict: 'user_id' })
  if (groupError) return { error: groupError.message }
  return { error: null }
}