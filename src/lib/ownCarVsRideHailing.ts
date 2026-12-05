export const HORIZON_YEARS = 5

export const MAX_CAR_PRICE_YUAN = 50_000_000
export const MAX_LOAN_YEARS = 10
export const MAX_LOAN_RATE_PERCENT = 30
export const MAX_ANNUAL_MILEAGE_KM = 300_000
export const MAX_CONSUMPTION_PER_100KM = 100
export const MAX_ENERGY_PRICE_YUAN = 100
export const MAX_ANNUAL_FEE_YUAN = 500_000
export const MAX_MONTHLY_PARKING_YUAN = 100_000
export const MAX_DEPRECIATION_RATE_PERCENT = 60
export const MAX_RIDE_PRICE_PER_KM = 100
export const MAX_MONTHLY_RIDE_TRIPS = 1_000
export const MAX_MONTHLY_RIDE_MILEAGE_KM = 30_000
export const MAX_RENTAL_DAILY_RATE_YUAN = 50_000
export const MAX_MONTHLY_RENTAL_DAYS = 31
export const MAX_HOURLY_WAGE_YUAN = 50_000
export const MAX_WAIT_MINUTES_PER_TRIP = 120
export const MAX_PARKING_SEARCH_MINUTES_PER_DAY = 180
export const MAX_RENTAL_PICKUP_MINUTES_PER_MONTH = 600

export type PowertrainType = 'gas' | 'ev'
export type TransportOptionId = 'own' | 'ride' | 'rental'

export interface OwnCarVsRideHailingInput {
  carPurchasePriceYuan: string
  downPaymentPercent: string
  loanYears: string
  loanAnnualRatePercent: string
  annualMileageKm: string
  powertrain: PowertrainType
  consumptionPer100Km: string
  energyUnitPriceYuan: string
  annualInsuranceYuan: string
  annualMaintenanceYuan: string
  monthlyParkingYuan: string
  annualDepreciationRatePercent: string
  rideHailingPricePerKm: string
  monthlyRideTrips: string
  syncRideMileageWithAnnual: boolean
  customMonthlyRideMileageKm: string
  rentalDailyRateYuan: string
  monthlyRentalDays: string
  hourlyWageYuan: string
  rideWaitMinutesPerTrip: string
  ownCarParkingSearchMinutesPerDay: string
  rentalPickupMinutesPerMonth: string
}

export type OwnCarVsRideHailingErrorCode =
  | 'empty_car_price'
  | 'invalid_car_price'
  | 'car_price_out_of_range'
  | 'empty_down_payment'
  | 'invalid_down_payment'
  | 'down_payment_out_of_range'
  | 'empty_loan_years'
  | 'invalid_loan_years'
  | 'loan_years_out_of_range'
  | 'loan_years_required_for_financing'
  | 'empty_loan_rate'
  | 'invalid_loan_rate'
  | 'loan_rate_out_of_range'
  | 'empty_annual_mileage'
  | 'invalid_annual_mileage'
  | 'annual_mileage_out_of_range'
  | 'empty_consumption'
  | 'invalid_consumption'
  | 'consumption_out_of_range'
  | 'empty_energy_price'
  | 'invalid_energy_price'
  | 'energy_price_out_of_range'
  | 'empty_insurance'
  | 'invalid_insurance'
  | 'insurance_out_of_range'
  | 'empty_maintenance'
  | 'invalid_maintenance'
  | 'maintenance_out_of_range'
  | 'empty_parking'
  | 'invalid_parking'
  | 'parking_out_of_range'
  | 'empty_depreciation'
  | 'invalid_depreciation'
  | 'depreciation_out_of_range'
  | 'empty_ride_price'
  | 'invalid_ride_price'
  | 'ride_price_out_of_range'
  | 'empty_ride_trips'
  | 'invalid_ride_trips'
  | 'ride_trips_out_of_range'
  | 'empty_custom_ride_mileage'
  | 'invalid_custom_ride_mileage'
  | 'custom_ride_mileage_out_of_range'
  | 'empty_rental_daily_rate'
  | 'invalid_rental_daily_rate'
  | 'rental_daily_rate_out_of_range'
  | 'empty_rental_days'
  | 'invalid_rental_days'
  | 'rental_days_out_of_range'
  | 'empty_hourly_wage'
  | 'invalid_hourly_wage'
  | 'hourly_wage_out_of_range'
  | 'invalid_wait_minutes'
  | 'wait_minutes_out_of_range'
  | 'invalid_parking_search_minutes'
  | 'parking_search_minutes_out_of_range'
  | 'invalid_rental_pickup_minutes'
  | 'rental_pickup_minutes_out_of_range'

export interface OwnCarVsRideHailingError {
  code: OwnCarVsRideHailingErrorCode
}

