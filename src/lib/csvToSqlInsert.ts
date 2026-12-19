export type CsvDelimiterOption = 'auto' | ',' | '\t' | ';'
export type ResolvedCsvDelimiter = ',' | '\t' | ';'
export type InsertMode = 'multi' | 'single'
export type IdentifierQuoteStyle = 'backtick' | 'double' | 'bracket' | 'none'
export type SqlDialectPreset = 'mysql' | 'postgresql' | 'sqlserver'

export type CsvToSqlErrorCode =
  | 'EMPTY_INPUT'
  | 'EMPTY_TABLE_NAME'
  | 'UNCLOSED_QUOTE'
  | 'INCONSISTENT_COLUMNS'
  | 'NO_DATA_ROWS'
  | 'INVALID_BATCH_SIZE'

export interface CsvToSqlOptions {
  tableName: string
  hasHeader: boolean
  delimiter: CsvDelimiterOption
  emptyAsNull: boolean
  inferNumbers: boolean
  insertMode: InsertMode
  batchSize: number
  quoteStyle: IdentifierQuoteStyle
}

export interface CsvToSqlStats {
  rowCount: number
  columnCount: number
  statementCount: number
  nullCount: number
  numberCount: number
  stringCount: number
  detectedDelimiter: ResolvedCsvDelimiter
  columns: string[]
}

export interface CsvToSqlResult {
  ok: boolean
  sql: string
  errorCode?: CsvToSqlErrorCode
  errorLine?: number
  errorRow?: number
  expectedColumns?: number
  actualColumns?: number
  stats: CsvToSqlStats
}

export interface CsvToSqlExample {
  id: string
  csv: string
  options: Partial<CsvToSqlOptions>
}

export const DIALECT_QUOTE_STYLE: Record<SqlDialectPreset, IdentifierQuoteStyle> = {
  mysql: 'backtick',
  postgresql: 'double',
  sqlserver: 'bracket',
}

export const DEFAULT_CSV_TO_SQL_OPTIONS: CsvToSqlOptions = {
  tableName: 'users',
  hasHeader: true,
  delimiter: 'auto',
  emptyAsNull: true,
  inferNumbers: true,
  insertMode: 'multi',
  batchSize: 100,
  quoteStyle: 'backtick',
}

export const CSV_TO_SQL_EXAMPLES: CsvToSqlExample[] = [
  {
    id: 'users-basic',
    csv: [
      'id,name,email,age,bio',
      '1,Alice,alice@example.com,28,"Engineer, Backend"',
      '2,O\'Reilly,oreilly@example.com,35,"Line 1\nLine 2"',
      '3,Bob,,42,"Quoted ""Pro"" User"',
    ].join('\n'),
    options: {
      tableName: 'users',
      hasHeader: true,
      delimiter: 'auto',
      emptyAsNull: true,
      inferNumbers: true,
      insertMode: 'multi',
      batchSize: 100,
      quoteStyle: 'backtick',
    },
  },
  {
    id: 'products-pg',
    csv: [
      'sku;title;price;stock;note',
      '00123;Mechanical Keyboard;129.99;45;Hot-swappable',
      '00456;USB-C Hub;39.5;0;',
      '00789;4K Monitor;499;12;"IPS, 144Hz"',
    ].join('\n'),
    options: {
      tableName: 'public.products',
      hasHeader: true,
      delimiter: ';',
      emptyAsNull: true,
      inferNumbers: true,
      insertMode: 'single',
      batchSize: 100,
      quoteStyle: 'double',
    },
  },
  {
    id: 'orders-batch',
    csv: [
      '1001\tAlice\t99.50\tpaid',
      '1002\tBob\t149.00\tpending',
      '1003\tCharlie\t0\tcancelled',
      '1004\tDiana\t299.95\tpaid',
      '1005\tEvan\t\trefunded',
    ].join('\n'),
    options: {
      tableName: 'dbo.orders',
      hasHeader: false,
      delimiter: 'auto',
      emptyAsNull: true,
      inferNumbers: true,
      insertMode: 'multi',
      batchSize: 2,
      quoteStyle: 'bracket',
    },
  },
]

interface ParsedCsvRow {
  fields: string[]
  startLine: number
}

interface CsvParseOutput {
  rows: ParsedCsvRow[]
  errorCode?: 'UNCLOSED_QUOTE'
  errorLine?: number
}

const STRICT_NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/

function createEmptyStats(delimiter: ResolvedCsvDelimiter): CsvToSqlStats {
  return {
    rowCount: 0,
    columnCount: 0,
    statementCount: 0,
    nullCount: 0,
    numberCount: 0,
    stringCount: 0,
    detectedDelimiter: delimiter,
    columns: [],
  }
}

