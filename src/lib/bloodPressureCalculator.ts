export type BpUnit = 'mmHg' | 'kPa'

export type BpCategory =
  | 'low'
  | 'normal'
  | 'high_normal'
  | 'grade_1'
  | 'grade_2'

export type BpAccAhaCategory =
  | 'normal'
  | 'elevated'
  | 'stage_1'
  | 'stage_2'
  | 'crisis'

export type BpPulsePressureLevel = 'narrow' | 'normal' | 'wide'

export type BpMapLevel = 'low' | 'normal' | 'elevated'

export type BpPulseRateLevel = 'low' | 'normal' | 'high'

export type BpErrorCode =
  | 'invalid_unit'
  | 'empty_readings'
  | 'too_many_readings'
  | 'invalid_systolic'
  | 'systolic_out_of_range'
  | 'invalid_diastolic'
  | 'diastolic_out_of_range'
  | 'diastolic_gte_systolic'
  | 'invalid_pulse'
  | 'pulse_out_of_range'
  | 'invalid_age'
  | 'age_out_of_range'

/** Exact thermodynamic conversion: 1 atm = 101.325 kPa = 760 mmHg */
export const KPA_PER_MMHG = 101.325 / 760
export const MMHG_PER_KPA = 760 / 101.325

export const MAX_READINGS = 7

export const MIN_SYSTOLIC_MMHG = 40
export const MAX_SYSTOLIC_MMHG = 300
export const MIN_DIASTOLIC_MMHG = 20
export const MAX_DIASTOLIC_MMHG = 200

export const MIN_SYSTOLIC_KPA = 5.3
export const MAX_SYSTOLIC_KPA = 40.0
export const MIN_DIASTOLIC_KPA = 2.7
export const MAX_DIASTOLIC_KPA = 26.7

export const MIN_PULSE_BPM = 25
export const MAX_PULSE_BPM = 250

export const MIN_AGE = 1
export const MAX_AGE = 120
export const ADULT_MIN_AGE = 18

export const BP_THRESHOLDS_MMHG = {
  lowSystolicMax: 90,
  lowDiastolicMax: 60,
  normalSystolicMax: 120,
  normalDiastolicMax: 80,
  highNormalSystolicMax: 140,
  highNormalDiastolicMax: 90,
  grade1SystolicMax: 160,
  grade1DiastolicMax: 100,
  severeSystolicMin: 180,
  severeDiastolicMin: 110,
} as const

export const PULSE_PRESSURE_RANGE_MMHG = {
  minNormal: 30,
  maxNormal: 60,
} as const

export const MAP_RANGE_MMHG = {
  minNormal: 70,
  maxNormal: 100,
} as const

export const RESTING_PULSE_RANGE_BPM = {
  minNormal: 60,
  maxNormal: 100,
} as const

export interface BpReadingInput {
  systolic: number
  diastolic: number
  pulse?: number | null
  note?: string
}

export interface BpCalculationInput {
  unit?: BpUnit
  readings: BpReadingInput[]
  age?: number | null
}

export interface BpMetricsSummary {
  systolicMmHg: number
  diastolicMmHg: number
  systolicKpa: number
  diastolicKpa: number
  pulseBpm: number | null
  pulseRateLevel: BpPulseRateLevel | null
  pulsePressureMmHg: number
  pulsePressureKpa: number
  pulsePressureLevel: BpPulsePressureLevel
  mapMmHg: number
  mapKpa: number
  mapLevel: BpMapLevel
  category: BpCategory
  accAhaCategory: BpAccAhaCategory
  isSevereElevated: boolean
  isIsolatedSystolic: boolean
  hasLowComponent: boolean
}

export interface BpEvaluatedReading extends BpMetricsSummary {
  index: number
  note: string
}

export interface BpCalculationData {
  unit: BpUnit
  age: number | null
  isMinorReference: boolean
  readingCount: number
  readings: BpEvaluatedReading[]
  average: BpMetricsSummary
  systolicRangeMmHg: { min: number; max: number; spread: number }
  diastolicRangeMmHg: { min: number; max: number; spread: number }
  pulseRangeBpm: { min: number; max: number; spread: number } | null
}

