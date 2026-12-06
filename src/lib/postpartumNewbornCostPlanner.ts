export type PostpartumMode = 'home_family' | 'live_in_nanny' | 'postpartum_center'
export type CenterPackageTier = 'standard' | 'club_premium' | 'club_vip'
export type DeliveryType = 'vaginal' | 'cesarean'
export type FeedingMode = 'breastfeeding' | 'mixed' | 'formula'
export type VaccinePlan = 'free_only' | 'essential_paid' | 'full_paid'
export type RestQualityLevel = 'limited' | 'good' | 'optimal'
export type FamilyTimeLevel = 'high' | 'medium' | 'low'

export const MAX_POSTPARTUM_DAYS = 60
export const MIN_POSTPARTUM_DAYS = 14
export const MAX_SINGLE_FEE = 1_000_000
export const MAX_MONTHLY_FEE = 200_000

export const POSTPARTUM_MODE_ORDER: PostpartumMode[] = [
  'home_family',
  'live_in_nanny',
  'postpartum_center',
]

export const CENTER_TIER_ORDER: CenterPackageTier[] = [
  'standard',
  'club_premium',
  'club_vip',
]

export const QUICK_POSTPARTUM_DAYS = [26, 28, 42]
export const QUICK_REIMBURSEMENT_RATES = [0, 50, 70, 85]

export const BASE_28_DAY_FEES: Record<PostpartumMode, number> = {
  home_family: 4800,
  live_in_nanny: 15800,
  postpartum_center: 35000,
}

export const CENTER_TIER_28_DAY_FEES: Record<CenterPackageTier, number> = {
  standard: 35000,
  club_premium: 58000,
  club_vip: 88000,
}

export const REFERENCE_HOSPITAL_FEES: Record<DeliveryType, number> = {
  vaginal: 6000,
  cesarean: 12000,
}

export const DEFAULT_MONTHLY_FORMULA_COST: Record<FeedingMode, number> = {
  breastfeeding: 0,
  mixed: 700,
  formula: 1500,
}

export const DEFAULT_VACCINE_CHECKUP_ANNUAL: Record<VaccinePlan, number> = {
  free_only: 800,
  essential_paid: 4500,
  full_paid: 8200,
}

export const MODE_QUALITATIVE_META: Record<
  PostpartumMode,
  { restQuality: RestQualityLevel; familyTime: FamilyTimeLevel }
> = {
  home_family: { restQuality: 'limited', familyTime: 'high' },
  live_in_nanny: { restQuality: 'good', familyTime: 'medium' },
  postpartum_center: { restQuality: 'optimal', familyTime: 'low' },
}

export function getReferencePostpartumFee(
  mode: PostpartumMode,
  centerTier: CenterPackageTier,
  days: number
): number {
  const base28 =
    mode === 'postpartum_center'
      ? CENTER_TIER_28_DAY_FEES[centerTier]
      : BASE_28_DAY_FEES[mode]
  const safeDays = Math.max(MIN_POSTPARTUM_DAYS, Math.min(MAX_POSTPARTUM_DAYS, days))
  return Math.round(((base28 * safeDays) / 28) / 100) * 100
}

export function getReferenceHospitalFee(deliveryType: DeliveryType): number {
  return REFERENCE_HOSPITAL_FEES[deliveryType]
}

export interface PostpartumNewbornRawInput {
  postpartumMode: PostpartumMode
  centerPackageTier: CenterPackageTier
  postpartumDays: string
  postpartumFee: string
  deliveryType: DeliveryType
  hospitalDeliveryFee: string
  medicalReimbursementRatePct: string
  maternityInsuranceAllowance: string
  oneTimeGearCost: string
  monthlyConsumablesCost: string
  feedingMode: FeedingMode
  monthlyFormulaCost: string
  vaccinePlan: VaccinePlan
  vaccineAndCheckupAnnualCost: string
  monthlyEarlyEduAndSwimCost: string
  hasChildcareNanny: boolean
  childcareNannyMonthlySalary: string
  childcareNannyMonths: string
}

