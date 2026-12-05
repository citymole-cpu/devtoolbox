export type CityPolicyTierKey =
  | 'beijing_shanghai'
  | 'guangzhou_shenzhen'
  | 'standard_province'
  | 'high_reward_province'

export type DeliveryType = 'vaginal' | 'cesarean'

export type ChildOrderKey = 'first' | 'second' | 'third_plus'

export type MaternityErrorCode =
  | 'empty_personal_salary'
  | 'invalid_personal_salary'
  | 'negative_personal_salary'
  | 'personal_salary_too_large'
  | 'empty_company_salary'
  | 'invalid_company_salary'
  | 'negative_company_salary'
  | 'company_salary_too_large'
  | 'empty_leave_days'
  | 'invalid_leave_days'
  | 'leave_days_out_of_range'
  | 'empty_birth_count'
  | 'invalid_birth_count'
  | 'birth_count_out_of_range'
  | 'empty_medical_cost'
  | 'invalid_medical_cost'
  | 'negative_medical_cost'
  | 'medical_cost_too_large'
  | 'empty_reimbursement_rate'
  | 'invalid_reimbursement_rate'
  | 'reimbursement_rate_out_of_range'
  | 'empty_paternity_days'
  | 'invalid_paternity_days'
  | 'paternity_days_out_of_range'
  | 'empty_spouse_salary'
  | 'invalid_spouse_salary'
  | 'negative_spouse_salary'
  | 'spouse_salary_too_large'

export const BASE_STATUTORY_LEAVE_DAYS = 98
export const CESAREAN_EXTRA_DAYS = 15
export const MULTIPLE_BIRTH_EXTRA_DAYS_PER_BABY = 15

export const MIN_LEAVE_DAYS = 1
export const MAX_LEAVE_DAYS = 365
export const MIN_BIRTH_COUNT = 1
export const MAX_BIRTH_COUNT = 6
export const MAX_SALARY = 1_000_000
export const MAX_MEDICAL_COST = 1_000_000
export const MAX_PATERNITY_DAYS = 60

export const CITY_POLICY_ORDER: CityPolicyTierKey[] = [
  'beijing_shanghai',
  'guangzhou_shenzhen',
  'standard_province',
  'high_reward_province',
]

export const CHILD_ORDER_LIST: ChildOrderKey[] = ['first', 'second', 'third_plus']

export interface CityPolicyMeta {
  key: CityPolicyTierKey
  rewardLeaveDays: number
  defaultPaternityDays: number
  defaultPersonalSalary: number
  defaultCompanyAvgSalary: number
  defaultSpouseSalary: number
  vaginalMedicalRef: number
  cesareanMedicalRef: number
  defaultReimbursementRatePct: number
  thirdChildBonusDaysHint: number
}

export const CITY_POLICY_META: Record<CityPolicyTierKey, CityPolicyMeta> = {
  beijing_shanghai: {
    key: 'beijing_shanghai',
    rewardLeaveDays: 60,
    defaultPaternityDays: 15,
    defaultPersonalSalary: 16000,
    defaultCompanyAvgSalary: 13000,
    defaultSpouseSalary: 16000,
    vaginalMedicalRef: 6500,
    cesareanMedicalRef: 13000,
    defaultReimbursementRatePct: 80,
    thirdChildBonusDaysHint: 30,
  },
  guangzhou_shenzhen: {
    key: 'guangzhou_shenzhen',
    rewardLeaveDays: 80,
    defaultPaternityDays: 15,
    defaultPersonalSalary: 14000,
    defaultCompanyAvgSalary: 12000,
    defaultSpouseSalary: 14000,
    vaginalMedicalRef: 6000,
    cesareanMedicalRef: 12000,
    defaultReimbursementRatePct: 80,
    thirdChildBonusDaysHint: 0,
  },
  standard_province: {
    key: 'standard_province',
    rewardLeaveDays: 60,
    defaultPaternityDays: 15,
    defaultPersonalSalary: 9500,
    defaultCompanyAvgSalary: 8500,
    defaultSpouseSalary: 10000,
    vaginalMedicalRef: 5000,
    cesareanMedicalRef: 10000,
    defaultReimbursementRatePct: 75,
    thirdChildBonusDaysHint: 30,
  },
  high_reward_province: {
    key: 'high_reward_province',
    rewardLeaveDays: 90,
    defaultPaternityDays: 30,
    defaultPersonalSalary: 8000,
    defaultCompanyAvgSalary: 7500,
    defaultSpouseSalary: 8500,
    vaginalMedicalRef: 4500,
    cesareanMedicalRef: 9000,
    defaultReimbursementRatePct: 75,
    thirdChildBonusDaysHint: 30,
  },
}

