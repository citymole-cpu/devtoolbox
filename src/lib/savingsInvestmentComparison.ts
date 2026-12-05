export type InvestmentProductId = 'deposit' | 'bond' | 'mmf' | 'wmp'
export type TermUnit = 'months' | 'years'
export type DepositTierId = '3m' | '6m' | '1y' | '2y' | '3y' | '5y'
export type BondPaymentMode = 'electronic' | 'certificate'
export type BondTermYears = 3 | 5
export type TaxPolicyMode = 'exempt_deposit_bond' | 'uniform'

export const MIN_TERM_MONTHS = 1
export const MAX_TERM_MONTHS = 360
export const MAX_PRINCIPAL = 1_000_000_000
export const MAX_RATE_PERCENT = 50
export const MAX_FEE_PERCENT = 20
export const MAX_TAX_RATE_PERCENT = 50
export const MAX_INFLATION_PERCENT = 30

export interface DepositTierPreset {
  id: DepositTierId
  months: number
  defaultRatePercent: number
}

export const DEPOSIT_TIER_PRESETS: Record<DepositTierId, DepositTierPreset> = {
  '3m': { id: '3m', months: 3, defaultRatePercent: 1.05 },
  '6m': { id: '6m', months: 6, defaultRatePercent: 1.25 },
  '1y': { id: '1y', months: 12, defaultRatePercent: 1.45 },
  '2y': { id: '2y', months: 24, defaultRatePercent: 1.75 },
  '3y': { id: '3y', months: 36, defaultRatePercent: 2.15 },
  '5y': { id: '5y', months: 60, defaultRatePercent: 2.2 },
}

export interface SavingsComparisonInput {
  principal: string
  termValue: string
  termUnit: TermUnit
  depositTier: DepositTierId
  depositRatePercent: string
  depositDemandRatePercent: string
  depositAutoRollover: boolean
  bondRatePercent: string
  bondTermYears: BondTermYears
  bondPaymentMode: BondPaymentMode
  mmfYieldLowPercent: string
  mmfYieldPercent: string
  mmfYieldHighPercent: string
  wmpRatePercent: string
  wmpSubscriptionFeePercent: string
  wmpManagementFeePercent: string
  incomeTaxRatePercent: string
  taxPolicyMode: TaxPolicyMode
  inflationRatePercent: string
  enforceLiquidityRules: boolean
}

export interface ParsedSavingsComparisonInput {
  principal: number
  termValue: number
  termUnit: TermUnit
  totalMonths: number
  years: number
  depositTier: DepositTierId
  depositTierMonths: number
  depositRatePercent: number
  depositDemandRatePercent: number
  depositAutoRollover: boolean
  bondRatePercent: number
  bondTermYears: BondTermYears
  bondPaymentMode: BondPaymentMode
  mmfYieldLowPercent: number
  mmfYieldPercent: number
  mmfYieldHighPercent: number
  wmpRatePercent: number
  wmpSubscriptionFeePercent: number
  wmpManagementFeePercent: number
  incomeTaxRatePercent: number
  taxPolicyMode: TaxPolicyMode
  inflationRatePercent: number
  enforceLiquidityRules: boolean
}

export type SavingsComparisonErrorCode =
  | 'empty_principal'
  | 'invalid_principal'
  | 'principal_out_of_range'
  | 'empty_term'
  | 'invalid_term'
  | 'term_out_of_range'
  | 'empty_deposit_rate'
  | 'invalid_deposit_rate'
  | 'deposit_rate_out_of_range'
  | 'empty_demand_rate'
  | 'invalid_demand_rate'
  | 'demand_rate_out_of_range'
  | 'empty_bond_rate'
  | 'invalid_bond_rate'
  | 'bond_rate_out_of_range'
  | 'empty_mmf_yield'
  | 'invalid_mmf_yield'
  | 'mmf_yield_out_of_range'
  | 'mmf_range_inverted'
  | 'empty_wmp_rate'
  | 'invalid_wmp_rate'
  | 'wmp_rate_out_of_range'
  | 'empty_wmp_sub_fee'
  | 'invalid_wmp_sub_fee'
  | 'wmp_sub_fee_out_of_range'
  | 'empty_wmp_mgmt_fee'
  | 'invalid_wmp_mgmt_fee'
  | 'wmp_mgmt_fee_out_of_range'
  | 'empty_tax_rate'
  | 'invalid_tax_rate'
  | 'tax_rate_out_of_range'
  | 'empty_inflation_rate'
  | 'invalid_inflation_rate'
  | 'inflation_rate_out_of_range'

