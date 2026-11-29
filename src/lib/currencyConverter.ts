export type CurrencyCode =
  | 'CNY'
  | 'USD'
  | 'EUR'
  | 'JPY'
  | 'GBP'
  | 'HKD'
  | 'AUD'
  | 'CAD'
  | 'SGD'
  | 'KRW'
  | 'TWD'
  | 'CHF'
  | 'THB'
  | 'MYR'

export interface CurrencyMeta {
  code: CurrencyCode
  symbol: string
  /** Static reference value: how many CNY equals 1 unit of this currency */
  cnyPerUnit: number
  names: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

export const STATIC_RATE_BASE_DATE = '2026-11'
export const QUICK_AMOUNTS = [100, 500, 1000, 10000] as const
export const MAX_CONVERTER_AMOUNT = 1_000_000_000_000
export const MAX_CUSTOM_RATE = 1_000_000_000

/**
 * Static reference exchange rate table anchored to CNY (1 CNY = 1.00 CNY).
 * Values represent how many CNY equal 1 unit of the given currency.
 * Intended purely for offline reference estimation, not live market quotes.
 */
export const CURRENCIES: CurrencyMeta[] = [
  {
    code: 'CNY',
    symbol: '¥',
    cnyPerUnit: 1,
    names: { 'zh-CN': '人民币', 'en-US': 'Chinese Yuan', 'ja-JP': '人民元' },
  },
  {
    code: 'USD',
    symbol: '$',
    cnyPerUnit: 7.25,
    names: { 'zh-CN': '美元', 'en-US': 'US Dollar', 'ja-JP': '米ドル' },
  },
  {
    code: 'EUR',
    symbol: '€',
    cnyPerUnit: 7.85,
    names: { 'zh-CN': '欧元', 'en-US': 'Euro', 'ja-JP': 'ユーロ' },
  },
  {
    code: 'JPY',
    symbol: '¥',
    cnyPerUnit: 0.048,
    names: { 'zh-CN': '日元', 'en-US': 'Japanese Yen', 'ja-JP': '日本円' },
  },
  {
    code: 'GBP',
    symbol: '£',
    cnyPerUnit: 9.15,
    names: { 'zh-CN': '英镑', 'en-US': 'British Pound', 'ja-JP': '英ポンド' },
  },
  {
    code: 'HKD',
    symbol: 'HK$',
    cnyPerUnit: 0.93,
    names: { 'zh-CN': '港币', 'en-US': 'Hong Kong Dollar', 'ja-JP': '香港ドル' },
  },
  {
    code: 'AUD',
    symbol: 'A$',
    cnyPerUnit: 4.72,
    names: { 'zh-CN': '澳元', 'en-US': 'Australian Dollar', 'ja-JP': '豪ドル' },
  },
  {
    code: 'CAD',
    symbol: 'C$',
    cnyPerUnit: 5.18,
    names: { 'zh-CN': '加元', 'en-US': 'Canadian Dollar', 'ja-JP': 'カナダドル' },
  },
  {
    code: 'SGD',
    symbol: 'S$',
    cnyPerUnit: 5.38,
    names: { 'zh-CN': '新加坡元', 'en-US': 'Singapore Dollar', 'ja-JP': 'シンガポールドル' },
  },
  {
    code: 'KRW',
    symbol: '₩',
    cnyPerUnit: 0.0052,
    names: { 'zh-CN': '韩元', 'en-US': 'South Korean Won', 'ja-JP': '韓国ウォン' },
  },
  {
    code: 'TWD',
    symbol: 'NT$',
    cnyPerUnit: 0.223,
    names: { 'zh-CN': '新台币', 'en-US': 'New Taiwan Dollar', 'ja-JP': '台湾ドル' },
  },
  {
    code: 'CHF',
    symbol: 'CHF',
    cnyPerUnit: 8.2,
    names: { 'zh-CN': '瑞士法郎', 'en-US': 'Swiss Franc', 'ja-JP': 'スイスフラン' },
  },
  {
    code: 'THB',
    symbol: '฿',
    cnyPerUnit: 0.21,
    names: { 'zh-CN': '泰铢', 'en-US': 'Thai Baht', 'ja-JP': 'タイバーツ' },
  },
  {
    code: 'MYR',
    symbol: 'RM',
    cnyPerUnit: 1.62,
    names: { 'zh-CN': '马来西亚林吉特', 'en-US': 'Malaysian Ringgit', 'ja-JP': 'マレーシアリンギット' },
  },
]

const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = Object.fromEntries(
  CURRENCIES.map(c => [c.code, c])
) as Record<CurrencyCode, CurrencyMeta>

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCY_MAP[code]
}

