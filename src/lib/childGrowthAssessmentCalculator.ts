export type ChildGender = 'male' | 'female'

export type AgeInputMode = 'years' | 'months'

export type PercentileBand =
  | 'below_p3'
  | 'p3_p25'
  | 'p25_p50'
  | 'p50_p75'
  | 'p75_p97'
  | 'above_p97'

export type HeightAssessmentStatus =
  | 'short'
  | 'normal_low'
  | 'normal'
  | 'normal_high'
  | 'tall'

export type BmiAssessmentStatus =
  | 'underweight'
  | 'normal_lean'
  | 'normal'
  | 'overweight'
  | 'obese'

export type OverallGrowthConclusion =
  | 'normal'
  | 'short_alert'
  | 'tall_note'
  | 'underweight_alert'
  | 'overweight_alert'
  | 'mixed_alert'

export type ConsultReasonCode =
  | 'height_below_p3'
  | 'height_above_p97'
  | 'bmi_below_p3'
  | 'bmi_above_p97'
  | 'bmi_overweight_p75_p97'
  | 'slow_height_velocity'

export type ChildGrowthErrorCode =
  | 'invalid_gender'
  | 'invalid_age'
  | 'invalid_height'
  | 'invalid_weight'
  | 'invalid_current_date'
  | 'too_many_history_records'
  | 'invalid_history_date'
  | 'history_date_not_before_current'
  | 'history_age_before_birth'
  | 'duplicate_history_date'
  | 'invalid_history_height'
  | 'invalid_history_weight'

export interface PercentileThresholds {
  p3: number
  p25: number
  p50: number
  p75: number
  p97: number
}

export interface HistoryRecordRawInput {
  id: string
  date: string
  heightCm: string
  weightKg: string
}

export interface ChildGrowthRawInput {
  gender: string
  ageMode: AgeInputMode
  ageValue: string
  heightCm: string
  weightKg: string
  currentDate: string
  history: HistoryRecordRawInput[]
}

export interface GrowthMeasuredPoint {
  id: string
  date: string
  ageMonths: number
  heightCm: number
  weightKg: number
  bmi: number
  isCurrent: boolean
}

export interface GrowthCurveReferencePoint {
  ageMonths: number
  height: PercentileThresholds
  weight: PercentileThresholds
  bmi: PercentileThresholds
}

export interface OneYearProjection {
  targetAgeMonths: number
  projectionSpanMonths: number
  cappedAtAdultEdge: boolean
  heightMethod: 'velocity_blended' | 'percentile_channel'
  weightMethod: 'velocity_blended' | 'percentile_channel'
  observedAnnualHeightVelocityCm: number | null
  observedAnnualWeightVelocityKg: number | null
  referenceAnnualHeightGainCm: number
  referenceAnnualWeightGainKg: number
  projectedHeightMinCm: number
  projectedHeightExpectedCm: number
  projectedHeightMaxCm: number
  projectedWeightMinKg: number
  projectedWeightExpectedKg: number
  projectedWeightMaxKg: number
}

export interface ChildGrowthAssessmentData {
  gender: ChildGender
  ageMonths: number
  ageYearsDisplay: number
  currentDate: string
  heightCm: number
  weightKg: number
  bmi: number
  heightRef: PercentileThresholds
  weightRef: PercentileThresholds
  bmiRef: PercentileThresholds
  heightBand: PercentileBand
  weightBand: PercentileBand
  bmiBand: PercentileBand
  heightApproxPercentile: number
  weightApproxPercentile: number
  bmiApproxPercentile: number
  heightStatus: HeightAssessmentStatus
  bmiStatus: BmiAssessmentStatus
  overallConclusion: OverallGrowthConclusion
  needsPediatricConsult: boolean
  consultReasons: ConsultReasonCode[]
  measuredPoints: GrowthMeasuredPoint[]
  referenceCurve: GrowthCurveReferencePoint[]
  chartMinAgeMonths: number
  chartMaxAgeMonths: number
  oneYearProjection: OneYearProjection
}

export type ChildGrowthAssessmentResult =
  | { ok: true; data: ChildGrowthAssessmentData }
  | { ok: false; error: ChildGrowthErrorCode; errorRecordId?: string }

export const MIN_AGE_YEARS = 0
export const MAX_AGE_YEARS = 18
export const MIN_AGE_MONTHS = 0
export const MAX_AGE_MONTHS = 216
export const MAX_REFERENCE_AGE_MONTHS = 228
export const MIN_HEIGHT_CM = 35
export const MAX_HEIGHT_CM = 220
export const MIN_WEIGHT_KG = 1.5
export const MAX_WEIGHT_KG = 150
export const MAX_HISTORY_RECORDS = 6

const AVG_DAYS_PER_MONTH = 365.25 / 12

interface GrowthKnot {
  ageMonths: number
  p3: number
  p25: number
  p50: number
  p75: number
  p97: number
}

