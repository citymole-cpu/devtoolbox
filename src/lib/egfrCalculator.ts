export type EgfrSex = 'male' | 'female'
export type CreatinineUnit = 'mg_dl' | 'umol_l'
export type CkdStage = 'G1' | 'G2' | 'G3a' | 'G3b' | 'G4' | 'G5'

export type EgfrErrorCode =
  | 'invalid_sex'
  | 'invalid_unit'
  | 'empty_creatinine'
  | 'invalid_creatinine'
  | 'creatinine_out_of_range'
  | 'empty_age'
  | 'invalid_age'
  | 'age_out_of_range'

/** Exact conversion factor: 1 mg/dL = 88.4 µmol/L */
export const CREATININE_UMOL_PER_MG_DL = 88.4

export const MIN_CREATININE_MG_DL = 0.1
export const MAX_CREATININE_MG_DL = 30
export const MIN_CREATININE_UMOL_L = 8.84
export const MAX_CREATININE_UMOL_L = 2652

export const MIN_EGFR_AGE = 18
export const MAX_EGFR_AGE = 120

export interface CkdStageInfo {
  stage: CkdStage
  minInclusive: number
  maxExclusive: number | null
  rangeLabel: string
}

export const CKD_STAGES: readonly CkdStageInfo[] = [
  { stage: 'G1', minInclusive: 90, maxExclusive: null, rangeLabel: '≥ 90' },
  { stage: 'G2', minInclusive: 60, maxExclusive: 90, rangeLabel: '60 – 89' },
  { stage: 'G3a', minInclusive: 45, maxExclusive: 60, rangeLabel: '45 – 59' },
  { stage: 'G3b', minInclusive: 30, maxExclusive: 45, rangeLabel: '30 – 44' },
  { stage: 'G4', minInclusive: 15, maxExclusive: 30, rangeLabel: '15 – 29' },
  { stage: 'G5', minInclusive: 0, maxExclusive: 15, rangeLabel: '< 15' },
] as const

export interface EgfrInput {
  sex: EgfrSex
  ageYears: number
  creatinine: number
  unit: CreatinineUnit
}

export interface EgfrRawInput {
  sex: string
  ageYears: string
  creatinine: string
  unit: string
}

export interface EgfrFormulaParameters {
  kappa: number
  alpha: number
  sexFactor: number
  ageFactor: number
  scrOverKappa: number
}

export interface EgfrAgePreviewPoint {
  ageYears: number
  egfr: number
  stage: CkdStage
}

export interface EgfrData {
  sex: EgfrSex
  ageYears: number
  unit: CreatinineUnit
  creatinineMgDl: number
  creatinineUmolL: number
  rawEgfr: number
  egfr: number
  egfrRoundedInt: number
  stage: CkdStage
  stageInfo: CkdStageInfo
  formula: EgfrFormulaParameters
  ageSensitivity: readonly EgfrAgePreviewPoint[]
}

export type EgfrResult =
  | { ok: true; data: EgfrData }
  | { ok: false; error: EgfrErrorCode }

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function convertCreatinine(
  value: number,
  from: CreatinineUnit,
  to: CreatinineUnit
): number {
  if (from === to) return value
  return from === 'mg_dl'
    ? value * CREATININE_UMOL_PER_MG_DL
    : value / CREATININE_UMOL_PER_MG_DL
}

export function classifyCkdStage(egfr: number): CkdStage {
  if (egfr >= 90) return 'G1'
  if (egfr >= 60) return 'G2'
  if (egfr >= 45) return 'G3a'
  if (egfr >= 30) return 'G3b'
  if (egfr >= 15) return 'G4'
  return 'G5'
}

export function getCkdStageInfo(stage: CkdStage): CkdStageInfo {
  return CKD_STAGES.find(s => s.stage === stage) ?? CKD_STAGES[0]
}

/**
 * Compute 2021 CKD-EPI (race-free) eGFR from serum creatinine (mg/dL), age (years), and sex.
 *
 * Formula (Inker et al., NEJM 2021):
 *   eGFR = 142 * min(Scr/κ, 1)^α * max(Scr/κ, 1)^(-1.200) * 0.9938^Age * (1.012 if female else 1.0)
 *   - Female: κ = 0.7, α = -0.241, sexFactor = 1.012
 *   - Male:   κ = 0.9, α = -0.302, sexFactor = 1.0
 */
