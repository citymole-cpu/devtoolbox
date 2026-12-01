import {
  DEFAULT_TAX_THRESHOLD,
  MAX_SALARY_AMOUNT,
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
  TAX_TABLE_VERSION_DATE,
  lookupAnnualTax,
  round2,
  type TaxBracket,
}

export type IncomeInputMode = 'pre_tax' | 'post_tax'

export type SpecialDeductionKey =
  | 'childEducation'
  | 'continuingEducation'
  | 'seriousIllness'
  | 'housingLoanInterest'
  | 'housingRent'
  | 'elderlyCare'

export interface SpecialDeductionItemConfig {
  key: SpecialDeductionKey
  /** 建议默认参考金额（大病医疗为元/年，其余五项为元/月） */
  defaultAmount: string
  /** 是否仅在年度汇算时扣除 */
  annualOnly: boolean
}

export const SPECIAL_DEDUCTION_CONFIGS: readonly SpecialDeductionItemConfig[] = [
  { key: 'childEducation', defaultAmount: '2000', annualOnly: false },
  { key: 'continuingEducation', defaultAmount: '400', annualOnly: false },
  { key: 'seriousIllness', defaultAmount: '12000', annualOnly: true },
  { key: 'housingLoanInterest', defaultAmount: '1000', annualOnly: false },
  { key: 'housingRent', defaultAmount: '1500', annualOnly: false },
  { key: 'elderlyCare', defaultAmount: '3000', annualOnly: false },
] as const

export interface SpecialDeductionEntry {
  enabled: boolean
  amount: string
}

export type SpecialDeductionsState = Record<SpecialDeductionKey, SpecialDeductionEntry>

export function createDefaultSpecialDeductions(): SpecialDeductionsState {
  return {
    childEducation: { enabled: false, amount: '2000' },
    continuingEducation: { enabled: false, amount: '400' },
    seriousIllness: { enabled: false, amount: '12000' },
    housingLoanInterest: { enabled: false, amount: '1000' },
    housingRent: { enabled: false, amount: '1500' },
    elderlyCare: { enabled: false, amount: '3000' },
  }
}

export interface IncomeTaxCalculationInput {
  incomeMode: IncomeInputMode
  monthlySalary: string
  socialHousingDeduction: string
  specialDeductions: SpecialDeductionsState
}

export type IncomeTaxErrorCode =
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'invalid_social_housing'
  | 'social_housing_out_of_range'
  | 'invalid_special_deduction'
  | 'special_deduction_out_of_range'
  | 'deduction_exceeds_income'

export interface TaxTierBreakdownItem {
  level: number
  min: number
  max: number
  rate: number
  taxablePart: number
  taxAmount: number
}

export interface MonthlyCumulativeRow {
  month: number
  cumulativeGross: number
  cumulativeBasicDeduction: number
  cumulativeSocialHousing: number
  cumulativeSpecialDeduction: number
  cumulativeTaxableIncome: number
  bracketLevel: number
  taxRate: number
  quickDeduction: number
  cumulativeTax: number
  monthlyTax: number
  monthlyNet: number
}

export interface IncomeTaxSummary {
  grossAmount: number
  socialHousingDeduction: number
  basicDeduction: number
  specialDeduction: number
  taxableIncome: number
  bracketLevel: number
  taxRate: number
  quickDeduction: number
  tax: number
  netIncome: number
  effectiveTaxRate: number
  tierBreakdown: TaxTierBreakdownItem[]
}

export interface IncomeTaxCalculationResult {
  incomeMode: IncomeInputMode
  monthlyGrossSalary: number
  monthlySocialHousing: number
  monthlyBasicDeduction: number
  monthlySpecialDeduction: number
  seriousIllnessAnnualDeduction: number
  /** 月度预扣预缴口径（首月、末月、月均及 12 个月累计合计） */
  monthlyWithholding: {
    firstMonthTax: number
    firstMonthNet: number
    lastMonthTax: number
    lastMonthNet: number
    averageMonthlyTax: number
    averageMonthlyNet: number
    totalWithheldTax: number
    effectiveTaxRate: number
    latestBracketLevel: number
    latestTaxRate: number
    latestQuickDeduction: number
    schedule: MonthlyCumulativeRow[]
  }
  /** 年度汇算清缴口径（含大病医疗等年度专项扣除） */
  annualSettlement: IncomeTaxSummary
  /** 累计预扣与年度汇算差额（>0 表示可退税，<0 表示需补税） */
  annualRefundOrPayable: number
  /** 住房贷款利息与住房租金同时勾选提示 */
  hasLoanAndRentOverlap: boolean
}

export type IncomeTaxOutcome =
  | { ok: true; data: IncomeTaxCalculationResult }
  | { ok: false; errors: IncomeTaxErrorCode[] }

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
 * 计算年度应纳税所得额在七级超额累进税率表中的各级税额明细
 */