function makeKnots(
  rows: ReadonlyArray<readonly [number, number, number, number, number, number]>
): readonly GrowthKnot[] {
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
 * 公开儿童生长参考区间近似值常量表（0–19 岁 / 0–228 月龄）。
 * 参考来源说明：综合参考 WHO Child Growth Standards（0–5 岁）、WHO Growth Reference（5–19 岁）
 * 及中国 7 岁以下 / 7–18 岁儿童青少年生长标准（WS/T 423-2022 等）公开中位数与分布特征整理的近似参考值，
 * 仅作科普与日常生长记录参考，不作为临床诊断依据。
 */
const HEIGHT_REFERENCE_KNOTS: Record<ChildGender, readonly GrowthKnot[]> = {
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
    [228, 162.2, 170.9, 176.5, 181.6, 189.0],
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
    [228, 149.9, 157.4, 163.2, 167.7, 173.8],
  ]),
}

const WEIGHT_REFERENCE_KNOTS: Record<ChildGender, readonly GrowthKnot[]> = {
  male: makeKnots([
    [0, 2.5, 3.0, 3.3, 3.7, 4.3],
    [1, 3.4, 4.0, 4.5, 5.0, 5.7],
    [2, 4.4, 5.0, 5.6, 6.2, 7.0],
    [3, 5.1, 5.8, 6.4, 7.0, 7.9],
    [4, 5.6, 6.4, 7.0, 7.7, 8.6],
    [6, 6.4, 7.3, 7.9, 8.7, 9.7],
    [9, 7.2, 8.2, 8.9, 9.7, 10.9],
    [12, 7.8, 8.8, 9.6, 10.5, 11.8],
    [15, 8.4, 9.5, 10.3, 11.2, 12.7],
    [18, 8.9, 10.0, 10.9, 11.9, 13.5],
    [24, 9.8, 11.1, 12.2, 13.3, 15.1],
    [30, 10.6, 12.1, 13.3, 14.6, 16.6],
    [36, 11.4, 13.0, 14.3, 15.8, 18.0],
    [42, 12.1, 13.9, 15.3, 16.9, 19.4],
    [48, 12.8, 14.8, 16.3, 18.1, 20.9],
    [54, 13.5, 15.7, 17.3, 19.2, 22.3],
    [60, 14.3, 16.6, 18.3, 20.4, 23.8],
    [72, 15.9, 18.5, 20.5, 23.0, 27.1],
    [84, 17.7, 20.6, 22.9, 25.8, 30.8],
    [96, 19.6, 22.8, 25.4, 28.9, 35.1],
    [108, 21.5, 25.2, 28.1, 32.3, 40.0],
    [120, 23.5, 27.7, 31.2, 36.1, 45.6],
    [132, 25.8, 30.7, 34.8, 40.5, 51.8],
    [144, 28.6, 34.3, 39.2, 45.7, 58.6],
    [156, 32.3, 38.9, 44.6, 51.9, 65.8],
    [168, 36.9, 44.4, 50.8, 58.4, 72.9],
    [180, 41.8, 49.8, 56.4, 64.1, 79.0],
    [192, 46.0, 54.3, 60.9, 68.5, 83.6],
    [204, 49.1, 57.5, 64.2, 71.9, 86.9],
    [216, 51.2, 59.7, 66.5, 74.2, 89.2],
    [228, 52.5, 61.1, 68.0, 75.8, 90.8],
  ]),
  female: makeKnots([
    [0, 2.4, 2.9, 3.2, 3.6, 4.2],
    [1, 3.2, 3.7, 4.2, 4.7, 5.4],
    [2, 4.0, 4.6, 5.1, 5.7, 6.5],
    [3, 4.6, 5.2, 5.8, 6.4, 7.4],
    [4, 5.1, 5.8, 6.4, 7.1, 8.1],
    [6, 5.8, 6.6, 7.3, 8.0, 9.2],
    [9, 6.6, 7.5, 8.2, 9.0, 10.4],
    [12, 7.1, 8.1, 8.9, 9.8, 11.3],
    [15, 7.7, 8.7, 9.6, 10.6, 12.2],
    [18, 8.2, 9.3, 10.2, 11.3, 13.0],
    [24, 9.2, 10.5, 11.5, 12.7, 14.6],
    [30, 10.1, 11.5, 12.7, 14.0, 16.2],
    [36, 10.9, 12.5, 13.9, 15.3, 17.8],
    [42, 11.7, 13.5, 15.0, 16.6, 19.4],
    [48, 12.4, 14.4, 16.1, 17.9, 21.1],
    [54, 13.1, 15.3, 17.2, 19.2, 22.8],
    [60, 13.9, 16.2, 18.2, 20.5, 24.4],
    [72, 15.4, 18.1, 20.2, 22.9, 27.6],
    [84, 17.1, 20.0, 22.4, 25.6, 31.2],
    [96, 19.0, 22.3, 25.0, 28.7, 35.4],
    [108, 21.1, 24.9, 28.2, 32.5, 40.3],
    [120, 23.6, 28.1, 31.9, 36.8, 45.8],
    [132, 26.7, 31.8, 36.2, 41.7, 51.8],
    [144, 30.2, 35.9, 41.0, 46.9, 57.6],
    [156, 33.8, 39.9, 45.6, 51.6, 62.6],
    [168, 37.0, 43.3, 49.4, 55.4, 66.2],
    [180, 39.5, 45.9, 52.1, 58.1, 68.6],
    [192, 41.2, 47.7, 53.9, 59.8, 70.1],
    [204, 42.3, 48.8, 55.1, 60.9, 71.1],
    [216, 43.0, 49.6, 55.9, 61.7, 71.8],
    [228, 43.4, 50.1, 56.4, 62.2, 72.3],
  ]),
}

