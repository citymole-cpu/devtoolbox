export type CronFieldKey = 'minute' | 'hour' | 'day' | 'month' | 'weekday'

export type CronLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export type CronErrorCode =
  | 'EMPTY_EXPRESSION'
  | 'INVALID_FIELD_COUNT'
  | 'EMPTY_TOKEN'
  | 'INVALID_STEP'
  | 'INVALID_RANGE'
  | 'RANGE_REVERSED'
  | 'INVALID_VALUE'
  | 'OUT_OF_RANGE'

export interface CronParseError {
  code: CronErrorCode
  fieldIndex: number | null // 0..4 for field-specific error, null for expression-level error
  field: CronFieldKey | null
  token?: string
  min?: number
  max?: number
  actualCount?: number
}

export interface ParsedCronExpression {
  raw: string
  parts: [string, string, string, string, string]
  minutes: number[]
  hours: number[]
  days: number[]
  months: number[]
  weekdays: number[]
  minutesSet: Set<number>
  hoursSet: Set<number>
  daysSet: Set<number>
  monthsSet: Set<number>
  weekdaysSet: Set<number>
  dayIsWildcard: boolean
  weekdayIsWildcard: boolean
  usesDayWeekdayOr: boolean
}

export type CronParseResult =
  | { ok: true; value: ParsedCronExpression }
  | { ok: false; error: CronParseError }

export interface CronFieldSpec {
  key: CronFieldKey
  index: number
  min: number
  max: number
  displayMax: number
  aliases?: Record<string, number>
}

export const MONTH_ALIASES: Record<string, number> = {
  JAN: 1,
  FEB: 2,
  MAR: 3,
  APR: 4,
  MAY: 5,
  JUN: 6,
  JUL: 7,
  AUG: 8,
  SEP: 9,
  OCT: 10,
  NOV: 11,
  DEC: 12,
}

export const WEEKDAY_ALIASES: Record<string, number> = {
  SUN: 0,
  MON: 1,
  TUE: 2,
  WED: 3,
  THU: 4,
  FRI: 5,
  SAT: 6,
}

export const CRON_FIELD_SPECS: CronFieldSpec[] = [
  { key: 'minute', index: 0, min: 0, max: 59, displayMax: 59 },
  { key: 'hour', index: 1, min: 0, max: 23, displayMax: 23 },
  { key: 'day', index: 2, min: 1, max: 31, displayMax: 31 },
  { key: 'month', index: 3, min: 1, max: 12, displayMax: 12, aliases: MONTH_ALIASES },
  { key: 'weekday', index: 4, min: 0, max: 7, displayMax: 6, aliases: WEEKDAY_ALIASES },
]

function normalizeValue(spec: CronFieldSpec, value: number): number {
  if (spec.key === 'weekday' && value === 7) return 0
  return value
}

function parseAtom(
  rawToken: string,
  spec: CronFieldSpec
): { ok: true; value: number; isSunAlias: boolean } | { ok: false; error: CronParseError } {
  const trimmed = rawToken.trim()
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'INVALID_VALUE',
        fieldIndex: spec.index,
        field: spec.key,
        token: rawToken,
      },
    }
  }

  const upper = trimmed.toUpperCase()
  if (spec.aliases && Object.prototype.hasOwnProperty.call(spec.aliases, upper)) {
    return {
      ok: true,
      value: spec.aliases[upper],
      isSunAlias: spec.key === 'weekday' && upper === 'SUN',
    }
  }

  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_VALUE',
        fieldIndex: spec.index,
        field: spec.key,
        token: trimmed,
        min: spec.min,
        max: spec.max,
      },
    }
  }

  const num = Number(trimmed)
  if (!Number.isInteger(num) || num < spec.min || num > spec.max) {
    return {
      ok: false,
      error: {
        code: 'OUT_OF_RANGE',
        fieldIndex: spec.index,
        field: spec.key,
        token: trimmed,
        min: spec.min,
        max: spec.max,
      },
    }
  }

  return { ok: true, value: num, isSunAlias: false }
}

