export type VacancyInputMode = 'months' | 'percent'

export type RentalYieldErrorCode =
  | 'invalid_house_price'
  | 'house_price_zero_or_negative'
  | 'house_price_out_of_range'
  | 'invalid_purchase_extra_cost'
  | 'purchase_extra_cost_out_of_range'
  | 'invalid_monthly_rent'
  | 'monthly_rent_out_of_range'
  | 'invalid_monthly_property_fee'
  | 'monthly_property_fee_out_of_range'
  | 'invalid_monthly_maintenance'
  | 'monthly_maintenance_out_of_range'
  | 'invalid_vacancy_months'
  | 'vacancy_months_out_of_range'
  | 'invalid_vacancy_rate'
  | 'vacancy_rate_out_of_range'
  | 'invalid_monthly_mortgage'
  | 'monthly_mortgage_out_of_range'
  | 'invalid_rent_growth'
  | 'rent_growth_out_of_range'
  | 'invalid_price_growth'
  | 'price_growth_out_of_range'

export interface RentalYieldInput {
  /** House price in 10,000 yuan (万元), must be > 0 */
  housePriceWan: number
  /** Extra acquisition cost (deed tax, renovation, agency fee, etc.) in 10,000 yuan (万元), >= 0 */
  purchaseExtraCostWan: number
  /** Monthly rent in yuan (元/月), >= 0 */
  monthlyRentYuan: number
  /** Monthly HOA / property management fee in yuan (元/月), >= 0 */
  monthlyPropertyFeeYuan: number
  /** Monthly average maintenance & repair reserve in yuan (元/月), >= 0 */
  monthlyMaintenanceYuan: number
  /** Vacancy input mode: months per year or percentage */
  vacancyMode: VacancyInputMode
  /** Vacant months per year (0..12), used when vacancyMode === 'months' */
  vacancyMonths: number
  /** Vacancy rate percentage (0..100), used when vacancyMode === 'percent' */
  vacancyRatePercent: number
  /** Optional monthly mortgage payment in yuan (元/月), >= 0 */
  monthlyMortgageYuan: number
  /** Annual rent growth assumption (%), e.g. 3 for +3% */
  rentAnnualGrowthPercent: number
  /** Annual property price appreciation assumption (%), e.g. 2 for +2% */
  priceAnnualGrowthPercent: number
}

export interface YearlyRentalProjection {
  year: number
  monthlyRent: number
  effectiveAnnualRent: number
  annualHoldingCost: number
  annualNetRentalIncome: number
  annualMortgagePayment: number
  annualNetCashFlow: number
  cumulativeNetRentalIncome: number
  cumulativeNetCashFlow: number
  estimatedPropertyValue: number
  capitalAppreciationNet: number
  cumulativeTotalReturn: number
  cumulativeTotalReturnPercent: number
}

export interface RentLevelComparisonRow {
  factor: number
  labelPercent: number
  isCurrent: boolean
  monthlyRentYuan: number
  grossYieldPercent: number
  netYieldPercent: number
  annualNetRentalIncome: number
  monthlyNetCashFlow: number
  staticPaybackYears: number | null
  tenYearTotalReturnPercent: number
  tenYearAnnualizedReturnPercent: number | null
}

export type YieldBenchmarkLevel = 'beats_wealth' | 'beats_deposit' | 'below_deposit' | 'negative'

export interface RentalYieldSummary {
  housePriceYuan: number
  purchaseExtraCostYuan: number
  totalAcquisitionCostYuan: number
  monthlyRentYuan: number
  grossAnnualRentYuan: number
  vacancyRatePercent: number
  vacancyMonthsPerYear: number
  effectiveAnnualRentYuan: number
  annualVacancyLossYuan: number
  annualPropertyFeeYuan: number
  annualMaintenanceYuan: number
  annualHoldingCostYuan: number
  annualNetRentalIncomeYuan: number
  monthlyNetRentalIncomeYuan: number
  annualMortgageYuan: number
  monthlyMortgageYuan: number
  annualNetCashFlowYuan: number
  monthlyNetCashFlowYuan: number
  grossYieldPercent: number
  netYieldPercent: number
  yieldDragPercent: number
  staticPaybackYears: number | null
  cashFlowPaybackYears: number | null
  /** 10-year projection (asset basis: cumulative net rental + net property appreciation) */
  tenYearCumulativeGrossRentYuan: number
  tenYearCumulativeNetRentalYuan: number
  tenYearCumulativeNetCashFlowYuan: number
  tenYearPropertyValueYuan: number
  tenYearCapitalGainNetYuan: number
  tenYearTotalReturnYuan: number
  tenYearTotalReturnPercent: number
  tenYearAnnualizedReturnPercent: number | null
  /** Sensitivity & advice indicators */
  benchmarkLevel: YieldBenchmarkLevel
  oneExtraVacancyMonthNetYieldPercent: number
  oneExtraVacancyMonthYieldDropPercent: number
  isNegativeCashFlow: boolean
  isLongPayback: boolean
  yearlySeries: YearlyRentalProjection[]
  rentComparisons: RentLevelComparisonRow[]
}

