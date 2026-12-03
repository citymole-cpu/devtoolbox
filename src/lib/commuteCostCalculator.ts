export const MAX_ONE_WAY_DISTANCE_KM = 500
export const MAX_COMMUTE_DAYS_PER_MONTH = 31
export const MAX_CONSUMPTION_PER_100KM = 100
export const MAX_UNIT_PRICE_YUAN = 100
export const MAX_PARKING_MONTHLY_YUAN = 50_000
export const MAX_TOLL_ONE_WAY_YUAN = 2_000
export const MAX_TRANSIT_SINGLE_FARE_YUAN = 500
export const MAX_TRANSIT_MONTHLY_PASS_YUAN = 10_000
export const MAX_BIKE_PURCHASE_YUAN = 500_000
export const MIN_BIKE_AMORTIZATION_MONTHS = 1
export const MAX_BIKE_AMORTIZATION_MONTHS = 120
export const MAX_BIKE_MONTHLY_FEE_YUAN = 10_000
export const MIN_SPEED_KMH = 1
export const MAX_CAR_TRANSIT_SPEED_KMH = 200
export const MAX_BIKE_SPEED_KMH = 80

export type CarPowertrain = 'gas' | 'ev'
export type TransitBillingMode = 'single' | 'monthly_pass'
export type CommuteModeId = 'car' | 'transit' | 'bike'

export interface CommuteCostInput {
  oneWayDistanceKm: string
  commuteDaysPerMonth: string
  carPowertrain: CarPowertrain
  carConsumptionPer100Km: string
  carEnergyUnitPriceYuan: string
  carParkingMonthlyYuan: string
  carTollOneWayYuan: string
  carSpeedKmh: string
  transitBillingMode: TransitBillingMode
  transitSingleFareYuan: string
  transitMonthlyPassYuan: string
  transitSpeedKmh: string
  bikePurchasePriceYuan: string
  bikeAmortizationMonths: string
  bikeMonthlyChargeYuan: string
  bikeMonthlyMaintenanceYuan: string
  bikeSpeedKmh: string
}

export type CommuteCostErrorCode =
  | 'empty_distance'
  | 'invalid_distance'
  | 'distance_out_of_range'
  | 'empty_days'
  | 'invalid_days'
  | 'days_out_of_range'
  | 'empty_car_consumption'
  | 'invalid_car_consumption'
  | 'car_consumption_out_of_range'
  | 'empty_car_energy_price'
  | 'invalid_car_energy_price'
  | 'car_energy_price_out_of_range'
  | 'invalid_car_parking'
  | 'car_parking_out_of_range'
  | 'invalid_car_toll'
  | 'car_toll_out_of_range'
  | 'empty_car_speed'
  | 'invalid_car_speed'
  | 'car_speed_out_of_range'
  | 'empty_transit_single_fare'
  | 'invalid_transit_single_fare'
  | 'transit_single_fare_out_of_range'
  | 'empty_transit_monthly_pass'
  | 'invalid_transit_monthly_pass'
  | 'transit_monthly_pass_out_of_range'
  | 'empty_transit_speed'
  | 'invalid_transit_speed'
  | 'transit_speed_out_of_range'
  | 'invalid_bike_purchase'
  | 'bike_purchase_out_of_range'
  | 'empty_bike_amortization'
  | 'invalid_bike_amortization'
  | 'bike_amortization_out_of_range'
  | 'invalid_bike_charge'
  | 'bike_charge_out_of_range'
  | 'invalid_bike_maintenance'
  | 'bike_maintenance_out_of_range'
  | 'empty_bike_speed'
  | 'invalid_bike_speed'
  | 'bike_speed_out_of_range'

export interface CommuteCostError {
  code: CommuteCostErrorCode
}

export interface CarCostBreakdown {
  powertrain: CarPowertrain
  energyMonthlyYuan: number
  parkingMonthlyYuan: number
  tollMonthlyYuan: number
  monthlyCostYuan: number
  annualCostYuan: number
  costPerKmYuan: number | null
  oneWayMinutes: number
  monthlyHours: number
}

export interface TransitCostBreakdown {
  billingMode: TransitBillingMode
  fareMonthlyYuan: number
  monthlyCostYuan: number
  annualCostYuan: number
  effectivePerTripYuan: number | null
  costPerKmYuan: number | null
  oneWayMinutes: number
  monthlyHours: number
}

