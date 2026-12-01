export const BASE_FLOOR_RATIO = 0.6
export const BASE_CEILING_RATIO = 3.0
export const MAX_SALARY_YUAN = 10_000_000

export type InsuranceKey = 'pension' | 'medical' | 'unemployment' | 'injury' | 'maternity'

export type BaseMode = 'auto' | 'manual'

export interface InsuranceRateItem {
  personal: string
  employer: string
}

export type InsuranceRatesInput = Record<InsuranceKey, InsuranceRateItem>

export const DEFAULT_SOCIAL_AVG_SALARY = '9000'
export const DEFAULT_MONTHLY_SALARY = '10000'

export const DEFAULT_INSURANCE_RATES: InsuranceRatesInput = {
  pension: { personal: '8', employer: '16' },
  medical: { personal: '2', employer: '8' },
  unemployment: { personal: '0.5', employer: '0.5' },
  injury: { personal: '0', employer: '0.4' },
  maternity: { personal: '0', employer: '0.8' },
}

export interface SocialInsuranceInput {
  monthlySalary: string
  socialAvgSalary: string
  baseMode: BaseMode
  manualBase: string
  rates: InsuranceRatesInput
}

export type SocialInsuranceErrorCode =
  | 'empty_monthly_salary'
  | 'invalid_monthly_salary'
  | 'non_positive_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'empty_social_avg_salary'
  | 'invalid_social_avg_salary'
  | 'non_positive_social_avg_salary'
  | 'social_avg_salary_out_of_range'
  | 'empty_manual_base'
  | 'invalid_manual_base'
  | 'non_positive_manual_base'
  | 'manual_base_below_floor'
  | 'manual_base_above_ceiling'
  | 'invalid_rate'
  | 'negative_rate'
  | 'rate_exceeds_100'

export interface InsuranceItemBreakdown {
  key: InsuranceKey
  base: number
  personalRate: number
  employerRate: number
  personalAmount: number
  employerAmount: number
  itemTotal: number
}

export type BaseClampStatus = 'normal' | 'floored' | 'capped' | 'manual'

export interface SocialInsuranceResult {
  monthlySalary: number
  socialAvgSalary: number
  baseFloor: number
  baseCeiling: number
  contributionBase: number
  baseMode: BaseMode
  baseClampStatus: BaseClampStatus
  items: InsuranceItemBreakdown[]
  personalRateTotal: number
  employerRateTotal: number
  combinedRateTotal: number
  personalTotal: number
  employerTotal: number
  grandTotal: number
  netSalaryAfterSocial: number
  personalExceedsSalary: boolean
  personalToSalaryPercent: number
  employerToSalaryPercent: number
  totalToSalaryPercent: number
  netToSalaryPercent: number
  annualPersonalTotal: number
  annualEmployerTotal: number
  annualGrandTotal: number
}