export interface ProductComparisonItem {
  id: InvestmentProductId
  grossEndingAmount: number
  grossProfit: number
  feeCost: number
  effectiveTaxRatePercent: number
  taxAmount: number
  afterTaxEndingAmount: number
  afterTaxProfit: number
  equivalentAnnualYieldPercent: number
  realEndingValue: number
  realProfit: number
  realAnnualYieldPercent: number
  isNegativeRealReturn: boolean
  isNegativeNominalReturn: boolean
  liquidityLevel: 'high' | 'medium' | 'low'
  earlyExitTriggered: boolean
  /** Only populated for MMF: fluctuation range */
  rangeLowAfterTaxProfit?: number
  rangeHighAfterTaxProfit?: number
  rangeLowAnnualYieldPercent?: number
  rangeHighAnnualYieldPercent?: number
}

export interface TermSensitivityRow {
  months: number
  bestProduct: InvestmentProductId
  depositAfterTaxProfit: number
  bondAfterTaxProfit: number
  mmfAfterTaxProfit: number
  wmpAfterTaxProfit: number
}

export interface CurvePoint {
  periodIndex: number
  labelMonths: number
  depositEnding: number
  bondEnding: number
  mmfEnding: number
  wmpEnding: number
  depositRealEnding: number
  bondRealEnding: number
  mmfRealEnding: number
  wmpRealEnding: number
}

export interface CrossoverAnalysis {
  /** Minimum WMP expected annual rate (%) needed to match MMF after tax over current term */
  wmpBreakevenRateVsMmf: number | null
  /** Minimum WMP expected annual rate (%) needed to match Deposit after tax over current term */
  wmpBreakevenRateVsDeposit: number | null
  /** Minimum Deposit annual rate (%) needed to match Treasury Bond after tax over current term */
  depositBreakevenRateVsBond: number | null
  /** Earliest month (1..240) where WMP overtakes MMF after tax, or null if never */
  wmpOvertakesMmfMonth: number | null
  /** Earliest month (1..240) where Treasury Bond overtakes Deposit after tax, or null if never */
  bondOvertakesDepositMonth: number | null
  /** Earliest month (1..240) where Deposit or Bond overtakes MMF after tax, or null if never */
  lockedOvertakesMmfMonth: number | null
}

export interface SavingsComparisonResult {
  input: ParsedSavingsComparisonInput
  products: Record<InvestmentProductId, ProductComparisonItem>
  productList: ProductComparisonItem[]
  bestProductId: InvestmentProductId
  bestRealProductId: InvestmentProductId
  secondBestProductId: InvestmentProductId
  advantageOverSecond: number
  allNegativeRealReturn: boolean
  anyNegativeRealReturn: boolean
  wmpEatenByFees: boolean
  crossover: CrossoverAnalysis
  termSensitivity: TermSensitivityRow[]
  horizonCurve: CurvePoint[]
  longTermCurve: CurvePoint[]
  longTermCurveYears: number
}

export type SavingsComparisonOutput =
  | { ok: true; data: SavingsComparisonResult }
  | { ok: false; errors: SavingsComparisonErrorCode[] }

export function createDefaultSavingsComparisonInput(): SavingsComparisonInput {
  return {
    principal: '100000',
    termValue: '3',
    termUnit: 'years',
    depositTier: '3y',
    depositRatePercent: '2.15',
    depositDemandRatePercent: '0.20',
    depositAutoRollover: true,
    bondRatePercent: '2.45',
    bondTermYears: 3,
    bondPaymentMode: 'electronic',
    mmfYieldLowPercent: '1.45',
    mmfYieldPercent: '1.80',
    mmfYieldHighPercent: '2.20',
    wmpRatePercent: '2.85',
    wmpSubscriptionFeePercent: '0.10',
    wmpManagementFeePercent: '0.35',
    incomeTaxRatePercent: '0',
    taxPolicyMode: 'exempt_deposit_bond',
    inflationRatePercent: '2.0',
    enforceLiquidityRules: true,
  }
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}

