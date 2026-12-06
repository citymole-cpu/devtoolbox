export const HOLDING_YEARS = 5
export const MAX_PRICE_YUAN = 20_000_000
export const MAX_TAX_REG_YUAN = 5_000_000
export const MAX_SUBSIDY_YUAN = 2_000_000
export const MAX_ANNUAL_FEE_YUAN = 1_000_000
export const MAX_ANNUAL_MILEAGE_KM = 500_000
export const MAX_CONSUMPTION = 100
export const MAX_UNIT_PRICE = 100

export type PowertrainType = 'bev' | 'phev' | 'ice'

export type SensitivityTier = 'low' | 'low_mid' | 'medium' | 'med_high' | 'high'

export const SENSITIVITY_TIERS: Array<{ tier: SensitivityTier; annualMileageKm: number }> = [
  { tier: 'low', annualMileageKm: 5000 },
  { tier: 'low_mid', annualMileageKm: 10000 },
  { tier: 'medium', annualMileageKm: 15000 },
  { tier: 'med_high', annualMileageKm: 20000 },
  { tier: 'high', annualMileageKm: 30000 },
]

export interface EvPurchaseCostRawInput {
  annualMileageKm: string
  homeElectricityPrice: string
  publicElectricityPrice: string
  homeChargeSharePercent: string
  fuelPricePerLiter: string

  bevPriceYuan: string
  bevTaxAndRegYuan: string
  bevNationalSubsidyYuan: string
  bevLocalSubsidyYuan: string
  bevAnnualInsuranceYuan: string
  bevAnnualMaintenanceYuan: string
  bevElecConsumptionKwhPer100Km: string
  bevResidualRatePercent: string

  phevPriceYuan: string
  phevTaxAndRegYuan: string
  phevNationalSubsidyYuan: string
  phevLocalSubsidyYuan: string
  phevAnnualInsuranceYuan: string
  phevAnnualMaintenanceYuan: string
  phevElecConsumptionKwhPer100Km: string
  phevFuelConsumptionLPer100Km: string
  phevElecSharePercent: string
  phevResidualRatePercent: string

  icePriceYuan: string
  iceTaxAndRegYuan: string
  iceAnnualInsuranceYuan: string
  iceAnnualMaintenanceYuan: string
  iceFuelConsumptionLPer100Km: string
  iceResidualRatePercent: string
}

export interface EvPurchasePreset {
  id: string
  raw: EvPurchaseCostRawInput
}

