export const MIN_QUALIFYING_CONTRIBUTION_YEARS = 15
export const MIN_CONTRIBUTION_INDEX = 0.6
export const MAX_CONTRIBUTION_INDEX = 3.0
export const MAX_AGE = 100
export const MAX_CONTRIBUTION_YEARS = 70
export const MAX_SALARY_YUAN = 10_000_000
export const MAX_ACCOUNT_BALANCE_YUAN = 100_000_000

/**
 * 国发〔2005〕38号 个人账户养老金计发月数参考表（40-70 岁）
 * 重点参考值：50 岁 195 个月、55 岁 170 个月、60 岁 139 个月
 */
export const PAYOUT_MONTHS_TABLE: Record<number, number> = {
  40: 233,
  41: 230,
  42: 226,
  43: 223,
  44: 220,
  45: 216,
  46: 212,
  47: 208,
  48: 204,
  49: 199,
  50: 195,
  51: 190,
  52: 185,
  53: 180,
  54: 175,
  55: 170,
  56: 164,
  57: 158,
  58: 152,
  59: 145,
  60: 139,
  61: 132,
  62: 125,
  63: 117,
  64: 109,
  65: 101,
  66: 93,
  67: 84,
  68: 75,
  69: 65,
  70: 56,
}

export type ContributionTier = 'auto' | '0.6' | '0.8' | '1.0' | '1.5' | '2.0' | '3.0'

export interface PensionInput {
  currentAge: string
  retirementAge: string
  monthlySalary: string
  socialAvgSalary: string
  contributionYears: string
  personalAccountBalance: string
  contributionTier: ContributionTier
}

export type PensionErrorCode =
  | 'empty_current_age'
  | 'invalid_current_age'
  | 'negative_current_age'
  | 'zero_current_age'
  | 'current_age_out_of_range'
  | 'empty_retirement_age'
  | 'invalid_retirement_age'
  | 'negative_retirement_age'
  | 'zero_retirement_age'
  | 'retirement_age_out_of_range'
  | 'retirement_age_lt_current_age'
  | 'empty_monthly_salary'
  | 'invalid_monthly_salary'
  | 'negative_monthly_salary'
  | 'zero_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'empty_social_avg_salary'
  | 'invalid_social_avg_salary'
  | 'negative_social_avg_salary'
  | 'zero_social_avg_salary'
  | 'social_avg_salary_out_of_range'
  | 'empty_contribution_years'
  | 'invalid_contribution_years'
  | 'negative_contribution_years'
  | 'zero_contribution_years'
  | 'contribution_years_out_of_range'
  | 'empty_personal_account'
  | 'invalid_personal_account'
  | 'negative_personal_account'
  | 'personal_account_out_of_range'

export interface PensionError {
  code: PensionErrorCode
}

export interface PensionScenario {
  offsetYears: -5 | 0 | 5
  retirementAge: number
  eligible: boolean
  effectiveContributionYears: number
  payoutMonths: number
  payoutAgeUsed: number
  payoutClamped: boolean
  basicPensionMonthly: number
  personalPensionMonthly: number
  totalMonthly: number
  totalAnnual: number
  replacementRatePercent: number
  deltaMonthlyFromBase: number
  deltaPercentFromBase: number
}

export interface PensionResult {
  currentAge: number
  retirementAge: number
  yearsToRetirement: number
  monthlySalary: number
  socialAvgSalary: number
  contributionYears: number
  belowMinimumYearsWarning: boolean
  personalAccountBalance: number
  contributionTier: ContributionTier
  rawSalaryIndex: number
  contributionIndex: number
  payoutMonths: number
  payoutAgeUsed: number
  payoutClamped: boolean
  basicPensionMonthly: number
  personalPensionMonthly: number
  totalMonthly: number
  totalAnnual: number
  basicSharePercent: number
  personalSharePercent: number
  replacementRatePercent: number
  comparisons: PensionScenario[]
}