export interface PostpartumNewbornParsedInput {
  postpartumMode: PostpartumMode
  centerPackageTier: CenterPackageTier
  postpartumDays: number
  postpartumFee: number
  deliveryType: DeliveryType
  hospitalDeliveryFee: number
  medicalReimbursementRatePct: number
  maternityInsuranceAllowance: number
  oneTimeGearCost: number
  monthlyConsumablesCost: number
  feedingMode: FeedingMode
  monthlyFormulaCost: number
  effectiveMonthlyFormulaCost: number
  vaccinePlan: VaccinePlan
  vaccineAndCheckupAnnualCost: number
  monthlyEarlyEduAndSwimCost: number
  hasChildcareNanny: boolean
  childcareNannyMonthlySalary: number
  childcareNannyMonths: number
}

export type PlannerErrorCode =
  | 'empty_required'
  | 'invalid_number'
  | 'negative_value'
  | 'days_out_of_range'
  | 'rate_out_of_range'
  | 'nanny_months_out_of_range'
  | 'amount_too_large'

export interface PlannerParseResult {
  input: PostpartumNewbornParsedInput | null
  error: PlannerErrorCode | null
}

export interface CostBreakdownItem {
  key:
    | 'postpartum'
    | 'medical_oop'
    | 'gear'
    | 'consumables'
    | 'formula'
    | 'vaccines'
    | 'early_edu'
    | 'nanny'
  amount: number
  sharePct: number
}

export interface ModeComparisonItem {
  mode: PostpartumMode
  isCurrent: boolean
  postpartumFee: number
  postpartumStageNetCost: number
  parentingStageCost: number
  firstYearNetTotal: number
  diffVsCurrent: number
  restQuality: RestQualityLevel
  familyTime: FamilyTimeLevel
}

export interface FeedingComparisonResult {
  breastfeedingAnnual: number
  mixedAnnual: number
  formulaAnnual: number
  currentAnnualFormula: number
  annualSavingsVsFormula: number
  breastfeedingVsFormulaDiff: number
}

export interface MonthlyPlanRow {
  monthIndex: number
  postpartumAndBirth: number
  oneTimeGear: number
  consumables: number
  formula: number
  vaccineAndCheckup: number
  earlyEdu: number
  childcareNanny: number
  monthlyTotal: number
  cumulativeTotal: number
}

export interface PostpartumNewbornResult {
  input: PostpartumNewbornParsedInput
  // Medical insurance calculation
  appliedMaternityAllowance: number
  medicalInsuranceReimbursed: number
  totalMedicalReimbursed: number
  medicalOutOfPocket: number
  // Parenting stage annual subtotals
  annualConsumablesCost: number
  annualFormulaCost: number
  annualEarlyEduCost: number
  nannyTotalCost: number
  // Stage totals
  postpartumStageNetCost: number
  postpartumStageGrossCost: number
  parentingStageCost: number
  postpartumSharePct: number
  parentingSharePct: number
  // First-year totals
  firstYearNetTotal: number
  firstYearGrossTotal: number
  monthlyAverageNet: number
  // Breakdown & comparisons
  breakdown: CostBreakdownItem[]
  modeComparisons: ModeComparisonItem[]
  feedingComparison: FeedingComparisonResult
  monthlySchedule: MonthlyPlanRow[]
  // Diagnostic metrics
  cheapestMode: PostpartumMode
  mostExpensiveMode: PostpartumMode
  postpartumVsCenterSavings: number
}

export interface PlannerPreset {
  id: 'balanced_nanny' | 'home_frugal' | 'center_standard' | 'club_luxury'
  raw: PostpartumNewbornRawInput
}

