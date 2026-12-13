export type ChildGender = 'male' | 'female'
export type HeightUnit = 'cm' | 'in'

export type ChildPercentileBand =
  | 'below_p3'
  | 'p3_p25'
  | 'p25_p50'
  | 'p50_p75'
  | 'p75_p97'
  | 'above_p97'

export type ChildHeightErrorCode =
  | 'invalid_gender'
  | 'invalid_unit'
  | 'empty_father_height'
  | 'invalid_father_height'
  | 'empty_mother_height'
  | 'invalid_mother_height'
  | 'invalid_child_age'
  | 'invalid_child_height'
  | 'missing_child_age'

export const CM_PER_INCH = 2.54
export const TARGET_HEIGHT_MARGIN_CM = 8.5

export const MIN_PARENT_HEIGHT_CM = 100
export const MAX_PARENT_HEIGHT_CM = 250
export const MIN_PARENT_HEIGHT_IN = 39.4
export const MAX_PARENT_HEIGHT_IN = 98.4

export const MIN_CHILD_AGE_YEARS = 0
export const MAX_CHILD_AGE_YEARS = 18
export const MIN_CHILD_HEIGHT_CM = 40
export const MAX_CHILD_HEIGHT_CM = 220
export const MIN_CHILD_HEIGHT_IN = 15.7
export const MAX_CHILD_HEIGHT_IN = 86.6

export interface HeightReferenceThresholds {
  p3: number
  p25: number
  p50: number
  p75: number
  p97: number
}

interface HeightKnot {
  ageMonths: number
  p3: number
  p25: number
  p50: number
  p75: number
  p97: number
}

function makeKnots(
  rows: ReadonlyArray<readonly [number, number, number, number, number, number]>
): readonly HeightKnot[] {
  return rows.map(([ageMonths, p3, p25, p50, p75, p97]) => ({
    ageMonths,
    p3,
    p25,
    p50,
    p75,
    p97,
  }))
}

/**
 * 0–18 岁（0–216 月龄）儿童青少年身高参考区间近似常量表（单位：cm）。
 * 综合参考 WHO Child Growth Standards（0–5 岁）、WHO Growth Reference（5–19 岁）
 * 及中国儿童青少年生长标准公开中位数与百分位分布特征整理，仅作日常科普参考。
 */