export type RentalYieldCalculationResult =
  | { ok: true; data: RentalYieldSummary }
  | { ok: false; error: RentalYieldErrorCode }

export const MAX_HOUSE_PRICE_WAN = 100_000 // 10 亿元
export const MAX_PURCHASE_EXTRA_WAN = 50_000
export const MAX_MONTHLY_RENT_YUAN = 5_000_000
export const MAX_MONTHLY_COST_YUAN = 1_000_000
export const MAX_MONTHLY_MORTGAGE_YUAN = 5_000_000
export const MIN_GROWTH_PERCENT = -20
export const MAX_GROWTH_PERCENT = 50
export const PROJECTION_YEARS = 10
export const DEPOSIT_BENCHMARK_PERCENT = 1.75
export const WEALTH_BENCHMARK_PERCENT = 3.0
export const LONG_PAYBACK_THRESHOLD_YEARS = 35

const RENT_LEVEL_FACTORS = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3]

export interface RentalScenarioPreset {
  id: string
  housePriceWan: string
  purchaseExtraCostWan: string
  monthlyRent: string
  monthlyPropertyFee: string
  monthlyMaintenance: string
  vacancyMode: VacancyInputMode
  vacancyMonths: string
  vacancyRate: string
  monthlyMortgage: string
  rentGrowth: string
  priceGrowth: string
}

export const RENTAL_SCENARIO_PRESETS: RentalScenarioPreset[] = [
  {
    id: 'baseline-300w',
    housePriceWan: '300',
    purchaseExtraCostWan: '0',
    monthlyRent: '6000',
    monthlyPropertyFee: '300',
    monthlyMaintenance: '200',
    vacancyMode: 'months',
    vacancyMonths: '1',
    vacancyRate: '8.33',
    monthlyMortgage: '0',
    rentGrowth: '2',
    priceGrowth: '1.5',
  },
  {
    id: 'with-mortgage-neg-cf',
    housePriceWan: '300',
    purchaseExtraCostWan: '15',
    monthlyRent: '6000',
    monthlyPropertyFee: '300',
    monthlyMaintenance: '200',
    vacancyMode: 'months',
    vacancyMonths: '1',
    vacancyRate: '8.33',
    monthlyMortgage: '9200',
    rentGrowth: '2',
    priceGrowth: '2',
  },
  {
    id: 'high-vacancy-2m',
    housePriceWan: '300',
    purchaseExtraCostWan: '10',
    monthlyRent: '6000',
    monthlyPropertyFee: '350',
    monthlyMaintenance: '250',
    vacancyMode: 'months',
    vacancyMonths: '2',
    vacancyRate: '16.67',
    monthlyMortgage: '0',
    rentGrowth: '1',
    priceGrowth: '0',
  },
  {
    id: 'growth-3pct-10y',
    housePriceWan: '200',
    purchaseExtraCostWan: '10',
    monthlyRent: '7000',
    monthlyPropertyFee: '250',
    monthlyMaintenance: '200',
    vacancyMode: 'months',
    vacancyMonths: '0.5',
    vacancyRate: '4.17',
    monthlyMortgage: '0',
    rentGrowth: '3',
    priceGrowth: '2.5',
  },
]