export function computeAnnualTierBreakdown(annualTaxableIncome: number): TaxTierBreakdownItem[] {
  if (!Number.isFinite(annualTaxableIncome) || annualTaxableIncome <= 0) {
    return []
  }
  const items: TaxTierBreakdownItem[] = []
  for (const bracket of ANNUAL_TAX_BRACKETS) {
    if (annualTaxableIncome <= bracket.min) break
    const upper = Number.isFinite(bracket.max) ? Math.min(annualTaxableIncome, bracket.max) : annualTaxableIncome
    const taxablePart = round2(Math.max(0, upper - bracket.min))
    if (taxablePart <= 0) continue
    items.push({
      level: bracket.level,
      min: bracket.min,
      max: bracket.max,
      rate: bracket.rate,
      taxablePart,
      taxAmount: round2(taxablePart * bracket.rate),
    })
  }
  return items
}

/**
 * 税后月收入反推税前月收入（基于年度综合所得七级超额累进税率表解析反推）
 * 满足：annualGross - annualSocial - annualTax(annualGross - annualSocial - annualDeductions) = 12 * targetMonthlyNet
 */
export function solveGrossFromMonthlyNet(
  targetMonthlyNet: number,
  monthlySocialHousing: number,
  monthlySpecialDeduction: number,
  seriousIllnessAnnual: number
): number {
  const targetAnnualNet = targetMonthlyNet * 12
  const annualSocial = monthlySocialHousing * 12
  const annualDeductions = ANNUAL_BASIC_DEDUCTION + monthlySpecialDeduction * 12 + seriousIllnessAnnual

  // 若目标年税后不超过年扣除总额，则应纳税所得额为 0，税额为 0
  if (targetAnnualNet <= annualDeductions) {
    return round2(targetMonthlyNet + monthlySocialHousing)
  }

  for (const bracket of ANNUAL_TAX_BRACKETS) {
    const taxable = (targetAnnualNet - annualDeductions - bracket.quickDeduction) / (1 - bracket.rate)
    if (taxable > bracket.min - 1e-9 && taxable <= bracket.max + 1e-9) {
      const annualGross = taxable + annualDeductions + annualSocial
      return round2(annualGross / 12)
    }
  }

  const last = ANNUAL_TAX_BRACKETS[ANNUAL_TAX_BRACKETS.length - 1]
  const fallbackTaxable = (targetAnnualNet - annualDeductions - last.quickDeduction) / (1 - last.rate)
  return round2((fallbackTaxable + annualDeductions + annualSocial) / 12)
}

