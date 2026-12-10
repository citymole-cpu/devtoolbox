export type MarkdownAlignment = 'left' | 'center' | 'right'

export interface JsonToMarkdownTableOptions {
  alignment?: MarkdownAlignment
  columnAlignments?: Record<string, MarkdownAlignment>
  escapeSpecialChars?: boolean
  escapePipe?: boolean
  escapeNewline?: boolean
  emptyValue?: string
  selectedColumns?: string[]
  autoColumnWidth?: boolean
  padColumns?: boolean
}

export type JsonToMarkdownTableErrorCode =
  | 'SYNTAX_ERROR'
  | 'NOT_ARRAY_OR_OBJECT'
  | 'EMPTY_ARRAY'
  | 'ARRAY_ITEM_NOT_OBJECT'

export interface JsonToMarkdownTableErrorInfo {
  code: JsonToMarkdownTableErrorCode
  message: string
  line: number | null
  column: number | null
  snippet?: string
  itemIndex?: number
  itemType?: string
}

export interface JsonToMarkdownTableStats {
  rows: number
  columns: number
  totalColumns: number
  lines: number
}

export interface JsonToMarkdownTableResult {
  markdown: string
  headers: string[]
  allColumns: string[]
  rows: string[][]
  alignments: MarkdownAlignment[]
  error: JsonToMarkdownTableErrorInfo | null
  stats: JsonToMarkdownTableStats | null
}

export interface JsonToMarkdownSample {
  id: 'users' | 'products'
  name: string
  json: string
}

export const JSON_TO_MARKDOWN_SAMPLES: JsonToMarkdownSample[] = [
  {
    id: 'users',
    name: '用户列表',
    json: `[
  {
    "id": 1001,
    "name": "张伟",
    "role": "前端架构师",
    "active": true,
    "profile": {
      "department": "研发部",
      "city": "北京"
    },
    "skills": ["React", "TypeScript", "Vite"],
    "note": "负责核心组件库 | 性能优化"
  },
  {
    "id": 1002,
    "name": "李娜",
    "role": "产品经理",
    "active": true,
    "profile": {
      "department": "产品部",
      "city": "上海"
    },
    "skills": ["B端产品", "数据分析"],
    "note": "第一行：需求评审\\n第二行：原型验收"
  },
  {
    "id": 1003,
    "name": "Kenji Sato",
    "role": "UI 设计师",
    "active": false,
    "profile": {
      "department": "设计部",
      "city": "东京"
    },
    "skills": ["Figma", "Design System"],
    "note": null
  }
]`,
  },
  {
    id: 'products',
    name: '产品清单',
    json: `[
  {
    "sku": "DEV-KB-01",
    "title": "机械键盘 Pro",
    "price": 599,
    "inStock": true,
    "spec": {
      "switch": "茶轴",
      "layout": "87 键"
    },
    "tags": ["无线", "热插拔", "PBT键帽"],
    "remark": "热销款 | 支持三模连接"
  },
  {
    "sku": "DEV-MS-02",
    "title": "人体工学静音鼠标",
    "price": 249,
    "inStock": true,
    "spec": {
      "dpi": 4000,
      "layout": "右手对称"
    },
    "tags": ["蓝牙", "静音微动"],
    "remark": "附赠 Type-C 充电线"
  },
  {
    "sku": "DEV-DK-03",
    "title": "雷电 4 扩展坞",
    "price": 899,
    "inStock": false,
    "spec": {
      "ports": "11合1",
      "power": "100W PD"
    },
    "tags": ["4K60Hz", "千兆网口"]
  }
]`,
  },
]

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

