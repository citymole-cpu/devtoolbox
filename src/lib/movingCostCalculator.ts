export const MAX_DISTANCE_KM = 2000
export const MAX_BOX_COUNT = 500
export const MAX_LARGE_ITEMS = 100
export const MIN_FLOOR = 1
export const MAX_FLOOR = 100
export const MAX_CURRENCY = 1_000_000
export const MAX_INCLUDED_KM = 500
export const MAX_HOURS = 72
export const MIN_LEASE_MONTHS = 1
export const MAX_LEASE_MONTHS = 120

export const DIY_COMFORT_MAX_BOXES = 12
export const DIY_CAPACITY_WARN_BOXES = 15

export type MovingModeId = 'diy' | 'company' | 'platform'
export type RentDiffMode = 'by_rents' | 'direct_diff'
export type PaybackModeSelection = 'cheapest' | MovingModeId

export interface MovingCostInput {
  distanceKm: string
  boxCount: string
  largeItemCount: string
  needsDisassembly: boolean
  originFloor: string
  originHasElevator: boolean
  destFloor: string
  destHasElevator: boolean

  // 自己搬
  diyRentalFee: string
  diyMealFee: string
  diyHours: string
  diyHourlyRate: string

  // 搬家公司
  companyBasePrice: string
  companyIncludedKm: string
  companyExtraKmRate: string
  companyFloorFeeRate: string
  companyLargeItemRate: string
  companyDisassemblyFee: string

  // 平台下单（货拉拉式）
  platformBaseFreight: string
  platformIncludedKm: string
  platformExtraKmRate: string
  platformMovingBaseFee: string
  platformPerBoxFee: string
  platformLargeItemFee: string
  platformFloorFeeRate: string
  platformDisassemblyFee: string
  platformWaitingFee: string

  // 房租与押金中介费
  rentDiffMode: RentDiffMode
  oldMonthlyRent: string
  newMonthlyRent: string
  directMonthlyRentSavings: string
  newDeposit: string
  agencyFee: string
  expectedLeaseMonths: string
  selectedModeForPayback: PaybackModeSelection
}

export type MovingCostErrorCode =
  | 'empty_distance'
  | 'invalid_distance'
  | 'distance_out_of_range'
  | 'empty_boxes'
  | 'invalid_boxes'
  | 'boxes_out_of_range'
  | 'empty_large_items'
  | 'invalid_large_items'
  | 'large_items_out_of_range'
  | 'empty_origin_floor'
  | 'invalid_origin_floor'
  | 'origin_floor_out_of_range'
  | 'empty_dest_floor'
  | 'invalid_dest_floor'
  | 'dest_floor_out_of_range'
  | 'invalid_diy_rental'
  | 'diy_rental_out_of_range'
  | 'invalid_diy_meal'
  | 'diy_meal_out_of_range'
  | 'empty_diy_hours'
  | 'invalid_diy_hours'
  | 'diy_hours_out_of_range'
  | 'invalid_diy_hourly_rate'
  | 'diy_hourly_rate_out_of_range'
  | 'invalid_company_base'
  | 'company_base_out_of_range'
  | 'invalid_company_included_km'
  | 'company_included_km_out_of_range'
  | 'invalid_company_extra_km_rate'
  | 'company_extra_km_rate_out_of_range'
  | 'invalid_company_floor_rate'
  | 'company_floor_rate_out_of_range'
  | 'invalid_company_large_rate'
  | 'company_large_rate_out_of_range'
  | 'invalid_company_disassembly'
  | 'company_disassembly_out_of_range'
  | 'invalid_platform_base_freight'
  | 'platform_base_freight_out_of_range'
  | 'invalid_platform_included_km'
  | 'platform_included_km_out_of_range'
  | 'invalid_platform_extra_km_rate'
  | 'platform_extra_km_rate_out_of_range'
  | 'invalid_platform_moving_base'
  | 'platform_moving_base_out_of_range'
  | 'invalid_platform_per_box'
  | 'platform_per_box_out_of_range'
  | 'invalid_platform_large_fee'
  | 'platform_large_fee_out_of_range'
  | 'invalid_platform_floor_rate'
  | 'platform_floor_rate_out_of_range'
  | 'invalid_platform_disassembly'
  | 'platform_disassembly_out_of_range'
  | 'invalid_platform_waiting'
  | 'platform_waiting_out_of_range'
  | 'empty_old_rent'
  | 'invalid_old_rent'
  | 'old_rent_out_of_range'
  | 'empty_new_rent'
  | 'invalid_new_rent'
  | 'new_rent_out_of_range'
  | 'empty_direct_rent_diff'
  | 'invalid_direct_rent_diff'
  | 'direct_rent_diff_out_of_range'
  | 'invalid_deposit'
  | 'deposit_out_of_range'
  | 'invalid_agency_fee'
  | 'agency_fee_out_of_range'
  | 'empty_lease_months'
  | 'invalid_lease_months'
  | 'lease_months_out_of_range'

