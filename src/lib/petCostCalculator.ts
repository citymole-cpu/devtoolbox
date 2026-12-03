export type PetType = 'cat' | 'dog' | 'other'
export type PetSize = 'small' | 'medium' | 'large'

export type PetPresetId =
  | 'cat_standard'
  | 'dog_small'
  | 'dog_medium'
  | 'dog_large'
  | 'other_pet'

export const MAX_OWNERSHIP_YEARS = 50
export const MAX_CURRENT_AGE_YEARS = 40
export const MAX_MONTHLY_COST_YUAN = 1_000_000
export const MAX_ANNUAL_COST_YUAN = 10_000_000
export const MAX_ONETIME_COST_YUAN = 10_000_000

export const QUICK_OWNERSHIP_YEARS = [0, 3, 5, 10, 12, 15] as const

export interface PetCostPreset {
  id: PetPresetId
  petType: PetType
  petSize: PetSize
  currentAgeYears: string
  ownershipYears: string
  foodMonthly: string
  treatsToysMonthly: string
  medicalAnnual: string
  groomingMonthly: string
  insuranceMonthly: string
  purchaseOrAdoptionFee: string
  sterilizationFee: string
  initialSuppliesFee: string
}

export const PET_COST_PRESETS: PetCostPreset[] = [
  {
    id: 'cat_standard',
    petType: 'cat',
    petSize: 'medium',
    currentAgeYears: '1',
    ownershipYears: '15',
    foodMonthly: '280',
    treatsToysMonthly: '100',
    medicalAnnual: '1200',
    groomingMonthly: '60',
    insuranceMonthly: '50',
    purchaseOrAdoptionFee: '0',
    sterilizationFee: '800',
    initialSuppliesFee: '900',
  },
  {
    id: 'dog_small',
    petType: 'dog',
    petSize: 'small',
    currentAgeYears: '1',
    ownershipYears: '14',
    foodMonthly: '260',
    treatsToysMonthly: '120',
    medicalAnnual: '1500',
    groomingMonthly: '180',
    insuranceMonthly: '60',
    purchaseOrAdoptionFee: '1500',
    sterilizationFee: '900',
    initialSuppliesFee: '1000',
  },
  {
    id: 'dog_medium',
    petType: 'dog',
    petSize: 'medium',
    currentAgeYears: '1',
    ownershipYears: '10',
    foodMonthly: '500',
    treatsToysMonthly: '160',
    medicalAnnual: '2200',
    groomingMonthly: '260',
    insuranceMonthly: '90',
    purchaseOrAdoptionFee: '2500',
    sterilizationFee: '1200',
    initialSuppliesFee: '1400',
  },
  {
    id: 'dog_large',
    petType: 'dog',
    petSize: 'large',
    currentAgeYears: '1',
    ownershipYears: '10',
    foodMonthly: '920',
    treatsToysMonthly: '220',
    medicalAnnual: '3200',
    groomingMonthly: '380',
    insuranceMonthly: '130',
    purchaseOrAdoptionFee: '3500',
    sterilizationFee: '1600',
    initialSuppliesFee: '2000',
  },
  {
    id: 'other_pet',
    petType: 'other',
    petSize: 'small',
    currentAgeYears: '0.5',
    ownershipYears: '5',
    foodMonthly: '120',
    treatsToysMonthly: '50',
    medicalAnnual: '400',
    groomingMonthly: '30',
    insuranceMonthly: '0',
    purchaseOrAdoptionFee: '200',
    sterilizationFee: '0',
    initialSuppliesFee: '450',
  },
]

export interface PetCostInput {
  petType: PetType
  petSize: PetSize
  currentAgeYears: string
  ownershipYears: string
  foodMonthly: string
  treatsToysMonthly: string
  medicalAnnual: string
  groomingMonthly: string
  insuranceMonthly: string
  purchaseOrAdoptionFee: string
  sterilizationFee: string
  initialSuppliesFee: string
}

export type PetCostErrorCode =
  | 'empty_ownership_years'
  | 'invalid_ownership_years'
  | 'negative_ownership_years'
  | 'ownership_years_out_of_range'
  | 'invalid_current_age'
  | 'negative_current_age'
  | 'current_age_out_of_range'
  | 'invalid_food_monthly'
  | 'negative_food_monthly'
  | 'food_monthly_out_of_range'
  | 'invalid_treats_toys_monthly'
  | 'negative_treats_toys_monthly'
  | 'treats_toys_monthly_out_of_range'
  | 'invalid_medical_annual'
  | 'negative_medical_annual'
  | 'medical_annual_out_of_range'
  | 'invalid_grooming_monthly'
  | 'negative_grooming_monthly'
  | 'grooming_monthly_out_of_range'
  | 'invalid_insurance_monthly'
  | 'negative_insurance_monthly'
  | 'insurance_monthly_out_of_range'
  | 'invalid_purchase_fee'
  | 'negative_purchase_fee'
  | 'purchase_fee_out_of_range'
  | 'invalid_sterilization_fee'
  | 'negative_sterilization_fee'
  | 'sterilization_fee_out_of_range'
  | 'invalid_supplies_fee'
  | 'negative_supplies_fee'
  | 'supplies_fee_out_of_range'

