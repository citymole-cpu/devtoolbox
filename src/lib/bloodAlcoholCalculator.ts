export type BacGender = 'male' | 'female'

export type BacWeightUnit = 'kg' | 'lb'

export type DrinkPresetId = 'beer' | 'wine' | 'baijiu' | 'sake'

export type BacLevelId =
  | 'sober'
  | 'minimal'
  | 'mild'
  | 'moderate'
  | 'high'
  | 'severe'

export type BacErrorCode =
  | 'invalid_gender'
  | 'invalid_weight_unit'
  | 'invalid_weight'
  | 'weight_out_of_range'
  | 'invalid_duration'
  | 'duration_out_of_range'
  | 'invalid_drink_count'
  | 'invalid_custom_grams'
  | 'no_alcohol_entered'

export const KG_PER_LB = 0.45359237
export const LB_PER_KG = 1 / KG_PER_LB
export const ETHANOL_DENSITY_G_PER_ML = 0.789
export const METABOLISM_RATE_PERMILLE_PER_HOUR = 0.15

export const WIDMARK_R: Record<BacGender, number> = {
  male: 0.68,
  female: 0.55,
} as const

export const MIN_WEIGHT_KG = 20
export const MAX_WEIGHT_KG = 350
export const MIN_WEIGHT_LB = 44
export const MAX_WEIGHT_LB = 772

export const MIN_DURATION_HOURS = 0
export const MAX_DURATION_HOURS = 48

export const MAX_DRINK_COUNT = 100
export const MAX_CUSTOM_GRAMS = 1000

export interface BacDrinkPreset {
  id: DrinkPresetId
  abvPercent: number
  volumeMl: number
  approxGrams: number
}