const BMI_REFERENCE_KNOTS: Record<ChildGender, readonly GrowthKnot[]> = {
  male: makeKnots([
    [0, 11.3, 12.6, 13.4, 14.3, 16.1],
    [1, 12.7, 14.1, 14.9, 15.9, 17.7],
    [2, 13.9, 15.4, 16.3, 17.3, 19.2],
    [3, 14.5, 16.0, 16.9, 17.9, 19.8],
    [4, 14.7, 16.2, 17.2, 18.2, 20.1],
    [6, 14.9, 16.4, 17.3, 18.4, 20.3],
    [9, 14.8, 16.2, 17.2, 18.2, 20.1],
    [12, 14.5, 15.9, 16.8, 17.8, 19.7],
    [15, 14.2, 15.5, 16.4, 17.4, 19.3],
    [18, 14.0, 15.2, 16.1, 17.1, 19.0],
    [24, 13.7, 14.9, 15.7, 16.7, 18.6],
    [30, 13.5, 14.7, 15.6, 16.5, 18.4],
    [36, 13.4, 14.6, 15.6, 16.5, 18.3],
    [42, 13.3, 14.5, 15.5, 16.4, 18.2],
    [48, 13.2, 14.4, 15.3, 16.3, 18.2],
    [54, 13.1, 14.4, 15.3, 16.2, 18.2],
    [60, 13.1, 14.3, 15.2, 16.2, 18.3],
    [72, 13.1, 14.4, 15.3, 16.4, 18.6],
    [84, 13.2, 14.5, 15.5, 16.7, 19.4],
    [96, 13.4, 14.7, 15.8, 17.1, 20.3],
    [108, 13.6, 15.0, 16.1, 17.6, 21.4],
    [120, 13.8, 15.3, 16.6, 18.2, 22.5],
    [132, 14.2, 15.7, 17.1, 18.8, 23.6],
    [144, 14.6, 16.2, 17.7, 19.5, 24.5],
    [156, 15.1, 16.8, 18.4, 20.3, 25.4],
    [168, 15.6, 17.4, 19.1, 21.0, 26.2],
    [180, 16.1, 18.0, 19.8, 21.8, 26.9],
    [192, 16.6, 18.6, 20.4, 22.4, 27.5],
    [204, 17.1, 19.1, 21.0, 23.0, 28.1],
    [216, 17.5, 19.6, 21.5, 23.5, 28.6],
    [228, 17.8, 20.0, 21.9, 23.9, 29.0],
  ]),
  female: makeKnots([
    [0, 11.1, 12.4, 13.3, 14.2, 16.0],
    [1, 12.4, 13.7, 14.6, 15.6, 17.5],
    [2, 13.5, 14.9, 15.8, 16.8, 18.8],
    [3, 14.0, 15.5, 16.4, 17.5, 19.5],
    [4, 14.2, 15.7, 16.7, 17.8, 19.9],
    [6, 14.3, 15.9, 16.9, 18.0, 20.1],
    [9, 14.2, 15.7, 16.7, 17.8, 19.9],
    [12, 14.0, 15.4, 16.4, 17.5, 19.6],
    [15, 13.8, 15.1, 16.1, 17.1, 19.2],
    [18, 13.6, 14.9, 15.8, 16.9, 18.9],
    [24, 13.4, 14.7, 15.6, 16.6, 18.7],
    [30, 13.3, 14.6, 15.5, 16.5, 18.6],
    [36, 13.2, 14.5, 15.4, 16.4, 18.6],
    [42, 13.1, 14.4, 15.3, 16.4, 18.6],
    [48, 13.0, 14.3, 15.3, 16.3, 18.7],
    [54, 13.0, 14.3, 15.3, 16.4, 18.8],
    [60, 12.9, 14.3, 15.3, 16.4, 19.0],
    [72, 12.9, 14.3, 15.3, 16.5, 19.4],
    [84, 13.0, 14.4, 15.5, 16.8, 20.0],
    [96, 13.2, 14.6, 15.8, 17.2, 20.8],
    [108, 13.4, 14.9, 16.2, 17.7, 21.8],
    [120, 13.7, 15.3, 16.6, 18.3, 22.8],
    [132, 14.1, 15.8, 17.2, 19.0, 23.8],
    [144, 14.6, 16.4, 17.9, 19.8, 24.8],
    [156, 15.2, 17.0, 18.6, 20.6, 25.7],
    [168, 15.8, 17.7, 19.3, 21.3, 26.4],
    [180, 16.3, 18.2, 19.9, 21.9, 27.0],
    [192, 16.7, 18.6, 20.4, 22.4, 27.4],
    [204, 17.0, 18.9, 20.7, 22.7, 27.7],
    [216, 17.2, 19.2, 21.0, 23.0, 27.9],
    [228, 17.4, 19.4, 21.2, 23.2, 28.1],
  ]),
}

