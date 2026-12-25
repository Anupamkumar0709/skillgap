'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { saveSurveyResponses, type SurveyAnswers } from '@/app/actions/survey'
import { ArrowLeft, ArrowRight, LoaderCircle, Save } from 'lucide-react'

const platformOptions = ['Coursera', 'Udemy', 'edX', 'LinkedIn Learning', 'YouTube', 'SWAYAM', 'NPTEL', 'Other']
const frequencies = ['Less than monthly', '1-3 times per month', 'Weekly', 'Several times per week', 'Daily']
const weeklyHours = ['Less than 1 hour', '1-3 hours', '4-6 hours', '7 or more hours']
const reasons = ['Career advancement', 'Academic study', 'Personal interest', 'Skill development', 'Other']
const likertLabels = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']

type Draft = Omit<SurveyAnswers, 'uses_platforms' | 'completed_course' | 'applied_knowledge' | 'perceived_usefulness'> & {
  uses_platforms: boolean | null
  completed_course: boolean | null
  applied_knowledge: boolean | null
  perceived_usefulness: number
}

const initial: Draft = {
  uses_platforms: null,
  platforms: [],
  frequency: '',
  hours_per_week: '',
  primary_platform: '',
  course_subject_categories: [],
  preferred_learning_format: '',
  completed_course: null,
  applied_knowledge: null,
  main_reason: '',
  perceived_usefulness: 0,
  academic_background: {},
  learning_behaviour: {},
  career_preparedness: {},
  certification: {},
  legal_awareness: {},
  barriers: {},
}

