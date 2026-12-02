import {
  DEFAULT_TAX_THRESHOLD,
  MAX_SALARY_AMOUNT,
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  round2,
  type TaxBracket,
} from './salaryCalculator'
import {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  lookupAnnualTax,
} from './yearEndBonusCalculator'

export {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  DEFAULT_TAX_THRESHOLD,
  MAX_SALARY_AMOUNT,
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  type TaxBracket,
}

export const CHILD_EDUCATION_PER_CHILD = 2000
export const INFANT_CARE_PER_CHILD = 2000
export const CONTINUING_EDUCATION_MONTHLY = 400
export const HOUSING_LOAN_INTEREST_MONTHLY = 1000
export const ELDERLY_CARE_ONLY_CHILD_MONTHLY = 2000
export const ELDERLY_CARE_SHARED_MAX_MONTHLY = 1500
export const SERIOUS_ILLNESS_MAX_ANNUAL = 80000
export const MAX_DEPENDENT_COUNT = 20

export type HousingRentTier = 'tier1' | 'tier2' | 'tier3'

export const HOUSING_RENT_TIER_AMOUNTS: Record<HousingRentTier, number> = {
  tier1: 1500,
  tier2: 1100,
  tier3: 800,
}

export type ElderlyCareMode = 'only_child' | 'shared'

export type SpecialDeductionItemKey =
  | 'childEducation'
  | 'infantCare'
  | 'continuingEducation'
  | 'housingLoanInterest'
  | 'housingRent'
  | 'elderlyCare'
  | 'seriousIllness'

export interface SpecialDeductionSettings {
  childEducation: {
    enabled: boolean
    count: string
  }
  infantCare: {
    enabled: boolean
    count: string
  }
  continuingEducation: {
    enabled: boolean
  }
  housingLoanInterest: {
    enabled: boolean
  }
  housingRent: {
    enabled: boolean
    tier: HousingRentTier
  }
  elderlyCare: {
    enabled: boolean
    mode: ElderlyCareMode
    sharedAmount: string
  }
  seriousIllness: {
    enabled: boolean
    annualAmount: string
  }
}

export function createDefaultSpecialDeductionSettings(): SpecialDeductionSettings {
  return {
    childEducation: { enabled: true, count: '1' },
    infantCare: { enabled: false, count: '1' },
    continuingEducation: { enabled: false },
    housingLoanInterest: { enabled: false },
    housingRent: { enabled: true, tier: 'tier1' },
    elderlyCare: { enabled: true, mode: 'only_child', sharedAmount: '1500' },
    seriousIllness: { enabled: false, annualAmount: '12000' },
  }
}

export interface SpecialDeductionInput {
  monthlySalary: string
  socialSecurity: string
  deductions: SpecialDeductionSettings
}

export type SpecialDeductionErrorCode =
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'invalid_social_security'
  | 'social_security_out_of_range'
  | 'social_exceeds_salary'
  | 'invalid_child_count'
  | 'invalid_infant_count'
  | 'invalid_elderly_shared_amount'
  | 'elderly_shared_exceeds_limit'
  | 'invalid_serious_illness_amount'
  | 'serious_illness_exceeds_limit'

export interface DeductionItemBreakdown {
  key: SpecialDeductionItemKey
  enabled: boolean
  monthlyAmount: number
  annualAmount: number
  /** 占每月专项附加扣除总额百分比 (0–100) */
  sharePercent: number
  annualOnly: boolean
}

export interface MonthlyTaxSnapshot {
  grossSalary: number
  socialSecurity: number
  basicDeduction: number
  specialDeduction: number
  taxableIncome: number
  bracketLevel: number
  taxRate: number
  quickDeduction: number
  tax: number
  netIncome: number
}

export interface SpecialDeductionResult {
  monthlySalary: number
  socialSecurity: number
  basicDeduction: number
  monthlyRegularDeduction: number
  seriousIllnessAnnualAmount: number
  seriousIllnessMonthlyEquivalent: number
  monthlyTotalDeduction: number
  annualTotalDeduction: number
  items: DeductionItemBreakdown[]
  before: MonthlyTaxSnapshot
  after: MonthlyTaxSnapshot
  monthlyTaxSaving: number
  annualTaxBefore: number
  annualTaxAfter: number
  annualTaxSaving: number
  taxSavingPercent: number
  hasLoanAndRentOverlap: boolean
  deductionExceedsRemainingIncome: boolean
}

export type SpecialDeductionOutcome =
  | { ok: true; data: SpecialDeductionResult }
  | { ok: false; errors: SpecialDeductionErrorCode[] }

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalNonNegative(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) return null
  return num
}

