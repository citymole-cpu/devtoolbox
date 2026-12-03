export type AmountUnit = 'wan' | 'yuan'

export type BrandRetentionTier =
  | 'high'
  | 'mid_german'
  | 'mass_domestic'
  | 'ev_fast'
  | 'custom'

export type VehicleCondition = 'excellent' | 'good' | 'fair' | 'poor'

export type AccidentRecord = 'none' | 'minor' | 'major'

export type ResaleAdvicePhase = 'prime_resale' | 'keep_driving' | 'sell_or_run_to_end'

export const MAX_ORIGINAL_PRICE_YUAN = 50_000_000
export const MAX_AGE_YEARS = 30
export const MAX_MILEAGE_WAN_KM = 200
export const MIN_CUSTOM_3Y_RETENTION_PERCENT = 20
export const MAX_CUSTOM_3Y_RETENTION_PERCENT = 95
export const STANDARD_ANNUAL_MILEAGE_WAN_KM = 1.5
export const SUGGESTED_SELL_RETENTION_THRESHOLD = 40

export const BRAND_TIER_THREE_YEAR_RETENTION: Record<
  Exclude<BrandRetentionTier, 'custom'>,
  number
> = {
  high: 70, // 丰田 / 本田 / 雷克萨斯等高保值日系
  mid_german: 62, // 德系及主流合资中档
  mass_domestic: 55, // 美系 / 韩系 / 主流国产参考
  ev_fast: 48, // 纯电 / 新势力参考
}

export const CONDITION_FACTORS: Record<VehicleCondition, number> = {
  excellent: 1.0,
  good: 0.95,
  fair: 0.87,
  poor: 0.75,
}

export const ACCIDENT_FACTORS: Record<AccidentRecord, number> = {
  none: 1.0,
  minor: 0.9,
  major: 0.68,
}

const RETENTION_FLOOR = 0.06
const AGE_CURVE_EXPONENT = 0.92

export interface UsedCarValueInput {
  originalPriceInput: string
  unit: AmountUnit
  brandTier: BrandRetentionTier
  customThreeYearRetentionInput?: string
  ageYearsInput: string
  mileageWanKmInput: string
  condition: VehicleCondition
  accident: AccidentRecord
}

export type UsedCarErrorCode =
  | 'empty_price'
  | 'invalid_price'
  | 'price_out_of_range'
  | 'empty_custom_retention'
  | 'invalid_custom_retention'
  | 'custom_retention_out_of_range'
  | 'empty_age'
  | 'invalid_age'
  | 'age_out_of_range'
  | 'empty_mileage'
  | 'invalid_mileage'
  | 'mileage_out_of_range'

export interface UsedCarError {
  code: UsedCarErrorCode
}

export interface YearlyResidualPoint {
  year: number
  standardValueYuan: number
  standardRetentionPercent: number
  projectedValueYuan: number
  projectedRetentionPercent: number
}

export interface ConditionRangeItem {
  condition: VehicleCondition
  factor: number
  estimatedValueYuan: number
  retentionPercent: number
}

export interface UsedCarValueResult {
  originalPriceYuan: number
  brandTier: BrandRetentionTier
  threeYearReferencePercent: number
  ageYears: number
  mileageWanKm: number
  expectedMileageWanKm: number
  condition: VehicleCondition
  accident: AccidentRecord

  ageFactor: number
  mileageFactor: number
  conditionFactor: number
  accidentFactor: number
  retentionPercent: number

  estimatedValueYuan: number
  cumulativeDepreciationYuan: number
  annualDepreciationYuan: number
  nextYearValueYuan: number
  nextYearDepreciationYuan: number

  advicePhase: ResaleAdvicePhase
  suggestedSellThresholdPercent: number
  isNearNew: boolean
  hasMajorAccident: boolean

  conditionRange: ConditionRangeItem[]
  minConditionValueYuan: number
  maxConditionValueYuan: number
  yearlySeries: YearlyResidualPoint[]
}

export type UsedCarValueOutcome =
  | { ok: true; data: UsedCarValueResult }
  | { ok: false; errors: UsedCarError[] }

/** Round a numeric value to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function parseBoundedNumber(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: UsedCarErrorCode
    invalid: UsedCarErrorCode
    range: UsedCarErrorCode
  }
): { value?: number; error?: UsedCarErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: codes.empty }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: codes.invalid }
  }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

/** Derive exponential decay constant k from a target 3-year retention percentage. */
function decayConstantFromThreeYearRetention(threeYearPercent: number): number {
  const targetRatio = clamp(threeYearPercent / 100, RETENTION_FLOOR + 0.05, 0.99)
  const normalized = (targetRatio - RETENTION_FLOOR) / (1 - RETENTION_FLOOR)
  return -Math.log(normalized) / Math.pow(3, AGE_CURVE_EXPONENT)
}