export function detectCsvDelimiter(input: string): ResolvedCsvDelimiter {
  const candidates: ResolvedCsvDelimiter[] = [',', '\t', ';']
  const normalized = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const sampleLines = normalized
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .slice(0, 10)

  if (sampleLines.length === 0) {
    return ','
  }

  let bestDelimiter: ResolvedCsvDelimiter = ','
  let bestScore = -1

  for (const delim of candidates) {
    const counts: number[] = []
    for (const line of sampleLines) {
      let inQuotes = false
      let count = 0
      for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            i++
          } else {
            inQuotes = !inQuotes
          }
        } else if (!inQuotes && ch === delim) {
          count++
        }
      }
      counts.push(count)
    }

    const total = counts.reduce((sum, n) => sum + n, 0)
    if (total === 0) continue

    const first = counts[0]
    const consistentLines = counts.filter((c) => c === first && c > 0).length
    const score = consistentLines * 1000 + total
    if (score > bestScore) {
      bestScore = score
      bestDelimiter = delim
    }
  }

  return bestDelimiter
}

export function parseCsv(input: string, delimiter: ResolvedCsvDelimiter): CsvParseOutput {
  const cleaned = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rows: ParsedCsvRow[] = []

  let i = 0
  let line = 1
  const len = cleaned.length

  while (i < len) {
    const rowStartLine = line
    const fields: string[] = []
    let rowHasContent = false

    while (true) {
      if (i < len && cleaned[i] === '"') {
        rowHasContent = true
        const quoteStartLine = line
        i++ // consume opening quote
        let value = ''
        let closed = false

        while (i < len) {
          const ch = cleaned[i]
          if (ch === '"') {
            if (cleaned[i + 1] === '"') {
              value += '"'
              i += 2
            } else {
              closed = true
              i++ // consume closing quote
              break
            }
          } else {
            if (ch === '\n') {
              line++
            }
            value += ch
            i++
          }
        }

        if (!closed) {
          return {
            rows: [],
            errorCode: 'UNCLOSED_QUOTE',
            errorLine: quoteStartLine,
          }
        }

        // Skip optional spaces/tabs before delimiter or newline (only if delimiter isn't tab)
        while (
          i < len &&
          cleaned[i] !== delimiter &&
          cleaned[i] !== '\n' &&
          (cleaned[i] === ' ' || (delimiter !== '\t' && cleaned[i] === '\t'))
        ) {
          i++
        }

        // If unexpected trailing characters follow a closing quote before delimiter/newline,
        // treat them as part of the field unless it's another unclosed quote.
        if (i < len && cleaned[i] !== delimiter && cleaned[i] !== '\n') {
          let extra = ''
          while (i < len && cleaned[i] !== delimiter && cleaned[i] !== '\n') {
            extra += cleaned[i]
            i++
          }
          value += extra
        }

        fields.push(value)
      } else {
        let value = ''
        while (i < len && cleaned[i] !== delimiter && cleaned[i] !== '\n') {
          value += cleaned[i]
          i++
        }
        if (value.trim().length > 0) {
          rowHasContent = true
        }
        fields.push(value)
      }

      if (i < len && cleaned[i] === delimiter) {
        rowHasContent = true
        i++ // consume delimiter and continue to next field (even if empty at EOL/EOF)
        continue
      }

      if (i < len && cleaned[i] === '\n') {
        i++ // consume newline
        line++
      }
      break
    }

    // Ignore completely empty blank lines (single empty field with no delimiter/quotes)
    if (fields.length === 1 && fields[0].trim() === '' && !rowHasContent) {
      continue
    }

    rows.push({
      fields,
      startLine: rowStartLine,
    })
  }

  return { rows }
}

export function quoteSqlIdentifier(name: string, style: IdentifierQuoteStyle): string {
  const trimmed = name.trim()
  if (style === 'none') {
    return trimmed
  }

  const quotePart = (part: string): string => {
    const clean = part.trim()
    if (style === 'backtick') {
      return `\`${clean.replace(/`/g, '``')}\``
    }
    if (style === 'double') {
      return `"${clean.replace(/"/g, '""')}"`
    }
    // bracket (SQL Server)
    return `[${clean.replace(/]/g, ']]')}]`
  }

  if (trimmed.includes('.')) {
    return trimmed.split('.').map(quotePart).join('.')
  }
  return quotePart(trimmed)
}

