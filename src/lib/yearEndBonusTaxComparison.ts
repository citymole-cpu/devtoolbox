import {
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  round2,
  type TaxBracket,
} from './salaryCalculator'
import {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  MAX_BONUS_AMOUNT,
  calculateSeparateBonusTax,
  lookupAnnualTax,
} from './yearEndBonusCalculator'

export {
  ANNUAL_BASIC_DEDUCTION,
  ANNUAL_TAX_BRACKETS,
  MAX_BONUS_AMOUNT,
  MONTHLY_TAX_BRACKETS,
  TAX_TABLE_VERSION_DATE,
  lookupAnnualTax,
  round2,
  type TaxBracket,
}

export type ComparisonIncomeMode = 'taxable' | 'salary'

export interface BonusTaxComparisonInput {
  bonusAmount: string
  incomeMode: ComparisonIncomeMode
  /** 全年综合所得应纳税所得额（不含年终奖，taxable 模式使用） */
  annualTaxableIncome: string
  /** 全年税前工资薪金收入（不含年终奖，salary 模式使用） */
  annualSalary: string
  /** 全年个人三险一金扣除总额（salary 模式使用） */
  annualSocialSecurity: string
  /** 全年专项附加扣除总额（salary 模式使用） */
  annualSpecialDeduction: string
}

export type BonusTaxComparisonErrorCode =
  | 'invalid_bonus_amount'
  | 'bonus_out_of_range'
  | 'invalid_annual_taxable_income'
  | 'annual_taxable_out_of_range'
  | 'invalid_annual_salary'
  | 'annual_salary_out_of_range'
  | 'invalid_annual_social_security'
  | 'annual_social_security_out_of_range'
  | 'invalid_annual_special_deduction'
  | 'annual_special_deduction_out_of_range'

export interface CliffRangeInfo {
  fromLevel: number
  toLevel: number
  fromRate: number
  toRate: number
  threshold: number
  maxInefficient: number
  taxAtThreshold: number
  netAtThreshold: number
  /** 刚越过 threshold 1 元时，单独计税税额跳升幅度（元） */
  jumpDeltaAtThreshold: number
}

export type CliffStatus = 'in_cliff' | 'near_threshold' | 'none'

export interface BonusCliffAnalysis {
  status: CliffStatus
  range: CliffRangeInfo | null
  /** 若处于跳档临界区间，单独计税比发 threshold 多缴的税额 */
  extraTaxOverThreshold: number
  /** 若处于跳档临界区间，税后比发 threshold 少的金额 */
  netLossVsThreshold: number
}

export interface SeparateMethodDetail {
  monthlyEquivalent: number
  bracketLevel: number
  taxRate: number
  quickDeduction: number
  bonusTax: number
  netBonus: number
  effectiveTaxRate: number
  regularAnnualTax: number
  totalAnnualTax: number
}

export interface CombinedMethodDetail {
  baseTaxableIncome: number
  rawComprehensiveNet: number
  totalTaxableIncome: number
  unusedDeductionOffset: number
  beforeBracketLevel: number
  beforeTaxRate: number
  afterBracketLevel: number
  afterTaxRate: number
  regularAnnualTax: number
  totalAnnualTax: number
  /** 并入方式下年终奖增量税额 = totalAnnualTax - regularAnnualTax */
  bonusTax: number
  netBonus: number
  effectiveTaxRate: number
}

export interface SalaryBreakdownSummary {
  annualSalary: number
  annualSocialSecurity: number
  annualBasicDeduction: number
  annualSpecialDeduction: number
  rawComprehensiveNet: number
  estimatedTaxableIncome: number
}

export type BetterTaxOption = 'separate' | 'combined' | 'equal'

export interface BonusMilestoneRow {
  bonusAmount: number
  separateTax: number
  combinedTax: number
  /** separateTax - combinedTax（正数表示单独计税多缴，负数表示单独计税更省） */
  difference: number
  betterMethod: BetterTaxOption
  savings: number
  inCliff: boolean
}

