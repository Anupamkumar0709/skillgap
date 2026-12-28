'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { submitMCQAssessment } from '@/app/actions/assessment'
import { saveFormalLearningContext } from '@/app/actions/assessment'
import { ArrowLeft, ArrowRight, Check, CircleHelp, Laptop, LoaderCircle, Sparkles, Target } from 'lucide-react'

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
  attemptType: 'practice' | 'formal'
  initialLearningContext: {
    usedPlatform: boolean | null
    platformName: string
    learningHelp: string
  } | null
}

const options = [
  { key: 'A', field: 'option_a' },
  { key: 'B', field: 'option_b' },
  { key: 'C', field: 'option_c' },
  { key: 'D', field: 'option_d' },
] as const

export default function Questionnaire({ assessmentId, questions, initialResponses, attemptType, initialLearningContext }: Props) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => Object.fromEntries(initialResponses.map((response) => [response.question_id, response.selected_option])),
  )
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [contextPending, startContextTransition] = useTransition()
  const [usedPlatform, setUsedPlatform] = useState<boolean | null>(initialLearningContext?.usedPlatform ?? null)
  const [platformName, setPlatformName] = useState(initialLearningContext?.platformName ?? '')
  const [learningHelp, setLearningHelp] = useState(initialLearningContext?.learningHelp ?? '')
  const [contextSaved, setContextSaved] = useState(false)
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
      const result = await submitMCQAssessment(
        assessmentId,
        answers,
        attemptType === 'formal'
          ? { usedPlatform, platformName, learningHelp }
          : null,
      )
      if (result.error) {
        setError(result.error)
        return
      }
      router.push(`/results/${assessmentId}`)
    })
  }

  function saveLearningContext() {
    if (attemptType !== 'formal') return
    setError(null)
    startContextTransition(async () => {
      const result = await saveFormalLearningContext(assessmentId, {
        usedPlatform,
        platformName,
        learningHelp,
      })
      if (result.error) {
        setError(result.error)
        return
      }
      setContextSaved(true)
    })
  }

  return (
    <section className="mx-auto max-w-5xl pb-32">
      <header className="motion-rise relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-teal-900 p-6 text-white shadow-xl shadow-indigo-950/15 sm:p-8">
        <div aria-hidden="true" className="motion-float absolute -right-10 -top-16 size-56 rounded-full bg-cyan-300/10 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-20 right-1/3 size-48 rounded-full bg-violet-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-200"><Sparkles size={15} />P102 · Skill challenge</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Think it through. Make your move.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
              Work through realistic situations and choose the response you think would work best. Your progress is tracked as you go.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-indigo-200">Challenge progress</p>
            <p className="mt-1 text-lg font-semibold">{answeredCount}<span className="mx-1 text-indigo-300">/</span>{questions.length}<span className="ml-2 text-sm font-medium text-indigo-200">answered</span></p>
          </div>
        </div>
      </header>

      {attemptType === 'formal' && (
        <section className="motion-rise mb-5 rounded-2xl border border-indigo-200 bg-gradient-to-br from-white to-indigo-50/70 p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><Laptop size={20} /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700">Before the formal assessment</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">Did online learning help prepare you?</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">This question is optional. It helps compare students who used an online learning platform with those who did not.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setUsedPlatform(true)} className={`min-h-11 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${usedPlatform === true ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'}`}>
              Yes, I used an online platform
            </button>
            <button type="button" onClick={() => { setUsedPlatform(false); setPlatformName(''); setLearningHelp('') }} className={`min-h-11 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${usedPlatform === false ? 'border-teal-500 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'}`}>
              No, I did not use one
            </button>
          </div>
          {usedPlatform === true && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                Platform or course provider (optional)
                <input value={platformName} onChange={(event) => setPlatformName(event.target.value)} maxLength={120} placeholder="For example: Coursera, YouTube, NPTEL" className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                How did it help you? (optional)
                <input value={learningHelp} onChange={(event) => setLearningHelp(event.target.value)} maxLength={300} placeholder="Explain briefly, for example: practice and worked examples" className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
              </label>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" disabled={contextPending} onClick={saveLearningContext} className="min-h-10 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-60">
              {contextPending ? 'Saving...' : contextSaved ? 'Saved' : 'Save optional response'}
            </button>
            {contextSaved && <span className="text-xs font-semibold text-teal-700">Your learning context has been saved.</span>}
          </div>
        </section>
      )}

      <div className="motion-rise rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><Target size={19} /></span>
            <div><p className="text-sm font-semibold text-slate-900">Your progress</p><p className="text-xs text-slate-500">Page {step + 1} of {pageCount}</p></div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="rounded-full bg-teal-50 px-3 py-1.5 text-teal-800">{progress}% complete</span>
            <span>{Math.min((step + 1) * pageSize, questions.length)} / {questions.length}</span>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Assessment progress">
          <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-teal-400 transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: pageCount }, (_, index) => <span key={index} className={`h-1.5 flex-1 rounded-full transition-colors ${index <= step ? 'bg-indigo-500' : 'bg-slate-100'}`} />)}
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {currentQuestions.map((question, index) => (
          <fieldset key={question.id} className="motion-question hover-lift rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" style={{ animationDelay: `${Math.min(index, 7) * 65}ms` }}>
            <legend className="sr-only">Question {step * pageSize + index + 1}: {question.question_text}</legend>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-600/20">{String(step * pageSize + index + 1).padStart(2, '0')}</span>
                <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800">{question.category}</span>
              </div>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${answers[question.id] ? 'text-teal-700' : 'text-slate-400'}`}>
                {answers[question.id] ? <><Check size={14} />Answer selected</> : <><CircleHelp size={14} />Choose one response</>}
              </span>
            </div>
            <p className="mt-5 max-w-4xl text-lg font-semibold leading-7 text-slate-900 sm:text-xl">{question.question_text}</p>
            <p className="mt-1 text-xs text-slate-500">Select the strongest response</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {options.map(({ key, field }) => {
                const selected = answers[question.id] === key
                return (
                  <label key={key} className={`quiz-choice flex min-h-[4.25rem] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm leading-6 sm:p-4 ${selected ? 'answer-pop border-indigo-400 bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-950 shadow-sm shadow-indigo-900/5' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                    <input
                      type="radio"
                      name={question.id}
                      value={key}
                      checked={selected}
                      onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: key }))}
                      className="sr-only"
                    />
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold transition ${selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {selected ? <Check size={15} strokeWidth={3} /> : key}
                    </span>
                    <span className="pt-1">{question[field]}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      {error && <p className="motion-rise mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800" role="alert">{error}</p>}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/70 bg-white/85 px-4 py-3 shadow-[0_-14px_40px_-28px_rgba(15,23,42,0.45)] backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button type="button" disabled={step === 0 || pending} onClick={() => setStep((page) => page - 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-40">
            <ArrowLeft size={16} /> Back
          </button>
          <p className="hidden text-xs font-medium text-slate-400 sm:block">One thoughtful answer at a time</p>
          <button type="button" disabled={pending || !questions.length} onClick={continueAssessment} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-700/20 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700 hover:shadow-indigo-700/30 disabled:cursor-wait disabled:opacity-60">
            {pending ? <><LoaderCircle size={16} className="animate-spin" />Submitting...</> : <>{step === pageCount - 1 ? 'Finish challenge' : 'Continue'}<ArrowRight size={16} /></>}
          </button>
        </div>
      </div>
    </section>
  )
}