export interface GrowthScenarioPreset {
  id: 'toddler_boy' | 'school_girl' | 'teen_boy'
  gender: ChildGender
  ageMode: AgeInputMode
  ageValue: string
  heightCm: string
  weightKg: string
  includeSampleHistory: boolean
}

export const GROWTH_SCENARIO_PRESETS: readonly GrowthScenarioPreset[] = [
  {
    id: 'toddler_boy',
    gender: 'male',
    ageMode: 'months',
    ageValue: '36',
    heightCm: '96.5',
    weightKg: '14.5',
    includeSampleHistory: true,
  },
  {
    id: 'school_girl',
    gender: 'female',
    ageMode: 'years',
    ageValue: '8',
    heightCm: '127.5',
    weightKg: '25.2',
    includeSampleHistory: true,
  },
  {
    id: 'teen_boy',
    gender: 'male',
    ageMode: 'years',
    ageValue: '13',
    heightCm: '158.0',
    weightKg: '46.5',
    includeSampleHistory: false,
  },
] as const

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function parseStrictFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return null
  return num
}

function parseLocalDate(dateStr: string): Date | null {
  const trimmed = dateStr.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const d = new Date(year, month - 1, day)
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null
  }
  return d
}

export function formatDateIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shiftDateByMonths(baseDateIso: string, deltaMonths: number): string {
  const parsed = parseLocalDate(baseDateIso) ?? new Date()
  const target = new Date(
    parsed.getFullYear(),
    parsed.getMonth() + deltaMonths,
    parsed.getDate()
  )
  return formatDateIso(target)
}

export function buildSampleHistoryForPreset(
  preset: GrowthScenarioPreset,
  baseDateIso: string
): HistoryRecordRawInput[] {
  if (!preset.includeSampleHistory) return []
  const ageMonths =
    preset.ageMode === 'months'
      ? Number(preset.ageValue)
      : Number(preset.ageValue) * 12
  const hNow = Number(preset.heightCm)
  const wNow = Number(preset.weightKg)
  const refNowH = getReferenceThresholdsAtAge(preset.gender, 'height', ageMonths).p50
  const refNowW = getReferenceThresholdsAtAge(preset.gender, 'weight', ageMonths).p50
  const hRatio = refNowH > 0 ? hNow / refNowH : 1
  const wRatio = refNowW > 0 ? wNow / refNowW : 1

  const offsets = [-12, -8, -4].filter(off => ageMonths + off >= 0)
  return offsets.map((offset, idx) => {
    const pastAge = ageMonths + offset
    const refPastH = getReferenceThresholdsAtAge(preset.gender, 'height', pastAge).p50
    const refPastW = getReferenceThresholdsAtAge(preset.gender, 'weight', pastAge).p50
    return {
      id: `sample-${idx + 1}`,
      date: shiftDateByMonths(baseDateIso, offset),
      heightCm: String(round1(refPastH * hRatio)),
      weightKg: String(round1(refPastW * wRatio)),
    }
  })
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100
  if (heightM <= 0) return 0
  return round1(weightKg / (heightM * heightM))
}

function interpolateKnots(
  knots: readonly GrowthKnot[],
  ageMonths: number
): PercentileThresholds {
  const clampedAge = Math.max(0, Math.min(MAX_REFERENCE_AGE_MONTHS, ageMonths))
  if (clampedAge <= knots[0].ageMonths) {
    const k = knots[0]
    return { p3: k.p3, p25: k.p25, p50: k.p50, p75: k.p75, p97: k.p97 }
  }
  const last = knots[knots.length - 1]
  if (clampedAge >= last.ageMonths) {
    return {
      p3: last.p3,
      p25: last.p25,
      p50: last.p50,
      p75: last.p75,
      p97: last.p97,
    }
  }

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i]
    const b = knots[i + 1]
    if (clampedAge >= a.ageMonths && clampedAge <= b.ageMonths) {
      const span = b.ageMonths - a.ageMonths
      const t = span <= 0 ? 0 : (clampedAge - a.ageMonths) / span
      return {
        p3: round2(a.p3 + (b.p3 - a.p3) * t),
        p25: round2(a.p25 + (b.p25 - a.p25) * t),
        p50: round2(a.p50 + (b.p50 - a.p50) * t),
        p75: round2(a.p75 + (b.p75 - a.p75) * t),
        p97: round2(a.p97 + (b.p97 - a.p97) * t),
      }
    }
  }

  return { p3: last.p3, p25: last.p25, p50: last.p50, p75: last.p75, p97: last.p97 }
}

