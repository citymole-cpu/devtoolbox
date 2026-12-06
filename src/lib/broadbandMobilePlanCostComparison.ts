export type BroadbandSpeedTier = '100M' | '300M' | '500M' | '1000M'
export type MobilePlanTierId = 'light' | 'standard' | 'plus' | 'unlimited' | 'custom'
export type PlanTypeId = 'standalone' | 'bundle'

export const BROADBAND_SPEED_ORDER: BroadbandSpeedTier[] = ['100M', '300M', '500M', '1000M']
export const MOBILE_TIER_ORDER: Exclude<MobilePlanTierId, 'custom'>[] = [
  'light',
  'standard',
  'plus',
  'unlimited',
]
export const MIN_MOBILE_LINES = 1
export const MAX_MOBILE_LINES = 6
export const MAX_BUNDLE_INCLUDED_LINES = 3
export const MAX_MONEY_INPUT = 1_000_000
export const MAX_OVERAGE_GB = 10_000

export interface BroadbandTierReference {
  standaloneMonthlyFee: number
  bundleBaseMonthlyFee: number
  bundleSharedDataGb: number
  bundleSharedVoiceMinutes: number
}

export const BROADBAND_TIER_REFERENCES: Record<BroadbandSpeedTier, BroadbandTierReference> = {
  '100M': {
    standaloneMonthlyFee: 40,
    bundleBaseMonthlyFee: 99,
    bundleSharedDataGb: 40,
    bundleSharedVoiceMinutes: 300,
  },
  '300M': {
    standaloneMonthlyFee: 60,
    bundleBaseMonthlyFee: 129,
    bundleSharedDataGb: 60,
    bundleSharedVoiceMinutes: 500,
  },
  '500M': {
    standaloneMonthlyFee: 90,
    bundleBaseMonthlyFee: 169,
    bundleSharedDataGb: 100,
    bundleSharedVoiceMinutes: 800,
  },
  '1000M': {
    standaloneMonthlyFee: 130,
    bundleBaseMonthlyFee: 219,
    bundleSharedDataGb: 150,
    bundleSharedVoiceMinutes: 1200,
  },
}

export interface MobileTierReference {
  dataGb: number
  voiceMinutes: number
  monthlyFee: number
}

export const MOBILE_TIER_REFERENCES: Record<
  Exclude<MobilePlanTierId, 'custom'>,
  MobileTierReference
> = {
  light: { dataGb: 20, voiceMinutes: 100, monthlyFee: 29 },
  standard: { dataGb: 40, voiceMinutes: 300, monthlyFee: 49 },
  plus: { dataGb: 80, voiceMinutes: 500, monthlyFee: 79 },
  unlimited: { dataGb: 150, voiceMinutes: 1000, monthlyFee: 119 },
}

export interface MobileLineRawConfig {
  tier: MobilePlanTierId
  monthlyFee: string
  dataGb: string
  voiceMinutes: string
}

export interface BroadbandMobileRawInput {
  broadbandSpeed: BroadbandSpeedTier
  standaloneBroadbandMonthlyFee: string
  mobileLineCount: number
  mobileLines: MobileLineRawConfig[] // always length 6
  bundleBaseMonthlyFee: string
  bundleIncludedLines: number // 1..3
  bundleExtraSimMonthlyFee: string
  bundleSharedDataGb: string
  bundleSharedVoiceMinutes: string
  standaloneFirstYearDiscountPct: string
  standaloneFirstYearRebate: string
  bundleFirstYearDiscountPct: string
  bundleFirstYearRebate: string
  overageUnitPricePerGb: string
  annualOverageGb: string
}

export interface BroadbandMobilePreset {
  id: 'single_starter' | 'couple_balanced' | 'family_three' | 'multi_gen_gigabit'
  input: BroadbandMobileRawInput
}

