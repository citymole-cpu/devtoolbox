export type OneRepMaxUnit = 'kg' | 'lb'

export type OneRepMaxFormulaId = 'epley' | 'brzycki' | 'lombardi' | 'oconner'

export type OneRepMaxExerciseId =
  | 'squat'
  | 'bench'
  | 'deadlift'
  | 'overhead_press'

export type TrainingZoneId = 'peak' | 'strength' | 'hypertrophy' | 'endurance'

export type OneRepMaxErrorCode =
  | 'invalid_unit'
  | 'invalid_exercise'
  | 'invalid_weight'
  | 'non_positive_weight'
  | 'weight_out_of_range'
  | 'invalid_reps'
  | 'reps_not_integer'
  | 'reps_out_of_range'

export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB

export const MIN_REPS = 1
export const MAX_REPS = 30

export const MAX_WEIGHT_KG = 1000
export const MAX_WEIGHT_LB = 2205

export const ONE_REP_MAX_EXERCISES: readonly OneRepMaxExerciseId[] = [
  'squat',
  'bench',
  'deadlift',
  'overhead_press',
] as const

export interface OneRepMaxFormulaSpec {
  id: OneRepMaxFormulaId
  name: string
  year: number
  author: string
  expression: string
}

export const ONE_REP_MAX_FORMULAS: readonly OneRepMaxFormulaSpec[] = [
  {
    id: 'epley',
    name: 'Epley',
    year: 1985,
    author: 'B. Epley',
    expression: 'w × (1 + r / 30)',
  },
  {
    id: 'brzycki',
    name: 'Brzycki',
    year: 1993,
    author: 'M. Brzycki',
    expression: 'w × 36 / (37 − r)',
  },
  {
    id: 'lombardi',
    name: 'Lombardi',
    year: 1989,
    author: 'V. P. Lombardi',
    expression: 'w × r^0.10',
  },
  {
    id: 'oconner',
    name: "O'Conner",
    year: 1989,
    author: "J. O'Conner et al.",
    expression: 'w × (1 + 0.025 × r)',
  },
] as const

export interface PercentageReferenceSpec {
  percentage: number
  approxReps: number
  approxRepsRange: string
  zone: TrainingZoneId
}

export const PERCENTAGE_LOAD_SPECS: readonly PercentageReferenceSpec[] = [
  { percentage: 100, approxReps: 1, approxRepsRange: '1', zone: 'peak' },
  { percentage: 95, approxReps: 2, approxRepsRange: '2', zone: 'peak' },
  { percentage: 90, approxReps: 4, approxRepsRange: '3–4', zone: 'strength' },
  { percentage: 85, approxReps: 6, approxRepsRange: '5–6', zone: 'strength' },
  { percentage: 80, approxReps: 8, approxRepsRange: '7–8', zone: 'strength' },
  { percentage: 75, approxReps: 10, approxRepsRange: '10', zone: 'hypertrophy' },
  {
    percentage: 70,
    approxReps: 12,
    approxRepsRange: '11–12',
    zone: 'hypertrophy',
  },
  {
    percentage: 65,
    approxReps: 15,
    approxRepsRange: '15–16',
    zone: 'hypertrophy',
  },
  { percentage: 60, approxReps: 20, approxRepsRange: '20', zone: 'endurance' },
  {
    percentage: 55,
    approxReps: 25,
    approxRepsRange: '24–25',
    zone: 'endurance',
  },
  { percentage: 50, approxReps: 30, approxRepsRange: '30', zone: 'endurance' },
] as const

export interface OneRepMaxInput {
  weight: number
  reps: number
  unit: OneRepMaxUnit
  exercise?: OneRepMaxExerciseId
}

export interface OneRepMaxRawInput {
  weight: string
  reps: string
  unit: string
  exercise?: string
}

export interface FormulaEstimateResult {
  id: OneRepMaxFormulaId
  name: string
  year: number
  author: string
  expression: string
  rawValue: number
  value: number
  kg: number
  lb: number
  diffFromAverage: number
}

export interface PercentageLoadRow {
  percentage: number
  exactWeight: number
  weight: number
  kg: number
  lb: number
  approxReps: number
  approxRepsRange: string
  zone: TrainingZoneId
}

export interface OneRepMaxSummaryStats {
  rawValue: number
  value: number
  kg: number
  lb: number
}

export interface OneRepMaxData {
  unit: OneRepMaxUnit
  exercise: OneRepMaxExerciseId
  inputWeight: number
  weightKg: number
  weightLb: number
  reps: number
  isDirectMax: boolean
  formulas: FormulaEstimateResult[]
  average: OneRepMaxSummaryStats
  median: OneRepMaxSummaryStats
  minValue: number
  maxValue: number
  percentageTable: PercentageLoadRow[]
}

