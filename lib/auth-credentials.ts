export function normalizeLoginId(loginId: string) {
  return loginId.trim().toLowerCase()
}

export function isValidLoginId(loginId: string) {
  return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(loginId)
}

export function authEmailForLoginId(loginId: string) {
  return `${normalizeLoginId(loginId)}@login.skill-gap.invalid`
}