export interface MaternityScenarioPreset {
  id: 'tier1_makeup' | 'guangdong_cesarean' | 'twins_high_salary' | 'company_higher_base'
  cityTier: CityPolicyTierKey
  childOrder: ChildOrderKey
  personalMonthlySalary: number
  companyAvgSalary: number
  deliveryType: DeliveryType
  birthCount: number
  medicalCost: number
  reimbursementRatePct: number
  paternityLeaveDays: number
  spouseMonthlySalary: number
  employerMakesUpDifference: boolean
}

export const MATERNITY_SCENARIO_PRESETS: MaternityScenarioPreset[] = [
  {
    id: 'tier1_makeup',
    cityTier: 'beijing_shanghai',
    childOrder: 'first',
    personalMonthlySalary: 16000,
    companyAvgSalary: 13000,
    deliveryType: 'vaginal',
    birthCount: 1,
    medicalCost: 6500,
    reimbursementRatePct: 80,
    paternityLeaveDays: 15,
    spouseMonthlySalary: 16000,
    employerMakesUpDifference: true,
  },
  {
    id: 'guangdong_cesarean',
    cityTier: 'guangzhou_shenzhen',
    childOrder: 'second',
    personalMonthlySalary: 14000,
    companyAvgSalary: 11000,
    deliveryType: 'cesarean',
    birthCount: 1,
    medicalCost: 12000,
    reimbursementRatePct: 75,
    paternityLeaveDays: 15,
    spouseMonthlySalary: 14000,
    employerMakesUpDifference: true,
  },
  {
    id: 'twins_high_salary',
    cityTier: 'standard_province',
    childOrder: 'first',
    personalMonthlySalary: 18000,
    companyAvgSalary: 9000,
    deliveryType: 'cesarean',
    birthCount: 2,
    medicalCost: 16000,
    reimbursementRatePct: 70,
    paternityLeaveDays: 15,
    spouseMonthlySalary: 15000,
    employerMakesUpDifference: false,
  },
  {
    id: 'company_higher_base',
    cityTier: 'high_reward_province',
    childOrder: 'third_plus',
    personalMonthlySalary: 7500,
    companyAvgSalary: 10500,
    deliveryType: 'vaginal',
    birthCount: 1,
    medicalCost: 4500,
    reimbursementRatePct: 80,
    paternityLeaveDays: 30,
    spouseMonthlySalary: 9000,
    employerMakesUpDifference: true,
  },
]

export interface MaternityRawInput {
  cityTier: CityPolicyTierKey
  childOrder: ChildOrderKey
  personalMonthlySalary: string
  companyAvgSalary: string
  useCustomLeaveDays: boolean
  customLeaveDays: string
  deliveryType: DeliveryType
  birthCount: string
  medicalCost: string
  reimbursementRatePct: string
  paternityLeaveDays: string
  spouseMonthlySalary: string
  employerMakesUpDifference: boolean
}

export interface MaternityInput {
  cityTier: CityPolicyTierKey
  childOrder: ChildOrderKey
  personalMonthlySalary: number
  companyAvgSalary: number
  maternityLeaveDays: number
  recommendedLeaveDays: number
  useCustomLeaveDays: boolean
  deliveryType: DeliveryType
  birthCount: number
  medicalCost: number
  reimbursementRatePct: number
  paternityLeaveDays: number
  spouseMonthlySalary: number
  employerMakesUpDifference: boolean
}

export interface MonthlyPayoutItem {
  monthIndex: number
  daysInMonth: number
  maternityAllowance: number
  employerMakeup: number
  paternityPay: number
  monthlyTotalIncome: number
  cumulativeIncome: number
}

export interface LeaveDaysBreakdown {
  baseDays: number
  rewardDays: number
  cesareanDays: number
  multipleBirthDays: number
  recommendedTotalDays: number
  appliedTotalDays: number
}