const HEIGHT_REFERENCE_KNOTS: Record<ChildGender, readonly HeightKnot[]> = {
  male: makeKnots([
    [0, 46.3, 48.6, 49.9, 51.2, 53.4],
    [1, 51.1, 53.4, 54.7, 56.0, 58.4],
    [2, 54.7, 57.1, 58.4, 59.8, 62.2],
    [3, 57.6, 60.0, 61.4, 62.8, 65.3],
    [4, 60.0, 62.4, 63.9, 65.3, 67.8],
    [6, 63.6, 66.1, 67.6, 69.1, 71.6],
    [9, 68.0, 70.5, 72.0, 73.5, 76.2],
    [12, 71.3, 74.1, 75.7, 77.4, 80.2],
    [15, 74.4, 77.4, 79.1, 80.9, 83.9],
    [18, 77.2, 80.4, 82.3, 84.1, 87.3],
    [24, 82.1, 85.6, 87.8, 89.9, 93.6],
    [30, 85.5, 89.5, 91.9, 94.3, 98.3],
    [36, 89.0, 93.5, 96.1, 98.7, 103.1],
    [42, 92.2, 97.1, 99.9, 102.7, 107.5],
    [48, 95.3, 100.4, 103.3, 106.3, 111.4],
    [54, 98.2, 103.6, 106.7, 109.8, 115.2],
    [60, 101.2, 106.7, 110.0, 113.3, 118.9],
    [72, 106.7, 112.5, 116.0, 119.5, 125.4],
    [84, 111.9, 118.0, 121.7, 125.5, 131.7],
    [96, 116.8, 123.3, 127.3, 131.3, 137.9],
    [108, 121.4, 128.4, 132.6, 136.9, 143.9],
    [120, 125.8, 133.2, 137.8, 142.4, 149.9],
    [132, 130.1, 138.2, 143.1, 148.1, 156.2],
    [144, 134.9, 143.6, 149.1, 154.6, 163.3],
    [156, 140.7, 150.2, 156.0, 161.9, 171.2],
    [168, 147.6, 157.3, 163.2, 169.0, 178.0],
    [180, 153.8, 163.2, 169.0, 174.5, 182.8],
    [192, 158.1, 167.2, 172.9, 178.2, 185.9],
    [204, 160.6, 169.5, 175.2, 180.3, 187.8],
    [216, 161.8, 170.5, 176.1, 181.2, 188.6],
  ]),
  female: makeKnots([
    [0, 45.6, 47.9, 49.1, 50.4, 52.7],
    [1, 50.0, 52.3, 53.7, 55.0, 57.4],
    [2, 53.2, 55.7, 57.1, 58.5, 60.9],
    [3, 55.8, 58.4, 59.8, 61.3, 63.8],
    [4, 58.0, 60.6, 62.1, 63.6, 66.2],
    [6, 61.5, 64.2, 65.7, 67.3, 70.0],
    [9, 65.6, 68.5, 70.1, 71.8, 74.7],
    [12, 69.2, 72.3, 74.0, 75.8, 78.9],
    [15, 72.4, 75.7, 77.5, 79.4, 82.6],
    [18, 75.2, 78.7, 80.7, 82.6, 86.1],
    [24, 80.3, 84.1, 86.4, 88.6, 92.5],
    [30, 84.0, 88.2, 90.7, 93.2, 97.4],
    [36, 87.6, 92.3, 95.1, 97.8, 102.4],
    [42, 90.9, 96.0, 99.0, 101.9, 106.8],
    [48, 94.1, 99.5, 102.7, 105.8, 111.0],
    [54, 97.1, 102.9, 106.2, 109.4, 114.9],
    [60, 100.0, 106.0, 109.4, 112.9, 118.6],
    [72, 105.5, 111.6, 115.1, 118.7, 124.7],
    [84, 110.7, 117.0, 120.8, 124.5, 130.8],
    [96, 115.7, 122.4, 126.6, 130.7, 137.4],
    [108, 120.5, 127.8, 132.5, 137.1, 144.3],
    [120, 125.6, 133.5, 138.6, 143.7, 151.3],
    [132, 131.3, 139.6, 145.0, 150.2, 157.8],
    [144, 137.2, 145.5, 151.2, 156.3, 163.5],
    [156, 142.3, 150.3, 156.4, 161.2, 167.9],
    [168, 145.8, 153.6, 159.8, 164.3, 170.6],
    [180, 147.8, 155.4, 161.7, 166.1, 172.2],
    [192, 148.9, 156.4, 162.5, 167.0, 173.1],
    [204, 149.4, 156.9, 162.9, 167.4, 173.5],
    [216, 149.7, 157.2, 163.1, 167.6, 173.7],
  ]),
}

export interface ChildHeightInput {
  gender: ChildGender
  fatherHeight: number
  motherHeight: number
  unit?: HeightUnit
  childAgeYears?: number | null
  childHeight?: number | null
}

export interface ChildHeightRawInput {
  gender: string
  fatherHeight: string
  motherHeight: string
  unit: string
  childAgeYears?: string
  childHeight?: string
}

export interface HeightValueDual {
  cm: number
  in: number
}

export interface ChildAgeComparison {
  ageYears: number
  ageMonths: number
  referenceCm: HeightReferenceThresholds
  referenceIn: HeightReferenceThresholds
  childHeightCm: number | null
  childHeightIn: number | null
  diffFromMedianCm: number | null
  diffFromMedianIn: number | null
  percentOfMedian: number | null
  percentileBand: ChildPercentileBand | null
  approxPercentile: number | null
  trajectoryWeight: number
  khamisRocheSimplifiedCm: number | null
  khamisRocheSimplifiedIn: number | null
  khamisRocheRangeMinCm: number | null
  khamisRocheRangeMaxCm: number | null
  khamisRocheRangeMinIn: number | null
  khamisRocheRangeMaxIn: number | null
}

