export type AmountUnit = 'wan' | 'yuan'
export type VehiclePowerType = 'fuel' | 'nev'
export type CityTier = 'tier1' | 'tier2' | 'tier3'
export type SeatTier = 'under6' | '6plus'

export type ThirdPartyCoverageWan = 50 | 100 | 150 | 200 | 300 | 500
export type PassengerCoveragePerSeatWan = 1 | 2 | 5 | 10
export type ScratchCoverageYuan = 2000 | 5000 | 10000 | 20000

export type CoverageKey =
  | 'compulsory'
  | 'damage'
  | 'thirdParty'
  | 'passenger'
  | 'theft'
  | 'scratch'
  | 'deductibleWaiver'

export const THIRD_PARTY_TIERS_WAN: readonly ThirdPartyCoverageWan[] = [50, 100, 150, 200, 300, 500]
export const THIRD_PARTY_COMPARE_TIERS_WAN: readonly ThirdPartyCoverageWan[] = [100, 200, 300]
export const PASSENGER_TIERS_WAN: readonly PassengerCoveragePerSeatWan[] = [1, 2, 5, 10]
export const SCRATCH_TIERS_YUAN: readonly ScratchCoverageYuan[] = [2000, 5000, 10000, 20000]
export const QUICK_PRICE_TIERS_WAN = [10, 15, 20, 30, 50] as const

export const MAX_PURCHASE_PRICE_YUAN = 100_000_000
export const MAX_VEHICLE_AGE_YEARS = 30
export const MIN_SEAT_COUNT = 2
export const MAX_SEAT_COUNT = 9
export const MIN_OWNER_AGE = 18
export const MAX_OWNER_AGE = 75
export const MAX_DRIVING_YEARS = 57
export const MAX_CLAIM_FREE_YEARS = 20
export const MAX_CLAIMS_COUNT = 20

export const ANNUAL_DEPRECIATION_RATE = 0.072 // 0.6% per month * 12 months
export const MAX_DEPRECIATION_RATE = 0.8 // Residual floor 20% of new car price
export const DEDUCTIBLE_WAIVER_RATE = 0.15
export const NEV_COMMERCIAL_MULTIPLIER = 1.18

const THIRD_PARTY_BASE_YUAN: Record<ThirdPartyCoverageWan, number> = {
  50: 1150,
  100: 1500,
  150: 1720,
  200: 1920,
  300: 2240,
  500: 2750,
}

const SCRATCH_BASE_YUAN: Record<ScratchCoverageYuan, number> = {
  2000: 400,
  5000: 570,
  10000: 760,
  20000: 1140,
}

const CITY_TIER_FACTORS: Record<CityTier, number> = {
  tier1: 1.08,
  tier2: 0.95,
  tier3: 0.85,
}

export interface CarInsurancePreset {
  id: string
  purchasePriceWan: number
  vehicleType: VehiclePowerType
  vehicleAgeYears: number
  seatCount: number
  ownerAge: number
  drivingYears: number
  claimFreeYears: number
  claimsLastYear: number
  cityTier: CityTier
  compulsoryEnabled: boolean
  damageEnabled: boolean
  thirdPartyEnabled: boolean
  thirdPartyCoverageWan: ThirdPartyCoverageWan
  passengerEnabled: boolean
  passengerCoveragePerSeatWan: PassengerCoveragePerSeatWan
  theftEnabled: boolean
  scratchEnabled: boolean
  scratchCoverageYuan: ScratchCoverageYuan
  deductibleWaiverEnabled: boolean
}