export type OneRepMaxResult =
  | { ok: true; data: OneRepMaxData }
  | { ok: false; error: OneRepMaxErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function parseFiniteNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function convertWeight(
  value: number,
  from: OneRepMaxUnit,
  to: OneRepMaxUnit,
  decimals = 1
): number {
  if (!Number.isFinite(value) || from === to) {
    return Number.isFinite(value) ? roundTo(value, decimals) : value
  }
  return from === 'kg'
    ? roundTo(value * LB_PER_KG, decimals)
    : roundTo(value * KG_PER_LB, decimals)
}

function toKgAndLb(
  rawValue: number,
  unit: OneRepMaxUnit
): { kg: number; lb: number } {
  if (unit === 'kg') {
    return {
      kg: roundTo(rawValue, 1),
      lb: roundTo(rawValue * LB_PER_KG, 1),
    }
  }
  return {
    kg: roundTo(rawValue * KG_PER_LB, 1),
    lb: roundTo(rawValue, 1),
  }
}

export function computeFormulaOneRepMax(
  formulaId: OneRepMaxFormulaId,
  weight: number,
  reps: number
): number {
  // When reps === 1, all formulas return the exact lifted weight
  if (reps === 1) {
    return weight
  }
  switch (formulaId) {
    case 'epley':
      return weight * (1 + reps / 30)
    case 'brzycki':
      return weight * (36 / (37 - reps))
    case 'lombardi':
      return weight * Math.pow(reps, 0.1)
    case 'oconner':
      return weight * (1 + 0.025 * reps)
  }
}

export function buildPercentageTable(
  oneRepMaxRaw: number,
  unit: OneRepMaxUnit
): PercentageLoadRow[] {
  return PERCENTAGE_LOAD_SPECS.map(spec => {
    const exactWeight = oneRepMaxRaw * (spec.percentage / 100)
    const converted = toKgAndLb(exactWeight, unit)
    return {
      percentage: spec.percentage,
      exactWeight,
      weight: roundTo(exactWeight, 1),
      kg: converted.kg,
      lb: converted.lb,
      approxReps: spec.approxReps,
      approxRepsRange: spec.approxRepsRange,
      zone: spec.zone,
    }
  })
}

/**
 * Pure client-side One-Rep Max (1RM) calculator.
 * Estimates 1RM with Epley, Brzycki, Lombardi, and O'Conner formulas.
 */
export function calculateOneRepMax(input: OneRepMaxInput): OneRepMaxResult {
  if (input.unit !== 'kg' && input.unit !== 'lb') {
    return { ok: false, error: 'invalid_unit' }
  }

  const exercise: OneRepMaxExerciseId = input.exercise ?? 'bench'
  if (!ONE_REP_MAX_EXERCISES.includes(exercise)) {
    return { ok: false, error: 'invalid_exercise' }
  }

  if (!Number.isFinite(input.weight)) {
    return { ok: false, error: 'invalid_weight' }
  }
  if (input.weight <= 0) {
    return { ok: false, error: 'non_positive_weight' }
  }

  const maxWeight = input.unit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  if (input.weight > maxWeight) {
    return { ok: false, error: 'weight_out_of_range' }
  }

  if (!Number.isFinite(input.reps)) {
    return { ok: false, error: 'invalid_reps' }
  }
  if (!Number.isInteger(input.reps)) {
    return { ok: false, error: 'reps_not_integer' }
  }
  if (input.reps < MIN_REPS || input.reps > MAX_REPS) {
    return { ok: false, error: 'reps_out_of_range' }
  }

  const weightRounded = roundTo(input.weight, 2)
  const inputConverted = toKgAndLb(input.weight, input.unit)

  const rawByFormula = ONE_REP_MAX_FORMULAS.map(spec => ({
    spec,
    rawValue: computeFormulaOneRepMax(spec.id, input.weight, input.reps),
  }))

  const sumRaw = rawByFormula.reduce((acc, item) => acc + item.rawValue, 0)
  const averageRaw = sumRaw / rawByFormula.length

  const sortedRaw = [...rawByFormula]
    .map(item => item.rawValue)
    .sort((a, b) => a - b)
  const medianRaw = (sortedRaw[1] + sortedRaw[2]) / 2

  const formulas: FormulaEstimateResult[] = rawByFormula.map(
    ({ spec, rawValue }) => {
      const converted = toKgAndLb(rawValue, input.unit)
      return {
        id: spec.id,
        name: spec.name,
        year: spec.year,
        author: spec.author,
        expression: spec.expression,
        rawValue,
        value: roundTo(rawValue, 1),
        kg: converted.kg,
        lb: converted.lb,
        diffFromAverage: roundTo(rawValue - averageRaw, 1),
      }
    }
  )

  const avgConverted = toKgAndLb(averageRaw, input.unit)
  const medConverted = toKgAndLb(medianRaw, input.unit)

  return {
    ok: true,
    data: {
      unit: input.unit,
      exercise,
      inputWeight: weightRounded,
      weightKg: inputConverted.kg,
      weightLb: inputConverted.lb,
      reps: input.reps,
      isDirectMax: input.reps === 1,
      formulas,
      average: {
        rawValue: averageRaw,
        value: roundTo(averageRaw, 1),
        kg: avgConverted.kg,
        lb: avgConverted.lb,
      },
      median: {
        rawValue: medianRaw,
        value: roundTo(medianRaw, 1),
        kg: medConverted.kg,
        lb: medConverted.lb,
      },
      minValue: roundTo(sortedRaw[0], 1),
      maxValue: roundTo(sortedRaw[sortedRaw.length - 1], 1),
      percentageTable: buildPercentageTable(averageRaw, input.unit),
    },
  }
}

export function calculateOneRepMaxFromRaw(
  raw: OneRepMaxRawInput
): OneRepMaxResult {
  if (raw.unit !== 'kg' && raw.unit !== 'lb') {
    return { ok: false, error: 'invalid_unit' }
  }

  const exercise = (raw.exercise ?? 'bench') as OneRepMaxExerciseId
  if (!ONE_REP_MAX_EXERCISES.includes(exercise)) {
    return { ok: false, error: 'invalid_exercise' }
  }

  const weight = parseFiniteNumber(raw.weight)
  const reps = parseFiniteNumber(raw.reps)

  return calculateOneRepMax({
    weight,
    reps,
    unit: raw.unit,
    exercise,
  })
}