export type BpCalculationResult =
  | { ok: true; data: BpCalculationData }
  | { ok: false; error: BpErrorCode; readingIndex?: number }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function mmHgToKpa(mmHg: number, decimals = 2): number {
  if (!Number.isFinite(mmHg)) return mmHg
  return roundTo(mmHg * KPA_PER_MMHG, decimals)
}

export function kpaToMmHg(kpa: number, decimals = 1): number {
  if (!Number.isFinite(kpa)) return kpa
  return roundTo(kpa * MMHG_PER_KPA, decimals)
}

export function convertPressure(value: number, from: BpUnit, to: BpUnit): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'mmHg' ? mmHgToKpa(value, 2) : Math.round(kpaToMmHg(value, 1))
}

/**
 * Primary adult BP grading (aligned with China 2024 / WHO / ESH 140/90 convention):
 * - low: SBP < 90 or (SBP < 120 and DBP < 60) [reference only]
 * - normal: <120 / <80
 * - high_normal: 120-139 / 80-89
 * - grade_1: 140-159 / 90-99
 * - grade_2: >=160 / >=100 (with isSevereElevated flag when >=180 / >=110)
 * When systolic and diastolic fall in different categories, the higher category applies.
 */
export function classifyBloodPressure(systolicMmHg: number, diastolicMmHg: number): BpCategory {
  const s = normalizeFloat(systolicMmHg)
  const d = normalizeFloat(diastolicMmHg)

  if (s >= BP_THRESHOLDS_MMHG.grade1SystolicMax || d >= BP_THRESHOLDS_MMHG.grade1DiastolicMax) {
    return 'grade_2'
  }
  if (s >= BP_THRESHOLDS_MMHG.highNormalSystolicMax || d >= BP_THRESHOLDS_MMHG.highNormalDiastolicMax) {
    return 'grade_1'
  }
  if (s >= BP_THRESHOLDS_MMHG.normalSystolicMax || d >= BP_THRESHOLDS_MMHG.normalDiastolicMax) {
    return 'high_normal'
  }
  if (s < BP_THRESHOLDS_MMHG.lowSystolicMax || d < BP_THRESHOLDS_MMHG.lowDiastolicMax) {
    return 'low'
  }
  return 'normal'
}

/**
 * ACC/AHA 2017 (US) adult BP grading for regional comparison:
 * - normal: <120 and <80
 * - elevated: 120-129 and <80
 * - stage_1: 130-139 or 80-89
 * - stage_2: >=140 or >=90
 * - crisis: >180 or >120
 */
export function classifyAccAhaBloodPressure(
  systolicMmHg: number,
  diastolicMmHg: number
): BpAccAhaCategory {
  const s = normalizeFloat(systolicMmHg)
  const d = normalizeFloat(diastolicMmHg)

  if (s > 180 || d > 120) return 'crisis'
  if (s >= 140 || d >= 90) return 'stage_2'
  if (s >= 130 || d >= 80) return 'stage_1'
  if (s >= 120 && d < 80) return 'elevated'
  return 'normal'
}

export function classifyPulsePressure(pulsePressureMmHg: number): BpPulsePressureLevel {
  const pp = normalizeFloat(pulsePressureMmHg)
  if (pp < PULSE_PRESSURE_RANGE_MMHG.minNormal) return 'narrow'
  if (pp <= PULSE_PRESSURE_RANGE_MMHG.maxNormal) return 'normal'
  return 'wide'
}

export function classifyMap(mapMmHg: number): BpMapLevel {
  const map = normalizeFloat(mapMmHg)
  if (map < MAP_RANGE_MMHG.minNormal) return 'low'
  if (map <= MAP_RANGE_MMHG.maxNormal) return 'normal'
  return 'elevated'
}

export function classifyPulseRate(pulseBpm: number): BpPulseRateLevel {
  const hr = normalizeFloat(pulseBpm)
  if (hr < RESTING_PULSE_RANGE_BPM.minNormal) return 'low'
  if (hr <= RESTING_PULSE_RANGE_BPM.maxNormal) return 'normal'
  return 'high'
}

