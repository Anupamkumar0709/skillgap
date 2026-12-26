export const COMPETENCIES = [
  'Communication',
  'Problem Solving & Critical Thinking',
  'Digital Literacy',
  'Teamwork & Collaboration',
  'Adaptability & Learning',
]

export const DIFFICULTY_COUNTS = {
  easy: 15,
  medium: 20,
  difficult: 15,
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D']

function normalizeText(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export function validateQuestionBank(bank) {
  const errors = []
  if (!bank || typeof bank !== 'object' || Array.isArray(bank)) return ['Bank must be a JSON object.']
  if (typeof bank.version !== 'string' || !bank.version.trim()) errors.push('Bank version is required.')
  if (bank.bankType !== 'formal') errors.push('The revised question bank must be formal.')
  if (bank.status !== 'draft') errors.push('The revised question bank must remain a draft until approved.')
  if (!Array.isArray(bank.questions)) return [...errors, 'Questions must be an array.']
  if (bank.questions.length !== 50) errors.push(`Expected 50 questions; found ${bank.questions.length}.`)

  const categories = new Map(COMPETENCIES.map((category) => [category, 0]))
  const difficulties = new Map(Object.keys(DIFFICULTY_COUNTS).map((difficulty) => [difficulty, 0]))
  const positions = new Map(OPTION_LETTERS.map((letter) => [letter, 0]))
  const questionTexts = new Set()
  const numberCounts = new Map(bank.questions.map((candidate) => [
    candidate?.number,
    bank.questions.filter((item) => item?.number === candidate?.number).length,
  ]))
  let uniquelyLongestCorrect = 0
  let correctLength = 0
  let distractorLength = 0
  let validQuestionCount = 0

  for (const [index, question] of bank.questions.entries()) {
    const label = `Question ${index + 1}`
    if (!question || typeof question !== 'object' || Array.isArray(question)) {
      errors.push(`${label} must be an object.`)
      continue
    }
    validQuestionCount++
    if (!Number.isInteger(question.number) || question.number < 1 || question.number > 50) {
      errors.push(`${label} must have a unique number from 1 to 50.`)
    }
    if (typeof question.question !== 'string' || !question.question.trim()) {
      errors.push(`${label} is missing its question text.`)
    } else {
      const normalized = normalizeText(question.question)
      if (questionTexts.has(normalized)) errors.push(`${label} duplicates another question.`)
      questionTexts.add(normalized)
    }

    if (!categories.has(question.category)) {
      errors.push(`${label} has an unrecognized competency category.`)
    } else {
      categories.set(question.category, categories.get(question.category) + 1)
    }
    if (!difficulties.has(question.difficulty)) {
      errors.push(`${label} has an invalid difficulty level.`)
    } else {
      difficulties.set(question.difficulty, difficulties.get(question.difficulty) + 1)
    }
    if (typeof question.skill !== 'string' || !question.skill.trim()) errors.push(`${label} is missing its skill indicator.`)
    if (typeof question.explanation !== 'string' || !question.explanation.trim()) errors.push(`${label} is missing its explanation.`)

    if (numberCounts.get(question.number) !== 1) errors.push(`${label} has a duplicate question number.`)

    if (!question.options || typeof question.options !== 'object' || Array.isArray(question.options)) {
      errors.push(`${label} must have four labeled options.`)
      continue
    }
    const optionKeys = Object.keys(question.options).sort()
    if (optionKeys.join(',') !== OPTION_LETTERS.slice().sort().join(',')) {
      errors.push(`${label} must have options A, B, C and D.`)
      continue
    }
    const optionTexts = OPTION_LETTERS.map((letter) => question.options[letter])
    if (optionTexts.some((option) => typeof option !== 'string' || !option.trim())) {
      errors.push(`${label} has an empty option.`)
      continue
    }
    if (new Set(optionTexts.map(normalizeText)).size !== OPTION_LETTERS.length) {
      errors.push(`${label} has duplicate option text.`)
    }
    if (!OPTION_LETTERS.includes(question.correctAnswer)) {
      errors.push(`${label} has an invalid correct-answer key.`)
      continue
    }

    positions.set(question.correctAnswer, positions.get(question.correctAnswer) + 1)
    const answerLength = question.options[question.correctAnswer].length
    correctLength += answerLength
    distractorLength += optionTexts.reduce((total, option, optionIndex) =>
      total + (OPTION_LETTERS[optionIndex] === question.correctAnswer ? 0 : option.length), 0)
    const distractorLengths = OPTION_LETTERS
      .filter((letter) => letter !== question.correctAnswer)
      .map((letter) => question.options[letter].length)
    if (answerLength > Math.max(...distractorLengths)) uniquelyLongestCorrect++
  }

  if (validQuestionCount === 50) {
    const numbers = new Set(bank.questions.map((question) => question?.number))
    if (numbers.size !== 50 || Array.from({ length: 50 }, (_, index) => index + 1).some((number) => !numbers.has(number))) {
      errors.push('Question numbers must cover 1 through 50 exactly once.')
    }
  }
  for (const [category, expected] of categories) {
    if (expected !== 10) errors.push(`${category} must have 10 questions; found ${expected}.`)
  }
  for (const [difficulty, expected] of Object.entries(DIFFICULTY_COUNTS)) {
    const actual = difficulties.get(difficulty) ?? 0
    if (actual !== expected) errors.push(`Expected ${expected} ${difficulty} questions; found ${actual}.`)
  }

  const positionCounts = [...positions.values()]
  if (Math.min(...positionCounts) < 10 || Math.max(...positionCounts) > 15 || Math.max(...positionCounts) - Math.min(...positionCounts) > 4) {
    errors.push(`Correct-answer positions are imbalanced: ${JSON.stringify(Object.fromEntries(positions))}.`)
  }
  if (validQuestionCount && distractorLength) {
    const answerLengthRatio = (correctLength / validQuestionCount) / (distractorLength / (validQuestionCount * 3))
    if (answerLengthRatio < 0.8 || answerLengthRatio > 1.25 || uniquelyLongestCorrect / validQuestionCount > 0.6) {
      errors.push(`Correct-answer length bias detected (mean ratio ${answerLengthRatio.toFixed(2)}, uniquely longest ${uniquelyLongestCorrect}/${validQuestionCount}).`)
    }
  }
  return errors
}

export function validatePracticeQuestionBank(bank) {
  const errors = []
  if (!bank || typeof bank !== 'object' || Array.isArray(bank)) return ['Practice bank must be a JSON object.']
  if (typeof bank.version !== 'string' || !bank.version.trim()) errors.push('Practice bank version is required.')
  if (bank.bankType !== 'practice') errors.push('The separate legacy bank must be practice-only.')
  if (bank.status !== 'active') errors.push('The separate practice bank must be active.')
  if (!Array.isArray(bank.questions)) return [...errors, 'Practice questions must be an array.']
  if (bank.questions.length !== 50) errors.push(`Expected 50 practice questions; found ${bank.questions.length}.`)

  const categories = new Map(COMPETENCIES.map((category) => [category, 0]))
  const texts = new Set()
  for (const [index, question] of bank.questions.entries()) {
    if (!question || typeof question !== 'object' || Array.isArray(question)) {
      errors.push(`Practice question ${index + 1} must be an object.`)
      continue
    }
    if (!categories.has(question.category)) errors.push(`Practice question ${index + 1} has an unrecognized competency category.`)
    else categories.set(question.category, categories.get(question.category) + 1)
    if (typeof question.question !== 'string' || !question.question.trim()) {
      errors.push(`Practice question ${index + 1} is missing its text.`)
    } else {
      const normalized = normalizeText(question.question)
      if (texts.has(normalized)) errors.push(`Practice question ${index + 1} duplicates another question.`)
      texts.add(normalized)
    }
    if (!question.options || typeof question.options !== 'object' || Array.isArray(question.options)) {
      errors.push(`Practice question ${index + 1} must have four options.`)
      continue
    }
    const optionKeys = Object.keys(question.options).sort()
    if (optionKeys.join(',') !== OPTION_LETTERS.slice().sort().join(',')) {
      errors.push(`Practice question ${index + 1} must have options A, B, C and D.`)
      continue
    }
    const optionTexts = OPTION_LETTERS.map((letter) => question.options[letter])
    if (optionTexts.some((option) => typeof option !== 'string' || !option.trim())) {
      errors.push(`Practice question ${index + 1} has an empty option.`)
    } else if (new Set(optionTexts.map(normalizeText)).size !== OPTION_LETTERS.length) {
      errors.push(`Practice question ${index + 1} has duplicate option text.`)
    }
    if (!OPTION_LETTERS.includes(question.correctAnswer)) {
      errors.push(`Practice question ${index + 1} has an invalid correct-answer key.`)
    }
  }
  for (const [category, count] of categories) {
    if (count !== 10) errors.push(`${category} practice bank must have 10 questions; found ${count}.`)
  }
  return errors
}

export function createOptionOrder(random = Math.random) {
  const order = [...OPTION_LETTERS]
  for (let index = order.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[order[index], order[swapIndex]] = [order[swapIndex], order[index]]
  }
  return order
}

export function getOptionOrder(optionOrders, questionId) {
  const order = optionOrders?.[questionId]
  if (order === undefined) return [...OPTION_LETTERS]
  if (!Array.isArray(order) || order.length !== OPTION_LETTERS.length || new Set(order).size !== OPTION_LETTERS.length || order.some((letter) => !OPTION_LETTERS.includes(letter))) {
    throw new Error(`Stored option order is invalid for question ${questionId}.`)
  }
  return order
}

export function sourceOptionForDisplay(displayLetter, order) {
  const displayIndex = OPTION_LETTERS.indexOf(displayLetter)
  if (displayIndex < 0 || !Array.isArray(order) || order.length !== OPTION_LETTERS.length) {
    throw new Error('Displayed answer or option order is invalid.')
  }
  const sourceLetter = order[displayIndex]
  if (!OPTION_LETTERS.includes(sourceLetter) || new Set(order).size !== OPTION_LETTERS.length) {
    throw new Error('Stored option order is invalid.')
  }
  return sourceLetter
}

export function displayOptionForSource(sourceLetter, order) {
  const displayIndex = order.indexOf(sourceLetter)
  if (displayIndex < 0 || !OPTION_LETTERS.includes(sourceLetter) || new Set(order).size !== OPTION_LETTERS.length) {
    throw new Error('Stored option order is invalid.')
  }
  return OPTION_LETTERS[displayIndex]
}