export interface ChildHeightPredictionData {
  gender: ChildGender
  unit: HeightUnit
  fatherCm: number
  fatherIn: number
  motherCm: number
  motherIn: number
  midParentalAverageCm: number
  midParentalAverageIn: number
  predictedCm: number
  predictedIn: number
  rangeMinCm: number
  rangeMaxCm: number
  rangeMinIn: number
  rangeMaxIn: number
  marginCm: number
  marginIn: number
  adultReferenceCm: HeightReferenceThresholds
  adultReferenceIn: HeightReferenceThresholds
  ageComparison: ChildAgeComparison | null
}

export type ChildHeightPredictionResult =
  | { ok: true; data: ChildHeightPredictionData }
  | { ok: false; error: ChildHeightErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function normalizeFloat(value: number): number {
  return Number(value.toPrecision(12))
}

export function cmToIn(cm: number): number {
  return cm / CM_PER_INCH
}

export function inToCm(inches: number): number {
  return inches * CM_PER_INCH
}

export function convertHeight(value: number, from: HeightUnit, to: HeightUnit): number {
  if (!Number.isFinite(value) || from === to) return value
  return from === 'cm' ? roundTo(cmToIn(value), 1) : roundTo(inToCm(value), 1)
}

export function formatFeetInches(inches: number): string {
  if (!Number.isFinite(inches) || inches <= 0) return '0\'0"'
  const totalRounded = Math.round(inches * 10) / 10
  let feet = Math.floor(totalRounded / 12)
  let remIn = roundTo(totalRounded - feet * 12, 1)
  if (remIn >= 12) {
    feet += 1
    remIn = 0
  }
  return `${feet}'${Number.isInteger(remIn) ? remIn : remIn.toFixed(1)}"`
}

export function getHeightReferenceAtAge(
  gender: ChildGender,
  ageYears: number
): HeightReferenceThresholds {
  const knots = HEIGHT_REFERENCE_KNOTS[gender]
  const ageMonths = Math.max(0, Math.min(216, ageYears * 12))

  if (ageMonths <= knots[0].ageMonths) {
    const k = knots[0]
    return { p3: k.p3, p25: k.p25, p50: k.p50, p75: k.p75, p97: k.p97 }
  }
  const last = knots[knots.length - 1]
  if (ageMonths >= last.ageMonths) {
    return { p3: last.p3, p25: last.p25, p50: last.p50, p75: last.p75, p97: last.p97 }
  }

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i]
    const b = knots[i + 1]
    if (ageMonths >= a.ageMonths && ageMonths <= b.ageMonths) {
      const t = (ageMonths - a.ageMonths) / (b.ageMonths - a.ageMonths)
      return {
        p3: roundTo(a.p3 + (b.p3 - a.p3) * t, 1),
        p25: roundTo(a.p25 + (b.p25 - a.p25) * t, 1),
        p50: roundTo(a.p50 + (b.p50 - a.p50) * t, 1),
        p75: roundTo(a.p75 + (b.p75 - a.p75) * t, 1),
        p97: roundTo(a.p97 + (b.p97 - a.p97) * t, 1),
      }
    }
  }

  return { p3: last.p3, p25: last.p25, p50: last.p50, p75: last.p75, p97: last.p97 }
}

function convertThresholdsToIn(refCm: HeightReferenceThresholds): HeightReferenceThresholds {
  return {
    p3: roundTo(cmToIn(refCm.p3), 1),
    p25: roundTo(cmToIn(refCm.p25), 1),
    p50: roundTo(cmToIn(refCm.p50), 1),
    p75: roundTo(cmToIn(refCm.p75), 1),
    p97: roundTo(cmToIn(refCm.p97), 1),
  }
}