export function formatSqlValue(
  rawValue: string,
  options: Pick<CsvToSqlOptions, 'emptyAsNull' | 'inferNumbers'>,
): { literal: string; kind: 'null' | 'number' | 'string' } {
  const trimmed = rawValue.trim()

  if (trimmed === '') {
    if (options.emptyAsNull) {
      return { literal: 'NULL', kind: 'null' }
    }
    return { literal: "''", kind: 'string' }
  }

  if (options.inferNumbers && STRICT_NUMBER_RE.test(trimmed)) {
    return { literal: trimmed, kind: 'number' }
  }

  const escaped = rawValue.replace(/'/g, "''")
  return { literal: `'${escaped}'`, kind: 'string' }
}

export function generateCsvToSqlInsert(
  input: string,
  partialOptions: Partial<CsvToSqlOptions> = {},
): CsvToSqlResult {
  const options: CsvToSqlOptions = {
    ...DEFAULT_CSV_TO_SQL_OPTIONS,
    ...partialOptions,
  }

  const resolvedDelimiter: ResolvedCsvDelimiter =
    options.delimiter === 'auto' ? detectCsvDelimiter(input) : options.delimiter

  const trimmedInput = input.replace(/^\uFEFF/, '').trim()
  if (!trimmedInput) {
    return {
      ok: false,
      sql: '',
      errorCode: 'EMPTY_INPUT',
      stats: createEmptyStats(resolvedDelimiter),
    }
  }

  if (!options.tableName.trim()) {
    return {
      ok: false,
      sql: '',
      errorCode: 'EMPTY_TABLE_NAME',
      stats: createEmptyStats(resolvedDelimiter),
    }
  }

  if (
    options.insertMode === 'multi' &&
    (!Number.isInteger(options.batchSize) || options.batchSize < 1)
  ) {
    return {
      ok: false,
      sql: '',
      errorCode: 'INVALID_BATCH_SIZE',
      stats: createEmptyStats(resolvedDelimiter),
    }
  }

  const parsed = parseCsv(input, resolvedDelimiter)
  if (parsed.errorCode) {
    return {
      ok: false,
      sql: '',
      errorCode: parsed.errorCode,
      errorLine: parsed.errorLine,
      stats: createEmptyStats(resolvedDelimiter),
    }
  }

  if (parsed.rows.length === 0) {
    return {
      ok: false,
      sql: '',
      errorCode: 'EMPTY_INPUT',
      stats: createEmptyStats(resolvedDelimiter),
    }
  }

  const expectedColumns = parsed.rows[0].fields.length
  for (let idx = 1; idx < parsed.rows.length; idx++) {
    const row = parsed.rows[idx]
    if (row.fields.length !== expectedColumns) {
      return {
        ok: false,
        sql: '',
        errorCode: 'INCONSISTENT_COLUMNS',
        errorLine: row.startLine,
        errorRow: idx + 1,
        expectedColumns,
        actualColumns: row.fields.length,
        stats: createEmptyStats(resolvedDelimiter),
      }
    }
  }

  let columns: string[]
  let dataRows: ParsedCsvRow[]

  if (options.hasHeader) {
    columns = parsed.rows[0].fields.map((col, idx) => {
      const cleaned = col.trim()
      return cleaned.length > 0 ? cleaned : `col${idx + 1}`
    })
    dataRows = parsed.rows.slice(1)
  } else {
    columns = Array.from({ length: expectedColumns }, (_, idx) => `col${idx + 1}`)
    dataRows = parsed.rows
  }

  if (dataRows.length === 0) {
    return {
      ok: false,
      sql: '',
      errorCode: 'NO_DATA_ROWS',
      stats: {
        ...createEmptyStats(resolvedDelimiter),
        columnCount: columns.length,
        columns,
      },
    }
  }

  const quotedTable = quoteSqlIdentifier(options.tableName, options.quoteStyle)
  const quotedColumns = columns.map((col) => quoteSqlIdentifier(col, options.quoteStyle)).join(', ')
  const prefix = `INSERT INTO ${quotedTable} (${quotedColumns}) VALUES`

  let nullCount = 0
  let numberCount = 0
  let stringCount = 0

  const formattedRows = dataRows.map((row) => {
    const values = row.fields.map((cell) => {
      const formatted = formatSqlValue(cell, {
        emptyAsNull: options.emptyAsNull,
        inferNumbers: options.inferNumbers,
      })
      if (formatted.kind === 'null') nullCount++
      else if (formatted.kind === 'number') numberCount++
      else stringCount++
      return formatted.literal
    })
    return `(${values.join(', ')})`
  })

  const statements: string[] = []
  if (options.insertMode === 'single') {
    for (const rowValues of formattedRows) {
      statements.push(`${prefix} ${rowValues};`)
    }
  } else {
    const batchSize = options.batchSize
    for (let i = 0; i < formattedRows.length; i += batchSize) {
      const chunk = formattedRows.slice(i, i + batchSize)
      statements.push(`${prefix}\n  ${chunk.join(',\n  ')};`)
    }
  }

  return {
    ok: true,
    sql: statements.join('\n\n'),
    stats: {
      rowCount: dataRows.length,
      columnCount: columns.length,
      statementCount: statements.length,
      nullCount,
      numberCount,
      stringCount,
      detectedDelimiter: resolvedDelimiter,
      columns,
    },
  }
}
