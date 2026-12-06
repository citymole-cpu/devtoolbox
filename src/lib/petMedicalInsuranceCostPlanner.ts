export type PetType = 'cat' | 'dog'
export type PetSize = 'small' | 'medium' | 'large'
export type AgeStage = 'young' | 'adult' | 'senior'
export type IncidentalRiskTier = 'low' | 'medium' | 'high'
export type InsurancePlanId = 'none' | 'basic' | 'comprehensive'

export const PET_TYPE_ORDER: PetType[] = ['cat', 'dog']
export const PET_SIZE_ORDER: PetSize[] = ['small', 'medium', 'large']
export const AGE_STAGE_ORDER: AgeStage[] = ['young', 'adult', 'senior']
export const RISK_TIER_ORDER: IncidentalRiskTier[] = ['low', 'medium', 'high']
export const INSURANCE_PLAN_ORDER: InsurancePlanId[] = ['none', 'basic', 'comprehensive']

export const MAX_MONEY_INPUT = 1_000_000
export const MAX_GROWTH_RATE_PCT = 50
export const PROJECTION_YEARS = 3

export const AGE_DEFAULT_GROWTH_RATE_PCT: Record<AgeStage, number> = {
  young: 6,
  adult: 10,
  senior: 18,
}

export interface InsurancePlanConfig {
  annualPremium: string
  deductible: string
  payoutRatioPct: string
}

export interface PetMedicalRawInput {
  petType: PetType
  petSize: PetSize
  ageStage: AgeStage
  incidentalRiskTier: IncidentalRiskTier
  selectedPlan: InsurancePlanId
  vaccineAnnual: string
  dewormingAnnual: string
  checkupAnnual: string
  incidentalAnnual: string
  sterilizationOneTime: string
  dentalOneTime: string
  seniorGrowthRatePct: string
  plans: {
    basic: InsurancePlanConfig
    comprehensive: InsurancePlanConfig
  }
}

export interface PetMedicalPreset {
  id: 'young_cat_starter' | 'adult_medium_dog' | 'senior_cat_care' | 'senior_large_dog'
  input: PetMedicalRawInput
}

export type PlannerErrorCode =
  | 'INVALID_ROUTINE_FEE'
  | 'INVALID_INCIDENTAL_FEE'
  | 'INVALID_ONETIME_FEE'
  | 'INVALID_INSURANCE_PREMIUM'
  | 'INVALID_INSURANCE_DEDUCTIBLE'
  | 'INVALID_PAYOUT_RATIO'
  | 'INVALID_GROWTH_RATE'
  | 'OUT_OF_RANGE'

export interface ReferenceProfile {
  vaccineAnnual: number
  dewormingAnnual: number
  checkupAnnual: number
  incidentalByRisk: Record<IncidentalRiskTier, number>
  sterilizationOneTime: number
  dentalOneTime: number
  seniorGrowthRatePct: number
  basicPlan: {
    annualPremium: number
    deductible: number
    payoutRatioPct: number
  }
  comprehensivePlan: {
    annualPremium: number
    deductible: number
    payoutRatioPct: number
  }
}

export interface PlanComparisonItem {
  planId: InsurancePlanId
  isSelected: boolean
  isCheapest: boolean
  annualPremium: number
  deductible: number
  payoutRatioPct: number
  eligibleAfterDeductible: number
  reimbursementAmount: number
  incidentalOutOfPocket: number
  routineCost: number
  oneTimeCost: number
  recurringNetCost: number
  totalAnnualNetCost: number
  netSavingsVsSelfPay: number
  breakevenIncidentalCost: number | null
  isBetterThanSelfPay: boolean
}

export interface ThreeYearMedicalPoint {
  year: 1 | 2 | 3
  growthFactor: number
  routineCost: number
  incidentalCost: number
  oneTimeCost: number
  recurringGross: number
  totalGross: number
  selfPayRecurringNet: number
  selfPayTotalNet: number
  selectedRecurringNet: number
  selectedTotalNet: number
  basicRecurringNet: number
  comprehensiveRecurringNet: number
  deltaRecurringFromYear1: number
}

