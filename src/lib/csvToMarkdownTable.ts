import Papa from 'papaparse'

export type MarkdownAlignment = 'left' | 'center' | 'right'

export type CsvDelimiterOption = 'auto' | ',' | ';' | '\t' | '|'

export interface CsvToMarkdownTableOptions {
  hasHeader?: boolean
  alignment?: MarkdownAlignment
  columnAlignments?: Record<number, MarkdownAlignment> | MarkdownAlignment[]
  emptyValue?: string
  skipEmptyLines?: boolean
  escapeSpecialChars?: boolean
  escapePipe?: boolean
  escapeNewline?: boolean
  autoColumnWidth?: boolean
  delimiter?: CsvDelimiterOption
  generatedHeaderPrefix?: string
}

export type CsvToMarkdownTableErrorCode =
  | 'UNCLOSED_QUOTE'
  | 'INVALID_QUOTE'
  | 'PARSE_ERROR'
  | 'NO_DATA'

export interface CsvToMarkdownTableErrorInfo {
  code: CsvToMarkdownTableErrorCode
  message: string
  line: number | null
  column: number | null
  snippet?: string
}

export interface CsvToMarkdownTableStats {
  rows: number
  columns: number
  lines: number
  skippedEmptyLines: number
  delimiter: string
}

export interface CsvToMarkdownTableResult {
  markdown: string
  headers: string[]
  rows: string[][]
  alignments: MarkdownAlignment[]
  error: CsvToMarkdownTableErrorInfo | null
  stats: CsvToMarkdownTableStats | null
}

export interface CsvToMarkdownSample {
  id: 'sales' | 'schedule'
  csv: string
}

export const CSV_TO_MARKDOWN_SAMPLES: CsvToMarkdownSample[] = [
  {
    id: 'sales',
    csv: [
      '日期,订单号,区域,产品名称,销量,单价(元),金额(元),备注',
      '2026-12-01,ORD-1001,"华东, 上海","机械键盘 ""Pro""",12,599,7188,"企业版 | 含上门安装"',
      '2026-12-02,ORD-1002,"华北, 北京",无线静音鼠标,35,149,5215,',
      '2026-12-03,ORD-1003,"华南, 深圳",雷电扩展坞,8,899,7192,"第一批：加急发出',
      '第二批：下周补齐"',
      '',
      '2026-12-04,ORD-1004,西南 成都,4K 显示器支架,18,329,5922,"含税价 | 质保两年"',
    ].join('\n'),
  },
  {
    id: 'schedule',
    csv: [
      '节次,时间,周一,周二,周三,周四,周五',
      '第 1 节,08:30-09:15,高等数学,大学英语,"程序设计 | 上机",线性代数,数据结构',
      '第 2 节,09:25-10:10,高等数学,大学英语,"程序设计 | 上机",线性代数,数据结构',
      '第 3 节,10:30-11:15,计算机网络,,操作系统,"算法设计, 实践",',
      '第 4 节,14:00-14:45,"数据库原理',
      '（实验楼 302）",体育,"人工智能导论",自习,软件工程',
    ].join('\n'),
  },
]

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

export function escapeMarkdownCell(
  value: string,
  escapePipe = true,
  escapeNewline = true
): string {
  let out = value
  if (escapePipe) {
    out = out.replace(/\|/g, '\\|')
  }
  if (escapeNewline) {
    out = out.replace(/\r\n|\r|\n/g, '<br>')
  } else {
    out = out.replace(/\r\n|\r|\n/g, ' ')
  }
  return out
}

function isWideCodePoint(code: number): boolean {
  return (
    code >= 0x1100 &&
    (code <= 0x115f ||
      code === 0x2329 ||
      code === 0x232a ||
      (code >= 0x2e80 && code <= 0xa4cf && code !== 0x303f) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe10 && code <= 0xfe19) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6) ||
      (code >= 0x1f300 && code <= 0x1faff) ||
      (code >= 0x20000 && code <= 0x3fffd))
  )
}

export function getDisplayWidth(text: string): number {
  let width = 0
  for (const ch of text) {
    const code = ch.codePointAt(0)
    if (code === undefined) continue
    width += isWideCodePoint(code) ? 2 : 1
  }
  return width
}