export const EV_PURCHASE_PRESETS: EvPurchasePreset[] = [
  {
    id: 'family-150k',
    raw: {
      annualMileageKm: '15000',
      homeElectricityPrice: '0.55',
      publicElectricityPrice: '1.50',
      homeChargeSharePercent: '75',
      fuelPricePerLiter: '7.80',

      bevPriceYuan: '150000',
      bevTaxAndRegYuan: '1000',
      bevNationalSubsidyYuan: '5000',
      bevLocalSubsidyYuan: '3000',
      bevAnnualInsuranceYuan: '5800',
      bevAnnualMaintenanceYuan: '800',
      bevElecConsumptionKwhPer100Km: '14.5',
      bevResidualRatePercent: '40',

      phevPriceYuan: '138000',
      phevTaxAndRegYuan: '1000',
      phevNationalSubsidyYuan: '3000',
      phevLocalSubsidyYuan: '2000',
      phevAnnualInsuranceYuan: '5300',
      phevAnnualMaintenanceYuan: '1600',
      phevElecConsumptionKwhPer100Km: '16.0',
      phevFuelConsumptionLPer100Km: '4.8',
      phevElecSharePercent: '65',
      phevResidualRatePercent: '45',

      icePriceYuan: '112000',
      iceTaxAndRegYuan: '11000',
      iceAnnualInsuranceYuan: '4400',
      iceAnnualMaintenanceYuan: '2000',
      iceFuelConsumptionLPer100Km: '7.6',
      iceResidualRatePercent: '54',
    },
  },
  {
    id: 'commute-100k',
    raw: {
      annualMileageKm: '12000',
      homeElectricityPrice: '0.45',
      publicElectricityPrice: '1.40',
      homeChargeSharePercent: '85',
      fuelPricePerLiter: '7.80',

      bevPriceYuan: '105000',
      bevTaxAndRegYuan: '800',
      bevNationalSubsidyYuan: '12000',
      bevLocalSubsidyYuan: '4000',
      bevAnnualInsuranceYuan: '4800',
      bevAnnualMaintenanceYuan: '600',
      bevElecConsumptionKwhPer100Km: '12.8',
      bevResidualRatePercent: '38',

      phevPriceYuan: '99800',
      phevTaxAndRegYuan: '800',
      phevNationalSubsidyYuan: '10000',
      phevLocalSubsidyYuan: '3000',
      phevAnnualInsuranceYuan: '4600',
      phevAnnualMaintenanceYuan: '1300',
      phevElecConsumptionKwhPer100Km: '14.5',
      phevFuelConsumptionLPer100Km: '4.2',
      phevElecSharePercent: '70',
      phevResidualRatePercent: '44',

      icePriceYuan: '92000',
      iceTaxAndRegYuan: '9000',
      iceAnnualInsuranceYuan: '4000',
      iceAnnualMaintenanceYuan: '1700',
      iceFuelConsumptionLPer100Km: '6.8',
      iceResidualRatePercent: '50',
    },
  },
  {
    id: 'suv-250k',
    raw: {
      annualMileageKm: '20000',
      homeElectricityPrice: '0.55',
      publicElectricityPrice: '1.55',
      homeChargeSharePercent: '70',
      fuelPricePerLiter: '8.30',

      bevPriceYuan: '255000',
      bevTaxAndRegYuan: '1500',
      bevNationalSubsidyYuan: '10000',
      bevLocalSubsidyYuan: '5000',
      bevAnnualInsuranceYuan: '7600',
      bevAnnualMaintenanceYuan: '1100',
      bevElecConsumptionKwhPer100Km: '17.2',
      bevResidualRatePercent: '41',

      phevPriceYuan: '245000',
      phevTaxAndRegYuan: '1500',
      phevNationalSubsidyYuan: '8000',
      phevLocalSubsidyYuan: '4000',
      phevAnnualInsuranceYuan: '7200',
      phevAnnualMaintenanceYuan: '2200',
      phevElecConsumptionKwhPer100Km: '19.5',
      phevFuelConsumptionLPer100Km: '6.2',
      phevElecSharePercent: '60',
      phevResidualRatePercent: '46',

      icePriceYuan: '225000',
      iceTaxAndRegYuan: '21500',
      iceAnnualInsuranceYuan: '6200',
      iceAnnualMaintenanceYuan: '3200',
      iceFuelConsumptionLPer100Km: '9.4',
      iceResidualRatePercent: '53',
    },
  },
  {
    id: 'public-charge-only',
    raw: {
      annualMileageKm: '15000',
      homeElectricityPrice: '0.55',
      publicElectricityPrice: '1.75',
      homeChargeSharePercent: '0',
      fuelPricePerLiter: '7.80',

      bevPriceYuan: '155000',
      bevTaxAndRegYuan: '1000',
      bevNationalSubsidyYuan: '0',
      bevLocalSubsidyYuan: '0',
      bevAnnualInsuranceYuan: '5800',
      bevAnnualMaintenanceYuan: '800',
      bevElecConsumptionKwhPer100Km: '15.5',
      bevResidualRatePercent: '40',

      phevPriceYuan: '142000',
      phevTaxAndRegYuan: '1000',
      phevNationalSubsidyYuan: '0',
      phevLocalSubsidyYuan: '0',
      phevAnnualInsuranceYuan: '5300',
      phevAnnualMaintenanceYuan: '1600',
      phevElecConsumptionKwhPer100Km: '16.5',
      phevFuelConsumptionLPer100Km: '4.6',
      phevElecSharePercent: '35',
      phevResidualRatePercent: '46',

      icePriceYuan: '122000',
      iceTaxAndRegYuan: '12000',
      iceAnnualInsuranceYuan: '4500',
      iceAnnualMaintenanceYuan: '2000',
      iceFuelConsumptionLPer100Km: '7.5',
      iceResidualRatePercent: '54',
    },
  },
]