export type PensionOutcome =
  | { ok: true; data: PensionResult }
  | { ok: false; errors: PensionError[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

export function clampIndex(index: number): number {
  return Math.min(MAX_CONTRIBUTION_INDEX, Math.max(MIN_CONTRIBUTION_INDEX, index))
}

export function getPayoutMonths(age: number): {
  months: number
  payoutAgeUsed: number
  isClamped: boolean
} {
  const roundedAge = Math.round(age)
  const clampedAge = Math.min(70, Math.max(40, roundedAge))
  const isClamped = roundedAge < 40 || roundedAge > 70
  return {
    months: PAYOUT_MONTHS_TABLE[clampedAge],
    payoutAgeUsed: clampedAge,
    isClamped,
  }
}

interface NumericFieldRules {
  allowZero: boolean
  max: number
  codes: {
    empty: PensionErrorCode
    invalid: PensionErrorCode
    negative: PensionErrorCode
    zero?: PensionErrorCode
    outOfRange: PensionErrorCode
  }
}

function validateNumericField(
  raw: string,
  rules: NumericFieldRules,
  errors: PensionError[]
): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    errors.push({ code: rules.codes.empty })
    return null
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    errors.push({ code: rules.codes.invalid })
    return null
  }
  if (num < 0) {
    errors.push({ code: rules.codes.negative })
    return null
  }
  if (!rules.allowZero && num === 0 && rules.codes.zero) {
    errors.push({ code: rules.codes.zero })
    return null
  }
  if (num > rules.max) {
    errors.push({ code: rules.codes.outOfRange })
    return null
  }
  return num
}

function computePensionParts(
  socialAvgSalary: number,
  contributionIndex: number,
  contributionYears: number,
  personalAccountBalance: number,
  retirementAge: number
) {
  const payout = getPayoutMonths(retirementAge)
  // 基础养老金 = 当地社平工资 × (1 + 本人平均缴费指数) ÷ 2 × 缴费年限 × 1%
  const basicPensionMonthly = round2(
    ((socialAvgSalary * (1 + contributionIndex)) / 2) * contributionYears * 0.01
  )
  // 个人账户养老金 = 个人账户余额 ÷ 计发月数
  const personalPensionMonthly = round2(personalAccountBalance / payout.months)
  const totalMonthly = round2(basicPensionMonthly + personalPensionMonthly)
  const totalAnnual = round2(totalMonthly * 12)
  return {
    ...payout,
    basicPensionMonthly,
    personalPensionMonthly,
    totalMonthly,
    totalAnnual,
  }
}