export function computeCkdEpi2021Raw(
  scrMgDl: number,
  ageYears: number,
  sex: EgfrSex
): { rawEgfr: number; formula: EgfrFormulaParameters } {
  const kappa = sex === 'female' ? 0.7 : 0.9
  const alpha = sex === 'female' ? -0.241 : -0.302
  const sexFactor = sex === 'female' ? 1.012 : 1.0
  const ageFactor = Math.pow(0.9938, ageYears)
  const scrOverKappa = scrMgDl / kappa

  const minTerm = Math.pow(Math.min(scrOverKappa, 1), alpha)
  const maxTerm = Math.pow(Math.max(scrOverKappa, 1), -1.2)
  const rawEgfr = 142 * minTerm * maxTerm * ageFactor * sexFactor

  return {
    rawEgfr,
    formula: {
      kappa,
      alpha,
      sexFactor,
      ageFactor: roundTo(ageFactor, 6),
      scrOverKappa: roundTo(scrOverKappa, 4),
    },
  }
}

export function calculateEgfr(input: EgfrInput): EgfrResult {
  if (input.sex !== 'male' && input.sex !== 'female') {
    return { ok: false, error: 'invalid_sex' }
  }
  if (input.unit !== 'mg_dl' && input.unit !== 'umol_l') {
    return { ok: false, error: 'invalid_unit' }
  }
  if (!Number.isFinite(input.creatinine)) {
    return { ok: false, error: 'invalid_creatinine' }
  }
  if (!Number.isFinite(input.ageYears)) {
    return { ok: false, error: 'invalid_age' }
  }
  if (input.ageYears < MIN_EGFR_AGE || input.ageYears > MAX_EGFR_AGE) {
    return { ok: false, error: 'age_out_of_range' }
  }

  const scrMgDlRaw =
    input.unit === 'mg_dl'
      ? input.creatinine
      : convertCreatinine(input.creatinine, 'umol_l', 'mg_dl')

  if (
    scrMgDlRaw <= 0 ||
    scrMgDlRaw < MIN_CREATININE_MG_DL - 1e-9 ||
    scrMgDlRaw > MAX_CREATININE_MG_DL + 1e-9
  ) {
    return { ok: false, error: 'creatinine_out_of_range' }
  }

  const scrUmolLRaw =
    input.unit === 'umol_l'
      ? input.creatinine
      : convertCreatinine(input.creatinine, 'mg_dl', 'umol_l')

  const { rawEgfr, formula } = computeCkdEpi2021Raw(
    scrMgDlRaw,
    input.ageYears,
    input.sex
  )
  const egfr = roundTo(rawEgfr, 1)
  const egfrRoundedInt = Math.round(rawEgfr)
  const stage = classifyCkdStage(egfr)
  const stageInfo = getCkdStageInfo(stage)

  const previewAges = [25, 40, 55, 70, 85]
  const ageSensitivity: EgfrAgePreviewPoint[] = previewAges.map(age => {
    const { rawEgfr: ageRaw } = computeCkdEpi2021Raw(scrMgDlRaw, age, input.sex)
    const rounded = roundTo(ageRaw, 1)
    return {
      ageYears: age,
      egfr: rounded,
      stage: classifyCkdStage(rounded),
    }
  })

  return {
    ok: true,
    data: {
      sex: input.sex,
      ageYears: roundTo(input.ageYears, 1),
      unit: input.unit,
      creatinineMgDl: roundTo(scrMgDlRaw, 2),
      creatinineUmolL: roundTo(scrUmolLRaw, 1),
      rawEgfr,
      egfr,
      egfrRoundedInt,
      stage,
      stageInfo,
      formula,
      ageSensitivity,
    },
  }
}

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : Number.NaN
}

export function parseAndCalculateEgfr(raw: EgfrRawInput): EgfrResult {
  if (raw.sex !== 'male' && raw.sex !== 'female') {
    return { ok: false, error: 'invalid_sex' }
  }
  if (raw.unit !== 'mg_dl' && raw.unit !== 'umol_l') {
    return { ok: false, error: 'invalid_unit' }
  }

  const crTrimmed = raw.creatinine.trim()
  if (!crTrimmed) {
    return { ok: false, error: 'empty_creatinine' }
  }
  const crNum = parseStrictNumber(crTrimmed)
  if (crNum === null || !Number.isFinite(crNum)) {
    return { ok: false, error: 'invalid_creatinine' }
  }

  const ageTrimmed = raw.ageYears.trim()
  if (!ageTrimmed) {
    return { ok: false, error: 'empty_age' }
  }
  const ageNum = parseStrictNumber(ageTrimmed)
  if (ageNum === null || !Number.isFinite(ageNum)) {
    return { ok: false, error: 'invalid_age' }
  }

  return calculateEgfr({
    sex: raw.sex,
    ageYears: ageNum,
    creatinine: crNum,
    unit: raw.unit,
  })
}