export interface PetCostError {
  code: PetCostErrorCode
}

export type PetCostCategoryKey =
  | 'food'
  | 'treatsToys'
  | 'medical'
  | 'grooming'
  | 'insurance'
  | 'oneTime'

export interface PetCostBreakdownItem {
  key: PetCostCategoryKey
  totalYuan: number
  monthlyEquivalentYuan: number
  annualEquivalentYuan: number
  percent: number
}

export interface PetCostYearlyPoint {
  year: number
  oneTimeCumulativeYuan: number
  recurringCumulativeYuan: number
  totalCumulativeYuan: number
  annualIncrementYuan: number
}

export interface PetCostResult {
  petType: PetType
  petSize: PetSize | null
  currentAgeYears: number | null
  ownershipYears: number
  projectedEndAgeYears: number | null

  // Input monthly / annual figures
  foodMonthlyYuan: number
  treatsToysMonthlyYuan: number
  medicalAnnualYuan: number
  medicalMonthlyEquivalentYuan: number
  groomingMonthlyYuan: number
  insuranceMonthlyYuan: number

  // One-time fees
  purchaseOrAdoptionFeeYuan: number
  sterilizationFeeYuan: number
  initialSuppliesFeeYuan: number
  oneTimeTotalYuan: number

  // Recurring & total metrics
  monthlyRecurringYuan: number
  annualRecurringYuan: number
  recurringTotalYuan: number
  totalLifecycleCostYuan: number
  effectiveMonthlyAvgYuan: number
  effectiveAnnualAvgYuan: number
  amortizedOneTimeMonthlyYuan: number

  // Split shares
  oneTimeSharePercent: number
  recurringSharePercent: number

  // Category breakdown & yearly series
  breakdown: PetCostBreakdownItem[]
  largestCategoryKey: PetCostCategoryKey | null
  yearlySeries: PetCostYearlyPoint[]

  // Advice signals
  isAdoptionZeroPurchase: boolean
  isZeroOneTime: boolean
  seniorStageAlert: boolean
}

export type PetCostOutcome =
  | { ok: true; data: PetCostResult }
  | { ok: false; errors: PetCostError[] }

