export type SeparatorMode = 'none' | 'space' | 'newline' | 'custom'

export interface TextRepeaterOptions {
  text: string
  count: number
  separatorMode: SeparatorMode
  customSeparator?: string
  addNumbering?: boolean
  trimInput?: boolean
  maxOutputLength?: number
}

export type TextRepeaterErrorCode =
  | 'INVALID_COUNT'
  | 'NOT_AN_INTEGER'
  | 'COUNT_TOO_SMALL'
  | 'COUNT_TOO_LARGE'
  | 'OUTPUT_TOO_LONG'

export interface TextRepeaterError {
  code: TextRepeaterErrorCode
  message: string
  min?: number
  max?: number
  estimatedLength?: number
  maxLength?: number
}

export interface TextRepeaterStats {
  charCount: number
  lineCount: number
  byteLength: number
  repeatCount: number
}

export interface TextRepeaterResult {
  status: 'ok' | 'empty' | 'error'
  output: string
  stats: TextRepeaterStats
  error: TextRepeaterError | null
}

export interface TextRepeaterPreset {
  id: string
  text: string
  count: number
  separatorMode: SeparatorMode
  customSeparator: string
  addNumbering: boolean
  trimInput: boolean
}

export const TEXT_REPEATER_LIMITS = {
  MIN_COUNT: 1,
  MAX_COUNT: 10_000,
  MAX_OUTPUT_LENGTH: 1_000_000,
} as const

export const DEFAULT_TEXT_REPEATER_OPTIONS: Omit<TextRepeaterOptions, 'maxOutputLength'> = {
  text: 'Hello, DevToolBox!',
  count: 5,
  separatorMode: 'newline',
  customSeparator: ', ',
  addNumbering: false,
  trimInput: false,
}

export const TEXT_REPEATER_PRESETS: TextRepeaterPreset[] = [
  {
    id: 'numbered-list',
    text: 'Test Item',
    count: 10,
    separatorMode: 'newline',
    customSeparator: ', ',
    addNumbering: true,
    trimInput: true,
  },
  {
    id: 'social-burst',
    text: '🔥',
    count: 20,
    separatorMode: 'none',
    customSeparator: '',
    addNumbering: false,
    trimInput: false,
  },
  {
    id: 'sql-placeholders',
    text: '?',
    count: 12,
    separatorMode: 'custom',
    customSeparator: ', ',
    addNumbering: false,
    trimInput: true,
  },
  {
    id: 'divider-line',
    text: '-',
    count: 50,
    separatorMode: 'none',
    customSeparator: '',
    addNumbering: false,
    trimInput: false,
  },
  {
    id: 'mock-logs',
    text: '[INFO] Health check passed',
    count: 8,
    separatorMode: 'newline',
    customSeparator: ', ',
    addNumbering: true,
    trimInput: true,
  },
]

const EMPTY_STATS: TextRepeaterStats = {
  charCount: 0,
  lineCount: 0,
  byteLength: 0,
  repeatCount: 0,
}

export function resolveSeparator(mode: SeparatorMode, customSeparator = ''): string {
  switch (mode) {
    case 'none':
      return ''
    case 'space':
      return ' '
    case 'newline':
      return '\n'
    case 'custom':
      return customSeparator
  }
}

/**
 * Computes the total number of decimal digits across integers 1..n in O(log10(n)).
 */
export function sumDigitLengths(n: number): number {
  if (n <= 0) return 0
  let total = 0
  let digits = 1
  let start = 1
  while (start <= n) {
    const end = Math.min(n, start * 10 - 1)
    total += (end - start + 1) * digits
    start *= 10
    digits += 1
  }
  return total
}

export function estimateRepeatedLength(
  unitLength: number,
  count: number,
  separatorLength: number,
  addNumbering: boolean
): number {
  if (count <= 0) return 0
  const baseLength = unitLength * count + separatorLength * (count - 1)
  if (!addNumbering) return baseLength
  // Each item has `${index}. ` prepended -> digit length + 2 chars (". ")
  const numberingOverhead = sumDigitLengths(count) + count * 2
  return baseLength + numberingOverhead
}