export type SocialInsuranceOutcome =
  | { ok: true; data: SocialInsuranceResult }
  | { ok: false; errors: SocialInsuranceErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseRateValue(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

export function computeBaseBounds(socialAvgSalary: number): { floor: number; ceiling: number } {
  return {
    floor: round2(socialAvgSalary * BASE_FLOOR_RATIO),
    ceiling: round2(socialAvgSalary * BASE_CEILING_RATIO),
  }
}

export function clampContributionBase(
  salary: number,
  floor: number,
  ceiling: number
): { base: number; status: Exclude<BaseClampStatus, 'manual'> } {
  if (salary < floor) {
    return { base: floor, status: 'floored' }
  }
  if (salary > ceiling) {
    return { base: ceiling, status: 'capped' }
  }
  return { base: round2(salary), status: 'normal' }
}

const INSURANCE_ORDER: readonly InsuranceKey[] = [
  'pension',
  'medical',
  'unemployment',
  'injury',
  'maternity',
]

export function calculateSocialInsurance(input: SocialInsuranceInput): SocialInsuranceOutcome {
  const errors: SocialInsuranceErrorCode[] = []

  // Validate monthly salary
  const salaryTrimmed = input.monthlySalary.trim()
  let parsedSalary: number | null = null
  if (salaryTrimmed === '') {
    errors.push('empty_monthly_salary')
  } else {
    const val = parseFiniteNumber(salaryTrimmed)
    if (val === null) {
      errors.push('invalid_monthly_salary')
    } else if (val <= 0) {
      errors.push('non_positive_monthly_salary')
    } else if (val > MAX_SALARY_YUAN) {
      errors.push('monthly_salary_out_of_range')
    } else {
      parsedSalary = round2(val)
    }
  }

  // Validate local social average salary
  const avgTrimmed = input.socialAvgSalary.trim()
  let parsedAvg: number | null = null
  if (avgTrimmed === '') {
    errors.push('empty_social_avg_salary')
  } else {
    const val = parseFiniteNumber(avgTrimmed)
    if (val === null) {
      errors.push('invalid_social_avg_salary')
    } else if (val <= 0) {
      errors.push('non_positive_social_avg_salary')
    } else if (val > MAX_SALARY_YUAN) {
      errors.push('social_avg_salary_out_of_range')
    } else {
      parsedAvg = round2(val)
    }
  }

  // Compute bounds if socialAvgSalary is valid
  const bounds = parsedAvg !== null ? computeBaseBounds(parsedAvg) : null

  // Validate manual base if in manual mode
  let parsedManualBase: number | null = null
  if (input.baseMode === 'manual') {
    const baseTrimmed = input.manualBase.trim()
    if (baseTrimmed === '') {
      errors.push('empty_manual_base')
    } else {
      const val = parseFiniteNumber(baseTrimmed)
      if (val === null) {
        errors.push('invalid_manual_base')
      } else if (val <= 0) {
        errors.push('non_positive_manual_base')
      } else if (bounds !== null) {
        const rounded = round2(val)
        if (rounded < bounds.floor) {
          errors.push('manual_base_below_floor')
        } else if (rounded > bounds.ceiling) {
          errors.push('manual_base_above_ceiling')
        } else {
          parsedManualBase = rounded
        }
      }
    }
  }

  // Validate rates
  const parsedRates: Record<InsuranceKey, { personal: number; employer: number }> = {
    pension: { personal: 0, employer: 0 },
    medical: { personal: 0, employer: 0 },
    unemployment: { personal: 0, employer: 0 },
    injury: { personal: 0, employer: 0 },
    maternity: { personal: 0, employer: 0 },
  }

  for (const key of INSURANCE_ORDER) {
    const item = input.rates[key]
    // Injury and maternity personal contribution are not paid by individual (0%)
    const pRate = key === 'injury' || key === 'maternity' ? 0 : parseRateValue(item.personal)
    const eRate = parseRateValue(item.employer)

    if (pRate === null || eRate === null) {
      errors.push('invalid_rate')
    } else {
      if (pRate < 0 || eRate < 0) {
        errors.push('negative_rate')
      }
      if (pRate > 100 || eRate > 100) {
        errors.push('rate_exceeds_100')
      }
      parsedRates[key] = {
        personal: pRate,
        employer: eRate,
      }
    }
  }

  if (errors.length > 0 || parsedSalary === null || parsedAvg === null || bounds === null) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  let contributionBase: number
  let baseClampStatus: BaseClampStatus
  if (input.baseMode === 'manual' && parsedManualBase !== null) {
    contributionBase = parsedManualBase
    baseClampStatus = 'manual'
  } else {
    const clamped = clampContributionBase(parsedSalary, bounds.floor, bounds.ceiling)
    contributionBase = clamped.base
    baseClampStatus = clamped.status
  }

  const items: InsuranceItemBreakdown[] = INSURANCE_ORDER.map(key => {
    const pRate = parsedRates[key].personal
    const eRate = parsedRates[key].employer
    const pAmt = round2((contributionBase * pRate) / 100)
    const eAmt = round2((contributionBase * eRate) / 100)
    return {
      key,
      base: contributionBase,
      personalRate: pRate,
      employerRate: eRate,
      personalAmount: pAmt,
      employerAmount: eAmt,
      itemTotal: round2(pAmt + eAmt),
    }
  })

  const personalRateTotal = round2(items.reduce((acc, it) => acc + it.personalRate, 0))
  const employerRateTotal = round2(items.reduce((acc, it) => acc + it.employerRate, 0))
  const combinedRateTotal = round2(personalRateTotal + employerRateTotal)

  const personalTotal = round2(items.reduce((acc, it) => acc + it.personalAmount, 0))
  const employerTotal = round2(items.reduce((acc, it) => acc + it.employerAmount, 0))
  const grandTotal = round2(personalTotal + employerTotal)

  const personalExceedsSalary = personalTotal > parsedSalary
  const netSalaryAfterSocial = round2(Math.max(0, parsedSalary - personalTotal))

  const personalToSalaryPercent = round2((personalTotal / parsedSalary) * 100)
  const employerToSalaryPercent = round2((employerTotal / parsedSalary) * 100)
  const totalToSalaryPercent = round2((grandTotal / parsedSalary) * 100)
  const netToSalaryPercent = round2((netSalaryAfterSocial / parsedSalary) * 100)

  return {
    ok: true,
    data: {
      monthlySalary: parsedSalary,
      socialAvgSalary: parsedAvg,
      baseFloor: bounds.floor,
      baseCeiling: bounds.ceiling,
      contributionBase,
      baseMode: input.baseMode,
      baseClampStatus,
      items,
      personalRateTotal,
      employerRateTotal,
      combinedRateTotal,
      personalTotal,
      employerTotal,
      grandTotal,
      netSalaryAfterSocial,
      personalExceedsSalary,
      personalToSalaryPercent,
      employerToSalaryPercent,
      totalToSalaryPercent,
      netToSalaryPercent,
      annualPersonalTotal: round2(personalTotal * 12),
      annualEmployerTotal: round2(employerTotal * 12),
      annualGrandTotal: round2(grandTotal * 12),
    },
  }
}
