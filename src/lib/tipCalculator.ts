export type RoundingMode = 'none' | 'dime' | 'yuan'

export type TipErrorCode =
  | 'invalid_bill'
  | 'bill_out_of_range'
  | 'invalid_tip_percent'
  | 'tip_percent_out_of_range'
  | 'invalid_people'
  | 'people_out_of_range'

export interface TipCalculatorInput {
  billAmount: string
  tipPercent: string
  peopleCount: string
  roundingMode: RoundingMode
}

export interface TipCalculatorData {
  billAmount: number
  tipPercent: number
  peopleCount: number
  roundingMode: RoundingMode
  rawTipAmount: number
  rawTotalAmount: number
  rawPerPersonTotal: number
  rawPerPersonTip: number
  tipAmount: number
  totalAmount: number
  perPersonTotal: number
  perPersonTip: number
  effectiveTipPercent: number
}

export type TipCalculatorOutcome =
  | { ok: true; data: TipCalculatorData }
  | { ok: false; errors: TipErrorCode[] }

export const MAX_BILL_AMOUNT = 1_000_000_000
export const MIN_TIP_PERCENT = 0
export const MAX_TIP_PERCENT = 100
export const SLIDER_MAX_TIP_PERCENT = 30
export const MIN_PEOPLE = 1
export const MAX_PEOPLE = 20

function roundToPrecision(value: number, step: number): number {
  if (step === 1) {
    return Math.round(value + Number.EPSILON)
  }
  const factor = Math.round(1 / step)
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function applyRounding(value: number, mode: RoundingMode): number {
  if (mode === 'yuan') return roundToPrecision(value, 1)
  if (mode === 'dime') return roundToPrecision(value, 0.1)
  return roundToPrecision(value, 0.01)
}

export function calculateTip(input: TipCalculatorInput): TipCalculatorOutcome {
  const errors: TipErrorCode[] = []

  const billStr = input.billAmount.trim()
  const bill = billStr === '' ? NaN : Number(billStr)
  if (!Number.isFinite(bill) || bill <= 0) {
    errors.push('invalid_bill')
  } else if (bill > MAX_BILL_AMOUNT) {
    errors.push('bill_out_of_range')
  }

  const tipStr = input.tipPercent.trim()
  const tipPercent = tipStr === '' ? NaN : Number(tipStr)
  if (!Number.isFinite(tipPercent)) {
    errors.push('invalid_tip_percent')
  } else if (tipPercent < MIN_TIP_PERCENT || tipPercent > MAX_TIP_PERCENT) {
    errors.push('tip_percent_out_of_range')
  }

  const peopleStr = input.peopleCount.trim()
  const peopleCount = peopleStr === '' ? NaN : Number(peopleStr)
  if (!Number.isFinite(peopleCount) || !Number.isInteger(peopleCount)) {
    errors.push('invalid_people')
  } else if (peopleCount < MIN_PEOPLE || peopleCount > MAX_PEOPLE) {
    errors.push('people_out_of_range')
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const rawTipAmount = bill * (tipPercent / 100)
  const rawTotalAmount = bill + rawTipAmount
  const rawPerPersonTotal = rawTotalAmount / peopleCount
  const rawPerPersonTip = rawTipAmount / peopleCount

  const tipAmount = applyRounding(rawTipAmount, input.roundingMode)
  const totalAmount = applyRounding(rawTotalAmount, input.roundingMode)
  const perPersonTotal = applyRounding(totalAmount / peopleCount, input.roundingMode)
  const perPersonTip = applyRounding(tipAmount / peopleCount, input.roundingMode)
  const effectiveTipPercent = bill > 0 ? roundToPrecision((tipAmount / bill) * 100, 0.01) : 0

  return {
    ok: true,
    data: {
      billAmount: bill,
      tipPercent,
      peopleCount,
      roundingMode: input.roundingMode,
      rawTipAmount,
      rawTotalAmount,
      rawPerPersonTotal,
      rawPerPersonTip,
      tipAmount,
      totalAmount,
      perPersonTotal,
      perPersonTip,
      effectiveTipPercent,
    },
  }
}