function parseField(
  rawField: string,
  spec: CronFieldSpec
): { ok: true; values: number[]; set: Set<number> } | { ok: false; error: CronParseError } {
  const segments = rawField.split(',')
  const set = new Set<number>()

  for (const segment of segments) {
    if (segment === '') {
      return {
        ok: false,
        error: {
          code: 'EMPTY_TOKEN',
          fieldIndex: spec.index,
          field: spec.key,
          token: rawField,
        },
      }
    }

    const slashParts = segment.split('/')
    if (slashParts.length > 2) {
      return {
        ok: false,
        error: {
          code: 'INVALID_STEP',
          fieldIndex: spec.index,
          field: spec.key,
          token: segment,
        },
      }
    }

    const basePart = slashParts[0]
    let step = 1
    const hasStep = slashParts.length === 2

    if (hasStep) {
      const stepStr = slashParts[1]
      if (!/^\d+$/.test(stepStr)) {
        return {
          ok: false,
          error: {
            code: 'INVALID_STEP',
            fieldIndex: spec.index,
            field: spec.key,
            token: segment,
          },
        }
      }
      step = Number(stepStr)
      if (!Number.isInteger(step) || step <= 0) {
        return {
          ok: false,
          error: {
            code: 'INVALID_STEP',
            fieldIndex: spec.index,
            field: spec.key,
            token: segment,
          },
        }
      }
    }

    if (basePart === '*') {
      const rangeEnd = spec.displayMax
      for (let v = spec.min; v <= rangeEnd; v += step) {
        set.add(normalizeValue(spec, v))
      }
      continue
    }

    if (basePart.includes('-')) {
      const rangeParts = basePart.split('-')
      if (rangeParts.length !== 2 || !rangeParts[0] || !rangeParts[1]) {
        return {
          ok: false,
          error: {
            code: 'INVALID_RANGE',
            fieldIndex: spec.index,
            field: spec.key,
            token: segment,
          },
        }
      }

      const startParsed = parseAtom(rangeParts[0], spec)
      if ('error' in startParsed) return { ok: false, error: startParsed.error }
      const endParsed = parseAtom(rangeParts[1], spec)
      if ('error' in endParsed) return { ok: false, error: endParsed.error }

      const start = startParsed.value
      let end = endParsed.value

      // Allow FRI-SUN / MON-SUN where SUN acts as 7 at the end of a range
      if (spec.key === 'weekday' && endParsed.isSunAlias && start > 0) {
        end = 7
      }

      if (start > end) {
        return {
          ok: false,
          error: {
            code: 'RANGE_REVERSED',
            fieldIndex: spec.index,
            field: spec.key,
            token: basePart,
          },
        }
      }

      for (let v = start; v <= end; v += step) {
        set.add(normalizeValue(spec, v))
      }
      continue
    }

    const singleParsed = parseAtom(basePart, spec)
    if ('error' in singleParsed) return { ok: false, error: singleParsed.error }

    if (hasStep) {
      const start = normalizeValue(spec, singleParsed.value)
      const rangeEnd = spec.displayMax
      for (let v = start; v <= rangeEnd; v += step) {
        set.add(normalizeValue(spec, v))
      }
    } else {
      set.add(normalizeValue(spec, singleParsed.value))
    }
  }

  const values = Array.from(set).sort((a, b) => a - b)
  return { ok: true, values, set }
}

export function parseCronExpression(expression: string): CronParseResult {
  const trimmed = expression.trim()
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_EXPRESSION',
        fieldIndex: null,
        field: null,
      },
    }
  }

  const parts = trimmed.split(/\s+/)
  if (parts.length !== 5) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FIELD_COUNT',
        fieldIndex: null,
        field: null,
        actualCount: parts.length,
      },
    }
  }

  const parsedFields: { values: number[]; set: Set<number> }[] = []
  for (let i = 0; i < 5; i++) {
    const result = parseField(parts[i], CRON_FIELD_SPECS[i])
    if ('error' in result) {
      return { ok: false, error: result.error }
    }
    parsedFields.push(result)
  }

  const dayIsWildcard = parts[2] === '*'
  const weekdayIsWildcard = parts[4] === '*'

  return {
    ok: true,
    value: {
      raw: trimmed,
      parts: [parts[0], parts[1], parts[2], parts[3], parts[4]],
      minutes: parsedFields[0].values,
      hours: parsedFields[1].values,
      days: parsedFields[2].values,
      months: parsedFields[3].values,
      weekdays: parsedFields[4].values,
      minutesSet: parsedFields[0].set,
      hoursSet: parsedFields[1].set,
      daysSet: parsedFields[2].set,
      monthsSet: parsedFields[3].set,
      weekdaysSet: parsedFields[4].set,
      dayIsWildcard,
      weekdayIsWildcard,
      usesDayWeekdayOr: !dayIsWildcard && !weekdayIsWildcard,
    },
  }
}