export function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function validateInput(input: RentalYieldInput): RentalYieldErrorCode | null {
  if (!Number.isFinite(input.housePriceWan)) return 'invalid_house_price'
  if (input.housePriceWan <= 0) return 'house_price_zero_or_negative'
  if (input.housePriceWan > MAX_HOUSE_PRICE_WAN) return 'house_price_out_of_range'

  if (!Number.isFinite(input.purchaseExtraCostWan)) return 'invalid_purchase_extra_cost'
  if (input.purchaseExtraCostWan < 0 || input.purchaseExtraCostWan > MAX_PURCHASE_EXTRA_WAN) {
    return 'purchase_extra_cost_out_of_range'
  }

  if (!Number.isFinite(input.monthlyRentYuan)) return 'invalid_monthly_rent'
  if (input.monthlyRentYuan < 0 || input.monthlyRentYuan > MAX_MONTHLY_RENT_YUAN) {
    return 'monthly_rent_out_of_range'
  }

  if (!Number.isFinite(input.monthlyPropertyFeeYuan)) return 'invalid_monthly_property_fee'
  if (input.monthlyPropertyFeeYuan < 0 || input.monthlyPropertyFeeYuan > MAX_MONTHLY_COST_YUAN) {
    return 'monthly_property_fee_out_of_range'
  }

  if (!Number.isFinite(input.monthlyMaintenanceYuan)) return 'invalid_monthly_maintenance'
  if (input.monthlyMaintenanceYuan < 0 || input.monthlyMaintenanceYuan > MAX_MONTHLY_COST_YUAN) {
    return 'monthly_maintenance_out_of_range'
  }

  if (input.vacancyMode === 'months') {
    if (!Number.isFinite(input.vacancyMonths)) return 'invalid_vacancy_months'
    if (input.vacancyMonths < 0 || input.vacancyMonths > 12) return 'vacancy_months_out_of_range'
  } else {
    if (!Number.isFinite(input.vacancyRatePercent)) return 'invalid_vacancy_rate'
    if (input.vacancyRatePercent < 0 || input.vacancyRatePercent > 100) {
      return 'vacancy_rate_out_of_range'
    }
  }

  if (!Number.isFinite(input.monthlyMortgageYuan)) return 'invalid_monthly_mortgage'
  if (input.monthlyMortgageYuan < 0 || input.monthlyMortgageYuan > MAX_MONTHLY_MORTGAGE_YUAN) {
    return 'monthly_mortgage_out_of_range'
  }

  if (!Number.isFinite(input.rentAnnualGrowthPercent)) return 'invalid_rent_growth'
  if (
    input.rentAnnualGrowthPercent < MIN_GROWTH_PERCENT ||
    input.rentAnnualGrowthPercent > MAX_GROWTH_PERCENT
  ) {
    return 'rent_growth_out_of_range'
  }

  if (!Number.isFinite(input.priceAnnualGrowthPercent)) return 'invalid_price_growth'
  if (
    input.priceAnnualGrowthPercent < MIN_GROWTH_PERCENT ||
    input.priceAnnualGrowthPercent > MAX_GROWTH_PERCENT
  ) {
    return 'price_growth_out_of_range'
  }

  return null
}