export interface BreakevenCurvePoint {
  incidentalAmount: number
  noneTotalNet: number
  basicTotalNet: number
  comprehensiveTotalNet: number
}

export interface PetMedicalInsuranceResult {
  petType: PetType
  petSize: PetSize
  ageStage: AgeStage
  incidentalRiskTier: IncidentalRiskTier
  selectedPlan: InsurancePlanId
  bestPlanId: InsurancePlanId
  vaccineAnnual: number
  dewormingAnnual: number
  checkupAnnual: number
  routineAnnualTotal: number
  incidentalAnnual: number
  sterilizationOneTime: number
  dentalOneTime: number
  oneTimeTotal: number
  grossAnnualMedical: number
  recurringAnnualMedical: number
  seniorGrowthRatePct: number
  planComparisons: PlanComparisonItem[]
  selectedPlanSummary: PlanComparisonItem
  selfPaySummary: PlanComparisonItem
  basicSummary: PlanComparisonItem
  comprehensiveSummary: PlanComparisonItem
  threeYearProjection: ThreeYearMedicalPoint[]
  threeYearCumulativeSelfPay: number
  threeYearCumulativeSelected: number
  breakevenCurve: BreakevenCurvePoint[]
}

export type ParseResult =
  | { ok: true; data: PetMedicalInsuranceResult }
  | { ok: false; error: PlannerErrorCode }

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

const SIZE_MULTIPLIER: Record<PetSize, number> = {
  small: 0.9,
  medium: 1.0,
  large: 1.25,
}

const AGE_INCIDENTAL_MULTIPLIER: Record<AgeStage, number> = {
  young: 0.85,
  adult: 1.0,
  senior: 2.15,
}

const AGE_CHECKUP_MULTIPLIER: Record<AgeStage, number> = {
  young: 0.8,
  adult: 1.0,
  senior: 1.8,
}

const AGE_INSURANCE_MULTIPLIER: Record<AgeStage, number> = {
  young: 0.9,
  adult: 1.0,
  senior: 1.45,
}

export function getReferenceProfile(
  petType: PetType,
  petSize: PetSize,
  ageStage: AgeStage
): ReferenceProfile {
  const isDog = petType === 'dog'
  const sizeFactor = SIZE_MULTIPLIER[petSize]
  const ageIncFactor = AGE_INCIDENTAL_MULTIPLIER[ageStage]
  const ageCheckupFactor = AGE_CHECKUP_MULTIPLIER[ageStage]
  const ageInsFactor = AGE_INSURANCE_MULTIPLIER[ageStage]

  const baseVaccine = isDog ? 360 : 280
  const baseDeworming = isDog ? 620 : 420
  const baseCheckup = isDog ? 520 : 420

  const vaccineAnnual = Math.round((baseVaccine * (isDog ? sizeFactor : 1)) / 10) * 10
  const dewormingAnnual = Math.round((baseDeworming * sizeFactor) / 10) * 10
  const checkupAnnual = Math.round((baseCheckup * sizeFactor * ageCheckupFactor) / 10) * 10

  const baseIncidentalLow = isDog ? 900 : 700
  const baseIncidentalMedium = isDog ? 2600 : 2100
  const baseIncidentalHigh = isDog ? 6500 : 5200

  const incidentalByRisk: Record<IncidentalRiskTier, number> = {
    low: Math.round((baseIncidentalLow * sizeFactor * ageIncFactor) / 50) * 50,
    medium: Math.round((baseIncidentalMedium * sizeFactor * ageIncFactor) / 50) * 50,
    high: Math.round((baseIncidentalHigh * sizeFactor * ageIncFactor) / 50) * 50,
  }

  const sterilizationOneTime =
    ageStage === 'young' ? Math.round(((isDog ? 1200 : 800) * sizeFactor) / 50) * 50 : 0
  const dentalOneTime =
    ageStage === 'senior' ? Math.round(((isDog ? 900 : 700) * sizeFactor) / 50) * 50 : 0

  const baseBasicPremium = isDog ? 760 : 620
  const baseComprehensivePremium = isDog ? 1680 : 1380

  const basicAnnualPremium = Math.round((baseBasicPremium * sizeFactor * ageInsFactor) / 20) * 20
  const comprehensiveAnnualPremium = Math.max(
    basicAnnualPremium + 400,
    Math.round((baseComprehensivePremium * sizeFactor * ageInsFactor) / 20) * 20
  )

  return {
    vaccineAnnual,
    dewormingAnnual,
    checkupAnnual,
    incidentalByRisk,
    sterilizationOneTime,
    dentalOneTime,
    seniorGrowthRatePct: AGE_DEFAULT_GROWTH_RATE_PCT[ageStage],
    basicPlan: {
      annualPremium: basicAnnualPremium,
      deductible: 400,
      payoutRatioPct: 60,
    },
    comprehensivePlan: {
      annualPremium: comprehensiveAnnualPremium,
      deductible: 200,
      payoutRatioPct: 80,
    },
  }
}