function findNextGreater(sorted: number[], current: number): number | null {
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] > current) return sorted[i]
  }
  return null
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function matchesCalendarDate(
  parsed: ParsedCronExpression,
  year: number,
  month: number,
  day: number
): boolean {
  const dow = new Date(year, month - 1, day).getDay()
  const dayMatch = parsed.daysSet.has(day)
  const weekdayMatch = parsed.weekdaysSet.has(dow)

  if (parsed.dayIsWildcard && parsed.weekdayIsWildcard) {
    return true
  }
  if (parsed.dayIsWildcard) {
    return weekdayMatch
  }
  if (parsed.weekdayIsWildcard) {
    return dayMatch
  }
  // Standard Vixie cron OR semantics when both day-of-month and day-of-week are restricted
  return dayMatch || weekdayMatch
}

export function getNextCronRuns(
  expressionOrParsed: string | ParsedCronExpression,
  count = 10,
  fromDate: Date = new Date()
): Date[] {
  if (count <= 0) return []

  const parsed =
    typeof expressionOrParsed === 'string'
      ? (() => {
          const res = parseCronExpression(expressionOrParsed)
          return 'value' in res ? res.value : null
        })()
      : expressionOrParsed

  if (!parsed) return []

  const firstMonth = parsed.months[0]
  const firstHour = parsed.hours[0]
  const firstMinute = parsed.minutes[0]

  const start = new Date(fromDate.getTime())
  start.setSeconds(0, 0)
  start.setMinutes(start.getMinutes() + 1)

  let year = start.getFullYear()
  let month = start.getMonth() + 1 // 1..12
  let day = start.getDate() // 1..31
  let hour = start.getHours() // 0..23
  let minute = start.getMinutes() // 0..59

  const maxYear = fromDate.getFullYear() + 100
  const results: Date[] = []

  while (results.length < count && year <= maxYear) {
    if (!parsed.monthsSet.has(month)) {
      const nextMonth = findNextGreater(parsed.months, month)
      if (nextMonth !== null) {
        month = nextMonth
      } else {
        year += 1
        month = firstMonth
      }
      day = 1
      hour = firstHour
      minute = firstMinute
      continue
    }

    const dim = getDaysInMonth(year, month)
    if (day > dim) {
      month += 1
      if (month > 12) {
        year += 1
        month = 1
      }
      day = 1
      hour = firstHour
      minute = firstMinute
      continue
    }

    if (!matchesCalendarDate(parsed, year, month, day)) {
      day += 1
      hour = firstHour
      minute = firstMinute
      continue
    }

    if (!parsed.hoursSet.has(hour)) {
      const nextHour = findNextGreater(parsed.hours, hour)
      if (nextHour !== null) {
        hour = nextHour
        minute = firstMinute
      } else {
        day += 1
        hour = firstHour
        minute = firstMinute
      }
      continue
    }

    if (!parsed.minutesSet.has(minute)) {
      const nextMinute = findNextGreater(parsed.minutes, minute)
      if (nextMinute !== null) {
        minute = nextMinute
      } else {
        const nextHour = findNextGreater(parsed.hours, hour)
        if (nextHour !== null) {
          hour = nextHour
          minute = firstMinute
        } else {
          day += 1
          hour = firstHour
          minute = firstMinute
        }
      }
      continue
    }

    const candidate = new Date(year, month - 1, day, hour, minute, 0, 0)
    if (candidate.getTime() > fromDate.getTime()) {
      results.push(candidate)
    }

    // Advance by 1 minute
    minute += 1
    if (minute > 59) {
      minute = firstMinute
      hour += 1
      if (hour > 23) {
        hour = firstHour
        day += 1
      }
    }
  }

  return results
}