/** Compute base age retention factor in [RETENTION_FLOOR, 1]. */
export function computeAgeFactor(ageYears: number, decayK: number): number {
  if (ageYears <= 0) return 1
  return RETENTION_FLOOR + (1 - RETENTION_FLOOR) * Math.exp(-decayK * Math.pow(ageYears, AGE_CURVE_EXPONENT))
}

/** Compute mileage adjustment factor around 15,000 km/year standard pace. */
export function computeMileageFactor(ageYears: number, mileageWanKm: number): number {
  const expectedWan = ageYears * STANDARD_ANNUAL_MILEAGE_WAN_KM
  const diffWan = mileageWanKm - expectedWan
  if (diffWan <= 0) {
    // Low-mileage bonus capped at +5%
    return 1 + Math.min(0.05, Math.abs(diffWan) * 0.008)
  }
  // High-mileage penalty: -1.5% per extra 10,000 km, floored at 0.65
  return Math.max(0.65, 1 - diffWan * 0.015)
}

function computeRetentionRatio(
  ageFactor: number,
  mileageFactor: number,
  conditionFactor: number,
  accidentFactor: number
): number {
  return clamp(ageFactor * mileageFactor * conditionFactor * accidentFactor, 0.05, 1.0)
}

/**
 * Estimate used car residual value, depreciation metrics, condition range,
 * yearly residual curve (Year 0..N), and resale timing advice.
 */
