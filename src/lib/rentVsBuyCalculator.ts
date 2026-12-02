import {
  DEED_TAX_RATE_FIRST_LARGE,
  DEED_TAX_RATE_FIRST_SMALL,
  DEED_TAX_RATE_SECOND,
} from './housePurchaseTaxCalculator'
import { calculateMortgage } from './mortgageCalculator'

export const MAX_MONTHLY_RENT_YUAN = 1_000_000
export const MAX_HOUSE_PRICE_WAN = 100_000 // 10 亿元
export const MIN_GROWTH_PERCENT = -20
export const MAX_GROWTH_PERCENT = 50
export const MIN_DOWN_PAYMENT_PERCENT = 0
export const MAX_DOWN_PAYMENT_PERCENT = 100
export const MIN_LOAN_YEARS = 1
export const MAX_LOAN_YEARS = 50
export const MIN_HOLDING_YEARS = 1
export const MAX_HOLDING_YEARS = 50
export const MAX_RATE_PERCENT = 20
export const MAX_ANNUAL_HOLDING_COST_YUAN = 10_000_000
export const MAX_ONE_TIME_COST_YUAN = 100_000_000
export const BREAKEVEN_SEARCH_HORIZON_YEARS = 50

export type DeedTaxPreset = 'first_le_90' | 'first_gt_90' | 'second' | 'custom'

export const DEED_TAX_PRESET_RATES: Record<Exclude<DeedTaxPreset, 'custom'>, number> = {
  first_le_90: DEED_TAX_RATE_FIRST_SMALL * 100, // 1%
  first_gt_90: DEED_TAX_RATE_FIRST_LARGE * 100, // 1.5%
  second: DEED_TAX_RATE_SECOND * 100, // 3%
}

export type RentVsBuyErrorCode =
  | 'invalid_monthly_rent'
  | 'monthly_rent_out_of_range'
  | 'invalid_rent_growth'
  | 'rent_growth_out_of_range'
  | 'invalid_house_price'
  | 'house_price_out_of_range'
  | 'invalid_down_payment_percent'
  | 'down_payment_percent_out_of_range'
  | 'invalid_loan_years'
  | 'loan_years_out_of_range'
  | 'invalid_mortgage_rate'
  | 'mortgage_rate_out_of_range'
  | 'invalid_holding_years'
  | 'holding_years_out_of_range'
  | 'invalid_annual_holding_cost'
  | 'annual_holding_cost_out_of_range'
  | 'invalid_home_appreciation'
  | 'home_appreciation_out_of_range'
  | 'invalid_opportunity_rate'
  | 'opportunity_rate_out_of_range'
  | 'invalid_rent_deposit'
  | 'rent_deposit_out_of_range'
  | 'invalid_rent_one_time_cost'
  | 'rent_one_time_cost_out_of_range'
  | 'invalid_deed_tax_rate'
  | 'deed_tax_rate_out_of_range'
  | 'invalid_extra_buying_cost'
  | 'extra_buying_cost_out_of_range'

export interface RentVsBuyInput {
  /** Monthly rent in yuan (元/月) */
  monthlyRentYuan: number
  /** Annual rent growth assumption (%) */
  rentAnnualGrowthPercent: number
  /** House total price in 10,000 yuan (万元) */
  housePriceWan: number
  /** Down payment ratio (%), 0..100 */
  downPaymentPercent: number
  /** Mortgage term in integer years, 1..50 */
  loanYears: number
  /** Annual mortgage interest rate (%) */
  annualMortgageRatePercent: number
  /** Planned holding period in integer years, 1..50 */
  holdingYears: number
  /** Annual property tax / HOA / maintenance cost in yuan (元/年) */
  annualHoldingCostYuan: number
  /** Annual home price appreciation assumption (%) */
  homeAppreciationPercent: number
  /** Fixed deposit / opportunity cost annual rate (%) */
  opportunityRatePercent: number
  /** Refundable rental deposit in yuan (元) — incurs opportunity cost */
  rentDepositYuan: number
  /** Non-refundable rental agency & moving fees in yuan (元) */
  rentOneTimeCostYuan: number
  /** Deed tax rate (%) — defaults follow 051 house-purchase-tax-calculator tiers */
  deedTaxRatePercent: number
  /** Extra one-time buying cost (agency, basic renovation, registration, etc.) in yuan (元) */
  extraBuyingCostYuan: number
}

