export type CsvDelimiter = ',' | ';' | '\t'

export type CsvCellValue = string | number | boolean

export interface CsvToJsonOptions {
  delimiter?: CsvDelimiter
  hasHeader?: boolean
  detectTypes?: boolean
  pretty?: boolean
}

export type CsvToJsonErrorCode =
  | 'UNCLOSED_QUOTE'
  | 'INVALID_QUOTE'
  | 'COLUMN_MISMATCH'

export interface CsvToJsonErrorInfo {
  code: CsvToJsonErrorCode
  message: string
  line: number
  column: number | null
  snippet?: string
  expectedColumns?: number
  actualColumns?: number
}

export interface CsvToJsonStats {
  rows: number
  columns: number
  lines: number
}

export interface CsvToJsonResult {
  json: string
  data: Record<string, CsvCellValue>[]
  headers: string[]
  rows: CsvCellValue[][]
  error: CsvToJsonErrorInfo | null
  stats: CsvToJsonStats | null
}

export interface CsvSampleTemplate {
  id: 'users' | 'products'
  delimiter: CsvDelimiter
  csv: string
}

export const CSV_SAMPLES: readonly CsvSampleTemplate[] = [
  {
    id: 'users',
    delimiter: ',',
    csv: [
      'id,name,active,score,department,bio',
      '1001,张伟,true,96.5,研发部,"负责核心架构, 擅长 ""React"" 与性能优化"',
      '1002,李娜,false,88,产品部,"第一行：需求分析',
      '第二行：数据分析, 原型设计"',
      '1003,Kenji Sato,true,91.2,设计部,"Design system lead"',
    ].join('\n'),
  },
  {
    id: 'products',
    delimiter: ';',
    csv: [
      'sku;title;in_stock;price;rating;notes',
      'KB-101;机械键盘 Pro;true;399.00;4.9;"热插拔轴体; 支持双模连接"',
      'MS-204;"无线鼠标 ""静音版""";true;129.5;4.7;"自带 USB-C 接收器"',
      'HD-309;扩展坞 8-in-1;false;258;4.5;"缺货补货中',
      '预计下周到货"',
    ].join('\n'),
  },
]

const NUMBER_PATTERN = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