export const PLANNER_PRESETS: PlannerPreset[] = [
  {
    id: 'balanced_nanny',
    raw: {
      postpartumMode: 'live_in_nanny',
      centerPackageTier: 'standard',
      postpartumDays: '28',
      postpartumFee: '15800',
      deliveryType: 'vaginal',
      hospitalDeliveryFee: '6000',
      medicalReimbursementRatePct: '70',
      maternityInsuranceAllowance: '2000',
      oneTimeGearCost: '6500',
      monthlyConsumablesCost: '900',
      feedingMode: 'mixed',
      monthlyFormulaCost: '700',
      vaccinePlan: 'essential_paid',
      vaccineAndCheckupAnnualCost: '4500',
      monthlyEarlyEduAndSwimCost: '400',
      hasChildcareNanny: false,
      childcareNannyMonthlySalary: '6500',
      childcareNannyMonths: '10',
    },
  },
  {
    id: 'home_frugal',
    raw: {
      postpartumMode: 'home_family',
      centerPackageTier: 'standard',
      postpartumDays: '28',
      postpartumFee: '4800',
      deliveryType: 'vaginal',
      hospitalDeliveryFee: '5500',
      medicalReimbursementRatePct: '75',
      maternityInsuranceAllowance: '2000',
      oneTimeGearCost: '3800',
      monthlyConsumablesCost: '700',
      feedingMode: 'breastfeeding',
      monthlyFormulaCost: '0',
      vaccinePlan: 'free_only',
      vaccineAndCheckupAnnualCost: '800',
      monthlyEarlyEduAndSwimCost: '150',
      hasChildcareNanny: false,
      childcareNannyMonthlySalary: '6000',
      childcareNannyMonths: '10',
    },
  },
  {
    id: 'center_standard',
    raw: {
      postpartumMode: 'postpartum_center',
      centerPackageTier: 'standard',
      postpartumDays: '28',
      postpartumFee: '35000',
      deliveryType: 'cesarean',
      hospitalDeliveryFee: '12000',
      medicalReimbursementRatePct: '70',
      maternityInsuranceAllowance: '3000',
      oneTimeGearCost: '8000',
      monthlyConsumablesCost: '1000',
      feedingMode: 'mixed',
      monthlyFormulaCost: '700',
      vaccinePlan: 'essential_paid',
      vaccineAndCheckupAnnualCost: '4500',
      monthlyEarlyEduAndSwimCost: '600',
      hasChildcareNanny: true,
      childcareNannyMonthlySalary: '6500',
      childcareNannyMonths: '10',
    },
  },
  {
    id: 'club_luxury',
    raw: {
      postpartumMode: 'postpartum_center',
      centerPackageTier: 'club_vip',
      postpartumDays: '42',
      postpartumFee: '132000',
      deliveryType: 'cesarean',
      hospitalDeliveryFee: '18000',
      medicalReimbursementRatePct: '70',
      maternityInsuranceAllowance: '3500',
      oneTimeGearCost: '15000',
      monthlyConsumablesCost: '1400',
      feedingMode: 'formula',
      monthlyFormulaCost: '1600',
      vaccinePlan: 'full_paid',
      vaccineAndCheckupAnnualCost: '8200',
      monthlyEarlyEduAndSwimCost: '1200',
      hasChildcareNanny: true,
      childcareNannyMonthlySalary: '8000',
      childcareNannyMonths: '11',
    },
  },
]

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function parseNonNegativeFloat(
  raw: string,
  required: boolean
): { value: number; error: PlannerErrorCode | null } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return required
      ? { value: 0, error: 'empty_required' }
      : { value: 0, error: null }
  }
  const n = Number(trimmed)
  if (!Number.isFinite(n)) {
    return { value: 0, error: 'invalid_number' }
  }
  if (n < 0) {
    return { value: 0, error: 'negative_value' }
  }
  return { value: round2(n), error: null }
}