export interface MaternityResult {
  input: MaternityInput
  leaveDaysBreakdown: LeaveDaysBreakdown
  dailyAllowance: number
  dailyPersonalSalary: number
  dailySpouseSalary: number
  maternityAllowanceTotal: number
  normalSalaryDuringLeave: number
  isAllowanceBelowSalary: boolean
  salaryShortfall: number
  allowanceSurplus: number
  employerMakeupAmount: number
  personalMaternityIncome: number
  diffVsNormalSalary: number
  medicalReimbursed: number
  medicalOutOfPocket: number
  paternityLeavePay: number
  householdTotalIncome: number
  householdNetCashAfterMedical: number
  monthlySchedule: MonthlyPayoutItem[]
}

export interface ParseMaternityOutcome {
  result: MaternityResult | null
  error: MaternityErrorCode | null
}

/**
 * Compute recommended maternity leave days from city reward leave, delivery type, and multiple births.
 */
export function calculateRecommendedLeaveDays(
  cityTier: CityPolicyTierKey,
  deliveryType: DeliveryType,
  birthCount: number
): LeaveDaysBreakdown {
  const safeBirthCount = Math.max(1, Math.floor(birthCount))
  const baseDays = BASE_STATUTORY_LEAVE_DAYS
  const rewardDays = CITY_POLICY_META[cityTier].rewardLeaveDays
  const cesareanDays = deliveryType === 'cesarean' ? CESAREAN_EXTRA_DAYS : 0
  const multipleBirthDays = (safeBirthCount - 1) * MULTIPLE_BIRTH_EXTRA_DAYS_PER_BABY
  const recommendedTotalDays = baseDays + rewardDays + cesareanDays + multipleBirthDays
  return {
    baseDays,
    rewardDays,
    cesareanDays,
    multipleBirthDays,
    recommendedTotalDays,
    appliedTotalDays: recommendedTotalDays,
  }
}

export function getDefaultMedicalRef(
  cityTier: CityPolicyTierKey,
  deliveryType: DeliveryType
): number {
  const meta = CITY_POLICY_META[cityTier]
  return deliveryType === 'cesarean' ? meta.cesareanMedicalRef : meta.vaginalMedicalRef
}

function parseStrictNumber(
  raw: string,
  emptyCode: MaternityErrorCode,
  invalidCode: MaternityErrorCode
): { value: number | null; error: MaternityErrorCode | null } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: null, error: emptyCode }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { value: null, error: invalidCode }
  }
  return { value: num, error: null }
}

function parseStrictInteger(
  raw: string,
  emptyCode: MaternityErrorCode,
  invalidCode: MaternityErrorCode
): { value: number | null; error: MaternityErrorCode | null } {
  const parsed = parseStrictNumber(raw, emptyCode, invalidCode)
  if (parsed.error !== null || parsed.value === null) {
    return parsed
  }
  if (!Number.isInteger(parsed.value)) {
    return { value: null, error: invalidCode }
  }
  return parsed
}

/**
 * Parse and validate raw UI inputs into structured numeric parameters and calculation results.
 */
