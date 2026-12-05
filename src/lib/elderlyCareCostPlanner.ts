export type AgeGroup = '60-69' | '70-79' | '80+'
export type LivingMode = 'with_children' | 'alone' | 'live_in_nanny' | 'nursing_home'
export type CityTier = 'tier1' | 'new_tier1' | 'tier2_3' | 'county'
export type CareMode = 'self_care' | 'home_caregiver' | 'live_in_nanny' | 'nursing_home'
export type SplitMode = 'equal' | 'by_income' | 'custom'
export type ChildTimeLevel = 'high' | 'medium' | 'low' | 'lowest'

export const MAX_PARENT_COUNT = 4
export const MAX_CHILD_COUNT = 6
export const MAX_MONTHLY_COST = 500_000
export const MAX_RENOVATION_COST = 1_000_000
export const MAX_CHILD_INCOME = 10_000_000
export const MAX_MEDICAL_INFLATION_PCT = 30
export const PROJECTION_YEARS = 5

export const AGE_GROUP_ORDER: AgeGroup[] = ['60-69', '70-79', '80+']
export const LIVING_MODE_ORDER: LivingMode[] = [
  'with_children',
  'alone',
  'live_in_nanny',
  'nursing_home',
]
export const CITY_TIER_ORDER: CityTier[] = ['tier1', 'new_tier1', 'tier2_3', 'county']
export const CARE_MODE_ORDER: CareMode[] = [
  'self_care',
  'home_caregiver',
  'live_in_nanny',
  'nursing_home',
]
export const SPLIT_MODE_ORDER: SplitMode[] = ['equal', 'by_income', 'custom']

export interface CityTierMeta {
  key: CityTier
  monthlyLivingPerParent: number
  monthlyHousingExtraAlone: number
  monthlyMedicalPerParent: number
  homeCaregiverMonthlyFee: number
  liveInNannyMonthlyFee: number
  nursingHomeMonthlyFeePerParent: number
}

export const CITY_TIER_META: Record<CityTier, CityTierMeta> = {
  tier1: {
    key: 'tier1',
    monthlyLivingPerParent: 2500,
    monthlyHousingExtraAlone: 800,
    monthlyMedicalPerParent: 900,
    homeCaregiverMonthlyFee: 4500,
    liveInNannyMonthlyFee: 7500,
    nursingHomeMonthlyFeePerParent: 7000,
  },
  new_tier1: {
    key: 'new_tier1',
    monthlyLivingPerParent: 1800,
    monthlyHousingExtraAlone: 500,
    monthlyMedicalPerParent: 700,
    homeCaregiverMonthlyFee: 3500,
    liveInNannyMonthlyFee: 5800,
    nursingHomeMonthlyFeePerParent: 5000,
  },
  tier2_3: {
    key: 'tier2_3',
    monthlyLivingPerParent: 1400,
    monthlyHousingExtraAlone: 350,
    monthlyMedicalPerParent: 600,
    homeCaregiverMonthlyFee: 2800,
    liveInNannyMonthlyFee: 4500,
    nursingHomeMonthlyFeePerParent: 3800,
  },
  county: {
    key: 'county',
    monthlyLivingPerParent: 1000,
    monthlyHousingExtraAlone: 200,
    monthlyMedicalPerParent: 450,
    homeCaregiverMonthlyFee: 2000,
    liveInNannyMonthlyFee: 3200,
    nursingHomeMonthlyFeePerParent: 2600,
  },
}

export interface AgeGroupMeta {
  key: AgeGroup
  reserveMonths: number
  baseHospitalReservePerParent: number
  defaultMedicalInflationPct: number
}

export const AGE_GROUP_META: Record<AgeGroup, AgeGroupMeta> = {
  '60-69': {
    key: '60-69',
    reserveMonths: 6,
    baseHospitalReservePerParent: 10_000,
    defaultMedicalInflationPct: 5,
  },
  '70-79': {
    key: '70-79',
    reserveMonths: 9,
    baseHospitalReservePerParent: 15_000,
    defaultMedicalInflationPct: 6,
  },
  '80+': {
    key: '80+',
    reserveMonths: 12,
    baseHospitalReservePerParent: 25_000,
    defaultMedicalInflationPct: 8,
  },
}