function projectScenario(params: {
  housePriceYuan: number
  totalAcquisitionCostYuan: number
  monthlyRentYuan: number
  vacancyFraction: number
  annualHoldingCostYuan: number
  monthlyMortgageYuan: number
  rentGrowthRate: number
  priceGrowthRate: number
}) {
  const {
    housePriceYuan,
    totalAcquisitionCostYuan,
    monthlyRentYuan,
    vacancyFraction,
    annualHoldingCostYuan,
    monthlyMortgageYuan,
    rentGrowthRate,
    priceGrowthRate,
  } = params

  const annualMortgageYuan = monthlyMortgageYuan * 12
  let cumulativeGrossRent = 0
  let cumulativeNetRental = 0
  let cumulativeNetCashFlow = 0
  const yearlySeries: YearlyRentalProjection[] = []

  for (let year = 1; year <= PROJECTION_YEARS; year++) {
    const yearRentFactor = Math.pow(1 + rentGrowthRate, year - 1)
    const yearMonthlyRent = monthlyRentYuan * yearRentFactor
    const grossAnnualRent = yearMonthlyRent * 12
    const effectiveAnnualRent = grossAnnualRent * (1 - vacancyFraction)
    const annualNetRental = effectiveAnnualRent - annualHoldingCostYuan
    const annualNetCashFlow = annualNetRental - annualMortgageYuan

    cumulativeGrossRent += grossAnnualRent
    cumulativeNetRental += annualNetRental
    cumulativeNetCashFlow += annualNetCashFlow

    const estimatedPropertyValue = housePriceYuan * Math.pow(1 + priceGrowthRate, year)
    const capitalAppreciationNet = estimatedPropertyValue - totalAcquisitionCostYuan
    const cumulativeTotalReturn = cumulativeNetRental + capitalAppreciationNet
    const cumulativeTotalReturnPercent =
      (cumulativeTotalReturn / totalAcquisitionCostYuan) * 100

    yearlySeries.push({
      year,
      monthlyRent: yearMonthlyRent,
      effectiveAnnualRent,
      annualHoldingCost: annualHoldingCostYuan,
      annualNetRentalIncome: annualNetRental,
      annualMortgagePayment: annualMortgageYuan,
      annualNetCashFlow,
      cumulativeNetRentalIncome: cumulativeNetRental,
      cumulativeNetCashFlow,
      estimatedPropertyValue,
      capitalAppreciationNet,
      cumulativeTotalReturn,
      cumulativeTotalReturnPercent,
    })
  }

  const last = yearlySeries[yearlySeries.length - 1]
  const endingWealthMultiple =
    (totalAcquisitionCostYuan + last.cumulativeTotalReturn) / totalAcquisitionCostYuan
  const tenYearAnnualizedReturnPercent =
    endingWealthMultiple > 0
      ? (Math.pow(endingWealthMultiple, 1 / PROJECTION_YEARS) - 1) * 100
      : null

  return {
    yearlySeries,
    tenYearCumulativeGrossRentYuan: cumulativeGrossRent,
    tenYearCumulativeNetRentalYuan: last.cumulativeNetRentalIncome,
    tenYearCumulativeNetCashFlowYuan: last.cumulativeNetCashFlow,
    tenYearPropertyValueYuan: last.estimatedPropertyValue,
    tenYearCapitalGainNetYuan: last.capitalAppreciationNet,
    tenYearTotalReturnYuan: last.cumulativeTotalReturn,
    tenYearTotalReturnPercent: last.cumulativeTotalReturnPercent,
    tenYearAnnualizedReturnPercent,
  }
}

