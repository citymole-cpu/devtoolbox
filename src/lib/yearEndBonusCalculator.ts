import {
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  round2,
  type TaxBracket,
} from './salaryCalculator'

export { TAX_TABLE_VERSION_DATE }

export const ANNUAL_BASIC_DEDUCTION = 60_000
export const MAX_BONUS_AMOUNT = 100_000_000
export const DEFAULT_SOCIAL_RATE = '22.5'
export const QUICK_BONUS_PRESETS = [10_000, 30_000, 60_000, 120_000, 240_000] as const

export const ANNUAL_TAX_BRACKETS: readonly TaxBracket[] = MONTHLY_TAX_BRACKETS.map(b => ({
  level: b.level,
  min: b.min * 12,
  max: Number.isFinite(b.max) ? b.max * 12 : Number.POSITIVE_INFINITY,
  rate: b.rate,
  quickDeduction: b.quickDeduction * 12,
}))

interface CliffRange {
  threshold: number
  maxInefficient: number
}

/**
 * 单独计税“多发少得”临界区间（年终奖落在 (threshold, maxInefficient] 时，税后反而不如发 threshold）
 */
const BONUS_CLIFF_RANGES: readonly CliffRange[] = [
  { threshold: 36_000, maxInefficient: 38_566.67 },
  { threshold: 144_000, maxInefficient: 160_500 },
  { threshold: 300_000, maxInefficient: 318_333.33 },
  { threshold: 420_000, maxInefficient: 447_500 },
  { threshold: 660_000, maxInefficient: 706_538.46 },
  { threshold: 960_000, maxInefficient: 1_120_000 },
]

export type IncomeInputMode = 'direct' | 'salary'

export interface YearEndBonusInput {
  bonusAmount: string
  incomeInputMode: IncomeInputMode
  annualTaxableIncome: string
  monthlySalary: string
  socialSecurityRate: string
  monthlySpecialDeduction: string
}

export type YearEndBonusErrorCode =
  | 'invalid_bonus_amount'
  | 'bonus_out_of_range'
  | 'invalid_annual_taxable_income'
  | 'annual_taxable_out_of_range'
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'invalid_social_rate'
  | 'social_rate_out_of_range'
  | 'invalid_monthly_special'
  | 'monthly_special_out_of_range'

export interface TaxLookupResult {
  level: number
  rate: number
  quickDeduction: number
  tax: number
}

export interface CliffWarning {
  threshold: number
  maxInefficient: number
  netAtThreshold: number
}

export interface SeparateBonusResult {
  monthlyEquivalent: number
  bracketLevel: number
  taxRate: number
  quickDeduction: number
  tax: number
  netBonus: number
  effectiveTaxRate: number
  cliffWarning: CliffWarning | null
}

export interface CombinedBonusResult {
  baseTaxableIncome: number
  totalTaxableIncome: number
  unusedDeductionOffset: number
  taxBeforeBonus: number
  taxAfterBonus: number
  beforeBracketLevel: number
  beforeTaxRate: number
  afterBracketLevel: number
  afterTaxRate: number
  tax: number
  netBonus: number
  effectiveTaxRate: number
}

export interface SalaryEstimateSummary {
  monthlySalary: number
  annualGrossSalary: number
  socialSecurityRate: number
  annualSocialSecurity: number
  annualBasicDeduction: number
  annualSpecialDeduction: number
  rawComprehensiveNet: number
  estimatedTaxableIncome: number
}

export type BetterTaxMethod = 'separate' | 'combined' | 'equal'

export interface YearEndBonusResult {
  bonusAmount: number
  incomeInputMode: IncomeInputMode
  salaryEstimate: SalaryEstimateSummary | null
  separate: SeparateBonusResult
  combined: CombinedBonusResult
  betterMethod: BetterTaxMethod
  taxSavings: number
}

export type YearEndBonusOutcome =
  | { ok: true; data: YearEndBonusResult }
  | { ok: false; errors: YearEndBonusErrorCode[] }

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

