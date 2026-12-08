export type YamlQuoteStyle = 'needed' | 'always-double'
export type YamlNullHandling = 'null' | 'tilde' | 'empty' | 'omit'

export interface JsonToYamlOptions {
  indent?: 2 | 4
  quoteStyle?: YamlQuoteStyle
  nullHandling?: YamlNullHandling
}

export interface JsonParseErrorInfo {
  message: string
  line: number | null
  column: number | null
  snippet?: string
}

export interface JsonToYamlStats {
  keys: number
  depth: number
  lines: number
}

export interface JsonToYamlResult {
  yaml: string
  error: JsonParseErrorInfo | null
  stats: JsonToYamlStats | null
}

const YAML_RESERVED_WORDS = new Set([
  'true',
  'false',
  'yes',
  'no',
  'on',
  'off',
  'y',
  'n',
  'null',
  '~',
  '.inf',
  '+.inf',
  '-.inf',
  '.nan',
])

const YAML_NUMBER_RE =
  /^[+-]?(?:[0-9][0-9_]*(?:\.[0-9_]*)?(?:[eE][+-]?[0-9_]+)?|\.[0-9_]+(?:[eE][+-]?[0-9_]+)?|0x[0-9a-fA-F_]+|0o[0-7_]+|0b[01_]+)$/

const YAML_LEADING_INDICATOR_RE = /^[-?:,\[\]{}#&*!|>'"%@`]/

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

function extractJsonError(input: string, err: unknown): JsonParseErrorInfo {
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
    // Fallback for engines that omit line/position (e.g. unexpected EOF)
    const lines = input.split(/\r?\n/)
    line = lines.length
    column = lines[lines.length - 1].length + 1
  }

  const snippet = line !== null ? buildSnippet(input, line, column) : undefined

  return {
    message: rawMessage,
    line,
    column,
    snippet,
  }
}

function escapeDoubleQuotedString(str: string): string {
  let out = '"'
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    const code = str.charCodeAt(i)
    switch (ch) {
      case '\\':
        out += '\\\\'
        break
      case '"':
        out += '\\"'
        break
      case '\n':
        out += '\\n'
        break
      case '\r':
        out += '\\r'
        break
      case '\t':
        out += '\\t'
        break
      case '\b':
        out += '\\b'
        break
      case '\f':
        out += '\\f'
        break
      default:
        if (code < 0x20 || code === 0x7f || code === 0x85 || code === 0x2028 || code === 0x2029) {
          out += `\\u${code.toString(16).padStart(4, '0')}`
        } else {
          out += ch
        }
    }
  }
  out += '"'
  return out
}

function needsYamlQuoting(str: string): boolean {
  if (str.length === 0) return true
  if (/^\s|\s$/.test(str)) return true
  if (/[\x00-\x1f\x7f\u0085\u2028\u2029]/.test(str)) return true
  if (YAML_LEADING_INDICATOR_RE.test(str)) return true
  if (str === '---' || str === '...') return true
  if (str.includes(':') || str.includes('#')) return true
  if (YAML_RESERVED_WORDS.has(str.toLowerCase())) return true
  if (YAML_NUMBER_RE.test(str)) return true
  return false
}

function formatYamlKey(key: string): string {
  return needsYamlQuoting(key) ? escapeDoubleQuotedString(key) : key
}

function formatYamlString(value: string, quoteStyle: YamlQuoteStyle): string {
  if (quoteStyle === 'always-double' || needsYamlQuoting(value)) {
    return escapeDoubleQuotedString(value)
  }
  return value
}

