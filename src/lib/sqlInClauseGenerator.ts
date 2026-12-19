export type DelimiterOption = 'auto' | 'newline' | 'comma' | 'tab' | 'semicolon' | 'space'
export type ResolvedDelimiter = Exclude<DelimiterOption, 'auto'>
export type ValueMode = 'string' | 'number'
export type SortOrder = 'none' | 'asc' | 'desc'
export type ClauseMode = 'in_only' | 'where_in'

export type SqlInErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_NUMBER'
  | 'EMPTY_COLUMN_NAME'
  | 'INVALID_BATCH_SIZE'
  | 'INVALID_ITEMS_PER_LINE'

export interface SqlInOptions {
  delimiter: DelimiterOption
  valueMode: ValueMode
  deduplicate: boolean
  removeEmpty: boolean
  trimItems: boolean
  sortOrder: SortOrder
  itemsPerLine: number
  clauseMode: ClauseMode
  columnName: string
  batchSize: number
  negate?: boolean
}

export interface SqlInStats {
  rawCount: number
  emptyRemovedCount: number
  duplicateRemovedCount: number
  outputCount: number
  chunkCount: number
  detectedDelimiter: ResolvedDelimiter
}

export interface SqlInSuccess {
  ok: true
  sql: string
  chunks: string[]
  items: string[]
  stats: SqlInStats
}

export interface SqlInFailure {
  ok: false
  errorCode: SqlInErrorCode
  invalidItems?: string[]
}

export type SqlInResult = SqlInSuccess | SqlInFailure

export const DEFAULT_SQL_IN_OPTIONS: SqlInOptions = {
  delimiter: 'auto',
  valueMode: 'string',
  deduplicate: false,
  removeEmpty: true,
  trimItems: true,
  sortOrder: 'none',
  itemsPerLine: 0,
  clauseMode: 'in_only',
  columnName: 'id',
  batchSize: 1000,
  negate: false,
}

export interface SqlInExample {
  id: string
  input: string
  options: Partial<SqlInOptions>
}

export const SQL_IN_EXAMPLES: SqlInExample[] = [
  {
    id: 'user-names',
    input: "alice\nbob\nO'Reilly\ncharlie\nbob\n",
    options: {
      delimiter: 'auto',
      valueMode: 'string',
      deduplicate: true,
      removeEmpty: true,
      trimItems: true,
      sortOrder: 'none',
      itemsPerLine: 0,
      clauseMode: 'where_in',
      columnName: 'username',
      batchSize: 1000,
      negate: false,
    },
  },
  {
    id: 'order-ids',
    input: '10042, 10018, 10099, 10018, 10005, 10077',
    options: {
      delimiter: 'auto',
      valueMode: 'number',
      deduplicate: true,
      removeEmpty: true,
      trimItems: true,
      sortOrder: 'asc',
      itemsPerLine: 3,
      clauseMode: 'where_in',
      columnName: 'order_id',
      batchSize: 1000,
      negate: false,
    },
  },
  {
    id: 'oracle-batch',
    input: 'SKU-001\tSKU-002\tSKU-003\tSKU-004\tSKU-005\tSKU-006\tSKU-007',
    options: {
      delimiter: 'auto',
      valueMode: 'string',
      deduplicate: false,
      removeEmpty: true,
      trimItems: true,
      sortOrder: 'none',
      itemsPerLine: 3,
      clauseMode: 'where_in',
      columnName: 'sku_code',
      batchSize: 3,
      negate: false,
    },
  },
]

const VALID_NUMBER_RE = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/

export function isValidSqlNumber(value: string): boolean {
  if (!value) return false
  if (!VALID_NUMBER_RE.test(value)) return false
  const parsed = Number(value)
  return Number.isFinite(parsed)
}

export function escapeSqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

export function detectDelimiter(rawInput: string): ResolvedDelimiter {
  const normalized = rawInput.replace(/\r\n?/g, '\n')
  const nonEmptyLines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (nonEmptyLines.length === 0) {
    return 'newline'
  }

  if (nonEmptyLines.length === 1) {
    const line = nonEmptyLines[0]
    if (line.includes('\t')) return 'tab'
    if (line.includes(',')) return 'comma'
    if (line.includes(';')) return 'semicolon'
    if (/\s/.test(line)) return 'space'
    return 'newline'
  }

  if (nonEmptyLines.every((line) => line.includes('\t'))) return 'tab'
  if (nonEmptyLines.every((line) => line.includes(','))) return 'comma'
  if (nonEmptyLines.every((line) => line.includes(';'))) return 'semicolon'
  return 'newline'
}

function splitByDelimiter(normalizedInput: string, delimiter: ResolvedDelimiter): string[] {
  switch (delimiter) {
    case 'newline':
      return normalizedInput.split('\n')
    case 'comma':
      return normalizedInput.split(/[\n,]/)
    case 'tab':
      return normalizedInput.split(/[\n\t]/)
    case 'semicolon':
      return normalizedInput.split(/[\n;]/)
    case 'space':
      return normalizedInput.trim() === '' ? [] : normalizedInput.trim().split(/\s+/)
  }
}