export function getReferenceThresholdsAtAge(
  gender: ChildGender,
  metric: 'height' | 'weight' | 'bmi',
  ageMonths: number
): PercentileThresholds {
  const table =
    metric === 'height'
      ? HEIGHT_REFERENCE_KNOTS[gender]
      : metric === 'weight'
        ? WEIGHT_REFERENCE_KNOTS[gender]
        : BMI_REFERENCE_KNOTS[gender]
  return interpolateKnots(table, ageMonths)
}

export function classifyPercentileBand(
  value: number,
  ref: PercentileThresholds
): PercentileBand {
  if (value < ref.p3) return 'below_p3'
  if (value < ref.p25) return 'p3_p25'
  if (value < ref.p50) return 'p25_p50'
  if (value < ref.p75) return 'p50_p75'
  if (value <= ref.p97) return 'p75_p97'
  return 'above_p97'
}

export function estimateApproxPercentile(
  value: number,
  ref: PercentileThresholds
): number {
  if (value <= ref.p3) {
    const ratio = ref.p3 > 0 ? Math.max(0, value / ref.p3) : 0
    return Math.max(0.5, round1(0.5 + Math.pow(ratio, 4) * 2.5))
  }
  if (value < ref.p25) {
    const span = Math.max(0.01, ref.p25 - ref.p3)
    return round1(3 + ((value - ref.p3) / span) * 22)
  }
  if (value < ref.p50) {
    const span = Math.max(0.01, ref.p50 - ref.p25)
    return round1(25 + ((value - ref.p25) / span) * 25)
  }
  if (value < ref.p75) {
    const span = Math.max(0.01, ref.p75 - ref.p50)
    return round1(50 + ((value - ref.p50) / span) * 25)
  }
  if (value <= ref.p97) {
    const span = Math.max(0.01, ref.p97 - ref.p75)
    return round1(75 + ((value - ref.p75) / span) * 22)
  }
  const extraSpan = Math.max(0.5, ref.p97 - ref.p75)
  const excess = Math.min(1, (value - ref.p97) / extraSpan)
  return Math.min(99.5, round1(97 + excess * 2.5))
}

function interpolateValueAtApproxPercentile(
  percentile: number,
  ref: PercentileThresholds
): number {
  const p = Math.max(1, Math.min(99, percentile))
  if (p < 3) {
    const t = p / 3
    return ref.p3 * (0.94 + 0.06 * t)
  }
  if (p < 25) {
    return ref.p3 + ((p - 3) / 22) * (ref.p25 - ref.p3)
  }
  if (p < 50) {
    return ref.p25 + ((p - 25) / 25) * (ref.p50 - ref.p25)
  }
  if (p < 75) {
    return ref.p50 + ((p - 50) / 25) * (ref.p75 - ref.p50)
  }
  if (p <= 97) {
    return ref.p75 + ((p - 75) / 22) * (ref.p97 - ref.p75)
  }
  const slope = (ref.p97 - ref.p75) / 22
  return ref.p97 + (p - 97) * slope
}

function getHeightStatus(band: PercentileBand): HeightAssessmentStatus {
  switch (band) {
    case 'below_p3':
      return 'short'
    case 'p3_p25':
      return 'normal_low'
    case 'p25_p50':
    case 'p50_p75':
      return 'normal'
    case 'p75_p97':
      return 'normal_high'
    case 'above_p97':
      return 'tall'
  }
}

function getBmiStatus(
  band: PercentileBand,
  approxPercentile: number
): BmiAssessmentStatus {
  if (band === 'below_p3') return 'underweight'
  if (band === 'p3_p25') return 'normal_lean'
  if (band === 'p25_p50' || band === 'p50_p75') return 'normal'
  if (band === 'above_p97') return 'obese'
  // P75–P97: >= P85 triggers overweight tendency prompt; P75–P85 stays mildly high/normal-upper
  return approxPercentile >= 85 ? 'overweight' : 'normal'
}

