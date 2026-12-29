import Link from 'next/link'
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Clock3,
  ExternalLink,
  Gauge,
  GraduationCap,
  Layers3,
  Sparkles,
  Users,
} from 'lucide-react'
import type { CourseRecommendation } from '@/lib/course-recommendations'
import type { ReferenceCohortBenchmark } from '@/lib/reference-cohort'

export type CategoryResult = { category: string; correct: number; total: number; percentage: number }

export type ReviewQuestion = {
  id: string
  category: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  rationale: string | null
  correct_option: 'A' | 'B' | 'C' | 'D'
  selected_option: 'A' | 'B' | 'C' | 'D'
  is_correct: boolean
}

type ResultsDashboardProps = {
  score: number
  questionLimit: number
  categories: CategoryResult[]
  referenceBenchmark: ReferenceCohortBenchmark | null
  recommendations: CourseRecommendation[]
  attemptType: 'practice' | 'formal'
  reviewQuestions: ReviewQuestion[]
}

const disclaimer = 'This result reflects performance on a scenario-based assessment, not a complete measure of real-world employability. Formal rankings compare your score with the supplied de-identified P102 cohort and are descriptive, not causal.'

export default function ResultsDashboard({
  score,
  questionLimit,
  categories,
  referenceBenchmark,
  recommendations,
  attemptType,
  reviewQuestions,
}: ResultsDashboardProps) {
  const percentage = Math.round((score / questionLimit) * 100)
  const hasReferenceComparison = attemptType === 'formal' && referenceBenchmark !== null
  const strongest = [...categories].sort((a, b) => b.percentage - a.percentage)[0]
  const weakest = [...categories].sort((a, b) => a.percentage - b.percentage)[0]
  const comparisonData = hasReferenceComparison && referenceBenchmark ? [
    { name: 'Your score', percentage },
    { name: 'P102 cohort average', percentage: referenceBenchmark.averagePercentage },
    { name: 'Top P102 participant', percentage: referenceBenchmark.highestScore * 2 },
  ] : []

  return (
    <main className="app-canvas min-h-screen px-5 py-8 text-slate-950 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition hover:bg-white hover:text-indigo-800">
          <ArrowLeft size={16} />Workspace
        </Link>

        <header className="motion-rise mt-6 flex flex-wrap items-end justify-between gap-5 border-b border-slate-200/80 pb-6">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
              <BarChart3 size={15} />Assessment results
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your performance report</h1>
            <p className="mt-2 text-sm text-slate-500">A detailed view of this attempt and your skill development priorities.</p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${attemptType === 'formal' ? 'bg-teal-100 text-teal-900' : 'bg-slate-200 text-slate-700'}`}>
            {attemptType} attempt
          </span>
        </header>

        <section className="motion-rise mt-7 grid gap-4 xl:grid-cols-[1.05fr_1.95fr]">
          <article className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-teal-900 p-6 text-white shadow-xl shadow-indigo-950/15 sm:p-8">
            <div aria-hidden="true" className="motion-glow absolute -right-16 -top-20 size-64 rounded-full bg-teal-300/20 blur-3xl" />
            <div className="relative flex h-full flex-col justify-between gap-8 sm:flex-row sm:items-center xl:flex-col xl:items-start">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-200"><Sparkles size={14} />Overall result</p>
                <p className="mt-4 text-5xl font-semibold tracking-tight sm:text-6xl">
                  {score}<span className="ml-2 text-2xl font-medium text-slate-400">/ {questionLimit}</span>
                </p>
                <p className="mt-3 text-sm text-indigo-100">Correct answers on this assessment</p>
              </div>
              <div
                role="img"
                aria-label={`${percentage}% correct`}
                className="motion-float grid size-32 shrink-0 place-items-center rounded-full p-2 shadow-lg shadow-black/20 sm:size-36"
                style={{ background: `conic-gradient(#5eead4 ${percentage}%, rgba(255,255,255,0.13) ${percentage}% 100%)` }}
              >
                <div className="grid size-full place-items-center rounded-full bg-indigo-950 text-center">
                  <div><p className="text-3xl font-semibold">{percentage}%</p><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">score</p></div>
                </div>
              </div>
            </div>
          </article>
          <div className="motion-stagger grid gap-4 sm:grid-cols-2">
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-500"><Award size={16} className="text-amber-700" />Your rank</p>
              <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{hasReferenceComparison ? `#${referenceBenchmark.rank}` : '—'}</p>
              <p className="mt-2 text-sm text-slate-500">
                {hasReferenceComparison
                  ? `Among ${referenceBenchmark.participantCount} P102 reference participants`
                  : attemptType === 'practice' ? 'Practice attempts are not ranked' : 'P102 reference ranking unavailable'}
              </p>
            </article>
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-500"><Gauge size={16} className="text-sky-700" />Percentile</p>
              <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{hasReferenceComparison ? `${referenceBenchmark.percentile}%` : '—'}</p>
              <p className="mt-2 text-sm text-slate-500">{hasReferenceComparison ? 'Percentile in the P102 reference cohort' : 'Available for formal attempts'}</p>
            </article>
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-500"><Users size={16} className="text-violet-700" />P102 cohort average</p>
              <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{hasReferenceComparison ? `${referenceBenchmark.averagePercentage.toFixed(1)}%` : '—'}</p>
              <p className="mt-2 text-sm text-slate-500">{hasReferenceComparison ? 'Average across P102 reference participants' : 'Available after a completed formal attempt'}</p>
            </article>
            <article className="motion-rise hover-lift rounded-2xl border border-white bg-white/90 p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-500"><BarChart3 size={16} className="text-teal-700" />Top score</p>
              <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{hasReferenceComparison ? `${(referenceBenchmark.highestScore * 2).toFixed(1)}%` : '—'}</p>
              <p className="mt-2 text-sm text-slate-500">{hasReferenceComparison ? 'Highest P102 reference score' : 'Available after a completed formal attempt'}</p>
            </article>
          </div>
        </section>

        {attemptType === 'practice' && (
          <p className="mt-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm leading-6 text-sky-950">
            Practice results are for learning and are excluded from formal rankings and research comparisons.
          </p>
        )}

        <section className="motion-rise mt-8 grid gap-5 lg:grid-cols-2">
          <article className="hover-lift min-w-0 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
            <div className="flex items-end justify-between gap-3 border-b border-slate-100 pb-4">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-800">Skill profile</p><h2 className="mt-1 text-lg font-semibold">Category performance</h2></div>
              <span className="text-xs text-slate-400">Percent correct</span>
            </div>
            {categories.length ? (
              <div className="mt-2 divide-y divide-slate-100">
                {categories.map((category) => (
                  <div key={category.category} className="py-4">
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium text-slate-700">{category.category}</span>
                      <span className="shrink-0 text-sm font-semibold text-slate-900">{category.correct}/{category.total} <span className="text-slate-500">· {category.percentage}%</span></span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full transition-all ${category.percentage >= 70 ? 'bg-teal-600' : category.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${category.percentage}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="mt-6 text-sm text-slate-600">Category scores are not available.</p>}
          </article>
          <article className="hover-lift min-w-0 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
            <div className="flex items-end justify-between gap-3 border-b border-slate-100 pb-4">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">Benchmark</p><h2 className="mt-1 text-lg font-semibold">How your score compares</h2></div>
              {hasReferenceComparison && <span className="text-xs text-slate-400">{referenceBenchmark.participantCount} P102 participants</span>}
            </div>
            {hasReferenceComparison ? (
              <>
                <div className="mt-6 space-y-5" aria-label="P102 reference cohort score comparison">
                  {comparisonData.map((entry) => {
                    const barColor = entry.name === 'Your score'
                      ? 'bg-teal-600'
                      : entry.name === 'P102 cohort average'
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                    const value = Math.max(0, Math.min(entry.percentage, 100))
                    return (
                      <div key={entry.name}>
                        <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-slate-700">{entry.name}</span>
                          <span className="font-semibold tabular-nums text-slate-900">{entry.percentage.toFixed(1)}%</span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={entry.name} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
                          <div className={`h-full rounded-full transition-[width] duration-300 ease-out ${barColor}`} style={{ width: `${value}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <p className="text-xs leading-5 text-slate-500">Your score is normalized to /50 and compared with the supplied P102 records. Tied scores share a rank.</p>
              </>
            ) : (
              <div className="mt-5 flex min-h-56 flex-col items-center justify-center rounded-xl bg-slate-50 px-6 text-center">
                <Users size={24} className="text-slate-400" />
                <p className="mt-3 font-semibold text-slate-800">No formal comparison for this attempt</p>
                <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
                  {attemptType === 'practice' ? 'Practice attempts are intentionally kept separate from research rankings.' : 'The P102 reference records are not currently available.'}
                </p>
              </div>
            )}
          </article>
        </section>

        <section className="motion-stagger mt-8 grid gap-5 sm:grid-cols-2">
          <article className="motion-rise hover-lift rounded-2xl border border-white border-t-4 border-t-teal-500 bg-white/90 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-500">Strongest category</h2>
            <p className="mt-2 text-xl font-semibold">{strongest?.category ?? 'Not available'}</p>
            {strongest && <p className="mt-1 text-sm text-slate-600">{strongest.correct} of {strongest.total} correct ({strongest.percentage}%)</p>}
          </article>
          <article className="motion-rise hover-lift rounded-2xl border border-white border-t-4 border-t-amber-500 bg-white/90 p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-500">Priority category</h2>
            <p className="mt-2 text-xl font-semibold">{weakest?.category ?? 'Not available'}</p>
            {weakest && <p className="mt-1 text-sm text-slate-600">{weakest.correct} of {weakest.total} correct ({weakest.percentage}%)</p>}
          </article>
        </section>

        {attemptType === 'formal' && referenceBenchmark && (
          <section className="motion-rise mt-8 rounded-2xl border border-white bg-gradient-to-br from-white to-indigo-50/50 p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/70 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700">Learning comparison</p>
                <h2 className="mt-2 text-lg font-semibold">Online platform users vs. non-users</h2>
              </div>
              <span className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700">
                {referenceBenchmark.participantCount} P102 records
              </span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <article className="rounded-2xl border border-indigo-100 bg-white p-5">
                <p className="text-sm font-semibold text-indigo-800">Used an online platform</p>
                <p className="mt-3 text-3xl font-semibold">{referenceBenchmark.platformUsers.count}</p>
                <p className="mt-2 text-sm text-slate-500">
                  Average {referenceBenchmark.platformUsers.averagePercentage === null ? '—' : `${referenceBenchmark.platformUsers.averagePercentage.toFixed(1)}%`} · Best {referenceBenchmark.platformUsers.highestScore === null ? '—' : `${(referenceBenchmark.platformUsers.highestScore * 2).toFixed(1)}%`}
                </p>
              </article>
              <article className="rounded-2xl border border-teal-100 bg-white p-5">
                <p className="text-sm font-semibold text-teal-800">Did not use an online platform</p>
                <p className="mt-3 text-3xl font-semibold">{referenceBenchmark.platformNonUsers.count}</p>
                <p className="mt-2 text-sm text-slate-500">
                  Average {referenceBenchmark.platformNonUsers.averagePercentage === null ? '—' : `${referenceBenchmark.platformNonUsers.averagePercentage.toFixed(1)}%`} · Best {referenceBenchmark.platformNonUsers.highestScore === null ? '—' : `${(referenceBenchmark.platformNonUsers.highestScore * 2).toFixed(1)}%`}
                </p>
              </article>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">
              This comparison is descriptive and starts with available responses. The optional question is not required and platform use is not assumed to cause a higher score.
            </p>
          </section>
        )}

        <section className="motion-rise mt-8 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
          <div className="border-b border-slate-200 pb-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Paper review</p>
            <h2 className="mt-1 text-lg font-semibold">Questions and your answers</h2>
            <p className="mt-1 text-sm text-slate-500">Review each question, your selected answer, and the correct answer.</p>
          </div>
          {reviewQuestions.length ? (
            <ol className="motion-stagger mt-4 space-y-3">
              {reviewQuestions.map((question, index) => {
                const options = [
                  ['A', question.option_a],
                  ['B', question.option_b],
                  ['C', question.option_c],
                  ['D', question.option_d],
                ] as const
                return (
                  <li key={question.id} className="motion-rise rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="font-semibold leading-6">{index + 1}. {question.question_text}</p>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${question.is_correct ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                        {question.is_correct ? 'Correct' : 'Review'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">{question.category}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {options.map(([letter, text]) => {
                        const isCorrectAnswer = letter === question.correct_option
                        const isSelected = letter === question.selected_option
                        return (
                          <p key={letter} className={`rounded-xl border px-3 py-3 text-sm leading-5 ${
                            isCorrectAnswer ? 'border-emerald-300 bg-emerald-50 text-emerald-950 shadow-sm shadow-emerald-900/5'
                              : isSelected ? 'border-rose-300 bg-rose-50 text-rose-950 shadow-sm shadow-rose-900/5'
                                : 'border-slate-200 bg-white text-slate-600'
                          }`}>
                            <span className="font-semibold">{letter}.</span> {text}
                            {isSelected && <span className="ml-2 text-xs font-bold uppercase">Your answer</span>}
                            {isCorrectAnswer && <span className="ml-2 text-xs font-bold uppercase">Correct answer</span>}
                          </p>
                        )
                      })}
                    </div>
                    {question.rationale && <p className="mt-3 rounded-xl bg-indigo-50 px-3 py-3 text-sm leading-6 text-indigo-950"><strong>Explanation:</strong> {question.rationale}</p>}
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-slate-600">Question-level review is unavailable for this attempt.</p>
          )}
        </section>

        <section className="motion-rise mt-8">
          <div className="border-b border-slate-200 pb-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-teal-800"><GraduationCap size={15} />Personalized learning plan</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Recommended courses</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Recommendations for this report use its lower-scoring categories. These external courses do not share completion progress with this account.</p>
          </div>
          {recommendations.length ? (
            <div className="motion-stagger mt-5 grid gap-4 lg:grid-cols-3">
              {recommendations.map((course) => (
                <article key={`${course.category}-${course.title}`} className="motion-rise hover-lift flex min-h-72 flex-col rounded-2xl border border-white border-t-4 border-t-indigo-500 bg-white/95 p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-800">{course.category}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-6">{course.title}</h3>
                  <p className="mt-2 text-sm text-slate-500">{course.provider}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-2"><Clock3 size={14} /><dt className="sr-only">Duration</dt><dd>{course.duration}</dd></div>
                    <div className="flex items-center gap-2"><Layers3 size={14} /><dt className="sr-only">Difficulty</dt><dd>{course.difficulty}</dd></div>
                    <div className="flex items-center gap-2 sm:col-span-2"><BookOpen size={14} /><dt className="sr-only">Price</dt><dd>{course.price}</dd></div>
                  </dl>
                  <p className="mt-4 text-sm leading-6 text-slate-700"><strong>Why:</strong> {course.why}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700"><strong>Outcome:</strong> {course.outcome}</p>
                  <a href={course.url} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-teal-800 hover:text-teal-950">
                    View course <ExternalLink size={15} />
                  </a>
                  <p className="mt-2 text-[11px] text-slate-400">Source: {course.sourceLabel}</p>
                </article>
              ))}
            </div>
          ) : <p className="mt-5 border border-slate-200 bg-white p-5 text-sm text-slate-600">Course recommendations are unavailable until category scores are available.</p>}
        </section>

        {hasReferenceComparison && referenceBenchmark.topCandidates.length > 0 ? (
          <section className="motion-rise mt-8 rounded-2xl border border-white bg-white/90 p-5 shadow-sm sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-700">P102 reference cohort</p>
            <h2 className="mt-1 text-lg font-semibold">Reference participant leaderboard</h2>
            <p className="mt-1 text-sm text-slate-500">Ranks use the supplied de-identified P102 assessment records.</p>
            <div className="mt-5 divide-y divide-slate-100">
              {referenceBenchmark.topCandidates.map((candidate) => (
                <div key={candidate.studentId} className={`grid grid-cols-[3rem_1fr_7rem] items-center rounded-xl px-3 py-3 text-sm ${candidate.rank === 1 ? 'bg-amber-50/80' : ''}`}>
                  <span className={`font-semibold ${candidate.rank === 1 ? 'text-amber-700' : 'text-slate-400'}`}>#{candidate.rank}</span>
                  <span className="font-medium">{candidate.studentId}</span>
                  <span className="text-right font-semibold">{candidate.score}/50</span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {attemptType === 'formal' && !referenceBenchmark && (
          <p className="mt-8 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            P102 cohort rankings are unavailable until the reference records are loaded into the backend.
          </p>
        )}

        <p className="mt-8 border-l-2 border-slate-400 bg-slate-100 px-4 py-3 text-sm leading-6 text-slate-700">{disclaimer}</p>
        <Link className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-teal-800 hover:text-teal-950" href="/dashboard">
          <ArrowLeft size={15} />Return to workspace
        </Link>
      </div>
    </main>
  )
}