function padCell(text: string, targetWidth: number, alignment: MarkdownAlignment): string {
  const currentWidth = getDisplayWidth(text)
  const diff = Math.max(0, targetWidth - currentWidth)
  if (diff === 0) return text

  if (alignment === 'right') {
    return `${' '.repeat(diff)}${text}`
  }
  if (alignment === 'center') {
    const leftPad = Math.floor(diff / 2)
    const rightPad = diff - leftPad
    return `${' '.repeat(leftPad)}${text}${' '.repeat(rightPad)}`
  }
  return `${text}${' '.repeat(diff)}`
}

function buildSeparatorCell(alignment: MarkdownAlignment, targetWidth: number): string {
  if (alignment === 'center') {
    const dashCount = Math.max(3, targetWidth - 2)
    return `:${'-'.repeat(dashCount)}:`
  }
  if (alignment === 'right') {
    const dashCount = Math.max(3, targetWidth - 1)
    return `${'-'.repeat(dashCount)}:`
  }
  const dashCount = Math.max(3, targetWidth - 1)
  return `:${'-'.repeat(dashCount)}`
}

function resolveAlignment(
  colIdx: number,
  columnAlignments: Record<number, MarkdownAlignment> | MarkdownAlignment[] | undefined,
  defaultAlignment: MarkdownAlignment
): MarkdownAlignment {
  if (!columnAlignments) return defaultAlignment
  if (Array.isArray(columnAlignments)) {
    return columnAlignments[colIdx] ?? defaultAlignment
  }
  return columnAlignments[colIdx] ?? defaultAlignment
}

function isRowEmpty(row: string[]): boolean {
  return row.length === 0 || row.every(cell => cell.trim() === '')
}

function mapPapaError(input: string, err: Papa.ParseError): CsvToMarkdownTableErrorInfo {
  let code: CsvToMarkdownTableErrorCode = 'PARSE_ERROR'
  if (err.code === 'MissingQuotes') {
    code = 'UNCLOSED_QUOTE'
  } else if (err.code === 'InvalidQuotes') {
    code = 'INVALID_QUOTE'
  }

  let line: number | null = typeof err.row === 'number' ? err.row + 1 : null
  let column: number | null = null

  if (typeof err.index === 'number' && err.index >= 0) {
    const lc = positionToLineCol(input, err.index)
    line = lc.line
    column = lc.column
  }

  const snippet = line !== null ? buildSnippet(input, line, column) : undefined
  return {
    code,
    message: err.message || 'CSV parse error',
    line,
    column,
    snippet,
  }
}