export const CARE_MODE_TIME_LEVEL: Record<CareMode, ChildTimeLevel> = {
  self_care: 'high',
  home_caregiver: 'medium',
  live_in_nanny: 'low',
  nursing_home: 'lowest',
}

export interface ElderlyCareRawInput {
  parentCount: string
  ageGroup: AgeGroup
  livingMode: LivingMode
  cityTier: CityTier
  monthlyLivingPerParent: string
  monthlyHousingExtra: string
  monthlyMedicalPerParent: string
  medicalReimbursementPct: string
  careMode: CareMode
  homeCaregiverMonthlyFee: string
  liveInNannyMonthlyFee: string
  nursingHomeMonthlyFeePerParent: string
  parentsMonthlyPension: string
  needsRenovation: boolean
  renovationCost: string
  medicalInflationPct: string
  childCount: string
  splitMode: SplitMode
  childIncomes: string[]
  childCustomPcts: string[]
}

export type ElderlyCareErrorCode =
  | 'empty_parent_count'
  | 'invalid_parent_count'
  | 'parent_count_out_of_range'
  | 'empty_monthly_living'
  | 'invalid_monthly_living'
  | 'monthly_living_out_of_range'
  | 'invalid_housing_extra'
  | 'housing_extra_out_of_range'
  | 'empty_monthly_medical'
  | 'invalid_monthly_medical'
  | 'monthly_medical_out_of_range'
  | 'empty_reimbursement_pct'
  | 'invalid_reimbursement_pct'
  | 'reimbursement_pct_out_of_range'
  | 'empty_caregiver_fee'
  | 'invalid_caregiver_fee'
  | 'caregiver_fee_out_of_range'
  | 'empty_nanny_fee'
  | 'invalid_nanny_fee'
  | 'nanny_fee_out_of_range'
  | 'empty_nursing_home_fee'
  | 'invalid_nursing_home_fee'
  | 'nursing_home_fee_out_of_range'
  | 'empty_pension'
  | 'invalid_pension'
  | 'pension_out_of_range'
  | 'empty_renovation_cost'
  | 'invalid_renovation_cost'
  | 'renovation_cost_out_of_range'
  | 'empty_medical_inflation'
  | 'invalid_medical_inflation'
  | 'medical_inflation_out_of_range'
  | 'empty_child_count'
  | 'invalid_child_count'
  | 'child_count_out_of_range'
  | 'empty_child_income'
  | 'invalid_child_income'
  | 'child_income_out_of_range'
  | 'child_income_sum_zero'
  | 'empty_child_pct'
  | 'invalid_child_pct'
  | 'child_pct_out_of_range'
  | 'child_pct_sum_not_100'

export interface ElderlyCareError {
  code: ElderlyCareErrorCode
}

export interface ChildShareItem {
  index: number
  ratioPct: number
  incomeYuan: number | null
  annualYuan: number
  monthlyYuan: number
}

export interface CareModeComparisonRow {
  mode: CareMode
  monthlyCareYuan: number
  annualCareYuan: number
  annualTotalCostYuan: number
  monthlyTotalCostYuan: number
  annualNetChildrenBurdenYuan: number
  monthlyNetChildrenBurdenYuan: number
  perChildAnnualAvgYuan: number
  childTimeLevel: ChildTimeLevel
  isCurrent: boolean
  isLowestCost: boolean
}

export interface YearlyProjectionPoint {
  year: number
  medicalInflationFactor: number
  annualMedicalOutOfPocketYuan: number
  annualTotalCostYuan: number
  annualNetChildrenBurdenYuan: number
  cumulativeTotalCostYuan: number
  cumulativeNetChildrenBurdenYuan: number
}

export interface ElderlyCareResult {
  parentCount: number
  ageGroup: AgeGroup
  livingMode: LivingMode
  cityTier: CityTier
  careMode: CareMode
  childCount: number
  splitMode: SplitMode

  monthlyLivingPerParentYuan: number
  monthlyHousingExtraYuan: number
  monthlyMedicalPerParentYuan: number
  medicalReimbursementPct: number
  medicalInflationPct: number

  annualLivingYuan: number
  annualHousingYuan: number
  annualMedicalGrossYuan: number
  annualMedicalReimbursedYuan: number
  annualMedicalOutOfPocketYuan: number
  monthlyCareFeeYuan: number
  annualCareYuan: number