/**
 * 按综合所得年度七级超额累进税率表计算个税
 */
export function lookupAnnualTax(annualTaxableIncome: number): TaxLookupResult {
  if (!Number.isFinite(annualTaxableIncome) || annualTaxableIncome <= 0) {
    return { level: 0, rate: 0, quickDeduction: 0, tax: 0 }
  }
  const bracket =
    ANNUAL_TAX_BRACKETS.find(b => annualTaxableIncome <= b.max) ??
    ANNUAL_TAX_BRACKETS[ANNUAL_TAX_BRACKETS.length - 1]
  const tax = round2(Math.max(0, annualTaxableIncome * bracket.rate - bracket.quickDeduction))
  return {
    level: bracket.level,
    rate: bracket.rate,
    quickDeduction: bracket.quickDeduction,
    tax,
  }
}

/**
 * 单独计税：年终奖 ÷ 12 查找月度税率表并计税
 */
export function calculateSeparateBonusTax(bonusAmount: number): SeparateBonusResult {
  const rawMonthly = bonusAmount / 12
  const monthlyEquivalent = round2(rawMonthly)
  const bracket =
    MONTHLY_TAX_BRACKETS.find(b => rawMonthly <= b.max) ??
    MONTHLY_TAX_BRACKETS[MONTHLY_TAX_BRACKETS.length - 1]

  const tax = round2(Math.max(0, bonusAmount * bracket.rate - bracket.quickDeduction))
  const netBonus = round2(Math.max(0, bonusAmount - tax))
  const effectiveTaxRate = bonusAmount > 0 ? round2((tax / bonusAmount) * 100) : 0

  let cliffWarning: CliffWarning | null = null
  for (const range of BONUS_CLIFF_RANGES) {
    if (bonusAmount > range.threshold && bonusAmount <= range.maxInefficient) {
      const thresholdMonthly = range.threshold / 12
      const thresholdBracket =
        MONTHLY_TAX_BRACKETS.find(b => thresholdMonthly <= b.max) ?? MONTHLY_TAX_BRACKETS[0]
      const taxAtThreshold = round2(
        Math.max(0, range.threshold * thresholdBracket.rate - thresholdBracket.quickDeduction)
      )
      const netAtThreshold = round2(range.threshold - taxAtThreshold)
      if (netBonus < netAtThreshold) {
        cliffWarning = {
          threshold: range.threshold,
          maxInefficient: range.maxInefficient,
          netAtThreshold,
        }
      }
      break
    }
  }

  return {
    monthlyEquivalent,
    bracketLevel: bracket.level,
    taxRate: bracket.rate,
    quickDeduction: bracket.quickDeduction,
    tax,
    netBonus,
    effectiveTaxRate,
    cliffWarning,
  }
}