export interface YearlyRentVsBuyPoint {
  year: number
  /** Monthly rent during this year */
  annualRentMonthlyAvg: number
  /** Cumulative rent paid through end of year */
  cumulativeRent: number
  /** Opportunity cost on rental deposit through end of year */
  rentDepositOppCost: number
  /** Total cumulative renting net cost (rent + agency fee + deposit opp cost) */
  rentTotalCost: number
  /** Cumulative mortgage interest paid through end of year */
  cumulativeMortgageInterest: number
  /** Cumulative mortgage principal repaid through end of year */
  cumulativeMortgagePrincipal: number
  /** Remaining mortgage principal at end of year */
  remainingPrincipal: number
  /** Cumulative property tax / HOA / maintenance paid through end of year */
  cumulativeHoldingCost: number
  /** Opportunity cost of down payment compounded at fixed-deposit rate */
  downPaymentOppCost: number
  /** Estimated property market value at end of year */
  estimatedHomeValue: number
  /** Home appreciation gain (or loss if negative) = estimatedHomeValue - housePriceYuan */
  homeAppreciationGain: number
  /** Gross buying cost before subtracting home appreciation */
  buyGrossCost: number
  /** Total net buying cost = buyGrossCost - homeAppreciationGain */
  buyTotalCost: number
  /** Positive means buying is cheaper (savings by buying); negative means renting is cheaper */
  costDifference: number
}

export type RentVsBuyWinner = 'rent' | 'buy' | 'tie'

export interface RentVsBuySummary {
  housePriceYuan: number
  downPaymentYuan: number
  loanPrincipalYuan: number
  isFullCashPurchase: boolean
  monthlyMortgagePayment: number
  deedTaxYuan: number
  buyingOneTimeCostYuan: number
  holdingYears: number
  /** Rent breakdown at end of holdingYears */
  rentTotalCost: number
  cumulativeRent: number
  rentOneTimeCostYuan: number
  rentDepositOppCost: number
  finalYearMonthlyRent: number
  /** Buy breakdown at end of holdingYears */
  buyTotalCost: number
  buyGrossCost: number
  cumulativeMortgageInterest: number
  cumulativeMortgagePrincipal: number
  remainingPrincipal: number
  cumulativeHoldingCost: number
  downPaymentOppCost: number
  estimatedHomeValue: number
  homeAppreciationGain: number
  /** rentTotalCost - buyTotalCost (>0 => buy cheaper; <0 => rent cheaper) */
  costDifference: number
  /** Absolute savings of the cheaper option */
  savingsAmount: number
  winner: RentVsBuyWinner
  /** First year within [1..holdingYears] where buyTotalCost <= rentTotalCost */
  breakevenYearInHolding: number | null
  /** First year within [1..50] where buyTotalCost <= rentTotalCost (to guide short holding periods too) */
  breakevenYearExtended: number | null
  /** Annual cumulative series for 1..holdingYears */
  yearlySeries: YearlyRentVsBuyPoint[]
}