export function calculateRentalYield(input: RentalYieldInput): RentalYieldCalculationResult {
  const err = validateInput(input)
  if (err) return { ok: false, error: err }

  const housePriceYuan = input.housePriceWan * 10_000
  const purchaseExtraCostYuan = input.purchaseExtraCostWan * 10_000
  const totalAcquisitionCostYuan = housePriceYuan + purchaseExtraCostYuan

  const vacancyFraction =
    input.vacancyMode === 'months'
      ? input.vacancyMonths / 12
      : input.vacancyRatePercent / 100
  const vacancyRatePercent = vacancyFraction * 100
  const vacancyMonthsPerYear = vacancyFraction * 12

  const grossAnnualRentYuan = input.monthlyRentYuan * 12
  const effectiveAnnualRentYuan = grossAnnualRentYuan * (1 - vacancyFraction)
  const annualVacancyLossYuan = grossAnnualRentYuan - effectiveAnnualRentYuan

  const annualPropertyFeeYuan = input.monthlyPropertyFeeYuan * 12
  const annualMaintenanceYuan = input.monthlyMaintenanceYuan * 12
  const annualHoldingCostYuan = annualPropertyFeeYuan + annualMaintenanceYuan

  const annualNetRentalIncomeYuan = effectiveAnnualRentYuan - annualHoldingCostYuan
  const monthlyNetRentalIncomeYuan = annualNetRentalIncomeYuan / 12

  const annualMortgageYuan = input.monthlyMortgageYuan * 12
  const annualNetCashFlowYuan = annualNetRentalIncomeYuan - annualMortgageYuan
  const monthlyNetCashFlowYuan = annualNetCashFlowYuan / 12

  const grossYieldPercent = (grossAnnualRentYuan / totalAcquisitionCostYuan) * 100
  const netYieldPercent = (annualNetRentalIncomeYuan / totalAcquisitionCostYuan) * 100
  const yieldDragPercent = grossYieldPercent - netYieldPercent

  const staticPaybackYears =
    annualNetRentalIncomeYuan > 0
      ? totalAcquisitionCostYuan / annualNetRentalIncomeYuan
      : null
  const cashFlowPaybackYears =
    annualNetCashFlowYuan > 0
      ? totalAcquisitionCostYuan / annualNetCashFlowYuan
      : null

  const rentGrowthRate = input.rentAnnualGrowthPercent / 100
  const priceGrowthRate = input.priceAnnualGrowthPercent / 100

  const mainProjection = projectScenario({
    housePriceYuan,
    totalAcquisitionCostYuan,
    monthlyRentYuan: input.monthlyRentYuan,
    vacancyFraction,
    annualHoldingCostYuan,
    monthlyMortgageYuan: input.monthlyMortgageYuan,
    rentGrowthRate,
    priceGrowthRate,
  })

  const extraMonthFraction = Math.min(1, (vacancyMonthsPerYear + 1) / 12)
  const oneExtraVacancyNetIncome =
    grossAnnualRentYuan * (1 - extraMonthFraction) - annualHoldingCostYuan
  const oneExtraVacancyMonthNetYieldPercent =
    (oneExtraVacancyNetIncome / totalAcquisitionCostYuan) * 100
  const oneExtraVacancyMonthYieldDropPercent =
    netYieldPercent - oneExtraVacancyMonthNetYieldPercent

  let benchmarkLevel: YieldBenchmarkLevel
  if (netYieldPercent <= 0) {
    benchmarkLevel = 'negative'
  } else if (netYieldPercent >= WEALTH_BENCHMARK_PERCENT) {
    benchmarkLevel = 'beats_wealth'
  } else if (netYieldPercent >= DEPOSIT_BENCHMARK_PERCENT) {
    benchmarkLevel = 'beats_deposit'
  } else {
    benchmarkLevel = 'below_deposit'
  }

  const rentComparisons: RentLevelComparisonRow[] = RENT_LEVEL_FACTORS.map(factor => {
    const scaledMonthlyRent = input.monthlyRentYuan * factor
    const scaledGrossAnnual = scaledMonthlyRent * 12
    const scaledEffectiveAnnual = scaledGrossAnnual * (1 - vacancyFraction)
    const scaledNetAnnual = scaledEffectiveAnnual - annualHoldingCostYuan
    const scaledMonthlyCashFlow = (scaledNetAnnual - annualMortgageYuan) / 12

    const scaledGrossYield = (scaledGrossAnnual / totalAcquisitionCostYuan) * 100
    const scaledNetYield = (scaledNetAnnual / totalAcquisitionCostYuan) * 100
    const scaledPayback =
      scaledNetAnnual > 0 ? totalAcquisitionCostYuan / scaledNetAnnual : null

    const scaledProj =
      factor === 1
        ? mainProjection
        : projectScenario({
            housePriceYuan,
            totalAcquisitionCostYuan,
            monthlyRentYuan: scaledMonthlyRent,
            vacancyFraction,
            annualHoldingCostYuan,
            monthlyMortgageYuan: input.monthlyMortgageYuan,
            rentGrowthRate,
            priceGrowthRate,
          })

    return {
      factor,
      labelPercent: Math.round((factor - 1) * 100),
      isCurrent: factor === 1,
      monthlyRentYuan: scaledMonthlyRent,
      grossYieldPercent: scaledGrossYield,
      netYieldPercent: scaledNetYield,
      annualNetRentalIncome: scaledNetAnnual,
      monthlyNetCashFlow: scaledMonthlyCashFlow,
      staticPaybackYears: scaledPayback,
      tenYearTotalReturnPercent: scaledProj.tenYearTotalReturnPercent,
      tenYearAnnualizedReturnPercent: scaledProj.tenYearAnnualizedReturnPercent,
    }
  })

  return {
    ok: true,
    data: {
      housePriceYuan,
      purchaseExtraCostYuan,
      totalAcquisitionCostYuan,
      monthlyRentYuan: input.monthlyRentYuan,
      grossAnnualRentYuan,
      vacancyRatePercent,
      vacancyMonthsPerYear,
      effectiveAnnualRentYuan,
      annualVacancyLossYuan,
      annualPropertyFeeYuan,
      annualMaintenanceYuan,
      annualHoldingCostYuan,
      annualNetRentalIncomeYuan,
      monthlyNetRentalIncomeYuan,
      annualMortgageYuan,
      monthlyMortgageYuan: input.monthlyMortgageYuan,
      annualNetCashFlowYuan,
      monthlyNetCashFlowYuan,
      grossYieldPercent,
      netYieldPercent,
      yieldDragPercent,
      staticPaybackYears,
      cashFlowPaybackYears,
      ...mainProjection,
      benchmarkLevel,
      oneExtraVacancyMonthNetYieldPercent,
      oneExtraVacancyMonthYieldDropPercent,
      isNegativeCashFlow: monthlyNetCashFlowYuan < -0.01,
      isLongPayback:
        staticPaybackYears === null || staticPaybackYears > LONG_PAYBACK_THRESHOLD_YEARS,
      yearlySeries: mainProjection.yearlySeries,
      rentComparisons,
    },
  }
}

