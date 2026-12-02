import {
  calculateMortgage,
  type MortgageSummary,
  type RepaymentMethod,
  type ScheduleRow,
} from './mortgageCalculator'

export type { RepaymentMethod, ScheduleRow }

export type MortgageComparisonErrorCode =
  | 'invalid_amount'
  | 'amount_out_of_range'
  | 'invalid_years'
  | 'years_out_of_range'
  | 'invalid_rate'
  | 'rate_out_of_range'

export interface MortgageComparisonInput {
  /** Loan principal in 10,000 yuan (万元), valid range: 1..1000 */
  principalWan: number
  /** Loan term in integer years, valid range: 1..30 */
  years: number
  /** Annual interest rate in percentage (%), valid range: 1..10 */
  annualRatePercent: number
}

export interface RepaymentMethodSummary {
  method: RepaymentMethod
  /** Fixed monthly payment for equal-payment; first month payment for equal-principal */
  monthlyPaymentFirst: number
  /** Fixed monthly payment for equal-payment; last month payment for equal-principal */
  monthlyPaymentLast: number
  /** 0 for equal-payment; monthly decrease amount for equal-principal */
  monthlyDecrease: number
  totalInterest: number
  totalPayment: number
  /** Total interest / principal * 100 (%) */
  interestToPrincipalRatio: number
  schedule: ScheduleRow[]
}

export interface MonthlyPaymentSamplePoint {
  /** Sample label index */
  month: number
  year: number
  isFirstMonth: boolean
  equalPaymentMonthly: number
  equalPrincipalMonthly: number
  equalPaymentRemaining: number
  equalPrincipalRemaining: number
}

export interface MortgageComparisonSummary {
  principalWan: number
  principalYuan: number
  years: number
  totalMonths: number
  annualRatePercent: number
  monthlyRate: number
  equalPayment: RepaymentMethodSummary
  equalPrincipal: RepaymentMethodSummary
  /** equalPayment.totalInterest - equalPrincipal.totalInterest */
  interestDifference: number
  /** interestDifference / equalPayment.totalInterest * 100 (%) */
  interestSavingsPercent: number
  /** equalPrincipal.monthlyPaymentFirst - equalPayment.monthlyPaymentFirst */
  firstMonthPaymentDiff: number
  /** equalPayment.monthlyPaymentLast - equalPrincipal.monthlyPaymentLast */
  lastMonthPaymentDiff: number
  /** First month (1..totalMonths) where equal-principal monthly payment < equal-payment monthly payment */
  crossoverMonth: number | null
  /** Sampled payment series (monthly for 1-year loans; month 1 + each year-end for multi-year loans) */
  paymentSamples: MonthlyPaymentSamplePoint[]
}

export type MortgageComparisonResult =
  | { ok: true; data: MortgageComparisonSummary }
  | { ok: false; errors: MortgageComparisonErrorCode[] }

export const COMPARISON_MIN_AMOUNT_WAN = 1
export const COMPARISON_MAX_AMOUNT_WAN = 1000
export const COMPARISON_MIN_YEARS = 1
export const COMPARISON_MAX_YEARS = 30
export const COMPARISON_MIN_RATE_PERCENT = 1
export const COMPARISON_MAX_RATE_PERCENT = 10

export const DEFAULT_COMMERCIAL_RATE = 3.3
export const DEFAULT_HOUSING_FUND_RATE = 2.85

export function validateMortgageComparisonInput(
  input: MortgageComparisonInput
): MortgageComparisonErrorCode[] {
  const errors: MortgageComparisonErrorCode[] = []

  if (!Number.isFinite(input.principalWan) || input.principalWan <= 0) {
    errors.push('invalid_amount')
  } else if (
    input.principalWan < COMPARISON_MIN_AMOUNT_WAN ||
    input.principalWan > COMPARISON_MAX_AMOUNT_WAN
  ) {
    errors.push('amount_out_of_range')
  }

  if (!Number.isFinite(input.years) || !Number.isInteger(input.years) || input.years <= 0) {
    errors.push('invalid_years')
  } else if (
    input.years < COMPARISON_MIN_YEARS ||
    input.years > COMPARISON_MAX_YEARS
  ) {
    errors.push('years_out_of_range')
  }

  if (!Number.isFinite(input.annualRatePercent) || input.annualRatePercent <= 0) {
    errors.push('invalid_rate')
  } else if (
    input.annualRatePercent < COMPARISON_MIN_RATE_PERCENT ||
    input.annualRatePercent > COMPARISON_MAX_RATE_PERCENT
  ) {
    errors.push('rate_out_of_range')
  }

  return errors
}

