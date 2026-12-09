export type CsvDelimiter = ',' | ';' | '\t'
export type CsvNewline = 'lf' | 'crlf'

export interface JsonToCsvOptions {
  delimiter?: CsvDelimiter
  includeHeader?: boolean
  includeBom?: boolean
  newline?: CsvNewline
}

export type JsonToCsvErrorCode =
  | 'SYNTAX_ERROR'
  | 'NOT_ARRAY_OR_OBJECT'
  | 'EMPTY_ARRAY'
  | 'ARRAY_ITEM_NOT_OBJECT'

export interface JsonToCsvErrorInfo {
  code: JsonToCsvErrorCode
  message: string
  line: number | null
  column: number | null
  snippet?: string
  itemIndex?: number
  itemType?: string
}

export interface JsonToCsvStats {
  rows: number
  columns: number
  lines: number
}

export interface JsonToCsvResult {
  csv: string
  downloadContent: string
  headers: string[]
  rows: string[][]
  error: JsonToCsvErrorInfo | null
  stats: JsonToCsvStats | null
}

const UTF8_BOM = '\uFEFF'

function buildSnippet(input: string, line: number, column: number | null): string | undefined {
  const lines = input.split(/\r?\n/)
  const idx = line - 1
  if (idx < 0 || idx >= lines.length) return undefined

  const start = Math.max(0, idx - 1)
  const end = Math.min(lines.length - 1, idx + 1)
  const width = String(end + 1).length
  const out: string[] = []

  for (let i = start; i <= end; i++) {
    const lineNo = String(i + 1).padStart(width, ' ')
    const marker = i === idx ? '>' : ' '
    out.push(`${marker} ${lineNo} | ${lines[i]}`)
    if (i === idx && column !== null && column >= 1) {
      const caretPad = ' '.repeat(width + 4 + Math.max(0, column - 1))
      out.push(`${caretPad}^`)
    }
  }

  return out.join('\n')
}

function positionToLineCol(input: string, pos: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(pos, input.length))
  let line = 1
  let col = 1
  for (let i = 0; i < clamped; i++) {
    if (input[i] === '\n') {
      line++
      col = 1
    } else if (input[i] !== '\r') {
      col++
    }
  }
  return { line, column: col }
}

