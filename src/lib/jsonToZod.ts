export type JsonToZodErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_JSON'
  | 'INPUT_TOO_LARGE'

export interface JsonToZodOptions {
  /** Root type name (default: 'Schema'). Generates `XSchema` and `type X`. */
  rootName?: string
  /** Indentation spaces (default: 2). */
  indent?: 2 | 4
  /** Detect ISO 8601 datetime, email, and URL strings (default: true). */
  detectStringFormats?: boolean
  /** Mark all object fields as `.optional()` (default: false). */
  allOptional?: boolean
  /** Include `import { z } from "zod"` header (default: true). */
  includeImport?: boolean
  /** Include `export type X = z.infer<typeof XSchema>` footer (default: true). */
  includeInferType?: boolean
}

export interface JsonToZodStats {
  fieldCount: number
  objectCount: number
  arrayCount: number
  detectedFormats: {
    datetime: number
    email: number
    url: number
  }
}

export interface JsonToZodSuccess {
  ok: true
  code: string
  schemaName: string
  typeName: string
  stats: JsonToZodStats
}

export interface JsonToZodFailure {
  ok: false
  errorCode: JsonToZodErrorCode
  message: string
  line: number | null
  column: number | null
}

export type JsonToZodResult = JsonToZodSuccess | JsonToZodFailure

export interface JsonToZodExample {
  id: string
  rootName: string
  json: string
}

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
interface JsonObject {
  [key: string]: JsonValue
}

type StringFormat = 'datetime' | 'email' | 'url' | 'plain'

const MAX_INPUT_BYTES = 2 * 1024 * 1024 // 2 MB
const VALID_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/

// RFC 3339 / ISO 8601 datetime with timezone (Z or +/-HH:MM)
const ISO_DATETIME_RE =
  /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])[Tt ](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:[Zz]|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/

// Practical email validation regex (matches Zod's email heuristic without over-matching)
const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

export const JSON_TO_ZOD_EXAMPLES: JsonToZodExample[] = [
  {
    id: 'user-profile',
    rootName: 'User',
    json: `{
  "id": 1024,
  "username": "alex_dev",
  "email": "alex@example.com",
  "website": "https://example.com/alex",
  "createdAt": "2026-12-19T10:30:00Z",
  "score": 98.5,
  "isActive": true,
  "nickname": null,
  "tags": ["typescript", "zod"],
  "emptyList": [],
  "profile": {
    "bio": "Full-stack engineer",
    "age": 29
  },
  "orders": [
    {
      "orderId": "ORD-001",
      "amount": 199.5,
      "paid": true,
      "coupon": "WELCOME10"
    },
    {
      "orderId": "ORD-002",
      "amount": 89,
      "paid": false
    }
  ]
}`,
  },
  {
    id: 'api-array',
    rootName: 'EventList',
    json: `[
  {
    "id": 1,
    "title": "Product Launch",
    "startAt": "2026-12-20T09:00:00.000Z",
    "contact": "events@example.org",
    "link": "https://example.org/launch",
    "attendees": 120,
    "note": null
  },
  {
    "id": 2,
    "title": "Design Review",
    "startAt": "2026-12-21T14:30:00Z",
    "contact": "design@example.org",
    "link": "https://example.org/review",
    "attendees": 15,
    "note": "Bring mockups",
    "location": "Room 3B"
  }
]`,
  },
  {
    id: 'mixed-types',
    rootName: 'Config',
    json: `{
  "app-name": "devtoolbox",
  "version": 3,
  "retries": 3,
  "timeoutSec": 12.5,
  "endpoints": [
    "https://api.example.com/v1",
    "https://api.example.com/v2"
  ],
  "matrix": [
    [1, 2],
    [3, 4]
  ],
  "mixed": [1, "auto", true, null],
  "metadata": {}
}`,
  },
]

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function sanitizeRootName(raw: string, fallback = 'Schema'): { typeName: string; schemaName: string } {
  const trimmed = raw.trim()
  const cleaned = trimmed
    .replace(/[^A-Za-z0-9_$]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

  let base = cleaned || fallback
  if (!/^[A-Za-z_$]/.test(base)) {
    base = `T${base}`
  }

  // If user entered e.g. "UserSchema", normalize to typeName="User", schemaName="UserSchema"
  if (base.length > 6 && base.endsWith('Schema')) {
    const stripped = base.slice(0, -6)
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(stripped)) {
      return { typeName: stripped, schemaName: `${stripped}Schema` }
    }
  }

  return { typeName: base, schemaName: `${base}Schema` }
}

function formatPropertyKey(key: string): string {
  return VALID_IDENTIFIER.test(key) ? key : JSON.stringify(key)
}

function detectSingleStringFormat(value: string): StringFormat {
  if (ISO_DATETIME_RE.test(value) && !Number.isNaN(Date.parse(value))) {
    return 'datetime'
  }
  if (EMAIL_RE.test(value)) {
    return 'email'
  }
  if (/^https?:\/\/\S+$/i.test(value)) {
    try {
      const parsed = new URL(value)
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.includes('.')) {
        return 'url'
      }
    } catch {
      // Not a valid URL
    }
  }
  return 'plain'
}