export const CAR_INSURANCE_PRESETS: readonly CarInsurancePreset[] = [
  {
    id: 'new_car_full',
    purchasePriceWan: 20,
    vehicleType: 'fuel',
    vehicleAgeYears: 0,
    seatCount: 5,
    ownerAge: 30,
    drivingYears: 5,
    claimFreeYears: 0,
    claimsLastYear: 0,
    cityTier: 'tier2',
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 200,
    passengerEnabled: true,
    passengerCoveragePerSeatWan: 2,
    theftEnabled: true,
    scratchEnabled: true,
    scratchCoverageYuan: 5000,
    deductibleWaiverEnabled: true,
  },
  {
    id: 'three_year_ncd',
    purchasePriceWan: 20,
    vehicleType: 'fuel',
    vehicleAgeYears: 3,
    seatCount: 5,
    ownerAge: 33,
    drivingYears: 8,
    claimFreeYears: 3,
    claimsLastYear: 0,
    cityTier: 'tier2',
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 200,
    passengerEnabled: true,
    passengerCoveragePerSeatWan: 1,
    theftEnabled: false,
    scratchEnabled: false,
    scratchCoverageYuan: 5000,
    deductibleWaiverEnabled: true,
  },
  {
    id: 'one_claim_hike',
    purchasePriceWan: 20,
    vehicleType: 'fuel',
    vehicleAgeYears: 3,
    seatCount: 5,
    ownerAge: 33,
    drivingYears: 8,
    claimFreeYears: 0,
    claimsLastYear: 1,
    cityTier: 'tier2',
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 200,
    passengerEnabled: true,
    passengerCoveragePerSeatWan: 1,
    theftEnabled: false,
    scratchEnabled: false,
    scratchCoverageYuan: 5000,
    deductibleWaiverEnabled: true,
  },
  {
    id: 'basic_liability',
    purchasePriceWan: 15,
    vehicleType: 'fuel',
    vehicleAgeYears: 6,
    seatCount: 5,
    ownerAge: 35,
    drivingYears: 10,
    claimFreeYears: 3,
    claimsLastYear: 0,
    cityTier: 'tier2',
    compulsoryEnabled: true,
    damageEnabled: false,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 200,
    passengerEnabled: false,
    passengerCoveragePerSeatWan: 1,
    theftEnabled: false,
    scratchEnabled: false,
    scratchCoverageYuan: 2000,
    deductibleWaiverEnabled: false,
  },
  {
    id: 'old_car_depreciated',
    purchasePriceWan: 18,
    vehicleType: 'fuel',
    vehicleAgeYears: 10,
    seatCount: 5,
    ownerAge: 42,
    drivingYears: 15,
    claimFreeYears: 3,
    claimsLastYear: 0,
    cityTier: 'tier2',
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 200,
    passengerEnabled: false,
    passengerCoveragePerSeatWan: 1,
    theftEnabled: false,
    scratchEnabled: false,
    scratchCoverageYuan: 2000,
    deductibleWaiverEnabled: true,
  },
  {
    id: 'nev_new_car',
    purchasePriceWan: 25,
    vehicleType: 'nev',
    vehicleAgeYears: 0,
    seatCount: 5,
    ownerAge: 30,
    drivingYears: 5,
    claimFreeYears: 0,
    claimsLastYear: 0,
    cityTier: 'tier1',
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: 300,
    passengerEnabled: true,
    passengerCoveragePerSeatWan: 2,
    theftEnabled: false,
    scratchEnabled: true,
    scratchCoverageYuan: 5000,
    deductibleWaiverEnabled: true,
  },
]

export interface CarInsuranceRawInput {
  purchasePrice: string
  amountUnit: AmountUnit
  vehicleType: VehiclePowerType
  vehicleAgeYears: string
  seatCount: string
  ownerAge: string
  drivingYears: string
  claimFreeYears: string
  claimsLastYear: string
  cityTier: CityTier
  compulsoryEnabled: boolean
  damageEnabled: boolean
  thirdPartyEnabled: boolean
  thirdPartyCoverageWan: ThirdPartyCoverageWan
  passengerEnabled: boolean
  passengerCoveragePerSeatWan: PassengerCoveragePerSeatWan
  theftEnabled: boolean
  scratchEnabled: boolean
  scratchCoverageYuan: ScratchCoverageYuan
  deductibleWaiverEnabled: boolean
}

export type CarInsuranceErrorCode =
  | 'empty_price'
  | 'invalid_price'
  | 'negative_price'
  | 'zero_price'
  | 'price_out_of_range'
  | 'empty_vehicle_age'
  | 'invalid_vehicle_age'
  | 'vehicle_age_out_of_range'
  | 'empty_seat_count'
  | 'invalid_seat_count'
  | 'seat_count_out_of_range'
  | 'empty_owner_age'
  | 'invalid_owner_age'
  | 'owner_age_out_of_range'
  | 'empty_driving_years'
  | 'invalid_driving_years'
  | 'driving_years_out_of_range'
  | 'driving_years_exceeds_age'
  | 'empty_claim_free_years'
  | 'invalid_claim_free_years'
  | 'claim_free_years_out_of_range'
  | 'empty_claims'
  | 'invalid_claims'
  | 'claims_out_of_range'
  | 'no_coverage_selected'
  | 'deductible_waiver_needs_commercial'