export type RentVsBuyOutcome =
  | { ok: true; data: RentVsBuySummary }
  | { ok: false; errors: RentVsBuyErrorCode[] }

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function validateRentVsBuyInput(input: RentVsBuyInput): RentVsBuyErrorCode[] {
  const errors: RentVsBuyErrorCode[] = []

  if (!Number.isFinite(input.monthlyRentYuan) || input.monthlyRentYuan <= 0) {
    errors.push('invalid_monthly_rent')
  } else if (input.monthlyRentYuan > MAX_MONTHLY_RENT_YUAN) {
    errors.push('monthly_rent_out_of_range')
  }

  if (!Number.isFinite(input.rentAnnualGrowthPercent)) {
    errors.push('invalid_rent_growth')
  } else if (
    input.rentAnnualGrowthPercent < MIN_GROWTH_PERCENT ||
    input.rentAnnualGrowthPercent > MAX_GROWTH_PERCENT
  ) {
    errors.push('rent_growth_out_of_range')
  }

  if (!Number.isFinite(input.housePriceWan) || input.housePriceWan <= 0) {
    errors.push('invalid_house_price')
  } else if (input.housePriceWan > MAX_HOUSE_PRICE_WAN) {
    errors.push('house_price_out_of_range')
  }

  if (!Number.isFinite(input.downPaymentPercent)) {
    errors.push('invalid_down_payment_percent')
  } else if (
    input.downPaymentPercent < MIN_DOWN_PAYMENT_PERCENT ||
    input.downPaymentPercent > MAX_DOWN_PAYMENT_PERCENT
  ) {
    errors.push('down_payment_percent_out_of_range')
  }

  if (!Number.isFinite(input.loanYears) || !Number.isInteger(input.loanYears) || input.loanYears <= 0) {
    errors.push('invalid_loan_years')
  } else if (input.loanYears < MIN_LOAN_YEARS || input.loanYears > MAX_LOAN_YEARS) {
    errors.push('loan_years_out_of_range')
  }

  const isFullCash = Number.isFinite(input.downPaymentPercent) && input.downPaymentPercent === 100
  if (!Number.isFinite(input.annualMortgageRatePercent) || (!isFullCash && input.annualMortgageRatePercent <= 0) || input.annualMortgageRatePercent < 0) {
    errors.push('invalid_mortgage_rate')
  } else if (input.annualMortgageRatePercent > MAX_RATE_PERCENT) {
    errors.push('mortgage_rate_out_of_range')
  }

  if (
    !Number.isFinite(input.holdingYears) ||
    !Number.isInteger(input.holdingYears) ||
    input.holdingYears <= 0
  ) {
    errors.push('invalid_holding_years')
  } else if (input.holdingYears < MIN_HOLDING_YEARS || input.holdingYears > MAX_HOLDING_YEARS) {
    errors.push('holding_years_out_of_range')
  }

  if (!Number.isFinite(input.annualHoldingCostYuan) || input.annualHoldingCostYuan < 0) {
    errors.push('invalid_annual_holding_cost')
  } else if (input.annualHoldingCostYuan > MAX_ANNUAL_HOLDING_COST_YUAN) {
    errors.push('annual_holding_cost_out_of_range')
  }

  if (!Number.isFinite(input.homeAppreciationPercent)) {
    errors.push('invalid_home_appreciation')
  } else if (
    input.homeAppreciationPercent < MIN_GROWTH_PERCENT ||
    input.homeAppreciationPercent > MAX_GROWTH_PERCENT
  ) {
    errors.push('home_appreciation_out_of_range')
  }

  if (!Number.isFinite(input.opportunityRatePercent) || input.opportunityRatePercent < 0) {
    errors.push('invalid_opportunity_rate')
  } else if (input.opportunityRatePercent > MAX_RATE_PERCENT) {
    errors.push('opportunity_rate_out_of_range')
  }

  if (!Number.isFinite(input.rentDepositYuan) || input.rentDepositYuan < 0) {
    errors.push('invalid_rent_deposit')
  } else if (input.rentDepositYuan > MAX_ONE_TIME_COST_YUAN) {
    errors.push('rent_deposit_out_of_range')
  }

  if (!Number.isFinite(input.rentOneTimeCostYuan) || input.rentOneTimeCostYuan < 0) {
    errors.push('invalid_rent_one_time_cost')
  } else if (input.rentOneTimeCostYuan > MAX_ONE_TIME_COST_YUAN) {
    errors.push('rent_one_time_cost_out_of_range')
  }

  if (!Number.isFinite(input.deedTaxRatePercent) || input.deedTaxRatePercent < 0) {
    errors.push('invalid_deed_tax_rate')
  } else if (input.deedTaxRatePercent > MAX_RATE_PERCENT) {
    errors.push('deed_tax_rate_out_of_range')
  }

  if (!Number.isFinite(input.extraBuyingCostYuan) || input.extraBuyingCostYuan < 0) {
    errors.push('invalid_extra_buying_cost')
  } else if (input.extraBuyingCostYuan > MAX_ONE_TIME_COST_YUAN) {
    errors.push('extra_buying_cost_out_of_range')
  }

  return errors
}