function toMethodSummary(summary: MortgageSummary): RepaymentMethodSummary {
  const interestToPrincipalRatio =
    summary.principalYuan > 0
      ? (summary.totalInterest / summary.principalYuan) * 100
      : 0

  return {
    method: summary.method,
    monthlyPaymentFirst: summary.firstMonthPayment,
    monthlyPaymentLast: summary.lastMonthPayment,
    monthlyDecrease: summary.monthlyDecrease,
    totalInterest: summary.totalInterest,
    totalPayment: summary.totalPayment,
    interestToPrincipalRatio,
    schedule: summary.schedule,
  }
}

function buildPaymentSamples(
  years: number,
  equalPaymentSchedule: ScheduleRow[],
  equalPrincipalSchedule: ScheduleRow[]
): MonthlyPaymentSamplePoint[] {
  const totalMonths = years * 12
  const monthsToSample: number[] = []

  if (years === 1) {
    for (let m = 1; m <= totalMonths; m++) {
      monthsToSample.push(m)
    }
  } else {
    monthsToSample.push(1)
    for (let y = 1; y <= years; y++) {
      monthsToSample.push(y * 12)
    }
  }

  return monthsToSample.map(month => {
    const epRow = equalPaymentSchedule[month - 1]
    const eprRow = equalPrincipalSchedule[month - 1]
    return {
      month,
      year: month === 1 && years > 1 ? 0 : Math.ceil(month / 12),
      isFirstMonth: month === 1,
      equalPaymentMonthly: epRow.payment,
      equalPrincipalMonthly: eprRow.payment,
      equalPaymentRemaining: epRow.remainingPrincipal,
      equalPrincipalRemaining: eprRow.remainingPrincipal,
    }
  })
}

/**
 * Compare Equal Principal & Interest (等额本息) and Equal Principal (等额本金)
 * mortgage repayment methods side by side.
 */
export function calculateMortgageComparison(
  input: MortgageComparisonInput
): MortgageComparisonResult {
  const errors = validateMortgageComparisonInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const principalYuan = input.principalWan * 10_000
  const epCalc = calculateMortgage({
    principalYuan,
    annualRatePercent: input.annualRatePercent,
    years: input.years,
    method: 'equal-payment',
  })
  const eprCalc = calculateMortgage({
    principalYuan,
    annualRatePercent: input.annualRatePercent,
    years: input.years,
    method: 'equal-principal',
  })

  if (!epCalc.ok || !eprCalc.ok) {
    return { ok: false, errors: ['invalid_amount'] }
  }

  const equalPayment = toMethodSummary(epCalc.data)
  const equalPrincipal = toMethodSummary(eprCalc.data)

  const interestDifference = Math.max(
    0,
    equalPayment.totalInterest - equalPrincipal.totalInterest
  )
  const interestSavingsPercent =
    equalPayment.totalInterest > 0
      ? (interestDifference / equalPayment.totalInterest) * 100
      : 0

  const firstMonthPaymentDiff =
    equalPrincipal.monthlyPaymentFirst - equalPayment.monthlyPaymentFirst
  const lastMonthPaymentDiff =
    equalPayment.monthlyPaymentLast - equalPrincipal.monthlyPaymentLast

  let crossoverMonth: number | null = null
  for (let i = 0; i < epCalc.data.totalMonths; i++) {
    if (equalPrincipal.schedule[i].payment < equalPayment.schedule[i].payment) {
      crossoverMonth = i + 1
      break
    }
  }

  const paymentSamples = buildPaymentSamples(
    input.years,
    equalPayment.schedule,
    equalPrincipal.schedule
  )

  return {
    ok: true,
    data: {
      principalWan: input.principalWan,
      principalYuan,
      years: input.years,
      totalMonths: epCalc.data.totalMonths,
      annualRatePercent: input.annualRatePercent,
      monthlyRate: epCalc.data.monthlyRate,
      equalPayment,
      equalPrincipal,
      interestDifference,
      interestSavingsPercent,
      firstMonthPaymentDiff,
      lastMonthPaymentDiff,
      crossoverMonth,
      paymentSamples,
    },
  }
}
