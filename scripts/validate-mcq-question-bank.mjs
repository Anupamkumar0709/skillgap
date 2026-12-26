import { readFile } from 'node:fs/promises'
import {
  DIFFICULTY_COUNTS,
  validatePracticeQuestionBank,
  validateQuestionBank,
} from '../lib/assessment-question-bank.mjs'

const formalBank = JSON.parse(await readFile(new URL('../SkillGap-P102-Questions.json', import.meta.url), 'utf8'))
const practiceBank = JSON.parse(await readFile(new URL('../SkillGap-P102-Practice-Questions.json', import.meta.url), 'utf8'))
const errors = [
  ...validateQuestionBank(formalBank).map((error) => `Formal bank: ${error}`),
  ...validatePracticeQuestionBank(practiceBank).map((error) => `Practice bank: ${error}`),
]
if (errors.length) {
  console.error(`Question-bank validation failed:\n${errors.map((error) => `- ${error}`).join('\n')}`)
  process.exitCode = 1
} else {
  const categoryCounts = Object.fromEntries(
    [...new Set(formalBank.questions.map((question) => question.category))]
      .map((category) => [category, formalBank.questions.filter((question) => question.category === category).length]),
  )
  console.log(`Validated ${formalBank.questions.length} formal and ${practiceBank.questions.length} practice questions.`)
  console.log('Questions by category:', categoryCounts)
  console.log('Required difficulty mix:', DIFFICULTY_COUNTS)
}
