export type OptionLetter = 'A' | 'B' | 'C' | 'D'
export type QuestionBank = {
  version: string
  title: string
  source: string
  bankType: 'formal'
  status: 'draft'
  questions: {
    number: number
    category: string
    question: string
    options: Record<OptionLetter, string>
    correctAnswer: OptionLetter
    difficulty: 'easy' | 'medium' | 'difficult'
    skill: string
    explanation: string
  }[]
}
export type PracticeQuestionBank = {
  version: string
  title: string
  source: string
  bankType: 'practice'
  status: 'active'
  questions: {
    number: number
    category: string
    question: string
    options: Record<OptionLetter, string>
    correctAnswer: OptionLetter
  }[]
}
export const COMPETENCIES: readonly string[]
export const DIFFICULTY_COUNTS: Readonly<Record<string, number>>
export const OPTION_LETTERS: readonly OptionLetter[]
export function validateQuestionBank(bank: unknown): string[]
export function validatePracticeQuestionBank(bank: unknown): string[]
export function createOptionOrder(random?: () => number): OptionLetter[]
export function getOptionOrder(optionOrders: Record<string, OptionLetter[]> | null | undefined, questionId: string): OptionLetter[]
export function sourceOptionForDisplay(displayLetter: string, order: OptionLetter[]): OptionLetter
export function displayOptionForSource(sourceLetter: string, order: OptionLetter[]): OptionLetter