export interface OptionAnnualBreakdown {
  id: TransportOptionId
  annualCashCostYuan: number
  annualDepreciationYuan: number
  annualInterestYuan: number
  annualEnergyYuan: number
  annualFixedFeeYuan: number
  annualTimeCostYuan: number
  annualTotalCostYuan: number
  fiveYearTotalCostYuan: number
  effectiveCostPerKmYuan: number
}

export interface YearlyCurvePoint {
  year: number
  ownCarCumulativeNetYuan: number
  ownCarCumulativeCashYuan: number
  ownCarRemainingValueYuan: number
  ownCarRemainingLoanYuan: number
  rideHailingCumulativeYuan: number
  rentalCumulativeYuan: number
}

export interface MileagePoint {
  mileageKm: number
  ownCarAnnualYuan: number
  rideHailingAnnualYuan: number
  rentalAnnualYuan: number
  winner: TransportOptionId
}

export interface MileageOptimalSegment {
  fromKm: number
  toKm: number | null
  winner: TransportOptionId
}

export interface PairwiseCrossover {
  pair: 'own_vs_ride' | 'own_vs_rental' | 'ride_vs_rental'
  breakevenKm: number | null
  status: 'reachable' | 'always_first' | 'always_second' | 'parallel'
}

export type BreakevenStatus = 'reachable' | 'always_own' | 'never_own'

export interface OwnCarVsRideHailingResult {
  // Parsed key inputs
  carPurchasePriceYuan: number
  downPaymentPercent: number
  downPaymentYuan: number
  loanPrincipalYuan: number
  loanYears: number
  loanAnnualRatePercent: number
  monthlyLoanPaymentYuan: number
  fiveYearInterestYuan: number
  totalLoanInterestYuan: number
  annualMileageKm: number
  powertrain: PowertrainType
  consumptionPer100Km: number
  energyUnitPriceYuan: number
  ownCarEnergyPerKmYuan: number
  annualDepreciationRatePercent: number
  fiveYearResidualValueYuan: number
  fiveYearResidualRatePercent: number
  fiveYearDepreciationYuan: number
  effectiveRideAnnualMileageKm: number
  rideHailingPricePerKm: number
  monthlyRideTrips: number
  rentalDailyRateYuan: number
  monthlyRentalDays: number
  hourlyWageYuan: number

  // Option breakdowns
  ownCar: OptionAnnualBreakdown
  rideHailing: OptionAnnualBreakdown
  rental: OptionAnnualBreakdown
  rankedOptions: OptionAnnualBreakdown[]
  bestOption: TransportOptionId
  annualSavingsVsSecondYuan: number

  // Breakeven & crossovers
  ownVsRideBreakevenKm: number | null
  ownVsRideBreakevenStatus: BreakevenStatus
  ownVsBestAlternativeBreakevenKm: number | null
  ownVsBestAlternativeStatus: BreakevenStatus
  crossovers: PairwiseCrossover[]
  optimalSegments: MileageOptimalSegment[]
  mileageCurve: MileagePoint[]
  yearlyCurve: YearlyCurvePoint[]

  // Linear cost coefficients (Annual = fixed + varPerKm * M)
  ownFixedAnnualYuan: number
  ownVarPerKmYuan: number
  rideFixedAnnualYuan: number
  rideVarPerKmYuan: number
  rentalFixedAnnualYuan: number
  rentalVarPerKmYuan: number

  // Qualitative flags
  highParkingRatioFlag: boolean
  parkingShareOfOwnCarPercent: number
  timeCostShareOfRidePercent: number
}

export type OwnCarVsRideHailingOutcome =
  | { ok: true; data: OwnCarVsRideHailingResult }
  | { ok: false; errors: OwnCarVsRideHailingError[] }

export function createDefaultOwnCarVsRideHailingInput(): OwnCarVsRideHailingInput {
  return {
    carPurchasePriceYuan: '150000',
    downPaymentPercent: '30',
    loanYears: '3',
    loanAnnualRatePercent: '4.0',
    annualMileageKm: '12000',
    powertrain: 'gas',
    consumptionPer100Km: '7.5',
    energyUnitPriceYuan: '7.8',
    annualInsuranceYuan: '4500',
    annualMaintenanceYuan: '2500',
    monthlyParkingYuan: '500',
    annualDepreciationRatePercent: '12',
    rideHailingPricePerKm: '2.8',
    monthlyRideTrips: '40',
    syncRideMileageWithAnnual: true,
    customMonthlyRideMileageKm: '1000',
    rentalDailyRateYuan: '180',
    monthlyRentalDays: '8',
    hourlyWageYuan: '50',
    rideWaitMinutesPerTrip: '6',
    ownCarParkingSearchMinutesPerDay: '5',
    rentalPickupMinutesPerMonth: '40',
  }
}

export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + 1e-11) * 10_000) / 10_000
}

