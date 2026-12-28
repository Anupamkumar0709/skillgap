import referenceCohort from '@/lib/data/p102-reference-cohort.json'

type CohortRecord = (typeof referenceCohort.records)[number]

type CohortGroupSummary = {
  count: number
  averageScore: number | null
  highestScore: number | null
}

export type ReferenceCohortBenchmark = {
  participantCount: number
  scoreOutOf50: number
  rank: number
  percentile: number
  averageScore: number
  highestScore: number
  topCandidates: { studentId: string; score: number; rank: number }[]
  platformUsers: CohortGroupSummary
  platformNonUsers: CohortGroupSummary
}

function summarizeGroup(records: CohortRecord[]): CohortGroupSummary {
  if (!records.length) return { count: 0, averageScore: null, highestScore: null }
  return {
    count: records.length,
    averageScore: Math.round(
      (records.reduce((total, record) => total + record.score, 0) / records.length) * 10,
    ) / 10,
    highestScore: Math.max(...records.map((record) => record.score)),
  }
}

export function getReferenceCohortBenchmark(
  score: number,
  questionLimit: number,
): ReferenceCohortBenchmark {
  const records = referenceCohort.records
  const scoreOutOf50 = (score / questionLimit) * 50
  const higherScores = records.filter((record) => record.score > scoreOutOf50).length
  const lowerScores = records.filter((record) => record.score < scoreOutOf50).length
  const tiedScores = records.length - higherScores - lowerScores
  const percentile = records.length <= 1
    ? 100
    : tiedScores
      ? ((lowerScores + (tiedScores - 1) / 2) / (records.length - 1)) * 100
      : (lowerScores / (records.length - 1)) * 100
  const topCandidates = [...records]
    .sort((left, right) => right.score - left.score || left.studentId.localeCompare(right.studentId))
    .slice(0, 5)
    .map((record) => ({
      studentId: record.studentId,
      score: record.score,
      rank: 1 + records.filter((candidate) => candidate.score > record.score).length,
    }))
  const roundedAverage = Math.round(
    (records.reduce((total, record) => total + record.score, 0) / records.length) * 10,
  ) / 10

  return {
    participantCount: records.length,
    scoreOutOf50: Math.round(scoreOutOf50 * 10) / 10,
    rank: higherScores + 1,
    percentile: Math.round(Math.min(100, Math.max(0, percentile)) * 10) / 10,
    averageScore: roundedAverage,
    highestScore: Math.max(...records.map((record) => record.score)),
    topCandidates,
    platformUsers: summarizeGroup(records.filter((record) => record.platform !== null)),
    platformNonUsers: summarizeGroup(records.filter((record) => record.platform === null)),
  }
}