function resolveTotalMonths(termValue: number, termUnit: TermUnit): number {
  if (!Number.isFinite(termValue)) return NaN
  const raw = termUnit === 'years' ? termValue * 12 : termValue
  const rounded = Math.round(raw)
  return Math.abs(raw - rounded) < 1e-9 ? rounded : NaN
}

function parseNumericField(
  raw: string,
  emptyCode: SavingsComparisonErrorCode,
  invalidCode: SavingsComparisonErrorCode,
  rangeCode: SavingsComparisonErrorCode,
  min: number,
  max: number,
  allowZero: boolean,
  errors: SavingsComparisonErrorCode[]
): number {
  const trimmed = raw.trim()
  if (!trimmed) {
    errors.push(emptyCode)
    return NaN
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    errors.push(invalidCode)
    return NaN
  }
  if (allowZero ? num < min : num <= min) {
    errors.push(num < 0 ? invalidCode : rangeCode)
    return NaN
  }
  if (num > max) {
    errors.push(rangeCode)
    return NaN
  }
  return num
}

export function validateAndParseInput(
  input: SavingsComparisonInput
): { errors: SavingsComparisonErrorCode[]; parsed?: ParsedSavingsComparisonInput } {
  const errors: SavingsComparisonErrorCode[] = []

  const principal = parseNumericField(
    input.principal,
    'empty_principal',
    'invalid_principal',
    'principal_out_of_range',
    0,
    MAX_PRINCIPAL,
    false,
    errors
  )

  const termTrimmed = input.termValue.trim()
  let termValue = NaN
  let totalMonths = NaN
  if (!termTrimmed) {
    errors.push('empty_term')
  } else {
    termValue = Number(termTrimmed)
    totalMonths = resolveTotalMonths(termValue, input.termUnit)
    if (!Number.isFinite(termValue) || termValue <= 0 || !Number.isInteger(totalMonths)) {
      errors.push('invalid_term')
    } else if (totalMonths < MIN_TERM_MONTHS || totalMonths > MAX_TERM_MONTHS) {
      errors.push('term_out_of_range')
    }
  }

  const depositRatePercent = parseNumericField(
    input.depositRatePercent,
    'empty_deposit_rate',
    'invalid_deposit_rate',
    'deposit_rate_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const depositDemandRatePercent = parseNumericField(
    input.depositDemandRatePercent,
    'empty_demand_rate',
    'invalid_demand_rate',
    'demand_rate_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const bondRatePercent = parseNumericField(
    input.bondRatePercent,
    'empty_bond_rate',
    'invalid_bond_rate',
    'bond_rate_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const mmfYieldLowPercent = parseNumericField(
    input.mmfYieldLowPercent,
    'empty_mmf_yield',
    'invalid_mmf_yield',
    'mmf_yield_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const mmfYieldPercent = parseNumericField(
    input.mmfYieldPercent,
    'empty_mmf_yield',
    'invalid_mmf_yield',
    'mmf_yield_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const mmfYieldHighPercent = parseNumericField(
    input.mmfYieldHighPercent,
    'empty_mmf_yield',
    'invalid_mmf_yield',
    'mmf_yield_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  if (
    Number.isFinite(mmfYieldLowPercent) &&
    Number.isFinite(mmfYieldPercent) &&
    Number.isFinite(mmfYieldHighPercent) &&
    (mmfYieldLowPercent > mmfYieldPercent || mmfYieldPercent > mmfYieldHighPercent)
  ) {
    errors.push('mmf_range_inverted')
  }

  const wmpRatePercent = parseNumericField(
    input.wmpRatePercent,
    'empty_wmp_rate',
    'invalid_wmp_rate',
    'wmp_rate_out_of_range',
    0,
    MAX_RATE_PERCENT,
    true,
    errors
  )

  const wmpSubscriptionFeePercent = parseNumericField(
    input.wmpSubscriptionFeePercent,
    'empty_wmp_sub_fee',
    'invalid_wmp_sub_fee',
    'wmp_sub_fee_out_of_range',
    0,
    MAX_FEE_PERCENT,
    true,
    errors
  )

  const wmpManagementFeePercent = parseNumericField(
    input.wmpManagementFeePercent,
    'empty_wmp_mgmt_fee',
    'invalid_wmp_mgmt_fee',
    'wmp_mgmt_fee_out_of_range',
    0,
    MAX_FEE_PERCENT,
    true,
    errors
  )

  const incomeTaxRatePercent = parseNumericField(
    input.incomeTaxRatePercent,
    'empty_tax_rate',
    'invalid_tax_rate',
    'tax_rate_out_of_range',
    0,
    MAX_TAX_RATE_PERCENT,
    true,
    errors
  )

  const inflationRatePercent = parseNumericField(
    input.inflationRatePercent,
    'empty_inflation_rate',
    'invalid_inflation_rate',
    'inflation_rate_out_of_range',
    0,
    MAX_INFLATION_PERCENT,
    true,
    errors
  )

  const uniqueErrors = Array.from(new Set(errors))
  if (uniqueErrors.length > 0) {
    return { errors: uniqueErrors }
  }

  const tierMonths = DEPOSIT_TIER_PRESETS[input.depositTier].months

  return {
    errors: [],
    parsed: {
      principal,
      termValue,
      termUnit: input.termUnit,
      totalMonths,
      years: totalMonths / 12,
      depositTier: input.depositTier,
      depositTierMonths: tierMonths,
      depositRatePercent,
      depositDemandRatePercent,
      depositAutoRollover: input.depositAutoRollover,
      bondRatePercent,
      bondTermYears: input.bondTermYears,
      bondPaymentMode: input.bondPaymentMode,
      mmfYieldLowPercent,
      mmfYieldPercent,
      mmfYieldHighPercent,
      wmpRatePercent,
      wmpSubscriptionFeePercent,
      wmpManagementFeePercent,
      incomeTaxRatePercent,
      taxPolicyMode: input.taxPolicyMode,
      inflationRatePercent,
      enforceLiquidityRules: input.enforceLiquidityRules,
    },
  }
}