export type EvPurchaseErrorCode =
  | 'empty_annual_mileage'
  | 'invalid_annual_mileage'
  | 'annual_mileage_out_of_range'
  | 'empty_home_elec_price'
  | 'invalid_home_elec_price'
  | 'home_elec_price_out_of_range'
  | 'empty_public_elec_price'
  | 'invalid_public_elec_price'
  | 'public_elec_price_out_of_range'
  | 'invalid_home_charge_share'
  | 'home_charge_share_out_of_range'
  | 'empty_fuel_price'
  | 'invalid_fuel_price'
  | 'fuel_price_out_of_range'
  | 'empty_bev_price'
  | 'invalid_bev_price'
  | 'bev_price_out_of_range'
  | 'invalid_bev_tax_reg'
  | 'bev_tax_reg_out_of_range'
  | 'invalid_bev_national_subsidy'
  | 'bev_national_subsidy_out_of_range'
  | 'invalid_bev_local_subsidy'
  | 'bev_local_subsidy_out_of_range'
  | 'invalid_bev_insurance'
  | 'bev_insurance_out_of_range'
  | 'invalid_bev_maintenance'
  | 'bev_maintenance_out_of_range'
  | 'empty_bev_elec_consumption'
  | 'invalid_bev_elec_consumption'
  | 'bev_elec_consumption_out_of_range'
  | 'invalid_bev_residual_rate'
  | 'bev_residual_rate_out_of_range'
  | 'empty_phev_price'
  | 'invalid_phev_price'
  | 'phev_price_out_of_range'
  | 'invalid_phev_tax_reg'
  | 'phev_tax_reg_out_of_range'
  | 'invalid_phev_national_subsidy'
  | 'phev_national_subsidy_out_of_range'
  | 'invalid_phev_local_subsidy'
  | 'phev_local_subsidy_out_of_range'
  | 'invalid_phev_insurance'
  | 'phev_insurance_out_of_range'
  | 'invalid_phev_maintenance'
  | 'phev_maintenance_out_of_range'
  | 'empty_phev_elec_consumption'
  | 'invalid_phev_elec_consumption'
  | 'phev_elec_consumption_out_of_range'
  | 'empty_phev_fuel_consumption'
  | 'invalid_phev_fuel_consumption'
  | 'phev_fuel_consumption_out_of_range'
  | 'invalid_phev_elec_share'
  | 'phev_elec_share_out_of_range'
  | 'invalid_phev_residual_rate'
  | 'phev_residual_rate_out_of_range'
  | 'empty_ice_price'
  | 'invalid_ice_price'
  | 'ice_price_out_of_range'
  | 'invalid_ice_tax_reg'
  | 'ice_tax_reg_out_of_range'
  | 'invalid_ice_insurance'
  | 'ice_insurance_out_of_range'
  | 'invalid_ice_maintenance'
  | 'ice_maintenance_out_of_range'
  | 'empty_ice_fuel_consumption'
  | 'invalid_ice_fuel_consumption'
  | 'ice_fuel_consumption_out_of_range'
  | 'invalid_ice_residual_rate'
  | 'ice_residual_rate_out_of_range'

export interface EvPurchaseError {
  code: EvPurchaseErrorCode
}

export interface VehicleTcoBreakdown {
  type: PowertrainType
  purchasePriceYuan: number
  taxAndRegYuan: number
  nationalSubsidyYuan: number
  localSubsidyYuan: number
  subsidyTotalYuan: number
  netUpfrontYuan: number
  annualEnergyYuan: number
  energyCostPerKmYuan: number
  fiveYearEnergyYuan: number
  annualInsuranceYuan: number
  fiveYearInsuranceYuan: number
  annualMaintenanceYuan: number
  fiveYearMaintenanceYuan: number
  fiveYearOperatingYuan: number
  cumulativeExpenditure5YrYuan: number
  residualRatePercent: number
  residualValue5YrYuan: number
  total5YrNetCostYuan: number
  netCostPerKmYuan: number | null
  operatingCostPerKmYuan: number | null
  fixed5YrNetCostYuan: number
}

export interface YearlyCostPoint {
  year: number
  bevCumulativeCashYuan: number
  phevCumulativeCashYuan: number
  iceCumulativeCashYuan: number
  bevNetHoldingYuan: number
  phevNetHoldingYuan: number
  iceNetHoldingYuan: number
}

export type BreakevenStatus =
  | 'bev_always_cheaper'
  | 'crossover_bev_wins_high'
  | 'crossover_ice_wins_high'
  | 'ice_always_cheaper'
  | 'equal'

export interface BreakevenBevVsIceResult {
  status: BreakevenStatus
  breakevenAnnualKm: number | null
  breakeven5YrTotalKm: number | null
  fixedCostDiffYuan: number
  energySavingPerKmYuan: number
  current5YrSavingsBevVsIceYuan: number
}

export interface MileageSensitivityRow {
  tier: SensitivityTier
  annualMileageKm: number
  fiveYearTotalKm: number
  bev5YrNetCostYuan: number
  phev5YrNetCostYuan: number
  ice5YrNetCostYuan: number
  ranking: PowertrainType[]
  winner: PowertrainType
  bevVsIceDiffYuan: number
}

export interface EvPurchaseCostResult {
  holdingYears: number
  annualMileageKm: number
  fiveYearTotalKm: number
  homeElectricityPrice: number
  publicElectricityPrice: number
  homeChargeSharePercent: number
  effectiveElecPricePerKwh: number
  fuelPricePerLiter: number

