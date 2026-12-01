import {
  calculateMortgage,
  MAX_ANNUAL_RATE_PERCENT,
  MAX_PRINCIPAL_YUAN,
  type MortgageSummary,
  type RepaymentMethod,
  type ScheduleRow,
} from './mortgageCalculator'

export type { RepaymentMethod, ScheduleRow }

export type HousingFundLoanErrorCode =
  | 'invalid_amount'
  | 'amount_out_of_range'
  | 'invalid_rate'
  | 'rate_out_of_range'
  | 'invalid_years'
  | 'years_out_of_range'

export interface HousingFundLoanInput {
  /** Loan principal in yuan (元) */
  principalYuan: number
  /** Annual interest rate in percentage, e.g. 2.85 for 2.85% */
  annualRatePercent: number
  /** Loan term in years (integer, 1..30) */
  years: number
}

export interface MethodLoanResult {
  method: RepaymentMethod
  principalYuan: number
  annualRatePercent: number
  years: number
  totalMonths: number
  monthlyRate: number
  /** Fixed monthly payment for equal-payment; first month payment for equal-principal */
  firstMonthPayment: number
  /** Fixed monthly payment for equal-payment; last month payment for equal-principal */
  lastMonthPayment: number
  /** 0 for equal-payment; positive monthly decrease for equal-principal */
  monthlyDecrease: number
  totalInterest: number
  totalPayment: number
  /** Total interest / principal * 100 (%) */
  interestToPrincipalRatio: number
  schedule: ScheduleRow[]
  first12: ScheduleRow[]
  last12: ScheduleRow[]
  omittedCount: number
}

export interface RemainingPrincipalPoint {
  year: number
  month: number
  equalPaymentRemaining: number
  equalPrincipalRemaining: number
  equalPaymentRemainingPercent: number
  equalPrincipalRemainingPercent: number
}

export interface HousingFundLoanComparison {
  /** equalPrincipal.firstMonthPayment - equalPayment.firstMonthPayment */
  firstMonthDiff: number
  /** equalPayment.lastMonthPayment - equalPrincipal.lastMonthPayment */
  lastMonthDiff: number
  /** equalPayment.totalInterest - equalPrincipal.totalInterest (saved by equal-principal) */
  totalInterestDiff: number
  /** equalPayment.totalPayment - equalPrincipal.totalPayment */
  totalPaymentDiff: number
  /** equalPayment.interestToPrincipalRatio - equalPrincipal.interestToPrincipalRatio */
  interestRatioDiff: number
  /** First month index (1..totalMonths) where equal-principal monthly payment < equal-payment monthly payment */
  crossoverMonth: number | null
  /** Midpoint year (ceil(years / 2)) snapshot for curve explanation */
  midpointYear: number
  midpointEqualPaymentRemainingPercent: number
  midpointEqualPrincipalRemainingPercent: number
}

export interface HousingFundLoanSummary {
  principalYuan: number
  annualRatePercent: number
  years: number
  totalMonths: number
  equalPayment: MethodLoanResult
  equalPrincipal: MethodLoanResult
  comparison: HousingFundLoanComparison
  yearlyCurve: RemainingPrincipalPoint[]
}

export type HousingFundLoanCalcResult =
  | { ok: true; data: HousingFundLoanSummary }
  | { ok: false; errors: HousingFundLoanErrorCode[] }

export const HOUSING_FUND_MIN_YEARS = 1
export const HOUSING_FUND_MAX_YEARS = 30
export const HOUSING_FUND_MAX_AMOUNT_YUAN = MAX_PRINCIPAL_YUAN
export const HOUSING_FUND_MAX_RATE_PERCENT = MAX_ANNUAL_RATE_PERCENT
/** Reference rate for first-home housing fund loan > 5 years */
export const DEFAULT_HOUSING_FUND_RATE = 2.85

export function validateHousingFundLoanInput(
  input: HousingFundLoanInput
): HousingFundLoanErrorCode[] {
  const errors: HousingFundLoanErrorCode[] = []

  if (!Number.isFinite(input.principalYuan) || input.principalYuan <= 0) {
    errors.push('invalid_amount')
  } else if (input.principalYuan > HOUSING_FUND_MAX_AMOUNT_YUAN) {
    errors.push('amount_out_of_range')
  }

  if (!Number.isFinite(input.years) || !Number.isInteger(input.years) || input.years <= 0) {
    errors.push('invalid_years')
  } else if (
    input.years < HOUSING_FUND_MIN_YEARS ||
    input.years > HOUSING_FUND_MAX_YEARS
  ) {
    errors.push('years_out_of_range')
  }

  if (!Number.isFinite(input.annualRatePercent) || input.annualRatePercent <= 0) {
    errors.push('invalid_rate')
  } else if (input.annualRatePercent > HOUSING_FUND_MAX_RATE_PERCENT) {
    errors.push('rate_out_of_range')
  }

  return errors
}