export interface MovingCostError {
  code: MovingCostErrorCode
}

export interface DiyCostBreakdown {
  rentalFee: number
  mealFee: number
  cashTotal: number
  hours: number
  hourlyRate: number
  timeOpportunityCost: number
  effectiveTotal: number
}

export interface CompanyCostBreakdown {
  basePrice: number
  includedKm: number
  extraKm: number
  extraKmFee: number
  floorFee: number
  largeItemFee: number
  disassemblyFee: number
  total: number
}

export interface PlatformCostBreakdown {
  baseFreight: number
  includedKm: number
  extraKm: number
  extraKmFee: number
  freightTotal: number
  movingBaseFee: number
  movingBoxFee: number
  movingFloorFee: number
  movingLargeItemFee: number
  movingDisassemblyFee: number
  movingFeeTotal: number
  waitingFee: number
  total: number
}

export interface CrossoverPoint {
  threshold: number
  belowCheaper: MovingModeId
  aboveCheaper: MovingModeId
}

export interface SeriesPoint {
  x: number
  diy: number
  company: number
  platform: number
}

export interface BreakevenAnalysis {
  platformVsCompanyBoxes: CrossoverPoint | null
  platformVsDiyBoxes: CrossoverPoint | null
  boxSeries: SeriesPoint[]
  distanceCrossovers: Array<{
    distanceKm: number
    modeA: MovingModeId
    modeB: MovingModeId
    beforeCheaper: MovingModeId
    afterCheaper: MovingModeId
  }>
  distanceSeries: SeriesPoint[]
}

export interface RentPaybackResult {
  usedMode: MovingModeId
  movingCost: number
  newDeposit: number
  agencyFee: number
  oneTimeTotalOutlay: number
  sunkMovingCost: number
  monthlyRentSavings: number
  expectedLeaseMonths: number
  paybackMonthsSunk: number | null
  paybackMonthsWithDeposit: number | null
  netLeaseSavings: number
  worthMovingByRent: boolean
  cashflowExceedsLease: boolean
}

export type RecommendationFlag =
  | 'diy_light_short'
  | 'company_heavy_or_stairs'
  | 'platform_balanced'
  | 'rent_fast_payback'
  | 'rent_exceeds_lease'
  | 'rent_no_savings'

export interface MovingCostResult {
  distanceKm: number
  boxCount: number
  largeItemCount: number
  needsDisassembly: boolean
  originFloor: number
  originHasElevator: boolean
  destFloor: number
  destHasElevator: boolean
  noElevatorOriginFloors: number
  noElevatorDestFloors: number
  totalNoElevatorFloors: number

  diy: DiyCostBreakdown
  company: CompanyCostBreakdown
  platform: PlatformCostBreakdown

  costsByMode: Record<MovingModeId, number>
  cheapestModes: MovingModeId[]
  mostExpensiveModes: MovingModeId[]
  middleMode: MovingModeId | null
  recommendedMode: MovingModeId
  savingsVsSecondBest: number
  savingsVsMostExpensive: number
  heavyOrNoElevator: boolean
  lightShortDiyFriendly: boolean

  breakeven: BreakevenAnalysis
  payback: RentPaybackResult
  recommendationFlags: RecommendationFlag[]
}

export type MovingCostOutcome =
  | { ok: true; data: MovingCostResult }
  | { ok: false; errors: MovingCostError[] }

/** Round a numeric value to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

/** Round a numeric value to 1 decimal place. */
export function round1(value: number): number {
  return Math.round((value + 1e-9) * 10) / 10
}

function parseRequiredBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: MovingCostErrorCode
    invalid: MovingCostErrorCode
    range: MovingCostErrorCode
  },
  requireInteger = false
): { value?: number; error?: MovingCostErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: codes.empty }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || (requireInteger && !Number.isInteger(num))) {
    return { error: codes.invalid }
  }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