export type PlannerErrorCode =
  | 'INVALID_LINE_COUNT'
  | 'INVALID_BUNDLE_INCLUDED_LINES'
  | 'INVALID_BROADBAND_FEE'
  | 'INVALID_MOBILE_LINE_FEE'
  | 'INVALID_MOBILE_LINE_QUOTA'
  | 'INVALID_BUNDLE_FEE'
  | 'INVALID_BUNDLE_QUOTA'
  | 'INVALID_DISCOUNT_PCT'
  | 'INVALID_REBATE'
  | 'INVALID_OVERAGE_PRICE'
  | 'INVALID_OVERAGE_GB'
  | 'OUT_OF_RANGE'

export interface PlanCostBreakdown {
  planType: PlanTypeId
  broadbandAnnualBeforeDiscount: number
  mobilePrimaryAnnualBeforeDiscount: number
  extraSimAnnualBeforeDiscount: number
  grossAnnualPlanFee: number
  discountPct: number
  discountAmount: number
  rebateAmount: number
  contractDiscountTotal: number
  planAnnualAfterContract: number
  overageAnnualCost: number
  totalAnnualCost: number
  monthlyAverageCost: number
  totalDataGbPerMonth: number
  totalVoiceMinutesPerMonth: number
  paidExtraSimCount: number
}

export interface CardCountCurvePoint {
  cardCount: number
  paidExtraSimCount: number
  standaloneAnnualCost: number
  bundleAnnualCost: number
  standaloneMonthlyAvg: number
  bundleMonthlyAvg: number
  bundleSavings: number // standalone - bundle
  cheaperPlan: PlanTypeId | 'tie'
  rankOrder: [PlanTypeId, PlanTypeId]
  isCrossoverToBundle: boolean
}

export interface OverageSensitivityRow {
  annualOverageGb: number
  isCurrent: boolean
  overageAnnualCost: number
  standaloneAnnualCost: number
  bundleAnnualCost: number
  standaloneMonthlyAvg: number
  bundleMonthlyAvg: number
  bundleSavings: number
  cheaperPlan: PlanTypeId | 'tie'
}

export interface ParsedMobileLine {
  index: number
  tier: MobilePlanTierId
  monthlyFee: number
  dataGb: number
  voiceMinutes: number
}

export interface BroadbandMobileResult {
  broadbandSpeed: BroadbandSpeedTier
  mobileLineCount: number
  bundleIncludedLines: number
  paidExtraSimCount: number
  activeLines: ParsedMobileLine[]
  standalone: PlanCostBreakdown
  bundle: PlanCostBreakdown
  cheaperPlan: PlanTypeId | 'tie'
  annualDifference: number // abs(standalone - bundle)
  monthlyDifference: number
  bundleSavings: number // standalone.totalAnnualCost - bundle.totalAnnualCost
  breakevenCardCount: number | null // smallest k in 1..6 where bundle < standalone; null if never beats standalone in 1..6
  breakevenStatus: 'already_at_1' | 'switches_at_k' | 'never_in_1_to_6'
  cardCountCurve: CardCountCurvePoint[]
  overageUnitPricePerGb: number
  annualOverageGb: number
  overageSensitivity: OverageSensitivityRow[]
}

export type ParseResult =
  | { ok: true; data: BroadbandMobileResult }
  | { ok: false; error: PlannerErrorCode }

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function makeLineFromTier(
  tier: Exclude<MobilePlanTierId, 'custom'>
): MobileLineRawConfig {
  const ref = MOBILE_TIER_REFERENCES[tier]
  return {
    tier,
    monthlyFee: String(ref.monthlyFee),
    dataGb: String(ref.dataGb),
    voiceMinutes: String(ref.voiceMinutes),
  }
}

function buildSixLines(
  tiers: Exclude<MobilePlanTierId, 'custom'>[]
): MobileLineRawConfig[] {
  const result: MobileLineRawConfig[] = []
  for (let i = 0; i < MAX_MOBILE_LINES; i++) {
    const tier = tiers[i] ?? tiers[tiers.length - 1] ?? 'standard'
    result.push(makeLineFromTier(tier))
  }
  return result
}

