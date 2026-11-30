export type RetirementCategory = 'male' | 'female_cadre' | 'female_worker'

export type RetirementErrorCode =
  | 'empty_birth'
  | 'invalid_birth'
  | 'birth_in_future'
  | 'empty_gender'

export interface RetirementError {
  code: RetirementErrorCode
}

export interface TodayRef {
  year: number
  month: number
  day: number
}

export interface ParsedBirthDate {
  year: number
  month: number
  day?: number
  yearMonthIso: string
  inputIso: string
}

export interface RetirementAgeInput {
  birthInput: string
  gender: RetirementCategory | ''
  today?: TodayRef
}

export type PolicyStage = 'before_reform' | 'transition' | 'full_target'

export interface CohortPolicyRule {
  category: RetirementCategory
  originalAgeYears: number
  targetAgeYears: number
  transitionStartYear: number
  transitionEndYear: number
  stepBirthMonths: number
  maxDelayMonths: number
}

export interface RetirementCohortResult {
  category: RetirementCategory
  originalAgeYears: number
  targetAgeYears: number
  delayMonths: number
  delayYearsPart: number
  delayMonthsPart: number
  retirementAgeYears: number
  retirementAgeMonths: number
  retirementTotalAgeMonths: number
  retireYear: number
  retireMonth: number
  retireYearMonthIso: string
  policyStage: PolicyStage
  isRetired: boolean
  isCurrentMonthRetirement: boolean
  remainingTotalMonths: number
  remainingYears: number
  remainingMonths: number
  elapsedTotalMonths: number
  elapsedYears: number
  elapsedMonths: number
}

export interface RetirementAgeResult {
  birth: ParsedBirthDate
  today: TodayRef
  selectedCategory: RetirementCategory
  selected: RetirementCohortResult
  allCohorts: RetirementCohortResult[]
}

export type RetirementAgeOutcome =
  | { ok: true; data: RetirementAgeResult }
  | { ok: false; errors: RetirementError[] }

export const POLICY_RULES: Record<RetirementCategory, CohortPolicyRule> = {
  male: {
    category: 'male',
    originalAgeYears: 60,
    targetAgeYears: 63,
    transitionStartYear: 1965,
    transitionEndYear: 1976,
    stepBirthMonths: 4,
    maxDelayMonths: 36,
  },
  female_cadre: {
    category: 'female_cadre',
    originalAgeYears: 55,
    targetAgeYears: 58,
    transitionStartYear: 1970,
    transitionEndYear: 1981,
    stepBirthMonths: 4,
    maxDelayMonths: 36,
  },
  female_worker: {
    category: 'female_worker',
    originalAgeYears: 50,
    targetAgeYears: 55,
    transitionStartYear: 1975,
    transitionEndYear: 1984,
    stepBirthMonths: 2,
    maxDelayMonths: 60,
  },
}

const COHORT_ORDER: RetirementCategory[] = ['male', 'female_cadre', 'female_worker']

export function getTodayRef(): TodayRef {
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  }
}