export function parseAndCalculateMaternityBenefit(
  raw: MaternityRawInput
): ParseMaternityOutcome {
  const personalParsed = parseStrictNumber(
    raw.personalMonthlySalary,
    'empty_personal_salary',
    'invalid_personal_salary'
  )
  if (personalParsed.error !== null || personalParsed.value === null) {
    return { result: null, error: personalParsed.error }
  }
  if (personalParsed.value < 0) {
    return { result: null, error: 'negative_personal_salary' }
  }
  if (personalParsed.value > MAX_SALARY) {
    return { result: null, error: 'personal_salary_too_large' }
  }

  const companyParsed = parseStrictNumber(
    raw.companyAvgSalary,
    'empty_company_salary',
    'invalid_company_salary'
  )
  if (companyParsed.error !== null || companyParsed.value === null) {
    return { result: null, error: companyParsed.error }
  }
  if (companyParsed.value < 0) {
    return { result: null, error: 'negative_company_salary' }
  }
  if (companyParsed.value > MAX_SALARY) {
    return { result: null, error: 'company_salary_too_large' }
  }

  const birthParsed = parseStrictInteger(
    raw.birthCount,
    'empty_birth_count',
    'invalid_birth_count'
  )
  if (birthParsed.error !== null || birthParsed.value === null) {
    return { result: null, error: birthParsed.error }
  }
  if (birthParsed.value < MIN_BIRTH_COUNT || birthParsed.value > MAX_BIRTH_COUNT) {
    return { result: null, error: 'birth_count_out_of_range' }
  }

  const recommendedBreakdown = calculateRecommendedLeaveDays(
    raw.cityTier,
    raw.deliveryType,
    birthParsed.value
  )

  let appliedLeaveDays = recommendedBreakdown.recommendedTotalDays
  if (raw.useCustomLeaveDays) {
    const leaveParsed = parseStrictInteger(
      raw.customLeaveDays,
      'empty_leave_days',
      'invalid_leave_days'
    )
    if (leaveParsed.error !== null || leaveParsed.value === null) {
      return { result: null, error: leaveParsed.error }
    }
    if (leaveParsed.value < MIN_LEAVE_DAYS || leaveParsed.value > MAX_LEAVE_DAYS) {
      return { result: null, error: 'leave_days_out_of_range' }
    }
    appliedLeaveDays = leaveParsed.value
  }

  const medicalParsed = parseStrictNumber(
    raw.medicalCost,
    'empty_medical_cost',
    'invalid_medical_cost'
  )
  if (medicalParsed.error !== null || medicalParsed.value === null) {
    return { result: null, error: medicalParsed.error }
  }
  if (medicalParsed.value < 0) {
    return { result: null, error: 'negative_medical_cost' }
  }
  if (medicalParsed.value > MAX_MEDICAL_COST) {
    return { result: null, error: 'medical_cost_too_large' }
  }

  const rateParsed = parseStrictNumber(
    raw.reimbursementRatePct,
    'empty_reimbursement_rate',
    'invalid_reimbursement_rate'
  )
  if (rateParsed.error !== null || rateParsed.value === null) {
    return { result: null, error: rateParsed.error }
  }
  if (rateParsed.value < 0 || rateParsed.value > 100) {
    return { result: null, error: 'reimbursement_rate_out_of_range' }
  }

  const paternityParsed = parseStrictInteger(
    raw.paternityLeaveDays,
    'empty_paternity_days',
    'invalid_paternity_days'
  )
  if (paternityParsed.error !== null || paternityParsed.value === null) {
    return { result: null, error: paternityParsed.error }
  }
  if (paternityParsed.value < 0 || paternityParsed.value > MAX_PATERNITY_DAYS) {
    return { result: null, error: 'paternity_days_out_of_range' }
  }

  const spouseParsed = parseStrictNumber(
    raw.spouseMonthlySalary,
    'empty_spouse_salary',
    'invalid_spouse_salary'
  )
  if (spouseParsed.error !== null || spouseParsed.value === null) {
    return { result: null, error: spouseParsed.error }
  }
  if (spouseParsed.value < 0) {
    return { result: null, error: 'negative_spouse_salary' }
  }
  if (spouseParsed.value > MAX_SALARY) {
    return { result: null, error: 'spouse_salary_too_large' }
  }

  const result = calculateMaternityBenefit({
    cityTier: raw.cityTier,
    childOrder: raw.childOrder,
    personalMonthlySalary: personalParsed.value,
    companyAvgSalary: companyParsed.value,
    maternityLeaveDays: appliedLeaveDays,
    recommendedLeaveDays: recommendedBreakdown.recommendedTotalDays,
    useCustomLeaveDays: raw.useCustomLeaveDays,
    deliveryType: raw.deliveryType,
    birthCount: birthParsed.value,
    medicalCost: medicalParsed.value,
    reimbursementRatePct: rateParsed.value,
    paternityLeaveDays: paternityParsed.value,
    spouseMonthlySalary: spouseParsed.value,
    employerMakesUpDifference: raw.employerMakesUpDifference,
  })

  return { result, error: null }
}

/**
 * Pure calculation for maternity allowance, employer top-up, medical reimbursement,
 * paternity leave pay, and monthly payout schedule.
 */