export interface CarInsuranceError {
  code: CarInsuranceErrorCode
}

export interface CoverageItemResult {
  key: CoverageKey
  enabled: boolean
  basePremiumYuan: number
  finalPremiumYuan: number
  sharePercent: number
}

export interface ThirdPartyComparisonRow {
  coverageWan: ThirdPartyCoverageWan
  thirdPartyPremiumYuan: number
  totalAnnualPremiumYuan: number
  diffVs100WanYuan: number
  isSelected: boolean
}

export interface ClaimForecastRow {
  claimsCount: 0 | 1 | 2 | 3
  compulsoryFactor: number
  commercialFactor: number
  compulsoryPremiumYuan: number
  commercialPremiumYuan: number
  totalAnnualPremiumYuan: number
  diffVsNoClaimYuan: number
  isCurrent: boolean
}

export interface FuelVsNevComparison {
  fuelCompulsoryYuan: number
  fuelCommercialYuan: number
  fuelTotalYuan: number
  nevCompulsoryYuan: number
  nevCommercialYuan: number
  nevTotalYuan: number
  diffYuan: number
  diffPercent: number
}

export interface CarInsuranceResult {
  purchasePriceYuan: number
  actualVehicleValueYuan: number
  depreciationRate: number
  vehicleAgeYears: number
  seatCount: number
  seatTier: SeatTier
  ownerAge: number
  drivingYears: number
  effectiveClaimFreeYears: number
  claimFreeResetByClaims: boolean
  claimsLastYear: number
  cityTier: CityTier
  vehicleType: VehiclePowerType
  compulsoryBaseYuan: number
  compulsoryFactor: number
  compulsoryPremiumYuan: number
  commercialNcdFactor: number
  commercialClaimSurchargeFactor: number
  cityFactor: number
  driverFactor: number
  vehicleTypeFactor: number
  commercialCombinedFactor: number
  commercialCoreYuan: number
  deductibleWaiverYuan: number
  commercialTotalYuan: number
  totalAnnualPremiumYuan: number
  monthlyEquivalentYuan: number
  coverages: CoverageItemResult[]
  thirdPartyComparisons: ThirdPartyComparisonRow[]
  fuelVsNev: FuelVsNevComparison
  claimForecast: ClaimForecastRow[]
  diagnostics: {
    isOldCar: boolean
    damageToValueRatioPct: number
    scratchOverAgeWarning: boolean
    theftOverlapNote: boolean
    lowThirdPartyWarning: boolean
    missingThirdPartyWarning: boolean
    oneClaimNextYearIncreaseYuan: number
    oneClaimNextYearIncreasePct: number
  }
}

export type CarInsuranceOutcome =
  | { ok: true; data: CarInsuranceResult; errors?: never }
  | { ok: false; data?: never; errors: CarInsuranceError[] }

/** Round monetary values to 2 decimal places without floating-point drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

function round4(value: number): number {
  return Math.round((value + 1e-12) * 10_000) / 10_000
}

function parseStrictNumber(raw: string): { value?: number; kind?: 'empty' | 'invalid' } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { kind: 'empty' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { kind: 'invalid' }
  }
  return { value: num }
}

function parseIntegerInRange(
  raw: string,
  min: number,
  max: number,
  codes: {
    empty: CarInsuranceErrorCode
    invalid: CarInsuranceErrorCode
    outOfRange: CarInsuranceErrorCode
  },
  errors: CarInsuranceError[]
): number | undefined {
  const parsed = parseStrictNumber(raw)
  if (parsed.value === undefined) {
    errors.push({ code: parsed.kind === 'empty' ? codes.empty : codes.invalid })
    return undefined
  }
  if (!Number.isInteger(parsed.value)) {
    errors.push({ code: codes.invalid })
    return undefined
  }
  if (parsed.value < min || parsed.value > max) {
    errors.push({ code: codes.outOfRange })
    return undefined
  }
  return parsed.value
}

/** Return the national compulsory traffic insurance adjustment factor by claim history. */
export function getCompulsoryFactor(claimFreeYears: number, claimsLastYear: number): number {
  if (claimsLastYear >= 4) return 1.3
  if (claimsLastYear === 3) return 1.2
  if (claimsLastYear === 2) return 1.1
  if (claimsLastYear === 1) return 1.0
  if (claimFreeYears >= 3) return 0.7
  if (claimFreeYears === 2) return 0.8
  if (claimFreeYears === 1) return 0.9
  return 1.0
}