export function formatYearMonth(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`
}

export function formatFullDate(year: number, month: number, day: number): string {
  return `${formatYearMonth(year, month)}-${String(day).padStart(2, '0')}`
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function parseBirthDateInput(
  raw: string
): { ok: true; data: ParsedBirthDate } | { ok: false; code: 'empty_birth' | 'invalid_birth' } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, code: 'empty_birth' }
  }

  let year: number
  let month: number
  let day: number | undefined

  const sepMatch = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?$/.exec(trimmed)
  const compactMatch = /^(\d{4})(\d{2})(\d{2})?$/.exec(trimmed)

  if (sepMatch) {
    year = Number(sepMatch[1])
    month = Number(sepMatch[2])
    day = sepMatch[3] !== undefined ? Number(sepMatch[3]) : undefined
  } else if (compactMatch) {
    year = Number(compactMatch[1])
    month = Number(compactMatch[2])
    day = compactMatch[3] !== undefined ? Number(compactMatch[3]) : undefined
  } else {
    return { ok: false, code: 'invalid_birth' }
  }

  if (!Number.isInteger(year) || !Number.isInteger(month) || year < 1900 || month < 1 || month > 12) {
    return { ok: false, code: 'invalid_birth' }
  }

  if (day !== undefined) {
    const maxDay = getDaysInMonth(year, month)
    if (!Number.isInteger(day) || day < 1 || day > maxDay) {
      return { ok: false, code: 'invalid_birth' }
    }
  }

  const yearMonthIso = formatYearMonth(year, month)
  const inputIso = day !== undefined ? formatFullDate(year, month, day) : yearMonthIso

  return {
    ok: true,
    data: {
      year,
      month,
      day,
      yearMonthIso,
      inputIso,
    },
  }
}

export function isBirthInFuture(birth: ParsedBirthDate, today: TodayRef): boolean {
  if (birth.year > today.year) return true
  if (birth.year < today.year) return false
  if (birth.month > today.month) return true
  if (birth.month < today.month) return false
  if (birth.day !== undefined) {
    return birth.day > today.day
  }
  return false
}

export function computeCohortRetirement(
  birth: ParsedBirthDate,
  category: RetirementCategory,
  today: TodayRef
): RetirementCohortResult {
  const rule = POLICY_RULES[category]

  let delayMonths = 0
  let policyStage: PolicyStage = 'before_reform'

  if (birth.year < rule.transitionStartYear) {
    delayMonths = 0
    policyStage = 'before_reform'
  } else if (birth.year > rule.transitionEndYear) {
    delayMonths = rule.maxDelayMonths
    policyStage = 'full_target'
  } else {
    const monthsSinceStart = (birth.year - rule.transitionStartYear) * 12 + (birth.month - 1)
    delayMonths = Math.min(
      rule.maxDelayMonths,
      Math.floor(monthsSinceStart / rule.stepBirthMonths) + 1
    )
    policyStage = 'transition'
  }

  const retirementTotalAgeMonths = rule.originalAgeYears * 12 + delayMonths
  const retirementAgeYears = Math.floor(retirementTotalAgeMonths / 12)
  const retirementAgeMonths = retirementTotalAgeMonths % 12

  const birthTotalMonths = birth.year * 12 + (birth.month - 1)
  const retireTotalMonths = birthTotalMonths + retirementTotalAgeMonths
  const retireYear = Math.floor(retireTotalMonths / 12)
  const retireMonth = (retireTotalMonths % 12) + 1
  const retireYearMonthIso = formatYearMonth(retireYear, retireMonth)

  const todayTotalMonths = today.year * 12 + (today.month - 1)
  const diffMonths = retireTotalMonths - todayTotalMonths

  const isCurrentMonthRetirement = diffMonths === 0
  const isRetired = diffMonths <= 0

  const remainingTotalMonths = diffMonths > 0 ? diffMonths : 0
  const remainingYears = Math.floor(remainingTotalMonths / 12)
  const remainingMonths = remainingTotalMonths % 12

  const elapsedTotalMonths = diffMonths < 0 ? -diffMonths : 0
  const elapsedYears = Math.floor(elapsedTotalMonths / 12)
  const elapsedMonths = elapsedTotalMonths % 12

  return {
    category,
    originalAgeYears: rule.originalAgeYears,
    targetAgeYears: rule.targetAgeYears,
    delayMonths,
    delayYearsPart: Math.floor(delayMonths / 12),
    delayMonthsPart: delayMonths % 12,
    retirementAgeYears,
    retirementAgeMonths,
    retirementTotalAgeMonths,
    retireYear,
    retireMonth,
    retireYearMonthIso,
    policyStage,
    isRetired,
    isCurrentMonthRetirement,
    remainingTotalMonths,
    remainingYears,
    remainingMonths,
    elapsedTotalMonths,
    elapsedYears,
    elapsedMonths,
  }
}

export function calculateRetirementAge(input: RetirementAgeInput): RetirementAgeOutcome {
  const today = input.today ?? getTodayRef()
  const errors: RetirementError[] = []

  const parsedBirth = parseBirthDateInput(input.birthInput)
  if (!parsedBirth.ok && 'code' in parsedBirth) {
    errors.push({ code: parsedBirth.code })
  } else if (parsedBirth.ok && 'data' in parsedBirth && isBirthInFuture(parsedBirth.data, today)) {
    errors.push({ code: 'birth_in_future' })
  }

  if (!input.gender) {
    errors.push({ code: 'empty_gender' })
  }

  if (errors.length > 0 || !parsedBirth.ok || !('data' in parsedBirth) || !input.gender) {
    return { ok: false, errors }
  }

  const allCohorts = COHORT_ORDER.map(category =>
    computeCohortRetirement(parsedBirth.data, category, today)
  )
  const selected = allCohorts.find(c => c.category === input.gender) ?? allCohorts[0]

  return {
    ok: true,
    data: {
      birth: parsedBirth.data,
      today,
      selectedCategory: input.gender,
      selected,
      allCohorts,
    },
  }
}