  vehicles: Record<PowertrainType, VehicleTcoBreakdown>
  ranking: PowertrainType[]
  winner: PowertrainType
  runnerUp: PowertrainType
  savingsVsRunnerUpYuan: number
  savingsVsWorstYuan: number

  yearlyCurve: YearlyCostPoint[]
  breakevenBevVsIce: BreakevenBevVsIceResult
  sensitivityRows: MileageSensitivityRow[]
}

export type EvPurchaseCostOutcome =
  | { ok: true; data: EvPurchaseCostResult }
  | { ok: false; errors: EvPurchaseError[] }

/** Round numeric amount to 2 decimal places. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

/** Round per-km rate to 4 decimal places. */
export function round4(value: number): number {
  return Math.round((value + 1e-11) * 10_000) / 10_000
}

function parseRequired(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: EvPurchaseErrorCode
    invalid: EvPurchaseErrorCode
    range: EvPurchaseErrorCode
  }
): { value?: number; error?: EvPurchaseErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { error: codes.empty }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { error: codes.invalid }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) return { error: codes.range }
  return { value: num }
}

function parseOptional(
  raw: string,
  defaultValue: number,
  min: number,
  max: number,
  invalidCode: EvPurchaseErrorCode,
  rangeCode: EvPurchaseErrorCode
): { value?: number; error?: EvPurchaseErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: defaultValue }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { error: invalidCode }
  if (num < min || num > max) return { error: rangeCode }
  return { value: num }
}

const POWERTRAIN_TIE_ORDER: Record<PowertrainType, number> = {
  bev: 0,
  phev: 1,
  ice: 2,
}

function sortRanking(costs: Record<PowertrainType, number>): PowertrainType[] {
  const keys: PowertrainType[] = ['bev', 'phev', 'ice']
  return keys.sort((a, b) => {
    const diff = costs[a] - costs[b]
    if (Math.abs(diff) > 0.01) return diff
    return POWERTRAIN_TIE_ORDER[a] - POWERTRAIN_TIE_ORDER[b]
  })
}

function buildVehicleBreakdown(params: {
  type: PowertrainType
  purchasePriceYuan: number
  taxAndRegYuan: number
  nationalSubsidyYuan: number
  localSubsidyYuan: number
  annualInsuranceYuan: number
  annualMaintenanceYuan: number
  energyCostPerKmYuan: number
  residualRatePercent: number
  annualMileageKm: number
}): VehicleTcoBreakdown {
  const subsidyTotalYuan = round2(params.nationalSubsidyYuan + params.localSubsidyYuan)
  const netUpfrontYuan = round2(params.purchasePriceYuan + params.taxAndRegYuan - subsidyTotalYuan)
  const annualEnergyYuan = round2(params.energyCostPerKmYuan * params.annualMileageKm)
  const fiveYearEnergyYuan = round2(annualEnergyYuan * HOLDING_YEARS)
  const fiveYearInsuranceYuan = round2(params.annualInsuranceYuan * HOLDING_YEARS)
  const fiveYearMaintenanceYuan = round2(params.annualMaintenanceYuan * HOLDING_YEARS)
  const fiveYearOperatingYuan = round2(
    fiveYearEnergyYuan + fiveYearInsuranceYuan + fiveYearMaintenanceYuan
  )
  const cumulativeExpenditure5YrYuan = round2(netUpfrontYuan + fiveYearOperatingYuan)
  const residualValue5YrYuan = round2(
    params.purchasePriceYuan * (params.residualRatePercent / 100)
  )
  const total5YrNetCostYuan = round2(cumulativeExpenditure5YrYuan - residualValue5YrYuan)
  const total5YrMileageKm = params.annualMileageKm * HOLDING_YEARS
  const netCostPerKmYuan =
    total5YrMileageKm > 0 ? round4(total5YrNetCostYuan / total5YrMileageKm) : null
  const operatingCostPerKmYuan =
    total5YrMileageKm > 0 ? round4(fiveYearOperatingYuan / total5YrMileageKm) : null
  const fixed5YrNetCostYuan = round2(
    netUpfrontYuan + fiveYearInsuranceYuan + fiveYearMaintenanceYuan - residualValue5YrYuan
  )

  return {
    type: params.type,
    purchasePriceYuan: round2(params.purchasePriceYuan),
    taxAndRegYuan: round2(params.taxAndRegYuan),
    nationalSubsidyYuan: round2(params.nationalSubsidyYuan),
    localSubsidyYuan: round2(params.localSubsidyYuan),
    subsidyTotalYuan,
    netUpfrontYuan,
    annualEnergyYuan,
    energyCostPerKmYuan: round4(params.energyCostPerKmYuan),
    fiveYearEnergyYuan,
    annualInsuranceYuan: round2(params.annualInsuranceYuan),
    fiveYearInsuranceYuan,
    annualMaintenanceYuan: round2(params.annualMaintenanceYuan),
    fiveYearMaintenanceYuan,
    fiveYearOperatingYuan,
    cumulativeExpenditure5YrYuan,
    residualRatePercent: round2(params.residualRatePercent),
    residualValue5YrYuan,
    total5YrNetCostYuan,
    netCostPerKmYuan,
    operatingCostPerKmYuan,
    fixed5YrNetCostYuan,
  }
}