function extractJsonError(input: string, err: unknown): JsonToCsvErrorInfo {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Invalid JSON')

  let line: number | null = null
  let column: number | null = null

  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i)
  if (lineColMatch) {
    line = Number(lineColMatch[1])
    column = Number(lineColMatch[2])
  } else {
    const posMatch = rawMessage.match(/position\s+(\d+)/i)
    if (posMatch) {
      const pos = Number(posMatch[1])
      if (Number.isFinite(pos)) {
        const lc = positionToLineCol(input, pos)
        line = lc.line
        column = lc.column
      }
    }
  }

  if (line === null && input.trim().length > 0) {
    const lines = input.split(/\r?\n/)
    line = lines.length
    column = lines[lines.length - 1].length + 1
  }

  const snippet = line !== null ? buildSnippet(input, line, column) : undefined

  return {
    code: 'SYNTAX_ERROR',
    message: rawMessage,
    line,
    column,
    snippet,
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function describeType(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function formatPrimitive(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Object.is(value, -0) ? '0' : String(value)
  return String(value)
}

function flattenValue(
  value: unknown,
  prefix: string,
  rowMap: Map<string, string>,
  emptyContainers: Set<string>
): void {
  if (Array.isArray(value)) {
    if (value.length === 0) {
      if (prefix) emptyContainers.add(prefix)
      return
    }
    for (let i = 0; i < value.length; i++) {
      const childKey = prefix ? `${prefix}[${i}]` : `[${i}]`
      flattenValue(value[i], childKey, rowMap, emptyContainers)
    }
    return
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value)
    if (entries.length === 0) {
      if (prefix) emptyContainers.add(prefix)
      return
    }
    for (const [key, val] of entries) {
      const childKey = prefix ? `${prefix}.${key}` : key
      flattenValue(val, childKey, rowMap, emptyContainers)
    }
    return
  }

  if (prefix) {
    rowMap.set(prefix, formatPrimitive(value))
  }
}

export function escapeCsvField(value: string, delimiter: CsvDelimiter): string {
  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r')
  ) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function buildCsvFileContent(csv: string, includeBom: boolean): string {
  if (!csv) return ''
  return includeBom ? `${UTF8_BOM}${csv}` : csv
}

export function jsonToCsv(
  input: string,
  options: JsonToCsvOptions = {}
): JsonToCsvResult {
  const delimiter: CsvDelimiter = options.delimiter ?? ','
  const includeHeader = options.includeHeader ?? true
  const includeBom = options.includeBom ?? true
  const newline: CsvNewline = options.newline ?? 'crlf'

  if (!input.trim()) {
    return {
      csv: '',
      downloadContent: '',
      headers: [],
      rows: [],
      error: null,
      stats: null,
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch (err) {
    return {
      csv: '',
      downloadContent: '',
      headers: [],
      rows: [],
      error: extractJsonError(input, err),
      stats: null,
    }
  }

  let objects: Record<string, unknown>[]
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return {
        csv: '',
        downloadContent: '',
        headers: [],
        rows: [],
        error: {
          code: 'EMPTY_ARRAY',
          message: 'JSON array is empty.',
          line: null,
          column: null,
        },
        stats: null,
      }
    }

    for (let i = 0; i < parsed.length; i++) {
      if (!isPlainObject(parsed[i])) {
        return {
          csv: '',
          downloadContent: '',
          headers: [],
          rows: [],
          error: {
            code: 'ARRAY_ITEM_NOT_OBJECT',
            message: `Array item at index ${i} is ${describeType(parsed[i])}, expected an object.`,
            line: null,
            column: null,
            itemIndex: i,
            itemType: describeType(parsed[i]),
          },
          stats: null,
        }
      }
    }
    objects = parsed as Record<string, unknown>[]
  } else if (isPlainObject(parsed)) {
    objects = [parsed]
  } else {
    return {
      csv: '',
      downloadContent: '',
      headers: [],
      rows: [],
      error: {
        code: 'NOT_ARRAY_OR_OBJECT',
        message: `Root JSON value is ${describeType(parsed)}, expected an object array or a single object.`,
        line: null,
        column: null,
        itemType: describeType(parsed),
      },
      stats: null,
    }
  }

  const flattenedRows: Array<{
    values: Map<string, string>
    emptyContainers: Set<string>
  }> = []
  const orderedKeys: string[] = []
  const keySet = new Set<string>()
  const candidateEmptyKeys: string[] = []
  const candidateEmptySet = new Set<string>()

  for (const obj of objects) {
    const values = new Map<string, string>()
    const emptyContainers = new Set<string>()
    flattenValue(obj, '', values, emptyContainers)
    flattenedRows.push({ values, emptyContainers })

    for (const key of values.keys()) {
      if (!keySet.has(key)) {
        keySet.add(key)
        orderedKeys.push(key)
      }
    }
    for (const emptyKey of emptyContainers) {
      if (!candidateEmptySet.has(emptyKey)) {
        candidateEmptySet.add(emptyKey)
        candidateEmptyKeys.push(emptyKey)
      }
    }
  }

  // Only include an empty container key (like `{}` or `[]`) if no other row has expanded children under it
  for (const emptyKey of candidateEmptyKeys) {
    if (keySet.has(emptyKey)) continue
    const dotPrefix = `${emptyKey}.`
    const bracketPrefix = `${emptyKey}[`
    const hasChild = orderedKeys.some(
      k => k.startsWith(dotPrefix) || k.startsWith(bracketPrefix)
    )
    if (!hasChild) {
      keySet.add(emptyKey)
      orderedKeys.push(emptyKey)
    }
  }

  const headers = orderedKeys
  const matrix: string[][] = flattenedRows.map(({ values }) =>
    headers.map(h => values.get(h) ?? '')
  )

  const eol = newline === 'crlf' ? '\r\n' : '\n'
  const csvLines: string[] = []

  if (headers.length > 0) {
    if (includeHeader) {
      csvLines.push(headers.map(h => escapeCsvField(h, delimiter)).join(delimiter))
    }
    for (const row of matrix) {
      csvLines.push(row.map(cell => escapeCsvField(cell, delimiter)).join(delimiter))
    }
  }

  const csv = csvLines.join(eol)
  const downloadContent = buildCsvFileContent(csv, includeBom)

  return {
    csv,
    downloadContent,
    headers,
    rows: matrix,
    error: null,
    stats: {
      rows: objects.length,
      columns: headers.length,
      lines: csvLines.length,
    },
  }
}