function computeOneYearProjection(
  gender: ChildGender,
  ageMonths: number,
  heightCm: number,
  weightKg: number,
  heightPercentile: number,
  weightPercentile: number,
  sortedHistory: GrowthMeasuredPoint[]
): OneYearProjection {
  const targetAgeMonths = Math.min(MAX_REFERENCE_AGE_MONTHS, round1(ageMonths + 12))
  const projectionSpanMonths = Math.max(0, round1(targetAgeMonths - ageMonths))
  const cappedAtAdultEdge = ageMonths + 12 > MAX_REFERENCE_AGE_MONTHS

  const currentHRef = getReferenceThresholdsAtAge(gender, 'height', ageMonths)
  const targetHRef = getReferenceThresholdsAtAge(gender, 'height', targetAgeMonths)
  const currentWRef = getReferenceThresholdsAtAge(gender, 'weight', ageMonths)
  const targetWRef = getReferenceThresholdsAtAge(gender, 'weight', targetAgeMonths)

  const channelTargetHeight = interpolateValueAtApproxPercentile(
    heightPercentile,
    targetHRef
  )
  const channelHeightGain = Math.max(0, channelTargetHeight - heightCm)
  const medianHeightGain = Math.max(0, targetHRef.p50 - currentHRef.p50)

  const channelTargetWeight = interpolateValueAtApproxPercentile(
    weightPercentile,
    targetWRef
  )
  const channelWeightGain = Math.max(0, channelTargetWeight - weightKg)
  const medianWeightGain = Math.max(0, targetWRef.p50 - currentWRef.p50)

  let observedAnnualHeightVelocityCm: number | null = null
  let observedAnnualWeightVelocityKg: number | null = null
  let heightMethod: 'velocity_blended' | 'percentile_channel' = 'percentile_channel'
  let weightMethod: 'velocity_blended' | 'percentile_channel' = 'percentile_channel'

  // Use earliest usable historical point (>= 0.9 month span) for stable annualized velocity
  if (sortedHistory.length > 0) {
    const earliest = sortedHistory[0]
    const monthsSpan = ageMonths - earliest.ageMonths
    if (monthsSpan >= 0.9) {
      const factor = 12 / monthsSpan
      observedAnnualHeightVelocityCm = round1((heightCm - earliest.heightCm) * factor)
      observedAnnualWeightVelocityKg = round1((weightKg - earliest.weightKg) * factor)
    }
  }

  let expectedHeightGain = channelHeightGain
  if (observedAnnualHeightVelocityCm !== null && projectionSpanMonths > 0) {
    heightMethod = 'velocity_blended'
    // Blend observed velocity with reference channel gain (more weight to observed when span >= 6m)
    const earliest = sortedHistory[0]
    const spanMonths = ageMonths - earliest.ageMonths
    const obsWeight = Math.min(0.65, Math.max(0.25, spanMonths / 12))
    const clampedObsH = Math.max(0, Math.min(medianHeightGain * 1.8 + 4, observedAnnualHeightVelocityCm))
    const scaledObsGain = (clampedObsH * projectionSpanMonths) / 12
    expectedHeightGain = obsWeight * scaledObsGain + (1 - obsWeight) * channelHeightGain
  }

  let expectedWeightGain = channelWeightGain
  if (observedAnnualWeightVelocityKg !== null && projectionSpanMonths > 0) {
    weightMethod = 'velocity_blended'
    const earliest = sortedHistory[0]
    const spanMonths = ageMonths - earliest.ageMonths
    const obsWeight = Math.min(0.6, Math.max(0.2, spanMonths / 12))
    const clampedObsW = Math.max(
      -2,
      Math.min(Math.max(4, medianWeightGain * 2.2), observedAnnualWeightVelocityKg)
    )
    const scaledObsGain = (clampedObsW * projectionSpanMonths) / 12
    expectedWeightGain = obsWeight * scaledObsGain + (1 - obsWeight) * channelWeightGain
  }

  const heightMargin = Math.max(0.5, expectedHeightGain * 0.18 + 0.5)
  const weightMargin = Math.max(0.3, Math.abs(expectedWeightGain) * 0.22 + 0.35)

  const projectedHeightExpectedCm = round1(heightCm + expectedHeightGain)
  const projectedHeightMinCm = round1(
    Math.max(heightCm, projectedHeightExpectedCm - heightMargin)
  )
  const projectedHeightMaxCm = round1(projectedHeightExpectedCm + heightMargin)

  const projectedWeightExpectedCmRaw = weightKg + expectedWeightGain
  const projectedWeightExpectedKg = round1(
    Math.max(MIN_WEIGHT_KG, projectedWeightExpectedCmRaw)
  )
  const projectedWeightMinKg = round1(
    Math.max(MIN_WEIGHT_KG, projectedWeightExpectedKg - weightMargin)
  )
  const projectedWeightMaxKg = round1(projectedWeightExpectedKg + weightMargin)

  return {
    targetAgeMonths,
    projectionSpanMonths,
    cappedAtAdultEdge,
    heightMethod,
    weightMethod,
    observedAnnualHeightVelocityCm,
    observedAnnualWeightVelocityKg,
    referenceAnnualHeightGainCm: round1(medianHeightGain),
    referenceAnnualWeightGainKg: round1(medianWeightGain),
    projectedHeightMinCm,
    projectedHeightExpectedCm,
    projectedHeightMaxCm,
    projectedWeightMinKg,
    projectedWeightExpectedKg,
    projectedWeightMaxKg,
  }
}