function buildMetricsSummary(
  rawSystolicMmHg: number,
  rawDiastolicMmHg: number,
  rawPulseBpm: number | null,
  decimals: number
): BpMetricsSummary {
  const systolicMmHg = roundTo(rawSystolicMmHg, decimals)
  const diastolicMmHg = roundTo(rawDiastolicMmHg, decimals)
  const systolicKpa = mmHgToKpa(rawSystolicMmHg, 2)
  const diastolicKpa = mmHgToKpa(rawDiastolicMmHg, 2)

  const pulsePressureRaw = rawSystolicMmHg - rawDiastolicMmHg
  const mapRaw = rawDiastolicMmHg + pulsePressureRaw / 3

  const pulseBpm = rawPulseBpm === null ? null : roundTo(rawPulseBpm, decimals)

  return {
    systolicMmHg,
    diastolicMmHg,
    systolicKpa,
    diastolicKpa,
    pulseBpm,
    pulseRateLevel: pulseBpm === null ? null : classifyPulseRate(pulseBpm),
    pulsePressureMmHg: roundTo(pulsePressureRaw, decimals),
    pulsePressureKpa: mmHgToKpa(pulsePressureRaw, 2),
    pulsePressureLevel: classifyPulsePressure(pulsePressureRaw),
    mapMmHg: roundTo(mapRaw, 1),
    mapKpa: mmHgToKpa(mapRaw, 2),
    mapLevel: classifyMap(mapRaw),
    category: classifyBloodPressure(rawSystolicMmHg, rawDiastolicMmHg),
    accAhaCategory: classifyAccAhaBloodPressure(rawSystolicMmHg, rawDiastolicMmHg),
    isSevereElevated:
      normalizeFloat(rawSystolicMmHg) >= BP_THRESHOLDS_MMHG.severeSystolicMin ||
      normalizeFloat(rawDiastolicMmHg) >= BP_THRESHOLDS_MMHG.severeDiastolicMin,
    isIsolatedSystolic:
      normalizeFloat(rawSystolicMmHg) >= BP_THRESHOLDS_MMHG.highNormalSystolicMax &&
      normalizeFloat(rawDiastolicMmHg) < BP_THRESHOLDS_MMHG.highNormalDiastolicMax,
    hasLowComponent:
      normalizeFloat(rawSystolicMmHg) < BP_THRESHOLDS_MMHG.lowSystolicMax ||
      normalizeFloat(rawDiastolicMmHg) < BP_THRESHOLDS_MMHG.lowDiastolicMax,
  }
}