/** Round monetary or percentage values to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

function parseOptionalNonNegative(
  raw: string,
  max: number,
  invalidCode: PetCostErrorCode,
  negativeCode: PetCostErrorCode,
  rangeCode: PetCostErrorCode
): { value: number; error?: PetCostErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: 0 }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { value: 0, error: invalidCode }
  }
  if (num < 0) {
    return { value: 0, error: negativeCode }
  }
  if (num > max) {
    return { value: 0, error: rangeCode }
  }
  return { value: round2(num) }
}

/** Calculate monthly, annual, and full-lifecycle pet ownership costs with breakdown and yearly curve. */
export function calculatePetCost(input: PetCostInput): PetCostOutcome {
  const errors: PetCostError[] = []

  // 1. Validate ownership years (integer 0..50)
  let ownershipYears = 0
  const yearsTrimmed = input.ownershipYears.trim()
  if (!yearsTrimmed) {
    errors.push({ code: 'empty_ownership_years' })
  } else {
    const parsedYears = Number(yearsTrimmed)
    if (!Number.isFinite(parsedYears)) {
      errors.push({ code: 'invalid_ownership_years' })
    } else if (parsedYears < 0) {
      errors.push({ code: 'negative_ownership_years' })
    } else if (!Number.isInteger(parsedYears)) {
      errors.push({ code: 'invalid_ownership_years' })
    } else if (parsedYears > MAX_OWNERSHIP_YEARS) {
      errors.push({ code: 'ownership_years_out_of_range' })
    } else {
      ownershipYears = parsedYears
    }
  }

  // 2. Validate optional current age (0..40)
  let currentAgeYears: number | null = null
  const ageTrimmed = input.currentAgeYears.trim()
  if (ageTrimmed !== '') {
    const parsedAge = Number(ageTrimmed)
    if (!Number.isFinite(parsedAge)) {
      errors.push({ code: 'invalid_current_age' })
    } else if (parsedAge < 0) {
      errors.push({ code: 'negative_current_age' })
    } else if (parsedAge > MAX_CURRENT_AGE_YEARS) {
      errors.push({ code: 'current_age_out_of_range' })
    } else {
      currentAgeYears = round2(parsedAge)
    }
  }

  // 3. Validate recurring & one-time cost inputs
  const food = parseOptionalNonNegative(
    input.foodMonthly,
    MAX_MONTHLY_COST_YUAN,
    'invalid_food_monthly',
    'negative_food_monthly',
    'food_monthly_out_of_range'
  )
  if (food.error) errors.push({ code: food.error })

  const treatsToys = parseOptionalNonNegative(
    input.treatsToysMonthly,
    MAX_MONTHLY_COST_YUAN,
    'invalid_treats_toys_monthly',
    'negative_treats_toys_monthly',
    'treats_toys_monthly_out_of_range'
  )
  if (treatsToys.error) errors.push({ code: treatsToys.error })

  const medicalAnnual = parseOptionalNonNegative(
    input.medicalAnnual,
    MAX_ANNUAL_COST_YUAN,
    'invalid_medical_annual',
    'negative_medical_annual',
    'medical_annual_out_of_range'
  )
  if (medicalAnnual.error) errors.push({ code: medicalAnnual.error })

  const grooming = parseOptionalNonNegative(
    input.groomingMonthly,
    MAX_MONTHLY_COST_YUAN,
    'invalid_grooming_monthly',
    'negative_grooming_monthly',
    'grooming_monthly_out_of_range'
  )
  if (grooming.error) errors.push({ code: grooming.error })

  const insurance = parseOptionalNonNegative(
    input.insuranceMonthly,
    MAX_MONTHLY_COST_YUAN,
    'invalid_insurance_monthly',
    'negative_insurance_monthly',
    'insurance_monthly_out_of_range'
  )
  if (insurance.error) errors.push({ code: insurance.error })

  const purchase = parseOptionalNonNegative(
    input.purchaseOrAdoptionFee,
    MAX_ONETIME_COST_YUAN,
    'invalid_purchase_fee',
    'negative_purchase_fee',
    'purchase_fee_out_of_range'
  )
  if (purchase.error) errors.push({ code: purchase.error })

  const sterilization = parseOptionalNonNegative(
    input.sterilizationFee,
    MAX_ONETIME_COST_YUAN,
    'invalid_sterilization_fee',
    'negative_sterilization_fee',
    'sterilization_fee_out_of_range'
  )
  if (sterilization.error) errors.push({ code: sterilization.error })

  const supplies = parseOptionalNonNegative(
    input.initialSuppliesFee,
    MAX_ONETIME_COST_YUAN,
    'invalid_supplies_fee',
    'negative_supplies_fee',
    'supplies_fee_out_of_range'
  )
  if (supplies.error) errors.push({ code: supplies.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const foodMonthlyYuan = food.value
  const treatsToysMonthlyYuan = treatsToys.value
  const medicalAnnualYuan = medicalAnnual.value
  const medicalMonthlyEquivalentYuan = round2(medicalAnnualYuan / 12)
  const groomingMonthlyYuan = grooming.value
  const insuranceMonthlyYuan = insurance.value

  const purchaseOrAdoptionFeeYuan = purchase.value
  const sterilizationFeeYuan = sterilization.value
  const initialSuppliesFeeYuan = supplies.value
  const oneTimeTotalYuan = round2(
    purchaseOrAdoptionFeeYuan + sterilizationFeeYuan + initialSuppliesFeeYuan
  )

  const annualRecurringYuan = round2(
    (foodMonthlyYuan + treatsToysMonthlyYuan + groomingMonthlyYuan + insuranceMonthlyYuan) * 12 +
      medicalAnnualYuan
  )
  const monthlyRecurringYuan = round2(annualRecurringYuan / 12)
  const recurringTotalYuan = round2(annualRecurringYuan * ownershipYears)
  const totalLifecycleCostYuan = round2(oneTimeTotalYuan + recurringTotalYuan)

  const effectiveMonthlyAvgYuan =
    ownershipYears > 0 ? round2(totalLifecycleCostYuan / (ownershipYears * 12)) : 0
  const effectiveAnnualAvgYuan =
    ownershipYears > 0 ? round2(totalLifecycleCostYuan / ownershipYears) : 0
  const amortizedOneTimeMonthlyYuan =
    ownershipYears > 0 ? round2(oneTimeTotalYuan / (ownershipYears * 12)) : 0

  const oneTimeSharePercent =
    totalLifecycleCostYuan > 0
      ? round2((oneTimeTotalYuan / totalLifecycleCostYuan) * 100)
      : 0
  const recurringSharePercent =
    totalLifecycleCostYuan > 0 ? round2(Math.max(0, 100 - oneTimeSharePercent)) : 0

  const rawCategories: Array<{
    key: PetCostCategoryKey
    totalYuan: number
    monthlyEquivalentYuan: number
    annualEquivalentYuan: number
  }> = [
    {
      key: 'food',
      totalYuan: round2(foodMonthlyYuan * 12 * ownershipYears),
      monthlyEquivalentYuan: ownershipYears > 0 ? foodMonthlyYuan : 0,
      annualEquivalentYuan: ownershipYears > 0 ? round2(foodMonthlyYuan * 12) : 0,
    },
    {
      key: 'treatsToys',
      totalYuan: round2(treatsToysMonthlyYuan * 12 * ownershipYears),
      monthlyEquivalentYuan: ownershipYears > 0 ? treatsToysMonthlyYuan : 0,
      annualEquivalentYuan: ownershipYears > 0 ? round2(treatsToysMonthlyYuan * 12) : 0,
    },
    {
      key: 'medical',
      totalYuan: round2(medicalAnnualYuan * ownershipYears),
      monthlyEquivalentYuan: ownershipYears > 0 ? medicalMonthlyEquivalentYuan : 0,
      annualEquivalentYuan: ownershipYears > 0 ? medicalAnnualYuan : 0,
    },
    {
      key: 'grooming',
      totalYuan: round2(groomingMonthlyYuan * 12 * ownershipYears),
      monthlyEquivalentYuan: ownershipYears > 0 ? groomingMonthlyYuan : 0,
      annualEquivalentYuan: ownershipYears > 0 ? round2(groomingMonthlyYuan * 12) : 0,
    },
    {
      key: 'insurance',
      totalYuan: round2(insuranceMonthlyYuan * 12 * ownershipYears),
      monthlyEquivalentYuan: ownershipYears > 0 ? insuranceMonthlyYuan : 0,
      annualEquivalentYuan: ownershipYears > 0 ? round2(insuranceMonthlyYuan * 12) : 0,
    },
    {
      key: 'oneTime',
      totalYuan: oneTimeTotalYuan,
      monthlyEquivalentYuan: amortizedOneTimeMonthlyYuan,
      annualEquivalentYuan: ownershipYears > 0 ? round2(oneTimeTotalYuan / ownershipYears) : 0,
    },
  ]

  const breakdown: PetCostBreakdownItem[] = rawCategories.map(item => ({
    ...item,
    percent:
      totalLifecycleCostYuan > 0
        ? round2((item.totalYuan / totalLifecycleCostYuan) * 100)
        : 0,
  }))

  let largestCategoryKey: PetCostCategoryKey | null = null
  if (totalLifecycleCostYuan > 0) {
    let maxTotal = -1
    for (const item of breakdown) {
      if (item.totalYuan > maxTotal) {
        maxTotal = item.totalYuan
        largestCategoryKey = item.key
      }
    }
  }

  const yearlySeries: PetCostYearlyPoint[] = []
  for (let y = 0; y <= ownershipYears; y++) {
    const recurringCumulativeYuan = round2(annualRecurringYuan * y)
    const totalCumulativeYuan = round2(oneTimeTotalYuan + recurringCumulativeYuan)
    yearlySeries.push({
      year: y,
      oneTimeCumulativeYuan: oneTimeTotalYuan,
      recurringCumulativeYuan,
      totalCumulativeYuan,
      annualIncrementYuan: y === 0 ? oneTimeTotalYuan : annualRecurringYuan,
    })
  }

  const projectedEndAgeYears =
    currentAgeYears !== null ? round2(currentAgeYears + ownershipYears) : null
  const seniorThreshold = input.petType === 'other' ? 5 : 7
  const seniorStageAlert =
    projectedEndAgeYears !== null && projectedEndAgeYears >= seniorThreshold

  return {
    ok: true,
    data: {
      petType: input.petType,
      petSize: input.petType === 'other' ? null : input.petSize,
      currentAgeYears,
      ownershipYears,
      projectedEndAgeYears,
      foodMonthlyYuan,
      treatsToysMonthlyYuan,
      medicalAnnualYuan,
      medicalMonthlyEquivalentYuan,
      groomingMonthlyYuan,
      insuranceMonthlyYuan,
      purchaseOrAdoptionFeeYuan,
      sterilizationFeeYuan,
      initialSuppliesFeeYuan,
      oneTimeTotalYuan,
      monthlyRecurringYuan,
      annualRecurringYuan,
      recurringTotalYuan,
      totalLifecycleCostYuan,
      effectiveMonthlyAvgYuan,
      effectiveAnnualAvgYuan,
      amortizedOneTimeMonthlyYuan,
      oneTimeSharePercent,
      recurringSharePercent,
      breakdown,
      largestCategoryKey,
      yearlySeries,
      isAdoptionZeroPurchase: purchaseOrAdoptionFeeYuan === 0,
      isZeroOneTime: oneTimeTotalYuan === 0,
      seniorStageAlert,
    },
  }
}
