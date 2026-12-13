export type BiologicalSex = 'male' | 'female'

export type MaxHrFormula = 'tanaka' | 'fox'

export type CooperDistanceUnit = 'm' | 'km' | 'mi'

export type Vo2MaxAgeGroup = '13-19' | '20-29' | '30-39' | '40-49' | '50-59' | '60+'

export type Vo2MaxFitnessLevel =
  | 'very_poor'
  | 'poor'
  | 'fair'
  | 'good'
  | 'excellent'
  | 'superior'

export type Vo2MaxErrorCode =
  | 'invalid_age'
  | 'invalid_sex'
  | 'invalid_max_hr_formula'
  | 'invalid_resting_hr'
  | 'invalid_max_hr'
  | 'resting_hr_gte_max_hr'
  | 'invalid_cooper_unit'
  | 'invalid_cooper_distance'
  | 'invalid_mile15_time'

export const MIN_AGE = 13
export const MAX_AGE = 100
export const MIN_RESTING_HR = 25
export const MAX_RESTING_HR = 220
export const MIN_MANUAL_MAX_HR = 80
export const MAX_MANUAL_MAX_HR = 250
export const MIN_COOPER_DISTANCE_M = 600
export const MAX_COOPER_DISTANCE_M = 6000
export const MIN_MILE15_MINUTES = 5
export const MAX_MILE15_MINUTES = 60

export const METERS_PER_KM = 1000
export const METERS_PER_MILE = 1609.344
export const VO2_PER_MET = 3.5

export interface Vo2MaxNormRow {
  ageGroup: Vo2MaxAgeGroup
  /** Lower-bound cutoffs: [poorMin, fairMin, goodMin, excellentMin, superiorMin] */
  poorMin: number
  fairMin: number
  goodMin: number
  excellentMin: number
  superiorMin: number
}

/**
 * Standard Cooper Institute / ACSM VO2 Max norms (mL/kg/min) by sex & age group.
 */
export const VO2_MAX_NORM_TABLES: Record<BiologicalSex, readonly Vo2MaxNormRow[]> = {
  male: [
    { ageGroup: '13-19', poorMin: 35.0, fairMin: 38.4, goodMin: 45.2, excellentMin: 51.0, superiorMin: 56.0 },
    { ageGroup: '20-29', poorMin: 33.0, fairMin: 36.5, goodMin: 42.5, excellentMin: 46.5, superiorMin: 52.5 },
    { ageGroup: '30-39', poorMin: 31.5, fairMin: 35.5, goodMin: 41.0, excellentMin: 45.0, superiorMin: 49.5 },
    { ageGroup: '40-49', poorMin: 30.2, fairMin: 33.6, goodMin: 39.0, excellentMin: 43.8, superiorMin: 48.1 },
    { ageGroup: '50-59', poorMin: 26.1, fairMin: 31.0, goodMin: 35.8, excellentMin: 41.0, superiorMin: 45.4 },
    { ageGroup: '60+', poorMin: 20.5, fairMin: 26.1, goodMin: 32.3, excellentMin: 36.5, superiorMin: 44.3 },
  ],
  female: [
    { ageGroup: '13-19', poorMin: 25.0, fairMin: 31.0, goodMin: 35.0, excellentMin: 39.0, superiorMin: 42.0 },
    { ageGroup: '20-29', poorMin: 23.6, fairMin: 29.0, goodMin: 33.0, excellentMin: 37.0, superiorMin: 41.1 },
    { ageGroup: '30-39', poorMin: 22.8, fairMin: 27.0, goodMin: 31.5, excellentMin: 35.7, superiorMin: 40.1 },
    { ageGroup: '40-49', poorMin: 21.0, fairMin: 24.5, goodMin: 29.0, excellentMin: 32.9, superiorMin: 37.0 },
    { ageGroup: '50-59', poorMin: 20.2, fairMin: 22.8, goodMin: 27.0, excellentMin: 31.5, superiorMin: 35.8 },
    { ageGroup: '60+', poorMin: 17.5, fairMin: 20.2, goodMin: 24.5, excellentMin: 30.3, superiorMin: 31.5 },
  ],
} as const

export const FITNESS_LEVEL_ORDER: readonly Vo2MaxFitnessLevel[] = [
  'very_poor',
  'poor',
  'fair',
  'good',
  'excellent',
  'superior',
] as const

export interface Vo2MaxInput {
  age: number | string
  sex: BiologicalSex
  restingHr: number | string
  formula?: MaxHrFormula
  customMaxHr?: number | string | null
  cooperDistance?: number | string | null
  cooperUnit?: CooperDistanceUnit
  /** 1.5-mile run time in total minutes OR "mm:ss" string */
  mile15Time?: number | string | null
}

