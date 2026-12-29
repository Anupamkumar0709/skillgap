export type ReferenceCohortRecord = {
  participant_id: string
  correct_score: number
  platform: string | null
}

type CohortGroupSummary = {
  count: number
  averageScore: number | null
  averagePercentage: number | null
  highestScore: number | null
}

export type ReferenceCohortBenchmark = {
  participantCount: number
  scoreOutOf50: number
  rank: number
  percentile: number
  averageScore: number
  averagePercentage: number
  highestScore: number
  topCandidates: { studentId: string; score: number; rank: number }[]
  platformUsers: CohortGroupSummary
  platformNonUsers: CohortGroupSummary
}

function summarizeGroup(records: ReferenceCohortRecord[]): CohortGroupSummary {
  if (!records.length) return { count: 0, averageScore: null, averagePercentage: null, highestScore: null }
  const totalScore = records.reduce((total, record) => total + record.correct_score, 0)
  return {
    count: records.length,
    averageScore: Math.round((totalScore / records.length) * 10) / 10,
    averagePercentage: Math.round((totalScore * 2 / records.length) * 10) / 10,
    highestScore: Math.max(...records.map((record) => record.correct_score)),
  }
}

export function getReferenceCohortBenchmark(
  records: ReferenceCohortRecord[],
  score: number,
  questionLimit: number,
): ReferenceCohortBenchmark | null {
  if (!records.length || questionLimit <= 0) return null

  const scoreOutOf50 = (score / questionLimit) * 50
  const higherScores = records.filter((record) => record.correct_score > scoreOutOf50).length
  const lowerScores = records.filter((record) => record.correct_score < scoreOutOf50).length
  const tiedScores = records.length - higherScores - lowerScores
  const percentile = records.length <= 1
    ? 100
    : tiedScores
      ? ((lowerScores + (tiedScores - 1) / 2) / (records.length - 1)) * 100
      : (lowerScores / (records.length - 1)) * 100
  const topCandidates = [...records]
    .sort((left, right) => right.correct_score - left.correct_score || left.participant_id.localeCompare(right.participant_id))
    .slice(0, 5)
    .map((record) => ({
      studentId: record.participant_id,
      score: record.correct_score,
      rank: 1 + records.filter((candidate) => candidate.correct_score > record.correct_score).length,
    }))
  const totalScore = records.reduce((total, record) => total + record.correct_score, 0)
  const averageScore = Math.round((totalScore / records.length) * 10) / 10
  const averagePercentage = Math.round((totalScore * 2 / records.length) * 10) / 10

  return {
    participantCount: records.length,
    scoreOutOf50: Math.round(scoreOutOf50 * 10) / 10,
    rank: higherScores + 1,
    percentile: Math.round(Math.min(100, Math.max(0, percentile)) * 10) / 10,
    averageScore,
    averagePercentage,
    highestScore: Math.max(...records.map((record) => record.correct_score)),
    topCandidates,
    platformUsers: summarizeGroup(records.filter((record) => record.platform !== null)),
    platformNonUsers: summarizeGroup(records.filter((record) => record.platform === null)),
  }
}