export function calculatePension(input: PensionInput): PensionOutcome {
  const errors: PensionError[] = []

  const currentAge = validateNumericField(
    input.currentAge,
    {
      allowZero: false,
      max: MAX_AGE,
      codes: {
        empty: 'empty_current_age',
        invalid: 'invalid_current_age',
        negative: 'negative_current_age',
        zero: 'zero_current_age',
        outOfRange: 'current_age_out_of_range',
      },
    },
    errors
  )

  const retirementAge = validateNumericField(
    input.retirementAge,
    {
      allowZero: false,
      max: MAX_AGE,
      codes: {
        empty: 'empty_retirement_age',
        invalid: 'invalid_retirement_age',
        negative: 'negative_retirement_age',
        zero: 'zero_retirement_age',
        outOfRange: 'retirement_age_out_of_range',
      },
    },
    errors
  )

  const monthlySalary = validateNumericField(
    input.monthlySalary,
    {
      allowZero: false,
      max: MAX_SALARY_YUAN,
      codes: {
        empty: 'empty_monthly_salary',
        invalid: 'invalid_monthly_salary',
        negative: 'negative_monthly_salary',
        zero: 'zero_monthly_salary',
        outOfRange: 'monthly_salary_out_of_range',
      },
    },
    errors
  )

  const socialAvgSalary = validateNumericField(
    input.socialAvgSalary,
    {
      allowZero: false,
      max: MAX_SALARY_YUAN,
      codes: {
        empty: 'empty_social_avg_salary',
        invalid: 'invalid_social_avg_salary',
        negative: 'negative_social_avg_salary',
        zero: 'zero_social_avg_salary',
        outOfRange: 'social_avg_salary_out_of_range',
      },
    },
    errors
  )

  const contributionYears = validateNumericField(
    input.contributionYears,
    {
      allowZero: false,
      max: MAX_CONTRIBUTION_YEARS,
      codes: {
        empty: 'empty_contribution_years',
        invalid: 'invalid_contribution_years',
        negative: 'negative_contribution_years',
        zero: 'zero_contribution_years',
        outOfRange: 'contribution_years_out_of_range',
      },
    },
    errors
  )

  const personalAccountBalance = validateNumericField(
    input.personalAccountBalance,
    {
      allowZero: true,
      max: MAX_ACCOUNT_BALANCE_YUAN,
      codes: {
        empty: 'empty_personal_account',
        invalid: 'invalid_personal_account',
        negative: 'negative_personal_account',
        outOfRange: 'personal_account_out_of_range',
      },
    },
    errors
  )

  if (currentAge !== null && retirementAge !== null && retirementAge < currentAge) {
    errors.push({ code: 'retirement_age_lt_current_age' })
  }

  if (
    errors.length > 0 ||
    currentAge === null ||
    retirementAge === null ||
    monthlySalary === null ||
    socialAvgSalary === null ||
    contributionYears === null ||
    personalAccountBalance === null
  ) {
    return { ok: false, errors }
  }

  const rawSalaryIndex = round4(monthlySalary / socialAvgSalary)
  const contributionIndex =
    input.contributionTier === 'auto'
      ? round4(clampIndex(rawSalaryIndex))
      : Number(input.contributionTier)

  const base = computePensionParts(
    socialAvgSalary,
    contributionIndex,
    contributionYears,
    personalAccountBalance,
    retirementAge
  )

  const replacementRatePercent = round2((base.totalMonthly / monthlySalary) * 100)
  const basicSharePercent =
    base.totalMonthly > 0 ? round2((base.basicPensionMonthly / base.totalMonthly) * 100) : 0
  const personalSharePercent =
    base.totalMonthly > 0 ? round2(100 - basicSharePercent) : 0

  const offsets: Array<-5 | 0 | 5> = [-5, 0, 5]
  const comparisons: PensionScenario[] = offsets.map(offset => {
    const targetAge = round2(retirementAge + offset)
    const eligible = targetAge >= currentAge && targetAge > 0 && targetAge <= MAX_AGE
    const effectiveYears = round2(Math.max(0, contributionYears + offset))
    if (!eligible) {
      const payout = getPayoutMonths(Math.max(40, targetAge))
      return {
        offsetYears: offset,
        retirementAge: targetAge,
        eligible: false,
        effectiveContributionYears: effectiveYears,
        payoutMonths: payout.months,
        payoutAgeUsed: payout.payoutAgeUsed,
        payoutClamped: payout.isClamped,
        basicPensionMonthly: 0,
        personalPensionMonthly: 0,
        totalMonthly: 0,
        totalAnnual: 0,
        replacementRatePercent: 0,
        deltaMonthlyFromBase: 0,
        deltaPercentFromBase: 0,
      }
    }

    const scenario =
      offset === 0
        ? base
        : computePensionParts(
            socialAvgSalary,
            contributionIndex,
            effectiveYears,
            personalAccountBalance,
            targetAge
          )
    const deltaMonthly = round2(scenario.totalMonthly - base.totalMonthly)
    const deltaPercent =
      base.totalMonthly > 0 ? round2((deltaMonthly / base.totalMonthly) * 100) : 0

    return {
      offsetYears: offset,
      retirementAge: targetAge,
      eligible: true,
      effectiveContributionYears: effectiveYears,
      payoutMonths: scenario.months,
      payoutAgeUsed: scenario.payoutAgeUsed,
      payoutClamped: scenario.isClamped,
      basicPensionMonthly: scenario.basicPensionMonthly,
      personalPensionMonthly: scenario.personalPensionMonthly,
      totalMonthly: scenario.totalMonthly,
      totalAnnual: scenario.totalAnnual,
      replacementRatePercent: round2((scenario.totalMonthly / monthlySalary) * 100),
      deltaMonthlyFromBase: deltaMonthly,
      deltaPercentFromBase: deltaPercent,
    }
  })

  return {
    ok: true,
    data: {
      currentAge,
      retirementAge,
      yearsToRetirement: round2(retirementAge - currentAge),
      monthlySalary,
      socialAvgSalary,
      contributionYears,
      belowMinimumYearsWarning: contributionYears < MIN_QUALIFYING_CONTRIBUTION_YEARS,
      personalAccountBalance,
      contributionTier: input.contributionTier,
      rawSalaryIndex,
      contributionIndex,
      payoutMonths: base.months,
      payoutAgeUsed: base.payoutAgeUsed,
      payoutClamped: base.isClamped,
      basicPensionMonthly: base.basicPensionMonthly,
      personalPensionMonthly: base.personalPensionMonthly,
      totalMonthly: base.totalMonthly,
      totalAnnual: base.totalAnnual,
      basicSharePercent,
      personalSharePercent,
      replacementRatePercent,
      comparisons,
    },
  }
}