const FIELD_LABELS: Record<CronLanguage, Record<CronFieldKey, string>> = {
  'zh-CN': {
    minute: '分',
    hour: '时',
    day: '日',
    month: '月',
    weekday: '周',
  },
  'en-US': {
    minute: 'Minute',
    hour: 'Hour',
    day: 'Day of Month',
    month: 'Month',
    weekday: 'Day of Week',
  },
  'ja-JP': {
    minute: '分',
    hour: '時',
    day: '日',
    month: '月',
    weekday: '曜日',
  },
}

export function formatCronError(error: CronParseError, lang: CronLanguage): string {
  const pos = error.fieldIndex !== null ? error.fieldIndex + 1 : null
  const fieldName = error.field ? FIELD_LABELS[lang][error.field] : ''

  if (lang === 'en-US') {
    const prefix = pos !== null ? `Field ${pos} (${fieldName}): ` : ''
    switch (error.code) {
      case 'EMPTY_EXPRESSION':
        return 'Please enter a 5-field Cron expression (minute hour day month weekday).'
      case 'INVALID_FIELD_COUNT':
        return `Cron expression must have exactly 5 fields (minute hour day month weekday), found ${error.actualCount ?? 0}.`
      case 'EMPTY_TOKEN':
        return `${prefix}contains an empty list item (check leading, trailing, or consecutive commas).`
      case 'INVALID_STEP':
        return `${prefix}invalid step syntax "${error.token ?? ''}". Step must be a positive integer (e.g. */5).`
      case 'INVALID_RANGE':
        return `${prefix}invalid range syntax "${error.token ?? ''}". Use start-end (e.g. 1-5).`
      case 'RANGE_REVERSED':
        return `${prefix}range start cannot be greater than end in "${error.token ?? ''}".`
      case 'INVALID_VALUE':
        return `${prefix}unrecognized value "${error.token ?? ''}". Expected an integer in ${error.min}–${error.max}${error.field === 'month' ? ' or JAN–DEC' : error.field === 'weekday' ? ' or SUN–SAT' : ''}.`
      case 'OUT_OF_RANGE':
        return `${prefix}value "${error.token ?? ''}" is out of range (allowed: ${error.min}–${error.max}).`
    }
  }

  if (lang === 'ja-JP') {
    const prefix = pos !== null ? `第 ${pos} フィールド（${fieldName}）: ` : ''
    switch (error.code) {
      case 'EMPTY_EXPRESSION':
        return '標準の 5 フィールド Cron 式（分 時 日 月 曜日）を入力してください。'
      case 'INVALID_FIELD_COUNT':
        return `Cron 式は 5 つのフィールド（分 時 日 月 曜日）である必要があります（現在 ${error.actualCount ?? 0} 個）。`
      case 'EMPTY_TOKEN':
        return `${prefix}空の要素が含まれています（カンマの位置を確認してください）。`
      case 'INVALID_STEP':
        return `${prefix}ステップ指定 "${error.token ?? ''}" が無効です。1 以上の整数を指定してください（例: */5）。`
      case 'INVALID_RANGE':
        return `${prefix}範囲指定 "${error.token ?? ''}" が無効です（例: 1-5）。`
      case 'RANGE_REVERSED':
        return `${prefix}範囲 "${error.token ?? ''}" の開始値が終了値より大きくなっています。`
      case 'INVALID_VALUE':
        return `${prefix}値 "${error.token ?? ''}" を解釈できません（${error.min}〜${error.max}${error.field === 'month' ? ' または JAN〜DEC' : error.field === 'weekday' ? ' または SUN〜SAT' : ''}）。`
      case 'OUT_OF_RANGE':
        return `${prefix}値 "${error.token ?? ''}" が範囲外です（許容範囲: ${error.min}〜${error.max}）。`
    }
  }

  // zh-CN
  const prefix = pos !== null ? `第 ${pos} 个字段（${fieldName}）：` : ''
  switch (error.code) {
    case 'EMPTY_EXPRESSION':
      return '请输入标准 5 段 Cron 表达式（分 时 日 月 周）。'
    case 'INVALID_FIELD_COUNT':
      return `Cron 表达式必须包含 5 个字段（分 时 日 月 周），当前为 ${error.actualCount ?? 0} 个。`
    case 'EMPTY_TOKEN':
      return `${prefix}包含空项，请检查是否有多余或连续的逗号。`
    case 'INVALID_STEP':
      return `${prefix}步进语法 "${error.token ?? ''}" 无效，步长必须为正整数（如 */5）。`
    case 'INVALID_RANGE':
      return `${prefix}区间语法 "${error.token ?? ''}" 无效，请使用 起-止 格式（如 1-5）。`
    case 'RANGE_REVERSED':
      return `${prefix}区间 "${error.token ?? ''}" 的起始值不能大于结束值。`
    case 'INVALID_VALUE':
      return `${prefix}无法识别的值 "${error.token ?? ''}"，应为 ${error.min}–${error.max} 的整数${error.field === 'month' ? '或 JAN–DEC' : error.field === 'weekday' ? '或 SUN–SAT' : ''}。`
    case 'OUT_OF_RANGE':
      return `${prefix}数值 "${error.token ?? ''}" 超出允许范围（${error.min}–${error.max}）。`
  }
}

