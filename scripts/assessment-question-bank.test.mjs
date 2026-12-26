import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createOptionOrder,
  displayOptionForSource,
  getOptionOrder,
  sourceOptionForDisplay,
  validatePracticeQuestionBank,
  validateQuestionBank,
} from '../lib/assessment-question-bank.mjs'

function makeValidBank() {
  const categories = [
    'Communication',
    'Problem Solving & Critical Thinking',
    'Digital Literacy',
    'Teamwork & Collaboration',
    'Adaptability & Learning',
  ]
  const difficulties = [
    ...Array(15).fill('easy'),
    ...Array(20).fill('medium'),
    ...Array(15).fill('difficult'),
  ]
  const keys = Array.from({ length: 50 }, (_, index) => ['A', 'B', 'C', 'D'][index % 4])
  return {
    version: 'P102-TEST',
    title: 'Generated validation fixture',
    source: 'Automated test',
    bankType: 'formal',
    status: 'draft',
    questions: Array.from({ length: 50 }, (_, index) => ({
      number: index + 1,
      category: categories[Math.floor(index / 10)],
      question: `Unique generated assessment question ${index + 1}`,
      options: {
        A: `Choice A for item ${index + 1}`,
        B: `Choice B for item ${index + 1}`,
        C: `Choice C for item ${index + 1}`,
        D: `Choice D for item ${index + 1}`,
      },
      correctAnswer: keys[index],
      difficulty: difficulties[index],
      skill: `Generated skill ${index + 1}`,
      explanation: `Generated rationale for item ${index + 1}.`,
    })),
  }
}

function makeValidPracticeBank() {
  const bank = makeValidBank()
  return {
    version: 'P102-PRACTICE-TEST',
    title: 'Generated practice fixture',
    source: 'Automated test',
    bankType: 'practice',
    status: 'active',
    questions: bank.questions.map(({ number, category, question, options, correctAnswer }) => ({
      number,
      category,
      question,
      options,
      correctAnswer,
    })),
  }
}

test('a complete bank satisfies counts, categories, difficulty, keys and bias checks', () => {
  assert.deepEqual(validateQuestionBank(makeValidBank()), [])
})

test('practice bank remains separate and enforces its own question/category structure', () => {
  const bank = makeValidPracticeBank()
  assert.deepEqual(validatePracticeQuestionBank(bank), [])
  bank.bankType = 'formal'
  assert.ok(validatePracticeQuestionBank(bank).some((error) => error.includes('practice-only')))
})

test('validation rejects missing questions and duplicate question text', () => {
  const bank = makeValidBank()
  const missing = structuredClone(bank)
  missing.questions.pop()
  assert.ok(validateQuestionBank(missing).some((error) => error.includes('Expected 50 questions')))

  const duplicate = structuredClone(bank)
  duplicate.questions[1].question = duplicate.questions[0].question
  assert.ok(validateQuestionBank(duplicate).some((error) => error.includes('duplicates another question')))
})

test('validation rejects malformed options, categories, difficulty and explanations', () => {
  const malformed = makeValidBank()
  malformed.questions[0].options.B = malformed.questions[0].options.A
  malformed.questions[1].category = 'Other'
  malformed.questions[2].difficulty = 'unknown'
  malformed.questions[3].explanation = ''
  const errors = validateQuestionBank(malformed)
  assert.ok(errors.some((error) => error.includes('duplicate option text')))
  assert.ok(errors.some((error) => error.includes('unrecognized competency category')))
  assert.ok(errors.some((error) => error.includes('invalid difficulty level')))
  assert.ok(errors.some((error) => error.includes('missing its explanation')))
})

test('validation rejects invalid answer keys and excessive answer-length bias', () => {
  const bank = makeValidBank()
  const invalidKey = structuredClone(bank)
  invalidKey.questions[0].correctAnswer = 'E'
  assert.ok(validateQuestionBank(invalidKey).some((error) => error.includes('invalid correct-answer key')))

  const biased = structuredClone(bank)
  for (const question of biased.questions) {
    for (const letter of ['A', 'B', 'C', 'D']) {
      question.options[letter] = letter === question.correctAnswer
        ? `${letter} ${'correct '.repeat(20)}`
        : `${letter} distractor`
    }
  }
  assert.ok(validateQuestionBank(biased).some((error) => error.includes('answer length bias')))
})

test('answer position checks reject a heavily unbalanced key', () => {
  const unbalanced = structuredClone(makeValidBank())
  for (const question of unbalanced.questions) question.correctAnswer = 'A'
  assert.ok(validateQuestionBank(unbalanced).some((error) => error.includes('positions are imbalanced')))
})

test('displayed options map to source answer keys and back', () => {
  const order = ['C', 'A', 'D', 'B']
  for (const displayed of ['A', 'B', 'C', 'D']) {
    const source = sourceOptionForDisplay(displayed, order)
    assert.equal(displayOptionForSource(source, order), displayed)
  }
  assert.deepEqual(getOptionOrder({}, 'legacy-question'), ['A', 'B', 'C', 'D'])
  assert.throws(() => getOptionOrder({ q1: ['A', 'A', 'C', 'D'] }, 'q1'), /option order is invalid/)
})

test('option order contains each source position once', () => {
  const order = createOptionOrder(() => 0.5)
  assert.equal(order.length, 4)
  assert.deepEqual([...order].sort(), ['A', 'B', 'C', 'D'])
})