export function calculateMaternityBenefit(input: MaternityInput): MaternityResult {
  const recommendedBreakdown = calculateRecommendedLeaveDays(
    input.cityTier,
    input.deliveryType,
    input.birthCount
  )
  const leaveDaysBreakdown: LeaveDaysBreakdown = {
    ...recommendedBreakdown,
    appliedTotalDays: input.maternityLeaveDays,
  }

  // Standard 30-day calendar basis for maternity allowance and leave salary comparison
  const dailyAllowance = input.companyAvgSalary / 30
  const dailyPersonalSalary = input.personalMonthlySalary / 30
  const dailySpouseSalary = input.spouseMonthlySalary / 30

  const maternityAllowanceTotal = dailyAllowance * input.maternityLeaveDays
  const normalSalaryDuringLeave = dailyPersonalSalary * input.maternityLeaveDays

  const isAllowanceBelowSalary = maternityAllowanceTotal + 1e-6 < normalSalaryDuringLeave
  const salaryShortfall = isAllowanceBelowSalary
    ? normalSalaryDuringLeave - maternityAllowanceTotal
    : 0
  const allowanceSurplus = !isAllowanceBelowSalary
    ? maternityAllowanceTotal - normalSalaryDuringLeave
    : 0

  const employerMakeupAmount =
    isAllowanceBelowSalary && input.employerMakesUpDifference ? salaryShortfall : 0

  const personalMaternityIncome = maternityAllowanceTotal + employerMakeupAmount
  const diffVsNormalSalary = personalMaternityIncome - normalSalaryDuringLeave

  const medicalReimbursed = input.medicalCost * (input.reimbursementRatePct / 100)
  const medicalOutOfPocket = input.medicalCost - medicalReimbursed

  const paternityLeavePay = dailySpouseSalary * input.paternityLeaveDays
  const householdTotalIncome = personalMaternityIncome + paternityLeavePay
  const householdNetCashAfterMedical = householdTotalIncome - medicalOutOfPocket

  const monthlySchedule: MonthlyPayoutItem[] = []
  let remainingDays = input.maternityLeaveDays
  let monthIndex = 1
  let cumulativeIncome = 0

  while (remainingDays > 0) {
    const daysInMonth = Math.min(30, remainingDays)
    const ratio = daysInMonth / input.maternityLeaveDays
    const monthlyAllowance = maternityAllowanceTotal * ratio
    const monthlyMakeup = employerMakeupAmount * ratio
    const monthlyPaternity = monthIndex === 1 ? paternityLeavePay : 0
    const monthlyTotalIncome = monthlyAllowance + monthlyMakeup + monthlyPaternity
    cumulativeIncome += monthlyTotalIncome

    monthlySchedule.push({
      monthIndex,
      daysInMonth,
      maternityAllowance: monthlyAllowance,
      employerMakeup: monthlyMakeup,
      paternityPay: monthlyPaternity,
      monthlyTotalIncome,
      cumulativeIncome,
    })

    remainingDays -= daysInMonth
    monthIndex += 1
  }

  return {
    input,
    leaveDaysBreakdown,
    dailyAllowance,
    dailyPersonalSalary,
    dailySpouseSalary,
    maternityAllowanceTotal,
    normalSalaryDuringLeave,
    isAllowanceBelowSalary,
    salaryShortfall,
    allowanceSurplus,
    employerMakeupAmount,
    personalMaternityIncome,
    diffVsNormalSalary,
    medicalReimbursed,
    medicalOutOfPocket,
    paternityLeavePay,
    householdTotalIncome,
    householdNetCashAfterMedical,
    monthlySchedule,
  }
}

export function presetToRawInput(preset: MaternityScenarioPreset): MaternityRawInput {
  const recommended = calculateRecommendedLeaveDays(
    preset.cityTier,
    preset.deliveryType,
    preset.birthCount
  )
  return {
    cityTier: preset.cityTier,
    childOrder: preset.childOrder,
    personalMonthlySalary: String(preset.personalMonthlySalary),
    companyAvgSalary: String(preset.companyAvgSalary),
    useCustomLeaveDays: false,
    customLeaveDays: String(recommended.recommendedTotalDays),
    deliveryType: preset.deliveryType,
    birthCount: String(preset.birthCount),
    medicalCost: String(preset.medicalCost),
    reimbursementRatePct: String(preset.reimbursementRatePct),
    paternityLeaveDays: String(preset.paternityLeaveDays),
    spouseMonthlySalary: String(preset.spouseMonthlySalary),
    employerMakesUpDifference: preset.employerMakesUpDifference,
  }
}