function offsetToLineColumn(source: string, offset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, source.length))
  let line = 1
  let column = 1
  for (let i = 0; i < clamped; i++) {
    if (source[i] === '\n') {
      line++
      column = 1
    } else {
      column++
    }
  }
  return { line, column }
}

function locateJsonSyntaxError(source: string): { line: number; column: number } {
  let i = 0
  const len = source.length

  const skipWs = () => {
    while (i < len && (source[i] === ' ' || source[i] === '\t' || source[i] === '\n' || source[i] === '\r')) {
      i++
    }
  }

  const fail = (): never => {
    throw i
  }

  const parseString = () => {
    if (source[i] !== '"') fail()
    i++
    while (i < len) {
      const ch = source[i]
      if (ch === '"') {
        i++
        return
      }
      if (ch === '\\') {
        i++
        if (i >= len) fail()
        const esc = source[i]
        if (esc === 'u') {
          if (!/^[0-9a-fA-F]{4}/.test(source.slice(i + 1, i + 5))) fail()
          i += 5
        } else if ('"\\/bfnrt'.includes(esc)) {
          i++
        } else {
          fail()
        }
      } else if (ch.charCodeAt(0) < 0x20) {
        fail()
      } else {
        i++
      }
    }
    fail()
  }

  const parseNumber = () => {
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(source.slice(i))
    if (!match) fail()
    i += match[0].length
  }

  const parseValue = () => {
    skipWs()
    if (i >= len) fail()
    const ch = source[i]
    if (ch === '{') {
      i++
      skipWs()
      if (source[i] === '}') {
        i++
        return
      }
      while (true) {
        skipWs()
        parseString()
        skipWs()
        if (source[i] !== ':') fail()
        i++
        parseValue()
        skipWs()
        if (source[i] === ',') {
          i++
          continue
        }
        if (source[i] === '}') {
          i++
          return
        }
        fail()
      }
    } else if (ch === '[') {
      i++
      skipWs()
      if (source[i] === ']') {
        i++
        return
      }
      while (true) {
        parseValue()
        skipWs()
        if (source[i] === ',') {
          i++
          continue
        }
        if (source[i] === ']') {
          i++
          return
        }
        fail()
      }
    } else if (ch === '"') {
      parseString()
    } else if (ch === 't' && source.startsWith('true', i)) {
      i += 4
    } else if (ch === 'f' && source.startsWith('false', i)) {
      i += 5
    } else if (ch === 'n' && source.startsWith('null', i)) {
      i += 4
    } else if (ch === '-' || (ch >= '0' && ch <= '9')) {
      parseNumber()
    } else {
      fail()
    }
  }

  try {
    parseValue()
    skipWs()
    if (i < len) fail()
  } catch (pos) {
    if (typeof pos === 'number') {
      return offsetToLineColumn(source, pos)
    }
  }
  return offsetToLineColumn(source, i)
}

export function extractJsonError(source: string, err: unknown): { message: string; line: number; column: number } {
  const rawMessage = err instanceof Error ? err.message : String(err)

  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i)
  if (lineColMatch) {
    return {
      message: rawMessage,
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    }
  }

  const posMatch = rawMessage.match(/position\s+(\d+)/i)
  if (posMatch) {
    const pos = Number(posMatch[1])
    const { line, column } = offsetToLineColumn(source, pos)
    return { message: rawMessage, line, column }
  }

  const { line, column } = locateJsonSyntaxError(source)
  return { message: rawMessage, line, column }
}

/**
 * Convert a JSON string into Zod schema TypeScript code.
 *
 * Nullability convention:
 * - Standalone `null` (when only `null` is observed) -> `z.null()`
 * - `null` combined with other type(s) -> `<schema>.nullable()`
 * - Missing in some objects of a merged array -> `.optional()` (ordered `.nullable().optional()` if both)
 */