function BooleanChoice({ label, value, onChange }: { label: string; value: boolean | null | undefined; onChange: (value: boolean) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-slate-900">{label}</legend>
      <div className="mt-3 flex gap-3">
        {[true, false].map((choice) => (
          <label key={String(choice)} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 border px-4 py-2.5 text-sm ${value === choice ? 'border-teal-700 bg-teal-50 text-teal-950' : 'border-slate-300 bg-white text-slate-700'}`}>
            <input type="radio" checked={value === choice} onChange={() => onChange(choice)} className="accent-teal-700" />
            {choice ? 'Yes' : 'No'}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Likert({ label, value, onChange }: { label: string; value: number | undefined; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-slate-900">{label}</legend>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className={`grid min-h-14 cursor-pointer place-items-center border p-1 text-center text-xs ${value === score ? 'border-teal-700 bg-teal-50 text-teal-950' : 'border-slate-300 bg-white text-slate-700'}`}>
            <input type="radio" className="sr-only" checked={value === score} onChange={() => onChange(score)} />
            <span>{likertLabels[score - 1]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function setSection(draft: Draft, section: keyof Pick<Draft, 'academic_background' | 'learning_behaviour' | 'career_preparedness' | 'certification' | 'legal_awareness' | 'barriers'>, key: string, value: unknown): Draft {
  return { ...draft, [section]: { ...draft[section], [key]: value } }
}

export default function DigitalLearningSurvey() {
  const router = useRouter()
  const [answers, setAnswers] = useState<Draft>(() => {
    if (typeof window === 'undefined') return initial
    const saved = window.localStorage.getItem('p102-survey-draft')
    if (!saved) return initial
    try {
      return { ...initial, ...JSON.parse(saved) as Partial<Draft> }
    } catch {
      window.localStorage.removeItem('p102-survey-draft')
      return initial
    }
  })
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function saveDraft() {
    localStorage.setItem('p102-survey-draft', JSON.stringify(answers))
  }

  function submit() {
    setError(null)
    const usesPlatforms = answers.uses_platforms === true
    if (answers.uses_platforms === null) return setError('Complete the academic and platform-use sections before continuing.')
    if (usesPlatforms && (!answers.platforms.length || !answers.frequency || !answers.hours_per_week || !answers.primary_platform)) {
      return setError('Complete the applicable digital learning platform questions.')
    }
    if (!answers.main_reason || answers.perceived_usefulness < 1) return setError('Complete the learning behaviour and outcome questions.')

    startTransition(async () => {
      const submission: SurveyAnswers = {
        ...answers,
        uses_platforms: usesPlatforms,
        completed_course: answers.completed_course ?? false,
        applied_knowledge: answers.applied_knowledge ?? false,
        platforms: usesPlatforms ? answers.platforms : [],
        frequency: usesPlatforms ? answers.frequency : 'Never',
        hours_per_week: usesPlatforms ? answers.hours_per_week : '0 hours',
      }
      const result = await saveSurveyResponses(submission)
      if (result.error) return setError(result.error)
      localStorage.removeItem('p102-survey-draft')
      router.push('/assessment/setup')
    })
  }

  const sections = [
    <section key="background" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Section A · Academic background</p>
      {[
        ['programme', 'Programme'],
        ['department', 'Department or school'],
      ].map(([key, label]) => <label key={key} className="block text-sm font-semibold text-slate-900">{label}<input value={String(answers.academic_background[key] ?? '')} onChange={(event) => setAnswers((current) => setSection(current, 'academic_background', key, event.target.value))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal" /></label>)}
      <label className="block text-sm font-semibold text-slate-900">Academic year
        <select value={String(answers.academic_background.academic_year ?? '')} onChange={(event) => setAnswers((current) => setSection(current, 'academic_background', 'academic_year', event.target.value))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal"><option value="">Select year</option>{['First', 'Second', 'Third', 'Fourth', 'Postgraduate'].map((year) => <option key={year}>{year}</option>)}</select>
      </label>
      <BooleanChoice label="Have you previously completed an internship?" value={answers.academic_background.previous_internship as boolean | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'academic_background', 'previous_internship', value))} />
      <BooleanChoice label="Have you completed previous professional training?" value={answers.academic_background.previous_training as boolean | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'academic_background', 'previous_training', value))} />
    </section>,
    <section key="platform" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Section B · Digital learning platform use</p>
      <BooleanChoice label="Do you use digital learning platforms?" value={answers.uses_platforms} onChange={(value) => setAnswers((current) => ({ ...current, uses_platforms: value, platforms: value ? current.platforms : [], frequency: value ? current.frequency : '', hours_per_week: value ? current.hours_per_week : '' }))} />
      {answers.uses_platforms && <>
        <fieldset><legend className="text-sm font-semibold">Which platforms do you use? Select all that apply.</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{platformOptions.map((platform) => <label key={platform} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={answers.platforms.includes(platform)} onChange={(event) => setAnswers((current) => ({ ...current, platforms: event.target.checked ? [...current.platforms, platform] : current.platforms.filter((item) => item !== platform) }))} />{platform}</label>)}</div></fieldset>
        <label className="block text-sm font-semibold">Primary platform<select value={answers.primary_platform} onChange={(event) => setAnswers((current) => ({ ...current, primary_platform: event.target.value }))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal"><option value="">Select platform</option>{answers.platforms.map((platform) => <option key={platform}>{platform}</option>)}</select></label>
        <label className="block text-sm font-semibold">Usage frequency<select value={answers.frequency} onChange={(event) => setAnswers((current) => ({ ...current, frequency: event.target.value }))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal"><option value="">Select frequency</option>{frequencies.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="block text-sm font-semibold">Average weekly learning hours<select value={answers.hours_per_week} onChange={(event) => setAnswers((current) => ({ ...current, hours_per_week: event.target.value }))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal"><option value="">Select hours</option>{weeklyHours.map((value) => <option key={value}>{value}</option>)}</select></label>
      </>}
    </section>,
    <section key="behaviour" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Sections C-D · Learning behaviour and career preparedness</p>
      {['Career development motivation', 'Academic improvement motivation', 'Skill development motivation', 'Learning consistency', 'Ability to learn independently', 'Adaptability to online learning'].map((label) => <Likert key={label} label={label} value={answers.learning_behaviour[label] as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'learning_behaviour', label, value))} />)}
      {['Interview confidence', 'Workplace communication readiness', 'Practical problem-solving readiness', 'Internship readiness', 'Professional tool confidence', 'Teamwork readiness', 'Overall career preparedness'].map((label) => <Likert key={label} label={label} value={answers.career_preparedness[label] as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'career_preparedness', label, value))} />)}
      <label className="block text-sm font-semibold">Main reason for using digital learning<select value={answers.main_reason} onChange={(event) => setAnswers((current) => ({ ...current, main_reason: event.target.value }))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal"><option value="">Select reason</option>{reasons.map((value) => <option key={value}>{value}</option>)}</select></label>
      <Likert label="Overall usefulness of digital learning" value={answers.perceived_usefulness || undefined} onChange={(value) => setAnswers((current) => ({ ...current, perceived_usefulness: value }))} />
    </section>,
    <section key="certification" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Section E · Online certification credibility</p>
      <BooleanChoice label="Do you possess an online certificate?" value={answers.certification.has_certificate as boolean | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'certification', 'has_certificate', value))} />
      {answers.certification.has_certificate === true && <>
        <label className="block text-sm font-semibold">Issuing organizations<input value={String(answers.certification.issuers ?? '')} onChange={(event) => setAnswers((current) => setSection(current, 'certification', 'issuers', event.target.value))} className="mt-2 min-h-11 w-full border border-slate-300 px-3 font-normal" /></label>
        <Likert label="Certificate involved an assessed examination or practical task" value={answers.certification.assessed as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'certification', 'assessed', value))} />
        <Likert label="The certificate can be independently verified" value={answers.certification.verifiable as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'certification', 'verifiable', value))} />
      </>}
      <Likert label="I am aware that fake or misleading online certificates exist" value={answers.certification.fraud_awareness as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'certification', 'fraud_awareness', value))} />
    </section>,
    <section key="legal" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Section F · Legal and digital education awareness</p>
      {['Privacy policies and informed consent', 'Data sharing with third parties', 'Copyright and intellectual property', 'Unauthorized sharing of paid materials', 'Academic integrity', 'Consumer rights in paid online education', 'Ethical use of AI-generated content', 'Awareness of digital education regulations'].map((label) => <Likert key={label} label={label} value={answers.legal_awareness[label] as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'legal_awareness', label, value))} />)}
    </section>,
    <section key="barriers" className="space-y-6">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Section G · Barriers</p>
      {['Financial constraints', 'Limited internet access', 'Lack of awareness', 'Language barriers', 'Lack of motivation', 'Time constraints', 'Preference for traditional education', 'Concerns about certification credibility', 'Difficulty selecting reliable courses', 'Lack of practical learning opportunities'].map((label) => <Likert key={label} label={label} value={answers.barriers[label] as number | undefined} onChange={(value) => setAnswers((current) => setSection(current, 'barriers', label, value))} />)}
    </section>,
  ]

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-950 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">P102 research survey</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Digital learning research questionnaire</h1>
        <div className="mt-7 h-1.5 bg-slate-200"><div className="h-full bg-teal-700 transition-all" style={{ width: `${((step + 1) / sections.length) * 100}%` }} /></div>
        <div className="mt-7 border-y border-slate-200 bg-white px-5 py-6 sm:px-7">{sections[step]}</div>
        {error && <p className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0} className="inline-flex min-h-11 items-center gap-2 border border-slate-300 px-4 text-sm font-semibold disabled:opacity-40"><ArrowLeft size={16} />Back</button>
          <button type="button" onClick={saveDraft} className="inline-flex min-h-11 items-center gap-2 border border-slate-300 px-4 text-sm font-semibold"><Save size={16} />Save draft</button>
          {step < sections.length - 1 ? <button type="button" onClick={() => setStep((value) => value + 1)} className="inline-flex min-h-11 items-center gap-2 bg-teal-800 px-5 text-sm font-semibold text-white">Continue<ArrowRight size={16} /></button> : <button type="button" onClick={submit} disabled={pending} className="inline-flex min-h-11 items-center gap-2 bg-teal-800 px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? <><LoaderCircle size={16} className="animate-spin" />Saving</> : <>Submit survey<ArrowRight size={16} /></>}</button>}
        </div>
      </div>
    </main>
  )
}