export function calculateBloodPressure(input: BpCalculationInput): BpCalculationResult {
  const unit: BpUnit = input.unit ?? 'mmHg'
  if (unit !== 'mmHg' && unit !== 'kPa') {
    return { ok: false, error: 'invalid_unit' }
  }

  let normalizedAge: number | null = null
  if (input.age !== undefined && input.age !== null) {
    if (typeof input.age !== 'number' || !Number.isFinite(input.age)) {
      return { ok: false, error: 'invalid_age' }
    }
    if (input.age < MIN_AGE || input.age > MAX_AGE) {
      return { ok: false, error: 'age_out_of_range' }
    }
    normalizedAge = Math.round(input.age)
  }

  if (!Array.isArray(input.readings) || input.readings.length === 0) {
    return { ok: false, error: 'empty_readings' }
  }

  if (input.readings.length > MAX_READINGS) {
    return { ok: false, error: 'too_many_readings' }
  }

  const minSys = unit === 'mmHg' ? MIN_SYSTOLIC_MMHG : MIN_SYSTOLIC_KPA
  const maxSys = unit === 'mmHg' ? MAX_SYSTOLIC_MMHG : MAX_SYSTOLIC_KPA
  const minDia = unit === 'mmHg' ? MIN_DIASTOLIC_MMHG : MIN_DIASTOLIC_KPA
  const maxDia = unit === 'mmHg' ? MAX_DIASTOLIC_MMHG : MAX_DIASTOLIC_KPA

  const rawMmHgReadings: Array<{ sbp: number; dbp: number; pulse: number | null; note: string }> = []

  for (let i = 0; i < input.readings.length; i++) {
    const r = input.readings[i]
    if (!r || typeof r.systolic !== 'number' || !Number.isFinite(r.systolic)) {
      return { ok: false, error: 'invalid_systolic', readingIndex: i }
    }
    if (r.systolic < minSys || r.systolic > maxSys) {
      return { ok: false, error: 'systolic_out_of_range', readingIndex: i }
    }

    if (typeof r.diastolic !== 'number' || !Number.isFinite(r.diastolic)) {
      return { ok: false, error: 'invalid_diastolic', readingIndex: i }
    }
    if (r.diastolic < minDia || r.diastolic > maxDia) {
      return { ok: false, error: 'diastolic_out_of_range', readingIndex: i }
    }

    if (r.diastolic >= r.systolic) {
      return { ok: false, error: 'diastolic_gte_systolic', readingIndex: i }
    }

    let normalizedPulse: number | null = null
    if (r.pulse !== undefined && r.pulse !== null) {
      if (typeof r.pulse !== 'number' || !Number.isFinite(r.pulse)) {
        return { ok: false, error: 'invalid_pulse', readingIndex: i }
      }
      if (r.pulse < MIN_PULSE_BPM || r.pulse > MAX_PULSE_BPM) {
        return { ok: false, error: 'pulse_out_of_range', readingIndex: i }
      }
      normalizedPulse = r.pulse
    }

    const sbpMmHg = unit === 'mmHg' ? r.systolic : r.systolic * MMHG_PER_KPA
    const dbpMmHg = unit === 'mmHg' ? r.diastolic : r.diastolic * MMHG_PER_KPA

    rawMmHgReadings.push({
      sbp: sbpMmHg,
      dbp: dbpMmHg,
      pulse: normalizedPulse,
      note: (r.note ?? '').trim(),
    })
  }

  const evaluatedReadings: BpEvaluatedReading[] = rawMmHgReadings.map((r, index) => ({
    index,
    note: r.note,
    ...buildMetricsSummary(r.sbp, r.dbp, r.pulse, 1),
  }))

  const count = rawMmHgReadings.length
  const avgSbp = rawMmHgReadings.reduce((sum, r) => sum + r.sbp, 0) / count
  const avgDbp = rawMmHgReadings.reduce((sum, r) => sum + r.dbp, 0) / count

  const pulses = rawMmHgReadings.map(r => r.pulse).filter((p): p is number => p !== null)
  const avgPulse = pulses.length > 0 ? pulses.reduce((sum, p) => sum + p, 0) / pulses.length : null

  const average = buildMetricsSummary(avgSbp, avgDbp, avgPulse, 1)

  const sbpValues = evaluatedReadings.map(r => r.systolicMmHg)
  const dbpValues = evaluatedReadings.map(r => r.diastolicMmHg)
  const minSbp = Math.min(...sbpValues)
  const maxSbp = Math.max(...sbpValues)
  const minDbp = Math.min(...dbpValues)
  const maxDbp = Math.max(...dbpValues)

  const pulseRangeBpm =
    pulses.length > 0
      ? {
          min: roundTo(Math.min(...pulses), 1),
          max: roundTo(Math.max(...pulses), 1),
          spread: roundTo(Math.max(...pulses) - Math.min(...pulses), 1),
        }
      : null

  return {
    ok: true,
    data: {
      unit,
      age: normalizedAge,
      isMinorReference: normalizedAge !== null && normalizedAge < ADULT_MIN_AGE,
      readingCount: count,
      readings: evaluatedReadings,
      average,
      systolicRangeMmHg: {
        min: minSbp,
        max: maxSbp,
        spread: roundTo(maxSbp - minSbp, 1),
      },
      diastolicRangeMmHg: {
        min: minDbp,
        max: maxDbp,
        spread: roundTo(maxDbp - minDbp, 1),
      },
      pulseRangeBpm,
    },
  }
}