export function csvToMarkdownTable(
  input: string,
  options: CsvToMarkdownTableOptions = {}
): CsvToMarkdownTableResult {
  const hasHeader = options.hasHeader ?? true
  const defaultAlignment: MarkdownAlignment = options.alignment ?? 'left'
  const columnAlignments = options.columnAlignments
  const emptyValue = options.emptyValue ?? ''
  const skipEmptyLines = options.skipEmptyLines ?? true
  const escapePipe = options.escapePipe ?? options.escapeSpecialChars ?? true
  const escapeNewline = options.escapeNewline ?? options.escapeSpecialChars ?? true
  const autoColumnWidth = options.autoColumnWidth ?? true
  const delimiterOption: CsvDelimiterOption = options.delimiter ?? 'auto'
  const generatedHeaderPrefix = options.generatedHeaderPrefix ?? 'Column'

  // Strip UTF-8 BOM if present
  const cleaned = input.replace(/^\uFEFF/, '')

  if (!cleaned.trim()) {
    return {
      markdown: '',
      headers: [],
      rows: [],
      alignments: [],
      error: null,
      stats: null,
    }
  }

  // Strip a single trailing newline at EOF so PapaParse does not emit a phantom trailing empty row
  const normalizedInput = cleaned.replace(/(?:\r\n|\n|\r)$/, '')

  const parseConfig: Papa.ParseConfig<string[]> = {
    header: false,
    skipEmptyLines: false,
  }
  if (delimiterOption !== 'auto') {
    parseConfig.delimiter = delimiterOption
  }

  const parsed = Papa.parse<string[]>(normalizedInput, parseConfig)
  const fatalErrors = parsed.errors.filter(e => e.code !== 'UndetectableDelimiter')

  if (fatalErrors.length > 0) {
    // Prefer InvalidQuotes over secondary MissingQuotes if both are reported at the same spot
    const prioritized =
      fatalErrors.find(e => e.code === 'InvalidQuotes') ??
      fatalErrors.find(e => e.code === 'MissingQuotes') ??
      fatalErrors[0]

    return {
      markdown: '',
      headers: [],
      rows: [],
      alignments: [],
      error: mapPapaError(normalizedInput, prioritized),
      stats: null,
    }
  }

  const allRawRows = parsed.data.map(row => row.map(cell => (cell == null ? '' : String(cell))))
  let skippedEmptyLines = 0
  const filteredRows: string[][] = []

  for (const row of allRawRows) {
    if (skipEmptyLines && isRowEmpty(row)) {
      skippedEmptyLines++
      continue
    }
    filteredRows.push(row)
  }

  if (filteredRows.length === 0) {
    return {
      markdown: '',
      headers: [],
      rows: [],
      alignments: [],
      error: {
        code: 'NO_DATA',
        message: 'CSV contains no non-empty rows.',
        line: null,
        column: null,
      },
      stats: null,
    }
  }

  const maxCols = Math.max(...filteredRows.map(r => r.length))
  if (maxCols === 0) {
    return {
      markdown: '',
      headers: [],
      rows: [],
      alignments: [],
      error: {
        code: 'NO_DATA',
        message: 'CSV contains no columns.',
        line: null,
        column: null,
      },
      stats: null,
    }
  }

  let headers: string[]
  let sourceBodyRows: string[][]

  if (hasHeader) {
    const firstRow = filteredRows[0]
    headers = Array.from({ length: maxCols }, (_, colIdx) => {
      if (colIdx >= firstRow.length) {
        return `${generatedHeaderPrefix} ${colIdx + 1}`
      }
      const val = firstRow[colIdx]
      return val === '' ? emptyValue : val
    })
    sourceBodyRows = filteredRows.slice(1)
  } else {
    headers = Array.from({ length: maxCols }, (_, colIdx) => `${generatedHeaderPrefix} ${colIdx + 1}`)
    sourceBodyRows = filteredRows
  }

  const normalizedRows: string[][] = sourceBodyRows.map(row =>
    Array.from({ length: maxCols }, (_, colIdx) => {
      const val = row[colIdx]
      return val === undefined || val === '' ? emptyValue : val
    })
  )

  const alignments = headers.map((_, colIdx) =>
    resolveAlignment(colIdx, columnAlignments, defaultAlignment)
  )

  const escapedHeaders = headers.map(h => escapeMarkdownCell(h, escapePipe, escapeNewline))
  const escapedRows = normalizedRows.map(row =>
    row.map(cell => escapeMarkdownCell(cell, escapePipe, escapeNewline))
  )

  const colWidths = headers.map((_, colIdx) => {
    const sepMin = alignments[colIdx] === 'center' ? 5 : 4
    if (!autoColumnWidth) return sepMin

    let maxWidth = Math.max(sepMin, getDisplayWidth(escapedHeaders[colIdx]))
    for (const row of escapedRows) {
      const w = getDisplayWidth(row[colIdx])
      if (w > maxWidth) maxWidth = w
    }
    return maxWidth
  })

  const formatRow = (cells: string[]): string => {
    const formatted = cells.map((cell, colIdx) =>
      autoColumnWidth ? padCell(cell, colWidths[colIdx], alignments[colIdx]) : cell
    )
    return `| ${formatted.join(' | ')} |`
  }

  const headerLine = formatRow(escapedHeaders)
  const separatorLine = `| ${alignments
    .map((align, colIdx) =>
      buildSeparatorCell(align, autoColumnWidth ? colWidths[colIdx] : align === 'center' ? 5 : 4)
    )
    .join(' | ')} |`
  const bodyLines = escapedRows.map(formatRow)

  const mdLines = [headerLine, separatorLine, ...bodyLines]
  const markdown = mdLines.join('\n')

  return {
    markdown,
    headers,
    rows: normalizedRows,
    alignments,
    error: null,
    stats: {
      rows: normalizedRows.length,
      columns: headers.length,
      lines: mdLines.length,
      skippedEmptyLines,
      delimiter: parsed.meta.delimiter || (delimiterOption === 'auto' ? ',' : delimiterOption),
    },
  }
}
