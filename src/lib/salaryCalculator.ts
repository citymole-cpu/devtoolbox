/**
 * 中国个人所得税七级超额累进税率表（月度换算表）
 * 依据：《中华人民共和国个人所得税法》（2018年修正，2019年1月1日起施行）
 * 版本日期：2019-01-01
 */
export const TAX_TABLE_VERSION_DATE = '2019-01-01'
export const DEFAULT_TAX_THRESHOLD = 5000
export const MAX_SALARY_AMOUNT = 100_000_000

export interface TaxBracket {
  level: number
  /** 月应纳税所得额下限（不含） */
  min: number
  /** 月应纳税所得额上限（含），最高档为 Infinity */
  max: number
  /** 税率（小数，例如 0.03 表示 3%） */
  rate: number
  /** 速算扣除数（元/月） */
  quickDeduction: number
}

export const MONTHLY_TAX_BRACKETS: readonly TaxBracket[] = [
  { level: 1, min: 0, max: 3000, rate: 0.03, quickDeduction: 0 },
  { level: 2, min: 3000, max: 12000, rate: 0.1, quickDeduction: 210 },
  { level: 3, min: 12000, max: 25000, rate: 0.2, quickDeduction: 1410 },
  { level: 4, min: 25000, max: 35000, rate: 0.25, quickDeduction: 2660 },
  { level: 5, min: 35000, max: 55000, rate: 0.3, quickDeduction: 4410 },
  { level: 6, min: 55000, max: 80000, rate: 0.35, quickDeduction: 7160 },
  { level: 7, min: 80000, max: Number.POSITIVE_INFINITY, rate: 0.45, quickDeduction: 15160 },
] as const

export type SocialRateMode = 'total' | 'itemized'

export interface ItemizedSocialRates {
  /** 养老保险（%） */
  pension: string
  /** 医疗保险（%） */
  medical: string
  /** 失业保险（%） */
  unemployment: string
  /** 住房公积金（%） */
  housingFund: string
}

export const DEFAULT_ITEMIZED_RATES: ItemizedSocialRates = {
  pension: '8',
  medical: '2',
  unemployment: '0.5',
  housingFund: '12',
}

export const DEFAULT_TOTAL_SOCIAL_RATE = '22.5'

export interface SalaryCalculationInput {
  grossSalary: string
  socialRateMode: SocialRateMode
  totalSocialRate: string
  itemizedRates: ItemizedSocialRates
  specialDeduction: string
  taxThreshold: string
}

export type SalaryErrorCode =
  | 'invalid_gross_salary'
  | 'gross_salary_out_of_range'
  | 'invalid_social_rate'
  | 'social_rate_out_of_range'
  | 'invalid_item_rate'
  | 'item_rate_out_of_range'
  | 'total_rate_exceeds_100'
  | 'invalid_special_deduction'
  | 'special_deduction_out_of_range'
  | 'invalid_tax_threshold'
  | 'tax_threshold_out_of_range'

export interface ItemizedDeductionAmounts {
  pension: number
  medical: number
  unemployment: number
  housingFund: number
}

export interface SalaryCalculationResult {
  grossSalary: number
  socialRateMode: SocialRateMode
  effectiveSocialRate: number
  socialSecurityDeduction: number
  itemizedDeductions: ItemizedDeductionAmounts | null
  taxThreshold: number
  specialDeduction: number
  taxableIncome: number
  taxBracketLevel: number
  taxRate: number
  quickDeduction: number
  incomeTax: number
  netSalary: number
  /** 各部分占税前月薪比例（%） */
  netPercent: number
  socialSecurityPercent: number
  taxPercent: number
  /** 年薪换算（月薪 × 12） */
  annualGross: number
  annualSocialSecurity: number
  annualTax: number
  annualNet: number
}