export function buildInputFromProfile(
  petType: PetType,
  petSize: PetSize,
  ageStage: AgeStage,
  incidentalRiskTier: IncidentalRiskTier,
  selectedPlan: InsurancePlanId
): PetMedicalRawInput {
  const ref = getReferenceProfile(petType, petSize, ageStage)
  return {
    petType,
    petSize,
    ageStage,
    incidentalRiskTier,
    selectedPlan,
    vaccineAnnual: String(ref.vaccineAnnual),
    dewormingAnnual: String(ref.dewormingAnnual),
    checkupAnnual: String(ref.checkupAnnual),
    incidentalAnnual: String(ref.incidentalByRisk[incidentalRiskTier]),
    sterilizationOneTime: String(ref.sterilizationOneTime),
    dentalOneTime: String(ref.dentalOneTime),
    seniorGrowthRatePct: String(ref.seniorGrowthRatePct),
    plans: {
      basic: {
        annualPremium: String(ref.basicPlan.annualPremium),
        deductible: String(ref.basicPlan.deductible),
        payoutRatioPct: String(ref.basicPlan.payoutRatioPct),
      },
      comprehensive: {
        annualPremium: String(ref.comprehensivePlan.annualPremium),
        deductible: String(ref.comprehensivePlan.deductible),
        payoutRatioPct: String(ref.comprehensivePlan.payoutRatioPct),
      },
    },
  }
}

export const PET_MEDICAL_PRESETS: PetMedicalPreset[] = [
  {
    id: 'young_cat_starter',
    input: buildInputFromProfile('cat', 'medium', 'young', 'low', 'basic'),
  },
  {
    id: 'adult_medium_dog',
    input: buildInputFromProfile('dog', 'medium', 'adult', 'medium', 'basic'),
  },
  {
    id: 'senior_cat_care',
    input: buildInputFromProfile('cat', 'medium', 'senior', 'high', 'comprehensive'),
  },
  {
    id: 'senior_large_dog',
    input: buildInputFromProfile('dog', 'large', 'senior', 'high', 'comprehensive'),
  },
]

function parseMoneyField(
  raw: string,
  invalidCode: PlannerErrorCode
): number | PlannerErrorCode {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return invalidCode
  if (n > MAX_MONEY_INPUT) return 'OUT_OF_RANGE'
  return roundMoney(n)
}