function getEffectiveTaxRate(
  id: InvestmentProductId,
  incomeTaxRatePercent: number,
  taxPolicyMode: TaxPolicyMode
): number {
  if (taxPolicyMode === 'exempt_deposit_bond' && (id === 'deposit' || id === 'bond')) {
    return 0
  }
  return incomeTaxRatePercent / 100
}

function computeFixedDeposit(
  p: ParsedSavingsComparisonInput,
  months: number,
  overrideRatePercent?: number
): {
  grossEnding: number
  feeCost: number
  earlyExitTriggered: boolean
} {
  const r = (overrideRatePercent ?? p.depositRatePercent) / 100
  const demandRate = p.depositDemandRatePercent / 100
  const tierMonths = p.depositTierMonths
  const tierYears = tierMonths / 12

  if (!p.enforceLiquidityRules) {
    // Pure rate comparison mode: compound per selected tier or annually
    const years = months / 12
    const ending = p.depositAutoRollover
      ? p.principal * Math.pow(1 + r * tierYears, months / tierMonths)
      : p.principal * (1 + r * years)
    return { grossEnding: ending, feeCost: 0, earlyExitTriggered: false }
  }

  const cycles = Math.floor(months / tierMonths)
  const remMonths = months % tierMonths
  const earlyExitTriggered = cycles === 0 || remMonths > 0

  let balance = p.principal
  if (cycles >= 1) {
    if (p.depositAutoRollover) {
      balance = p.principal * Math.pow(1 + r * tierYears, cycles)
    } else {
      balance = p.principal * (1 + r * tierYears * cycles)
    }
  }

  if (remMonths > 0) {
    balance = balance * (1 + demandRate * (remMonths / 12))
  }

  return {
    grossEnding: balance,
    feeCost: 0,
    earlyExitTriggered,
  }
}

