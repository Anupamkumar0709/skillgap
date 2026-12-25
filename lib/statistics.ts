export function mean(values: number[]) {
  if (!values.length) return null
  return values.reduce((total, value) => total + value, 0) / values.length
}

export function median(values: number[]) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

export function sampleVariance(values: number[]) {
  if (values.length < 2) return null
  const average = mean(values)!
  return values.reduce((total, value) => total + (value - average) ** 2, 0) / (values.length - 1)
}

export function sampleStandardDeviation(values: number[]) {
  const variance = sampleVariance(values)
  return variance === null ? null : Math.sqrt(variance)
}

export function quartile(values: number[], percentile: number) {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const position = (sorted.length - 1) * percentile
  const lower = Math.floor(position)
  const fraction = position - lower
  return sorted[lower + 1] === undefined
    ? sorted[lower]
    : sorted[lower] + fraction * (sorted[lower + 1] - sorted[lower])
}

export function interquartileRange(values: number[]) {
  const q1 = quartile(values, 0.25)
  const q3 = quartile(values, 0.75)
  return q1 === null || q3 === null ? null : q3 - q1
}

export function pearsonCorrelation(a: number[], b: number[]) {
  if (a.length !== b.length || a.length < 2) return null
  const meanA = mean(a)!
  const meanB = mean(b)!
  let sumAA = 0
  let sumBB = 0
  let sumAB = 0
  for (let index = 0; index < a.length; index += 1) {
    const deltaA = a[index] - meanA
    const deltaB = b[index] - meanB
    sumAA += deltaA * deltaA
    sumBB += deltaB * deltaB
    sumAB += deltaA * deltaB
  }
  if (sumAA === 0 || sumBB === 0) return null
  return sumAB / Math.sqrt(sumAA * sumBB)
}

export function welchDifference(a: number[], b: number[]) {
  if (a.length < 2 || b.length < 2) return null
  const meanA = mean(a)!
  const meanB = mean(b)!
  const varianceA = sampleVariance(a)!
  const varianceB = sampleVariance(b)!
  const standardErrorSquared = varianceA / a.length + varianceB / b.length
  if (standardErrorSquared === 0) return null
  const difference = meanA - meanB
  const pooledStandardDeviation = Math.sqrt(
    ((a.length - 1) * varianceA + (b.length - 1) * varianceB) / (a.length + b.length - 2),
  )
  const denominatorA = varianceA / a.length
  const denominatorB = varianceB / b.length
  const welchDegrees = standardErrorSquared ** 2 /
    ((denominatorA ** 2) / (a.length - 1) + (denominatorB ** 2) / (b.length - 1))
  const standardError = Math.sqrt(standardErrorSquared)
  const cohenD = pooledStandardDeviation === 0 ? null : difference / pooledStandardDeviation
  return { meanA, meanB, difference, standardError, welchDegrees, cohenD }
}