function parsePctField(raw: string, maxPct: number): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0 || n > maxPct) return null
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function evaluatePlanForIncidental(
  planId: InsurancePlanId,
  annualPremium: number,
  deductible: number,
  payoutRatioPct: number,
  routineCost: number,
  oneTimeCost: number,
  incidentalCost: number,
  selectedPlan: InsurancePlanId
): PlanComparisonItem {
  const ratio = payoutRatioPct / 100
  const eligibleAfterDeductible =
    planId === 'none' ? 0 : roundMoney(Math.max(0, incidentalCost - deductible))
  const reimbursementAmount =
    planId === 'none' ? 0 : roundMoney(eligibleAfterDeductible * ratio)
  const incidentalOutOfPocket = roundMoney(Math.max(0, incidentalCost - reimbursementAmount))
  const recurringNetCost = roundMoney(routineCost + annualPremium + incidentalOutOfPocket)
  const totalAnnualNetCost = roundMoney(recurringNetCost + oneTimeCost)
  const selfPayTotalNet = roundMoney(routineCost + incidentalCost + oneTimeCost)
  const netSavingsVsSelfPay = roundMoney(selfPayTotalNet - totalAnnualNetCost)

  let breakevenIncidentalCost: number | null = null
  if (planId !== 'none' && ratio > 0) {
    breakevenIncidentalCost = roundMoney(deductible + annualPremium / ratio)
  }

  return {
    planId,
    isSelected: planId === selectedPlan,
    isCheapest: false,
    annualPremium,
    deductible,
    payoutRatioPct,
    eligibleAfterDeductible,
    reimbursementAmount,
    incidentalOutOfPocket,
    routineCost,
    oneTimeCost,
    recurringNetCost,
    totalAnnualNetCost,
    netSavingsVsSelfPay,
    breakevenIncidentalCost,
    isBetterThanSelfPay: planId !== 'none' && netSavingsVsSelfPay > 0,
  }
}