function computeTreasuryBond(
  p: ParsedSavingsComparisonInput,
  months: number
): {
  grossEnding: number
  feeCost: number
  earlyExitTriggered: boolean
} {
  const r = p.bondRatePercent / 100
  const bondMonths = p.bondTermYears * 12

  if (!p.enforceLiquidityRules) {
    const years = months / 12
    const ending =
      p.bondPaymentMode === 'electronic'
        ? p.principal * Math.pow(1 + r, years)
        : p.principal * (1 + r * years)
    return { grossEnding: ending, feeCost: 0, earlyExitTriggered: false }
  }

  const fullCycles = Math.floor(months / bondMonths)
  const remMonths = months % bondMonths

  let balance = p.principal
  if (fullCycles >= 1) {
    const cycleGrowth =
      p.bondPaymentMode === 'electronic'
        ? Math.pow(1 + r, p.bondTermYears)
        : 1 + r * p.bondTermYears
    balance = p.principal * Math.pow(cycleGrowth, fullCycles)
  }

  let feeCost = 0
  let earlyExitTriggered = false

  if (remMonths > 0) {
    earlyExitTriggered = true
    // PBOC savings bond early redemption rule reference:
    // < 6 months: 0 interest + 0.1% redemption fee
    // 6-24 months: deduct 180 days interest + 0.1% fee
    // 24-36 months: deduct 60 days interest + 0.1% fee
    // >= 36 months (for 5Y bond): deduct 60 days interest + 0.1% fee
    const redemptionFee = balance * 0.001
    feeCost = redemptionFee
    if (remMonths < 6) {
      balance = balance - redemptionFee
    } else {
      const remYears = remMonths / 12
      const penaltyDays = remMonths < 24 ? 180 : 60
      const effectiveYears = Math.max(0, remYears - penaltyDays / 365)
      const accrued =
        p.bondPaymentMode === 'electronic'
          ? balance * (Math.pow(1 + r, effectiveYears) - 1)
          : balance * (r * effectiveYears)
      balance = balance + accrued - redemptionFee
    }
  }

  return {
    grossEnding: balance,
    feeCost,
    earlyExitTriggered,
  }
}

function computeMmfEnding(principal: number, months: number, annualYieldPercent: number): number {
  const r = annualYieldPercent / 100
  const days = (months / 12) * 365
  return principal * Math.pow(1 + r / 365, days)
}

function computeWmp(
  p: ParsedSavingsComparisonInput,
  months: number,
  overrideRatePercent?: number
): {
  grossEnding: number
  grossBeforeFees: number
  feeCost: number
} {
  const r = (overrideRatePercent ?? p.wmpRatePercent) / 100
  const subFeeRate = p.wmpSubscriptionFeePercent / 100
  const mgmtFeeRate = p.wmpManagementFeePercent / 100
  const years = months / 12

  const grossBeforeFees = p.principal * Math.pow(1 + r, years)
  const netInvested = p.principal * (1 - subFeeRate)
  const netRate = r - mgmtFeeRate
  const grossEnding = netInvested * Math.pow(Math.max(0.0001, 1 + netRate), years)
  const feeCost = Math.max(0, grossBeforeFees - grossEnding)

  return {
    grossEnding,
    grossBeforeFees,
    feeCost,
  }
}