export function parsePlannerInput(raw: PostpartumNewbornRawInput): PlannerParseResult {
  const daysParsed = parseNonNegativeFloat(raw.postpartumDays, true)
  if (daysParsed.error) return { input: null, error: daysParsed.error }
  const postpartumDays = Math.round(daysParsed.value)
  if (
    !Number.isInteger(Number(raw.postpartumDays.trim())) ||
    postpartumDays < MIN_POSTPARTUM_DAYS ||
    postpartumDays > MAX_POSTPARTUM_DAYS
  ) {
    return { input: null, error: 'days_out_of_range' }
  }

  const postpartumFeeParsed = parseNonNegativeFloat(raw.postpartumFee, true)
  if (postpartumFeeParsed.error) return { input: null, error: postpartumFeeParsed.error }
  if (postpartumFeeParsed.value > MAX_SINGLE_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const hospitalFeeParsed = parseNonNegativeFloat(raw.hospitalDeliveryFee, true)
  if (hospitalFeeParsed.error) return { input: null, error: hospitalFeeParsed.error }
  if (hospitalFeeParsed.value > MAX_SINGLE_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const rateParsed = parseNonNegativeFloat(raw.medicalReimbursementRatePct, false)
  if (rateParsed.error) return { input: null, error: rateParsed.error }
  if (rateParsed.value > 100) {
    return { input: null, error: 'rate_out_of_range' }
  }

  const allowanceParsed = parseNonNegativeFloat(raw.maternityInsuranceAllowance, false)
  if (allowanceParsed.error) return { input: null, error: allowanceParsed.error }
  if (allowanceParsed.value > MAX_SINGLE_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const gearParsed = parseNonNegativeFloat(raw.oneTimeGearCost, false)
  if (gearParsed.error) return { input: null, error: gearParsed.error }
  if (gearParsed.value > MAX_SINGLE_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const consumablesParsed = parseNonNegativeFloat(raw.monthlyConsumablesCost, false)
  if (consumablesParsed.error) return { input: null, error: consumablesParsed.error }
  if (consumablesParsed.value > MAX_MONTHLY_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const formulaParsed =
    raw.feedingMode === 'breastfeeding'
      ? { value: 0, error: null }
      : parseNonNegativeFloat(raw.monthlyFormulaCost, false)
  if (formulaParsed.error) return { input: null, error: formulaParsed.error }
  if (formulaParsed.value > MAX_MONTHLY_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const vaccineParsed = parseNonNegativeFloat(raw.vaccineAndCheckupAnnualCost, false)
  if (vaccineParsed.error) return { input: null, error: vaccineParsed.error }
  if (vaccineParsed.value > MAX_SINGLE_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  const earlyEduParsed = parseNonNegativeFloat(raw.monthlyEarlyEduAndSwimCost, false)
  if (earlyEduParsed.error) return { input: null, error: earlyEduParsed.error }
  if (earlyEduParsed.value > MAX_MONTHLY_FEE) {
    return { input: null, error: 'amount_too_large' }
  }

  let nannySalary = 0
  let nannyMonths = 0
  if (raw.hasChildcareNanny) {
    const salaryParsed = parseNonNegativeFloat(raw.childcareNannyMonthlySalary, true)
    if (salaryParsed.error) return { input: null, error: salaryParsed.error }
    if (salaryParsed.value > MAX_MONTHLY_FEE) {
      return { input: null, error: 'amount_too_large' }
    }
    nannySalary = salaryParsed.value

    const monthsParsed = parseNonNegativeFloat(raw.childcareNannyMonths, true)
    if (monthsParsed.error) return { input: null, error: monthsParsed.error }
    nannyMonths = Math.round(monthsParsed.value)
    if (
      !Number.isInteger(Number(raw.childcareNannyMonths.trim())) ||
      nannyMonths < 1 ||
      nannyMonths > 12
    ) {
      return { input: null, error: 'nanny_months_out_of_range' }
    }
  }

  const effectiveMonthlyFormulaCost =
    raw.feedingMode === 'breastfeeding' ? 0 : formulaParsed.value

  return {
    input: {
      postpartumMode: raw.postpartumMode,
      centerPackageTier: raw.centerPackageTier,
      postpartumDays,
      postpartumFee: postpartumFeeParsed.value,
      deliveryType: raw.deliveryType,
      hospitalDeliveryFee: hospitalFeeParsed.value,
      medicalReimbursementRatePct: rateParsed.value,
      maternityInsuranceAllowance: allowanceParsed.value,
      oneTimeGearCost: gearParsed.value,
      monthlyConsumablesCost: consumablesParsed.value,
      feedingMode: raw.feedingMode,
      monthlyFormulaCost: formulaParsed.value,
      effectiveMonthlyFormulaCost,
      vaccinePlan: raw.vaccinePlan,
      vaccineAndCheckupAnnualCost: vaccineParsed.value,
      monthlyEarlyEduAndSwimCost: earlyEduParsed.value,
      hasChildcareNanny: raw.hasChildcareNanny,
      childcareNannyMonthlySalary: nannySalary,
      childcareNannyMonths: nannyMonths,
    },
    error: null,
  }
}

export function calculatePostpartumNewbornCost(
  input: PostpartumNewbornParsedInput
): PostpartumNewbornResult {
  const effectiveMonthlyFormulaCost =
    input.feedingMode === 'breastfeeding' ? 0 : round2(input.monthlyFormulaCost)

  // 1. Medical insurance & maternity insurance deduction
  const appliedMaternityAllowance = round2(
    Math.min(input.hospitalDeliveryFee, input.maternityInsuranceAllowance)
  )
  const remainingMedical = round2(
    Math.max(0, input.hospitalDeliveryFee - appliedMaternityAllowance)
  )
  const medicalInsuranceReimbursed = round2(
    remainingMedical * (input.medicalReimbursementRatePct / 100)
  )
  const totalMedicalReimbursed = round2(
    Math.min(
      input.hospitalDeliveryFee,
      appliedMaternityAllowance + medicalInsuranceReimbursed
    )
  )
  const medicalOutOfPocket = round2(
    Math.max(0, input.hospitalDeliveryFee - totalMedicalReimbursed)
  )

  // 2. Parenting stage subtotals
  const annualConsumablesCost = round2(input.monthlyConsumablesCost * 12)
  const annualFormulaCost = round2(effectiveMonthlyFormulaCost * 12)
  const annualEarlyEduCost = round2(input.monthlyEarlyEduAndSwimCost * 12)
  const nannyTotalCost = input.hasChildcareNanny
    ? round2(input.childcareNannyMonthlySalary * input.childcareNannyMonths)
    : 0

  // 3. Stage & first-year totals
  const postpartumStageNetCost = round2(input.postpartumFee + medicalOutOfPocket)
  const postpartumStageGrossCost = round2(input.postpartumFee + input.hospitalDeliveryFee)
  const parentingStageCost = round2(
    input.oneTimeGearCost +
      annualConsumablesCost +
      annualFormulaCost +
      input.vaccineAndCheckupAnnualCost +
      annualEarlyEduCost +
      nannyTotalCost
  )

  const firstYearNetTotal = round2(postpartumStageNetCost + parentingStageCost)
  const firstYearGrossTotal = round2(postpartumStageGrossCost + parentingStageCost)
  const monthlyAverageNet = round2(firstYearNetTotal / 12)

  const postpartumSharePct =
    firstYearNetTotal > 0 ? round2((postpartumStageNetCost / firstYearNetTotal) * 100) : 0
  const parentingSharePct =
    firstYearNetTotal > 0 ? round2(100 - postpartumSharePct) : 0

  // 4. Breakdown items
  const rawBreakdown: Array<{ key: CostBreakdownItem['key']; amount: number }> = [
    { key: 'postpartum', amount: input.postpartumFee },
    { key: 'medical_oop', amount: medicalOutOfPocket },
    { key: 'gear', amount: input.oneTimeGearCost },
    { key: 'consumables', amount: annualConsumablesCost },
    { key: 'formula', amount: annualFormulaCost },
    { key: 'vaccines', amount: input.vaccineAndCheckupAnnualCost },
    { key: 'early_edu', amount: annualEarlyEduCost },
    { key: 'nanny', amount: nannyTotalCost },
  ]

  const breakdown: CostBreakdownItem[] = rawBreakdown.map(item => ({
    key: item.key,
    amount: item.amount,
    sharePct: firstYearNetTotal > 0 ? round2((item.amount / firstYearNetTotal) * 100) : 0,
  }))

  // 5. 3-way postpartum mode comparison (exact parity with current mode)
  const modeComparisons: ModeComparisonItem[] = POSTPARTUM_MODE_ORDER.map(mode => {
    const isCurrent = mode === input.postpartumMode
    const modePostpartumFee = isCurrent
      ? input.postpartumFee
      : getReferencePostpartumFee(mode, input.centerPackageTier, input.postpartumDays)
    const modePostpartumStageNetCost = round2(modePostpartumFee + medicalOutOfPocket)
    const modeFirstYearNetTotal = round2(modePostpartumStageNetCost + parentingStageCost)
    const diffVsCurrent = isCurrent ? 0 : round2(modeFirstYearNetTotal - firstYearNetTotal)
    const qual = MODE_QUALITATIVE_META[mode]

    return {
      mode,
      isCurrent,
      postpartumFee: modePostpartumFee,
      postpartumStageNetCost: modePostpartumStageNetCost,
      parentingStageCost,
      firstYearNetTotal: modeFirstYearNetTotal,
      diffVsCurrent,
      restQuality: qual.restQuality,
      familyTime: qual.familyTime,
    }
  })

  const sortedModes = [...modeComparisons].sort(
    (a, b) => a.firstYearNetTotal - b.firstYearNetTotal
  )
  const cheapestMode = sortedModes[0].mode
  const mostExpensiveMode = sortedModes[sortedModes.length - 1].mode
  const centerItem = modeComparisons.find(m => m.mode === 'postpartum_center')
  const homeItem = modeComparisons.find(m => m.mode === 'home_family')
  const postpartumVsCenterSavings =
    centerItem && homeItem
      ? round2(centerItem.firstYearNetTotal - homeItem.firstYearNetTotal)
      : 0

  // 6. Breastfeeding vs formula annual comparison
  const mixedMonthlyRef =
    input.feedingMode === 'mixed'
      ? effectiveMonthlyFormulaCost
      : input.feedingMode === 'formula'
        ? round2(effectiveMonthlyFormulaCost * 0.5)
        : DEFAULT_MONTHLY_FORMULA_COST.mixed
  const formulaMonthlyRef =
    input.feedingMode === 'formula'
      ? effectiveMonthlyFormulaCost
      : input.feedingMode === 'mixed'
        ? round2(Math.max(effectiveMonthlyFormulaCost * 2, DEFAULT_MONTHLY_FORMULA_COST.formula))
        : DEFAULT_MONTHLY_FORMULA_COST.formula

  const breastfeedingAnnual = 0
  const mixedAnnual = round2(mixedMonthlyRef * 12)
  const formulaAnnual = round2(formulaMonthlyRef * 12)
  const feedingComparison: FeedingComparisonResult = {
    breastfeedingAnnual,
    mixedAnnual,
    formulaAnnual,
    currentAnnualFormula: annualFormulaCost,
    annualSavingsVsFormula: round2(formulaAnnual - annualFormulaCost),
    breastfeedingVsFormulaDiff: formulaAnnual,
  }

  // 7. 12-month funding preparation schedule (12-month sum === firstYearNetTotal)
  const baseMonthlyVaccine = round2(input.vaccineAndCheckupAnnualCost / 12)
  const monthlySchedule: MonthlyPlanRow[] = []
  let cumulativeTotal = 0

  for (let m = 1; m <= 12; m++) {
    const postpartumAndBirth = m === 1 ? round2(input.postpartumFee + medicalOutOfPocket) : 0
    const oneTimeGear = m === 1 ? round2(input.oneTimeGearCost) : 0
    const consumables = round2(input.monthlyConsumablesCost)
    const formula = round2(effectiveMonthlyFormulaCost)
    const earlyEdu = round2(input.monthlyEarlyEduAndSwimCost)
    const vaccineAndCheckup =
      m < 12
        ? baseMonthlyVaccine
        : round2(input.vaccineAndCheckupAnnualCost - baseMonthlyVaccine * 11)

    let childcareNanny = 0
    if (input.hasChildcareNanny && input.childcareNannyMonths > 0) {
      if (input.childcareNannyMonths === 12) {
        childcareNanny = round2(input.childcareNannyMonthlySalary)
      } else if (m >= 2 && m <= 1 + input.childcareNannyMonths) {
        childcareNanny = round2(input.childcareNannyMonthlySalary)
      }
    }

    const monthlyTotal = round2(
      postpartumAndBirth +
        oneTimeGear +
        consumables +
        formula +
        vaccineAndCheckup +
        earlyEdu +
        childcareNanny
    )
    cumulativeTotal = round2(cumulativeTotal + monthlyTotal)

    monthlySchedule.push({
      monthIndex: m,
      postpartumAndBirth,
      oneTimeGear,
      consumables,
      formula,
      vaccineAndCheckup,
      earlyEdu,
      childcareNanny,
      monthlyTotal,
      cumulativeTotal,
    })
  }

  return {
    input: {
      ...input,
      effectiveMonthlyFormulaCost,
    },
    appliedMaternityAllowance,
    medicalInsuranceReimbursed,
    totalMedicalReimbursed,
    medicalOutOfPocket,
    annualConsumablesCost,
    annualFormulaCost,
    annualEarlyEduCost,
    nannyTotalCost,
    postpartumStageNetCost,
    postpartumStageGrossCost,
    parentingStageCost,
    postpartumSharePct,
    parentingSharePct,
    firstYearNetTotal,
    firstYearGrossTotal,
    monthlyAverageNet,
    breakdown,
    modeComparisons,
    feedingComparison,
    monthlySchedule,
    cheapestMode,
    mostExpensiveMode,
    postpartumVsCenterSavings,
  }
}

export function parseAndCalculatePostpartumNewbornCost(
  raw: PostpartumNewbornRawInput
): { result: PostpartumNewbornResult | null; error: PlannerErrorCode | null } {
  const { input, error } = parsePlannerInput(raw)
  if (error || !input) {
    return { result: null, error }
  }
  return { result: calculatePostpartumNewbornCost(input), error: null }
}