export interface BikeCostBreakdown {
  amortizationMonthlyYuan: number
  chargingMonthlyYuan: number
  maintenanceMonthlyYuan: number
  monthlyCostYuan: number
  annualCostYuan: number
  costPerKmYuan: number | null
  oneWayMinutes: number
  monthlyHours: number
}

export interface CarVsTransitComparison {
  monthlyDiffYuan: number
  annualDiffYuan: number
  cheaperSide: 'transit' | 'car' | 'tie'
  monthlySavingsYuan: number
  annualSavingsYuan: number
}

export interface CommuteCostResult {
  oneWayDistanceKm: number
  commuteDaysPerMonth: number
  monthlyDistanceKm: number
  annualDistanceKm: number
  car: CarCostBreakdown
  transit: TransitCostBreakdown
  bike: BikeCostBreakdown
  cheapestMode: CommuteModeId | 'tie'
  cheapestModes: CommuteModeId[]
  mostExpensiveModes: CommuteModeId[]
  monthlySavingsVsSecondBestYuan: number
  annualSavingsVsSecondBestYuan: number
  monthlySavingsVsCarYuan: number
  annualSavingsVsCarYuan: number
  carVsTransit: CarVsTransitComparison
  fastestModes: CommuteModeId[]
  fastestOneWayMinutes: number
}

export type CommuteCostOutcome =
  | { ok: true; data: CommuteCostResult }
  | { ok: false; errors: CommuteCostError[] }

/** Round a numeric value to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

/** Round a numeric value to 1 decimal place for commute time estimates. */
export function round1(value: number): number {
  return Math.round((value + 1e-9) * 10) / 10
}

function parseRequiredBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: CommuteCostErrorCode
    invalid: CommuteCostErrorCode
    range: CommuteCostErrorCode
  },
  requireInteger = false
): { value?: number; error?: CommuteCostErrorCode } {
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
  invalidCode: CommuteCostErrorCode,
  rangeCode: CommuteCostErrorCode
): { value?: number; error?: CommuteCostErrorCode } {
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

/**
 * Calculate and compare monthly & annual commuting costs and one-way travel times
 * across Driving (Car), Public Transit (Subway/Bus), and Cycling / E-bike.
 */
export function calculateCommuteCosts(input: CommuteCostInput): CommuteCostOutcome {
  const errors: CommuteCostError[] = []

  const dist = parseRequiredBounded(
    input.oneWayDistanceKm,
    0,
    MAX_ONE_WAY_DISTANCE_KM,
    false,
    {
      empty: 'empty_distance',
      invalid: 'invalid_distance',
      range: 'distance_out_of_range',
    }
  )
  if (dist.error) errors.push({ code: dist.error })

  const days = parseRequiredBounded(
    input.commuteDaysPerMonth,
    0,
    MAX_COMMUTE_DAYS_PER_MONTH,
    true,
    {
      empty: 'empty_days',
      invalid: 'invalid_days',
      range: 'days_out_of_range',
    },
    true
  )
  if (days.error) errors.push({ code: days.error })

  const carCons = parseRequiredBounded(
    input.carConsumptionPer100Km,
    0,
    MAX_CONSUMPTION_PER_100KM,
    false,
    {
      empty: 'empty_car_consumption',
      invalid: 'invalid_car_consumption',
      range: 'car_consumption_out_of_range',
    }
  )
  if (carCons.error) errors.push({ code: carCons.error })

  const carPrice = parseRequiredBounded(
    input.carEnergyUnitPriceYuan,
    0,
    MAX_UNIT_PRICE_YUAN,
    true,
    {
      empty: 'empty_car_energy_price',
      invalid: 'invalid_car_energy_price',
      range: 'car_energy_price_out_of_range',
    }
  )
  if (carPrice.error) errors.push({ code: carPrice.error })

  const carParking = parseOptionalBounded(
    input.carParkingMonthlyYuan,
    0,
    0,
    MAX_PARKING_MONTHLY_YUAN,
    'invalid_car_parking',
    'car_parking_out_of_range'
  )
  if (carParking.error) errors.push({ code: carParking.error })

  const carToll = parseOptionalBounded(
    input.carTollOneWayYuan,
    0,
    0,
    MAX_TOLL_ONE_WAY_YUAN,
    'invalid_car_toll',
    'car_toll_out_of_range'
  )
  if (carToll.error) errors.push({ code: carToll.error })

  const carSpeed = parseRequiredBounded(
    input.carSpeedKmh,
    MIN_SPEED_KMH,
    MAX_CAR_TRANSIT_SPEED_KMH,
    true,
    {
      empty: 'empty_car_speed',
      invalid: 'invalid_car_speed',
      range: 'car_speed_out_of_range',
    }
  )
  if (carSpeed.error) errors.push({ code: carSpeed.error })

  let transitSingleValue = 0
  let transitPassValue = 0
  if (input.transitBillingMode === 'single') {
    const singleFare = parseRequiredBounded(
      input.transitSingleFareYuan,
      0,
      MAX_TRANSIT_SINGLE_FARE_YUAN,
      true,
      {
        empty: 'empty_transit_single_fare',
        invalid: 'invalid_transit_single_fare',
        range: 'transit_single_fare_out_of_range',
      }
    )
    if (singleFare.error) {
      errors.push({ code: singleFare.error })
    } else if (singleFare.value !== undefined) {
      transitSingleValue = singleFare.value
    }
  } else {
    const monthlyPass = parseRequiredBounded(
      input.transitMonthlyPassYuan,
      0,
      MAX_TRANSIT_MONTHLY_PASS_YUAN,
      true,
      {
        empty: 'empty_transit_monthly_pass',
        invalid: 'invalid_transit_monthly_pass',
        range: 'transit_monthly_pass_out_of_range',
      }
    )
    if (monthlyPass.error) {
      errors.push({ code: monthlyPass.error })
    } else if (monthlyPass.value !== undefined) {
      transitPassValue = monthlyPass.value
    }
  }

  const transitSpeed = parseRequiredBounded(
    input.transitSpeedKmh,
    MIN_SPEED_KMH,
    MAX_CAR_TRANSIT_SPEED_KMH,
    true,
    {
      empty: 'empty_transit_speed',
      invalid: 'invalid_transit_speed',
      range: 'transit_speed_out_of_range',
    }
  )
  if (transitSpeed.error) errors.push({ code: transitSpeed.error })

  const bikePurchase = parseOptionalBounded(
    input.bikePurchasePriceYuan,
    0,
    0,
    MAX_BIKE_PURCHASE_YUAN,
    'invalid_bike_purchase',
    'bike_purchase_out_of_range'
  )
  if (bikePurchase.error) errors.push({ code: bikePurchase.error })

  let bikeAmortValue = 36
  if (
    bikePurchase.value !== undefined &&
    bikePurchase.value === 0 &&
    !input.bikeAmortizationMonths.trim()
  ) {
    bikeAmortValue = 36
  } else {
    const bikeAmort = parseRequiredBounded(
      input.bikeAmortizationMonths,
      MIN_BIKE_AMORTIZATION_MONTHS,
      MAX_BIKE_AMORTIZATION_MONTHS,
      true,
      {
        empty: 'empty_bike_amortization',
        invalid: 'invalid_bike_amortization',
        range: 'bike_amortization_out_of_range',
      },
      true
    )
    if (bikeAmort.error) {
      errors.push({ code: bikeAmort.error })
    } else if (bikeAmort.value !== undefined) {
      bikeAmortValue = bikeAmort.value
    }
  }

  const bikeCharge = parseOptionalBounded(
    input.bikeMonthlyChargeYuan,
    0,
    0,
    MAX_BIKE_MONTHLY_FEE_YUAN,
    'invalid_bike_charge',
    'bike_charge_out_of_range'
  )
  if (bikeCharge.error) errors.push({ code: bikeCharge.error })

  const bikeMaint = parseOptionalBounded(
    input.bikeMonthlyMaintenanceYuan,
    0,
    0,
    MAX_BIKE_MONTHLY_FEE_YUAN,
    'invalid_bike_maintenance',
    'bike_maintenance_out_of_range'
  )
  if (bikeMaint.error) errors.push({ code: bikeMaint.error })

  const bikeSpeed = parseRequiredBounded(
    input.bikeSpeedKmh,
    MIN_SPEED_KMH,
    MAX_BIKE_SPEED_KMH,
    true,
    {
      empty: 'empty_bike_speed',
      invalid: 'invalid_bike_speed',
      range: 'bike_speed_out_of_range',
    }
  )
  if (bikeSpeed.error) errors.push({ code: bikeSpeed.error })

  if (
    errors.length > 0 ||
    dist.value === undefined ||
    days.value === undefined ||
    carCons.value === undefined ||
    carPrice.value === undefined ||
    carParking.value === undefined ||
    carToll.value === undefined ||
    carSpeed.value === undefined ||
    transitSpeed.value === undefined ||
    bikePurchase.value === undefined ||
    bikeCharge.value === undefined ||
    bikeMaint.value === undefined ||
    bikeSpeed.value === undefined
  ) {
    return { ok: false, errors }
  }

  const oneWayDistanceKm = dist.value
  const commuteDaysPerMonth = days.value
  const monthlyDistanceKm = round2(oneWayDistanceKm * 2 * commuteDaysPerMonth)
  const annualDistanceKm = round2(monthlyDistanceKm * 12)

  // 1. Driving (Car)
  const carEnergyMonthlyYuan = round2((monthlyDistanceKm / 100) * carCons.value * carPrice.value)
  const carTollMonthlyYuan = round2(carToll.value * 2 * commuteDaysPerMonth)
  const carParkingMonthlyYuan = round2(carParking.value)
  const carMonthlyCostYuan = round2(carEnergyMonthlyYuan + carTollMonthlyYuan + carParkingMonthlyYuan)
  const carAnnualCostYuan = round2(carMonthlyCostYuan * 12)
  const carOneWayMinutes = round1((oneWayDistanceKm / carSpeed.value) * 60)
  const carMonthlyHours = round1((oneWayDistanceKm / carSpeed.value) * 2 * commuteDaysPerMonth)

  const car: CarCostBreakdown = {
    powertrain: input.carPowertrain,
    energyMonthlyYuan: carEnergyMonthlyYuan,
    parkingMonthlyYuan: carParkingMonthlyYuan,
    tollMonthlyYuan: carTollMonthlyYuan,
    monthlyCostYuan: carMonthlyCostYuan,
    annualCostYuan: carAnnualCostYuan,
    costPerKmYuan: monthlyDistanceKm > 0 ? round2(carMonthlyCostYuan / monthlyDistanceKm) : null,
    oneWayMinutes: carOneWayMinutes,
    monthlyHours: carMonthlyHours,
  }

  // 2. Public Transit (Subway / Bus)
  const fareMonthlyYuan =
    input.transitBillingMode === 'single'
      ? round2(transitSingleValue * 2 * commuteDaysPerMonth)
      : round2(transitPassValue)
  const transitMonthlyCostYuan = fareMonthlyYuan
  const transitAnnualCostYuan = round2(transitMonthlyCostYuan * 12)
  const transitOneWayMinutes = round1((oneWayDistanceKm / transitSpeed.value) * 60)
  const transitMonthlyHours = round1((oneWayDistanceKm / transitSpeed.value) * 2 * commuteDaysPerMonth)

  const transit: TransitCostBreakdown = {
    billingMode: input.transitBillingMode,
    fareMonthlyYuan,
    monthlyCostYuan: transitMonthlyCostYuan,
    annualCostYuan: transitAnnualCostYuan,
    effectivePerTripYuan:
      commuteDaysPerMonth > 0 ? round2(transitMonthlyCostYuan / (2 * commuteDaysPerMonth)) : null,
    costPerKmYuan: monthlyDistanceKm > 0 ? round2(transitMonthlyCostYuan / monthlyDistanceKm) : null,
    oneWayMinutes: transitOneWayMinutes,
    monthlyHours: transitMonthlyHours,
  }

  // 3. Cycling / E-bike
  const bikeAmortizationMonthlyYuan =
    bikePurchase.value > 0 ? round2(bikePurchase.value / bikeAmortValue) : 0
  const bikeChargingMonthlyYuan = commuteDaysPerMonth === 0 ? 0 : round2(bikeCharge.value)
  const bikeMaintenanceMonthlyYuan = round2(bikeMaint.value)
  const bikeMonthlyCostYuan = round2(
    bikeAmortizationMonthlyYuan + bikeChargingMonthlyYuan + bikeMaintenanceMonthlyYuan
  )
  const bikeAnnualCostYuan = round2(bikeMonthlyCostYuan * 12)
  const bikeOneWayMinutes = round1((oneWayDistanceKm / bikeSpeed.value) * 60)
  const bikeMonthlyHours = round1((oneWayDistanceKm / bikeSpeed.value) * 2 * commuteDaysPerMonth)

  const bike: BikeCostBreakdown = {
    amortizationMonthlyYuan: bikeAmortizationMonthlyYuan,
    chargingMonthlyYuan: bikeChargingMonthlyYuan,
    maintenanceMonthlyYuan: bikeMaintenanceMonthlyYuan,
    monthlyCostYuan: bikeMonthlyCostYuan,
    annualCostYuan: bikeAnnualCostYuan,
    costPerKmYuan: monthlyDistanceKm > 0 ? round2(bikeMonthlyCostYuan / monthlyDistanceKm) : null,
    oneWayMinutes: bikeOneWayMinutes,
    monthlyHours: bikeMonthlyHours,
  }

  // Cheapest & most expensive comparison
  const costEntries: Array<{ id: CommuteModeId; monthly: number }> = [
    { id: 'car', monthly: car.monthlyCostYuan },
    { id: 'transit', monthly: transit.monthlyCostYuan },
    { id: 'bike', monthly: bike.monthlyCostYuan },
  ]
  const minMonthly = Math.min(...costEntries.map(e => e.monthly))
  const maxMonthly = Math.max(...costEntries.map(e => e.monthly))
  const cheapestModes = costEntries
    .filter(e => Math.abs(e.monthly - minMonthly) < 0.005)
    .map(e => e.id)
  const mostExpensiveModes = costEntries
    .filter(e => Math.abs(e.monthly - maxMonthly) < 0.005)
    .map(e => e.id)
  const cheapestMode: CommuteModeId | 'tie' =
    cheapestModes.length === 1 ? cheapestModes[0] : 'tie'

  const sortedCosts = [...costEntries].sort((a, b) => a.monthly - b.monthly)
  const monthlySavingsVsSecondBestYuan = round2(sortedCosts[1].monthly - sortedCosts[0].monthly)
  const annualSavingsVsSecondBestYuan = round2(monthlySavingsVsSecondBestYuan * 12)
  const monthlySavingsVsCarYuan = round2(car.monthlyCostYuan - minMonthly)
  const annualSavingsVsCarYuan = round2(car.annualCostYuan - round2(minMonthly * 12))

  // Car vs Public Transit comparison
  const carVsTransitMonthlyDiffYuan = round2(car.monthlyCostYuan - transit.monthlyCostYuan)
  const carVsTransitAnnualDiffYuan = round2(car.annualCostYuan - transit.annualCostYuan)
  const cheaperSide: CarVsTransitComparison['cheaperSide'] =
    carVsTransitMonthlyDiffYuan > 0.005
      ? 'transit'
      : carVsTransitMonthlyDiffYuan < -0.005
      ? 'car'
      : 'tie'

  const carVsTransit: CarVsTransitComparison = {
    monthlyDiffYuan: carVsTransitMonthlyDiffYuan,
    annualDiffYuan: carVsTransitAnnualDiffYuan,
    cheaperSide,
    monthlySavingsYuan: round2(Math.abs(carVsTransitMonthlyDiffYuan)),
    annualSavingsYuan: round2(Math.abs(carVsTransitAnnualDiffYuan)),
  }

  // Fastest one-way travel time
  const timeEntries: Array<{ id: CommuteModeId; minutes: number }> = [
    { id: 'car', minutes: car.oneWayMinutes },
    { id: 'transit', minutes: transit.oneWayMinutes },
    { id: 'bike', minutes: bike.oneWayMinutes },
  ]
  const minMinutes = Math.min(...timeEntries.map(e => e.minutes))
  const fastestModes = timeEntries
    .filter(e => Math.abs(e.minutes - minMinutes) < 0.05)
    .map(e => e.id)

  return {
    ok: true,
    data: {
      oneWayDistanceKm,
      commuteDaysPerMonth,
      monthlyDistanceKm,
      annualDistanceKm,
      car,
      transit,
      bike,
      cheapestMode,
      cheapestModes,
      mostExpensiveModes,
      monthlySavingsVsSecondBestYuan,
      annualSavingsVsSecondBestYuan,
      monthlySavingsVsCarYuan,
      annualSavingsVsCarYuan,
      carVsTransit,
      fastestModes,
      fastestOneWayMinutes: minMinutes,
    },
  }
}