export const BROADBAND_MOBILE_PRESETS: BroadbandMobilePreset[] = [
  {
    id: 'single_starter',
    input: {
      broadbandSpeed: '300M',
      standaloneBroadbandMonthlyFee: '50',
      mobileLineCount: 1,
      mobileLines: buildSixLines(['standard', 'standard', 'light', 'light', 'light', 'light']),
      bundleBaseMonthlyFee: '139',
      bundleIncludedLines: 1,
      bundleExtraSimMonthlyFee: '10',
      bundleSharedDataGb: '60',
      bundleSharedVoiceMinutes: '500',
      standaloneFirstYearDiscountPct: '0',
      standaloneFirstYearRebate: '0',
      bundleFirstYearDiscountPct: '0',
      bundleFirstYearRebate: '0',
      overageUnitPricePerGb: '5',
      annualOverageGb: '0',
    },
  },
  {
    id: 'couple_balanced',
    input: {
      broadbandSpeed: '300M',
      standaloneBroadbandMonthlyFee: '60',
      mobileLineCount: 2,
      mobileLines: buildSixLines(['standard', 'standard', 'light', 'light', 'light', 'light']),
      bundleBaseMonthlyFee: '129',
      bundleIncludedLines: 1,
      bundleExtraSimMonthlyFee: '10',
      bundleSharedDataGb: '80',
      bundleSharedVoiceMinutes: '600',
      standaloneFirstYearDiscountPct: '0',
      standaloneFirstYearRebate: '120',
      bundleFirstYearDiscountPct: '5',
      bundleFirstYearRebate: '100',
      overageUnitPricePerGb: '5',
      annualOverageGb: '12',
    },
  },
  {
    id: 'family_three',
    input: {
      broadbandSpeed: '500M',
      standaloneBroadbandMonthlyFee: '90',
      mobileLineCount: 3,
      mobileLines: buildSixLines(['plus', 'standard', 'light', 'light', 'light', 'light']),
      bundleBaseMonthlyFee: '169',
      bundleIncludedLines: 1,
      bundleExtraSimMonthlyFee: '10',
      bundleSharedDataGb: '120',
      bundleSharedVoiceMinutes: '1000',
      standaloneFirstYearDiscountPct: '0',
      standaloneFirstYearRebate: '100',
      bundleFirstYearDiscountPct: '10',
      bundleFirstYearRebate: '120',
      overageUnitPricePerGb: '5',
      annualOverageGb: '10',
    },
  },
  {
    id: 'multi_gen_gigabit',
    input: {
      broadbandSpeed: '1000M',
      standaloneBroadbandMonthlyFee: '130',
      mobileLineCount: 5,
      mobileLines: buildSixLines(['plus', 'plus', 'standard', 'light', 'light', 'light']),
      bundleBaseMonthlyFee: '219',
      bundleIncludedLines: 2,
      bundleExtraSimMonthlyFee: '10',
      bundleSharedDataGb: '200',
      bundleSharedVoiceMinutes: '1500',
      standaloneFirstYearDiscountPct: '5',
      standaloneFirstYearRebate: '120',
      bundleFirstYearDiscountPct: '10',
      bundleFirstYearRebate: '240',
      overageUnitPricePerGb: '3',
      annualOverageGb: '20',
    },
  },
]

function parseNonNegativeNumber(
  raw: string,
  invalidCode: PlannerErrorCode,
  maxAllowed = MAX_MONEY_INPUT
): number | PlannerErrorCode {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return invalidCode
  if (n > maxAllowed) return 'OUT_OF_RANGE'
  return roundMoney(n)
}

function parsePctNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0 || n > 100) return null
  return roundMoney(n)
}