function parseOptionalBounded(
  raw: string,
  defaultValue: number,
  min: number,
  max: number,
  invalidCode: MovingCostErrorCode,
  rangeCode: MovingCostErrorCode
): { value?: number; error?: MovingCostErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: defaultValue }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: invalidCode }
  }
  if (num < min || num > max) {
    return { error: rangeCode }
  }
  return { value: num }
}

function computeDistanceCrossovers(
  diyTotal: number,
  companyParams: {
    basePrice: number
    includedKm: number
    extraKmRate: number
    fixedFees: number
  },
  platformParams: {
    baseFreight: number
    includedKm: number
    extraKmRate: number
    fixedFees: number
  }
): BreakevenAnalysis['distanceCrossovers'] {
  const costDiy = () => diyTotal
  const costCompany = (d: number) =>
    companyParams.basePrice +
    Math.max(0, d - companyParams.includedKm) * companyParams.extraKmRate +
    companyParams.fixedFees
  const costPlatform = (d: number) =>
    platformParams.baseFreight +
    Math.max(0, d - platformParams.includedKm) * platformParams.extraKmRate +
    platformParams.fixedFees

  const maxD = 100
  const rawBreaks = [0, companyParams.includedKm, platformParams.includedKm, maxD]
    .filter(x => x >= 0 && x <= maxD)
  const breaks = Array.from(new Set(rawBreaks)).sort((a, b) => a - b)

  const pairs: Array<{ modeA: MovingModeId; modeB: MovingModeId; fnA: (d: number) => number; fnB: (d: number) => number }> = [
    { modeA: 'platform', modeB: 'company', fnA: costPlatform, fnB: costCompany },
    { modeA: 'diy', modeB: 'platform', fnA: costDiy, fnB: costPlatform },
    { modeA: 'diy', modeB: 'company', fnA: costDiy, fnB: costCompany },
  ]

  const crossovers: BreakevenAnalysis['distanceCrossovers'] = []

  for (const pair of pairs) {
    for (let i = 0; i < breaks.length - 1; i++) {
      const a = breaks[i]
      const b = breaks[i + 1]
      if (b - a < 1e-6) continue
      const diffA = pair.fnA(a) - pair.fnB(a)
      const diffB = pair.fnA(b) - pair.fnB(b)
      if ((diffA < -1e-6 && diffB > 1e-6) || (diffA > 1e-6 && diffB < -1e-6)) {
        const slope = (diffB - diffA) / (b - a)
        const dCross = round1(a - diffA / slope)
        if (dCross > 0 && dCross < maxD) {
          crossovers.push({
            distanceKm: dCross,
            modeA: pair.modeA,
            modeB: pair.modeB,
            beforeCheaper: diffA < 0 ? pair.modeA : pair.modeB,
            afterCheaper: diffB < 0 ? pair.modeA : pair.modeB,
          })
        }
      }
    }
  }

  return crossovers.sort((x, y) => x.distanceKm - y.distanceKm)
}

/**
 * Validate inputs and calculate moving costs across DIY, Moving Company, and Platform modes,
 * along with breakeven thresholds by item volume & distance and rent-difference payback.
 */