export function jsonToZod(input: string, options: JsonToZodOptions = {}): JsonToZodResult {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return {
      ok: false,
      errorCode: 'EMPTY_INPUT',
      message: 'Input JSON is empty.',
      line: null,
      column: null,
    }
  }

  if (input.length > MAX_INPUT_BYTES) {
    return {
      ok: false,
      errorCode: 'INPUT_TOO_LARGE',
      message: 'Input JSON exceeds the 2 MB limit.',
      line: null,
      column: null,
    }
  }

  let parsed: JsonValue
  try {
    parsed = JSON.parse(input) as JsonValue
  } catch (err) {
    const info = extractJsonError(input, err)
    return {
      ok: false,
      errorCode: 'INVALID_JSON',
      message: info.message,
      line: info.line,
      column: info.column,
    }
  }

  const { typeName, schemaName } = sanitizeRootName(options.rootName ?? 'Schema', 'Schema')
  const indentUnit = ' '.repeat(options.indent ?? 2)
  const detectStringFormats = options.detectStringFormats ?? true
  const allOptional = options.allOptional ?? false
  const includeImport = options.includeImport ?? true
  const includeInferType = options.includeInferType ?? true

  const stats: JsonToZodStats = {
    fieldCount: 0,
    objectCount: 0,
    arrayCount: 0,
    detectedFormats: {
      datetime: 0,
      email: 0,
      url: 0,
    },
  }

  function inferStringSchema(strings: string[]): string {
    if (!detectStringFormats || strings.length === 0) {
      return 'z.string()'
    }
    const firstFormat = detectSingleStringFormat(strings[0])
    if (firstFormat === 'plain') {
      return 'z.string()'
    }
    for (let i = 1; i < strings.length; i++) {
      if (detectSingleStringFormat(strings[i]) !== firstFormat) {
        return 'z.string()'
      }
    }
    stats.detectedFormats[firstFormat] += 1
    if (firstFormat === 'datetime') return 'z.string().datetime()'
    if (firstFormat === 'email') return 'z.string().email()'
    return 'z.string().url()'
  }

  function inferNumberSchema(numbers: number[]): string {
    const allInt = numbers.every(n => Number.isInteger(n))
    return allInt ? 'z.number().int()' : 'z.number()'
  }

  function inferObjectGroup(objects: JsonObject[], depth: number): string {
    stats.objectCount += 1

    const keyOrder: string[] = []
    const keyValues = new Map<string, JsonValue[]>()
    const keyCounts = new Map<string, number>()

    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        if (!keyValues.has(k)) {
          keyOrder.push(k)
          keyValues.set(k, [])
          keyCounts.set(k, 0)
        }
        keyValues.get(k)!.push(v)
        keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1)
      }
    }

    if (keyOrder.length === 0) {
      return 'z.object({})'
    }

    const outerIndent = indentUnit.repeat(depth)
    const innerIndent = indentUnit.repeat(depth + 1)
    const lines: string[] = []

    for (const key of keyOrder) {
      stats.fieldCount += 1
      const values = keyValues.get(key)!
      const missingInSome = (keyCounts.get(key) ?? 0) < objects.length
      const optional = allOptional || missingInSome
      let fieldExpr = inferValuesSchema(values, depth + 1)
      if (optional) {
        fieldExpr = `${fieldExpr}.optional()`
      }
      lines.push(`${innerIndent}${formatPropertyKey(key)}: ${fieldExpr},`)
    }

    return `z.object({\n${lines.join('\n')}\n${outerIndent}})`
  }

  function inferArrayGroup(arrays: JsonValue[][], depth: number): string {
    stats.arrayCount += 1
    const allElements: JsonValue[] = []
    for (const arr of arrays) {
      allElements.push(...arr)
    }
    if (allElements.length === 0) {
      return 'z.array(z.unknown())'
    }
    const elementExpr = inferValuesSchema(allElements, depth)
    return `z.array(${elementExpr})`
  }

  function inferValuesSchema(values: JsonValue[], depth: number): string {
    let hasNull = false
    const strings: string[] = []
    const numbers: number[] = []
    let hasBoolean = false
    const objects: JsonObject[] = []
    const arrays: JsonValue[][] = []

    for (const val of values) {
      if (val === null) {
        hasNull = true
      } else if (typeof val === 'string') {
        strings.push(val)
      } else if (typeof val === 'number') {
        numbers.push(val)
      } else if (typeof val === 'boolean') {
        hasBoolean = true
      } else if (Array.isArray(val)) {
        arrays.push(val)
      } else if (isPlainObject(val)) {
        objects.push(val)
      }
    }

    const nonNullSchemas: string[] = []
    if (strings.length > 0) {
      nonNullSchemas.push(inferStringSchema(strings))
    }
    if (numbers.length > 0) {
      nonNullSchemas.push(inferNumberSchema(numbers))
    }
    if (hasBoolean) {
      nonNullSchemas.push('z.boolean()')
    }
    if (objects.length > 0) {
      nonNullSchemas.push(inferObjectGroup(objects, depth))
    }
    if (arrays.length > 0) {
      nonNullSchemas.push(inferArrayGroup(arrays, depth))
    }

    if (nonNullSchemas.length === 0) {
      return hasNull ? 'z.null()' : 'z.unknown()'
    }

    let baseExpr: string
    if (nonNullSchemas.length === 1) {
      baseExpr = nonNullSchemas[0]
    } else {
      baseExpr = `z.union([${nonNullSchemas.join(', ')}])`
    }

    return hasNull ? `${baseExpr}.nullable()` : baseExpr
  }

  const rootExpr = inferValuesSchema([parsed], 0)
  const blocks: string[] = []

  if (includeImport) {
    blocks.push('import { z } from "zod";')
  }

  blocks.push(`export const ${schemaName} = ${rootExpr};`)

  if (includeInferType) {
    blocks.push(`export type ${typeName} = z.infer<typeof ${schemaName}>;`)
  }

  return {
    ok: true,
    code: blocks.join('\n\n'),
    schemaName,
    typeName,
    stats,
  }
}
