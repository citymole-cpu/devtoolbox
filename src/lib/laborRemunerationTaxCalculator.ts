/**
 * 中国个人所得税 — 劳务报酬所得预扣预缴计算模块
 * 依据：《中华人民共和国个人所得税法》及《个人所得税扣缴申报管理办法（试行）》
 * 预扣率表二（劳务报酬所得预扣预缴适用）
 */
export const LABOR_TAX_TABLE_VERSION_DATE = '2019-01-01'
export const MAX_LABOR_INCOME_AMOUNT = 100_000_000
export const FIXED_DEDUCTION_THRESHOLD = 4000
export const FIXED_DEDUCTION_AMOUNT = 800
export const PERCENTAGE_DEDUCTION_RATE = 0.2

export interface LaborTaxBracket {
  level: number
  /** 每次预扣预缴应纳税所得额下限（不含） */
  min: number
  /** 每次预扣预缴应纳税所得额上限（含），最高档为 Infinity */
  max: number
  /** 预扣率（小数，如 0.2 表示 20%） */
  rate: number
  /** 加征成数（0 = 无加征，0.5 = 加征五成，1 = 加征十成） */
  surchargeRatio: number
  /** 速算扣除数（元） */
  quickDeduction: number
}

export const LABOR_TAX_BRACKETS: readonly LaborTaxBracket[] = [
  { level: 1, min: 0, max: 20000, rate: 0.2, surchargeRatio: 0, quickDeduction: 0 },
  { level: 2, min: 20000, max: 50000, rate: 0.3, surchargeRatio: 0.5, quickDeduction: 2000 },
  { level: 3, min: 50000, max: Number.POSITIVE_INFINITY, rate: 0.4, surchargeRatio: 1, quickDeduction: 7000 },
] as const

export type LaborDeductionRule = 'fixed_800' | 'rate_20'

export interface LaborRemunerationTaxInput {
  income: string
}

export type LaborRemunerationTaxErrorCode =
  | 'invalid_income'
  | 'income_non_positive'
  | 'income_out_of_range'

export interface LaborTaxTierBreakdownItem {
  level: number
  min: number
  max: number
  rate: number
  surchargeRatio: number
  taxablePart: number
  taxAmount: number
}

export interface LaborRemunerationTaxResult {
  /** 单次劳务报酬税前收入（元） */
  grossIncome: number
  /** 费用扣除方式 */
  deductionRule: LaborDeductionRule
  /** 费用扣除额（元） */
  deductionAmount: number
  /** 应纳税所得额（元） */
  taxableIncome: number
  /** 适用预扣税率档位（0 表示免税/应纳税所得额为 0） */
  bracketLevel: number
  /** 适用预扣率（小数） */
  taxRate: number
  /** 加征成数 */
  surchargeRatio: number
  /** 速算扣除数（元） */
  quickDeduction: number
  /** 预扣预缴税额（元） */
  withheldTax: number
  /** 税后到手收入（元） */
  netIncome: number
  /** 实际税负率（%，0-100） */
  effectiveTaxRate: number
  /** 各级加征分段明细 */
  tierBreakdown: LaborTaxTierBreakdownItem[]
}

export type LaborRemunerationTaxOutcome =
  | { ok: true; data: LaborRemunerationTaxResult }
  | { ok: false; errors: LaborRemunerationTaxErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

/**
 * 查找应纳税所得额对应的劳务报酬预扣税率档位
 */
export function lookupLaborTaxBracket(taxableIncome: number): {
  level: number
  rate: number
  surchargeRatio: number
  quickDeduction: number
  tax: number
} {
  if (!Number.isFinite(taxableIncome) || taxableIncome <= 0) {
    return { level: 0, rate: 0, surchargeRatio: 0, quickDeduction: 0, tax: 0 }
  }
  const bracket =
    LABOR_TAX_BRACKETS.find(b => taxableIncome > b.min && taxableIncome <= b.max) ??
    LABOR_TAX_BRACKETS[LABOR_TAX_BRACKETS.length - 1]
  const tax = round2(Math.max(0, taxableIncome * bracket.rate - bracket.quickDeduction))
  return {
    level: bracket.level,
    rate: bracket.rate,
    surchargeRatio: bracket.surchargeRatio,
    quickDeduction: bracket.quickDeduction,
    tax,
  }
}

/**
 * 计算劳务报酬应纳税所得额在三档预扣率表中的分段税额明细
 */
export function computeLaborTierBreakdown(taxableIncome: number): LaborTaxTierBreakdownItem[] {
  if (!Number.isFinite(taxableIncome) || taxableIncome <= 0) {
    return []
  }
  const items: LaborTaxTierBreakdownItem[] = []
  for (const bracket of LABOR_TAX_BRACKETS) {
    if (taxableIncome <= bracket.min) break
    const upper = Number.isFinite(bracket.max) ? Math.min(taxableIncome, bracket.max) : taxableIncome
    const taxablePart = round2(Math.max(0, upper - bracket.min))
    if (taxablePart <= 0) continue
    items.push({
      level: bracket.level,
      min: bracket.min,
      max: bracket.max,
      rate: bracket.rate,
      surchargeRatio: bracket.surchargeRatio,
      taxablePart,
      taxAmount: round2(taxablePart * bracket.rate),
    })
  }
  return items
}

export function calculateLaborRemunerationTax(
  input: LaborRemunerationTaxInput
): LaborRemunerationTaxOutcome {
  const rawIncome = parseFiniteNumber(input.income)
  if (rawIncome === null) {
    return { ok: false, errors: ['invalid_income'] }
  }
  if (rawIncome <= 0) {
    return { ok: false, errors: ['income_non_positive'] }
  }
  if (rawIncome > MAX_LABOR_INCOME_AMOUNT) {
    return { ok: false, errors: ['income_out_of_range'] }
  }

  const grossIncome = round2(rawIncome)
  const deductionRule: LaborDeductionRule =
    grossIncome <= FIXED_DEDUCTION_THRESHOLD ? 'fixed_800' : 'rate_20'
  const deductionAmount =
    deductionRule === 'fixed_800'
      ? FIXED_DEDUCTION_AMOUNT
      : round2(grossIncome * PERCENTAGE_DEDUCTION_RATE)

  const taxableIncome = round2(Math.max(0, grossIncome - deductionAmount))
  const lookup = lookupLaborTaxBracket(taxableIncome)
  const withheldTax = lookup.tax
  const netIncome = round2(Math.max(0, grossIncome - withheldTax))
  const effectiveTaxRate = grossIncome > 0 ? round2((withheldTax / grossIncome) * 100) : 0
  const tierBreakdown = computeLaborTierBreakdown(taxableIncome)

  return {
    ok: true,
    data: {
      grossIncome,
      deductionRule,
      deductionAmount,
      taxableIncome,
      bracketLevel: lookup.level,
      taxRate: lookup.rate,
      surchargeRatio: lookup.surchargeRatio,
      quickDeduction: lookup.quickDeduction,
      withheldTax,
      netIncome,
      effectiveTaxRate,
      tierBreakdown,
    },
  }
}