function buildProductItem(
  id: InvestmentProductId,
  p: ParsedSavingsComparisonInput,
  months: number,
  grossEnding: number,
  feeCost: number,
  earlyExitTriggered: boolean,
  liquidityLevel: 'high' | 'medium' | 'low'
): ProductComparisonItem {
  const years = months / 12
  const grossProfit = grossEnding - p.principal
  const taxRate = getEffectiveTaxRate(id, p.incomeTaxRatePercent, p.taxPolicyMode)
  const taxAmount = grossProfit > 0 ? grossProfit * taxRate : 0
  const afterTaxEndingAmount = grossEnding - taxAmount
  const afterTaxProfit = afterTaxEndingAmount - p.principal

  const equivalentAnnualYieldPercent =
    afterTaxEndingAmount > 0 && years > 0
      ? (Math.pow(afterTaxEndingAmount / p.principal, 1 / years) - 1) * 100
      : -100

  const inflationFactor = Math.pow(1 + p.inflationRatePercent / 100, years)
  const realEndingValue = afterTaxEndingAmount / inflationFactor
  const realProfit = realEndingValue - p.principal
  const realAnnualYieldPercent =
    ((1 + equivalentAnnualYieldPercent / 100) / (1 + p.inflationRatePercent / 100) - 1) * 100

  return {
    id,
    grossEndingAmount: round2(grossEnding),
    grossProfit: round2(grossProfit),
    feeCost: round2(feeCost),
    effectiveTaxRatePercent: round2(taxRate * 100),
    taxAmount: round2(taxAmount),
    afterTaxEndingAmount: round2(afterTaxEndingAmount),
    afterTaxProfit: round2(afterTaxProfit),
    equivalentAnnualYieldPercent: round2(equivalentAnnualYieldPercent),
    realEndingValue: round2(realEndingValue),
    realProfit: round2(realProfit),
    realAnnualYieldPercent: round2(realAnnualYieldPercent),
    isNegativeRealReturn: realProfit < -0.005,
    isNegativeNominalReturn: afterTaxProfit < -0.005,
    liquidityLevel,
    earlyExitTriggered,
  }
}

function evaluateProductAtMonths(
  id: InvestmentProductId,
  p: ParsedSavingsComparisonInput,
  months: number,
  overrideRatePercent?: number
): ProductComparisonItem {
  if (id === 'deposit') {
    const res = computeFixedDeposit(p, months, overrideRatePercent)
    return buildProductItem('deposit', p, months, res.grossEnding, res.feeCost, res.earlyExitTriggered, 'medium')
  }
  if (id === 'bond') {
    const res = computeTreasuryBond(p, months)
    return buildProductItem('bond', p, months, res.grossEnding, res.feeCost, res.earlyExitTriggered, 'low')
  }
  if (id === 'mmf') {
    const grossEnding = computeMmfEnding(p.principal, months, overrideRatePercent ?? p.mmfYieldPercent)
    const item = buildProductItem('mmf', p, months, grossEnding, 0, false, 'high')
    const lowItem = buildProductItem(
      'mmf',
      p,
      months,
      computeMmfEnding(p.principal, months, p.mmfYieldLowPercent),
      0,
      false,
      'high'
    )
    const highItem = buildProductItem(
      'mmf',
      p,
      months,
      computeMmfEnding(p.principal, months, p.mmfYieldHighPercent),
      0,
      false,
      'high'
    )
    item.rangeLowAfterTaxProfit = lowItem.afterTaxProfit
    item.rangeHighAfterTaxProfit = highItem.afterTaxProfit
    item.rangeLowAnnualYieldPercent = lowItem.equivalentAnnualYieldPercent
    item.rangeHighAnnualYieldPercent = highItem.equivalentAnnualYieldPercent
    return item
  }

  const res = computeWmp(p, months, overrideRatePercent)
  return buildProductItem('wmp', p, months, res.grossEnding, res.feeCost, false, 'medium')
}

function solveRateBreakeven(
  targetAfterTaxEnding: number,
  evalAtRate: (ratePercent: number) => number
): number | null {
  const lowVal = evalAtRate(0)
  const highVal = evalAtRate(MAX_RATE_PERCENT)
  if (targetAfterTaxEnding <= lowVal) return 0
  if (targetAfterTaxEnding > highVal) return null

  let lo = 0
  let hi = MAX_RATE_PERCENT
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2
    if (evalAtRate(mid) >= targetAfterTaxEnding) {
      hi = mid
    } else {
      lo = mid
    }
  }
  return round2((lo + hi) / 2)
}

function findFirstMonthWhere(
  maxMonths: number,
  predicate: (months: number) => boolean
): number | null {
  for (let m = 1; m <= maxMonths; m++) {
    if (predicate(m)) return m
  }
  return null
}