  needsRenovation: boolean
  oneTimeRenovationYuan: number
  annualRenovationAmortizedYuan: number

  annualTotalCostYuan: number
  monthlyTotalCostYuan: number
  firstYearCashOutlayYuan: number

  parentsMonthlyPensionYuan: number
  annualPensionYuan: number
  annualPensionCoveredYuan: number
  annualNetChildrenBurdenYuan: number
  monthlyNetChildrenBurdenYuan: number
  annualPensionSurplusYuan: number
  isFullyCoveredByPension: boolean
  pensionCoveragePct: number

  childShares: ChildShareItem[]
  careModeComparison: CareModeComparisonRow[]
  fiveYearProjection: YearlyProjectionPoint[]
  fiveYearTotalCostSumYuan: number
  fiveYearNetChildrenSumYuan: number

  emergencyReserveMonths: number
  hospitalDepositBufferYuan: number
  emergencyMedicalReserveYuan: number
  emergencyReservePerChildYuan: number
}

export type ElderlyCareOutcome =
  | { ok: true; data: ElderlyCareResult }
  | { ok: false; errors: ElderlyCareError[] }

export interface ElderlyCareScenarioPreset {
  id: string
  raw: ElderlyCareRawInput
}

export const ELDERLY_CARE_SCENARIO_PRESETS: ElderlyCareScenarioPreset[] = [
  {
    id: 'alone_self_care',
    raw: {
      parentCount: '2',
      ageGroup: '60-69',
      livingMode: 'alone',
      cityTier: 'new_tier1',
      monthlyLivingPerParent: '1800',
      monthlyHousingExtra: '500',
      monthlyMedicalPerParent: '500',
      medicalReimbursementPct: '65',
      careMode: 'self_care',
      homeCaregiverMonthlyFee: '3500',
      liveInNannyMonthlyFee: '5800',
      nursingHomeMonthlyFeePerParent: '5000',
      parentsMonthlyPension: '3800',
      needsRenovation: false,
      renovationCost: '12000',
      medicalInflationPct: '5',
      childCount: '2',
      splitMode: 'equal',
      childIncomes: ['15000', '10000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['50', '50', '0', '0', '0', '0'],
    },
  },
  {
    id: 'home_caregiver_split',
    raw: {
      parentCount: '2',
      ageGroup: '70-79',
      livingMode: 'alone',
      cityTier: 'tier1',
      monthlyLivingPerParent: '2500',
      monthlyHousingExtra: '800',
      monthlyMedicalPerParent: '900',
      medicalReimbursementPct: '70',
      careMode: 'home_caregiver',
      homeCaregiverMonthlyFee: '4500',
      liveInNannyMonthlyFee: '7500',
      nursingHomeMonthlyFeePerParent: '7000',
      parentsMonthlyPension: '5500',
      needsRenovation: true,
      renovationCost: '15000',
      medicalInflationPct: '6',
      childCount: '2',
      splitMode: 'by_income',
      childIncomes: ['24000', '16000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['60', '40', '0', '0', '0', '0'],
    },
  },
  {
    id: 'live_in_nanny_80plus',
    raw: {
      parentCount: '2',
      ageGroup: '80+',
      livingMode: 'live_in_nanny',
      cityTier: 'new_tier1',
      monthlyLivingPerParent: '1800',
      monthlyHousingExtra: '400',
      monthlyMedicalPerParent: '1400',
      medicalReimbursementPct: '65',
      careMode: 'live_in_nanny',
      homeCaregiverMonthlyFee: '3500',
      liveInNannyMonthlyFee: '5800',
      nursingHomeMonthlyFeePerParent: '5000',
      parentsMonthlyPension: '4500',
      needsRenovation: true,
      renovationCost: '20000',
      medicalInflationPct: '8',
      childCount: '3',
      splitMode: 'by_income',
      childIncomes: ['18000', '12000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['45', '30', '25', '0', '0', '0'],
    },
  },
  {
    id: 'nursing_home_tier1',
    raw: {
      parentCount: '2',
      ageGroup: '80+',
      livingMode: 'nursing_home',
      cityTier: 'tier1',
      monthlyLivingPerParent: '1000',
      monthlyHousingExtra: '0',
      monthlyMedicalPerParent: '1500',
      medicalReimbursementPct: '70',
      careMode: 'nursing_home',
      homeCaregiverMonthlyFee: '4500',
      liveInNannyMonthlyFee: '7500',
      nursingHomeMonthlyFeePerParent: '7000',
      parentsMonthlyPension: '7000',
      needsRenovation: false,
      renovationCost: '0',
      medicalInflationPct: '8',
      childCount: '2',
      splitMode: 'equal',
      childIncomes: ['20000', '20000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['50', '50', '0', '0', '0', '0'],
    },
  },
  {
    id: 'pension_self_sufficient',
    raw: {
      parentCount: '1',
      ageGroup: '60-69',
      livingMode: 'alone',
      cityTier: 'tier2_3',
      monthlyLivingPerParent: '1400',
      monthlyHousingExtra: '350',
      monthlyMedicalPerParent: '500',
      medicalReimbursementPct: '70',
      careMode: 'self_care',
      homeCaregiverMonthlyFee: '2800',
      liveInNannyMonthlyFee: '4500',
      nursingHomeMonthlyFeePerParent: '3800',
      parentsMonthlyPension: '4500',
      needsRenovation: false,
      renovationCost: '0',
      medicalInflationPct: '5',
      childCount: '2',
      splitMode: 'equal',
      childIncomes: ['12000', '12000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['50', '50', '0', '0', '0', '0'],
    },
  },
]

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(
  raw: string,
  emptyCode: ElderlyCareErrorCode,
  invalidCode: ElderlyCareErrorCode,
  outOfRangeCode: ElderlyCareErrorCode,
  min: number,
  max: number,
  errors: ElderlyCareError[],
  allowEmptyAsZero = false
): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    if (allowEmptyAsZero) return 0
    errors.push({ code: emptyCode })
    return null
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    errors.push({ code: invalidCode })
    return null
  }
  if (num < min || num > max) {
    errors.push({ code: outOfRangeCode })
    return null
  }
  return num
}

function parsePositiveInt(
  raw: string,
  emptyCode: ElderlyCareErrorCode,
  invalidCode: ElderlyCareErrorCode,
  outOfRangeCode: ElderlyCareErrorCode,
  min: number,
  max: number,
  errors: ElderlyCareError[]
): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    errors.push({ code: emptyCode })
    return null
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    errors.push({ code: invalidCode })
    return null
  }
  if (num < min || num > max) {
    errors.push({ code: outOfRangeCode })
    return null
  }
  return num
}

/**
 * Largest-remainder allocation in cents so the sum of child shares
 * equals `totalYuan` exactly to 0.01 with no negative remainders.
 */
function allocateByRatiosCents(totalYuan: number, ratios: number[]): number[] {
  const n = ratios.length
  if (n === 0) return []
  const totalCents = Math.round(totalYuan * 100)
  if (totalCents <= 0) return new Array(n).fill(0)

  const exactCents = ratios.map(r => totalCents * r)
  const floored = exactCents.map(c => Math.floor(c + 1e-9))
  let remainder = totalCents - floored.reduce((acc, c) => acc + c, 0)

  const order = exactCents
    .map((c, idx) => ({ idx, frac: c - floored[idx] }))
    .sort((a, b) => b.frac - a.frac)

  for (let i = 0; i < order.length && remainder > 0; i += 1) {
    floored[order[i].idx] += 1
    remainder -= 1
  }

  return floored.map(c => c / 100)
}

function getCareMonthlyFee(
  mode: CareMode,
  parentCount: number,
  caregiverFee: number,
  nannyFee: number,
  nursingHomeFeePerParent: number
): number {
  switch (mode) {
    case 'self_care':
      return 0
    case 'home_caregiver':
      return caregiverFee
    case 'live_in_nanny':
      return nannyFee
    case 'nursing_home':
      return nursingHomeFeePerParent * parentCount
  }
}

export function calculateElderlyCareCost(
  raw: ElderlyCareRawInput
): ElderlyCareOutcome {
  const errors: ElderlyCareError[] = []

  const parentCount = parsePositiveInt(
    raw.parentCount,
    'empty_parent_count',
    'invalid_parent_count',
    'parent_count_out_of_range',
    1,
    MAX_PARENT_COUNT,
    errors
  )

  const monthlyLivingPerParent = parseFiniteNumber(
    raw.monthlyLivingPerParent,
    'empty_monthly_living',
    'invalid_monthly_living',
    'monthly_living_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const monthlyHousingExtra = parseFiniteNumber(
    raw.monthlyHousingExtra,
    'invalid_housing_extra',
    'invalid_housing_extra',
    'housing_extra_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors,
    true
  )

  const monthlyMedicalPerParent = parseFiniteNumber(
    raw.monthlyMedicalPerParent,
    'empty_monthly_medical',
    'invalid_monthly_medical',
    'monthly_medical_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const medicalReimbursementPct = parseFiniteNumber(
    raw.medicalReimbursementPct,
    'empty_reimbursement_pct',
    'invalid_reimbursement_pct',
    'reimbursement_pct_out_of_range',
    0,
    100,
    errors
  )

  const caregiverFee = parseFiniteNumber(
    raw.homeCaregiverMonthlyFee,
    'empty_caregiver_fee',
    'invalid_caregiver_fee',
    'caregiver_fee_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const nannyFee = parseFiniteNumber(
    raw.liveInNannyMonthlyFee,
    'empty_nanny_fee',
    'invalid_nanny_fee',
    'nanny_fee_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const nursingHomeFeePerParent = parseFiniteNumber(
    raw.nursingHomeMonthlyFeePerParent,
    'empty_nursing_home_fee',
    'invalid_nursing_home_fee',
    'nursing_home_fee_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const parentsMonthlyPension = parseFiniteNumber(
    raw.parentsMonthlyPension,
    'empty_pension',
    'invalid_pension',
    'pension_out_of_range',
    0,
    MAX_MONTHLY_COST,
    errors
  )

  const renovationCost = raw.needsRenovation
    ? parseFiniteNumber(
        raw.renovationCost,
        'empty_renovation_cost',
        'invalid_renovation_cost',
        'renovation_cost_out_of_range',
        0,
        MAX_RENOVATION_COST,
        errors
      )
    : 0

  const medicalInflationPct = parseFiniteNumber(
    raw.medicalInflationPct,
    'empty_medical_inflation',
    'invalid_medical_inflation',
    'medical_inflation_out_of_range',
    0,
    MAX_MEDICAL_INFLATION_PCT,
    errors
  )

  const childCount = parsePositiveInt(
    raw.childCount,
    'empty_child_count',
    'invalid_child_count',
    'child_count_out_of_range',
    1,
    MAX_CHILD_COUNT,
    errors
  )

  const parsedIncomes: number[] = []
  const parsedCustomPcts: number[] = []

  if (childCount !== null) {
    if (raw.splitMode === 'by_income') {
      for (let i = 0; i < childCount; i += 1) {
        const val = parseFiniteNumber(
          raw.childIncomes[i] ?? '',
          'empty_child_income',
          'invalid_child_income',
          'child_income_out_of_range',
          0,
          MAX_CHILD_INCOME,
          errors
        )
        if (val !== null) parsedIncomes.push(val)
      }
      if (parsedIncomes.length === childCount) {
        const sumIncome = parsedIncomes.reduce((acc, v) => acc + v, 0)
        if (sumIncome <= 0) {
          errors.push({ code: 'child_income_sum_zero' })
        }
      }
    } else if (raw.splitMode === 'custom') {
      for (let i = 0; i < childCount; i += 1) {
        const val = parseFiniteNumber(
          raw.childCustomPcts[i] ?? '',
          'empty_child_pct',
          'invalid_child_pct',
          'child_pct_out_of_range',
          0,
          100,
          errors
        )
        if (val !== null) parsedCustomPcts.push(val)
      }
      if (parsedCustomPcts.length === childCount) {
        const sumPct = parsedCustomPcts.reduce((acc, v) => acc + v, 0)
        if (Math.abs(sumPct - 100) > 0.05) {
          errors.push({ code: 'child_pct_sum_not_100' })
        }
      }
    }
  }

  if (
    errors.length > 0 ||
    parentCount === null ||
    monthlyLivingPerParent === null ||
    monthlyHousingExtra === null ||
    monthlyMedicalPerParent === null ||
    medicalReimbursementPct === null ||
    caregiverFee === null ||
    nannyFee === null ||
    nursingHomeFeePerParent === null ||
    parentsMonthlyPension === null ||
    renovationCost === null ||
    medicalInflationPct === null ||
    childCount === null
  ) {
    return { ok: false, errors }
  }

  const annualLivingYuan = round2(monthlyLivingPerParent * parentCount * 12)
  const annualHousingYuan = round2(monthlyHousingExtra * 12)
  const annualMedicalGrossYuan = round2(monthlyMedicalPerParent * parentCount * 12)
  const annualMedicalReimbursedYuan = round2(
    annualMedicalGrossYuan * (medicalReimbursementPct / 100)
  )
  const annualMedicalOutOfPocketYuan = round2(
    annualMedicalGrossYuan - annualMedicalReimbursedYuan
  )

  const monthlyCareFeeYuan = round2(
    getCareMonthlyFee(
      raw.careMode,
      parentCount,
      caregiverFee,
      nannyFee,
      nursingHomeFeePerParent
    )
  )
  const annualCareYuan = round2(monthlyCareFeeYuan * 12)

  const oneTimeRenovationYuan = raw.needsRenovation ? round2(renovationCost) : 0
  const annualRenovationAmortizedYuan = round2(oneTimeRenovationYuan / PROJECTION_YEARS)

  const baseNonMedicalAnnualYuan = round2(
    annualLivingYuan + annualHousingYuan + annualCareYuan + annualRenovationAmortizedYuan
  )
  const annualTotalCostYuan = round2(baseNonMedicalAnnualYuan + annualMedicalOutOfPocketYuan)
  const monthlyTotalCostYuan = round2(annualTotalCostYuan / 12)
  const firstYearCashOutlayYuan = round2(
    annualLivingYuan +
      annualHousingYuan +
      annualCareYuan +
      annualMedicalOutOfPocketYuan +
      oneTimeRenovationYuan
  )

  const annualPensionYuan = round2(parentsMonthlyPension * 12)
  const annualPensionCoveredYuan = round2(Math.min(annualTotalCostYuan, annualPensionYuan))
  const annualNetChildrenBurdenYuan = round2(Math.max(0, annualTotalCostYuan - annualPensionYuan))
  const monthlyNetChildrenBurdenYuan = round2(annualNetChildrenBurdenYuan / 12)
  const annualPensionSurplusYuan = round2(Math.max(0, annualPensionYuan - annualTotalCostYuan))
  const isFullyCoveredByPension = annualNetChildrenBurdenYuan === 0
  const pensionCoveragePct =
    annualTotalCostYuan > 0
      ? round2(Math.min(100, (annualPensionYuan / annualTotalCostYuan) * 100))
      : 100

  let ratios: number[] = []
  if (raw.splitMode === 'equal') {
    ratios = new Array(childCount).fill(1 / childCount)
  } else if (raw.splitMode === 'by_income') {
    const sumIncome = parsedIncomes.reduce((acc, v) => acc + v, 0)
    ratios = parsedIncomes.map(v => v / sumIncome)
  } else {
    const sumPct = parsedCustomPcts.reduce((acc, v) => acc + v, 0)
    ratios = parsedCustomPcts.map(v => v / sumPct)
  }

  const allocatedAnnual = allocateByRatiosCents(annualNetChildrenBurdenYuan, ratios)
  const childShares: ChildShareItem[] = ratios.map((ratio, idx) => ({
    index: idx + 1,
    ratioPct: round2(ratio * 100),
    incomeYuan: raw.splitMode === 'by_income' ? round2(parsedIncomes[idx]) : null,
    annualYuan: allocatedAnnual[idx],
    monthlyYuan: round2(allocatedAnnual[idx] / 12),
  }))

  const modeRowsRaw = CARE_MODE_ORDER.map(mode => {
    const mCare = round2(
      getCareMonthlyFee(
        mode,
        parentCount,
        caregiverFee,
        nannyFee,
        nursingHomeFeePerParent
      )
    )
    const aCare = round2(mCare * 12)
    const totalAnnual = round2(
      annualLivingYuan +
        annualHousingYuan +
        annualMedicalOutOfPocketYuan +
        aCare +
        annualRenovationAmortizedYuan
    )
    const netChildren = round2(Math.max(0, totalAnnual - annualPensionYuan))
    return {
      mode,
      monthlyCareYuan: mCare,
      annualCareYuan: aCare,
      annualTotalCostYuan: totalAnnual,
      monthlyTotalCostYuan: round2(totalAnnual / 12),
      annualNetChildrenBurdenYuan: netChildren,
      monthlyNetChildrenBurdenYuan: round2(netChildren / 12),
      perChildAnnualAvgYuan: round2(netChildren / childCount),
      childTimeLevel: CARE_MODE_TIME_LEVEL[mode],
      isCurrent: mode === raw.careMode,
    }
  })

  const lowestCostValue = Math.min(...modeRowsRaw.map(r => r.annualTotalCostYuan))
  const careModeComparison: CareModeComparisonRow[] = modeRowsRaw.map(row => ({
    ...row,
    isLowestCost: Math.abs(row.annualTotalCostYuan - lowestCostValue) < 0.01,
  }))

  const fiveYearProjection: YearlyProjectionPoint[] = []
  let cumulativeTotal = 0
  let cumulativeNet = 0
  for (let year = 1; year <= PROJECTION_YEARS; year += 1) {
    const factor = year === 1 ? 1 : Math.pow(1 + medicalInflationPct / 100, year - 1)
    const yearMed = round2(annualMedicalOutOfPocketYuan * factor)
    const yearTotal =
      year === 1 ? annualTotalCostYuan : round2(baseNonMedicalAnnualYuan + yearMed)
    const yearNet = round2(Math.max(0, yearTotal - annualPensionYuan))
    cumulativeTotal = round2(cumulativeTotal + yearTotal)
    cumulativeNet = round2(cumulativeNet + yearNet)
    fiveYearProjection.push({
      year,
      medicalInflationFactor: round2(factor),
      annualMedicalOutOfPocketYuan: yearMed,
      annualTotalCostYuan: yearTotal,
      annualNetChildrenBurdenYuan: yearNet,
      cumulativeTotalCostYuan: cumulativeTotal,
      cumulativeNetChildrenBurdenYuan: cumulativeNet,
    })
  }

  const ageMeta = AGE_GROUP_META[raw.ageGroup]
  const hospitalDepositBufferYuan = round2(
    parentCount * ageMeta.baseHospitalReservePerParent
  )
  const emergencyMedicalReserveYuan = round2(
    monthlyMedicalPerParent * parentCount * ageMeta.reserveMonths +
      hospitalDepositBufferYuan
  )
  const emergencyReservePerChildYuan = round2(emergencyMedicalReserveYuan / childCount)

  return {
    ok: true,
    data: {
      parentCount,
      ageGroup: raw.ageGroup,
      livingMode: raw.livingMode,
      cityTier: raw.cityTier,
      careMode: raw.careMode,
      childCount,
      splitMode: raw.splitMode,
      monthlyLivingPerParentYuan: round2(monthlyLivingPerParent),
      monthlyHousingExtraYuan: round2(monthlyHousingExtra),
      monthlyMedicalPerParentYuan: round2(monthlyMedicalPerParent),
      medicalReimbursementPct: round2(medicalReimbursementPct),
      medicalInflationPct: round2(medicalInflationPct),
      annualLivingYuan,
      annualHousingYuan,
      annualMedicalGrossYuan,
      annualMedicalReimbursedYuan,
      annualMedicalOutOfPocketYuan,
      monthlyCareFeeYuan,
      annualCareYuan,
      needsRenovation: raw.needsRenovation,
      oneTimeRenovationYuan,
      annualRenovationAmortizedYuan,
      annualTotalCostYuan,
      monthlyTotalCostYuan,
      firstYearCashOutlayYuan,
      parentsMonthlyPensionYuan: round2(parentsMonthlyPension),
      annualPensionYuan,
      annualPensionCoveredYuan,
      annualNetChildrenBurdenYuan,
      monthlyNetChildrenBurdenYuan,
      annualPensionSurplusYuan,
      isFullyCoveredByPension,
      pensionCoveragePct,
      childShares,
      careModeComparison,
      fiveYearProjection,
      fiveYearTotalCostSumYuan: cumulativeTotal,
      fiveYearNetChildrenSumYuan: cumulativeNet,
      emergencyReserveMonths: ageMeta.reserveMonths,
      hospitalDepositBufferYuan,
      emergencyMedicalReserveYuan,
      emergencyReservePerChildYuan,
    },
  }
}