function calcRawDrinkGrams(volumeMl: number, abvPercent: number): number {
  return volumeMl * (abvPercent / 100) * ETHANOL_DENSITY_G_PER_ML
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export const BAC_DRINK_PRESETS: readonly BacDrinkPreset[] = [
  {
    id: 'beer',
    abvPercent: 5,
    volumeMl: 330,
    approxGrams: roundTo(calcRawDrinkGrams(330, 5), 1),
  },
  {
    id: 'wine',
    abvPercent: 12,
    volumeMl: 150,
    approxGrams: roundTo(calcRawDrinkGrams(150, 12), 1),
  },
  {
    id: 'baijiu',
    abvPercent: 40,
    volumeMl: 50,
    approxGrams: roundTo(calcRawDrinkGrams(50, 40), 1),
  },
  {
    id: 'sake',
    abvPercent: 15,
    volumeMl: 180,
    approxGrams: roundTo(calcRawDrinkGrams(180, 15), 1),
  },
] as const

export const BAC_DRINK_PRESET_MAP: Record<DrinkPresetId, BacDrinkPreset> = {
  beer: BAC_DRINK_PRESETS[0],
  wine: BAC_DRINK_PRESETS[1],
  baijiu: BAC_DRINK_PRESETS[2],
  sake: BAC_DRINK_PRESETS[3],
}

export interface BacCalculationInput {
  gender: BacGender
  weightUnit: BacWeightUnit
  weight: number
  durationHours: number
  drinks?: Partial<Record<DrinkPresetId, number>>
  customAlcoholGrams?: number
}

export interface BacDrinkBreakdown {
  id: DrinkPresetId
  count: number
  abvPercent: number
  volumeMl: number
  totalVolumeMl: number
  alcoholGrams: number
}

export interface BacTimelinePoint {
  hoursFromNow: number
  bacPermille: number
  bacPercent: number
  bacMgPer100Ml: number
  level: BacLevelId
  isZero: boolean
}

export interface BacCalculationData {
  gender: BacGender
  widmarkFactor: number
  weightUnit: BacWeightUnit
  inputWeight: number
  weightKg: number
  weightLb: number
  durationHours: number
  drinkBreakdowns: BacDrinkBreakdown[]
  presetAlcoholGrams: number
  customAlcoholGrams: number
  totalAlcoholGrams: number
  peakBacPermille: number
  peakBacPercent: number
  metabolizedPermille: number
  bacPermille: number
  bacPercent: number
  bacMgPer100Ml: number
  level: BacLevelId
  hoursToZero: number
  minutesToZero: number
  totalMetabolismHours: number
  totalMetabolismMinutes: number
  timeline: BacTimelinePoint[]
}

export type BacCalculationResult =
  | { ok: true; data: BacCalculationData }
  | { ok: false; error: BacErrorCode }

export function convertWeight(
  value: number,
  from: BacWeightUnit,
  to: BacWeightUnit
): number {
  if (!Number.isFinite(value)) return value
  if (from === to) return roundTo(value, 1)
  return from === 'kg'
    ? roundTo(value * LB_PER_KG, 1)
    : roundTo(value * KG_PER_LB, 1)
}

export function classifyBacLevel(bacPermille: number): BacLevelId {
  if (bacPermille <= 0) return 'sober'
  if (bacPermille < 0.2) return 'minimal'
  if (bacPermille < 0.5) return 'mild'
  if (bacPermille < 0.8) return 'moderate'
  if (bacPermille < 1.5) return 'high'
  return 'severe'
}

export function calculateBac(input: BacCalculationInput): BacCalculationResult {
  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }

  if (input.weightUnit !== 'kg' && input.weightUnit !== 'lb') {
    return { ok: false, error: 'invalid_weight_unit' }
  }

  if (typeof input.weight !== 'number' || !Number.isFinite(input.weight)) {
    return { ok: false, error: 'invalid_weight' }
  }

  const minW = input.weightUnit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const maxW = input.weightUnit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  if (input.weight < minW || input.weight > maxW) {
    return { ok: false, error: 'weight_out_of_range' }
  }

  if (
    typeof input.durationHours !== 'number' ||
    !Number.isFinite(input.durationHours)
  ) {
    return { ok: false, error: 'invalid_duration' }
  }

  if (
    input.durationHours < MIN_DURATION_HOURS ||
    input.durationHours > MAX_DURATION_HOURS
  ) {
    return { ok: false, error: 'duration_out_of_range' }
  }

  const customRaw =
    input.customAlcoholGrams === undefined ? 0 : input.customAlcoholGrams
  if (
    typeof customRaw !== 'number' ||
    !Number.isFinite(customRaw) ||
    customRaw < 0 ||
    customRaw > MAX_CUSTOM_GRAMS
  ) {
    return { ok: false, error: 'invalid_custom_grams' }
  }

  const drinksInput = input.drinks ?? {}
  for (const key of Object.keys(drinksInput)) {
    if (!Object.prototype.hasOwnProperty.call(BAC_DRINK_PRESET_MAP, key)) {
      return { ok: false, error: 'invalid_drink_count' }
    }
  }

  let rawPresetGrams = 0
  const drinkBreakdowns: BacDrinkBreakdown[] = []

  for (const preset of BAC_DRINK_PRESETS) {
    const rawCount = drinksInput[preset.id] ?? 0
    if (
      typeof rawCount !== 'number' ||
      !Number.isFinite(rawCount) ||
      rawCount < 0 ||
      rawCount > MAX_DRINK_COUNT
    ) {
      return { ok: false, error: 'invalid_drink_count' }
    }

    const grams = rawCount * calcRawDrinkGrams(preset.volumeMl, preset.abvPercent)
    rawPresetGrams += grams

    if (rawCount > 0) {
      drinkBreakdowns.push({
        id: preset.id,
        count: roundTo(rawCount, 2),
        abvPercent: preset.abvPercent,
        volumeMl: preset.volumeMl,
        totalVolumeMl: roundTo(rawCount * preset.volumeMl, 1),
        alcoholGrams: roundTo(grams, 1),
      })
    }
  }

  const rawTotalAlcoholGrams = rawPresetGrams + customRaw
  if (rawTotalAlcoholGrams <= 0) {
    return { ok: false, error: 'no_alcohol_entered' }
  }

  const weightKg =
    input.weightUnit === 'kg' ? input.weight : input.weight * KG_PER_LB
  const weightLb =
    input.weightUnit === 'lb' ? input.weight : input.weight * LB_PER_KG
  const widmarkFactor = WIDMARK_R[input.gender]

  // Widmark formula:
  // BAC (‰, g/L) = Alcohol (g) / (r * Weight_kg) - 0.15 * t
  // BAC (%)      = BAC (‰) / 10
  const rawPeakPermille = rawTotalAlcoholGrams / (widmarkFactor * weightKg)
  const rawMetabolizedPermille =
    METABOLISM_RATE_PERMILLE_PER_HOUR * input.durationHours
  const rawCurrentPermille = Math.max(0, rawPeakPermille - rawMetabolizedPermille)
  const rawCurrentPercent = rawCurrentPermille / 10

  const rawHoursToZero =
    rawCurrentPermille > 0
      ? rawCurrentPermille / METABOLISM_RATE_PERMILLE_PER_HOUR
      : 0
  const rawTotalMetabolismHours =
    rawPeakPermille / METABOLISM_RATE_PERMILLE_PER_HOUR

  const bacPermille = roundTo(rawCurrentPermille, 3)
  const bacPercent = roundTo(rawCurrentPercent, 4)
  const bacMgPer100Ml = roundTo(rawCurrentPermille * 100, 1)
  const level = classifyBacLevel(bacPermille)

  const timeline: BacTimelinePoint[] = []
  const maxWholeHours = Math.min(24, Math.floor(rawHoursToZero))

  for (let h = 0; h <= maxWholeHours; h += 1) {
    const remPermille = Math.max(
      0,
      rawCurrentPermille - METABOLISM_RATE_PERMILLE_PER_HOUR * h
    )
    const roundedPermille = roundTo(remPermille, 3)
    timeline.push({
      hoursFromNow: h,
      bacPermille: roundedPermille,
      bacPercent: roundTo(remPermille / 10, 4),
      bacMgPer100Ml: roundTo(remPermille * 100, 1),
      level: classifyBacLevel(roundedPermille),
      isZero: roundedPermille <= 0,
    })
  }

  if (rawHoursToZero > 0 && rawHoursToZero <= 48) {
    const exactZeroHours = roundTo(rawHoursToZero, 2)
    const lastHour = timeline[timeline.length - 1]?.hoursFromNow ?? -1
    if (exactZeroHours > lastHour) {
      timeline.push({
        hoursFromNow: exactZeroHours,
        bacPermille: 0,
        bacPercent: 0,
        bacMgPer100Ml: 0,
        level: 'sober',
        isZero: true,
      })
    }
  }

  return {
    ok: true,
    data: {
      gender: input.gender,
      widmarkFactor,
      weightUnit: input.weightUnit,
      inputWeight: roundTo(input.weight, 1),
      weightKg: roundTo(weightKg, 2),
      weightLb: roundTo(weightLb, 1),
      durationHours: roundTo(input.durationHours, 2),
      drinkBreakdowns,
      presetAlcoholGrams: roundTo(rawPresetGrams, 1),
      customAlcoholGrams: roundTo(customRaw, 1),
      totalAlcoholGrams: roundTo(rawTotalAlcoholGrams, 1),
      peakBacPermille: roundTo(rawPeakPermille, 3),
      peakBacPercent: roundTo(rawPeakPermille / 10, 4),
      metabolizedPermille: roundTo(
        Math.min(rawPeakPermille, rawMetabolizedPermille),
        3
      ),
      bacPermille,
      bacPercent,
      bacMgPer100Ml,
      level,
      hoursToZero: roundTo(rawHoursToZero, 2),
      minutesToZero: Math.round(rawHoursToZero * 60),
      totalMetabolismHours: roundTo(rawTotalMetabolismHours, 2),
      totalMetabolismMinutes: Math.round(rawTotalMetabolismHours * 60),
      timeline,
    },
  }
}