function extractJsonError(input: string, err: unknown): JsonToMarkdownTableErrorInfo {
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
  const locationText =
    line !== null
      ? column !== null
        ? `Line ${line}, Column ${column}`
        : `Line ${line}`
      : ''
  const message = locationText ? `${locationText}: ${rawMessage}` : rawMessage

  return {
    code: 'SYNTAX_ERROR',
    message,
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

function formatArrayItem(item: unknown): string {
  if (item === null || item === undefined) return ''
  if (typeof item === 'boolean') return item ? 'true' : 'false'
  if (typeof item === 'number') return Object.is(item, -0) ? '0' : String(item)
  if (typeof item === 'object') return JSON.stringify(item)
  return String(item)
}

function formatCellValue(value: unknown, emptyValue: string): string {
  if (value === null || value === undefined) return emptyValue
  if (Array.isArray(value)) {
    if (value.length === 0) return emptyValue
    return value.map(formatArrayItem).join(', ')
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Object.is(value, -0) ? '0' : String(value)
  return String(value)
}

function flattenObject(
  obj: Record<string, unknown>,
  prefix: string,
  rowMap: Map<string, string>,
  emptyContainers: Set<string>,
  emptyValue: string
): void {
  const entries = Object.entries(obj)
  if (entries.length === 0) {
    if (prefix) emptyContainers.add(prefix)
    return
  }

  for (const [key, val] of entries) {
    const childKey = prefix ? `${prefix}.${key}` : key
    if (isPlainObject(val)) {
      flattenObject(val, childKey, rowMap, emptyContainers, emptyValue)
    } else {
      rowMap.set(childKey, formatCellValue(val, emptyValue))
    }
  }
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
    // Replace raw newlines with space so Markdown table rows remain intact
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

export function jsonToMarkdownTable(
  input: string,
  options: JsonToMarkdownTableOptions = {}
): JsonToMarkdownTableResult {
  const defaultAlignment: MarkdownAlignment = options.alignment ?? 'left'
  const columnAlignments = options.columnAlignments ?? {}
  const escapePipe = options.escapePipe ?? options.escapeSpecialChars ?? true
  const escapeNewline = options.escapeNewline ?? options.escapeSpecialChars ?? true
  const emptyValue = options.emptyValue ?? ''
  const autoColumnWidth = options.autoColumnWidth ?? options.padColumns ?? true

  if (!input.trim()) {
    return {
      markdown: '',
      headers: [],
      allColumns: [],
      rows: [],
      alignments: [],
      error: null,
      stats: null,
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch (err) {
    return {
      markdown: '',
      headers: [],
      allColumns: [],
      rows: [],
      alignments: [],
      error: extractJsonError(input, err),
      stats: null,
    }
  }

  let objects: Record<string, unknown>[]
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return {
        markdown: '',
        headers: [],
        allColumns: [],
        rows: [],
        alignments: [],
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
          markdown: '',
          headers: [],
          allColumns: [],
          rows: [],
          alignments: [],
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
      markdown: '',
      headers: [],
      allColumns: [],
      rows: [],
      alignments: [],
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

  const flattenedRows: Array<Map<string, string>> = []
  const orderedKeys: string[] = []
  const keySet = new Set<string>()
  const candidateEmptyKeys: string[] = []
  const candidateEmptySet = new Set<string>()

  for (const obj of objects) {
    const values = new Map<string, string>()
    const emptyContainers = new Set<string>()
    flattenObject(obj, '', values, emptyContainers, emptyValue)
    flattenedRows.push(values)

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

  for (const emptyKey of candidateEmptyKeys) {
    if (keySet.has(emptyKey)) continue
    const dotPrefix = `${emptyKey}.`
    const hasChild = orderedKeys.some(k => k.startsWith(dotPrefix))
    if (!hasChild) {
      keySet.add(emptyKey)
      orderedKeys.push(emptyKey)
    }
  }

  const allColumns = orderedKeys

  let activeColumns = allColumns
  if (options.selectedColumns !== undefined) {
    const allSet = new Set(allColumns)
    const seen = new Set<string>()
    activeColumns = []
    for (const col of options.selectedColumns) {
      if (allSet.has(col) && !seen.has(col)) {
        seen.add(col)
        activeColumns.push(col)
      }
    }
  }

  if (activeColumns.length === 0) {
    return {
      markdown: '',
      headers: [],
      allColumns,
      rows: [],
      alignments: [],
      error: null,
      stats: {
        rows: objects.length,
        columns: 0,
        totalColumns: allColumns.length,
        lines: 0,
      },
    }
  }

  const alignments = activeColumns.map(
    col => columnAlignments[col] ?? defaultAlignment
  )

  const rawRows: string[][] = flattenedRows.map(values =>
    activeColumns.map(col => (values.has(col) ? (values.get(col) as string) : emptyValue))
  )

  const escapedHeaders = activeColumns.map(h =>
    escapeMarkdownCell(h, escapePipe, escapeNewline)
  )
  const escapedRows = rawRows.map(row =>
    row.map(cell => escapeMarkdownCell(cell, escapePipe, escapeNewline))
  )

  const colWidths = activeColumns.map((_, colIdx) => {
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
    headers: activeColumns,
    allColumns,
    rows: rawRows,
    alignments,
    error: null,
    stats: {
      rows: objects.length,
      columns: activeColumns.length,
      totalColumns: allColumns.length,
      lines: mdLines.length,
    },
  }
}
