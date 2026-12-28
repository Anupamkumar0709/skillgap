import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase, throwOnError } from '@/lib/supabase/dynamic'

type ProfileRow = { id: string }
type SurveyRow = {
  user_id: string
  uses_platforms: boolean
  platforms: string[]
  frequency: string
  hours_per_week: string
  completed_course: boolean
  applied_knowledge: boolean
  main_reason: string
  perceived_usefulness: number
}
type GroupRow = { user_id: string; group_type: string }
type AssessmentRow = { id: string; user_id: string; score: number | null; question_limit: number; category_scores: Record<string, unknown>; attempt_type: string; instrument_version: string; is_primary_research_attempt: boolean; learning_platform_used: boolean | null; learning_platform_name: string | null; learning_platform_help: string | null; completed_at: string | null }
type QuestionRow = { id: string; category: string }
type ResponseRow = { assessment_id: string; question_id: string; selected_option: string; is_correct: boolean }

function csvCell(value: unknown) {
  let raw = typeof value === 'string' ? value : JSON.stringify(value ?? '')
  if (/^[=+\-@]/.test(raw)) raw = `'${raw}`
  return `"${raw.replaceAll('"', '""')}"`
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response('Unauthorized', { status: 401 })

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return new Response('Forbidden', { status: 403 })

  const db = dynamicSupabase(createAdminClient() as never)
  const [profilesResult, surveysResult, groupsResult, assessmentsResult, questionsResult, responsesResult] = await Promise.all([
    db.from('profiles').select('id').eq('role', 'student'),
    db.from('survey_responses').select('user_id, uses_platforms, platforms, frequency, hours_per_week, completed_course, applied_knowledge, main_reason, perceived_usefulness'),
    db.from('research_groups').select('user_id, group_type'),
    db.from('assessments').select('id, user_id, score, question_limit, category_scores, attempt_type, instrument_version, is_primary_research_attempt, learning_platform_used, learning_platform_name, learning_platform_help, completed_at').eq('status', 'completed').order('completed_at'),
    db.from('mcq_questions').select('id, category'),
    db.from('mcq_responses').select('assessment_id, question_id, selected_option, is_correct'),
  ])
  for (const result of [profilesResult, surveysResult, groupsResult, assessmentsResult, questionsResult, responsesResult]) throwOnError(result.error)

  const profiles = ((profilesResult.data ?? []) as ProfileRow[]).sort((a, b) => a.id.localeCompare(b.id))
  const surveys = new Map(((surveysResult.data ?? []) as SurveyRow[]).map((row) => [row.user_id, row]))
  const groups = new Map(((groupsResult.data ?? []) as GroupRow[]).map((row) => [row.user_id, row.group_type]))
  const categories = new Map(((questionsResult.data ?? []) as QuestionRow[]).map((row) => [row.id, row.category]))
  const responsesByAssessment = new Map<string, ResponseRow[]>()
  for (const response of (responsesResult.data ?? []) as ResponseRow[]) {
    const assessmentResponses = responsesByAssessment.get(response.assessment_id) ?? []
    assessmentResponses.push(response)
    responsesByAssessment.set(response.assessment_id, assessmentResponses)
  }
  const attempts = new Map<string, AssessmentRow[]>()
  for (const assessment of (assessmentsResult.data ?? []) as AssessmentRow[]) {
    const userAttempts = attempts.get(assessment.user_id) ?? []
    userAttempts.push(assessment)
    attempts.set(assessment.user_id, userAttempts)
  }

  const header = [
    'participant_code', 'group_type', 'uses_platforms', 'platforms', 'frequency', 'hours_per_week',
    'completed_course', 'applied_knowledge', 'main_reason', 'perceived_usefulness',
    'assessment_number', 'attempt_type', 'instrument_version', 'is_primary_research_attempt', 'learning_platform_used', 'learning_platform_name', 'learning_platform_help', 'completed_at',
    'score', 'question_count', 'category_scores', 'question_id', 'category', 'selected_option', 'is_correct',
  ]
  const lines = [header.map(csvCell).join(',')]
  profiles.forEach((profile, index) => {
    const participantCode = `P${String(index + 1).padStart(6, '0')}`
    const survey = surveys.get(profile.id)
    const userAttempts = (attempts.get(profile.id) ?? [])
      .filter((assessment) => assessment.attempt_type === 'formal')
    if (!userAttempts.length) userAttempts.push(null as unknown as AssessmentRow)
    userAttempts.forEach((assessment, attemptIndex) => {
      const responseRows = assessment ? responsesByAssessment.get(assessment.id) ?? [null] : [null]
      responseRows.forEach((response) => lines.push([
        participantCode,
        groups.get(profile.id) ?? '',
        survey?.uses_platforms ?? '',
        survey?.platforms ?? [],
        survey?.frequency ?? '',
        survey?.hours_per_week ?? '',
        survey?.completed_course ?? '',
        survey?.applied_knowledge ?? '',
        survey?.main_reason ?? '',
        survey?.perceived_usefulness ?? '',
        assessment ? attemptIndex + 1 : '',
        assessment?.attempt_type ?? '',
        assessment?.instrument_version ?? '',
        assessment?.is_primary_research_attempt ?? '',
        assessment?.learning_platform_used ?? '',
        assessment?.learning_platform_name ?? '',
        assessment?.learning_platform_help ?? '',
        assessment?.completed_at ?? '',
        assessment?.score ?? '',
        assessment?.question_limit ?? '',
        assessment?.category_scores ?? {},
        response?.question_id ?? '',
        response ? categories.get(response.question_id) ?? '' : '',
        response?.selected_option ?? '',
        response?.is_correct ?? '',
      ].map(csvCell).join(',')))
    })
  })

  return new Response(`\uFEFF${lines.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="research-data.csv"',
      'Cache-Control': 'no-store',
    },
  })
}