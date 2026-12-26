'use server'

import { createHash } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { dynamicSupabase } from '@/lib/supabase/dynamic'
import { validateQuestionBank } from '@/lib/assessment-question-bank.mjs'

type InstrumentRecord = {
  version: string
  title: string
  bank_type: 'formal' | 'practice'
  status: 'draft' | 'active' | 'archived'
  review_status: 'pending' | 'expert_reviewed' | 'pilot_tested'
  content_hash: string | null
}

type QuestionRecord = {
  question_number: number
  category: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option: 'A' | 'B' | 'C' | 'D'
  difficulty: 'easy' | 'medium' | 'difficult'
  skill_tag: string
  rationale: string
}

export async function approveFormalQuestionBank(formData: FormData) {
  const version = formData.get('version')
  if (typeof version !== 'string' || !version.trim()) throw new Error('Question-bank version is required.')
  if (formData.get('academic_approval') !== 'confirmed') {
    throw new Error('Confirm academic approval and expert review before activating this bank.')
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sign in as an administrator to approve an instrument.')

  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('role').eq('id', user.id).maybeSingle()
  if (profileError) throw new Error(`Could not verify administrator access: ${profileError.message}`)
  if (profile?.role !== 'admin') throw new Error('Only administrators can approve an instrument.')

  const adminDb = dynamicSupabase(createAdminClient() as never)
  const { data: instrumentData, error: instrumentError } = await adminDb.from('assessment_instruments')
    .select('version, title, bank_type, status, review_status, content_hash')
    .eq('version', version)
    .maybeSingle()
  if (instrumentError) throw new Error(`Could not load question-bank metadata: ${instrumentError.message}`)
  const instrument = instrumentData as InstrumentRecord | null
  if (!instrument || instrument.bank_type !== 'formal' || instrument.status !== 'draft' || instrument.review_status !== 'pending') {
    throw new Error('Only a pending formal draft can be approved.')
  }

  const { data: questionData, error: questionError } = await adminDb.from('mcq_questions')
    .select('question_number, category, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty, skill_tag, rationale')
    .eq('instrument_version', version)
    .eq('bank_type', 'formal')
    .eq('status', 'draft')
    .order('question_number')
  if (questionError) throw new Error(`Could not validate question-bank contents: ${questionError.message}`)

  const questions = ((questionData ?? []) as QuestionRecord[]).map((question) => ({
    number: question.question_number,
    category: question.category,
    question: question.question_text,
    options: {
      A: question.option_a,
      B: question.option_b,
      C: question.option_c,
      D: question.option_d,
    },
    correctAnswer: question.correct_option,
    difficulty: question.difficulty,
    skill: question.skill_tag,
    explanation: question.rationale,
  }))
  const currentContentHash = createHash('sha256').update(JSON.stringify(questions)).digest('hex')
  if (!instrument.content_hash || instrument.content_hash !== currentContentHash) {
    throw new Error('The draft content differs from its seeded source. Create a new instrument version before approval.')
  }
  const validationErrors = validateQuestionBank({
    version: instrument.version,
    title: instrument.title,
    source: 'Reviewed assessment instrument',
    bankType: 'formal',
    status: 'draft',
    questions,
  })
  if (validationErrors.length) {
    throw new Error(`Question-bank validation failed:\n${validationErrors.map((error) => `- ${error}`).join('\n')}`)
  }

  const userDb = dynamicSupabase(supabase)
  const { error: activationError } = await userDb.rpc('activate_assessment_instrument', {
    instrument_version_input: version,
  })
  if (activationError) throw new Error(`Could not activate question bank: ${activationError.message}`)

  revalidatePath('/admin')
  revalidatePath('/assessment/setup')
}