export type FieldBuilderMode = 'every' | 'step' | 'range' | 'specific' | 'custom'

export interface FieldBuilderState {
  mode: FieldBuilderMode
  step: number
  rangeStart: number
  rangeEnd: number
  specificValues: number[]
  raw: string
}

export function getFieldSpec(field: CronFieldKey): CronFieldSpec {
  const found = CRON_FIELD_SPECS.find(s => s.key === field)
  if (!found) {
    throw new Error(`Unknown cron field: ${field}`)
  }
  return found
}

export function parseFieldBuilderState(rawField: string, field: CronFieldKey): FieldBuilderState {
  const spec = getFieldSpec(field)
  const trimmed = rawField.trim()
  const defaultState: FieldBuilderState = {
    mode: 'custom',
    step: spec.key === 'minute' ? 5 : 2,
    rangeStart: spec.min,
    rangeEnd: Math.min(spec.displayMax, spec.min + (spec.key === 'weekday' ? 4 : 5)),
    specificValues: [spec.min],
    raw: trimmed,
  }

  if (trimmed === '*') {
    return { ...defaultState, mode: 'every' }
  }

  const stepMatch = /^\*\/(\d+)$/.exec(trimmed)
  if (stepMatch) {
    const step = Number(stepMatch[1])
    if (step >= 1) {
      return { ...defaultState, mode: 'step', step }
    }
  }

  const rangeMatch = /^([A-Za-z0-9]+)-([A-Za-z0-9]+)$/.exec(trimmed)
  if (rangeMatch) {
    const startRes = parseAtom(rangeMatch[1], spec)
    const endRes = parseAtom(rangeMatch[2], spec)
    if ('value' in startRes && 'value' in endRes) {
      const start = normalizeValue(spec, startRes.value)
      const end = normalizeValue(spec, endRes.value)
      if (start <= end) {
        return { ...defaultState, mode: 'range', rangeStart: start, rangeEnd: end }
      }
    }
  }

  if (!trimmed.includes('/') && !trimmed.includes('-') && !trimmed.includes('*')) {
    const items = trimmed.split(',')
    if (items.length > 0 && items.every(Boolean)) {
      const nums: number[] = []
      let allValid = true
      for (const item of items) {
        const res = parseAtom(item, spec)
        if (!('value' in res)) {
          allValid = false
          break
        }
        nums.push(normalizeValue(spec, res.value))
      }
      if (allValid) {
        const unique = Array.from(new Set(nums)).sort((a, b) => a - b)
        return { ...defaultState, mode: 'specific', specificValues: unique }
      }
    }
  }

  return defaultState
}

export function buildFieldExpression(state: FieldBuilderState, field: CronFieldKey): string {
  const spec = getFieldSpec(field)
  switch (state.mode) {
    case 'every':
      return '*'
    case 'step': {
      const step = Math.max(1, Math.floor(state.step || 1))
      return `*/${step}`
    }
    case 'range': {
      const start = Math.max(spec.min, Math.min(spec.displayMax, Math.floor(state.rangeStart)))
      const end = Math.max(start, Math.min(spec.displayMax, Math.floor(state.rangeEnd)))
      return `${start}-${end}`
    }
    case 'specific': {
      const unique = Array.from(
        new Set(
          state.specificValues
            .map(v => Math.max(spec.min, Math.min(spec.displayMax, Math.floor(v))))
        )
      ).sort((a, b) => a - b)
      return unique.length > 0 ? unique.join(',') : String(spec.min)
    }
    case 'custom':
    default:
      return state.raw || '*'
  }
}