export function calculateUtf8ByteLength(text: string): number {
  if (!text) return 0
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length
  }
  let bytes = 0
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    if (code < 0x80) {
      bytes += 1
    } else if (code < 0x800) {
      bytes += 2
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4
        i += 1
      } else {
        bytes += 3
      }
    } else {
      bytes += 3
    }
  }
  return bytes
}

export function countLines(text: string): number {
  if (text.length === 0) return 0
  let lines = 1
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) {
      lines += 1
    }
  }
  return lines
}

export function repeatText(options: TextRepeaterOptions): TextRepeaterResult {
  const {
    text,
    count,
    separatorMode,
    customSeparator = '',
    addNumbering = false,
    trimInput = false,
    maxOutputLength = TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH,
  } = options

  // 1. Validate repeat count first so invalid counts always surface clearly
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    return {
      status: 'error',
      output: '',
      stats: { ...EMPTY_STATS },
      error: {
        code: 'INVALID_COUNT',
        message: 'Repeat count must be a valid number.',
      },
    }
  }

  if (!Number.isInteger(count)) {
    return {
      status: 'error',
      output: '',
      stats: { ...EMPTY_STATS },
      error: {
        code: 'NOT_AN_INTEGER',
        message: 'Repeat count must be an integer.',
      },
    }
  }

  if (count < TEXT_REPEATER_LIMITS.MIN_COUNT) {
    return {
      status: 'error',
      output: '',
      stats: { ...EMPTY_STATS },
      error: {
        code: 'COUNT_TOO_SMALL',
        min: TEXT_REPEATER_LIMITS.MIN_COUNT,
        message: `Repeat count must be at least ${TEXT_REPEATER_LIMITS.MIN_COUNT}.`,
      },
    }
  }

  if (count > TEXT_REPEATER_LIMITS.MAX_COUNT) {
    return {
      status: 'error',
      output: '',
      stats: { ...EMPTY_STATS },
      error: {
        code: 'COUNT_TOO_LARGE',
        max: TEXT_REPEATER_LIMITS.MAX_COUNT,
        message: `Repeat count cannot exceed ${TEXT_REPEATER_LIMITS.MAX_COUNT}.`,
      },
    }
  }

  // 2. Check empty input (after optional trim)
  const unit = trimInput ? text.trim() : text
  if (unit.length === 0) {
    return {
      status: 'empty',
      output: '',
      stats: { ...EMPTY_STATS },
      error: null,
    }
  }

  // 3. Pre-check output length before allocating strings
  const separator = resolveSeparator(separatorMode, customSeparator)
  const estimatedLength = estimateRepeatedLength(
    unit.length,
    count,
    separator.length,
    addNumbering
  )

  if (estimatedLength > maxOutputLength) {
    return {
      status: 'error',
      output: '',
      stats: { ...EMPTY_STATS },
      error: {
        code: 'OUTPUT_TOO_LONG',
        estimatedLength,
        maxLength: maxOutputLength,
        message: `Estimated output length (${estimatedLength}) exceeds maximum allowed (${maxOutputLength} characters).`,
      },
    }
  }

  // 4. Generate repeated output
  let output: string
  if (addNumbering) {
    const items = new Array<string>(count)
    for (let i = 0; i < count; i += 1) {
      items[i] = `${i + 1}. ${unit}`
    }
    output = items.join(separator)
  } else if (separator === '') {
    output = unit.repeat(count)
  } else {
    const items = new Array<string>(count)
    items.fill(unit)
    output = items.join(separator)
  }

  return {
    status: 'ok',
    output,
    stats: {
      charCount: output.length,
      lineCount: countLines(output),
      byteLength: calculateUtf8ByteLength(output),
      repeatCount: count,
    },
    error: null,
  }
}