export interface BonusTaxComparisonResult {
  bonusAmount: number
  incomeMode: ComparisonIncomeMode
  salarySummary: SalaryBreakdownSummary | null
  separate: SeparateMethodDetail
  combined: CombinedMethodDetail
  /** separate.bonusTax - combined.bonusTax（正数表示单独计税多缴，负数表示并入多缴） */
  taxDifference: number
  betterMethod: BetterTaxOption
  taxSavings: number
  cliffAnalysis: BonusCliffAnalysis
  milestones: BonusMilestoneRow[]
}

export type BonusTaxComparisonOutcome =
  | { ok: true; data: BonusTaxComparisonResult }
  | { ok: false; errors: BonusTaxComparisonErrorCode[] }

/**
 * 根据月度税率表动态推算 6 个“多发少得”临界跳档区间
 */
export const SEPARATE_CLIFF_RANGES: readonly CliffRangeInfo[] = (() => {
  const ranges: CliffRangeInfo[] = []
  for (let i = 0; i < MONTHLY_TAX_BRACKETS.length - 1; i++) {
    const curr = MONTHLY_TAX_BRACKETS[i]
    const next = MONTHLY_TAX_BRACKETS[i + 1]
    const threshold = round2(curr.max * 12)
    const taxAtThreshold = round2(threshold * curr.rate - curr.quickDeduction)
    const netAtThreshold = round2(threshold - taxAtThreshold)
    const rawBreakEven = (netAtThreshold - next.quickDeduction) / (1 - next.rate)
    const maxInefficient = round2(rawBreakEven)
    const taxJustAbove = round2((threshold + 1) * next.rate - next.quickDeduction)
    const jumpDeltaAtThreshold = round2(taxJustAbove - taxAtThreshold)
    ranges.push({
      fromLevel: curr.level,
      toLevel: next.level,
      fromRate: curr.rate,
      toRate: next.rate,
      threshold,
      maxInefficient,
      taxAtThreshold,
      netAtThreshold,
      jumpDeltaAtThreshold,
    })
  }
  return ranges
})()

export const BONUS_MILESTONE_PRESETS = [
  36_000, 38_000, 144_000, 150_000, 300_000, 420_000, 660_000, 960_000,
] as const