export function lookupMonthlyTax(monthlyTaxableIncome: number): {
  level: number
  rate: number
  quickDeduction: number
  tax: number
} {
  if (!Number.isFinite(monthlyTaxableIncome) || monthlyTaxableIncome <= 0) {
    return { level: 0, rate: 0, quickDeduction: 0, tax: 0 }
  }
  const bracket =
    MONTHLY_TAX_BRACKETS.find(b => monthlyTaxableIncome <= b.max) ??
    MONTHLY_TAX_BRACKETS[MONTHLY_TAX_BRACKETS.length - 1]
  const tax = round2(Math.max(0, monthlyTaxableIncome * bracket.rate - bracket.quickDeduction))
  return {
    level: bracket.level,
    rate: bracket.rate,
    quickDeduction: bracket.quickDeduction,
    tax,
  }
}

export function calculateSpecialDeduction(input: SpecialDeductionInput): SpecialDeductionOutcome {
  const errors: SpecialDeductionErrorCode[] = []

  const rawSalary = parseFiniteNumber(input.monthlySalary)
  if (rawSalary === null || rawSalary <= 0) {
    errors.push('invalid_monthly_salary')
  } else if (rawSalary > MAX_SALARY_AMOUNT) {
    errors.push('monthly_salary_out_of_range')
  }

  const rawSocial = parseOptionalNonNegative(input.socialSecurity)
  if (rawSocial === null || rawSocial < 0) {
    errors.push('invalid_social_security')
  } else if (rawSocial > MAX_SALARY_AMOUNT) {
    errors.push('social_security_out_of_range')
  }

  if (
    rawSalary !== null &&
    rawSalary > 0 &&
    rawSalary <= MAX_SALARY_AMOUNT &&
    rawSocial !== null &&
    rawSocial >= 0 &&
    rawSocial > rawSalary
  ) {
    errors.push('social_exceeds_salary')
  }

  const { deductions } = input

  let childMonthly = 0
  if (deductions.childEducation.enabled) {
    const count = parsePositiveInteger(deductions.childEducation.count)
    if (count === null || count > MAX_DEPENDENT_COUNT) {
      errors.push('invalid_child_count')
    } else {
      childMonthly = count * CHILD_EDUCATION_PER_CHILD
    }
  }

  let infantMonthly = 0
  if (deductions.infantCare.enabled) {
    const count = parsePositiveInteger(deductions.infantCare.count)
    if (count === null || count > MAX_DEPENDENT_COUNT) {
      errors.push('invalid_infant_count')
    } else {
      infantMonthly = count * INFANT_CARE_PER_CHILD
    }
  }

  const continuingMonthly = deductions.continuingEducation.enabled
    ? CONTINUING_EDUCATION_MONTHLY
    : 0

  const loanMonthly = deductions.housingLoanInterest.enabled
    ? HOUSING_LOAN_INTEREST_MONTHLY
    : 0

  const rentMonthly = deductions.housingRent.enabled
    ? HOUSING_RENT_TIER_AMOUNTS[deductions.housingRent.tier]
    : 0

  let elderlyMonthly = 0
  if (deductions.elderlyCare.enabled) {
    if (deductions.elderlyCare.mode === 'only_child') {
      elderlyMonthly = ELDERLY_CARE_ONLY_CHILD_MONTHLY
    } else {
      const shared = parseFiniteNumber(deductions.elderlyCare.sharedAmount)
      if (shared === null || shared <= 0) {
        errors.push('invalid_elderly_shared_amount')
      } else if (shared > ELDERLY_CARE_SHARED_MAX_MONTHLY) {
        errors.push('elderly_shared_exceeds_limit')
      } else {
        elderlyMonthly = round2(shared)
      }
    }
  }

  let seriousIllnessAnnual = 0
  let seriousIllnessMonthly = 0
  if (deductions.seriousIllness.enabled) {
    const annual = parseFiniteNumber(deductions.seriousIllness.annualAmount)
    if (annual === null || annual <= 0) {
      errors.push('invalid_serious_illness_amount')
    } else if (annual > SERIOUS_ILLNESS_MAX_ANNUAL) {
      errors.push('serious_illness_exceeds_limit')
    } else {
      seriousIllnessAnnual = round2(annual)
      seriousIllnessMonthly = round2(seriousIllnessAnnual / 12)
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const monthlySalary = round2(rawSalary!)
  const socialSecurity = round2(rawSocial!)
  const basicDeduction = DEFAULT_TAX_THRESHOLD

  const monthlyRegularDeduction = round2(
    childMonthly +
      infantMonthly +
      continuingMonthly +
      loanMonthly +
      rentMonthly +
      elderlyMonthly
  )
  const monthlyTotalDeduction = round2(monthlyRegularDeduction + seriousIllnessMonthly)
  const annualTotalDeduction = round2(monthlyRegularDeduction * 12 + seriousIllnessAnnual)

  const rawItems: Array<{
    key: SpecialDeductionItemKey
    enabled: boolean
    monthlyAmount: number
    annualAmount: number
    annualOnly: boolean
  }> = [
    {
      key: 'childEducation',
      enabled: deductions.childEducation.enabled,
      monthlyAmount: childMonthly,
      annualAmount: round2(childMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'infantCare',
      enabled: deductions.infantCare.enabled,
      monthlyAmount: infantMonthly,
      annualAmount: round2(infantMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'continuingEducation',
      enabled: deductions.continuingEducation.enabled,
      monthlyAmount: continuingMonthly,
      annualAmount: round2(continuingMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'housingLoanInterest',
      enabled: deductions.housingLoanInterest.enabled,
      monthlyAmount: loanMonthly,
      annualAmount: round2(loanMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'housingRent',
      enabled: deductions.housingRent.enabled,
      monthlyAmount: rentMonthly,
      annualAmount: round2(rentMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'elderlyCare',
      enabled: deductions.elderlyCare.enabled,
      monthlyAmount: elderlyMonthly,
      annualAmount: round2(elderlyMonthly * 12),
      annualOnly: false,
    },
    {
      key: 'seriousIllness',
      enabled: deductions.seriousIllness.enabled,
      monthlyAmount: seriousIllnessMonthly,
      annualAmount: seriousIllnessAnnual,
      annualOnly: true,
    },
  ]

  const items: DeductionItemBreakdown[] = rawItems.map(item => ({
    ...item,
    sharePercent:
      monthlyTotalDeduction > 0
        ? round2((item.monthlyAmount / monthlyTotalDeduction) * 100)
        : 0,
  }))

  const taxableBefore = round2(Math.max(0, monthlySalary - socialSecurity - basicDeduction))
  const beforeLookup = lookupMonthlyTax(taxableBefore)
  const before: MonthlyTaxSnapshot = {
    grossSalary: monthlySalary,
    socialSecurity,
    basicDeduction,
    specialDeduction: 0,
    taxableIncome: taxableBefore,
    bracketLevel: beforeLookup.level,
    taxRate: beforeLookup.rate,
    quickDeduction: beforeLookup.quickDeduction,
    tax: beforeLookup.tax,
    netIncome: round2(Math.max(0, monthlySalary - socialSecurity - beforeLookup.tax)),
  }

  const taxableAfter = round2(
    Math.max(0, monthlySalary - socialSecurity - basicDeduction - monthlyTotalDeduction)
  )
  const afterLookup = lookupMonthlyTax(taxableAfter)
  const after: MonthlyTaxSnapshot = {
    grossSalary: monthlySalary,
    socialSecurity,
    basicDeduction,
    specialDeduction: monthlyTotalDeduction,
    taxableIncome: taxableAfter,
    bracketLevel: afterLookup.level,
    taxRate: afterLookup.rate,
    quickDeduction: afterLookup.quickDeduction,
    tax: afterLookup.tax,
    netIncome: round2(Math.max(0, monthlySalary - socialSecurity - afterLookup.tax)),
  }

  const monthlyTaxSaving = round2(Math.max(0, before.tax - after.tax))

  const annualGross = round2(monthlySalary * 12)
  const annualSocial = round2(socialSecurity * 12)
  const annualTaxableBefore = round2(
    Math.max(0, annualGross - annualSocial - ANNUAL_BASIC_DEDUCTION)
  )
  const annualTaxableAfter = round2(
    Math.max(0, annualGross - annualSocial - ANNUAL_BASIC_DEDUCTION - annualTotalDeduction)
  )
  const annualTaxBefore = lookupAnnualTax(annualTaxableBefore).tax
  const annualTaxAfter = lookupAnnualTax(annualTaxableAfter).tax
  const annualTaxSaving = round2(Math.max(0, annualTaxBefore - annualTaxAfter))

  const taxSavingPercent =
    before.tax > 0 ? round2((monthlyTaxSaving / before.tax) * 100) : 0

  const hasLoanAndRentOverlap =
    deductions.housingLoanInterest.enabled && deductions.housingRent.enabled

  const deductionExceedsRemainingIncome =
    monthlyTotalDeduction > Math.max(0, monthlySalary - socialSecurity - basicDeduction)

  return {
    ok: true,
    data: {
      monthlySalary,
      socialSecurity,
      basicDeduction,
      monthlyRegularDeduction,
      seriousIllnessAnnualAmount: seriousIllnessAnnual,
      seriousIllnessMonthlyEquivalent: seriousIllnessMonthly,
      monthlyTotalDeduction,
      annualTotalDeduction,
      items,
      before,
      after,
      monthlyTaxSaving,
      annualTaxBefore,
      annualTaxAfter,
      annualTaxSaving,
      taxSavingPercent,
      hasLoanAndRentOverlap,
      deductionExceedsRemainingIncome,
    },
  }
}