function pickBestId(items: ProductComparisonItem[]): InvestmentProductId {
  const sorted = [...items].sort((a, b) => b.afterTaxEndingAmount - a.afterTaxEndingAmount)
  return sorted[0].id
}

export function calculateSavingsComparison(
  input: SavingsComparisonInput
): SavingsComparisonOutput {
  const { errors, parsed } = validateAndParseInput(input)
  if (errors.length > 0 || !parsed) {
    return { ok: false, errors }
  }

  const deposit = evaluateProductAtMonths('deposit', parsed, parsed.totalMonths)
  const bond = evaluateProductAtMonths('bond', parsed, parsed.totalMonths)
  const mmf = evaluateProductAtMonths('mmf', parsed, parsed.totalMonths)
  const wmp = evaluateProductAtMonths('wmp', parsed, parsed.totalMonths)

  const products: Record<InvestmentProductId, ProductComparisonItem> = {
    deposit,
    bond,
    mmf,
    wmp,
  }
  const productList = [deposit, bond, mmf, wmp]

  const sortedByAfterTax = [...productList].sort(
    (a, b) => b.afterTaxEndingAmount - a.afterTaxEndingAmount
  )
  const sortedByReal = [...productList].sort((a, b) => b.realEndingValue - a.realEndingValue)

  const bestProductId = sortedByAfterTax[0].id
  const bestRealProductId = sortedByReal[0].id
  const secondBestProductId = sortedByAfterTax[1].id
  const advantageOverSecond = round2(
    sortedByAfterTax[0].afterTaxProfit - sortedByAfterTax[1].afterTaxProfit
  )

  const allNegativeRealReturn = productList.every(item => item.isNegativeRealReturn)
  const anyNegativeRealReturn = productList.some(item => item.isNegativeRealReturn)
  const wmpEatenByFees =
    wmp.grossProfit < 0 ||
    (wmp.feeCost > 0 && wmp.afterTaxProfit < mmf.afterTaxProfit && parsed.wmpRatePercent > parsed.mmfYieldPercent)

  // Crossover & breakeven analysis
  const wmpBreakevenRateVsMmf = solveRateBreakeven(
    mmf.afterTaxEndingAmount,
    rate => evaluateProductAtMonths('wmp', parsed, parsed.totalMonths, rate).afterTaxEndingAmount
  )
  const wmpBreakevenRateVsDeposit = solveRateBreakeven(
    deposit.afterTaxEndingAmount,
    rate => evaluateProductAtMonths('wmp', parsed, parsed.totalMonths, rate).afterTaxEndingAmount
  )
  const depositBreakevenRateVsBond = solveRateBreakeven(
    bond.afterTaxEndingAmount,
    rate => evaluateProductAtMonths('deposit', parsed, parsed.totalMonths, rate).afterTaxEndingAmount
  )

  const scanMaxMonths = 240
  const wmpOvertakesMmfMonth = findFirstMonthWhere(scanMaxMonths, m => {
    const w = evaluateProductAtMonths('wmp', parsed, m)
    const f = evaluateProductAtMonths('mmf', parsed, m)
    return w.afterTaxEndingAmount > f.afterTaxEndingAmount + 0.01
  })
  const bondOvertakesDepositMonth = findFirstMonthWhere(scanMaxMonths, m => {
    const b = evaluateProductAtMonths('bond', parsed, m)
    const d = evaluateProductAtMonths('deposit', parsed, m)
    return b.afterTaxEndingAmount > d.afterTaxEndingAmount + 0.01
  })
  const lockedOvertakesMmfMonth = findFirstMonthWhere(scanMaxMonths, m => {
    const d = evaluateProductAtMonths('deposit', parsed, m)
    const b = evaluateProductAtMonths('bond', parsed, m)
    const f = evaluateProductAtMonths('mmf', parsed, m)
    return Math.max(d.afterTaxEndingAmount, b.afterTaxEndingAmount) > f.afterTaxEndingAmount + 0.01
  })

  // Term sensitivity rows across standard horizons
  const standardHorizons = [3, 6, 12, 24, 36, 60, 120]
  const horizonSet = Array.from(new Set([...standardHorizons, parsed.totalMonths])).sort(
    (a, b) => a - b
  )
  const termSensitivity: TermSensitivityRow[] = horizonSet.map(months => {
    const d = evaluateProductAtMonths('deposit', parsed, months)
    const b = evaluateProductAtMonths('bond', parsed, months)
    const f = evaluateProductAtMonths('mmf', parsed, months)
    const w = evaluateProductAtMonths('wmp', parsed, months)
    return {
      months,
      bestProduct: pickBestId([d, b, f, w]),
      depositAfterTaxProfit: d.afterTaxProfit,
      bondAfterTaxProfit: b.afterTaxProfit,
      mmfAfterTaxProfit: f.afterTaxProfit,
      wmpAfterTaxProfit: w.afterTaxProfit,
    }
  })

  // Horizon curve (monthly if <= 24m, else every step or annual up to totalMonths)
  const horizonCurve: CurvePoint[] = []
  const stepMonths = parsed.totalMonths <= 24 ? 1 : parsed.totalMonths <= 60 ? 3 : 6
  const sampleMonths: number[] = []
  for (let m = stepMonths; m < parsed.totalMonths; m += stepMonths) {
    sampleMonths.push(m)
  }
  sampleMonths.push(parsed.totalMonths)

  sampleMonths.forEach((m, idx) => {
    const d = evaluateProductAtMonths('deposit', parsed, m)
    const b = evaluateProductAtMonths('bond', parsed, m)
    const f = evaluateProductAtMonths('mmf', parsed, m)
    const w = evaluateProductAtMonths('wmp', parsed, m)
    horizonCurve.push({
      periodIndex: idx + 1,
      labelMonths: m,
      depositEnding: d.afterTaxEndingAmount,
      bondEnding: b.afterTaxEndingAmount,
      mmfEnding: f.afterTaxEndingAmount,
      wmpEnding: w.afterTaxEndingAmount,
      depositRealEnding: d.realEndingValue,
      bondRealEnding: b.realEndingValue,
      mmfRealEnding: f.realEndingValue,
      wmpRealEnding: w.realEndingValue,
    })
  })

  // Long-term rollover compounding curve (1..longTermCurveYears)
  const longTermCurveYears = Math.min(30, Math.max(10, Math.ceil(parsed.totalMonths / 12)))
  const longTermCurve: CurvePoint[] = []
  for (let yr = 1; yr <= longTermCurveYears; yr++) {
    const m = yr * 12
    const d = evaluateProductAtMonths('deposit', parsed, m)
    const b = evaluateProductAtMonths('bond', parsed, m)
    const f = evaluateProductAtMonths('mmf', parsed, m)
    const w = evaluateProductAtMonths('wmp', parsed, m)
    longTermCurve.push({
      periodIndex: yr,
      labelMonths: m,
      depositEnding: d.afterTaxEndingAmount,
      bondEnding: b.afterTaxEndingAmount,
      mmfEnding: f.afterTaxEndingAmount,
      wmpEnding: w.afterTaxEndingAmount,
      depositRealEnding: d.realEndingValue,
      bondRealEnding: b.realEndingValue,
      mmfRealEnding: f.realEndingValue,
      wmpRealEnding: w.realEndingValue,
    })
  }

  return {
    ok: true,
    data: {
      input: parsed,
      products,
      productList,
      bestProductId,
      bestRealProductId,
      secondBestProductId,
      advantageOverSecond,
      allNegativeRealReturn,
      anyNegativeRealReturn,
      wmpEatenByFees,
      crossover: {
        wmpBreakevenRateVsMmf,
        wmpBreakevenRateVsDeposit,
        depositBreakevenRateVsBond,
        wmpOvertakesMmfMonth,
        bondOvertakesDepositMonth,
        lockedOvertakesMmfMonth,
      },
      termSensitivity,
      horizonCurve,
      longTermCurve,
      longTermCurveYears,
    },
  }
}