function buildSnippet(input: string, line: number, column: number | null): string | undefined {
  const lines = input.split(/\r\n|\n|\r/)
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

function isBlankLineAhead(input: string, startIndex: number, delimiter: CsvDelimiter): {
  isBlank: boolean
  nextIndex: number
  hasNewline: boolean
} {
  let i = startIndex
  const len = input.length

  while (i < len) {
    const ch = input[i]
    if (ch === '\r') {
      const nextIndex = i + 1 < len && input[i + 1] === '\n' ? i + 2 : i + 1
      return { isBlank: true, nextIndex, hasNewline: true }
    }
    if (ch === '\n') {
      return { isBlank: true, nextIndex: i + 1, hasNewline: true }
    }
    if (ch === ' ' || (ch === '\t' && delimiter !== '\t')) {
      i++
      continue
    }
    return { isBlank: false, nextIndex: startIndex, hasNewline: false }
  }

  return { isBlank: true, nextIndex: len, hasNewline: false }
}

interface ParsedCsvRow {
  line: number
  fields: string[]
}

function parseCsvRows(
  input: string,
  delimiter: CsvDelimiter
): { rows: ParsedCsvRow[]; error: CsvToJsonErrorInfo | null } {
  const rows: ParsedCsvRow[] = []
  const len = input.length
  let i = 0
  let line = 1
  let col = 1

  while (i < len) {
    const blankCheck = isBlankLineAhead(input, i, delimiter)
    if (blankCheck.isBlank) {
      i = blankCheck.nextIndex
      if (blankCheck.hasNewline) {
        line++
        col = 1
      }
      continue
    }

    const rowStartLine = line
    const fields: string[] = []

    while (true) {
      if (i < len && input[i] === '"') {
        const quoteStartLine = line
        const quoteStartCol = col
        i++
        col++

        let value = ''
        let closed = false

        while (i < len) {
          const ch = input[i]
          if (ch === '"') {
            if (i + 1 < len && input[i + 1] === '"') {
              value += '"'
              i += 2
              col += 2
            } else {
              i++
              col++
              closed = true
              break
            }
          } else if (ch === '\r') {
            value += '\n'
            i += i + 1 < len && input[i + 1] === '\n' ? 2 : 1
            line++
            col = 1
          } else if (ch === '\n') {
            value += '\n'
            i++
            line++
            col = 1
          } else {
            value += ch
            i++
            col++
          }
        }

        if (!closed) {
          return {
            rows: [],
            error: {
              code: 'UNCLOSED_QUOTE',
              message: `Unclosed double quote starting at line ${quoteStartLine}, column ${quoteStartCol}.`,
              line: quoteStartLine,
              column: quoteStartCol,
              snippet: buildSnippet(input, quoteStartLine, quoteStartCol),
            },
          }
        }

        // Allow optional horizontal spaces before delimiter/EOL (unless delimiter is tab/space)
        while (i < len && input[i] === ' ') {
          i++
          col++
        }

        if (i < len && input[i] !== delimiter && input[i] !== '\r' && input[i] !== '\n') {
          return {
            rows: [],
            error: {
              code: 'INVALID_QUOTE',
              message: `Unexpected character "${input[i]}" after closing quote at line ${line}, column ${col}.`,
              line,
              column: col,
              snippet: buildSnippet(input, line, col),
            },
          }
        }

        fields.push(value)
      } else {
        let value = ''
        while (i < len) {
          const ch = input[i]
          if (ch === delimiter || ch === '\r' || ch === '\n') {
            break
          }
          if (ch === '"') {
            return {
              rows: [],
              error: {
                code: 'INVALID_QUOTE',
                message: `Unexpected double quote in unquoted field at line ${line}, column ${col}.`,
                line,
                column: col,
                snippet: buildSnippet(input, line, col),
              },
            }
          }
          value += ch
          i++
          col++
        }
        fields.push(value)
      }

      if (i < len && input[i] === delimiter) {
        i++
        col++
        continue
      }

      if (i < len && input[i] === '\r') {
        i += i + 1 < len && input[i + 1] === '\n' ? 2 : 1
        line++
        col = 1
      } else if (i < len && input[i] === '\n') {
        i++
        line++
        col = 1
      }
      break
    }

    rows.push({ line: rowStartLine, fields })
  }

  return { rows, error: null }
}

function normalizeHeaders(rawHeaders: string[]): string[] {
  const used = new Set<string>()
  return rawHeaders.map((raw, index) => {
    const base = raw.trim() || `col${index + 1}`
    let candidate = base
    let suffix = 2
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`
      suffix++
    }
    used.add(candidate)
    return candidate
  })
}

export function convertCellValue(raw: string, detectTypes: boolean): CsvCellValue {
  if (!detectTypes) return raw
  const trimmed = raw.trim()
  if (trimmed === '') return raw

  const lower = trimmed.toLowerCase()
  if (lower === 'true') return true
  if (lower === 'false') return false

  if (NUMBER_PATTERN.test(trimmed)) {
    const num = Number(trimmed)
    if (Number.isFinite(num)) {
      const isIntegerLiteral = !trimmed.includes('.') && !trimmed.includes('e') && !trimmed.includes('E')
      if (!isIntegerLiteral || Number.isSafeInteger(num)) {
        return Object.is(num, -0) ? 0 : num
      }
    }
  }

  return raw
}

export function csvToJson(
  input: string,
  options: CsvToJsonOptions = {}
): CsvToJsonResult {
  const delimiter: CsvDelimiter = options.delimiter ?? ','
  const hasHeader = options.hasHeader ?? true
  const detectTypes = options.detectTypes ?? true
  const pretty = options.pretty ?? true

  const normalizedInput = input.startsWith('\uFEFF') ? input.slice(1) : input

  if (!normalizedInput.trim()) {
    return {
      json: '',
      data: [],
      headers: [],
      rows: [],
      error: null,
      stats: null,
    }
  }

  const { rows: parsedRows, error } = parseCsvRows(normalizedInput, delimiter)
  if (error) {
    return {
      json: '',
      data: [],
      headers: [],
      rows: [],
      error,
      stats: null,
    }
  }

  if (parsedRows.length === 0) {
    return {
      json: '',
      data: [],
      headers: [],
      rows: [],
      error: null,
      stats: null,
    }
  }

  const headers = hasHeader
    ? normalizeHeaders(parsedRows[0].fields)
    : parsedRows[0].fields.map((_, idx) => `col${idx + 1}`)

  const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows
  const expectedCols = headers.length

  for (const row of dataRows) {
    if (row.fields.length !== expectedCols) {
      return {
        json: '',
        data: [],
        headers: [],
        rows: [],
        error: {
          code: 'COLUMN_MISMATCH',
          message: `Column count mismatch at line ${row.line}: expected ${expectedCols}, got ${row.fields.length}.`,
          line: row.line,
          column: 1,
          snippet: buildSnippet(normalizedInput, row.line, 1),
          expectedColumns: expectedCols,
          actualColumns: row.fields.length,
        },
        stats: null,
      }
    }
  }

  const typedRows: CsvCellValue[][] = dataRows.map(row =>
    row.fields.map(cell => convertCellValue(cell, detectTypes))
  )

  const data: Record<string, CsvCellValue>[] = typedRows.map(row => {
    const obj: Record<string, CsvCellValue> = {}
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = row[c]
    }
    return obj
  })

  const json = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data)
  const lines = json ? json.split('\n').length : 0

  return {
    json,
    data,
    headers,
    rows: typedRows,
    error: null,
    stats: {
      rows: data.length,
      columns: headers.length,
      lines,
    },
  }
}