export function calculateRentVsBuy(input: RentVsBuyInput): RentVsBuyOutcome {
  const errors = validateRentVsBuyInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const housePriceYuan = round2(input.housePriceWan * 10_000)
  const downPaymentYuan = round2(housePriceYuan * (input.downPaymentPercent / 100))
  const loanPrincipalYuan = round2(Math.max(0, housePriceYuan - downPaymentYuan))
  const isFullCashPurchase = loanPrincipalYuan <= 0

  const deedTaxYuan = round2(housePriceYuan * (input.deedTaxRatePercent / 100))
  const buyingOneTimeCostYuan = round2(deedTaxYuan + input.extraBuyingCostYuan)

  let monthlyMortgagePayment = 0
  let schedule: Array<{ interest: number; principal: number; remainingPrincipal: number }> = []

  if (!isFullCashPurchase) {
    const mortgageResult = calculateMortgage({
      principalYuan: loanPrincipalYuan,
      annualRatePercent: input.annualMortgageRatePercent,
      years: input.loanYears,
      method: 'equal-payment',
    })
    if (!mortgageResult.ok) {
      return { ok: false, errors: ['invalid_mortgage_rate'] }
    }
    monthlyMortgagePayment = mortgageResult.data.firstMonthPayment
    schedule = mortgageResult.data.schedule
  }

  const rentGrowth = input.rentAnnualGrowthPercent / 100
  const homeAppreciation = input.homeAppreciationPercent / 100
  const oppRate = input.opportunityRatePercent / 100

  const simYears = Math.max(input.holdingYears, BREAKEVEN_SEARCH_HORIZON_YEARS)
  const fullSeries: YearlyRentVsBuyPoint[] = []

  let cumulativeRent = 0
  let cumulativeMortgageInterest = 0
  let cumulativeMortgagePrincipal = 0
  let cumulativeHoldingCost = 0

  for (let year = 1; year <= simYears; year++) {
    const annualRentMonthlyAvg = input.monthlyRentYuan * Math.pow(1 + rentGrowth, year - 1)
    const yearRent = annualRentMonthlyAvg * 12
    cumulativeRent += yearRent

    const rentDepositOppCost = input.rentDepositYuan * (Math.pow(1 + oppRate, year) - 1)
    const rentTotalCost = cumulativeRent + input.rentOneTimeCostYuan + rentDepositOppCost

    if (!isFullCashPurchase && year <= input.loanYears) {
      const startIdx = (year - 1) * 12
      const endIdx = Math.min(year * 12, schedule.length)
      for (let m = startIdx; m < endIdx; m++) {
        cumulativeMortgageInterest += schedule[m].interest
        cumulativeMortgagePrincipal += schedule[m].principal
      }
    }

    const lastMonthIdx = Math.min(year * 12, schedule.length) - 1
    const remainingPrincipal =
      !isFullCashPurchase && year <= input.loanYears && lastMonthIdx >= 0
        ? schedule[lastMonthIdx].remainingPrincipal
        : 0

    cumulativeHoldingCost += input.annualHoldingCostYuan
    const downPaymentOppCost = downPaymentYuan * (Math.pow(1 + oppRate, year) - 1)
    const estimatedHomeValue = housePriceYuan * Math.pow(1 + homeAppreciation, year)
    const homeAppreciationGain = estimatedHomeValue - housePriceYuan

    const buyGrossCost =
      buyingOneTimeCostYuan +
      cumulativeMortgageInterest +
      cumulativeHoldingCost +
      downPaymentOppCost
    const buyTotalCost = buyGrossCost - homeAppreciationGain
    const costDifference = rentTotalCost - buyTotalCost

    fullSeries.push({
      year,
      annualRentMonthlyAvg: round2(annualRentMonthlyAvg),
      cumulativeRent: round2(cumulativeRent),
      rentDepositOppCost: round2(rentDepositOppCost),
      rentTotalCost: round2(rentTotalCost),
      cumulativeMortgageInterest: round2(cumulativeMortgageInterest),
      cumulativeMortgagePrincipal: round2(cumulativeMortgagePrincipal),
      remainingPrincipal: round2(remainingPrincipal),
      cumulativeHoldingCost: round2(cumulativeHoldingCost),
      downPaymentOppCost: round2(downPaymentOppCost),
      estimatedHomeValue: round2(estimatedHomeValue),
      homeAppreciationGain: round2(homeAppreciationGain),
      buyGrossCost: round2(buyGrossCost),
      buyTotalCost: round2(buyTotalCost),
      costDifference: round2(costDifference),
    })
  }

  const yearlySeries = fullSeries.slice(0, input.holdingYears)
  const finalPoint = yearlySeries[yearlySeries.length - 1]

  const breakevenInHolding = yearlySeries.find(p => p.buyTotalCost <= p.rentTotalCost)?.year ?? null
  const breakevenExtended = fullSeries.find(p => p.buyTotalCost <= p.rentTotalCost)?.year ?? null

  const diff = finalPoint.costDifference
  let winner: RentVsBuyWinner = 'tie'
  if (Math.abs(diff) >= 1) {
    winner = diff > 0 ? 'buy' : 'rent'
  }

  return {
    ok: true,
    data: {
      housePriceYuan,
      downPaymentYuan,
      loanPrincipalYuan,
      isFullCashPurchase,
      monthlyMortgagePayment: round2(monthlyMortgagePayment),
      deedTaxYuan,
      buyingOneTimeCostYuan,
      holdingYears: input.holdingYears,
      rentTotalCost: finalPoint.rentTotalCost,
      cumulativeRent: finalPoint.cumulativeRent,
      rentOneTimeCostYuan: round2(input.rentOneTimeCostYuan),
      rentDepositOppCost: finalPoint.rentDepositOppCost,
      finalYearMonthlyRent: finalPoint.annualRentMonthlyAvg,
      buyTotalCost: finalPoint.buyTotalCost,
      buyGrossCost: finalPoint.buyGrossCost,
      cumulativeMortgageInterest: finalPoint.cumulativeMortgageInterest,
      cumulativeMortgagePrincipal: finalPoint.cumulativeMortgagePrincipal,
      remainingPrincipal: finalPoint.remainingPrincipal,
      cumulativeHoldingCost: finalPoint.cumulativeHoldingCost,
      downPaymentOppCost: finalPoint.downPaymentOppCost,
      estimatedHomeValue: finalPoint.estimatedHomeValue,
      homeAppreciationGain: finalPoint.homeAppreciationGain,
      costDifference: finalPoint.costDifference,
      savingsAmount: round2(Math.abs(finalPoint.costDifference)),
      winner,
      breakevenYearInHolding: breakevenInHolding,
      breakevenYearExtended: breakevenExtended,
      yearlySeries,
    },
  }
}