export interface Vo2MaxMethodEstimate {
  vo2Max: number
  exactVo2Max: number
  metMax: number
  level: Vo2MaxFitnessLevel
  deltaFromHrRatio: number
}

export interface CooperEstimate extends Vo2MaxMethodEstimate {
  distanceMeters: number
  distanceKm: number
  distanceMiles: number
}

export interface Mile15Estimate extends Vo2MaxMethodEstimate {
  timeMinutes: number
  formattedTime: string
}

export interface Vo2MaxData {
  age: number
  sex: BiologicalSex
  ageGroup: Vo2MaxAgeGroup
  restingHr: number
  formula: MaxHrFormula
  formulaMaxHr: number
  formulaExactMaxHr: number
  maxHr: number
  maxHrSource: 'formula' | 'manual'
  heartRateReserve: number
  hrRatio: Vo2MaxMethodEstimate
  cooper: CooperEstimate | null
  mile15: Mile15Estimate | null
  combinedVo2Max: number
  combinedMetMax: number
  combinedLevel: Vo2MaxFitnessLevel
  methodCount: 1 | 2 | 3
  spreadVo2Max: number
  normRow: Vo2MaxNormRow
  normTable: readonly Vo2MaxNormRow[]
}

export type Vo2MaxResult =
  | { ok: true; data: Vo2MaxData }
  | { ok: false; error: Vo2MaxErrorCode }

export interface Vo2MaxPreset {
  id: 'recreational_runner' | 'endurance_athlete' | 'fitness_starter' | 'active_senior'
  age: string
  sex: BiologicalSex
  restingHr: string
  formula: MaxHrFormula
  customMaxHr: string
  cooperDistance: string
  cooperUnit: CooperDistanceUnit
  mile15Min: string
  mile15Sec: string
}

export const VO2_MAX_PRESETS: readonly Vo2MaxPreset[] = [
  {
    id: 'recreational_runner',
    age: '30',
    sex: 'male',
    restingHr: '58',
    formula: 'tanaka',
    customMaxHr: '',
    cooperDistance: '2600',
    cooperUnit: 'm',
    mile15Min: '11',
    mile15Sec: '30',
  },
  {
    id: 'endurance_athlete',
    age: '26',
    sex: 'female',
    restingHr: '46',
    formula: 'tanaka',
    customMaxHr: '195',
    cooperDistance: '3100',
    cooperUnit: 'm',
    mile15Min: '9',
    mile15Sec: '30',
  },
  {
    id: 'fitness_starter',
    age: '42',
    sex: 'male',
    restingHr: '72',
    formula: 'tanaka',
    customMaxHr: '',
    cooperDistance: '',
    cooperUnit: 'm',
    mile15Min: '',
    mile15Sec: '',
  },
  {
    id: 'active_senior',
    age: '58',
    sex: 'female',
    restingHr: '62',
    formula: 'fox',
    customMaxHr: '',
    cooperDistance: '2.15',
    cooperUnit: 'km',
    mile15Min: '',
    mile15Sec: '',
  },
] as const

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

function round1(value: number): number {
  return Number(value.toFixed(1))
}

function round2(value: number): number {
  return Number(value.toFixed(2))
}

export function convertCooperDistanceToMeters(
  distance: number,
  unit: CooperDistanceUnit
): number {
  if (unit === 'm') return distance
  if (unit === 'km') return distance * METERS_PER_KM
  return distance * METERS_PER_MILE
}

export function convertMetersToCooperUnit(
  meters: number,
  unit: CooperDistanceUnit
): number {
  if (unit === 'm') return round1(meters)
  if (unit === 'km') return round2(meters / METERS_PER_KM)
  return round2(meters / METERS_PER_MILE)
}

/**
 * Parse a 1.5-mile duration expressed either as numeric minutes, decimal string,
 * or "mm:ss" string, or separate minutes and seconds strings.
 */
export function parseMile15Minutes(
  value: number | string | null | undefined
): number {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value !== 'string') {
    return Number.NaN
  }
  const trimmed = value.trim()
  if (!trimmed) return Number.NaN

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':')
    if (parts.length !== 2) return Number.NaN
    const minStr = parts[0].trim()
    const secStr = parts[1].trim()
    if (!minStr || !secStr) return Number.NaN
    const mins = Number(minStr)
    const secs = Number(secStr)
    if (
      !Number.isFinite(mins) ||
      !Number.isFinite(secs) ||
      !Number.isInteger(mins) ||
      mins < 0 ||
      secs < 0 ||
      secs >= 60
    ) {
      return Number.NaN
    }
    return mins + secs / 60
  }

  return Number(trimmed)
}