export type SalaryCalculationOutcome =
  | { ok: true; data: SalaryCalculationResult }
  | { ok: false; errors: SalaryErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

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

/**
 * 按中国月度七级超额累进税率表计算个税
 */
export function lookupMonthlyTax(taxableIncome: number): {
  level: number
  rate: number
  quickDeduction: number
  tax: number
} {
  if (!Number.isFinite(taxableIncome) || taxableIncome <= 0) {
    return { level: 0, rate: 0, quickDeduction: 0, tax: 0 }
  }
  const bracket =
    MONTHLY_TAX_BRACKETS.find(b => taxableIncome <= b.max) ??
    MONTHLY_TAX_BRACKETS[MONTHLY_TAX_BRACKETS.length - 1]
  const tax = round2(Math.max(0, taxableIncome * bracket.rate - bracket.quickDeduction))
  return {
    level: bracket.level,
    rate: bracket.rate,
    quickDeduction: bracket.quickDeduction,
    tax,
  }
}

export function calculateSalary(input: SalaryCalculationInput): SalaryCalculationOutcome {
  const errors: SalaryErrorCode[] = []

  const gross = parseFiniteNumber(input.grossSalary)
  if (gross === null || gross <= 0) {
    errors.push('invalid_gross_salary')
  } else if (gross > MAX_SALARY_AMOUNT) {
    errors.push('gross_salary_out_of_range')
  }

  let effectiveSocialRate = 0
  let parsedItems: { pension: number; medical: number; unemployment: number; housingFund: number } | null =
    null

  if (input.socialRateMode === 'total') {
    const rate = parseOptionalNonNegative(input.totalSocialRate)
    if (rate === null) {
      errors.push('invalid_social_rate')
    } else if (rate < 0 || rate > 100) {
      errors.push('social_rate_out_of_range')
    } else {
      effectiveSocialRate = rate
    }
  } else {
    const pension = parseOptionalNonNegative(input.itemizedRates.pension)
    const medical = parseOptionalNonNegative(input.itemizedRates.medical)
    const unemployment = parseOptionalNonNegative(input.itemizedRates.unemployment)
    const housingFund = parseOptionalNonNegative(input.itemizedRates.housingFund)

    const vals = [pension, medical, unemployment, housingFund]
    if (vals.some(v => v === null)) {
      errors.push('invalid_item_rate')
    } else if (vals.some(v => (v as number) < 0 || (v as number) > 100)) {
      errors.push('item_rate_out_of_range')
    } else {
      const sum = round2(
        (pension as number) +
          (medical as number) +
          (unemployment as number) +
          (housingFund as number)
      )
      if (sum > 100) {
        errors.push('total_rate_exceeds_100')
      } else {
        effectiveSocialRate = sum
        parsedItems = {
          pension: pension as number,
          medical: medical as number,
          unemployment: unemployment as number,
          housingFund: housingFund as number,
        }
      }
    }
  }

  const specialDeduction = parseOptionalNonNegative(input.specialDeduction)
  if (specialDeduction === null || specialDeduction < 0) {
    errors.push('invalid_special_deduction')
  } else if (specialDeduction > MAX_SALARY_AMOUNT) {
    errors.push('special_deduction_out_of_range')
  }

  const taxThreshold = parseFiniteNumber(input.taxThreshold)
  if (taxThreshold === null || taxThreshold < 0) {
    errors.push('invalid_tax_threshold')
  } else if (taxThreshold > MAX_SALARY_AMOUNT) {
    errors.push('tax_threshold_out_of_range')
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const grossSalary = round2(gross!)
  const threshold = round2(taxThreshold!)
  const special = round2(specialDeduction!)

  let itemizedDeductions: ItemizedDeductionAmounts | null = null
  let socialSecurityDeduction = 0

  if (input.socialRateMode === 'itemized' && parsedItems) {
    const pensionAmt = round2((grossSalary * parsedItems.pension) / 100)
    const medicalAmt = round2((grossSalary * parsedItems.medical) / 100)
    const unemploymentAmt = round2((grossSalary * parsedItems.unemployment) / 100)
    const housingFundAmt = round2((grossSalary * parsedItems.housingFund) / 100)
    itemizedDeductions = {
      pension: pensionAmt,
      medical: medicalAmt,
      unemployment: unemploymentAmt,
      housingFund: housingFundAmt,
    }
    socialSecurityDeduction = round2(pensionAmt + medicalAmt + unemploymentAmt + housingFundAmt)
  } else {
    socialSecurityDeduction = round2((grossSalary * effectiveSocialRate) / 100)
  }

  const taxableIncome = round2(
    Math.max(0, grossSalary - socialSecurityDeduction - threshold - special)
  )
  const taxInfo = lookupMonthlyTax(taxableIncome)
  const incomeTax = taxInfo.tax
  const netSalary = round2(Math.max(0, grossSalary - socialSecurityDeduction - incomeTax))

  const socialSecurityPercent = round2((socialSecurityDeduction / grossSalary) * 100)
  const taxPercent = round2((incomeTax / grossSalary) * 100)
  const netPercent = round2(Math.max(0, 100 - socialSecurityPercent - taxPercent))

  return {
    ok: true,
    data: {
      grossSalary,
      socialRateMode: input.socialRateMode,
      effectiveSocialRate: round2(effectiveSocialRate),
      socialSecurityDeduction,
      itemizedDeductions,
      taxThreshold: threshold,
      specialDeduction: special,
      taxableIncome,
      taxBracketLevel: taxInfo.level,
      taxRate: taxInfo.rate,
      quickDeduction: taxInfo.quickDeduction,
      incomeTax,
      netSalary,
      netPercent,
      socialSecurityPercent,
      taxPercent,
      annualGross: round2(grossSalary * 12),
      annualSocialSecurity: round2(socialSecurityDeduction * 12),
      annualTax: round2(incomeTax * 12),
      annualNet: round2(netSalary * 12),
    },
  }
}