export interface RawRentalYieldFields {
  housePriceWan: string
  purchaseExtraCostWan: string
  monthlyRent: string
  monthlyPropertyFee: string
  monthlyMaintenance: string
  vacancyMode: VacancyInputMode
  vacancyMonths: string
  vacancyRate: string
  monthlyMortgage: string
  rentGrowth: string
  priceGrowth: string
}

export function parseAndCalculateRentalYield(
  raw: RawRentalYieldFields
): RentalYieldCalculationResult {
  const housePriceWan = parseStrictNumber(raw.housePriceWan)
  if (housePriceWan === null) return { ok: false, error: 'invalid_house_price' }
  if (housePriceWan <= 0) return { ok: false, error: 'house_price_zero_or_negative' }
  if (housePriceWan > MAX_HOUSE_PRICE_WAN) return { ok: false, error: 'house_price_out_of_range' }

  const purchaseExtraCostWan =
    raw.purchaseExtraCostWan.trim() === '' ? 0 : parseStrictNumber(raw.purchaseExtraCostWan)
  if (purchaseExtraCostWan === null) return { ok: false, error: 'invalid_purchase_extra_cost' }

  const monthlyRentYuan = parseStrictNumber(raw.monthlyRent)
  if (monthlyRentYuan === null) return { ok: false, error: 'invalid_monthly_rent' }

  const monthlyPropertyFeeYuan =
    raw.monthlyPropertyFee.trim() === '' ? 0 : parseStrictNumber(raw.monthlyPropertyFee)
  if (monthlyPropertyFeeYuan === null) return { ok: false, error: 'invalid_monthly_property_fee' }

  const monthlyMaintenanceYuan =
    raw.monthlyMaintenance.trim() === '' ? 0 : parseStrictNumber(raw.monthlyMaintenance)
  if (monthlyMaintenanceYuan === null) return { ok: false, error: 'invalid_monthly_maintenance' }

  const vacancyMonths =
    raw.vacancyMode === 'months'
      ? raw.vacancyMonths.trim() === ''
        ? 0
        : parseStrictNumber(raw.vacancyMonths)
      : 0
  if (vacancyMonths === null) return { ok: false, error: 'invalid_vacancy_months' }

  const vacancyRatePercent =
    raw.vacancyMode === 'percent'
      ? raw.vacancyRate.trim() === ''
        ? 0
        : parseStrictNumber(raw.vacancyRate)
      : 0
  if (vacancyRatePercent === null) return { ok: false, error: 'invalid_vacancy_rate' }

  const monthlyMortgageYuan =
    raw.monthlyMortgage.trim() === '' ? 0 : parseStrictNumber(raw.monthlyMortgage)
  if (monthlyMortgageYuan === null) return { ok: false, error: 'invalid_monthly_mortgage' }

  const rentAnnualGrowthPercent =
    raw.rentGrowth.trim() === '' ? 0 : parseStrictNumber(raw.rentGrowth)
  if (rentAnnualGrowthPercent === null) return { ok: false, error: 'invalid_rent_growth' }

  const priceAnnualGrowthPercent =
    raw.priceGrowth.trim() === '' ? 0 : parseStrictNumber(raw.priceGrowth)
  if (priceAnnualGrowthPercent === null) return { ok: false, error: 'invalid_price_growth' }

  return calculateRentalYield({
    housePriceWan,
    purchaseExtraCostWan,
    monthlyRentYuan,
    monthlyPropertyFeeYuan,
    monthlyMaintenanceYuan,
    vacancyMode: raw.vacancyMode,
    vacancyMonths,
    vacancyRatePercent,
    monthlyMortgageYuan,
    rentAnnualGrowthPercent,
    priceAnnualGrowthPercent,
  })
}