export function classifyPercentileBand(
  valueCm: number,
  ref: HeightReferenceThresholds
): { band: ChildPercentileBand; approxPercentile: number } {
  if (valueCm < ref.p3) {
    const span = Math.max(1, ref.p25 - ref.p3)
    const approx = Math.max(0.5, 3 - ((ref.p3 - valueCm) / span) * 2.5)
    return { band: 'below_p3', approxPercentile: roundTo(approx, 1) }
  }
  if (valueCm < ref.p25) {
    const t = (valueCm - ref.p3) / Math.max(0.1, ref.p25 - ref.p3)
    return { band: 'p3_p25', approxPercentile: roundTo(3 + t * 22, 0) }
  }
  if (valueCm < ref.p50) {
    const t = (valueCm - ref.p25) / Math.max(0.1, ref.p50 - ref.p25)
    return { band: 'p25_p50', approxPercentile: roundTo(25 + t * 25, 0) }
  }
  if (valueCm <= ref.p75) {
    const t = (valueCm - ref.p50) / Math.max(0.1, ref.p75 - ref.p50)
    return { band: 'p50_p75', approxPercentile: roundTo(50 + t * 25, 0) }
  }
  if (valueCm <= ref.p97) {
    const t = (valueCm - ref.p75) / Math.max(0.1, ref.p97 - ref.p75)
    return { band: 'p75_p97', approxPercentile: roundTo(75 + t * 22, 0) }
  }
  const span = Math.max(1, ref.p97 - ref.p75)
  const approx = Math.min(99.5, 97 + ((valueCm - ref.p97) / span) * 2.5)
  return { band: 'above_p97', approxPercentile: roundTo(approx, 1) }
}

/**
 * 简化 Khamis-Roche 融合权重：
 * 2 岁前婴儿身长受波动影响较大，遗传身高中值法权重较高；
 * 2–18 岁随着接近成年，当前身高在同龄百分位中的生长轨道对终身高参考权重逐步增大。
 */
export function getGrowthTrajectoryWeight(ageYears: number): number {
  if (ageYears < 2) {
    return roundTo(0.1 + (ageYears / 2) * 0.15, 3)
  }
  if (ageYears < 17) {
    return roundTo(0.25 + ((ageYears - 2) / 15) * 0.6, 3)
  }
  if (ageYears < 18) {
    return roundTo(0.85 + (ageYears - 17) * 0.1, 3)
  }
  return 0.95
}

