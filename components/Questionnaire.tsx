'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { submitMCQAssessment } from '@/app/actions/assessment'
import { ArrowLeft, ArrowRight, LoaderCircle } from 'lucide-react'

export type AssessmentQuestion = {
  id: string
  category: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
}

type Props = {
  assessmentId: string
  questions: AssessmentQuestion[]
  initialResponses: { question_id: string; selected_option: string }[]
}

const options = [
  { key: 'A', field: 'option_a' },
  { key: 'B', field: 'option_b' },
  { key: 'C', field: 'option_c' },
  { key: 'D', field: 'option_d' },
] as const

export default function Questionnaire({ assessmentId, questions, initialResponses }: Props) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => Object.fromEntries(initialResponses.map((response) => [response.question_id, response.selected_option])),
  )
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const pageSize = 10
  const pageCount = Math.ceil(questions.length / pageSize)
  const currentQuestions = questions.slice(step * pageSize, (step + 1) * pageSize)
  const answeredCount = questions.filter((question) => answers[question.id]).length
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0

  function continueAssessment() {
    setError(null)
    if (currentQuestions.some((question) => !answers[question.id])) {
      setError('Answer each question on this page before continuing.')
      return
    }
    if (step < pageCount - 1) {
      setStep((page) => page + 1)
      return
    }
    startTransition(async () => {
      const result = await submitMCQAssessment(assessmentId, answers)
      if (result.error) {
        setError(result.error)
        return
      }
      router.push('/results')
    })
  }

  return (
    <section className="mx-auto max-w-4xl pb-28">
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Research assessment</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Scenario-based assessment</h1>
        </div>
        <span className="border-l-2 border-teal-600 pl-3 text-sm font-semibold text-slate-700">Page {step + 1} of {pageCount}</span>
      </header>
      <div className="mb-7 h-1.5 overflow-hidden bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Assessment progress">
        <div className="h-full bg-teal-700 transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="mb-4 flex justify-between text-xs font-medium text-slate-500">
        <span>{answeredCount} of {questions.length} answered</span>
        <span>{Math.min((step + 1) * pageSize, questions.length)} / {questions.length}</span>
      </div>
      <div className="space-y-5">
        {currentQuestions.map((question, index) => (
          <fieldset key={question.id} className="border-b border-slate-200 py-5">
            <legend className="text-xs font-bold uppercase tracking-wider text-teal-800">{question.category} · Question {step * pageSize + index + 1}</legend>
            <p className="mt-2 text-base font-semibold leading-6 text-slate-900">{question.question_text}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {options.map(({ key, field }) => {
                const selected = answers[question.id] === key
                return (
                  <label key={key} className={`flex min-h-12 cursor-pointer items-start gap-3 border p-3 text-sm leading-5 transition ${selected ? 'border-teal-700 bg-teal-50 text-teal-950' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}>
                    <input
                      type="radio"
                      name={question.id}
                      value={key}
                      checked={selected}
                      onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: key }))}
                      className="mt-0.5 accent-teal-700"
                    />
                    <span><strong className="mr-2">{key}.</strong>{question[field]}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-5 py-3 backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-4xl justify-between">
          <button type="button" disabled={step === 0 || pending} onClick={() => setStep((page) => page - 1)} className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40">
            <ArrowLeft size={16} /> Back
          </button>
          <button type="button" disabled={pending || !questions.length} onClick={continueAssessment} className="inline-flex items-center gap-2 bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:cursor-wait disabled:opacity-60">
            {pending ? <><LoaderCircle size={16} className="animate-spin" />Submitting...</> : <>{step === pageCount - 1 ? 'Submit assessment' : 'Next'}<ArrowRight size={16} /></>}
          </button>
        </div>
      </div>
    </section>
  )
}