interface CorePlanEvalParams {
  standaloneBroadbandMonthlyFee: number
  linesSlice: ParsedMobileLine[]
  bundleBaseMonthlyFee: number
  bundleIncludedLines: number
  bundleExtraSimMonthlyFee: number
  bundleSharedDataGb: number
  bundleSharedVoiceMinutes: number
  standaloneDiscountPct: number
  standaloneRebate: number
  bundleDiscountPct: number
  bundleRebate: number
  overageAnnualCost: number
}

function evaluateForLineSlice(params: CorePlanEvalParams): {
  standalone: PlanCostBreakdown
  bundle: PlanCostBreakdown
  cheaperPlan: PlanTypeId | 'tie'
} {
  const {
    standaloneBroadbandMonthlyFee,
    linesSlice,
    bundleBaseMonthlyFee,
    bundleIncludedLines,
    bundleExtraSimMonthlyFee,
    bundleSharedDataGb,
    bundleSharedVoiceMinutes,
    standaloneDiscountPct,
    standaloneRebate,
    bundleDiscountPct,
    bundleRebate,
    overageAnnualCost,
  } = params

  const standaloneBroadbandAnnual = roundMoney(standaloneBroadbandMonthlyFee * 12)
  const standaloneMobileAnnual = roundMoney(
    linesSlice.reduce((sum, l) => sum + l.monthlyFee * 12, 0)
  )
  const standaloneGross = roundMoney(standaloneBroadbandAnnual + standaloneMobileAnnual)
  const standaloneDiscountAmt = roundMoney(standaloneGross * (standaloneDiscountPct / 100))
  const standaloneAfterDiscount = Math.max(0, roundMoney(standaloneGross - standaloneDiscountAmt))
  const standaloneEffectiveRebate = Math.min(standaloneAfterDiscount, standaloneRebate)
  const standaloneAfterContract = roundMoney(standaloneAfterDiscount - standaloneEffectiveRebate)
  const standaloneContractDiscountTotal = roundMoney(standaloneGross - standaloneAfterContract)
  const standaloneTotalAnnual = roundMoney(standaloneAfterContract + overageAnnualCost)

  const standaloneDataGb = roundMoney(linesSlice.reduce((sum, l) => sum + l.dataGb, 0))
  const standaloneVoiceMinutes = Math.round(
    linesSlice.reduce((sum, l) => sum + l.voiceMinutes, 0)
  )

  const standalone: PlanCostBreakdown = {
    planType: 'standalone',
    broadbandAnnualBeforeDiscount: standaloneBroadbandAnnual,
    mobilePrimaryAnnualBeforeDiscount: standaloneMobileAnnual,
    extraSimAnnualBeforeDiscount: 0,
    grossAnnualPlanFee: standaloneGross,
    discountPct: standaloneDiscountPct,
    discountAmount: standaloneDiscountAmt,
    rebateAmount: standaloneEffectiveRebate,
    contractDiscountTotal: standaloneContractDiscountTotal,
    planAnnualAfterContract: standaloneAfterContract,
    overageAnnualCost,
    totalAnnualCost: standaloneTotalAnnual,
    monthlyAverageCost: roundMoney(standaloneTotalAnnual / 12),
    totalDataGbPerMonth: standaloneDataGb,
    totalVoiceMinutesPerMonth: standaloneVoiceMinutes,
    paidExtraSimCount: 0,
  }

  const paidExtraSimCount = Math.max(0, linesSlice.length - bundleIncludedLines)
  const bundleBaseAnnual = roundMoney(bundleBaseMonthlyFee * 12)
  const bundleExtraSimAnnual = roundMoney(paidExtraSimCount * bundleExtraSimMonthlyFee * 12)
  const bundleGross = roundMoney(bundleBaseAnnual + bundleExtraSimAnnual)
  const bundleDiscountAmt = roundMoney(bundleGross * (bundleDiscountPct / 100))
  const bundleAfterDiscount = Math.max(0, roundMoney(bundleGross - bundleDiscountAmt))
  const bundleEffectiveRebate = Math.min(bundleAfterDiscount, bundleRebate)
  const bundleAfterContract = roundMoney(bundleAfterDiscount - bundleEffectiveRebate)
  const bundleContractDiscountTotal = roundMoney(bundleGross - bundleAfterContract)
  const bundleTotalAnnual = roundMoney(bundleAfterContract + overageAnnualCost)

  const bundle: PlanCostBreakdown = {
    planType: 'bundle',
    broadbandAnnualBeforeDiscount: bundleBaseAnnual,
    mobilePrimaryAnnualBeforeDiscount: 0,
    extraSimAnnualBeforeDiscount: bundleExtraSimAnnual,
    grossAnnualPlanFee: bundleGross,
    discountPct: bundleDiscountPct,
    discountAmount: bundleDiscountAmt,
    rebateAmount: bundleEffectiveRebate,
    contractDiscountTotal: bundleContractDiscountTotal,
    planAnnualAfterContract: bundleAfterContract,
    overageAnnualCost,
    totalAnnualCost: bundleTotalAnnual,
    monthlyAverageCost: roundMoney(bundleTotalAnnual / 12),
    totalDataGbPerMonth: bundleSharedDataGb,
    totalVoiceMinutesPerMonth: bundleSharedVoiceMinutes,
    paidExtraSimCount,
  }

  let cheaperPlan: PlanTypeId | 'tie' = 'tie'
  if (bundleTotalAnnual < standaloneTotalAnnual) {
    cheaperPlan = 'bundle'
  } else if (standaloneTotalAnnual < bundleTotalAnnual) {
    cheaperPlan = 'standalone'
  }

  return { standalone, bundle, cheaperPlan }
}