export function calculateIncomeTax(input: IncomeTaxCalculationInput): IncomeTaxOutcome {
  const errors: IncomeTaxErrorCode[] = []

  const rawSalary = parseFiniteNumber(input.monthlySalary)
  if (rawSalary === null || rawSalary <= 0) {
    errors.push('invalid_monthly_salary')
  } else if (rawSalary > MAX_SALARY_AMOUNT) {
    errors.push('monthly_salary_out_of_range')
  }

  const rawSocial = parseOptionalNonNegative(input.socialHousingDeduction)
  if (rawSocial === null || rawSocial < 0) {
    errors.push('invalid_social_housing')
  } else if (rawSocial > MAX_SALARY_AMOUNT) {
    errors.push('social_housing_out_of_range')
  }

  let monthlySpecialTotal = 0
  let seriousIllnessAnnual = 0
  let hasInvalidSpecial = false
  let hasOutOfRangeSpecial = false

  for (const cfg of SPECIAL_DEDUCTION_CONFIGS) {
    const entry = input.specialDeductions[cfg.key]
    if (!entry || !entry.enabled) continue
    const val = parseOptionalNonNegative(entry.amount)
    if (val === null || val < 0) {
      hasInvalidSpecial = true
    } else if (val > MAX_SALARY_AMOUNT) {
      hasOutOfRangeSpecial = true
    } else if (cfg.annualOnly) {
      seriousIllnessAnnual = round2(seriousIllnessAnnual + val)
    } else {
      monthlySpecialTotal = round2(monthlySpecialTotal + val)
    }
  }

  if (hasInvalidSpecial) {
    errors.push('invalid_special_deduction')
  }
  if (hasOutOfRangeSpecial) {
    errors.push('special_deduction_out_of_range')
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const monthlySocialHousing = round2(rawSocial!)
  const inputSalary = round2(rawSalary!)

  const monthlyGrossSalary =
    input.incomeMode === 'pre_tax'
      ? inputSalary
      : solveGrossFromMonthlyNet(
          inputSalary,
          monthlySocialHousing,
          monthlySpecialTotal,
          seriousIllnessAnnual
        )

  if (monthlyGrossSalary > MAX_SALARY_AMOUNT) {
    return { ok: false, errors: ['monthly_salary_out_of_range'] }
  }

  const annualGross = round2(monthlyGrossSalary * 12)
  const annualSocialHousing = round2(monthlySocialHousing * 12)
  const annualSpecialDeduction = round2(monthlySpecialTotal * 12 + seriousIllnessAnnual)

  // 校验：五险一金 + 专项附加扣除不能超过收入
  if (
    monthlySocialHousing + monthlySpecialTotal > monthlyGrossSalary ||
    annualSocialHousing + annualSpecialDeduction > annualGross
  ) {
    return { ok: false, errors: ['deduction_exceeds_income'] }
  }

  // 1. 全年 12 个月累计预扣法明细（月度预扣不含仅年度汇算扣除的大病医疗）
  const schedule: MonthlyCumulativeRow[] = []
  let prevCumulativeTax = 0

  for (let month = 1; month <= 12; month++) {
    const cumulativeGross = round2(monthlyGrossSalary * month)
    const cumulativeBasicDeduction = DEFAULT_TAX_THRESHOLD * month
    const cumulativeSocialHousing = round2(monthlySocialHousing * month)
    const cumulativeSpecialDeduction = round2(monthlySpecialTotal * month)
    const cumulativeTaxableIncome = round2(
      Math.max(
        0,
        cumulativeGross -
          cumulativeBasicDeduction -
          cumulativeSocialHousing -
          cumulativeSpecialDeduction
      )
    )
    const taxLookup = lookupAnnualTax(cumulativeTaxableIncome)
    const cumulativeTax = taxLookup.tax
    const monthlyTax = round2(Math.max(0, cumulativeTax - prevCumulativeTax))
    const monthlyNet = round2(Math.max(0, monthlyGrossSalary - monthlySocialHousing - monthlyTax))
    prevCumulativeTax = cumulativeTax

    schedule.push({
      month,
      cumulativeGross,
      cumulativeBasicDeduction,
      cumulativeSocialHousing,
      cumulativeSpecialDeduction,
      cumulativeTaxableIncome,
      bracketLevel: taxLookup.level,
      taxRate: taxLookup.rate,
      quickDeduction: taxLookup.quickDeduction,
      cumulativeTax,
      monthlyTax,
      monthlyNet,
    })
  }

  const firstMonth = schedule[0]
  const lastMonth = schedule[schedule.length - 1]
  const totalWithheldTax = lastMonth.cumulativeTax
  const averageMonthlyTax = round2(totalWithheldTax / 12)
  const averageMonthlyNet = round2(
    Math.max(0, monthlyGrossSalary - monthlySocialHousing - averageMonthlyTax)
  )
  const withholdingEffectiveRate =
    annualGross > 0 ? round2((totalWithheldTax / annualGross) * 100) : 0

  // 2. 年度汇算清缴口径（计入六项专项附加扣除，含大病医疗）
  const annualTaxableIncome = round2(
    Math.max(
      0,
      annualGross - annualSocialHousing - ANNUAL_BASIC_DEDUCTION - annualSpecialDeduction
    )
  )
  const annualLookup = lookupAnnualTax(annualTaxableIncome)
  const annualTax = annualLookup.tax
  const annualNetIncome = round2(Math.max(0, annualGross - annualSocialHousing - annualTax))
  const annualEffectiveRate = annualGross > 0 ? round2((annualTax / annualGross) * 100) : 0
  const tierBreakdown = computeAnnualTierBreakdown(annualTaxableIncome)
  const annualRefundOrPayable = round2(totalWithheldTax - annualTax)

  const hasLoanAndRentOverlap =
    Boolean(input.specialDeductions.housingLoanInterest?.enabled) &&
    Boolean(input.specialDeductions.housingRent?.enabled)

  return {
    ok: true,
    data: {
      incomeMode: input.incomeMode,
      monthlyGrossSalary,
      monthlySocialHousing,
      monthlyBasicDeduction: DEFAULT_TAX_THRESHOLD,
      monthlySpecialDeduction: monthlySpecialTotal,
      seriousIllnessAnnualDeduction: seriousIllnessAnnual,
      monthlyWithholding: {
        firstMonthTax: firstMonth.monthlyTax,
        firstMonthNet: firstMonth.monthlyNet,
        lastMonthTax: lastMonth.monthlyTax,
        lastMonthNet: lastMonth.monthlyNet,
        averageMonthlyTax,
        averageMonthlyNet,
        totalWithheldTax,
        effectiveTaxRate: withholdingEffectiveRate,
        latestBracketLevel: lastMonth.bracketLevel,
        latestTaxRate: lastMonth.taxRate,
        latestQuickDeduction: lastMonth.quickDeduction,
        schedule,
      },
      annualSettlement: {
        grossAmount: annualGross,
        socialHousingDeduction: annualSocialHousing,
        basicDeduction: ANNUAL_BASIC_DEDUCTION,
        specialDeduction: annualSpecialDeduction,
        taxableIncome: annualTaxableIncome,
        bracketLevel: annualLookup.level,
        taxRate: annualLookup.rate,
        quickDeduction: annualLookup.quickDeduction,
        tax: annualTax,
        netIncome: annualNetIncome,
        effectiveTaxRate: annualEffectiveRate,
        tierBreakdown,
      },
      annualRefundOrPayable,
      hasLoanAndRentOverlap,
    },
  }
}