function parseRequiredNonNegative(raw: string): number | null {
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
 * 分析年终奖是否处于单独计税跳档临界区间或临界点附近
 */
export function analyzeBonusCliff(
  bonusAmount: number,
  separateTax: number,
  separateNet: number
): BonusCliffAnalysis {
  if (bonusAmount <= 0) {
    return {
      status: 'none',
      range: null,
      extraTaxOverThreshold: 0,
      netLossVsThreshold: 0,
    }
  }

  for (const range of SEPARATE_CLIFF_RANGES) {
    if (bonusAmount > range.threshold && bonusAmount <= range.maxInefficient) {
      return {
        status: 'in_cliff',
        range,
        extraTaxOverThreshold: round2(Math.max(0, separateTax - range.taxAtThreshold)),
        netLossVsThreshold: round2(Math.max(0, range.netAtThreshold - separateNet)),
      }
    }
  }

  for (const range of SEPARATE_CLIFF_RANGES) {
    const nearLower = Math.max(1, range.threshold - Math.min(5000, round2(range.threshold * 0.08)))
    if (bonusAmount >= nearLower && bonusAmount <= range.threshold) {
      return {
        status: 'near_threshold',
        range,
        extraTaxOverThreshold: 0,
        netLossVsThreshold: 0,
      }
    }
  }

  return {
    status: 'none',
    range: null,
    extraTaxOverThreshold: 0,
    netLossVsThreshold: 0,
  }
}

function computeSingleBonusComparison(
  bonusAmount: number,
  rawComprehensiveNet: number,
  baseTaxableIncome: number,
  beforeLookup: ReturnType<typeof lookupAnnualTax>
): {
  separateTax: number
  separateNet: number
  separateBracketLevel: number
  separateTaxRate: number
  separateQuickDeduction: number
  separateMonthlyEquivalent: number
  separateEffectiveRate: number
  combinedTax: number
  combinedNet: number
  totalTaxableIncome: number
  unusedDeductionOffset: number
  afterLookup: ReturnType<typeof lookupAnnualTax>
  combinedEffectiveRate: number
  betterMethod: BetterTaxOption
  taxSavings: number
} {
  let separateTax = 0
  let separateNet = 0
  let separateBracketLevel = 0
  let separateTaxRate = 0
  let separateQuickDeduction = 0
  let separateMonthlyEquivalent = 0
  let separateEffectiveRate = 0

  if (bonusAmount > 0) {
    const sep = calculateSeparateBonusTax(bonusAmount)
    separateTax = sep.tax
    separateNet = sep.netBonus
    separateBracketLevel = sep.bracketLevel
    separateTaxRate = sep.taxRate
    separateQuickDeduction = sep.quickDeduction
    separateMonthlyEquivalent = sep.monthlyEquivalent
    separateEffectiveRate = sep.effectiveTaxRate
  }

  const totalTaxableIncome = round2(Math.max(0, rawComprehensiveNet + bonusAmount))
  const unusedDeductionOffset =
    rawComprehensiveNet < 0 ? round2(Math.min(bonusAmount, -rawComprehensiveNet)) : 0
  const afterLookup = lookupAnnualTax(totalTaxableIncome)
  const combinedTax = round2(Math.max(0, afterLookup.tax - beforeLookup.tax))
  const combinedNet = round2(Math.max(0, bonusAmount - combinedTax))
  const combinedEffectiveRate = bonusAmount > 0 ? round2((combinedTax / bonusAmount) * 100) : 0

  let betterMethod: BetterTaxOption = 'equal'
  if (separateTax < combinedTax) {
    betterMethod = 'separate'
  } else if (combinedTax < separateTax) {
    betterMethod = 'combined'
  }

  const taxSavings = round2(Math.abs(separateTax - combinedTax))

  return {
    separateTax,
    separateNet,
    separateBracketLevel,
    separateTaxRate,
    separateQuickDeduction,
    separateMonthlyEquivalent,
    separateEffectiveRate,
    combinedTax,
    combinedNet,
    totalTaxableIncome,
    unusedDeductionOffset,
    afterLookup,
    combinedEffectiveRate,
    betterMethod,
    taxSavings,
  }
}

export function compareBonusTaxMethods(
  input: BonusTaxComparisonInput
): BonusTaxComparisonOutcome {
  const errors: BonusTaxComparisonErrorCode[] = []

  const bonus = parseRequiredNonNegative(input.bonusAmount)
  if (bonus === null || bonus < 0) {
    errors.push('invalid_bonus_amount')
  } else if (bonus > MAX_BONUS_AMOUNT) {
    errors.push('bonus_out_of_range')
  }

  let parsedAnnualTaxable = 0
  let parsedAnnualSalary = 0
  let parsedAnnualSocial = 0
  let parsedAnnualSpecial = 0

  if (input.incomeMode === 'taxable') {
    const taxable = parseOptionalNonNegative(input.annualTaxableIncome)
    if (taxable === null || taxable < 0) {
      errors.push('invalid_annual_taxable_income')
    } else if (taxable > MAX_BONUS_AMOUNT) {
      errors.push('annual_taxable_out_of_range')
    } else {
      parsedAnnualTaxable = round2(taxable)
    }
  } else {
    const salary = parseOptionalNonNegative(input.annualSalary)
    if (salary === null || salary < 0) {
      errors.push('invalid_annual_salary')
    } else if (salary > MAX_BONUS_AMOUNT) {
      errors.push('annual_salary_out_of_range')
    } else {
      parsedAnnualSalary = round2(salary)
    }

    const social = parseOptionalNonNegative(input.annualSocialSecurity)
    if (social === null || social < 0) {
      errors.push('invalid_annual_social_security')
    } else if (social > MAX_BONUS_AMOUNT) {
      errors.push('annual_social_security_out_of_range')
    } else {
      parsedAnnualSocial = round2(social)
    }

    const special = parseOptionalNonNegative(input.annualSpecialDeduction)
    if (special === null || special < 0) {
      errors.push('invalid_annual_special_deduction')
    } else if (special > MAX_BONUS_AMOUNT) {
      errors.push('annual_special_deduction_out_of_range')
    } else {
      parsedAnnualSpecial = round2(special)
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const bonusAmount = round2(bonus!)
  let salarySummary: SalaryBreakdownSummary | null = null
  let rawComprehensiveNet = parsedAnnualTaxable
  let baseTaxableIncome = parsedAnnualTaxable

  if (input.incomeMode === 'salary') {
    rawComprehensiveNet = round2(
      parsedAnnualSalary - parsedAnnualSocial - ANNUAL_BASIC_DEDUCTION - parsedAnnualSpecial
    )
    baseTaxableIncome = round2(Math.max(0, rawComprehensiveNet))
    salarySummary = {
      annualSalary: parsedAnnualSalary,
      annualSocialSecurity: parsedAnnualSocial,
      annualBasicDeduction: ANNUAL_BASIC_DEDUCTION,
      annualSpecialDeduction: parsedAnnualSpecial,
      rawComprehensiveNet,
      estimatedTaxableIncome: baseTaxableIncome,
    }
  }

  const beforeLookup = lookupAnnualTax(baseTaxableIncome)
  const core = computeSingleBonusComparison(
    bonusAmount,
    rawComprehensiveNet,
    baseTaxableIncome,
    beforeLookup
  )

  const cliffAnalysis = analyzeBonusCliff(bonusAmount, core.separateTax, core.separateNet)

  const milestoneAmounts = Array.from(
    new Set<number>([...BONUS_MILESTONE_PRESETS, bonusAmount])
  ).sort((a, b) => a - b)

  const milestones: BonusMilestoneRow[] = milestoneAmounts.map(amount => {
    const row = computeSingleBonusComparison(
      amount,
      rawComprehensiveNet,
      baseTaxableIncome,
      beforeLookup
    )
    const cliff = analyzeBonusCliff(amount, row.separateTax, row.separateNet)
    return {
      bonusAmount: amount,
      separateTax: row.separateTax,
      combinedTax: row.combinedTax,
      difference: round2(row.separateTax - row.combinedTax),
      betterMethod: row.betterMethod,
      savings: row.taxSavings,
      inCliff: cliff.status === 'in_cliff',
    }
  })

  return {
    ok: true,
    data: {
      bonusAmount,
      incomeMode: input.incomeMode,
      salarySummary,
      separate: {
        monthlyEquivalent: core.separateMonthlyEquivalent,
        bracketLevel: core.separateBracketLevel,
        taxRate: core.separateTaxRate,
        quickDeduction: core.separateQuickDeduction,
        bonusTax: core.separateTax,
        netBonus: core.separateNet,
        effectiveTaxRate: core.separateEffectiveRate,
        regularAnnualTax: beforeLookup.tax,
        totalAnnualTax: round2(beforeLookup.tax + core.separateTax),
      },
      combined: {
        baseTaxableIncome,
        rawComprehensiveNet,
        totalTaxableIncome: core.totalTaxableIncome,
        unusedDeductionOffset: core.unusedDeductionOffset,
        beforeBracketLevel: beforeLookup.level,
        beforeTaxRate: beforeLookup.rate,
        afterBracketLevel: core.afterLookup.level,
        afterTaxRate: core.afterLookup.rate,
        regularAnnualTax: beforeLookup.tax,
        totalAnnualTax: core.afterLookup.tax,
        bonusTax: core.combinedTax,
        netBonus: core.combinedNet,
        effectiveTaxRate: core.combinedEffectiveRate,
      },
      taxDifference: round2(core.separateTax - core.combinedTax),
      betterMethod: core.betterMethod,
      taxSavings: core.taxSavings,
      cliffAnalysis,
      milestones,
    },
  }
}