export function calculateUsedCarValue(input: UsedCarValueInput): UsedCarValueOutcome {
  const errors: UsedCarError[] = []

  const priceMaxInUnit =
    input.unit === 'wan' ? MAX_ORIGINAL_PRICE_YUAN / 10_000 : MAX_ORIGINAL_PRICE_YUAN
  const priceParsed = parseBoundedNumber(input.originalPriceInput, 0, priceMaxInUnit, false, {
    empty: 'empty_price',
    invalid: 'invalid_price',
    range: 'price_out_of_range',
  })
  if (priceParsed.error) errors.push({ code: priceParsed.error })

  let threeYearReferencePercent = 70
  if (input.brandTier === 'custom') {
    const customParsed = parseBoundedNumber(
      input.customThreeYearRetentionInput ?? '',
      MIN_CUSTOM_3Y_RETENTION_PERCENT,
      MAX_CUSTOM_3Y_RETENTION_PERCENT,
      true,
      {
        empty: 'empty_custom_retention',
        invalid: 'invalid_custom_retention',
        range: 'custom_retention_out_of_range',
      }
    )
    if (customParsed.error) {
      errors.push({ code: customParsed.error })
    } else if (customParsed.value !== undefined) {
      threeYearReferencePercent = customParsed.value
    }
  } else {
    threeYearReferencePercent = BRAND_TIER_THREE_YEAR_RETENTION[input.brandTier]
  }

  const ageParsed = parseBoundedNumber(input.ageYearsInput, 0, MAX_AGE_YEARS, true, {
    empty: 'empty_age',
    invalid: 'invalid_age',
    range: 'age_out_of_range',
  })
  if (ageParsed.error) errors.push({ code: ageParsed.error })

  const mileageParsed = parseBoundedNumber(
    input.mileageWanKmInput,
    0,
    MAX_MILEAGE_WAN_KM,
    true,
    {
      empty: 'empty_mileage',
      invalid: 'invalid_mileage',
      range: 'mileage_out_of_range',
    }
  )
  if (mileageParsed.error) errors.push({ code: mileageParsed.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const rawPrice = priceParsed.value!
  const originalPriceYuan = round2(input.unit === 'wan' ? rawPrice * 10_000 : rawPrice)
  const ageYears = round2(ageParsed.value!)
  const mileageWanKm = round2(mileageParsed.value!)
  const expectedMileageWanKm = round2(ageYears * STANDARD_ANNUAL_MILEAGE_WAN_KM)

  const decayK = decayConstantFromThreeYearRetention(threeYearReferencePercent)
  const ageFactor = computeAgeFactor(ageYears, decayK)
  const mileageFactor = computeMileageFactor(ageYears, mileageWanKm)
  const conditionFactor = CONDITION_FACTORS[input.condition]
  const accidentFactor = ACCIDENT_FACTORS[input.accident]

  const retentionRatio = computeRetentionRatio(
    ageFactor,
    mileageFactor,
    conditionFactor,
    accidentFactor
  )
  const retentionPercent = round2(retentionRatio * 100)
  const estimatedValueYuan = round2(originalPriceYuan * retentionRatio)
  const cumulativeDepreciationYuan = round2(Math.max(0, originalPriceYuan - estimatedValueYuan))
  const annualDepreciationYuan =
    ageYears > 0 ? round2(cumulativeDepreciationYuan / ageYears) : 0

  // Next-year projection (age + 1 year, assuming +1.5万km normal driving)
  const nextAge = ageYears + 1
  const nextMileage = mileageWanKm + STANDARD_ANNUAL_MILEAGE_WAN_KM
  const nextRetentionRatio = computeRetentionRatio(
    computeAgeFactor(nextAge, decayK),
    computeMileageFactor(nextAge, nextMileage),
    conditionFactor,
    accidentFactor
  )
  const nextYearValueYuan = round2(originalPriceYuan * nextRetentionRatio)
  const nextYearDepreciationYuan = round2(Math.max(0, estimatedValueYuan - nextYearValueYuan))

  let advicePhase: ResaleAdvicePhase
  if (retentionPercent < SUGGESTED_SELL_RETENTION_THRESHOLD || ageYears >= 8) {
    advicePhase = 'sell_or_run_to_end'
  } else if (retentionPercent >= 65 || ageYears <= 2) {
    advicePhase = 'prime_resale'
  } else {
    advicePhase = 'keep_driving'
  }

  const orderedConditions: VehicleCondition[] = ['excellent', 'good', 'fair', 'poor']
  const conditionRange: ConditionRangeItem[] = orderedConditions.map(cond => {
    const cFactor = CONDITION_FACTORS[cond]
    const ratio = computeRetentionRatio(ageFactor, mileageFactor, cFactor, accidentFactor)
    return {
      condition: cond,
      factor: cFactor,
      estimatedValueYuan: round2(originalPriceYuan * ratio),
      retentionPercent: round2(ratio * 100),
    }
  })

  const minConditionValueYuan = conditionRange[conditionRange.length - 1].estimatedValueYuan
  const maxConditionValueYuan = conditionRange[0].estimatedValueYuan

  // Build Year 0..N residual value curve
  const horizonYears = Math.max(10, Math.min(20, Math.ceil(ageYears) + 3))
  const userAnnualPace =
    ageYears > 0 ? mileageWanKm / ageYears : STANDARD_ANNUAL_MILEAGE_WAN_KM

  const yearlySeries: YearlyResidualPoint[] = []
  for (let y = 0; y <= horizonYears; y += 1) {
    const stdAgeFactor = computeAgeFactor(y, decayK)
    // Standard baseline: brand tier normal curve (normal mileage 1.5*y, excellent/no accident at y=0, good condition baseline from y>=1)
    const stdRatio =
      y === 0 ? 1 : computeRetentionRatio(stdAgeFactor, 1, CONDITION_FACTORS.good, 1)
    const projMileage = y === 0 ? 0 : y * userAnnualPace
    const projMileageFactor = y === 0 ? 1 : computeMileageFactor(y, projMileage)
    const projRatio =
      y === 0
        ? 1
        : computeRetentionRatio(stdAgeFactor, projMileageFactor, conditionFactor, accidentFactor)

    yearlySeries.push({
      year: y,
      standardValueYuan: round2(originalPriceYuan * stdRatio),
      standardRetentionPercent: round2(stdRatio * 100),
      projectedValueYuan: round2(originalPriceYuan * projRatio),
      projectedRetentionPercent: round2(projRatio * 100),
    })
  }

  return {
    ok: true,
    data: {
      originalPriceYuan,
      brandTier: input.brandTier,
      threeYearReferencePercent: round2(threeYearReferencePercent),
      ageYears,
      mileageWanKm,
      expectedMileageWanKm,
      condition: input.condition,
      accident: input.accident,
      ageFactor: round2(ageFactor * 100),
      mileageFactor: round2(mileageFactor * 100),
      conditionFactor: round2(conditionFactor * 100),
      accidentFactor: round2(accidentFactor * 100),
      retentionPercent,
      estimatedValueYuan,
      cumulativeDepreciationYuan,
      annualDepreciationYuan,
      nextYearValueYuan,
      nextYearDepreciationYuan,
      advicePhase,
      suggestedSellThresholdPercent: SUGGESTED_SELL_RETENTION_THRESHOLD,
      isNearNew: ageYears <= 0.5 && mileageWanKm <= 0.5,
      hasMajorAccident: input.accident === 'major',
      conditionRange,
      minConditionValueYuan,
      maxConditionValueYuan,
      yearlySeries,
    },
  }
}
