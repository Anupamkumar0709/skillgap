import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { loadEnvConfig } from '@next/env'
import { createClient } from '@supabase/supabase-js'
import {
  validatePracticeQuestionBank,
  validateQuestionBank,
} from '../lib/assessment-question-bank.mjs'

loadEnvConfig(process.cwd())

const formalBank = JSON.parse(await readFile(new URL('../SkillGap-P102-Questions.json', import.meta.url), 'utf8'))
const practiceBank = JSON.parse(await readFile(new URL('../SkillGap-P102-Practice-Questions.json', import.meta.url), 'utf8'))
const formalErrors = validateQuestionBank(formalBank)
const practiceErrors = validatePracticeQuestionBank(practiceBank)
if (formalErrors.length || practiceErrors.length) {
  throw new Error([
    ...formalErrors.map((error) => `Formal bank: ${error}`),
    ...practiceErrors.map((error) => `Practice bank: ${error}`),
  ].join('\n'))
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceRoleKey) {
  throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.')
}

const client = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

function deterministicId(version, number) {
  const hash = createHash('sha256').update(`${version}:${number}`).digest('hex').slice(0, 32)
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20)}`
}

function publicContent(question) {
  return {
    category: question.category,
    question: question.question_text,
    options: {
      A: question.option_a,
      B: question.option_b,
      C: question.option_c,
      D: question.option_d,
    },
    correctAnswer: question.correct_option,
  }
}

function sortedContent(questions) {
  return questions
    .map(publicContent)
    .sort((left, right) => left.category.localeCompare(right.category) || left.question.localeCompare(right.question))
}

async function seedBank(bank, bankType) {
  const expectedStatus = bankType === 'formal' ? 'draft' : 'active'
  const reviewStatus = 'pending'
  const rows = bank.questions.map((question) => ({
    id: deterministicId(bank.version, question.number),
    question_number: question.number,
    category: question.category,
    question_text: question.question,
    option_a: question.options.A,
    option_b: question.options.B,
    option_c: question.options.C,
    option_d: question.options.D,
    correct_option: question.correctAnswer,
    difficulty: question.difficulty ?? null,
    skill_tag: question.skill ?? null,
    rationale: question.explanation ?? null,
    instrument_version: bank.version,
    bank_type: bankType,
    status: expectedStatus,
    review_status: reviewStatus,
  }))
  const contentHash = digest(bankType === 'formal' ? bank.questions : sortedContent(rows))

  const { data: instrument, error: instrumentError } = await client
    .from('assessment_instruments')
    .select('version, bank_type, status, review_status, content_hash')
    .eq('version', bank.version)
    .maybeSingle()
  if (instrumentError) throw new Error(`Could not inspect ${bankType} instrument: ${instrumentError.message}`)

  const { data: assessmentUse, error: usageError } = await client
    .from('assessments')
    .select('id')
    .eq('instrument_version', bank.version)
    .limit(1)
    .maybeSingle()
  if (usageError) throw new Error(`Could not check ${bankType} assessment history: ${usageError.message}`)

  const { data: existingQuestions, error: existingQuestionsError } = await client
    .from('mcq_questions')
    .select('id, question_number, category, question_text, option_a, option_b, option_c, option_d, correct_option, difficulty, skill_tag, rationale, status, review_status')
    .eq('instrument_version', bank.version)
    .eq('bank_type', bankType)
  if (existingQuestionsError) throw new Error(`Could not inspect ${bankType} questions: ${existingQuestionsError.message}`)
  if (!instrument && existingQuestions?.length) {
    throw new Error(`Version ${bank.version} already has unregistered questions; refusing to overwrite them.`)
  }
  if (instrument && instrument.bank_type !== bankType) {
    throw new Error(`Version ${bank.version} is already registered as a different bank type.`)
  }

  const sourceMatchesExistingPractice = bankType === 'practice'
    && existingQuestions?.length === rows.length
    && digest(sortedContent(existingQuestions)) === contentHash
  const matchingHash = instrument?.content_hash === contentHash
  const fullAndUnchanged = existingQuestions?.length === rows.length
    && existingQuestions.every((question) => question.status === expectedStatus)
    && (matchingHash || sourceMatchesExistingPractice)
  const emptyPracticeVersion = bankType === 'practice'
    && instrument?.status === 'active'
    && instrument.review_status === 'pending'
    && existingQuestions?.length === 0
  if (assessmentUse) {
    if (!fullAndUnchanged || (bankType === 'formal' && !matchingHash)) {
      throw new Error(`Version ${bank.version} has assessment history; refusing to replace its content.`)
    }
    if (!matchingHash) {
      const { error } = await client.from('assessment_instruments')
        .update({ content_hash: contentHash }).eq('version', bank.version)
      if (error) throw new Error(`Could not verify existing ${bankType} content: ${error.message}`)
    }
    console.log(`Verified historical ${bankType} bank ${bank.version} without changing its questions.`)
    return
  }
  if (fullAndUnchanged && instrument.status !== 'draft') {
    if (!matchingHash) {
      const { error } = await client.from('assessment_instruments')
        .update({ content_hash: contentHash }).eq('version', bank.version)
      if (error) throw new Error(`Could not verify existing ${bankType} content: ${error.message}`)
    }
    console.log(`Verified existing ${bankType} bank ${bank.version} without changing its questions.`)
    return
  }
  if (instrument && (instrument.status !== 'draft' || instrument.review_status !== 'pending') && !emptyPracticeVersion) {
    throw new Error(`Version ${bank.version} is active, archived or reviewed; refusing to replace its content.`)
  }
  if ((existingQuestions?.length ?? 0) > rows.length) {
    throw new Error(`Version ${bank.version} has unexpected extra questions; refusing to overwrite it.`)
  }

  const { error: registryError } = await client.from('assessment_instruments').upsert({
    version: bank.version,
    title: bank.title,
    bank_type: bankType,
    status: expectedStatus,
    review_status: reviewStatus,
    content_hash: contentHash,
  }, { onConflict: 'version' })
  if (registryError) throw new Error(`Could not register ${bankType} bank: ${registryError.message}`)

  const { error: seedError } = await client.from('mcq_questions').upsert(rows, { onConflict: 'id' })
  if (seedError) throw new Error(`Could not seed ${bankType} bank: ${seedError.message}`)

  const { data: verifiedRows, error: verificationError } = await client.from('mcq_questions')
    .select('id, category, status')
    .eq('instrument_version', bank.version)
    .eq('bank_type', bankType)
  if (verificationError) throw new Error(`Could not verify ${bankType} bank: ${verificationError.message}`)

  const categoryCounts = new Map()
  for (const question of verifiedRows ?? []) {
    categoryCounts.set(question.category, (categoryCounts.get(question.category) ?? 0) + 1)
    if (question.status !== expectedStatus) throw new Error(`A ${bankType} question has an unexpected status.`)
  }
  if (
    verifiedRows?.length !== 50
    || categoryCounts.size !== 5
    || [...categoryCounts.values()].some((count) => count !== 10)
  ) {
    throw new Error(`${bankType} seed verification failed: found ${verifiedRows?.length ?? 0} questions across ${categoryCounts.size} categories.`)
  }
  console.log(`Seeded and verified 50 ${bankType} questions for ${bank.version}.`)
}

await seedBank(formalBank, 'formal')
await seedBank(practiceBank, 'practice')