export function calculateMovingCosts(input: MovingCostInput): MovingCostOutcome {
  const errors: MovingCostError[] = []

  const distRes = parseRequiredBounded(input.distanceKm, 0, MAX_DISTANCE_KM, false, {
    empty: 'empty_distance',
    invalid: 'invalid_distance',
    range: 'distance_out_of_range',
  })
  if (distRes.error) errors.push({ code: distRes.error })

  const boxesRes = parseRequiredBounded(
    input.boxCount,
    0,
    MAX_BOX_COUNT,
    true,
    {
      empty: 'empty_boxes',
      invalid: 'invalid_boxes',
      range: 'boxes_out_of_range',
    },
    true
  )
  if (boxesRes.error) errors.push({ code: boxesRes.error })

  const largeRes = parseRequiredBounded(
    input.largeItemCount,
    0,
    MAX_LARGE_ITEMS,
    true,
    {
      empty: 'empty_large_items',
      invalid: 'invalid_large_items',
      range: 'large_items_out_of_range',
    },
    true
  )
  if (largeRes.error) errors.push({ code: largeRes.error })

  const originFloorRes = parseRequiredBounded(
    input.originFloor,
    MIN_FLOOR,
    MAX_FLOOR,
    true,
    {
      empty: 'empty_origin_floor',
      invalid: 'invalid_origin_floor',
      range: 'origin_floor_out_of_range',
    },
    true
  )
  if (originFloorRes.error) errors.push({ code: originFloorRes.error })

  const destFloorRes = parseRequiredBounded(
    input.destFloor,
    MIN_FLOOR,
    MAX_FLOOR,
    true,
    {
      empty: 'empty_dest_floor',
      invalid: 'invalid_dest_floor',
      range: 'dest_floor_out_of_range',
    },
    true
  )
  if (destFloorRes.error) errors.push({ code: destFloorRes.error })

  // DIY inputs
  const diyRentalRes = parseOptionalBounded(
    input.diyRentalFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_diy_rental',
    'diy_rental_out_of_range'
  )
  if (diyRentalRes.error) errors.push({ code: diyRentalRes.error })

  const diyMealRes = parseOptionalBounded(
    input.diyMealFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_diy_meal',
    'diy_meal_out_of_range'
  )
  if (diyMealRes.error) errors.push({ code: diyMealRes.error })

  const diyHoursRes = parseRequiredBounded(input.diyHours, 0, MAX_HOURS, false, {
    empty: 'empty_diy_hours',
    invalid: 'invalid_diy_hours',
    range: 'diy_hours_out_of_range',
  })
  if (diyHoursRes.error) errors.push({ code: diyHoursRes.error })

  const diyHourlyRateRes = parseOptionalBounded(
    input.diyHourlyRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_diy_hourly_rate',
    'diy_hourly_rate_out_of_range'
  )
  if (diyHourlyRateRes.error) errors.push({ code: diyHourlyRateRes.error })

  // Company inputs
  const compBaseRes = parseOptionalBounded(
    input.companyBasePrice,
    0,
    0,
    MAX_CURRENCY,
    'invalid_company_base',
    'company_base_out_of_range'
  )
  if (compBaseRes.error) errors.push({ code: compBaseRes.error })

  const compIncKmRes = parseOptionalBounded(
    input.companyIncludedKm,
    10,
    0,
    MAX_INCLUDED_KM,
    'invalid_company_included_km',
    'company_included_km_out_of_range'
  )
  if (compIncKmRes.error) errors.push({ code: compIncKmRes.error })

  const compExtraKmRes = parseOptionalBounded(
    input.companyExtraKmRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_company_extra_km_rate',
    'company_extra_km_rate_out_of_range'
  )
  if (compExtraKmRes.error) errors.push({ code: compExtraKmRes.error })

  const compFloorRes = parseOptionalBounded(
    input.companyFloorFeeRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_company_floor_rate',
    'company_floor_rate_out_of_range'
  )
  if (compFloorRes.error) errors.push({ code: compFloorRes.error })

  const compLargeRes = parseOptionalBounded(
    input.companyLargeItemRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_company_large_rate',
    'company_large_rate_out_of_range'
  )
  if (compLargeRes.error) errors.push({ code: compLargeRes.error })

  const compDisasmRes = parseOptionalBounded(
    input.companyDisassemblyFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_company_disassembly',
    'company_disassembly_out_of_range'
  )
  if (compDisasmRes.error) errors.push({ code: compDisasmRes.error })

  // Platform inputs
  const platBaseFreightRes = parseOptionalBounded(
    input.platformBaseFreight,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_base_freight',
    'platform_base_freight_out_of_range'
  )
  if (platBaseFreightRes.error) errors.push({ code: platBaseFreightRes.error })

  const platIncKmRes = parseOptionalBounded(
    input.platformIncludedKm,
    5,
    0,
    MAX_INCLUDED_KM,
    'invalid_platform_included_km',
    'platform_included_km_out_of_range'
  )
  if (platIncKmRes.error) errors.push({ code: platIncKmRes.error })

  const platExtraKmRes = parseOptionalBounded(
    input.platformExtraKmRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_extra_km_rate',
    'platform_extra_km_rate_out_of_range'
  )
  if (platExtraKmRes.error) errors.push({ code: platExtraKmRes.error })

  const platMovBaseRes = parseOptionalBounded(
    input.platformMovingBaseFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_moving_base',
    'platform_moving_base_out_of_range'
  )
  if (platMovBaseRes.error) errors.push({ code: platMovBaseRes.error })

  const platPerBoxRes = parseOptionalBounded(
    input.platformPerBoxFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_per_box',
    'platform_per_box_out_of_range'
  )
  if (platPerBoxRes.error) errors.push({ code: platPerBoxRes.error })

  const platLargeRes = parseOptionalBounded(
    input.platformLargeItemFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_large_fee',
    'platform_large_fee_out_of_range'
  )
  if (platLargeRes.error) errors.push({ code: platLargeRes.error })

  const platFloorRes = parseOptionalBounded(
    input.platformFloorFeeRate,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_floor_rate',
    'platform_floor_rate_out_of_range'
  )
  if (platFloorRes.error) errors.push({ code: platFloorRes.error })

  const platDisasmRes = parseOptionalBounded(
    input.platformDisassemblyFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_disassembly',
    'platform_disassembly_out_of_range'
  )
  if (platDisasmRes.error) errors.push({ code: platDisasmRes.error })

  const platWaitRes = parseOptionalBounded(
    input.platformWaitingFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_platform_waiting',
    'platform_waiting_out_of_range'
  )
  if (platWaitRes.error) errors.push({ code: platWaitRes.error })

  // Rent & lease inputs
  let monthlyRentSavings = 0
  if (input.rentDiffMode === 'by_rents') {
    const oldRentRes = parseRequiredBounded(input.oldMonthlyRent, 0, MAX_CURRENCY, true, {
      empty: 'empty_old_rent',
      invalid: 'invalid_old_rent',
      range: 'old_rent_out_of_range',
    })
    if (oldRentRes.error) errors.push({ code: oldRentRes.error })

    const newRentRes = parseRequiredBounded(input.newMonthlyRent, 0, MAX_CURRENCY, true, {
      empty: 'empty_new_rent',
      invalid: 'invalid_new_rent',
      range: 'new_rent_out_of_range',
    })
    if (newRentRes.error) errors.push({ code: newRentRes.error })

    if (oldRentRes.value !== undefined && newRentRes.value !== undefined) {
      monthlyRentSavings = round2(oldRentRes.value - newRentRes.value)
    }
  } else {
    const directRes = parseRequiredBounded(
      input.directMonthlyRentSavings,
      -MAX_CURRENCY,
      MAX_CURRENCY,
      true,
      {
        empty: 'empty_direct_rent_diff',
        invalid: 'invalid_direct_rent_diff',
        range: 'direct_rent_diff_out_of_range',
      }
    )
    if (directRes.error) errors.push({ code: directRes.error })
    if (directRes.value !== undefined) {
      monthlyRentSavings = round2(directRes.value)
    }
  }

  const depositRes = parseOptionalBounded(
    input.newDeposit,
    0,
    0,
    MAX_CURRENCY,
    'invalid_deposit',
    'deposit_out_of_range'
  )
  if (depositRes.error) errors.push({ code: depositRes.error })

  const agencyRes = parseOptionalBounded(
    input.agencyFee,
    0,
    0,
    MAX_CURRENCY,
    'invalid_agency_fee',
    'agency_fee_out_of_range'
  )
  if (agencyRes.error) errors.push({ code: agencyRes.error })

  const leaseMonthsRes = parseRequiredBounded(
    input.expectedLeaseMonths,
    MIN_LEASE_MONTHS,
    MAX_LEASE_MONTHS,
    true,
    {
      empty: 'empty_lease_months',
      invalid: 'invalid_lease_months',
      range: 'lease_months_out_of_range',
    },
    true
  )
  if (leaseMonthsRes.error) errors.push({ code: leaseMonthsRes.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const distanceKm = distRes.value!
  const boxCount = boxesRes.value!
  const largeItemCount = largeRes.value!
  const originFloor = originFloorRes.value!
  const destFloor = destFloorRes.value!
  const noElevatorOriginFloors = input.originHasElevator ? 0 : Math.max(0, originFloor - 1)
  const noElevatorDestFloors = input.destHasElevator ? 0 : Math.max(0, destFloor - 1)
  const totalNoElevatorFloors = noElevatorOriginFloors + noElevatorDestFloors

  // 1. DIY breakdown
  const diyRentalFee = round2(diyRentalRes.value!)
  const diyMealFee = round2(diyMealRes.value!)
  const diyCashTotal = round2(diyRentalFee + diyMealFee)
  const diyHours = round1(diyHoursRes.value!)
  const diyHourlyRate = round2(diyHourlyRateRes.value!)
  const diyTimeCost = round2(diyHours * diyHourlyRate)
  const diyEffectiveTotal = round2(diyCashTotal + diyTimeCost)

  const diy: DiyCostBreakdown = {
    rentalFee: diyRentalFee,
    mealFee: diyMealFee,
    cashTotal: diyCashTotal,
    hours: diyHours,
    hourlyRate: diyHourlyRate,
    timeOpportunityCost: diyTimeCost,
    effectiveTotal: diyEffectiveTotal,
  }

  // 2. Moving Company breakdown
  const companyBasePrice = round2(compBaseRes.value!)
  const companyIncludedKm = round1(compIncKmRes.value!)
  const companyExtraKmRate = round2(compExtraKmRes.value!)
  const companyFloorFeeRate = round2(compFloorRes.value!)
  const companyLargeItemRate = round2(compLargeRes.value!)
  const companyDisassemblyFeeInput = round2(compDisasmRes.value!)

  const companyExtraKm = round1(Math.max(0, distanceKm - companyIncludedKm))
  const companyExtraKmFee = round2(companyExtraKm * companyExtraKmRate)
  const companyFloorFee = round2(totalNoElevatorFloors * companyFloorFeeRate)
  const companyLargeItemFee = round2(largeItemCount * companyLargeItemRate)
  const companyDisassemblyFee = input.needsDisassembly ? companyDisassemblyFeeInput : 0
  const companyTotal = round2(
    companyBasePrice + companyExtraKmFee + companyFloorFee + companyLargeItemFee + companyDisassemblyFee
  )

  const company: CompanyCostBreakdown = {
    basePrice: companyBasePrice,
    includedKm: companyIncludedKm,
    extraKm: companyExtraKm,
    extraKmFee: companyExtraKmFee,
    floorFee: companyFloorFee,
    largeItemFee: companyLargeItemFee,
    disassemblyFee: companyDisassemblyFee,
    total: companyTotal,
  }

  // 3. Platform Order breakdown
  const platformBaseFreight = round2(platBaseFreightRes.value!)
  const platformIncludedKm = round1(platIncKmRes.value!)
  const platformExtraKmRate = round2(platExtraKmRes.value!)
  const platformMovingBaseFee = round2(platMovBaseRes.value!)
  const platformPerBoxFee = round2(platPerBoxRes.value!)
  const platformLargeItemFeeRate = round2(platLargeRes.value!)
  const platformFloorFeeRate = round2(platFloorRes.value!)
  const platformDisassemblyFeeInput = round2(platDisasmRes.value!)
  const platformWaitingFee = round2(platWaitRes.value!)

  const platformExtraKm = round1(Math.max(0, distanceKm - platformIncludedKm))
  const platformExtraKmFee = round2(platformExtraKm * platformExtraKmRate)
  const platformFreightTotal = round2(platformBaseFreight + platformExtraKmFee)
  const platformMovingBoxFee = round2(boxCount * platformPerBoxFee)
  const platformMovingFloorFee = round2(totalNoElevatorFloors * platformFloorFeeRate)
  const platformMovingLargeItemFee = round2(largeItemCount * platformLargeItemFeeRate)
  const platformMovingDisassemblyFee = input.needsDisassembly ? platformDisassemblyFeeInput : 0
  const platformMovingFeeTotal = round2(
    platformMovingBaseFee +
      platformMovingBoxFee +
      platformMovingFloorFee +
      platformMovingLargeItemFee +
      platformMovingDisassemblyFee
  )
  const platformTotal = round2(platformFreightTotal + platformMovingFeeTotal + platformWaitingFee)

  const platform: PlatformCostBreakdown = {
    baseFreight: platformBaseFreight,
    includedKm: platformIncludedKm,
    extraKm: platformExtraKm,
    extraKmFee: platformExtraKmFee,
    freightTotal: platformFreightTotal,
    movingBaseFee: platformMovingBaseFee,
    movingBoxFee: platformMovingBoxFee,
    movingFloorFee: platformMovingFloorFee,
    movingLargeItemFee: platformMovingLargeItemFee,
    movingDisassemblyFee: platformMovingDisassemblyFee,
    movingFeeTotal: platformMovingFeeTotal,
    waitingFee: platformWaitingFee,
    total: platformTotal,
  }

  // 4. Mode ranking
  const costsByMode: Record<MovingModeId, number> = {
    diy: diy.effectiveTotal,
    company: company.total,
    platform: platform.total,
  }

  const entries: Array<{ id: MovingModeId; cost: number }> = [
    { id: 'diy', cost: costsByMode.diy },
    { id: 'platform', cost: costsByMode.platform },
    { id: 'company', cost: costsByMode.company },
  ]
  entries.sort((a, b) => a.cost - b.cost)

  const minCost = entries[0].cost
  const maxCost = entries[2].cost
  const cheapestModes = entries.filter(e => Math.abs(e.cost - minCost) < 0.01).map(e => e.id)
  const mostExpensiveModes = entries.filter(e => Math.abs(e.cost - maxCost) < 0.01).map(e => e.id)
  const middleCandidates = entries.filter(
    e => !cheapestModes.includes(e.id) && !mostExpensiveModes.includes(e.id)
  )
  const middleMode = middleCandidates.length === 1 ? middleCandidates[0].id : null

  const nonCheapest = entries.filter(e => e.cost - minCost >= 0.01)
  const savingsVsSecondBest = nonCheapest.length > 0 ? round2(nonCheapest[0].cost - minCost) : 0
  const savingsVsMostExpensive = round2(maxCost - minCost)

  const heavyOrNoElevator =
    largeItemCount >= 2 || input.needsDisassembly || totalNoElevatorFloors >= 4
  const lightShortDiyFriendly =
    boxCount <= DIY_COMFORT_MAX_BOXES &&
    largeItemCount === 0 &&
    !input.needsDisassembly &&
    distanceKm <= 10 &&
    totalNoElevatorFloors <= 2

  let recommendedMode: MovingModeId = cheapestModes[0]
  if (heavyOrNoElevator && recommendedMode === 'diy') {
    recommendedMode = company.total <= platform.total * 1.15 ? 'company' : 'platform'
  }

  // 5. Breakeven analysis
  const platformFixedExceptBoxes = round2(
    platformFreightTotal +
      platformMovingBaseFee +
      platformMovingFloorFee +
      platformMovingLargeItemFee +
      platformMovingDisassemblyFee +
      platformWaitingFee
  )

  let platformVsCompanyBoxes: CrossoverPoint | null = null
  if (platformPerBoxFee > 0) {
    const rawThreshold = (company.total - platformFixedExceptBoxes) / platformPerBoxFee
    if (rawThreshold > 0 && rawThreshold <= MAX_BOX_COUNT) {
      platformVsCompanyBoxes = {
        threshold: Math.ceil(rawThreshold),
        belowCheaper: 'platform',
        aboveCheaper: 'company',
      }
    }
  }

  let platformVsDiyBoxes: CrossoverPoint | null = null
  if (platformPerBoxFee > 0) {
    const rawThreshold = (diy.effectiveTotal - platformFixedExceptBoxes) / platformPerBoxFee
    if (rawThreshold > 0 && rawThreshold <= MAX_BOX_COUNT) {
      platformVsDiyBoxes = {
        threshold: Math.ceil(rawThreshold),
        belowCheaper: 'platform',
        aboveCheaper: 'diy',
      }
    }
  }

  const boxTicks = Array.from(new Set([0, 5, 10, 15, 20, 30, 40, boxCount]))
    .filter(b => b >= 0 && b <= Math.max(40, boxCount))
    .sort((a, b) => a - b)

  const boxSeries: SeriesPoint[] = boxTicks.map(b => ({
    x: b,
    diy: diy.effectiveTotal,
    company: company.total,
    platform: round2(platformFixedExceptBoxes + b * platformPerBoxFee),
  }))

  const companyFixedNonDist = round2(companyFloorFee + companyLargeItemFee + companyDisassemblyFee)
  const platformFixedNonDist = round2(platformMovingFeeTotal + platformWaitingFee)

  const distanceCrossovers = computeDistanceCrossovers(
    diy.effectiveTotal,
    {
      basePrice: companyBasePrice,
      includedKm: companyIncludedKm,
      extraKmRate: companyExtraKmRate,
      fixedFees: companyFixedNonDist,
    },
    {
      baseFreight: platformBaseFreight,
      includedKm: platformIncludedKm,
      extraKmRate: platformExtraKmRate,
      fixedFees: platformFixedNonDist,
    }
  )

  const distTicks = Array.from(new Set([3, 5, 10, 15, 25, 40, 60, distanceKm]))
    .filter(d => d > 0 && d <= Math.max(60, distanceKm))
    .sort((a, b) => a - b)

  const distanceSeries: SeriesPoint[] = distTicks.map(d => ({
    x: d,
    diy: diy.effectiveTotal,
    company: round2(
      companyBasePrice + Math.max(0, d - companyIncludedKm) * companyExtraKmRate + companyFixedNonDist
    ),
    platform: round2(
      platformBaseFreight + Math.max(0, d - platformIncludedKm) * platformExtraKmRate + platformFixedNonDist
    ),
  }))

  // 6. Rent difference & payback
  const usedMode: MovingModeId =
    input.selectedModeForPayback === 'cheapest' ? cheapestModes[0] : input.selectedModeForPayback
  const movingCostForPayback = costsByMode[usedMode]
  const newDeposit = round2(depositRes.value!)
  const agencyFee = round2(agencyRes.value!)
  const expectedLeaseMonths = leaseMonthsRes.value!

  const oneTimeTotalOutlay = round2(movingCostForPayback + newDeposit + agencyFee)
  const sunkMovingCost = round2(movingCostForPayback + agencyFee)
  const netLeaseSavings = round2(monthlyRentSavings * expectedLeaseMonths - sunkMovingCost)

  let paybackMonthsSunk: number | null = null
  let paybackMonthsWithDeposit: number | null = null
  let worthMovingByRent = false
  let cashflowExceedsLease = false

  if (monthlyRentSavings > 0) {
    paybackMonthsSunk = round2(sunkMovingCost / monthlyRentSavings)
    paybackMonthsWithDeposit = round2(oneTimeTotalOutlay / monthlyRentSavings)
    worthMovingByRent = paybackMonthsSunk <= expectedLeaseMonths
    cashflowExceedsLease =
      paybackMonthsSunk <= expectedLeaseMonths && paybackMonthsWithDeposit > expectedLeaseMonths
  }

  // 7. Recommendation flags
  const recommendationFlags: RecommendationFlag[] = []
  if (lightShortDiyFriendly && cheapestModes.includes('diy')) {
    recommendationFlags.push('diy_light_short')
  }
  if (heavyOrNoElevator) {
    recommendationFlags.push('company_heavy_or_stairs')
  }
  if (cheapestModes.includes('platform') && !heavyOrNoElevator) {
    recommendationFlags.push('platform_balanced')
  }
  if (monthlyRentSavings <= 0) {
    recommendationFlags.push('rent_no_savings')
  } else if (paybackMonthsSunk !== null && paybackMonthsSunk > expectedLeaseMonths) {
    recommendationFlags.push('rent_exceeds_lease')
  } else {
    recommendationFlags.push('rent_fast_payback')
  }

  return {
    ok: true,
    data: {
      distanceKm,
      boxCount,
      largeItemCount,
      needsDisassembly: input.needsDisassembly,
      originFloor,
      originHasElevator: input.originHasElevator,
      destFloor,
      destHasElevator: input.destHasElevator,
      noElevatorOriginFloors,
      noElevatorDestFloors,
      totalNoElevatorFloors,
      diy,
      company,
      platform,
      costsByMode,
      cheapestModes,
      mostExpensiveModes,
      middleMode,
      recommendedMode,
      savingsVsSecondBest,
      savingsVsMostExpensive,
      heavyOrNoElevator,
      lightShortDiyFriendly,
      breakeven: {
        platformVsCompanyBoxes,
        platformVsDiyBoxes,
        boxSeries,
        distanceCrossovers,
        distanceSeries,
      },
      payback: {
        usedMode,
        movingCost: movingCostForPayback,
        newDeposit,
        agencyFee,
        oneTimeTotalOutlay,
        sunkMovingCost,
        monthlyRentSavings,
        expectedLeaseMonths,
        paybackMonthsSunk,
        paybackMonthsWithDeposit,
        netLeaseSavings,
        worthMovingByRent,
        cashflowExceedsLease,
      },
      recommendationFlags,
    },
  }
}
