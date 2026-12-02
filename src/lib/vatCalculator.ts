/**
 * 增值税计算模块（含税价 ↔ 不含税价换算、销项税额与批量明细汇总）
 * 适用常见中国增值税税率（13% / 9% / 6%）与小规模纳税人征收率（3% / 1%）及自定义税率。
 */

export const MAX_VAT_AMOUNT = 100_000_000_000
export const MAX_VAT_RATE_PERCENT = 100

export const VAT_PRESET_RATES = [13, 9, 6, 3, 1] as const
export type VatPresetRate = (typeof VAT_PRESET_RATES)[number]

export type VatDirection = 'included_to_excluded' | 'excluded_to_included'

export type VatErrorCode =
  | 'invalid_rate'
  | 'rate_out_of_range'
  | 'empty_rows'
  | 'invalid_amount'
  | 'amount_non_positive'
  | 'amount_out_of_range'

export interface VatRowInput {
  id: string
  label?: string
  amount: string
}

export interface VatCalculationInput {
  direction: VatDirection
  ratePercent: string
  rows: VatRowInput[]
}

export interface VatRowResult {
  id: string
  label: string
  inputAmount: number
  taxExcluded: number
  taxAmount: number
  taxIncluded: number
}

export interface VatCalculationResult {
  direction: VatDirection
  ratePercent: number
  rateDecimal: number
  rows: VatRowResult[]
  totalTaxExcluded: number
  totalTaxAmount: number
  totalTaxIncluded: number
  taxShareOfIncluded: number
}

export interface VatRowValidationError {
  rowId: string
  rowIndex: number
  code: Extract<VatErrorCode, 'invalid_amount' | 'amount_non_positive' | 'amount_out_of_range'>
}

export type VatCalculationOutcome =
  | { ok: true; data: VatCalculationResult }
  | {
      ok: false
      errors: VatErrorCode[]
      rowErrors: VatRowValidationError[]
    }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

/**
 * 解析批量粘贴的多行金额文本（支持换行、逗号、分号、制表符分隔）
 */
export function parseBatchAmountsText(text: string): string[] {
  return text
    .split(/[\r\n;；\t]+/)
    .map(part => part.trim())
    .filter(Boolean)
}

/**
 * 单行含税/不含税换算（四舍五入到分，并保持 不含税价 + 税额 === 含税价）
 */
export function convertVatAmount(
  rawAmount: number,
  rateDecimal: number,
  direction: VatDirection
): {
  taxExcluded: number
  taxAmount: number
  taxIncluded: number
} {
  if (direction === 'included_to_excluded') {
    const taxIncluded = round2(rawAmount)
    const taxExcluded = round2(taxIncluded / (1 + rateDecimal))
    const taxAmount = round2(taxIncluded - taxExcluded)
    return { taxExcluded, taxAmount, taxIncluded }
  }

  const taxExcluded = round2(rawAmount)
  const taxAmount = round2(taxExcluded * rateDecimal)
  const taxIncluded = round2(taxExcluded + taxAmount)
  return { taxExcluded, taxAmount, taxIncluded }
}

/**
 * 批量或单笔增值税计算（先逐行四舍五入到分，再汇总合计）
 */
export function calculateVat(input: VatCalculationInput): VatCalculationOutcome {
  const errors: VatErrorCode[] = []
  const rowErrors: VatRowValidationError[] = []

  const parsedRate = parseFiniteNumber(input.ratePercent)
  if (parsedRate === null) {
    errors.push('invalid_rate')
  } else if (parsedRate < 0 || parsedRate > MAX_VAT_RATE_PERCENT) {
    errors.push('rate_out_of_range')
  }

  if (input.rows.length === 0) {
    errors.push('empty_rows')
  }

  const parsedRows: Array<{ id: string; label: string; amount: number }> = []
  input.rows.forEach((row, index) => {
    const num = parseFiniteNumber(row.amount)
    if (num === null) {
      rowErrors.push({ rowId: row.id, rowIndex: index, code: 'invalid_amount' })
      if (!errors.includes('invalid_amount')) errors.push('invalid_amount')
      return
    }
    if (num <= 0) {
      rowErrors.push({ rowId: row.id, rowIndex: index, code: 'amount_non_positive' })
      if (!errors.includes('amount_non_positive')) errors.push('amount_non_positive')
      return
    }
    if (num > MAX_VAT_AMOUNT) {
      rowErrors.push({ rowId: row.id, rowIndex: index, code: 'amount_out_of_range' })
      if (!errors.includes('amount_out_of_range')) errors.push('amount_out_of_range')
      return
    }
    parsedRows.push({
      id: row.id,
      label: row.label?.trim() || `#${index + 1}`,
      amount: num,
    })
  })

  if (errors.length > 0 || parsedRate === null) {
    return { ok: false, errors, rowErrors }
  }

  const ratePercent = Number(parsedRate.toFixed(4))
  const rateDecimal = ratePercent / 100

  const rows: VatRowResult[] = parsedRows.map(row => {
    const converted = convertVatAmount(row.amount, rateDecimal, input.direction)
    return {
      id: row.id,
      label: row.label,
      inputAmount: round2(row.amount),
      taxExcluded: converted.taxExcluded,
      taxAmount: converted.taxAmount,
      taxIncluded: converted.taxIncluded,
    }
  })

  const totalTaxExcluded = round2(rows.reduce((sum, r) => sum + r.taxExcluded, 0))
  const totalTaxAmount = round2(rows.reduce((sum, r) => sum + r.taxAmount, 0))
  const totalTaxIncluded = round2(rows.reduce((sum, r) => sum + r.taxIncluded, 0))
  const taxShareOfIncluded =
    totalTaxIncluded > 0 ? round2((totalTaxAmount / totalTaxIncluded) * 100) : 0

  return {
    ok: true,
    data: {
      direction: input.direction,
      ratePercent,
      rateDecimal,
      rows,
      totalTaxExcluded,
      totalTaxAmount,
      totalTaxIncluded,
      taxShareOfIncluded,
    },
  }
}