/** Return the commercial NCD factor (no-claim discount) and claim surcharge factor. */
export function getCommercialClaimFactors(
  claimFreeYears: number,
  claimsLastYear: number
): { ncdFactor: number; claimSurchargeFactor: number } {
  if (claimsLastYear >= 4) return { ncdFactor: 1.0, claimSurchargeFactor: 1.7 }
  if (claimsLastYear === 3) return { ncdFactor: 1.0, claimSurchargeFactor: 1.45 }
  if (claimsLastYear === 2) return { ncdFactor: 1.0, claimSurchargeFactor: 1.25 }
  if (claimsLastYear === 1) return { ncdFactor: 1.0, claimSurchargeFactor: 1.1 }

  if (claimFreeYears >= 3) return { ncdFactor: 0.6, claimSurchargeFactor: 1.0 }
  if (claimFreeYears === 2) return { ncdFactor: 0.7, claimSurchargeFactor: 1.0 }
  if (claimFreeYears === 1) return { ncdFactor: 0.85, claimSurchargeFactor: 1.0 }
  return { ncdFactor: 1.0, claimSurchargeFactor: 1.0 }
}

/** Return driver risk multiplier from owner age and driving experience. */
export function getDriverRiskFactor(ownerAge: number, drivingYears: number): number {
  if (ownerAge < 23 || drivingYears < 1) return 1.12
  if (ownerAge < 26 || drivingYears < 3) return 1.05
  if (ownerAge > 60) return 1.04
  return 0.96
}

interface ParsedInput {
  purchasePriceYuan: number
  vehicleType: VehiclePowerType
  vehicleAgeYears: number
  seatCount: number
  ownerAge: number
  drivingYears: number
  effectiveClaimFreeYears: number
  claimFreeResetByClaims: boolean
  claimsLastYear: number
  cityTier: CityTier
  compulsoryEnabled: boolean
  damageEnabled: boolean
  thirdPartyEnabled: boolean
  thirdPartyCoverageWan: ThirdPartyCoverageWan
  passengerEnabled: boolean
  passengerCoveragePerSeatWan: PassengerCoveragePerSeatWan
  theftEnabled: boolean
  scratchEnabled: boolean
  scratchCoverageYuan: ScratchCoverageYuan
  deductibleWaiverEnabled: boolean
}

function computeCommercialCoreBreakdown(
  parsed: ParsedInput,
  actualVehicleValueYuan: number,
  commercialFactor: number
) {
  const seatTier: SeatTier = parsed.seatCount < 6 ? 'under6' : '6plus'
  const seatMultiplier = seatTier === 'under6' ? 1 : 1.12

  const damageBase = (seatTier === 'under6' ? 580 : 690) + actualVehicleValueYuan * 0.0115
  const damageFinal = parsed.damageEnabled ? round2(damageBase * commercialFactor) : 0

  const thirdPartyBase = THIRD_PARTY_BASE_YUAN[parsed.thirdPartyCoverageWan] * seatMultiplier
  const thirdPartyFinal = parsed.thirdPartyEnabled ? round2(thirdPartyBase * commercialFactor) : 0

  const passengerSeatRate = 0.004 + Math.max(0, parsed.seatCount - 1) * 0.0026
  const passengerBase = parsed.passengerCoveragePerSeatWan * 10_000 * passengerSeatRate
  const passengerFinal = parsed.passengerEnabled ? round2(passengerBase * commercialFactor) : 0

  const theftBase = 120 + actualVehicleValueYuan * 0.0042
  const theftFinal = parsed.theftEnabled ? round2(theftBase * commercialFactor) : 0

  const scratchPriceMultiplier = parsed.purchasePriceYuan > 300_000 ? 1.2 : 1.0
  const scratchBase = SCRATCH_BASE_YUAN[parsed.scratchCoverageYuan] * scratchPriceMultiplier
  const scratchFinal = parsed.scratchEnabled ? round2(scratchBase * commercialFactor) : 0

  const coreTotal = round2(damageFinal + thirdPartyFinal + passengerFinal + theftFinal + scratchFinal)
  const waiverBase = round2(
    (parsed.damageEnabled ? damageBase : 0) +
      (parsed.thirdPartyEnabled ? thirdPartyBase : 0) +
      (parsed.passengerEnabled ? passengerBase : 0) +
      (parsed.theftEnabled ? theftBase : 0) +
      (parsed.scratchEnabled ? scratchBase : 0)
  )
  const waiverFinal = parsed.deductibleWaiverEnabled ? round2(coreTotal * DEDUCTIBLE_WAIVER_RATE) : 0
  const commercialTotal = round2(coreTotal + waiverFinal)

  return {
    damageBase: round2(damageBase),
    damageFinal,
    thirdPartyBase: round2(thirdPartyBase),
    thirdPartyFinal,
    passengerBase: round2(passengerBase),
    passengerFinal,
    theftBase: round2(theftBase),
    theftFinal,
    scratchBase: round2(scratchBase),
    scratchFinal,
    waiverBase: round2(waiverBase * DEDUCTIBLE_WAIVER_RATE),
    waiverFinal,
    coreTotal,
    commercialTotal,
  }
}