function parseRequiredNumber(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: OwnCarVsRideHailingErrorCode
    invalid: OwnCarVsRideHailingErrorCode
    range: OwnCarVsRideHailingErrorCode
  }
): { value?: number; error?: OwnCarVsRideHailingErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { error: codes.empty }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { error: codes.invalid }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) return { error: codes.range }
  return { value: num }
}

function parseOptionalNumber(
  raw: string,
  defaultValue: number,
  min: number,
  max: number,
  invalidCode: OwnCarVsRideHailingErrorCode,
  rangeCode: OwnCarVsRideHailingErrorCode
): { value?: number; error?: OwnCarVsRideHailingErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: defaultValue }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { error: invalidCode }
  if (num < min || num > max) return { error: rangeCode }
  return { value: num }
}

interface LoanScheduleSummary {
  monthlyPaymentYuan: number
  totalInterestYuan: number
  interestByYear: number[]
  remainingPrincipalByYear: number[]
}

function computeLoanSchedule(
  principal: number,
  loanYears: number,
  annualRatePercent: number
): LoanScheduleSummary {
  const interestByYear = Array(HORIZON_YEARS).fill(0)
  const remainingPrincipalByYear = Array(HORIZON_YEARS).fill(0)

  if (principal <= 0 || loanYears <= 0) {
    return {
      monthlyPaymentYuan: 0,
      totalInterestYuan: 0,
      interestByYear,
      remainingPrincipalByYear,
    }
  }

  const totalMonths = Math.round(loanYears * 12)
  const monthlyRate = annualRatePercent / 100 / 12
  let monthlyPayment = 0

  if (monthlyRate === 0) {
    monthlyPayment = principal / totalMonths
  } else {
    const factor = Math.pow(1 + monthlyRate, totalMonths)
    monthlyPayment = (principal * monthlyRate * factor) / (factor - 1)
  }

  let balance = principal
  let totalInterest = 0
  const maxSimulateMonths = Math.max(totalMonths, HORIZON_YEARS * 12)

  for (let m = 1; m <= maxSimulateMonths; m++) {
    if (m <= totalMonths && balance > 0) {
      const interest = balance * monthlyRate
      const principalPaid = Math.min(balance, monthlyPayment - interest)
      balance = Math.max(0, balance - principalPaid)
      totalInterest += interest

      const yearIdx = Math.floor((m - 1) / 12)
      if (yearIdx < HORIZON_YEARS) {
        interestByYear[yearIdx] += interest
      }
    }
    if (m % 12 === 0) {
      const yearIdx = m / 12 - 1
      if (yearIdx < HORIZON_YEARS) {
        remainingPrincipalByYear[yearIdx] = balance
      }
    }
  }

  return {
    monthlyPaymentYuan: monthlyPayment,
    totalInterestYuan: totalInterest,
    interestByYear,
    remainingPrincipalByYear,
  }
}

function solveLineIntersection(
  fixedA: number,
  varA: number,
  fixedB: number,
  varB: number,
  pair: PairwiseCrossover['pair']
): PairwiseCrossover {
  const varDiff = varB - varA
  const fixedDiff = fixedA - fixedB
  const EPS = 1e-6

  if (Math.abs(varDiff) < EPS) {
    if (Math.abs(fixedDiff) < 1e-2) {
      return { pair, breakevenKm: null, status: 'parallel' }
    }
    return {
      pair,
      breakevenKm: null,
      status: fixedDiff < 0 ? 'always_first' : 'always_second',
    }
  }

  const intersection = fixedDiff / varDiff
  if (intersection <= 0) {
    // At M > 0, check who is cheaper at M = 1000
    const costA = fixedA + varA * 1000
    const costB = fixedB + varB * 1000
    return {
      pair,
      breakevenKm: null,
      status: costA <= costB ? 'always_first' : 'always_second',
    }
  }

  return {
    pair,
    breakevenKm: round2(intersection),
    status: 'reachable',
  }
}

function computeOptimalSegments(
  lines: { id: TransportOptionId; fixed: number; slope: number }[]
): MileageOptimalSegment[] {
  const rawCuts: number[] = [0]
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const denom = lines[j].slope - lines[i].slope
      if (Math.abs(denom) > 1e-6) {
        const x = (lines[i].fixed - lines[j].fixed) / denom
        if (x > 1 && Number.isFinite(x) && x < 5_000_000) {
          rawCuts.push(Math.round(x))
        }
      }
    }
  }

  const cuts = [...new Set(rawCuts)].sort((a, b) => a - b)
  const segments: MileageOptimalSegment[] = []

  const evalWinnerAt = (m: number): TransportOptionId => {
    let bestId = lines[0].id
    let bestCost = lines[0].fixed + lines[0].slope * m
    for (let i = 1; i < lines.length; i++) {
      const cost = lines[i].fixed + lines[i].slope * m
      if (cost < bestCost - 1e-6) {
        bestCost = cost
        bestId = lines[i].id
      }
    }
    return bestId
  }

  for (let i = 0; i < cuts.length; i++) {
    const start = cuts[i]
    const end = i + 1 < cuts.length ? cuts[i + 1] : null
    const sampleM = end !== null ? (start + end) / 2 : start + 5000
    const winner = evalWinnerAt(sampleM)

    const prev = segments[segments.length - 1]
    if (prev && prev.winner === winner) {
      prev.toKm = end
    } else {
      segments.push({ fromKm: start, toKm: end, winner })
    }
  }

  return segments
}