export function parseAndCalculateBroadbandMobile(
  raw: BroadbandMobileRawInput
): ParseResult {
  if (
    !Number.isInteger(raw.mobileLineCount) ||
    raw.mobileLineCount < MIN_MOBILE_LINES ||
    raw.mobileLineCount > MAX_MOBILE_LINES
  ) {
    return { ok: false, error: 'INVALID_LINE_COUNT' }
  }

  if (
    !Number.isInteger(raw.bundleIncludedLines) ||
    raw.bundleIncludedLines < 1 ||
    raw.bundleIncludedLines > MAX_BUNDLE_INCLUDED_LINES
  ) {
    return { ok: false, error: 'INVALID_BUNDLE_INCLUDED_LINES' }
  }

  const standaloneBroadbandMonthlyFee = parseNonNegativeNumber(
    raw.standaloneBroadbandMonthlyFee,
    'INVALID_BROADBAND_FEE'
  )
  if (typeof standaloneBroadbandMonthlyFee === 'string') {
    return { ok: false, error: standaloneBroadbandMonthlyFee }
  }

  const bundleBaseMonthlyFee = parseNonNegativeNumber(
    raw.bundleBaseMonthlyFee,
    'INVALID_BUNDLE_FEE'
  )
  if (typeof bundleBaseMonthlyFee === 'string') {
    return { ok: false, error: bundleBaseMonthlyFee }
  }

  const bundleExtraSimMonthlyFee = parseNonNegativeNumber(
    raw.bundleExtraSimMonthlyFee,
    'INVALID_BUNDLE_FEE'
  )
  if (typeof bundleExtraSimMonthlyFee === 'string') {
    return { ok: false, error: bundleExtraSimMonthlyFee }
  }

  const bundleSharedDataGb = parseNonNegativeNumber(
    raw.bundleSharedDataGb,
    'INVALID_BUNDLE_QUOTA',
    MAX_OVERAGE_GB
  )
  if (typeof bundleSharedDataGb === 'string') {
    return { ok: false, error: bundleSharedDataGb }
  }

  const bundleSharedVoiceMinutes = parseNonNegativeNumber(
    raw.bundleSharedVoiceMinutes,
    'INVALID_BUNDLE_QUOTA',
    100_000
  )
  if (typeof bundleSharedVoiceMinutes === 'string') {
    return { ok: false, error: bundleSharedVoiceMinutes }
  }

  const standaloneDiscountPct = parsePctNumber(raw.standaloneFirstYearDiscountPct)
  if (standaloneDiscountPct === null) {
    return { ok: false, error: 'INVALID_DISCOUNT_PCT' }
  }

  const bundleDiscountPct = parsePctNumber(raw.bundleFirstYearDiscountPct)
  if (bundleDiscountPct === null) {
    return { ok: false, error: 'INVALID_DISCOUNT_PCT' }
  }

  const standaloneRebate = parseNonNegativeNumber(
    raw.standaloneFirstYearRebate,
    'INVALID_REBATE'
  )
  if (typeof standaloneRebate === 'string') {
    return { ok: false, error: standaloneRebate }
  }

  const bundleRebate = parseNonNegativeNumber(raw.bundleFirstYearRebate, 'INVALID_REBATE')
  if (typeof bundleRebate === 'string') {
    return { ok: false, error: bundleRebate }
  }

  const overageUnitPricePerGb = parseNonNegativeNumber(
    raw.overageUnitPricePerGb,
    'INVALID_OVERAGE_PRICE',
    10_000
  )
  if (typeof overageUnitPricePerGb === 'string') {
    return { ok: false, error: overageUnitPricePerGb }
  }

  const annualOverageGb = parseNonNegativeNumber(
    raw.annualOverageGb,
    'INVALID_OVERAGE_GB',
    MAX_OVERAGE_GB
  )
  if (typeof annualOverageGb === 'string') {
    return { ok: false, error: annualOverageGb }
  }

  const allSixLines: ParsedMobileLine[] = []
  for (let i = 0; i < MAX_MOBILE_LINES; i++) {
    const cfg = raw.mobileLines[i] ?? makeLineFromTier('standard')
    const monthlyFee = parseNonNegativeNumber(cfg.monthlyFee, 'INVALID_MOBILE_LINE_FEE')
    if (typeof monthlyFee === 'string') return { ok: false, error: monthlyFee }

    const dataGb = parseNonNegativeNumber(cfg.dataGb, 'INVALID_MOBILE_LINE_QUOTA', MAX_OVERAGE_GB)
    if (typeof dataGb === 'string') return { ok: false, error: dataGb }

    const voiceMinutes = parseNonNegativeNumber(
      cfg.voiceMinutes,
      'INVALID_MOBILE_LINE_QUOTA',
      100_000
    )
    if (typeof voiceMinutes === 'string') return { ok: false, error: voiceMinutes }

    allSixLines.push({
      index: i + 1,
      tier: cfg.tier,
      monthlyFee,
      dataGb,
      voiceMinutes,
    })
  }

  const overageAnnualCost = roundMoney(overageUnitPricePerGb * annualOverageGb)
  const activeLines = allSixLines.slice(0, raw.mobileLineCount)

  const currentEval = evaluateForLineSlice({
    standaloneBroadbandMonthlyFee,
    linesSlice: activeLines,
    bundleBaseMonthlyFee,
    bundleIncludedLines: raw.bundleIncludedLines,
    bundleExtraSimMonthlyFee,
    bundleSharedDataGb,
    bundleSharedVoiceMinutes,
    standaloneDiscountPct,
    standaloneRebate,
    bundleDiscountPct,
    bundleRebate,
    overageAnnualCost,
  })

  // 1-6 card count curve
  const cardCountCurve: CardCountCurvePoint[] = []
  let breakevenCardCount: number | null = null
  let prevCheaper: PlanTypeId | 'tie' | null = null

  for (let k = MIN_MOBILE_LINES; k <= MAX_MOBILE_LINES; k++) {
    const slice = allSixLines.slice(0, k)
    const ev = evaluateForLineSlice({
      standaloneBroadbandMonthlyFee,
      linesSlice: slice,
      bundleBaseMonthlyFee,
      bundleIncludedLines: raw.bundleIncludedLines,
      bundleExtraSimMonthlyFee,
      bundleSharedDataGb,
      bundleSharedVoiceMinutes,
      standaloneDiscountPct,
      standaloneRebate,
      bundleDiscountPct,
      bundleRebate,
      overageAnnualCost,
    })

    const bundleSavings = roundMoney(ev.standalone.totalAnnualCost - ev.bundle.totalAnnualCost)
    if (breakevenCardCount === null && ev.cheaperPlan === 'bundle') {
      breakevenCardCount = k
    }

    const isCrossoverToBundle =
      k > 1 && prevCheaper !== 'bundle' && ev.cheaperPlan === 'bundle'
    prevCheaper = ev.cheaperPlan

    const rankOrder: [PlanTypeId, PlanTypeId] =
      ev.bundle.totalAnnualCost < ev.standalone.totalAnnualCost
        ? ['bundle', 'standalone']
        : ['standalone', 'bundle']

    cardCountCurve.push({
      cardCount: k,
      paidExtraSimCount: ev.bundle.paidExtraSimCount,
      standaloneAnnualCost: ev.standalone.totalAnnualCost,
      bundleAnnualCost: ev.bundle.totalAnnualCost,
      standaloneMonthlyAvg: ev.standalone.monthlyAverageCost,
      bundleMonthlyAvg: ev.bundle.monthlyAverageCost,
      bundleSavings,
      cheaperPlan: ev.cheaperPlan,
      rankOrder,
      isCrossoverToBundle,
    })
  }

  const breakevenStatus: BroadbandMobileResult['breakevenStatus'] =
    breakevenCardCount === null
      ? 'never_in_1_to_6'
      : breakevenCardCount === 1
        ? 'already_at_1'
        : 'switches_at_k'

  const bundleSavings = roundMoney(
    currentEval.standalone.totalAnnualCost - currentEval.bundle.totalAnnualCost
  )
  const annualDifference = Math.abs(bundleSavings)
  const monthlyDifference = roundMoney(annualDifference / 12)

  // Overage data sensitivity table
  const baseOverageSamples = [0, 12, 24, 36, 60, 120]
  const sampleSet = new Set<number>(baseOverageSamples)
  sampleSet.add(annualOverageGb)
  const sortedSamples = [...sampleSet].sort((a, b) => a - b)

  const overageSensitivity: OverageSensitivityRow[] = sortedSamples.map(gb => {
    const ovCost = roundMoney(gb * overageUnitPricePerGb)
    const sTotal = roundMoney(currentEval.standalone.planAnnualAfterContract + ovCost)
    const bTotal = roundMoney(currentEval.bundle.planAnnualAfterContract + ovCost)
    const savings = roundMoney(sTotal - bTotal)
    return {
      annualOverageGb: gb,
      isCurrent: Math.abs(gb - annualOverageGb) < 1e-9,
      overageAnnualCost: ovCost,
      standaloneAnnualCost: sTotal,
      bundleAnnualCost: bTotal,
      standaloneMonthlyAvg: roundMoney(sTotal / 12),
      bundleMonthlyAvg: roundMoney(bTotal / 12),
      bundleSavings: savings,
      cheaperPlan: savings > 0 ? 'bundle' : savings < 0 ? 'standalone' : 'tie',
    }
  })

  return {
    ok: true,
    data: {
      broadbandSpeed: raw.broadbandSpeed,
      mobileLineCount: raw.mobileLineCount,
      bundleIncludedLines: raw.bundleIncludedLines,
      paidExtraSimCount: currentEval.bundle.paidExtraSimCount,
      activeLines,
      standalone: currentEval.standalone,
      bundle: currentEval.bundle,
      cheaperPlan: currentEval.cheaperPlan,
      annualDifference,
      monthlyDifference,
      bundleSavings,
      breakevenCardCount,
      breakevenStatus,
      cardCountCurve,
      overageUnitPricePerGb,
      annualOverageGb,
      overageSensitivity,
    },
  }
}