function formatValuesList(formattedValues: string[], itemsPerLine: number, indent: string): string {
  if (itemsPerLine <= 0 || formattedValues.length <= itemsPerLine) {
    return `(${formattedValues.join(', ')})`
  }

  const lines: string[] = []
  for (let i = 0; i < formattedValues.length; i += itemsPerLine) {
    const slice = formattedValues.slice(i, i + itemsPerLine)
    const isLast = i + itemsPerLine >= formattedValues.length
    lines.push(`${indent}  ${slice.join(', ')}${isLast ? '' : ','}`)
  }
  return `(\n${lines.join('\n')}\n${indent})`
}

export function generateSqlInClause(rawInput: string, options: SqlInOptions): SqlInResult {
  if (!Number.isInteger(options.batchSize) || options.batchSize < 0) {
    return { ok: false, errorCode: 'INVALID_BATCH_SIZE' }
  }
  if (!Number.isInteger(options.itemsPerLine) || options.itemsPerLine < 0) {
    return { ok: false, errorCode: 'INVALID_ITEMS_PER_LINE' }
  }
  if (options.clauseMode === 'where_in' && options.columnName.trim() === '') {
    return { ok: false, errorCode: 'EMPTY_COLUMN_NAME' }
  }

  const normalized = rawInput.replace(/\r\n?/g, '\n')
  if (normalized.trim() === '') {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  const detectedDelimiter: ResolvedDelimiter =
    options.delimiter === 'auto' ? detectDelimiter(normalized) : options.delimiter

  const rawTokens = splitByDelimiter(normalized, detectedDelimiter)
  const rawCount = rawTokens.length

  const processed: string[] = []
  let emptyRemovedCount = 0

  for (const token of rawTokens) {
    const value = options.trimItems ? token.trim() : token
    if (value === '') {
      if (options.removeEmpty) {
        emptyRemovedCount += 1
        continue
      }
    }
    processed.push(value)
  }

  if (processed.length === 0) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  if (options.valueMode === 'number') {
    const invalidItems: string[] = []
    for (const item of processed) {
      if (!isValidSqlNumber(item)) {
        invalidItems.push(item === '' ? '(empty)' : item)
      }
    }
    if (invalidItems.length > 0) {
      return {
        ok: false,
        errorCode: 'INVALID_NUMBER',
        invalidItems,
      }
    }
  }

  let finalItems = processed
  let duplicateRemovedCount = 0

  if (options.deduplicate) {
    const seen = new Set<string>()
    const unique: string[] = []
    for (const item of processed) {
      const key = options.valueMode === 'number' ? String(Number(item)) : item
      if (seen.has(key)) {
        duplicateRemovedCount += 1
      } else {
        seen.add(key)
        unique.push(item)
      }
    }
    finalItems = unique
  }

  if (options.sortOrder !== 'none') {
    const dir = options.sortOrder === 'asc' ? 1 : -1
    finalItems = [...finalItems].sort((a, b) => {
      if (options.valueMode === 'number') {
        const diff = Number(a) - Number(b)
        if (diff !== 0) return diff * dir
        return (a < b ? -1 : a > b ? 1 : 0) * dir
      }
      return (a < b ? -1 : a > b ? 1 : 0) * dir
    })
  }

  const formattedItems = finalItems.map((item) =>
    options.valueMode === 'number' ? item : escapeSqlString(item)
  )

  const effectiveBatchSize = options.batchSize > 0 ? options.batchSize : formattedItems.length
  const itemChunks: string[][] = []
  for (let i = 0; i < formattedItems.length; i += effectiveBatchSize) {
    itemChunks.push(formattedItems.slice(i, i + effectiveBatchSize))
  }

  const keyword = options.negate ? 'NOT IN' : 'IN'
  const joiner = options.negate ? 'AND' : 'OR'
  const col = options.columnName.trim()

  const chunks: string[] = []
  let sql = ''

  if (options.clauseMode === 'where_in') {
    if (itemChunks.length === 1) {
      const listStr = formatValuesList(itemChunks[0], options.itemsPerLine, '')
      const clause = `${col} ${keyword} ${listStr}`
      chunks.push(clause)
      sql = `WHERE ${clause}`
    } else {
      const indent = '  '
      for (const chunk of itemChunks) {
        const listStr = formatValuesList(chunk, options.itemsPerLine, indent)
        chunks.push(`${col} ${keyword} ${listStr}`)
      }
      const body = chunks
        .map((c, idx) => (idx === 0 ? `${indent}${c}` : `${indent}${joiner} ${c}`))
        .join('\n')
      sql = `WHERE (\n${body}\n)`
    }
  } else {
    if (itemChunks.length === 1) {
      const listStr = formatValuesList(itemChunks[0], options.itemsPerLine, '')
      const clause = `${keyword} ${listStr}`
      chunks.push(clause)
      sql = clause
    } else {
      const prefix = col ? `${col} ${keyword}` : keyword
      for (const chunk of itemChunks) {
        const listStr = formatValuesList(chunk, options.itemsPerLine, '')
        chunks.push(`${prefix} ${listStr}`)
      }
      sql = chunks.map((c, idx) => (idx === 0 ? c : `${joiner} ${c}`)).join('\n')
    }
  }

  return {
    ok: true,
    sql,
    chunks,
    items: finalItems,
    stats: {
      rawCount,
      emptyRemovedCount,
      duplicateRemovedCount,
      outputCount: finalItems.length,
      chunkCount: itemChunks.length,
      detectedDelimiter,
    },
  }
}