/** Calculate 5-year TCO comparison across BEV, PHEV, and ICE vehicles. */
export function calculateEvPurchaseCostComparison(
  raw: EvPurchaseCostRawInput
): EvPurchaseCostOutcome {
  const errors: EvPurchaseError[] = []

  const pMileage = parseRequired(raw.annualMileageKm, 0, MAX_ANNUAL_MILEAGE_KM, true, {
    empty: 'empty_annual_mileage',
    invalid: 'invalid_annual_mileage',
    range: 'annual_mileage_out_of_range',
  })
  if (pMileage.error) errors.push({ code: pMileage.error })

  const pHomeElec = parseRequired(raw.homeElectricityPrice, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_home_elec_price',
    invalid: 'invalid_home_elec_price',
    range: 'home_elec_price_out_of_range',
  })
  if (pHomeElec.error) errors.push({ code: pHomeElec.error })

  const pPubElec = parseRequired(raw.publicElectricityPrice, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_public_elec_price',
    invalid: 'invalid_public_elec_price',
    range: 'public_elec_price_out_of_range',
  })
  if (pPubElec.error) errors.push({ code: pPubElec.error })

  const pHomeShare = parseOptional(
    raw.homeChargeSharePercent,
    75,
    0,
    100,
    'invalid_home_charge_share',
    'home_charge_share_out_of_range'
  )
  if (pHomeShare.error) errors.push({ code: pHomeShare.error })

  const pFuelPrice = parseRequired(raw.fuelPricePerLiter, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_fuel_price',
    invalid: 'invalid_fuel_price',
    range: 'fuel_price_out_of_range',
  })
  if (pFuelPrice.error) errors.push({ code: pFuelPrice.error })

  // BEV fields
  const pBevPrice = parseRequired(raw.bevPriceYuan, 0, MAX_PRICE_YUAN, false, {
    empty: 'empty_bev_price',
    invalid: 'invalid_bev_price',
    range: 'bev_price_out_of_range',
  })
  if (pBevPrice.error) errors.push({ code: pBevPrice.error })

  const pBevTax = parseOptional(
    raw.bevTaxAndRegYuan,
    0,
    0,
    MAX_TAX_REG_YUAN,
    'invalid_bev_tax_reg',
    'bev_tax_reg_out_of_range'
  )
  if (pBevTax.error) errors.push({ code: pBevTax.error })

  const pBevNatSub = parseOptional(
    raw.bevNationalSubsidyYuan,
    0,
    0,
    MAX_SUBSIDY_YUAN,
    'invalid_bev_national_subsidy',
    'bev_national_subsidy_out_of_range'
  )
  if (pBevNatSub.error) errors.push({ code: pBevNatSub.error })

  const pBevLocSub = parseOptional(
    raw.bevLocalSubsidyYuan,
    0,
    0,
    MAX_SUBSIDY_YUAN,
    'invalid_bev_local_subsidy',
    'bev_local_subsidy_out_of_range'
  )
  if (pBevLocSub.error) errors.push({ code: pBevLocSub.error })

  const pBevIns = parseOptional(
    raw.bevAnnualInsuranceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_bev_insurance',
    'bev_insurance_out_of_range'
  )
  if (pBevIns.error) errors.push({ code: pBevIns.error })

  const pBevMaint = parseOptional(
    raw.bevAnnualMaintenanceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_bev_maintenance',
    'bev_maintenance_out_of_range'
  )
  if (pBevMaint.error) errors.push({ code: pBevMaint.error })

  const pBevElec = parseRequired(raw.bevElecConsumptionKwhPer100Km, 0, MAX_CONSUMPTION, false, {
    empty: 'empty_bev_elec_consumption',
    invalid: 'invalid_bev_elec_consumption',
    range: 'bev_elec_consumption_out_of_range',
  })
  if (pBevElec.error) errors.push({ code: pBevElec.error })

  const pBevRes = parseOptional(
    raw.bevResidualRatePercent,
    0,
    0,
    100,
    'invalid_bev_residual_rate',
    'bev_residual_rate_out_of_range'
  )
  if (pBevRes.error) errors.push({ code: pBevRes.error })

  // PHEV fields
  const pPhevPrice = parseRequired(raw.phevPriceYuan, 0, MAX_PRICE_YUAN, false, {
    empty: 'empty_phev_price',
    invalid: 'invalid_phev_price',
    range: 'phev_price_out_of_range',
  })
  if (pPhevPrice.error) errors.push({ code: pPhevPrice.error })

  const pPhevTax = parseOptional(
    raw.phevTaxAndRegYuan,
    0,
    0,
    MAX_TAX_REG_YUAN,
    'invalid_phev_tax_reg',
    'phev_tax_reg_out_of_range'
  )
  if (pPhevTax.error) errors.push({ code: pPhevTax.error })

  const pPhevNatSub = parseOptional(
    raw.phevNationalSubsidyYuan,
    0,
    0,
    MAX_SUBSIDY_YUAN,
    'invalid_phev_national_subsidy',
    'phev_national_subsidy_out_of_range'
  )
  if (pPhevNatSub.error) errors.push({ code: pPhevNatSub.error })

  const pPhevLocSub = parseOptional(
    raw.phevLocalSubsidyYuan,
    0,
    0,
    MAX_SUBSIDY_YUAN,
    'invalid_phev_local_subsidy',
    'phev_local_subsidy_out_of_range'
  )
  if (pPhevLocSub.error) errors.push({ code: pPhevLocSub.error })

  const pPhevIns = parseOptional(
    raw.phevAnnualInsuranceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_phev_insurance',
    'phev_insurance_out_of_range'
  )
  if (pPhevIns.error) errors.push({ code: pPhevIns.error })

  const pPhevMaint = parseOptional(
    raw.phevAnnualMaintenanceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_phev_maintenance',
    'phev_maintenance_out_of_range'
  )
  if (pPhevMaint.error) errors.push({ code: pPhevMaint.error })

  const pPhevElec = parseRequired(raw.phevElecConsumptionKwhPer100Km, 0, MAX_CONSUMPTION, true, {
    empty: 'empty_phev_elec_consumption',
    invalid: 'invalid_phev_elec_consumption',
    range: 'phev_elec_consumption_out_of_range',
  })
  if (pPhevElec.error) errors.push({ code: pPhevElec.error })

  const pPhevFuel = parseRequired(raw.phevFuelConsumptionLPer100Km, 0, MAX_CONSUMPTION, true, {
    empty: 'empty_phev_fuel_consumption',
    invalid: 'invalid_phev_fuel_consumption',
    range: 'phev_fuel_consumption_out_of_range',
  })
  if (pPhevFuel.error) errors.push({ code: pPhevFuel.error })

  const pPhevElecShare = parseOptional(
    raw.phevElecSharePercent,
    65,
    0,
    100,
    'invalid_phev_elec_share',
    'phev_elec_share_out_of_range'
  )
  if (pPhevElecShare.error) errors.push({ code: pPhevElecShare.error })

  const pPhevRes = parseOptional(
    raw.phevResidualRatePercent,
    0,
    0,
    100,
    'invalid_phev_residual_rate',
    'phev_residual_rate_out_of_range'
  )
  if (pPhevRes.error) errors.push({ code: pPhevRes.error })

  // ICE fields
  const pIcePrice = parseRequired(raw.icePriceYuan, 0, MAX_PRICE_YUAN, false, {
    empty: 'empty_ice_price',
    invalid: 'invalid_ice_price',
    range: 'ice_price_out_of_range',
  })
  if (pIcePrice.error) errors.push({ code: pIcePrice.error })

  const pIceTax = parseOptional(
    raw.iceTaxAndRegYuan,
    0,
    0,
    MAX_TAX_REG_YUAN,
    'invalid_ice_tax_reg',
    'ice_tax_reg_out_of_range'
  )
  if (pIceTax.error) errors.push({ code: pIceTax.error })

  const pIceIns = parseOptional(
    raw.iceAnnualInsuranceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_ice_insurance',
    'ice_insurance_out_of_range'
  )
  if (pIceIns.error) errors.push({ code: pIceIns.error })

  const pIceMaint = parseOptional(
    raw.iceAnnualMaintenanceYuan,
    0,
    0,
    MAX_ANNUAL_FEE_YUAN,
    'invalid_ice_maintenance',
    'ice_maintenance_out_of_range'
  )
  if (pIceMaint.error) errors.push({ code: pIceMaint.error })

  const pIceFuel = parseRequired(raw.iceFuelConsumptionLPer100Km, 0, MAX_CONSUMPTION, false, {
    empty: 'empty_ice_fuel_consumption',
    invalid: 'invalid_ice_fuel_consumption',
    range: 'ice_fuel_consumption_out_of_range',
  })
  if (pIceFuel.error) errors.push({ code: pIceFuel.error })

  const pIceRes = parseOptional(
    raw.iceResidualRatePercent,
    0,
    0,
    100,
    'invalid_ice_residual_rate',
    'ice_residual_rate_out_of_range'
  )
  if (pIceRes.error) errors.push({ code: pIceRes.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const annualMileageKm = round2(pMileage.value!)
  const homeElectricityPrice = round4(pHomeElec.value!)
  const publicElectricityPrice = round4(pPubElec.value!)
  const homeChargeSharePercent = round2(pHomeShare.value!)
  const fuelPricePerLiter = round4(pFuelPrice.value!)

  const homeRatio = homeChargeSharePercent / 100
  const effectiveElecPricePerKwh = round4(
    homeRatio * homeElectricityPrice + (1 - homeRatio) * publicElectricityPrice
  )

  const bevEnergyCostPerKm = (pBevElec.value! * effectiveElecPricePerKwh) / 100
  const phevElecRatio = pPhevElecShare.value! / 100
  const phevEnergyCostPerKm =
    (phevElecRatio * pPhevElec.value! * effectiveElecPricePerKwh +
      (1 - phevElecRatio) * pPhevFuel.value! * fuelPricePerLiter) /
    100
  const iceEnergyCostPerKm = (pIceFuel.value! * fuelPricePerLiter) / 100

  const bev = buildVehicleBreakdown({
    type: 'bev',
    purchasePriceYuan: pBevPrice.value!,
    taxAndRegYuan: pBevTax.value!,
    nationalSubsidyYuan: pBevNatSub.value!,
    localSubsidyYuan: pBevLocSub.value!,
    annualInsuranceYuan: pBevIns.value!,
    annualMaintenanceYuan: pBevMaint.value!,
    energyCostPerKmYuan: bevEnergyCostPerKm,
    residualRatePercent: pBevRes.value!,
    annualMileageKm,
  })

  const phev = buildVehicleBreakdown({
    type: 'phev',
    purchasePriceYuan: pPhevPrice.value!,
    taxAndRegYuan: pPhevTax.value!,
    nationalSubsidyYuan: pPhevNatSub.value!,
    localSubsidyYuan: pPhevLocSub.value!,
    annualInsuranceYuan: pPhevIns.value!,
    annualMaintenanceYuan: pPhevMaint.value!,
    energyCostPerKmYuan: phevEnergyCostPerKm,
    residualRatePercent: pPhevRes.value!,
    annualMileageKm,
  })

  const ice = buildVehicleBreakdown({
    type: 'ice',
    purchasePriceYuan: pIcePrice.value!,
    taxAndRegYuan: pIceTax.value!,
    nationalSubsidyYuan: 0,
    localSubsidyYuan: 0,
    annualInsuranceYuan: pIceIns.value!,
    annualMaintenanceYuan: pIceMaint.value!,
    energyCostPerKmYuan: iceEnergyCostPerKm,
    residualRatePercent: pIceRes.value!,
    annualMileageKm,
  })

  const vehicles: Record<PowertrainType, VehicleTcoBreakdown> = { bev, phev, ice }
  const ranking = sortRanking({
    bev: bev.total5YrNetCostYuan,
    phev: phev.total5YrNetCostYuan,
    ice: ice.total5YrNetCostYuan,
  })
  const winner = ranking[0]
  const runnerUp = ranking[1]
  const worst = ranking[2]
  const savingsVsRunnerUpYuan = round2(
    vehicles[runnerUp].total5YrNetCostYuan - vehicles[winner].total5YrNetCostYuan
  )
  const savingsVsWorstYuan = round2(
    vehicles[worst].total5YrNetCostYuan - vehicles[winner].total5YrNetCostYuan
  )

  const bevAnnualOperating =
    bev.annualEnergyYuan + bev.annualInsuranceYuan + bev.annualMaintenanceYuan
  const phevAnnualOperating =
    phev.annualEnergyYuan + phev.annualInsuranceYuan + phev.annualMaintenanceYuan
  const iceAnnualOperating =
    ice.annualEnergyYuan + ice.annualInsuranceYuan + ice.annualMaintenanceYuan

  const yearlyCurve: YearlyCostPoint[] = []
  for (let year = 0; year <= HOLDING_YEARS; year++) {
    const ratio = year / HOLDING_YEARS
    yearlyCurve.push({
      year,
      bevCumulativeCashYuan: round2(bev.netUpfrontYuan + year * bevAnnualOperating),
      phevCumulativeCashYuan: round2(phev.netUpfrontYuan + year * phevAnnualOperating),
      iceCumulativeCashYuan: round2(ice.netUpfrontYuan + year * iceAnnualOperating),
      bevNetHoldingYuan: round2(
        bev.netUpfrontYuan + year * bevAnnualOperating - ratio * bev.residualValue5YrYuan
      ),
      phevNetHoldingYuan: round2(
        phev.netUpfrontYuan + year * phevAnnualOperating - ratio * phev.residualValue5YrYuan
      ),
      iceNetHoldingYuan: round2(
        ice.netUpfrontYuan + year * iceAnnualOperating - ratio * ice.residualValue5YrYuan
      ),
    })
  }

  // BEV vs ICE breakeven mileage calculation over 5 years
  const fixedCostDiffYuan = round2(bev.fixed5YrNetCostYuan - ice.fixed5YrNetCostYuan)
  const energySavingPerKmYuan = round4(iceEnergyCostPerKm - bevEnergyCostPerKm)
  const current5YrSavingsBevVsIceYuan = round2(ice.total5YrNetCostYuan - bev.total5YrNetCostYuan)

  let breakevenStatus: BreakevenStatus
  let breakeven5YrTotalKm: number | null = null
  let breakevenAnnualKm: number | null = null

  if (Math.abs(fixedCostDiffYuan) < 0.01 && Math.abs(energySavingPerKmYuan) < 1e-6) {
    breakevenStatus = 'equal'
    breakeven5YrTotalKm = 0
    breakevenAnnualKm = 0
  } else if (energySavingPerKmYuan > 1e-6) {
    if (fixedCostDiffYuan <= 0) {
      breakevenStatus = 'bev_always_cheaper'
      breakeven5YrTotalKm = 0
      breakevenAnnualKm = 0
    } else {
      breakevenStatus = 'crossover_bev_wins_high'
      breakeven5YrTotalKm = Math.round(fixedCostDiffYuan / energySavingPerKmYuan)
      breakevenAnnualKm = Math.round(breakeven5YrTotalKm / HOLDING_YEARS)
    }
  } else if (energySavingPerKmYuan < -1e-6) {
    if (fixedCostDiffYuan >= 0) {
      breakevenStatus = 'ice_always_cheaper'
    } else {
      breakevenStatus = 'crossover_ice_wins_high'
      breakeven5YrTotalKm = Math.round(fixedCostDiffYuan / energySavingPerKmYuan)
      breakevenAnnualKm = Math.round(breakeven5YrTotalKm / HOLDING_YEARS)
    }
  } else {
    breakevenStatus = fixedCostDiffYuan < 0 ? 'bev_always_cheaper' : 'ice_always_cheaper'
  }

  // Annual mileage sensitivity table (Low -> High)
  const sensitivityRows: MileageSensitivityRow[] = SENSITIVITY_TIERS.map(item => {
    const fiveYearKm = item.annualMileageKm * HOLDING_YEARS
    const bev5Yr = round2(bev.fixed5YrNetCostYuan + fiveYearKm * bevEnergyCostPerKm)
    const phev5Yr = round2(phev.fixed5YrNetCostYuan + fiveYearKm * phevEnergyCostPerKm)
    const ice5Yr = round2(ice.fixed5YrNetCostYuan + fiveYearKm * iceEnergyCostPerKm)
    const tierRanking = sortRanking({ bev: bev5Yr, phev: phev5Yr, ice: ice5Yr })
    return {
      tier: item.tier,
      annualMileageKm: item.annualMileageKm,
      fiveYearTotalKm: fiveYearKm,
      bev5YrNetCostYuan: bev5Yr,
      phev5YrNetCostYuan: phev5Yr,
      ice5YrNetCostYuan: ice5Yr,
      ranking: tierRanking,
      winner: tierRanking[0],
      bevVsIceDiffYuan: round2(ice5Yr - bev5Yr),
    }
  })

  return {
    ok: true,
    data: {
      holdingYears: HOLDING_YEARS,
      annualMileageKm,
      fiveYearTotalKm: round2(annualMileageKm * HOLDING_YEARS),
      homeElectricityPrice,
      publicElectricityPrice,
      homeChargeSharePercent,
      effectiveElecPricePerKwh,
      fuelPricePerLiter,
      vehicles,
      ranking,
      winner,
      runnerUp,
      savingsVsRunnerUpYuan,
      savingsVsWorstYuan,
      yearlyCurve,
      breakevenBevVsIce: {
        status: breakevenStatus,
        breakevenAnnualKm,
        breakeven5YrTotalKm,
        fixedCostDiffYuan,
        energySavingPerKmYuan,
        current5YrSavingsBevVsIceYuan,
      },
      sensitivityRows,
    },
  }
}