/** Estimate annual car insurance premiums, NCD factors, comparisons, and diagnostics. */
export function calculateCarInsurance(raw: CarInsuranceRawInput): CarInsuranceOutcome {
  const errors: CarInsuranceError[] = []

  let purchasePriceYuan = 0
  const parsedPrice = parseStrictNumber(raw.purchasePrice)
  if (parsedPrice.value === undefined) {
    errors.push({ code: parsedPrice.kind === 'empty' ? 'empty_price' : 'invalid_price' })
  } else if (parsedPrice.value < 0) {
    errors.push({ code: 'negative_price' })
  } else if (parsedPrice.value === 0) {
    errors.push({ code: 'zero_price' })
  } else {
    const unitScale = raw.amountUnit === 'wan' ? 10_000 : 1
    const yuan = round2(parsedPrice.value * unitScale)
    if (yuan > MAX_PURCHASE_PRICE_YUAN) {
      errors.push({ code: 'price_out_of_range' })
    } else {
      purchasePriceYuan = yuan
    }
  }

  let vehicleAgeYears = 0
  const parsedAge = parseStrictNumber(raw.vehicleAgeYears)
  if (parsedAge.value === undefined) {
    errors.push({ code: parsedAge.kind === 'empty' ? 'empty_vehicle_age' : 'invalid_vehicle_age' })
  } else if (parsedAge.value < 0 || parsedAge.value > MAX_VEHICLE_AGE_YEARS) {
    errors.push({ code: 'vehicle_age_out_of_range' })
  } else {
    vehicleAgeYears = round2(parsedAge.value)
  }

  const seatCount = parseIntegerInRange(
    raw.seatCount,
    MIN_SEAT_COUNT,
    MAX_SEAT_COUNT,
    {
      empty: 'empty_seat_count',
      invalid: 'invalid_seat_count',
      outOfRange: 'seat_count_out_of_range',
    },
    errors
  )

  const ownerAge = parseIntegerInRange(
    raw.ownerAge,
    MIN_OWNER_AGE,
    MAX_OWNER_AGE,
    {
      empty: 'empty_owner_age',
      invalid: 'invalid_owner_age',
      outOfRange: 'owner_age_out_of_range',
    },
    errors
  )

  const drivingYears = parseIntegerInRange(
    raw.drivingYears,
    0,
    MAX_DRIVING_YEARS,
    {
      empty: 'empty_driving_years',
      invalid: 'invalid_driving_years',
      outOfRange: 'driving_years_out_of_range',
    },
    errors
  )

  if (ownerAge !== undefined && drivingYears !== undefined && drivingYears > ownerAge - MIN_OWNER_AGE) {
    errors.push({ code: 'driving_years_exceeds_age' })
  }

  const claimFreeYearsInput = parseIntegerInRange(
    raw.claimFreeYears,
    0,
    MAX_CLAIM_FREE_YEARS,
    {
      empty: 'empty_claim_free_years',
      invalid: 'invalid_claim_free_years',
      outOfRange: 'claim_free_years_out_of_range',
    },
    errors
  )

  const claimsLastYear = parseIntegerInRange(
    raw.claimsLastYear,
    0,
    MAX_CLAIMS_COUNT,
    {
      empty: 'empty_claims',
      invalid: 'invalid_claims',
      outOfRange: 'claims_out_of_range',
    },
    errors
  )

  const anyCommercialMain =
    raw.damageEnabled ||
    raw.thirdPartyEnabled ||
    raw.passengerEnabled ||
    raw.theftEnabled ||
    raw.scratchEnabled

  const anyCoverage = raw.compulsoryEnabled || anyCommercialMain || raw.deductibleWaiverEnabled
  if (!anyCoverage) {
    errors.push({ code: 'no_coverage_selected' })
  } else if (raw.deductibleWaiverEnabled && !anyCommercialMain) {
    errors.push({ code: 'deductible_waiver_needs_commercial' })
  }

  if (
    errors.length > 0 ||
    seatCount === undefined ||
    ownerAge === undefined ||
    drivingYears === undefined ||
    claimFreeYearsInput === undefined ||
    claimsLastYear === undefined
  ) {
    return { ok: false, errors }
  }

  const claimFreeResetByClaims = claimsLastYear > 0 && claimFreeYearsInput > 0
  const effectiveClaimFreeYears = claimsLastYear > 0 ? 0 : claimFreeYearsInput

  const parsed: ParsedInput = {
    purchasePriceYuan,
    vehicleType: raw.vehicleType,
    vehicleAgeYears,
    seatCount,
    ownerAge,
    drivingYears,
    effectiveClaimFreeYears,
    claimFreeResetByClaims,
    claimsLastYear,
    cityTier: raw.cityTier,
    compulsoryEnabled: raw.compulsoryEnabled,
    damageEnabled: raw.damageEnabled,
    thirdPartyEnabled: raw.thirdPartyEnabled,
    thirdPartyCoverageWan: raw.thirdPartyCoverageWan,
    passengerEnabled: raw.passengerEnabled,
    passengerCoveragePerSeatWan: raw.passengerCoveragePerSeatWan,
    theftEnabled: raw.theftEnabled,
    scratchEnabled: raw.scratchEnabled,
    scratchCoverageYuan: raw.scratchCoverageYuan,
    deductibleWaiverEnabled: raw.deductibleWaiverEnabled,
  }

  const depreciationRate = round4(Math.min(MAX_DEPRECIATION_RATE, vehicleAgeYears * ANNUAL_DEPRECIATION_RATE))
  const actualVehicleValueYuan = round2(purchasePriceYuan * (1 - depreciationRate))
  const seatTier: SeatTier = seatCount < 6 ? 'under6' : '6plus'

  const compulsoryBaseYuan = seatTier === 'under6' ? 950 : 1100
  const compulsoryFactor = getCompulsoryFactor(effectiveClaimFreeYears, claimsLastYear)
  const compulsoryPremiumYuan = parsed.compulsoryEnabled ? round2(compulsoryBaseYuan * compulsoryFactor) : 0

  const { ncdFactor: commercialNcdFactor, claimSurchargeFactor: commercialClaimSurchargeFactor } =
    getCommercialClaimFactors(effectiveClaimFreeYears, claimsLastYear)
  const cityFactor = CITY_TIER_FACTORS[parsed.cityTier]
  const driverFactor = getDriverRiskFactor(ownerAge, drivingYears)
  const vehicleTypeFactor = parsed.vehicleType === 'nev' ? NEV_COMMERCIAL_MULTIPLIER : 1.0
  const commercialCombinedFactor = round4(
    commercialNcdFactor * commercialClaimSurchargeFactor * cityFactor * driverFactor * vehicleTypeFactor
  )

  const breakdown = computeCommercialCoreBreakdown(parsed, actualVehicleValueYuan, commercialCombinedFactor)
  const totalAnnualPremiumYuan = round2(compulsoryPremiumYuan + breakdown.commercialTotal)
  const monthlyEquivalentYuan = round2(totalAnnualPremiumYuan / 12)

  const shareOf = (amount: number) =>
    totalAnnualPremiumYuan > 0 ? round2((amount / totalAnnualPremiumYuan) * 100) : 0

  const coverages: CoverageItemResult[] = [
    {
      key: 'compulsory',
      enabled: parsed.compulsoryEnabled,
      basePremiumYuan: compulsoryBaseYuan,
      finalPremiumYuan: compulsoryPremiumYuan,
      sharePercent: shareOf(compulsoryPremiumYuan),
    },
    {
      key: 'damage',
      enabled: parsed.damageEnabled,
      basePremiumYuan: breakdown.damageBase,
      finalPremiumYuan: breakdown.damageFinal,
      sharePercent: shareOf(breakdown.damageFinal),
    },
    {
      key: 'thirdParty',
      enabled: parsed.thirdPartyEnabled,
      basePremiumYuan: breakdown.thirdPartyBase,
      finalPremiumYuan: breakdown.thirdPartyFinal,
      sharePercent: shareOf(breakdown.thirdPartyFinal),
    },
    {
      key: 'passenger',
      enabled: parsed.passengerEnabled,
      basePremiumYuan: breakdown.passengerBase,
      finalPremiumYuan: breakdown.passengerFinal,
      sharePercent: shareOf(breakdown.passengerFinal),
    },
    {
      key: 'theft',
      enabled: parsed.theftEnabled,
      basePremiumYuan: breakdown.theftBase,
      finalPremiumYuan: breakdown.theftFinal,
      sharePercent: shareOf(breakdown.theftFinal),
    },
    {
      key: 'scratch',
      enabled: parsed.scratchEnabled,
      basePremiumYuan: breakdown.scratchBase,
      finalPremiumYuan: breakdown.scratchFinal,
      sharePercent: shareOf(breakdown.scratchFinal),
    },
    {
      key: 'deductibleWaiver',
      enabled: parsed.deductibleWaiverEnabled,
      basePremiumYuan: breakdown.waiverBase,
      finalPremiumYuan: breakdown.waiverFinal,
      sharePercent: shareOf(breakdown.waiverFinal),
    },
  ]

  // Compare 100万 / 200万 / 300万 third-party liability tiers (with thirdParty active for comparison)
  const compareBase = THIRD_PARTY_COMPARE_TIERS_WAN.map(tier => {
    const simulatedParsed: ParsedInput = {
      ...parsed,
      thirdPartyEnabled: true,
      thirdPartyCoverageWan: tier,
    }
    const simBreakdown = computeCommercialCoreBreakdown(
      simulatedParsed,
      actualVehicleValueYuan,
      commercialCombinedFactor
    )
    const simTotal = round2(compulsoryPremiumYuan + simBreakdown.commercialTotal)
    return {
      coverageWan: tier,
      thirdPartyPremiumYuan: simBreakdown.thirdPartyFinal,
      totalAnnualPremiumYuan: simTotal,
    }
  })
  const base100Total = compareBase[0].totalAnnualPremiumYuan
  const thirdPartyComparisons: ThirdPartyComparisonRow[] = compareBase.map(row => ({
    ...row,
    diffVs100WanYuan: round2(row.totalAnnualPremiumYuan - base100Total),
    isSelected: parsed.thirdPartyEnabled && parsed.thirdPartyCoverageWan === row.coverageWan,
  }))

  // Fuel vs NEV comparison
  const fuelFactor = round4(
    commercialNcdFactor * commercialClaimSurchargeFactor * cityFactor * driverFactor * 1.0
  )
  const nevFactor = round4(
    commercialNcdFactor *
      commercialClaimSurchargeFactor *
      cityFactor *
      driverFactor *
      NEV_COMMERCIAL_MULTIPLIER
  )
  const fuelCommercialYuan = computeCommercialCoreBreakdown(
    parsed,
    actualVehicleValueYuan,
    fuelFactor
  ).commercialTotal
  const nevCommercialYuan = computeCommercialCoreBreakdown(
    parsed,
    actualVehicleValueYuan,
    nevFactor
  ).commercialTotal
  const fuelTotalYuan = round2(compulsoryPremiumYuan + fuelCommercialYuan)
  const nevTotalYuan = round2(compulsoryPremiumYuan + nevCommercialYuan)
  const nevDiffYuan = round2(nevTotalYuan - fuelTotalYuan)
  const nevDiffPercent = fuelTotalYuan > 0 ? round2((nevDiffYuan / fuelTotalYuan) * 100) : 0

  const fuelVsNev: FuelVsNevComparison = {
    fuelCompulsoryYuan: compulsoryPremiumYuan,
    fuelCommercialYuan,
    fuelTotalYuan,
    nevCompulsoryYuan: compulsoryPremiumYuan,
    nevCommercialYuan,
    nevTotalYuan,
    diffYuan: nevDiffYuan,
    diffPercent: nevDiffPercent,
  }

  // Next-year claim impact forecast (0, 1, 2, 3 claims)
  // If 0 claims next year, claim-free years advances by 1 (up to 3+) from current effectiveClaimFreeYears.
  const nextYearNoClaimStreak = Math.min(3, effectiveClaimFreeYears + 1)
  const forecastRaw = ([0, 1, 2, 3] as const).map(claims => {
    const fCompulsory = getCompulsoryFactor(claims === 0 ? nextYearNoClaimStreak : 0, claims)
    const { ncdFactor: fNcd, claimSurchargeFactor: fSurcharge } = getCommercialClaimFactors(
      claims === 0 ? nextYearNoClaimStreak : 0,
      claims
    )
    const fCommFactor = round4(fNcd * fSurcharge * cityFactor * driverFactor * vehicleTypeFactor)
    const fCompPrem = parsed.compulsoryEnabled ? round2(compulsoryBaseYuan * fCompulsory) : 0
    const fCommPrem = computeCommercialCoreBreakdown(parsed, actualVehicleValueYuan, fCommFactor).commercialTotal
    const fTotal = round2(fCompPrem + fCommPrem)
    return {
      claimsCount: claims,
      compulsoryFactor: fCompulsory,
      commercialFactor: round4(fNcd * fSurcharge),
      compulsoryPremiumYuan: fCompPrem,
      commercialPremiumYuan: fCommPrem,
      totalAnnualPremiumYuan: fTotal,
    }
  })
  const noClaimNextYearTotal = forecastRaw[0].totalAnnualPremiumYuan
  const claimForecast: ClaimForecastRow[] = forecastRaw.map(row => ({
    ...row,
    diffVsNoClaimYuan: round2(row.totalAnnualPremiumYuan - noClaimNextYearTotal),
    isCurrent:
      row.claimsCount === claimsLastYear || (claimsLastYear >= 3 && row.claimsCount === 3),
  }))

  const oneClaimIncreaseYuan = claimForecast[1].diffVsNoClaimYuan
  const oneClaimIncreasePct =
    noClaimNextYearTotal > 0 ? round2((oneClaimIncreaseYuan / noClaimNextYearTotal) * 100) : 0

  return {
    ok: true,
    data: {
      purchasePriceYuan,
      actualVehicleValueYuan,
      depreciationRate,
      vehicleAgeYears,
      seatCount,
      seatTier,
      ownerAge,
      drivingYears,
      effectiveClaimFreeYears,
      claimFreeResetByClaims,
      claimsLastYear,
      cityTier: parsed.cityTier,
      vehicleType: parsed.vehicleType,
      compulsoryBaseYuan,
      compulsoryFactor,
      compulsoryPremiumYuan,
      commercialNcdFactor,
      commercialClaimSurchargeFactor,
      cityFactor,
      driverFactor,
      vehicleTypeFactor,
      commercialCombinedFactor,
      commercialCoreYuan: breakdown.coreTotal,
      deductibleWaiverYuan: breakdown.waiverFinal,
      commercialTotalYuan: breakdown.commercialTotal,
      totalAnnualPremiumYuan,
      monthlyEquivalentYuan,
      coverages,
      thirdPartyComparisons,
      fuelVsNev,
      claimForecast,
      diagnostics: {
        isOldCar: vehicleAgeYears >= 8 || depreciationRate >= 0.55,
        damageToValueRatioPct:
          actualVehicleValueYuan > 0 ? round2((breakdown.damageFinal / actualVehicleValueYuan) * 100) : 0,
        scratchOverAgeWarning: parsed.scratchEnabled && vehicleAgeYears > 3,
        theftOverlapNote: parsed.damageEnabled && parsed.theftEnabled,
        lowThirdPartyWarning: parsed.thirdPartyEnabled && parsed.thirdPartyCoverageWan < 200,
        missingThirdPartyWarning: !parsed.thirdPartyEnabled,
        oneClaimNextYearIncreaseYuan: oneClaimIncreaseYuan,
        oneClaimNextYearIncreasePct: oneClaimIncreasePct,
      },
    },
  }
}