function formatNull(nullHandling: YamlNullHandling): string {
  if (nullHandling === 'tilde') return '~'
  if (nullHandling === 'empty') return ''
  return 'null'
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getVisibleEntries(
  obj: Record<string, unknown>,
  nullHandling: YamlNullHandling
): Array<[string, unknown]> {
  const entries = Object.entries(obj)
  if (nullHandling === 'omit') {
    return entries.filter(([, v]) => v !== null)
  }
  return entries
}

function isInlineValue(value: unknown, nullHandling: YamlNullHandling): boolean {
  if (value === null || typeof value !== 'object') return true
  if (Array.isArray(value)) return value.length === 0
  return getVisibleEntries(value as Record<string, unknown>, nullHandling).length === 0
}

function formatInlineValue(
  value: unknown,
  quoteStyle: YamlQuoteStyle,
  nullHandling: YamlNullHandling
): string {
  if (value === null) return formatNull(nullHandling)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Object.is(value, -0) ? '0' : String(value)
  if (typeof value === 'string') return formatYamlString(value, quoteStyle)
  if (Array.isArray(value)) return '[]'
  return '{}'
}

function serializeObject(
  obj: Record<string, unknown>,
  spaces: number,
  indentStep: 2 | 4,
  quoteStyle: YamlQuoteStyle,
  nullHandling: YamlNullHandling
): string[] {
  const entries = getVisibleEntries(obj, nullHandling)
  if (entries.length === 0) {
    return [`${' '.repeat(spaces)}{}`]
  }

  const lines: string[] = []
  const pad = ' '.repeat(spaces)

  for (const [key, val] of entries) {
    const formattedKey = formatYamlKey(key)
    if (isInlineValue(val, nullHandling)) {
      const rendered = formatInlineValue(val, quoteStyle, nullHandling)
      lines.push(rendered === '' ? `${pad}${formattedKey}:` : `${pad}${formattedKey}: ${rendered}`)
    } else if (Array.isArray(val)) {
      lines.push(`${pad}${formattedKey}:`)
      lines.push(...serializeArray(val, spaces + indentStep, indentStep, quoteStyle, nullHandling))
    } else {
      lines.push(`${pad}${formattedKey}:`)
      lines.push(
        ...serializeObject(
          val as Record<string, unknown>,
          spaces + indentStep,
          indentStep,
          quoteStyle,
          nullHandling
        )
      )
    }
  }

  return lines
}

function serializeArray(
  arr: unknown[],
  spaces: number,
  indentStep: 2 | 4,
  quoteStyle: YamlQuoteStyle,
  nullHandling: YamlNullHandling
): string[] {
  if (arr.length === 0) {
    return [`${' '.repeat(spaces)}[]`]
  }

  const lines: string[] = []
  const pad = ' '.repeat(spaces)

  for (const item of arr) {
    if (isInlineValue(item, nullHandling)) {
      const rendered = formatInlineValue(item, quoteStyle, nullHandling)
      lines.push(rendered === '' ? `${pad}-` : `${pad}- ${rendered}`)
    } else if (Array.isArray(item)) {
      lines.push(`${pad}-`)
      lines.push(...serializeArray(item, spaces + indentStep, indentStep, quoteStyle, nullHandling))
    } else if (isPlainObject(item)) {
      const nestedLines = serializeObject(
        item,
        spaces + 2,
        indentStep,
        quoteStyle,
        nullHandling
      )
      // Place the first key on the `- ` line for standard compact YAML sequence mapping style
      const firstLine = nestedLines[0]
      lines.push(`${pad}- ${firstLine.slice(spaces + 2)}`)
      for (let i = 1; i < nestedLines.length; i++) {
        lines.push(nestedLines[i])
      }
    }
  }

  return lines
}

function collectStats(value: unknown, nullHandling: YamlNullHandling, depth = 0): {
  keys: number
  maxDepth: number
} {
  if (Array.isArray(value)) {
    let keys = 0
    let maxDepth = value.length > 0 ? depth + 1 : depth
    for (const item of value) {
      const sub = collectStats(item, nullHandling, depth + 1)
      keys += sub.keys
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth
    }
    return { keys, maxDepth }
  }

  if (isPlainObject(value)) {
    const entries = getVisibleEntries(value, nullHandling)
    let keys = entries.length
    let maxDepth = entries.length > 0 ? depth + 1 : depth
    for (const [, v] of entries) {
      const sub = collectStats(v, nullHandling, depth + 1)
      keys += sub.keys
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth
    }
    return { keys, maxDepth }
  }

  return { keys: 0, maxDepth: depth }
}

export function jsonToYaml(
  input: string,
  options: JsonToYamlOptions = {}
): JsonToYamlResult {
  if (!input.trim()) {
    return { yaml: '', error: null, stats: null }
  }

  const indent = options.indent ?? 2
  const quoteStyle = options.quoteStyle ?? 'needed'
  const nullHandling = options.nullHandling ?? 'null'

  let parsed: unknown
  try {
    parsed = JSON.parse(input)
  } catch (err) {
    return {
      yaml: '',
      error: extractJsonError(input, err),
      stats: null,
    }
  }

  let lines: string[]
  if (isInlineValue(parsed, nullHandling)) {
    const rendered = formatInlineValue(parsed, quoteStyle, nullHandling)
    lines = [rendered === '' ? 'null' : rendered]
  } else if (Array.isArray(parsed)) {
    lines = serializeArray(parsed, 0, indent, quoteStyle, nullHandling)
  } else {
    lines = serializeObject(
      parsed as Record<string, unknown>,
      0,
      indent,
      quoteStyle,
      nullHandling
    )
  }

  const yaml = lines.join('\n')
  const { keys, maxDepth } = collectStats(parsed, nullHandling)

  return {
    yaml,
    error: null,
    stats: {
      keys,
      depth: maxDepth,
      lines: lines.length,
    },
  }
}