export function parseAndCalculatePetMedicalInsurance(raw: PetMedicalRawInput): ParseResult {
  const vaccineAnnual = parseMoneyField(raw.vaccineAnnual, 'INVALID_ROUTINE_FEE')
  if (typeof vaccineAnnual === 'string') return { ok: false, error: vaccineAnnual }

  const dewormingAnnual = parseMoneyField(raw.dewormingAnnual, 'INVALID_ROUTINE_FEE')
  if (typeof dewormingAnnual === 'string') return { ok: false, error: dewormingAnnual }

  const checkupAnnual = parseMoneyField(raw.checkupAnnual, 'INVALID_ROUTINE_FEE')
  if (typeof checkupAnnual === 'string') return { ok: false, error: checkupAnnual }

  const incidentalAnnual = parseMoneyField(raw.incidentalAnnual, 'INVALID_INCIDENTAL_FEE')
  if (typeof incidentalAnnual === 'string') return { ok: false, error: incidentalAnnual }

  const sterilizationOneTime = parseMoneyField(raw.sterilizationOneTime, 'INVALID_ONETIME_FEE')
  if (typeof sterilizationOneTime === 'string') return { ok: false, error: sterilizationOneTime }

  const dentalOneTime = parseMoneyField(raw.dentalOneTime, 'INVALID_ONETIME_FEE')
  if (typeof dentalOneTime === 'string') return { ok: false, error: dentalOneTime }

  const seniorGrowthRatePct = parsePctField(raw.seniorGrowthRatePct, MAX_GROWTH_RATE_PCT)
  if (seniorGrowthRatePct === null) {
    return { ok: false, error: 'INVALID_GROWTH_RATE' }
  }

  const parsedPlans: Record<'basic' | 'comprehensive', { annualPremium: number; deductible: number; payoutRatioPct: number }> = {
    basic: { annualPremium: 0, deductible: 0, payoutRatioPct: 0 },
    comprehensive: { annualPremium: 0, deductible: 0, payoutRatioPct: 0 },
  }

  for (const key of ['basic', 'comprehensive'] as const) {
    const cfg = raw.plans[key]
    const annualPremium = parseMoneyField(cfg.annualPremium, 'INVALID_INSURANCE_PREMIUM')
    if (typeof annualPremium === 'string') return { ok: false, error: annualPremium }

    const deductible = parseMoneyField(cfg.deductible, 'INVALID_INSURANCE_DEDUCTIBLE')
    if (typeof deductible === 'string') return { ok: false, error: deductible }

    const payoutRatioPct = parsePctField(cfg.payoutRatioPct, 100)
    if (payoutRatioPct === null) {
      return { ok: false, error: 'INVALID_PAYOUT_RATIO' }
    }
    parsedPlans[key] = {
      annualPremium,
      deductible,
      payoutRatioPct,
    }
  }

  const routineAnnualTotal = roundMoney(vaccineAnnual + dewormingAnnual + checkupAnnual)
  const oneTimeTotal = roundMoney(sterilizationOneTime + dentalOneTime)

  const recurringAnnualMedical = roundMoney(routineAnnualTotal + incidentalAnnual)
  const grossAnnualMedical = roundMoney(recurringAnnualMedical + oneTimeTotal)

  const noneItem = evaluatePlanForIncidental(
    'none',
    0,
    0,
    0,
    routineAnnualTotal,
    oneTimeTotal,
    incidentalAnnual,
    raw.selectedPlan
  )
  const basicItem = evaluatePlanForIncidental(
    'basic',
    parsedPlans.basic.annualPremium,
    parsedPlans.basic.deductible,
    parsedPlans.basic.payoutRatioPct,
    routineAnnualTotal,
    oneTimeTotal,
    incidentalAnnual,
    raw.selectedPlan
  )
  const comprehensiveItem = evaluatePlanForIncidental(
    'comprehensive',
    parsedPlans.comprehensive.annualPremium,
    parsedPlans.comprehensive.deductible,
    parsedPlans.comprehensive.payoutRatioPct,
    routineAnnualTotal,
    oneTimeTotal,
    incidentalAnnual,
    raw.selectedPlan
  )

  const planComparisons = [noneItem, basicItem, comprehensiveItem]

  // Tie-break order: none -> basic -> comprehensive so zero-savings ties keep self-pay.
  let cheapest = noneItem
  for (const item of planComparisons) {
    if (item.totalAnnualNetCost < cheapest.totalAnnualNetCost) {
      cheapest = item
    }
  }
  for (const item of planComparisons) {
    item.isCheapest = item.planId === cheapest.planId
  }

  const selectedPlanSummary =
    planComparisons.find(p => p.planId === raw.selectedPlan) ?? noneItem

  // 3-year projection: Year 1 matches current annual figures; Years 2 & 3 escalate at seniorGrowthRatePct.
  const g = seniorGrowthRatePct / 100
  const threeYearProjection: ThreeYearMedicalPoint[] = ([1, 2, 3] as const).map(year => {
    const factor = (1 + g) ** (year - 1)
    const yRoutine = year === 1 ? routineAnnualTotal : roundMoney(routineAnnualTotal * factor)
    const yIncidental = year === 1 ? incidentalAnnual : roundMoney(incidentalAnnual * factor)
    const yOneTime = year === 1 ? oneTimeTotal : 0
    const yRecurringGross = roundMoney(yRoutine + yIncidental)
    const yTotalGross = roundMoney(yRecurringGross + yOneTime)

    const yNone = evaluatePlanForIncidental(
      'none',
      0,
      0,
      0,
      yRoutine,
      yOneTime,
      yIncidental,
      raw.selectedPlan
    )
    const yBasic = evaluatePlanForIncidental(
      'basic',
      parsedPlans.basic.annualPremium,
      parsedPlans.basic.deductible,
      parsedPlans.basic.payoutRatioPct,
      yRoutine,
      yOneTime,
      yIncidental,
      raw.selectedPlan
    )
    const yComp = evaluatePlanForIncidental(
      'comprehensive',
      parsedPlans.comprehensive.annualPremium,
      parsedPlans.comprehensive.deductible,
      parsedPlans.comprehensive.payoutRatioPct,
      yRoutine,
      yOneTime,
      yIncidental,
      raw.selectedPlan
    )

    const ySelected =
      raw.selectedPlan === 'basic'
        ? yBasic
        : raw.selectedPlan === 'comprehensive'
          ? yComp
          : yNone

    return {
      year,
      growthFactor: Math.round(factor * 10000) / 10000,
      routineCost: yRoutine,
      incidentalCost: yIncidental,
      oneTimeCost: yOneTime,
      recurringGross: yRecurringGross,
      totalGross: yTotalGross,
      selfPayRecurringNet: yNone.recurringNetCost,
      selfPayTotalNet: yNone.totalAnnualNetCost,
      selectedRecurringNet: ySelected.recurringNetCost,
      selectedTotalNet: ySelected.totalAnnualNetCost,
      basicRecurringNet: yBasic.recurringNetCost,
      comprehensiveRecurringNet: yComp.recurringNetCost,
      deltaRecurringFromYear1: year === 1 ? 0 : roundMoney(yRecurringGross - recurringAnnualMedical),
    }
  })

  const threeYearCumulativeSelfPay = roundMoney(
    threeYearProjection.reduce((sum, pt) => sum + pt.selfPayTotalNet, 0)
  )
  const threeYearCumulativeSelected = roundMoney(
    threeYearProjection.reduce((sum, pt) => sum + pt.selectedTotalNet, 0)
  )

  // Breakeven curve points across incidental medical amounts.
  const maxBreakeven = Math.max(
    basicItem.breakevenIncidentalCost ?? 0,
    comprehensiveItem.breakevenIncidentalCost ?? 0,
    incidentalAnnual,
    4000
  )
  const curveMaxX = Math.ceil((maxBreakeven * 1.45) / 500) * 500
  const candidateXs = new Set<number>([0, curveMaxX])
  for (let i = 1; i <= 5; i++) {
    candidateXs.add(Math.round(((curveMaxX * i) / 6) / 100) * 100)
  }
  if (basicItem.breakevenIncidentalCost !== null && basicItem.breakevenIncidentalCost <= curveMaxX) {
    candidateXs.add(basicItem.breakevenIncidentalCost)
  }
  if (
    comprehensiveItem.breakevenIncidentalCost !== null &&
    comprehensiveItem.breakevenIncidentalCost <= curveMaxX
  ) {
    candidateXs.add(comprehensiveItem.breakevenIncidentalCost)
  }
  if (incidentalAnnual <= curveMaxX) {
    candidateXs.add(incidentalAnnual)
  }

  const breakevenCurve: BreakevenCurvePoint[] = [...candidateXs]
    .sort((a, b) => a - b)
    .map(incidentalAmount => {
      const n = evaluatePlanForIncidental(
        'none',
        0,
        0,
        0,
        routineAnnualTotal,
        oneTimeTotal,
        incidentalAmount,
        raw.selectedPlan
      )
      const b = evaluatePlanForIncidental(
        'basic',
        parsedPlans.basic.annualPremium,
        parsedPlans.basic.deductible,
        parsedPlans.basic.payoutRatioPct,
        routineAnnualTotal,
        oneTimeTotal,
        incidentalAmount,
        raw.selectedPlan
      )
      const c = evaluatePlanForIncidental(
        'comprehensive',
        parsedPlans.comprehensive.annualPremium,
        parsedPlans.comprehensive.deductible,
        parsedPlans.comprehensive.payoutRatioPct,
        routineAnnualTotal,
        oneTimeTotal,
        incidentalAmount,
        raw.selectedPlan
      )
      return {
        incidentalAmount,
        noneTotalNet: n.totalAnnualNetCost,
        basicTotalNet: b.totalAnnualNetCost,
        comprehensiveTotalNet: c.totalAnnualNetCost,
      }
    })

  return {
    ok: true,
    data: {
      petType: raw.petType,
      petSize: raw.petSize,
      ageStage: raw.ageStage,
      incidentalRiskTier: raw.incidentalRiskTier,
      selectedPlan: raw.selectedPlan,
      bestPlanId: cheapest.planId,
      vaccineAnnual,
      dewormingAnnual,
      checkupAnnual,
      routineAnnualTotal,
      incidentalAnnual,
      sterilizationOneTime,
      dentalOneTime,
      oneTimeTotal,
      grossAnnualMedical,
      recurringAnnualMedical,
      seniorGrowthRatePct,
      planComparisons,
      selectedPlanSummary,
      selfPaySummary: noneItem,
      basicSummary: basicItem,
      comprehensiveSummary: comprehensiveItem,
      threeYearProjection,
      threeYearCumulativeSelfPay,
      threeYearCumulativeSelected,
      breakevenCurve,
    },
  }
}
