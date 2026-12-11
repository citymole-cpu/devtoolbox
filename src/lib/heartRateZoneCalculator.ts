export type MaxHrFormula = 'fox' | 'tanaka'

export type HeartRateZoneId = 'z1' | 'z2' | 'z3' | 'z4' | 'z5'

export type HeartRateZoneErrorCode =
  | 'invalid_age'
  | 'invalid_resting_hr'
  | 'invalid_max_hr'
  | 'resting_hr_gte_max_hr'

export const MIN_AGE = 10
export const MAX_AGE = 100
export const MIN_RESTING_HR = 25
export const MAX_RESTING_HR = 250
export const MIN_MANUAL_MAX_HR = 60
export const MAX_MANUAL_MAX_HR = 250

export interface HeartRateZoneDefinition {
  id: HeartRateZoneId
  code: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5'
  minPct: number
  maxPct: number
}

export const HEART_RATE_ZONE_DEFINITIONS: readonly HeartRateZoneDefinition[] = [
  { id: 'z1', code: 'Z1', minPct: 50, maxPct: 60 },
  { id: 'z2', code: 'Z2', minPct: 60, maxPct: 70 },
  { id: 'z3', code: 'Z3', minPct: 70, maxPct: 80 },
  { id: 'z4', code: 'Z4', minPct: 80, maxPct: 90 },
  { id: 'z5', code: 'Z5', minPct: 90, maxPct: 100 },
] as const

export interface HeartRateZoneItem extends HeartRateZoneDefinition {
  minBpm: number
  maxBpm: number
  pctMaxMinBpm: number
  pctMaxMaxBpm: number
}

export interface HeartRateZoneInput {
  age: number | string
  restingHr: number | string
  formula: MaxHrFormula
  customMaxHr?: number | string | null
}

export interface HeartRateZoneData {
  age: number
  restingHr: number
  formula: MaxHrFormula
  formulaMaxHr: number
  formulaExactMaxHr: number
  maxHr: number
  maxHrSource: 'formula' | 'manual'
  heartRateReserve: number
  zones: HeartRateZoneItem[]
}

export type HeartRateZoneResult =
  | { ok: true; data: HeartRateZoneData }
  | { ok: false; error: HeartRateZoneErrorCode }

function parseInputNumber(value: number | string | null | undefined): number {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }
  return Number.NaN
}

function hasCustomValue(value: number | string | null | undefined): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

export function calculateFormulaMaxHr(
  age: number,
  formula: MaxHrFormula
): { exact: number; rounded: number } {
  const exact =
    formula === 'fox'
      ? 220 - age
      : Number((208 - 0.7 * age).toFixed(2))
  return {
    exact,
    rounded: Math.round(exact),
  }
}

export function calculateKarvonenBpm(
  restingHr: number,
  maxHr: number,
  intensityPct: number
): number {
  const hrr = maxHr - restingHr
  return Math.round(restingHr + hrr * (intensityPct / 100))
}

export function calculateHeartRateZones(
  input: HeartRateZoneInput
): HeartRateZoneResult {
  const age = parseInputNumber(input.age)
  if (!Number.isFinite(age) || age <= 0 || age < MIN_AGE || age > MAX_AGE) {
    return { ok: false, error: 'invalid_age' }
  }

  const restingHr = parseInputNumber(input.restingHr)
  if (
    !Number.isFinite(restingHr) ||
    restingHr <= 0 ||
    restingHr < MIN_RESTING_HR ||
    restingHr > MAX_RESTING_HR
  ) {
    return { ok: false, error: 'invalid_resting_hr' }
  }

  const formulaCalc = calculateFormulaMaxHr(age, input.formula)
  let maxHr = formulaCalc.rounded
  let maxHrSource: 'formula' | 'manual' = 'formula'

  if (hasCustomValue(input.customMaxHr)) {
    const manualMaxHr = parseInputNumber(input.customMaxHr)
    if (
      !Number.isFinite(manualMaxHr) ||
      manualMaxHr <= 0 ||
      manualMaxHr < MIN_MANUAL_MAX_HR ||
      manualMaxHr > MAX_MANUAL_MAX_HR
    ) {
      return { ok: false, error: 'invalid_max_hr' }
    }
    maxHr = Math.round(manualMaxHr)
    maxHrSource = 'manual'
  }

  const roundedRestingHr = Math.round(restingHr)

  if (roundedRestingHr >= maxHr) {
    return { ok: false, error: 'resting_hr_gte_max_hr' }
  }

  const heartRateReserve = maxHr - roundedRestingHr

  const zones: HeartRateZoneItem[] = HEART_RATE_ZONE_DEFINITIONS.map(def => ({
    ...def,
    minBpm: calculateKarvonenBpm(roundedRestingHr, maxHr, def.minPct),
    maxBpm: calculateKarvonenBpm(roundedRestingHr, maxHr, def.maxPct),
    pctMaxMinBpm: Math.round(maxHr * (def.minPct / 100)),
    pctMaxMaxBpm: Math.round(maxHr * (def.maxPct / 100)),
  }))

  return {
    ok: true,
    data: {
      age: Number(age.toFixed(1)),
      restingHr: roundedRestingHr,
      formula: input.formula,
      formulaMaxHr: formulaCalc.rounded,
      formulaExactMaxHr: formulaCalc.exact,
      maxHr,
      maxHrSource,
      heartRateReserve,
      zones,
    },
  }
}