function toMethodResult(summary: MortgageSummary): MethodLoanResult {
  const interestToPrincipalRatio =
    summary.principalYuan > 0
      ? (summary.totalInterest / summary.principalYuan) * 100
      : 0

  return {
    method: summary.method,
    principalYuan: summary.principalYuan,
    annualRatePercent: summary.annualRatePercent,
    years: summary.years,
    totalMonths: summary.totalMonths,
    monthlyRate: summary.monthlyRate,
    firstMonthPayment: summary.firstMonthPayment,
    lastMonthPayment: summary.lastMonthPayment,
    monthlyDecrease: summary.monthlyDecrease,
    totalInterest: summary.totalInterest,
    totalPayment: summary.totalPayment,
    interestToPrincipalRatio,
    schedule: summary.schedule,
    first12: summary.first12,
    last12: summary.last12,
    omittedCount: summary.omittedCount,
  }
}

export function calculateHousingFundLoan(
  input: HousingFundLoanInput
): HousingFundLoanCalcResult {
  const errors = validateHousingFundLoanInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const epRes = calculateMortgage({
    principalYuan: input.principalYuan,
    annualRatePercent: input.annualRatePercent,
    years: input.years,
    method: 'equal-payment',
  })
  const eprRes = calculateMortgage({
    principalYuan: input.principalYuan,
    annualRatePercent: input.annualRatePercent,
    years: input.years,
    method: 'equal-principal',
  })

  if (!epRes.ok || !eprRes.ok) {
    return { ok: false, errors: ['invalid_amount'] }
  }

  const equalPayment = toMethodResult(epRes.data)
  const equalPrincipal = toMethodResult(eprRes.data)
  const totalMonths = equalPayment.totalMonths

  let crossoverMonth: number | null = null
  for (let i = 0; i < totalMonths; i++) {
    if (equalPrincipal.schedule[i].payment < equalPayment.schedule[i].payment) {
      crossoverMonth = equalPrincipal.schedule[i].month
      break
    }
  }

  const yearlyCurve: RemainingPrincipalPoint[] = [
    {
      year: 0,
      month: 0,
      equalPaymentRemaining: input.principalYuan,
      equalPrincipalRemaining: input.principalYuan,
      equalPaymentRemainingPercent: 100,
      equalPrincipalRemainingPercent: 100,
    },
  ]

  for (let y = 1; y <= input.years; y++) {
    const idx = y * 12 - 1
    const epRem = equalPayment.schedule[idx]?.remainingPrincipal ?? 0
    const eprRem = equalPrincipal.schedule[idx]?.remainingPrincipal ?? 0
    yearlyCurve.push({
      year: y,
      month: y * 12,
      equalPaymentRemaining: epRem,
      equalPrincipalRemaining: eprRem,
      equalPaymentRemainingPercent: (epRem / input.principalYuan) * 100,
      equalPrincipalRemainingPercent: (eprRem / input.principalYuan) * 100,
    })
  }

  const midpointYear = Math.max(1, Math.ceil(input.years / 2))
  const midPoint = yearlyCurve[midpointYear] ?? yearlyCurve[yearlyCurve.length - 1]

  const comparison: HousingFundLoanComparison = {
    firstMonthDiff: equalPrincipal.firstMonthPayment - equalPayment.firstMonthPayment,
    lastMonthDiff: equalPayment.lastMonthPayment - equalPrincipal.lastMonthPayment,
    totalInterestDiff: equalPayment.totalInterest - equalPrincipal.totalInterest,
    totalPaymentDiff: equalPayment.totalPayment - equalPrincipal.totalPayment,
    interestRatioDiff:
      equalPayment.interestToPrincipalRatio - equalPrincipal.interestToPrincipalRatio,
    crossoverMonth,
    midpointYear,
    midpointEqualPaymentRemainingPercent: midPoint.equalPaymentRemainingPercent,
    midpointEqualPrincipalRemainingPercent: midPoint.equalPrincipalRemainingPercent,
  }

  return {
    ok: true,
    data: {
      principalYuan: input.principalYuan,
      annualRatePercent: input.annualRatePercent,
      years: input.years,
      totalMonths,
      equalPayment,
      equalPrincipal,
      comparison,
      yearlyCurve,
    },
  }
}