export function calculateChildHeightPrediction(
  input: ChildHeightInput
): ChildHeightPredictionResult {
  if (input.gender !== 'male' && input.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }
  const unit = input.unit ?? 'cm'
  if (unit !== 'cm' && unit !== 'in') {
    return { ok: false, error: 'invalid_unit' }
  }

  if (!Number.isFinite(input.fatherHeight) || input.fatherHeight <= 0) {
    return { ok: false, error: 'invalid_father_height' }
  }
  const fatherCmRaw = unit === 'cm' ? input.fatherHeight : inToCm(input.fatherHeight)
  const fatherInRaw = unit === 'in' ? input.fatherHeight : cmToIn(input.fatherHeight)
  if (
    normalizeFloat(fatherCmRaw) < MIN_PARENT_HEIGHT_CM ||
    normalizeFloat(fatherCmRaw) > MAX_PARENT_HEIGHT_CM
  ) {
    return { ok: false, error: 'invalid_father_height' }
  }

  if (!Number.isFinite(input.motherHeight) || input.motherHeight <= 0) {
    return { ok: false, error: 'invalid_mother_height' }
  }
  const motherCmRaw = unit === 'cm' ? input.motherHeight : inToCm(input.motherHeight)
  const motherInRaw = unit === 'in' ? input.motherHeight : cmToIn(input.motherHeight)
  if (
    normalizeFloat(motherCmRaw) < MIN_PARENT_HEIGHT_CM ||
    normalizeFloat(motherCmRaw) > MAX_PARENT_HEIGHT_CM
  ) {
    return { ok: false, error: 'invalid_mother_height' }
  }

  const hasChildAge = input.childAgeYears !== undefined && input.childAgeYears !== null
  const hasChildHeight = input.childHeight !== undefined && input.childHeight !== null

  if (hasChildHeight && !hasChildAge) {
    return { ok: false, error: 'missing_child_age' }
  }

  let validatedAgeYears: number | null = null
  if (hasChildAge) {
    if (
      !Number.isFinite(input.childAgeYears) ||
      normalizeFloat(input.childAgeYears as number) < MIN_CHILD_AGE_YEARS ||
      normalizeFloat(input.childAgeYears as number) > MAX_CHILD_AGE_YEARS
    ) {
      return { ok: false, error: 'invalid_child_age' }
    }
    validatedAgeYears = input.childAgeYears as number
  }

  let validatedChildHeightCm: number | null = null
  let validatedChildHeightIn: number | null = null
  if (hasChildHeight) {
    if (!Number.isFinite(input.childHeight) || (input.childHeight as number) <= 0) {
      return { ok: false, error: 'invalid_child_height' }
    }
    const chCm =
      unit === 'cm' ? (input.childHeight as number) : inToCm(input.childHeight as number)
    const chIn =
      unit === 'in' ? (input.childHeight as number) : cmToIn(input.childHeight as number)
    if (
      normalizeFloat(chCm) < MIN_CHILD_HEIGHT_CM ||
      normalizeFloat(chCm) > MAX_CHILD_HEIGHT_CM
    ) {
      return { ok: false, error: 'invalid_child_height' }
    }
    validatedChildHeightCm = chCm
    validatedChildHeightIn = chIn
  }

  // 父母身高中值法（Tanner Mid-Parental Height）
  const sexOffset = input.gender === 'male' ? 13 : -13
  const midParentalAverageRaw = (fatherCmRaw + motherCmRaw) / 2
  const predictedCmRaw = (fatherCmRaw + motherCmRaw + sexOffset) / 2
  const rangeMinCmRaw = predictedCmRaw - TARGET_HEIGHT_MARGIN_CM
  const rangeMaxCmRaw = predictedCmRaw + TARGET_HEIGHT_MARGIN_CM

  const adultReferenceCm = getHeightReferenceAtAge(input.gender, 18)
  const adultReferenceIn = convertThresholdsToIn(adultReferenceCm)

  let ageComparison: ChildAgeComparison | null = null
  if (validatedAgeYears !== null) {
    const refCm = getHeightReferenceAtAge(input.gender, validatedAgeYears)
    const refIn = convertThresholdsToIn(refCm)
    const trajectoryWeight = getGrowthTrajectoryWeight(validatedAgeYears)

    if (validatedChildHeightCm !== null && validatedChildHeightIn !== null) {
      const diffCmRaw = validatedChildHeightCm - refCm.p50
      const diffInRaw = validatedChildHeightIn - refIn.p50
      const pctOfMedian = (validatedChildHeightCm / refCm.p50) * 100
      const { band, approxPercentile } = classifyPercentileBand(validatedChildHeightCm, refCm)

      // 估算当前年龄与成年期的身高标准差（用 P97 - P3 ≈ 3.76 SD 近似）
      const ageSdApprox = Math.max(1.2, (refCm.p97 - refCm.p3) / 3.7616)
      const adultSdApprox = Math.max(
        4.0,
        (adultReferenceCm.p97 - adultReferenceCm.p3) / 3.7616
      )
      const zScore = (validatedChildHeightCm - refCm.p50) / ageSdApprox
      const clampedZ = Math.max(-3.5, Math.min(3.5, zScore))
      const trajectoryAdultCm = adultReferenceCm.p50 + clampedZ * adultSdApprox

      // Khamis-Roche 简化思路：融合遗传中值与当前身高生长通道预测
      const krCmRaw =
        (1 - trajectoryWeight) * predictedCmRaw + trajectoryWeight * trajectoryAdultCm
      const krInRaw = cmToIn(krCmRaw)
      // 随着年龄增长，融合预测的不确定度比纯遗传 ±8.5 cm 略收窄（约 8.5 -> 4.3 cm）
      const krMarginCm = roundTo(
        TARGET_HEIGHT_MARGIN_CM * (1 - 0.5 * trajectoryWeight),
        1
      )

      ageComparison = {
        ageYears: roundTo(validatedAgeYears, 2),
        ageMonths: roundTo(validatedAgeYears * 12, 1),
        referenceCm: refCm,
        referenceIn: refIn,
        childHeightCm: roundTo(validatedChildHeightCm, 1),
        childHeightIn: roundTo(validatedChildHeightIn, 1),
        diffFromMedianCm: roundTo(diffCmRaw, 1),
        diffFromMedianIn: roundTo(diffInRaw, 1),
        percentOfMedian: roundTo(pctOfMedian, 1),
        percentileBand: band,
        approxPercentile,
        trajectoryWeight,
        khamisRocheSimplifiedCm: roundTo(krCmRaw, 1),
        khamisRocheSimplifiedIn: roundTo(krInRaw, 1),
        khamisRocheRangeMinCm: roundTo(krCmRaw - krMarginCm, 1),
        khamisRocheRangeMaxCm: roundTo(krCmRaw + krMarginCm, 1),
        khamisRocheRangeMinIn: roundTo(cmToIn(krCmRaw - krMarginCm), 1),
        khamisRocheRangeMaxIn: roundTo(cmToIn(krCmRaw + krMarginCm), 1),
      }
    } else {
      ageComparison = {
        ageYears: roundTo(validatedAgeYears, 2),
        ageMonths: roundTo(validatedAgeYears * 12, 1),
        referenceCm: refCm,
        referenceIn: refIn,
        childHeightCm: null,
        childHeightIn: null,
        diffFromMedianCm: null,
        diffFromMedianIn: null,
        percentOfMedian: null,
        percentileBand: null,
        approxPercentile: null,
        trajectoryWeight,
        khamisRocheSimplifiedCm: null,
        khamisRocheSimplifiedIn: null,
        khamisRocheRangeMinCm: null,
        khamisRocheRangeMaxCm: null,
        khamisRocheRangeMinIn: null,
        khamisRocheRangeMaxIn: null,
      }
    }
  }

  return {
    ok: true,
    data: {
      gender: input.gender,
      unit,
      fatherCm: roundTo(fatherCmRaw, 1),
      fatherIn: roundTo(fatherInRaw, 1),
      motherCm: roundTo(motherCmRaw, 1),
      motherIn: roundTo(motherInRaw, 1),
      midParentalAverageCm: roundTo(midParentalAverageRaw, 1),
      midParentalAverageIn: roundTo(cmToIn(midParentalAverageRaw), 1),
      predictedCm: roundTo(predictedCmRaw, 1),
      predictedIn: roundTo(cmToIn(predictedCmRaw), 1),
      rangeMinCm: roundTo(rangeMinCmRaw, 1),
      rangeMaxCm: roundTo(rangeMaxCmRaw, 1),
      rangeMinIn: roundTo(cmToIn(rangeMinCmRaw), 1),
      rangeMaxIn: roundTo(cmToIn(rangeMaxCmRaw), 1),
      marginCm: TARGET_HEIGHT_MARGIN_CM,
      marginIn: roundTo(cmToIn(TARGET_HEIGHT_MARGIN_CM), 1),
      adultReferenceCm,
      adultReferenceIn,
      ageComparison,
    },
  }
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

export function parseAndCalculateChildHeight(
  raw: ChildHeightRawInput
): ChildHeightPredictionResult {
  if (raw.gender !== 'male' && raw.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }
  if (raw.unit !== 'cm' && raw.unit !== 'in') {
    return { ok: false, error: 'invalid_unit' }
  }

  const fatherTrimmed = raw.fatherHeight.trim()
  if (!fatherTrimmed) {
    return { ok: false, error: 'empty_father_height' }
  }
  const fatherNum = parseStrictNumber(fatherTrimmed)
  if (fatherNum === null || !Number.isFinite(fatherNum)) {
    return { ok: false, error: 'invalid_father_height' }
  }

  const motherTrimmed = raw.motherHeight.trim()
  if (!motherTrimmed) {
    return { ok: false, error: 'empty_mother_height' }
  }
  const motherNum = parseStrictNumber(motherTrimmed)
  if (motherNum === null || !Number.isFinite(motherNum)) {
    return { ok: false, error: 'invalid_mother_height' }
  }

  const ageTrimmed = (raw.childAgeYears ?? '').trim()
  let childAgeYears: number | null = null
  if (ageTrimmed) {
    const parsedAge = parseStrictNumber(ageTrimmed)
    if (parsedAge === null || !Number.isFinite(parsedAge)) {
      return { ok: false, error: 'invalid_child_age' }
    }
    childAgeYears = parsedAge
  }

  const childHeightTrimmed = (raw.childHeight ?? '').trim()
  let childHeight: number | null = null
  if (childHeightTrimmed) {
    const parsedChildHeight = parseStrictNumber(childHeightTrimmed)
    if (parsedChildHeight === null || !Number.isFinite(parsedChildHeight)) {
      return { ok: false, error: 'invalid_child_height' }
    }
    childHeight = parsedChildHeight
  }

  return calculateChildHeightPrediction({
    gender: raw.gender,
    unit: raw.unit,
    fatherHeight: fatherNum,
    motherHeight: motherNum,
    childAgeYears,
    childHeight,
  })
}