export function calculateYearEndBonus(input: YearEndBonusInput): YearEndBonusOutcome {
  const errors: YearEndBonusErrorCode[] = []

  const bonus = parseFiniteNumber(input.bonusAmount)
  if (bonus === null || bonus <= 0) {
    errors.push('invalid_bonus_amount')
  } else if (bonus > MAX_BONUS_AMOUNT) {
    errors.push('bonus_out_of_range')
  }

  let parsedAnnualTaxable = 0
  let parsedMonthlySalary = 0
  let parsedSocialRate = 0
  let parsedMonthlySpecial = 0

  if (input.incomeInputMode === 'direct') {
    const annual = parseOptionalNumber(input.annualTaxableIncome)
    if (annual === null || annual < 0) {
      errors.push('invalid_annual_taxable_income')
    } else if (annual > MAX_BONUS_AMOUNT) {
      errors.push('annual_taxable_out_of_range')
    } else {
      parsedAnnualTaxable = round2(annual)
    }
  } else {
    const monthly = parseOptionalNumber(input.monthlySalary)
    if (monthly === null || monthly < 0) {
      errors.push('invalid_monthly_salary')
    } else if (monthly > MAX_BONUS_AMOUNT) {
      errors.push('monthly_salary_out_of_range')
    } else {
      parsedMonthlySalary = round2(monthly)
    }

    const rate = parseOptionalNumber(input.socialSecurityRate)
    if (rate === null) {
      errors.push('invalid_social_rate')
    } else if (rate < 0 || rate > 100) {
      errors.push('social_rate_out_of_range')
    } else {
      parsedSocialRate = round2(rate)
    }

    const special = parseOptionalNumber(input.monthlySpecialDeduction)
    if (special === null || special < 0) {
      errors.push('invalid_monthly_special')
    } else if (special > MAX_BONUS_AMOUNT) {
      errors.push('monthly_special_out_of_range')
    } else {
      parsedMonthlySpecial = round2(special)
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const bonusAmount = round2(bonus!)
  const separate = calculateSeparateBonusTax(bonusAmount)

  let salaryEstimate: SalaryEstimateSummary | null = null
  let baseTaxableIncome = parsedAnnualTaxable
  let rawComprehensiveNet = parsedAnnualTaxable

  if (input.incomeInputMode === 'salary') {
    const annualGrossSalary = round2(parsedMonthlySalary * 12)
    const annualSocialSecurity = round2((annualGrossSalary * parsedSocialRate) / 100)
    const annualSpecialDeduction = round2(parsedMonthlySpecial * 12)
    rawComprehensiveNet = round2(
      annualGrossSalary - annualSocialSecurity - ANNUAL_BASIC_DEDUCTION - annualSpecialDeduction
    )
    baseTaxableIncome = round2(Math.max(0, rawComprehensiveNet))
    salaryEstimate = {
      monthlySalary: parsedMonthlySalary,
      annualGrossSalary,
      socialSecurityRate: parsedSocialRate,
      annualSocialSecurity,
      annualBasicDeduction: ANNUAL_BASIC_DEDUCTION,
      annualSpecialDeduction,
      rawComprehensiveNet,
      estimatedTaxableIncome: baseTaxableIncome,
    }
  }

  const totalTaxableIncome = round2(Math.max(0, rawComprehensiveNet + bonusAmount))
  const unusedDeductionOffset =
    rawComprehensiveNet < 0 ? round2(Math.min(bonusAmount, -rawComprehensiveNet)) : 0

  const beforeLookup = lookupAnnualTax(baseTaxableIncome)
  const afterLookup = lookupAnnualTax(totalTaxableIncome)
  const combinedTax = round2(Math.max(0, afterLookup.tax - beforeLookup.tax))
  const combinedNet = round2(Math.max(0, bonusAmount - combinedTax))
  const combinedEffectiveRate = bonusAmount > 0 ? round2((combinedTax / bonusAmount) * 100) : 0

  const combined: CombinedBonusResult = {
    baseTaxableIncome,
    totalTaxableIncome,
    unusedDeductionOffset,
    taxBeforeBonus: beforeLookup.tax,
    taxAfterBonus: afterLookup.tax,
    beforeBracketLevel: beforeLookup.level,
    beforeTaxRate: beforeLookup.rate,
    afterBracketLevel: afterLookup.level,
    afterTaxRate: afterLookup.rate,
    tax: combinedTax,
    netBonus: combinedNet,
    effectiveTaxRate: combinedEffectiveRate,
  }

  let betterMethod: BetterTaxMethod = 'equal'
  if (separate.tax < combined.tax) {
    betterMethod = 'separate'
  } else if (combined.tax < separate.tax) {
    betterMethod = 'combined'
  }
  const taxSavings = round2(Math.abs(separate.tax - combined.tax))

  return {
    ok: true,
    data: {
      bonusAmount,
      incomeInputMode: input.incomeInputMode,
      salaryEstimate,
      separate,
      combined,
      betterMethod,
      taxSavings,
    },
  }
}