function buildReferenceCurve(
  gender: ChildGender,
  minAgeMonths: number,
  maxAgeMonths: number
): GrowthCurveReferencePoint[] {
  const start = Math.max(0, Math.floor(minAgeMonths))
  const end = Math.min(MAX_REFERENCE_AGE_MONTHS, Math.ceil(maxAgeMonths))
  const span = Math.max(1, end - start)
  const step = span <= 18 ? 1 : span <= 48 ? 2 : span <= 96 ? 4 : 6

  const ages = new Set<number>()
  ages.add(start)
  for (let a = start; a <= end; a += step) {
    ages.add(a)
  }
  ages.add(end)

  return Array.from(ages)
    .sort((a, b) => a - b)
    .map(ageMonths => ({
      ageMonths,
      height: getReferenceThresholdsAtAge(gender, 'height', ageMonths),
      weight: getReferenceThresholdsAtAge(gender, 'weight', ageMonths),
      bmi: getReferenceThresholdsAtAge(gender, 'bmi', ageMonths),
    }))
}

export function parseAndAssessChildGrowth(
  raw: ChildGrowthRawInput
): ChildGrowthAssessmentResult {
  if (raw.gender !== 'male' && raw.gender !== 'female') {
    return { ok: false, error: 'invalid_gender' }
  }
  const gender: ChildGender = raw.gender

  const ageNum = parseStrictFiniteNumber(raw.ageValue)
  if (ageNum === null) {
    return { ok: false, error: 'invalid_age' }
  }
  const ageMonths =
    raw.ageMode === 'months' ? round1(ageNum) : round1(ageNum * 12)
  if (ageMonths < MIN_AGE_MONTHS || ageMonths > MAX_AGE_MONTHS) {
    return { ok: false, error: 'invalid_age' }
  }

  const heightCm = parseStrictFiniteNumber(raw.heightCm)
  if (heightCm === null || heightCm < MIN_HEIGHT_CM || heightCm > MAX_HEIGHT_CM) {
    return { ok: false, error: 'invalid_height' }
  }

  const weightKg = parseStrictFiniteNumber(raw.weightKg)
  if (weightKg === null || weightKg < MIN_WEIGHT_KG || weightKg > MAX_WEIGHT_KG) {
    return { ok: false, error: 'invalid_weight' }
  }

  const currentDateObj = parseLocalDate(raw.currentDate)
  if (!currentDateObj) {
    return { ok: false, error: 'invalid_current_date' }
  }

  if (raw.history.length > MAX_HISTORY_RECORDS) {
    return { ok: false, error: 'too_many_history_records' }
  }

  const seenDates = new Set<string>([raw.currentDate.trim()])
  const parsedHistory: GrowthMeasuredPoint[] = []

  for (const item of raw.history) {
    const dStr = item.date.trim()
    const dObj = parseLocalDate(dStr)
    if (!dObj) {
      return { ok: false, error: 'invalid_history_date', errorRecordId: item.id }
    }
    const diffDays =
      (currentDateObj.getTime() - dObj.getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays <= 0) {
      return {
        ok: false,
        error: 'history_date_not_before_current',
        errorRecordId: item.id,
      }
    }
    if (seenDates.has(dStr)) {
      return { ok: false, error: 'duplicate_history_date', errorRecordId: item.id }
    }
    seenDates.add(dStr)

    const histAgeMonths = round1(ageMonths - diffDays / AVG_DAYS_PER_MONTH)
    if (histAgeMonths < 0) {
      return {
        ok: false,
        error: 'history_age_before_birth',
        errorRecordId: item.id,
      }
    }

    const histH = parseStrictFiniteNumber(item.heightCm)
    if (histH === null || histH < MIN_HEIGHT_CM || histH > MAX_HEIGHT_CM) {
      return {
        ok: false,
        error: 'invalid_history_height',
        errorRecordId: item.id,
      }
    }

    const histW = parseStrictFiniteNumber(item.weightKg)
    if (histW === null || histW < MIN_WEIGHT_KG || histW > MAX_WEIGHT_KG) {
      return {
        ok: false,
        error: 'invalid_history_weight',
        errorRecordId: item.id,
      }
    }

    parsedHistory.push({
      id: item.id,
      date: dStr,
      ageMonths: histAgeMonths,
      heightCm: round1(histH),
      weightKg: round1(histW),
      bmi: calculateBmi(histW, histH),
      isCurrent: false,
    })
  }

  parsedHistory.sort((a, b) => a.ageMonths - b.ageMonths)

  const currentBmi = calculateBmi(weightKg, heightCm)
  const heightRef = getReferenceThresholdsAtAge(gender, 'height', ageMonths)
  const weightRef = getReferenceThresholdsAtAge(gender, 'weight', ageMonths)
  const bmiRef = getReferenceThresholdsAtAge(gender, 'bmi', ageMonths)

  const heightBand = classifyPercentileBand(heightCm, heightRef)
  const weightBand = classifyPercentileBand(weightKg, weightRef)
  const bmiBand = classifyPercentileBand(currentBmi, bmiRef)

  const heightApproxPercentile = estimateApproxPercentile(heightCm, heightRef)
  const weightApproxPercentile = estimateApproxPercentile(weightKg, weightRef)
  const bmiApproxPercentile = estimateApproxPercentile(currentBmi, bmiRef)

  const heightStatus = getHeightStatus(heightBand)
  const bmiStatus = getBmiStatus(bmiBand, bmiApproxPercentile)

  const oneYearProjection = computeOneYearProjection(
    gender,
    ageMonths,
    round1(heightCm),
    round1(weightKg),
    heightApproxPercentile,
    weightApproxPercentile,
    parsedHistory
  )

  const consultReasons: ConsultReasonCode[] = []
  if (heightStatus === 'short') consultReasons.push('height_below_p3')
  if (heightStatus === 'tall') consultReasons.push('height_above_p97')
  if (bmiStatus === 'underweight') consultReasons.push('bmi_below_p3')
  if (bmiStatus === 'obese') consultReasons.push('bmi_above_p97')
  if (bmiStatus === 'overweight') consultReasons.push('bmi_overweight_p75_p97')
  if (
    oneYearProjection.observedAnnualHeightVelocityCm !== null &&
    ageMonths >= 24 &&
    ageMonths <= 156 &&
    oneYearProjection.observedAnnualHeightVelocityCm <
      Math.max(3.5, oneYearProjection.referenceAnnualHeightGainCm * 0.55)
  ) {
    consultReasons.push('slow_height_velocity')
  }

  const heightAbnormal = heightStatus === 'short' || heightStatus === 'tall'
  const bmiAbnormal =
    bmiStatus === 'underweight' ||
    bmiStatus === 'overweight' ||
    bmiStatus === 'obese'

  let overallConclusion: OverallGrowthConclusion = 'normal'
  if (heightAbnormal && bmiAbnormal) {
    overallConclusion = 'mixed_alert'
  } else if (heightStatus === 'short') {
    overallConclusion = 'short_alert'
  } else if (heightStatus === 'tall') {
    overallConclusion = 'tall_note'
  } else if (bmiStatus === 'underweight') {
    overallConclusion = 'underweight_alert'
  } else if (bmiStatus === 'overweight' || bmiStatus === 'obese') {
    overallConclusion = 'overweight_alert'
  }

  const currentPoint: GrowthMeasuredPoint = {
    id: 'current',
    date: raw.currentDate.trim(),
    ageMonths,
    heightCm: round1(heightCm),
    weightKg: round1(weightKg),
    bmi: currentBmi,
    isCurrent: true,
  }

  // Zero historical records -> measuredPoints contains ONLY the current point.
  const measuredPoints: GrowthMeasuredPoint[] = [...parsedHistory, currentPoint]

  const minMeasuredAge = measuredPoints[0].ageMonths
  const defaultSpanBefore = ageMonths <= 24 ? 6 : 12
  const chartMinAgeMonths = Math.max(
    0,
    Math.floor(Math.min(minMeasuredAge - 1, ageMonths - defaultSpanBefore))
  )
  const chartMaxAgeMonths = Math.min(
    MAX_REFERENCE_AGE_MONTHS,
    Math.ceil(Math.max(ageMonths + 12, chartMinAgeMonths + 12))
  )

  const referenceCurve = buildReferenceCurve(
    gender,
    chartMinAgeMonths,
    chartMaxAgeMonths
  )

  return {
    ok: true,
    data: {
      gender,
      ageMonths,
      ageYearsDisplay: round1(ageMonths / 12),
      currentDate: raw.currentDate.trim(),
      heightCm: round1(heightCm),
      weightKg: round1(weightKg),
      bmi: currentBmi,
      heightRef,
      weightRef,
      bmiRef,
      heightBand,
      weightBand,
      bmiBand,
      heightApproxPercentile,
      weightApproxPercentile,
      bmiApproxPercentile,
      heightStatus,
      bmiStatus,
      overallConclusion,
      needsPediatricConsult: consultReasons.length > 0,
      consultReasons,
      measuredPoints,
      referenceCurve,
      chartMinAgeMonths,
      chartMaxAgeMonths,
      oneYearProjection,
    },
  }
}