export function combineMinSecToMinutes(
  minRaw: string,
  secRaw: string
): { hasInput: boolean; minutes: number } {
  const minTrim = minRaw.trim()
  const secTrim = secRaw.trim()
  if (!minTrim && !secTrim) {
    return { hasInput: false, minutes: Number.NaN }
  }
  const mins = minTrim ? Number(minTrim) : 0
  const secs = secTrim ? Number(secTrim) : 0
  if (
    !Number.isFinite(mins) ||
    !Number.isFinite(secs) ||
    mins < 0 ||
    secs < 0 ||
    secs >= 60 ||
    (minTrim && !Number.isInteger(mins))
  ) {
    return { hasInput: true, minutes: Number.NaN }
  }
  return { hasInput: true, minutes: mins + secs / 60 }
}

export function formatMinutesToMmSs(totalMinutes: number): string {
  const totalSeconds = Math.round(totalMinutes * 60)
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function calculateFormulaMaxHr(
  age: number,
  formula: MaxHrFormula
): { exact: number; rounded: number } {
  const exact =
    formula === 'fox' ? 220 - age : Number((208 - 0.7 * age).toFixed(2))
  return {
    exact,
    rounded: Math.round(exact),
  }
}

/**
 * Uth-Sorensen-Overgaard-Pedersen Heart Rate Ratio Method:
 * VO2max (mL/kg/min) = 15.3 * (HRmax / HRrest)
 */
export function calculateHrRatioVo2Max(
  maxHr: number,
  restingHr: number
): number {
  return 15.3 * (maxHr / restingHr)
}

/**
 * Cooper 12-Minute Run Test:
 * VO2max (mL/kg/min) = (distance_m - 504.9) / 44.73
 */
export function calculateCooperVo2Max(distanceMeters: number): number {
  return (distanceMeters - 504.9) / 44.73
}

/**
 * 1.5-Mile Run Test (Cooper / ACSM):
 * VO2max (mL/kg/min) = 3.5 + 483 / time_min
 */
export function calculateMile15Vo2Max(timeMinutes: number): number {
  return 3.5 + 483 / timeMinutes
}

export function getVo2MaxAgeGroup(age: number): Vo2MaxAgeGroup {
  if (age < 20) return '13-19'
  if (age < 30) return '20-29'
  if (age < 40) return '30-39'
  if (age < 50) return '40-49'
  if (age < 60) return '50-59'
  return '60+'
}

export function getVo2MaxNormRow(
  sex: BiologicalSex,
  ageGroup: Vo2MaxAgeGroup
): Vo2MaxNormRow {
  const table = VO2_MAX_NORM_TABLES[sex]
  return table.find(row => row.ageGroup === ageGroup) ?? table[table.length - 1]
}

export function classifyVo2Max(
  vo2Max: number,
  sex: BiologicalSex,
  age: number
): { ageGroup: Vo2MaxAgeGroup; level: Vo2MaxFitnessLevel; row: Vo2MaxNormRow } {
  const ageGroup = getVo2MaxAgeGroup(age)
  const row = getVo2MaxNormRow(sex, ageGroup)
  const v = round1(vo2Max)

  let level: Vo2MaxFitnessLevel = 'very_poor'
  if (v >= row.superiorMin) {
    level = 'superior'
  } else if (v >= row.excellentMin) {
    level = 'excellent'
  } else if (v >= row.goodMin) {
    level = 'good'
  } else if (v >= row.fairMin) {
    level = 'fair'
  } else if (v >= row.poorMin) {
    level = 'poor'
  }

  return { ageGroup, level, row }
}

export function calculateVo2Max(input: Vo2MaxInput): Vo2MaxResult {
  if (input.sex !== 'male' && input.sex !== 'female') {
    return { ok: false, error: 'invalid_sex' }
  }

  const formula: MaxHrFormula = input.formula ?? 'tanaka'
  if (formula !== 'tanaka' && formula !== 'fox') {
    return { ok: false, error: 'invalid_max_hr_formula' }
  }

  const age = parseInputNumber(input.age)
  if (!Number.isFinite(age) || age < MIN_AGE || age > MAX_AGE) {
    return { ok: false, error: 'invalid_age' }
  }

  const restingHr = parseInputNumber(input.restingHr)
  if (
    !Number.isFinite(restingHr) ||
    restingHr < MIN_RESTING_HR ||
    restingHr > MAX_RESTING_HR
  ) {
    return { ok: false, error: 'invalid_resting_hr' }
  }

  const formulaCalc = calculateFormulaMaxHr(age, formula)
  let maxHr = formulaCalc.rounded
  let maxHrSource: 'formula' | 'manual' = 'formula'

  if (hasCustomValue(input.customMaxHr)) {
    const manualMaxHr = parseInputNumber(input.customMaxHr)
    if (
      !Number.isFinite(manualMaxHr) ||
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

  const cooperUnit: CooperDistanceUnit = input.cooperUnit ?? 'm'
  if (cooperUnit !== 'm' && cooperUnit !== 'km' && cooperUnit !== 'mi') {
    return { ok: false, error: 'invalid_cooper_unit' }
  }

  let cooper: CooperEstimate | null = null
  if (hasCustomValue(input.cooperDistance)) {
    const rawDist = parseInputNumber(input.cooperDistance)
    if (!Number.isFinite(rawDist) || rawDist <= 0) {
      return { ok: false, error: 'invalid_cooper_distance' }
    }
    const distanceMeters = convertCooperDistanceToMeters(rawDist, cooperUnit)
    if (
      !Number.isFinite(distanceMeters) ||
      distanceMeters < MIN_COOPER_DISTANCE_M ||
      distanceMeters > MAX_COOPER_DISTANCE_M
    ) {
      return { ok: false, error: 'invalid_cooper_distance' }
    }
    const exactCooper = calculateCooperVo2Max(distanceMeters)
    const roundedCooper = round1(exactCooper)
    cooper = {
      distanceMeters: round1(distanceMeters),
      distanceKm: round2(distanceMeters / METERS_PER_KM),
      distanceMiles: round2(distanceMeters / METERS_PER_MILE),
      vo2Max: roundedCooper,
      exactVo2Max: exactCooper,
      metMax: round1(exactCooper / VO2_PER_MET),
      level: classifyVo2Max(roundedCooper, input.sex, age).level,
      deltaFromHrRatio: 0,
    }
  }

  let mile15: Mile15Estimate | null = null
  if (hasCustomValue(input.mile15Time)) {
    const timeMinutes = parseMile15Minutes(input.mile15Time)
    if (
      !Number.isFinite(timeMinutes) ||
      timeMinutes < MIN_MILE15_MINUTES ||
      timeMinutes > MAX_MILE15_MINUTES
    ) {
      return { ok: false, error: 'invalid_mile15_time' }
    }
    const exactMile15 = calculateMile15Vo2Max(timeMinutes)
    const roundedMile15 = round1(exactMile15)
    mile15 = {
      timeMinutes: round2(timeMinutes),
      formattedTime: formatMinutesToMmSs(timeMinutes),
      vo2Max: roundedMile15,
      exactVo2Max: exactMile15,
      metMax: round1(exactMile15 / VO2_PER_MET),
      level: classifyVo2Max(roundedMile15, input.sex, age).level,
      deltaFromHrRatio: 0,
    }
  }

  const exactHrRatio = calculateHrRatioVo2Max(maxHr, roundedRestingHr)
  const roundedHrRatio = round1(exactHrRatio)
  const hrClassification = classifyVo2Max(roundedHrRatio, input.sex, age)

  const hrRatio: Vo2MaxMethodEstimate = {
    vo2Max: roundedHrRatio,
    exactVo2Max: exactHrRatio,
    metMax: round1(exactHrRatio / VO2_PER_MET),
    level: hrClassification.level,
    deltaFromHrRatio: 0,
  }

  if (cooper) {
    cooper.deltaFromHrRatio = round1(cooper.vo2Max - roundedHrRatio)
  }
  if (mile15) {
    mile15.deltaFromHrRatio = round1(mile15.vo2Max - roundedHrRatio)
  }

  const activeEstimates = [hrRatio.exactVo2Max]
  if (cooper) activeEstimates.push(cooper.exactVo2Max)
  if (mile15) activeEstimates.push(mile15.exactVo2Max)

  const methodCount = activeEstimates.length as 1 | 2 | 3
  const combinedExact =
    activeEstimates.reduce((sum, v) => sum + v, 0) / activeEstimates.length
  const combinedVo2Max = round1(combinedExact)
  const combinedMetMax = round1(combinedExact / VO2_PER_MET)
  const combinedLevel = classifyVo2Max(combinedVo2Max, input.sex, age).level

  const roundedValues = [hrRatio.vo2Max]
  if (cooper) roundedValues.push(cooper.vo2Max)
  if (mile15) roundedValues.push(mile15.vo2Max)
  const spreadVo2Max = round1(
    Math.max(...roundedValues) - Math.min(...roundedValues)
  )

  return {
    ok: true,
    data: {
      age: Number(age.toFixed(1)),
      sex: input.sex,
      ageGroup: hrClassification.ageGroup,
      restingHr: roundedRestingHr,
      formula,
      formulaMaxHr: formulaCalc.rounded,
      formulaExactMaxHr: formulaCalc.exact,
      maxHr,
      maxHrSource,
      heartRateReserve: maxHr - roundedRestingHr,
      hrRatio,
      cooper,
      mile15,
      combinedVo2Max,
      combinedMetMax,
      combinedLevel,
      methodCount,
      spreadVo2Max,
      normRow: hrClassification.row,
      normTable: VO2_MAX_NORM_TABLES[input.sex],
    },
  }
}
