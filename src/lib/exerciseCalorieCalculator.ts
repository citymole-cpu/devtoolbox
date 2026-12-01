export type ExerciseId =
  | 'slow_walk'
  | 'brisk_walk'
  | 'jogging'
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'jump_rope'
  | 'yoga'
  | 'strength_training'
  | 'stair_climbing'
  | 'badminton'
  | 'basketball'

export type ExerciseCalorieErrorCode =
  | 'invalid_weight'
  | 'empty_entries'
  | 'invalid_exercise'
  | 'invalid_duration'

export const MIN_WEIGHT_KG = 30
export const MAX_WEIGHT_KG = 200
export const MIN_DURATION_MINUTES = 1
export const MAX_DURATION_MINUTES = 600
export const KCAL_PER_RICE_BOWL = 200
export const MAX_EXERCISE_ROWS = 12

export interface ExerciseDefinition {
  id: ExerciseId
  met: number
  category: 'cardio' | 'strength' | 'sports'
}

/**
 * Common MET (Metabolic Equivalent of Task) reference values based on the
 * Compendium of Physical Activities. Actual expenditure varies by pace,
 * intensity, age, and individual fitness level.
 */
export const EXERCISE_LIST: readonly ExerciseDefinition[] = [
  { id: 'slow_walk', met: 2.8, category: 'cardio' },
  { id: 'brisk_walk', met: 4.3, category: 'cardio' },
  { id: 'jogging', met: 7.0, category: 'cardio' },
  { id: 'running', met: 9.8, category: 'cardio' },
  { id: 'cycling', met: 6.8, category: 'cardio' },
  { id: 'swimming', met: 8.0, category: 'cardio' },
  { id: 'jump_rope', met: 11.0, category: 'cardio' },
  { id: 'yoga', met: 2.5, category: 'strength' },
  { id: 'strength_training', met: 5.0, category: 'strength' },
  { id: 'stair_climbing', met: 8.0, category: 'cardio' },
  { id: 'badminton', met: 5.5, category: 'sports' },
  { id: 'basketball', met: 8.0, category: 'sports' },
] as const

const EXERCISE_MAP: Record<ExerciseId, ExerciseDefinition> = EXERCISE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<ExerciseId, ExerciseDefinition>
)

export interface ExerciseEntryInput {
  rowId: string
  exerciseId: ExerciseId
  durationMinutes: number
}

export interface ExerciseEntryRawInput {
  rowId: string
  exerciseId: string
  durationMinutes: string
}

export interface ExerciseCalorieInput {
  weightKg: number
  entries: ExerciseEntryInput[]
}

export interface ExerciseCalorieRawInput {
  weightKg: string
  entries: ExerciseEntryRawInput[]
}

export interface ExerciseEntryBreakdown {
  rowId: string
  exerciseId: ExerciseId
  met: number
  durationMinutes: number
  durationHours: number
  rawCalories: number
  calories: number
  riceBowls: number
  sharePercent: number
}

export interface ExerciseCalorieData {
  weightKg: number
  entries: ExerciseEntryBreakdown[]
  totalDurationMinutes: number
  totalDurationHours: number
  rawTotalCalories: number
  totalCalories: number
  totalCaloriesRounded: number
  riceBowls: number
  weightedAverageMet: number
}

export type ExerciseCalorieResult =
  | { ok: true; data: ExerciseCalorieData }
  | {
      ok: false
      error: ExerciseCalorieErrorCode
      invalidRowId?: string
    }

export function getExerciseById(id: string): ExerciseDefinition | null {
  return Object.prototype.hasOwnProperty.call(EXERCISE_MAP, id)
    ? EXERCISE_MAP[id as ExerciseId]
    : null
}

/**
 * Calculate calories burned for one or more exercises using:
 * Calories (kcal) = MET × Weight (kg) × Duration (hours)
 */
export function calculateExerciseCalories(
  input: ExerciseCalorieInput
): ExerciseCalorieResult {
  if (
    !Number.isFinite(input.weightKg) ||
    input.weightKg < MIN_WEIGHT_KG ||
    input.weightKg > MAX_WEIGHT_KG
  ) {
    return { ok: false, error: 'invalid_weight' }
  }

  if (!Array.isArray(input.entries) || input.entries.length === 0) {
    return { ok: false, error: 'empty_entries' }
  }

  const computedItems: Array<{
    rowId: string
    exerciseId: ExerciseId
    met: number
    durationMinutes: number
    durationHours: number
    rawCalories: number
  }> = []

  for (const entry of input.entries) {
    const def = getExerciseById(entry.exerciseId)
    if (!def) {
      return { ok: false, error: 'invalid_exercise', invalidRowId: entry.rowId }
    }

    if (
      !Number.isFinite(entry.durationMinutes) ||
      entry.durationMinutes < MIN_DURATION_MINUTES ||
      entry.durationMinutes > MAX_DURATION_MINUTES
    ) {
      return { ok: false, error: 'invalid_duration', invalidRowId: entry.rowId }
    }

    const durationHours = entry.durationMinutes / 60
    const rawCalories = def.met * input.weightKg * durationHours

    computedItems.push({
      rowId: entry.rowId,
      exerciseId: def.id,
      met: def.met,
      durationMinutes: entry.durationMinutes,
      durationHours,
      rawCalories,
    })
  }

  const totalDurationMinutes = computedItems.reduce(
    (sum, item) => sum + item.durationMinutes,
    0
  )
  const totalDurationHours = totalDurationMinutes / 60
  const rawTotalCalories = computedItems.reduce(
    (sum, item) => sum + item.rawCalories,
    0
  )

  const entries: ExerciseEntryBreakdown[] = computedItems.map(item => ({
    rowId: item.rowId,
    exerciseId: item.exerciseId,
    met: item.met,
    durationMinutes: item.durationMinutes,
    durationHours: Number(item.durationHours.toFixed(2)),
    rawCalories: item.rawCalories,
    calories: Number(item.rawCalories.toFixed(1)),
    riceBowls: Number((item.rawCalories / KCAL_PER_RICE_BOWL).toFixed(2)),
    sharePercent:
      rawTotalCalories > 0
        ? Number(((item.rawCalories / rawTotalCalories) * 100).toFixed(1))
        : 0,
  }))

  const weightedAverageMet =
    totalDurationMinutes > 0
      ? Number(
          (
            computedItems.reduce(
              (sum, item) => sum + item.met * item.durationMinutes,
              0
            ) / totalDurationMinutes
          ).toFixed(2)
        )
      : 0

  return {
    ok: true,
    data: {
      weightKg: input.weightKg,
      entries,
      totalDurationMinutes: Number(totalDurationMinutes.toFixed(1)),
      totalDurationHours: Number(totalDurationHours.toFixed(2)),
      rawTotalCalories,
      totalCalories: Number(rawTotalCalories.toFixed(1)),
      totalCaloriesRounded: Math.round(rawTotalCalories),
      riceBowls: Number((rawTotalCalories / KCAL_PER_RICE_BOWL).toFixed(2)),
      weightedAverageMet,
    },
  }
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export function parseAndCalculateExerciseCalories(
  raw: ExerciseCalorieRawInput
): ExerciseCalorieResult {
  const weightKg = parseStrictNumber(raw.weightKg)
  const entries: ExerciseEntryInput[] = raw.entries.map(item => ({
    rowId: item.rowId,
    exerciseId: item.exerciseId as ExerciseId,
    durationMinutes: parseStrictNumber(item.durationMinutes),
  }))

  return calculateExerciseCalories({
    weightKg,
    entries,
  })
}