/**
 * Parse a strict decimal string; returns NaN for empty, whitespace-only,
 * non-numeric, or partially numeric strings like "12abc".
 */
export function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return NaN
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : NaN
}

/**
 * Compute the static reference rate from `from` to `to` via CNY pivot:
 * 1 `from` = (from.cnyPerUnit / to.cnyPerUnit) `to`.
 * Guarantees getReferenceRate(A, B) * getReferenceRate(B, A) === 1.
 */
export function getReferenceRate(from: CurrencyCode, to: CurrencyCode): number {
  if (from === to) return 1
  const fromMeta = CURRENCY_MAP[from]
  const toMeta = CURRENCY_MAP[to]
  return fromMeta.cnyPerUnit / toMeta.cnyPerUnit
}

export type CurrencyConverterErrorCode =
  | 'empty_amount'
  | 'invalid_amount'
  | 'negative_amount'
  | 'amount_out_of_range'
  | 'invalid_custom_rate'
  | 'non_positive_custom_rate'
  | 'custom_rate_out_of_range'

export interface ConvertCurrencyInput {
  amountInput: string
  from: CurrencyCode
  to: CurrencyCode
  useCustomRate?: boolean
  customRateInput?: string
}

export interface CurrencyConversionRow {
  currency: CurrencyMeta
  rate: number
  convertedAmount: number
}

export interface ConvertCurrencyResult {
  amount: number
  from: CurrencyMeta
  to: CurrencyMeta
  referenceRate: number
  effectiveRate: number
  inverseRate: number
  isCustomRate: boolean
  rawConvertedAmount: number
  convertedAmount: number
  allReferenceConversions: CurrencyConversionRow[]
}

export type ConvertCurrencyOutcome =
  | { ok: true; data: ConvertCurrencyResult }
  | { ok: false; errors: CurrencyConverterErrorCode[] }

export function roundAmount(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function formatCurrencyAmount(value: number): string {
  if (!Number.isFinite(value)) return '0.00'
  const abs = Math.abs(value)
  if (abs > 0 && abs < 0.01) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6,
    })
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatExchangeRate(rate: number): string {
  if (!Number.isFinite(rate)) return '0'
  const abs = Math.abs(rate)
  const maxFrac = abs >= 100 ? 4 : abs >= 1 ? 4 : 6
  const fixed = Number(rate.toFixed(maxFrac))
  return fixed.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFrac,
  })
}

export function formatRateInput(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return ''
  return String(Number(rate.toPrecision(8)))
}

export function convertCurrency(input: ConvertCurrencyInput): ConvertCurrencyOutcome {
  const errors: CurrencyConverterErrorCode[] = []
  const trimmedAmount = input.amountInput.trim()

  let parsedAmount = NaN
  if (!trimmedAmount) {
    errors.push('empty_amount')
  } else {
    parsedAmount = parseStrictNumber(trimmedAmount)
    if (Number.isNaN(parsedAmount)) {
      errors.push('invalid_amount')
    } else if (parsedAmount < 0) {
      errors.push('negative_amount')
    } else if (parsedAmount > MAX_CONVERTER_AMOUNT) {
      errors.push('amount_out_of_range')
    }
  }

  const referenceRate = getReferenceRate(input.from, input.to)
  let effectiveRate = referenceRate
  const isCustomRate = Boolean(input.useCustomRate)

  if (isCustomRate) {
    const customNum = parseStrictNumber(input.customRateInput ?? '')
    if (Number.isNaN(customNum)) {
      errors.push('invalid_custom_rate')
    } else if (customNum <= 0) {
      errors.push('non_positive_custom_rate')
    } else if (customNum > MAX_CUSTOM_RATE) {
      errors.push('custom_rate_out_of_range')
    } else {
      effectiveRate = customNum
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const rawConvertedAmount = parsedAmount * effectiveRate
  const convertedAmount = roundAmount(rawConvertedAmount, 4)
  const inverseRate = 1 / effectiveRate

  const allReferenceConversions: CurrencyConversionRow[] = CURRENCIES.map(currency => {
    const rate = getReferenceRate(input.from, currency.code)
    return {
      currency,
      rate,
      convertedAmount: roundAmount(parsedAmount * rate, 4),
    }
  })

  return {
    ok: true,
    data: {
      amount: parsedAmount,
      from: getCurrencyMeta(input.from),
      to: getCurrencyMeta(input.to),
      referenceRate,
      effectiveRate,
      inverseRate,
      isCustomRate,
      rawConvertedAmount,
      convertedAmount,
      allReferenceConversions,
    },
  }
}