export function calculateOwnCarVsRideHailing(
  input: OwnCarVsRideHailingInput
): OwnCarVsRideHailingOutcome {
  const errors: OwnCarVsRideHailingError[] = []

  const carPriceP = parseRequiredNumber(input.carPurchasePriceYuan, 0, MAX_CAR_PRICE_YUAN, false, {
    empty: 'empty_car_price',
    invalid: 'invalid_car_price',
    range: 'car_price_out_of_range',
  })
  if (carPriceP.error) errors.push({ code: carPriceP.error })

  const downPctP = parseRequiredNumber(input.downPaymentPercent, 0, 100, true, {
    empty: 'empty_down_payment',
    invalid: 'invalid_down_payment',
    range: 'down_payment_out_of_range',
  })
  if (downPctP.error) errors.push({ code: downPctP.error })

  const loanYearsP = parseRequiredNumber(input.loanYears, 0, MAX_LOAN_YEARS, true, {
    empty: 'empty_loan_years',
    invalid: 'invalid_loan_years',
    range: 'loan_years_out_of_range',
  })
  if (loanYearsP.error) errors.push({ code: loanYearsP.error })

  const loanRateP = parseRequiredNumber(input.loanAnnualRatePercent, 0, MAX_LOAN_RATE_PERCENT, true, {
    empty: 'empty_loan_rate',
    invalid: 'invalid_loan_rate',
    range: 'loan_rate_out_of_range',
  })
  if (loanRateP.error) errors.push({ code: loanRateP.error })

  const annualMileageP = parseRequiredNumber(input.annualMileageKm, 0, MAX_ANNUAL_MILEAGE_KM, false, {
    empty: 'empty_annual_mileage',
    invalid: 'invalid_annual_mileage',
    range: 'annual_mileage_out_of_range',
  })
  if (annualMileageP.error) errors.push({ code: annualMileageP.error })

  const consumptionP = parseRequiredNumber(input.consumptionPer100Km, 0, MAX_CONSUMPTION_PER_100KM, false, {
    empty: 'empty_consumption',
    invalid: 'invalid_consumption',
    range: 'consumption_out_of_range',
  })
  if (consumptionP.error) errors.push({ code: consumptionP.error })

  const energyPriceP = parseRequiredNumber(input.energyUnitPriceYuan, 0, MAX_ENERGY_PRICE_YUAN, true, {
    empty: 'empty_energy_price',
    invalid: 'invalid_energy_price',
    range: 'energy_price_out_of_range',
  })
  if (energyPriceP.error) errors.push({ code: energyPriceP.error })

  const insuranceP = parseRequiredNumber(input.annualInsuranceYuan, 0, MAX_ANNUAL_FEE_YUAN, true, {
    empty: 'empty_insurance',
    invalid: 'invalid_insurance',
    range: 'insurance_out_of_range',
  })
  if (insuranceP.error) errors.push({ code: insuranceP.error })

  const maintenanceP = parseRequiredNumber(input.annualMaintenanceYuan, 0, MAX_ANNUAL_FEE_YUAN, true, {
    empty: 'empty_maintenance',
    invalid: 'invalid_maintenance',
    range: 'maintenance_out_of_range',
  })
  if (maintenanceP.error) errors.push({ code: maintenanceP.error })

  const parkingP = parseRequiredNumber(input.monthlyParkingYuan, 0, MAX_MONTHLY_PARKING_YUAN, true, {
    empty: 'empty_parking',
    invalid: 'invalid_parking',
    range: 'parking_out_of_range',
  })
  if (parkingP.error) errors.push({ code: parkingP.error })

  const deprP = parseRequiredNumber(input.annualDepreciationRatePercent, 0, MAX_DEPRECIATION_RATE_PERCENT, true, {
    empty: 'empty_depreciation',
    invalid: 'invalid_depreciation',
    range: 'depreciation_out_of_range',
  })
  if (deprP.error) errors.push({ code: deprP.error })

  const ridePriceP = parseRequiredNumber(input.rideHailingPricePerKm, 0, MAX_RIDE_PRICE_PER_KM, false, {
    empty: 'empty_ride_price',
    invalid: 'invalid_ride_price',
    range: 'ride_price_out_of_range',
  })
  if (ridePriceP.error) errors.push({ code: ridePriceP.error })

  const rideTripsP = parseRequiredNumber(input.monthlyRideTrips, 0, MAX_MONTHLY_RIDE_TRIPS, true, {
    empty: 'empty_ride_trips',
    invalid: 'invalid_ride_trips',
    range: 'ride_trips_out_of_range',
  })
  if (rideTripsP.error) errors.push({ code: rideTripsP.error })

  let customRideMileageVal = 0
  if (!input.syncRideMileageWithAnnual) {
    const customRideP = parseRequiredNumber(
      input.customMonthlyRideMileageKm,
      0,
      MAX_MONTHLY_RIDE_MILEAGE_KM,
      true,
      {
        empty: 'empty_custom_ride_mileage',
        invalid: 'invalid_custom_ride_mileage',
        range: 'custom_ride_mileage_out_of_range',
      }
    )
    if (customRideP.error) errors.push({ code: customRideP.error })
    else customRideMileageVal = customRideP.value!
  }

  const rentalDailyP = parseRequiredNumber(input.rentalDailyRateYuan, 0, MAX_RENTAL_DAILY_RATE_YUAN, true, {
    empty: 'empty_rental_daily_rate',
    invalid: 'invalid_rental_daily_rate',
    range: 'rental_daily_rate_out_of_range',
  })
  if (rentalDailyP.error) errors.push({ code: rentalDailyP.error })

  const rentalDaysP = parseRequiredNumber(input.monthlyRentalDays, 0, MAX_MONTHLY_RENTAL_DAYS, true, {
    empty: 'empty_rental_days',
    invalid: 'invalid_rental_days',
    range: 'rental_days_out_of_range',
  })
  if (rentalDaysP.error) errors.push({ code: rentalDaysP.error })

  const wageP = parseRequiredNumber(input.hourlyWageYuan, 0, MAX_HOURLY_WAGE_YUAN, true, {
    empty: 'empty_hourly_wage',
    invalid: 'invalid_hourly_wage',
    range: 'hourly_wage_out_of_range',
  })
  if (wageP.error) errors.push({ code: wageP.error })

  const waitMinP = parseOptionalNumber(
    input.rideWaitMinutesPerTrip,
    6,
    0,
    MAX_WAIT_MINUTES_PER_TRIP,
    'invalid_wait_minutes',
    'wait_minutes_out_of_range'
  )
  if (waitMinP.error) errors.push({ code: waitMinP.error })

  const parkSearchMinP = parseOptionalNumber(
    input.ownCarParkingSearchMinutesPerDay,
    5,
    0,
    MAX_PARKING_SEARCH_MINUTES_PER_DAY,
    'invalid_parking_search_minutes',
    'parking_search_minutes_out_of_range'
  )
  if (parkSearchMinP.error) errors.push({ code: parkSearchMinP.error })

  const pickupMinP = parseOptionalNumber(
    input.rentalPickupMinutesPerMonth,
    40,
    0,
    MAX_RENTAL_PICKUP_MINUTES_PER_MONTH,
    'invalid_rental_pickup_minutes',
    'rental_pickup_minutes_out_of_range'
  )
  if (pickupMinP.error) errors.push({ code: pickupMinP.error })

  if (
    downPctP.value !== undefined &&
    loanYearsP.value !== undefined &&
    downPctP.value < 100 &&
    loanYearsP.value === 0
  ) {
    errors.push({ code: 'loan_years_required_for_financing' })
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const carPrice = carPriceP.value!
  const downPct = downPctP.value!
  const loanYears = loanYearsP.value!
  const loanRate = loanRateP.value!
  const annualMileage = annualMileageP.value!
  const consumption = consumptionP.value!
  const energyPrice = energyPriceP.value!
  const annualInsurance = insuranceP.value!
  const annualMaintenance = maintenanceP.value!
  const monthlyParking = parkingP.value!
  const deprRate = deprP.value!
  const ridePricePerKm = ridePriceP.value!
  const monthlyRideTrips = rideTripsP.value!
  const rentalDailyRate = rentalDailyP.value!
  const monthlyRentalDays = rentalDaysP.value!
  const hourlyWage = wageP.value!
  const waitMinPerTrip = waitMinP.value!
  const parkSearchMinPerDay = parkSearchMinP.value!
  const pickupMinPerMonth = pickupMinP.value!

  // Loan & financing
  const downPaymentYuan = carPrice * (downPct / 100)
  const loanPrincipalYuan = Math.max(0, carPrice - downPaymentYuan)
  const loanSchedule = computeLoanSchedule(loanPrincipalYuan, loanYears, loanRate)
  const fiveYearInterestYuan = loanSchedule.interestByYear.reduce((a, b) => a + b, 0)

  // Depreciation over 5-year horizon (declining balance)
  const deprFactor = 1 - deprRate / 100
  const fiveYearResidualValueYuan = carPrice * Math.pow(deprFactor, HORIZON_YEARS)
  const fiveYearResidualRatePercent = (fiveYearResidualValueYuan / carPrice) * 100
  const fiveYearDepreciationYuan = carPrice - fiveYearResidualValueYuan

  // Energy per km
  const ownCarEnergyPerKmYuan = (consumption / 100) * energyPrice
  const ownAnnualEnergyYuan = annualMileage * ownCarEnergyPerKmYuan
  const ownAnnualParkingYuan = monthlyParking * 12
  // Assume ~300 driving days per year for parking search time cost
  const ownAnnualTimeCostYuan = (300 * (parkSearchMinPerDay / 60)) * hourlyWage

  const ownAvgDeprPerYear = fiveYearDepreciationYuan / HORIZON_YEARS
  const ownAvgInterestPerYear = fiveYearInterestYuan / HORIZON_YEARS
  const ownAnnualCashFixed = annualInsurance + annualMaintenance + ownAnnualParkingYuan
  const ownFixedAnnualYuan =
    ownAvgDeprPerYear + ownAvgInterestPerYear + ownAnnualCashFixed + ownAnnualTimeCostYuan
  const ownVarPerKmYuan = ownCarEnergyPerKmYuan
  const ownAnnualTotalYuan = ownFixedAnnualYuan + ownVarPerKmYuan * annualMileage
  const ownFiveYearTotalYuan = ownAnnualTotalYuan * HORIZON_YEARS

  const ownCar: OptionAnnualBreakdown = {
    id: 'own',
    annualCashCostYuan: round2(ownAnnualEnergyYuan + ownAnnualCashFixed),
    annualDepreciationYuan: round2(ownAvgDeprPerYear),
    annualInterestYuan: round2(ownAvgInterestPerYear),
    annualEnergyYuan: round2(ownAnnualEnergyYuan),
    annualFixedFeeYuan: round2(ownAnnualCashFixed),
    annualTimeCostYuan: round2(ownAnnualTimeCostYuan),
    annualTotalCostYuan: round2(ownAnnualTotalYuan),
    fiveYearTotalCostYuan: round2(ownFiveYearTotalYuan),
    effectiveCostPerKmYuan: round4(ownAnnualTotalYuan / annualMileage),
  }

  // Ride-hailing
  const effectiveRideAnnualMileageKm = input.syncRideMileageWithAnnual
    ? annualMileage
    : customRideMileageVal * 12
  const rideAnnualEnergyOrFareYuan = effectiveRideAnnualMileageKm * ridePricePerKm
  const rideAnnualTimeCostYuan = monthlyRideTrips * 12 * (waitMinPerTrip / 60) * hourlyWage
  const rideAnnualTotalYuan = rideAnnualEnergyOrFareYuan + rideAnnualTimeCostYuan

  // For mileage-crossover curve, ride-hailing scales with annual mileage M
  const rideFixedAnnualYuan = rideAnnualTimeCostYuan
  const rideVarPerKmYuan = ridePricePerKm

  const rideHailing: OptionAnnualBreakdown = {
    id: 'ride',
    annualCashCostYuan: round2(rideAnnualEnergyOrFareYuan),
    annualDepreciationYuan: 0,
    annualInterestYuan: 0,
    annualEnergyYuan: round2(rideAnnualEnergyOrFareYuan),
    annualFixedFeeYuan: 0,
    annualTimeCostYuan: round2(rideAnnualTimeCostYuan),
    annualTotalCostYuan: round2(rideAnnualTotalYuan),
    fiveYearTotalCostYuan: round2(rideAnnualTotalYuan * HORIZON_YEARS),
    effectiveCostPerKmYuan:
      effectiveRideAnnualMileageKm > 0
        ? round4(rideAnnualTotalYuan / effectiveRideAnnualMileageKm)
        : 0,
  }

  // Rental (daily rent * days/month * 12 + fuel/charging for driven mileage + pickup/return time)
  const rentalAnnualRentYuan = rentalDailyRate * monthlyRentalDays * 12
  const rentalAnnualEnergyYuan = annualMileage * ownCarEnergyPerKmYuan
  const rentalAnnualTimeCostYuan = 12 * (pickupMinPerMonth / 60) * hourlyWage
  const rentalFixedAnnualYuan = rentalAnnualRentYuan + rentalAnnualTimeCostYuan
  const rentalVarPerKmYuan = ownCarEnergyPerKmYuan
  const rentalAnnualTotalYuan = rentalFixedAnnualYuan + rentalVarPerKmYuan * annualMileage

  const rental: OptionAnnualBreakdown = {
    id: 'rental',
    annualCashCostYuan: round2(rentalAnnualRentYuan + rentalAnnualEnergyYuan),
    annualDepreciationYuan: 0,
    annualInterestYuan: 0,
    annualEnergyYuan: round2(rentalAnnualEnergyYuan),
    annualFixedFeeYuan: round2(rentalAnnualRentYuan),
    annualTimeCostYuan: round2(rentalAnnualTimeCostYuan),
    annualTotalCostYuan: round2(rentalAnnualTotalYuan),
    fiveYearTotalCostYuan: round2(rentalAnnualTotalYuan * HORIZON_YEARS),
    effectiveCostPerKmYuan: round4(rentalAnnualTotalYuan / annualMileage),
  }

  const rankedOptions = [ownCar, rideHailing, rental].sort(
    (a, b) => a.annualTotalCostYuan - b.annualTotalCostYuan
  )
  const bestOption = rankedOptions[0].id
  const annualSavingsVsSecondYuan = round2(
    rankedOptions[1].annualTotalCostYuan - rankedOptions[0].annualTotalCostYuan
  )

  // Pairwise crossovers across M
  const ownVsRideCross = solveLineIntersection(
    ownFixedAnnualYuan,
    ownVarPerKmYuan,
    rideFixedAnnualYuan,
    rideVarPerKmYuan,
    'own_vs_ride'
  )
  const ownVsRentalCross = solveLineIntersection(
    ownFixedAnnualYuan,
    ownVarPerKmYuan,
    rentalFixedAnnualYuan,
    rentalVarPerKmYuan,
    'own_vs_rental'
  )
  const rideVsRentalCross = solveLineIntersection(
    rideFixedAnnualYuan,
    rideVarPerKmYuan,
    rentalFixedAnnualYuan,
    rentalVarPerKmYuan,
    'ride_vs_rental'
  )

  const ownVsRideBreakevenStatus: BreakevenStatus =
    ownVsRideCross.status === 'reachable'
      ? 'reachable'
      : ownVsRideCross.status === 'always_first'
      ? 'always_own'
      : 'never_own'

  const optimalSegments = computeOptimalSegments([
    { id: 'own', fixed: ownFixedAnnualYuan, slope: ownVarPerKmYuan },
    { id: 'ride', fixed: rideFixedAnnualYuan, slope: rideVarPerKmYuan },
    { id: 'rental', fixed: rentalFixedAnnualYuan, slope: rentalVarPerKmYuan },
  ])

  // Determine overall threshold above which Own Car beats BOTH Ride-Hailing and Rental
  const ownSegment = optimalSegments.find(s => s.winner === 'own' && s.toKm === null)
  let ownVsBestAlternativeBreakevenKm: number | null = null
  let ownVsBestAlternativeStatus: BreakevenStatus = 'never_own'
  if (ownSegment) {
    if (ownSegment.fromKm === 0) {
      ownVsBestAlternativeStatus = 'always_own'
    } else {
      ownVsBestAlternativeBreakevenKm = round2(ownSegment.fromKm)
      ownVsBestAlternativeStatus = 'reachable'
    }
  }

  // Mileage curve samples (0 to max(35000, 1.8 * annualMileage, 1.4 * breakeven))
  const maxSampleCandidates = [35000, annualMileage * 1.8]
  if (ownVsRideCross.breakevenKm !== null && ownVsRideCross.breakevenKm < 150_000) {
    maxSampleCandidates.push(ownVsRideCross.breakevenKm * 1.4)
  }
  const maxChartKm = Math.min(
    MAX_ANNUAL_MILEAGE_KM,
    Math.max(20_000, Math.ceil(Math.max(...maxSampleCandidates) / 5000) * 5000)
  )
  const stepCount = 10
  const mileageCurve: MileagePoint[] = []
  for (let i = 0; i <= stepCount; i++) {
    const m = Math.round((maxChartKm * i) / stepCount)
    const ownC = ownFixedAnnualYuan + ownVarPerKmYuan * m
    const rideC = rideFixedAnnualYuan + rideVarPerKmYuan * m
    const rentalC = rentalFixedAnnualYuan + rentalVarPerKmYuan * m
    let winner: TransportOptionId = 'own'
    if (rideC < ownC && rideC <= rentalC) winner = 'ride'
    else if (rentalC < ownC && rentalC < rideC) winner = 'rental'
    mileageCurve.push({
      mileageKm: m,
      ownCarAnnualYuan: round2(ownC),
      rideHailingAnnualYuan: round2(rideC),
      rentalAnnualYuan: round2(rentalC),
      winner,
    })
  }

  // 5-year cumulative holding curve
  const yearlyCurve: YearlyCurvePoint[] = []
  let cumInterest = 0
  let cumPrincipalPaid = 0
  let cumOwnCashOp = 0
  let cumOwnTime = 0
  const monthlyPayment = loanSchedule.monthlyPaymentYuan

  for (let y = 1; y <= HORIZON_YEARS; y++) {
    const yearInterest = loanSchedule.interestByYear[y - 1]
    cumInterest += yearInterest
    const prevRemLoan = y === 1 ? loanPrincipalYuan : loanSchedule.remainingPrincipalByYear[y - 2]
    const currRemLoan = loanSchedule.remainingPrincipalByYear[y - 1]
    cumPrincipalPaid += Math.max(0, prevRemLoan - currRemLoan)

    cumOwnCashOp += ownAnnualEnergyYuan + ownAnnualCashFixed
    cumOwnTime += ownAnnualTimeCostYuan

    const remainingValue = carPrice * Math.pow(deprFactor, y)
    const cumDepr = carPrice - remainingValue
    const ownCumNet = cumDepr + cumInterest + cumOwnCashOp + cumOwnTime
    const ownCumCash = downPaymentYuan + cumPrincipalPaid + cumInterest + cumOwnCashOp

    yearlyCurve.push({
      year: y,
      ownCarCumulativeNetYuan: round2(ownCumNet),
      ownCarCumulativeCashYuan: round2(ownCumCash),
      ownCarRemainingValueYuan: round2(remainingValue),
      ownCarRemainingLoanYuan: round2(currRemLoan),
      rideHailingCumulativeYuan: round2(rideAnnualTotalYuan * y),
      rentalCumulativeYuan: round2(rentalAnnualTotalYuan * y),
    })
  }
  void monthlyPayment

  const parkingShareOfOwnCarPercent =
    ownAnnualTotalYuan > 0 ? round2((ownAnnualParkingYuan / ownAnnualTotalYuan) * 100) : 0
  const timeCostShareOfRidePercent =
    rideAnnualTotalYuan > 0 ? round2((rideAnnualTimeCostYuan / rideAnnualTotalYuan) * 100) : 0
  const highParkingRatioFlag = parkingShareOfOwnCarPercent >= 25 || monthlyParking >= 1200

  return {
    ok: true,
    data: {
      carPurchasePriceYuan: round2(carPrice),
      downPaymentPercent: round2(downPct),
      downPaymentYuan: round2(downPaymentYuan),
      loanPrincipalYuan: round2(loanPrincipalYuan),
      loanYears: round2(loanYears),
      loanAnnualRatePercent: round2(loanRate),
      monthlyLoanPaymentYuan: round2(loanSchedule.monthlyPaymentYuan),
      fiveYearInterestYuan: round2(fiveYearInterestYuan),
      totalLoanInterestYuan: round2(loanSchedule.totalInterestYuan),
      annualMileageKm: round2(annualMileage),
      powertrain: input.powertrain,
      consumptionPer100Km: round2(consumption),
      energyUnitPriceYuan: round2(energyPrice),
      ownCarEnergyPerKmYuan: round4(ownCarEnergyPerKmYuan),
      annualDepreciationRatePercent: round2(deprRate),
      fiveYearResidualValueYuan: round2(fiveYearResidualValueYuan),
      fiveYearResidualRatePercent: round2(fiveYearResidualRatePercent),
      fiveYearDepreciationYuan: round2(fiveYearDepreciationYuan),
      effectiveRideAnnualMileageKm: round2(effectiveRideAnnualMileageKm),
      rideHailingPricePerKm: round2(ridePricePerKm),
      monthlyRideTrips: round2(monthlyRideTrips),
      rentalDailyRateYuan: round2(rentalDailyRate),
      monthlyRentalDays: round2(monthlyRentalDays),
      hourlyWageYuan: round2(hourlyWage),
      ownCar,
      rideHailing,
      rental,
      rankedOptions,
      bestOption,
      annualSavingsVsSecondYuan,
      ownVsRideBreakevenKm: ownVsRideCross.breakevenKm,
      ownVsRideBreakevenStatus,
      ownVsBestAlternativeBreakevenKm,
      ownVsBestAlternativeStatus,
      crossovers: [ownVsRideCross, ownVsRentalCross, rideVsRentalCross],
      optimalSegments,
      mileageCurve,
      yearlyCurve,
      ownFixedAnnualYuan: round2(ownFixedAnnualYuan),
      ownVarPerKmYuan: round4(ownVarPerKmYuan),
      rideFixedAnnualYuan: round2(rideFixedAnnualYuan),
      rideVarPerKmYuan: round4(rideVarPerKmYuan),
      rentalFixedAnnualYuan: round2(rentalFixedAnnualYuan),
      rentalVarPerKmYuan: round4(rentalVarPerKmYuan),
      highParkingRatioFlag,
      parkingShareOfOwnCarPercent,
      timeCostShareOfRidePercent,
    },
  }
}
