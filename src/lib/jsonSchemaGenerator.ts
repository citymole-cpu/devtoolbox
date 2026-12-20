export const JSON_SCHEMA_DRAFT_2020_12 = 'https://json-schema.org/draft/2020-12/schema'

export type JsonSchemaErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_JSON'
  | 'INPUT_TOO_LARGE'

export type StringFormatName = 'date-time' | 'email' | 'uri' | 'uuid'

export interface JsonSchemaNode {
  $schema?: string
  type?: string
  format?: StringFormatName
  properties?: Record<string, JsonSchemaNode>
  required?: string[]
  additionalProperties?: boolean
  items?: JsonSchemaNode
  anyOf?: JsonSchemaNode[]
}

export interface JsonSchemaOptions {
  /** Mark every object's properties in `required` (default: true). */
  allRequired?: boolean
  /** Emit `additionalProperties: false` on every object node (default: false). */
  additionalPropertiesFalse?: boolean
  /** Infer high-confidence string formats: date-time, email, uri, uuid (default: true). */
  detectFormats?: boolean
  /** Merge heterogeneous array/field types with `anyOf` (default: true). */
  mergeArrayAnyOf?: boolean
  /** JSON indentation spaces (default: 2). */
  indent?: 2 | 4
}

export interface JsonSchemaStats {
  propertyCount: number
  objectCount: number
  arrayCount: number
  anyOfCount: number
  detectedFormats: {
    'date-time': number
    email: number
    uri: number
    uuid: number
  }
}

export interface JsonSchemaSuccess {
  ok: true
  schema: JsonSchemaNode
  output: string
  stats: JsonSchemaStats
}

export interface JsonSchemaFailure {
  ok: false
  errorCode: JsonSchemaErrorCode
  message: string
  line: number | null
  column: number | null
}

export type JsonSchemaResult = JsonSchemaSuccess | JsonSchemaFailure

export interface JsonSchemaExample {
  id: string
  json: string
}

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
interface JsonObject {
  [key: string]: JsonValue
}

const MAX_INPUT_BYTES = 2 * 1024 * 1024 // 2 MB

// RFC 4122 / RFC 9562 UUID (v1-v8)
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// RFC 3339 date-time with mandatory timezone (Z or +/-HH:MM)
const RFC3339_DATETIME_RE =
  /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[Tt]([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d{1,9})?(?:[Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/

// High-confidence email regex
const EMAIL_RE =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

export const JSON_SCHEMA_EXAMPLES: JsonSchemaExample[] = [
  {
    id: 'user-profile',
    json: `{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "username": "alex_dev",
  "email": "alex@example.com",
  "homepage": "https://example.com/alex",
  "createdAt": "2026-12-20T09:30:00Z",
  "age": 29,
  "score": 98.5,
  "active": true,
  "nickname": null,
  "tags": ["schema", "json"],
  "profile": {
    "role": "engineer",
    "verified": true
  }
}`,
  },
  {
    id: 'array-object-merge',
    json: `{
  "requestId": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  "orders": [
    {
      "orderId": 1001,
      "amount": 199,
      "customerEmail": "alice@example.org",
      "paidAt": "2026-12-19T12:00:00+08:00",
      "coupon": "WELCOME10"
    },
    {
      "orderId": 1002,
      "amount": 89.5,
      "customerEmail": "bob@example.org",
      "paidAt": "2026-12-20T08:15:30Z",
      "note": "Leave at front desk"
    }
  ]
}`,
  },
  {
    id: 'heterogeneous-anyof',
    json: `{
  "service": "devtoolbox-api",
  "endpoints": [
    "https://api.example.com/v1",
    "https://api.example.com/v2"
  ],
  "mixedValues": [
    42,
    "auto",
    true,
    null,
    {
      "mode": "custom",
      "retries": 3
    }
  ],
  "emptyList": []
}`,
  },
]

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function detectStringFormat(value: string): StringFormatName | null {
  if (value.length === 0 || value.length > 2048) {
    return null
  }

  if (UUID_RE.test(value)) {
    return 'uuid'
  }

  const dtMatch = RFC3339_DATETIME_RE.exec(value)
  if (dtMatch) {
    const year = Number(dtMatch[1])
    const month = Number(dtMatch[2])
    const day = Number(dtMatch[3])
    if (isValidCalendarDate(year, month, day) && !Number.isNaN(Date.parse(value))) {
      return 'date-time'
    }
  }

  if (value.length <= 254 && !value.includes('..') && EMAIL_RE.test(value)) {
    return 'email'
  }

  if (/^https?:\/\/\S+$/i.test(value)) {
    try {
      const parsed = new URL(value)
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        (parsed.hostname.includes('.') || parsed.hostname === 'localhost')
      ) {
        return 'uri'
      }
    } catch {
      // Not a valid URI
    }
  }

  return null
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

function extractJsonError(source: string, err: unknown): { message: string; line: number; column: number } {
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
 * Infer a Draft 2020-12 JSON Schema from a JSON string.
 */
export function generateJsonSchema(input: string, options: JsonSchemaOptions = {}): JsonSchemaResult {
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

  const allRequired = options.allRequired ?? true
  const additionalPropertiesFalse = options.additionalPropertiesFalse ?? false
  const detectFormats = options.detectFormats ?? true
  const mergeArrayAnyOf = options.mergeArrayAnyOf ?? true
  const indent = options.indent ?? 2

  const stats: JsonSchemaStats = {
    propertyCount: 0,
    objectCount: 0,
    arrayCount: 0,
    anyOfCount: 0,
    detectedFormats: {
      'date-time': 0,
      email: 0,
      uri: 0,
      uuid: 0,
    },
  }

  function inferStrings(strings: string[]): JsonSchemaNode {
    const node: JsonSchemaNode = { type: 'string' }
    if (!detectFormats || strings.length === 0) {
      return node
    }

    const firstFormat = detectStringFormat(strings[0])
    if (!firstFormat) {
      return node
    }

    for (let i = 1; i < strings.length; i++) {
      if (detectStringFormat(strings[i]) !== firstFormat) {
        return node
      }
    }

    node.format = firstFormat
    stats.detectedFormats[firstFormat] += 1
    return node
  }

  function inferNumbers(numbers: number[]): JsonSchemaNode {
    const allInt = numbers.every(n => Number.isInteger(n))
    return { type: allInt ? 'integer' : 'number' }
  }

  function inferObjects(objects: JsonObject[]): JsonSchemaNode {
    stats.objectCount += 1

    const keyOrder: string[] = []
    const keyValues = new Map<string, JsonValue[]>()

    for (const obj of objects) {
      for (const [key, val] of Object.entries(obj)) {
        if (!keyValues.has(key)) {
          keyOrder.push(key)
          keyValues.set(key, [])
        }
        keyValues.get(key)!.push(val)
      }
    }

    const properties: Record<string, JsonSchemaNode> = {}
    for (const key of keyOrder) {
      stats.propertyCount += 1
      properties[key] = inferValues(keyValues.get(key)!)
    }

    const node: JsonSchemaNode = {
      type: 'object',
      properties,
    }

    if (allRequired && keyOrder.length > 0) {
      node.required = [...keyOrder]
    }

    if (additionalPropertiesFalse) {
      node.additionalProperties = false
    }

    return node
  }

  function inferArrays(arrays: JsonValue[][]): JsonSchemaNode {
    stats.arrayCount += 1

    const allElements: JsonValue[] = []
    for (const arr of arrays) {
      allElements.push(...arr)
    }

    const node: JsonSchemaNode = { type: 'array' }
    if (allElements.length === 0) {
      return node
    }

    const itemsSchema = inferValues(allElements)
    if (Object.keys(itemsSchema).length > 0) {
      node.items = itemsSchema
    }

    return node
  }

  function inferValues(values: JsonValue[]): JsonSchemaNode {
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

    const bucketCount =
      (strings.length > 0 ? 1 : 0) +
      (numbers.length > 0 ? 1 : 0) +
      (hasBoolean ? 1 : 0) +
      (objects.length > 0 ? 1 : 0) +
      (arrays.length > 0 ? 1 : 0) +
      (hasNull ? 1 : 0)

    if (bucketCount === 0) {
      return {}
    }

    if (bucketCount > 1 && !mergeArrayAnyOf) {
      return {}
    }

    const variants: JsonSchemaNode[] = []
    if (strings.length > 0) {
      variants.push(inferStrings(strings))
    }
    if (numbers.length > 0) {
      variants.push(inferNumbers(numbers))
    }
    if (hasBoolean) {
      variants.push({ type: 'boolean' })
    }
    if (objects.length > 0) {
      variants.push(inferObjects(objects))
    }
    if (arrays.length > 0) {
      variants.push(inferArrays(arrays))
    }
    if (hasNull) {
      variants.push({ type: 'null' })
    }

    if (variants.length === 1) {
      return variants[0]
    }

    stats.anyOfCount += 1
    return { anyOf: variants }
  }

  const rootBody = inferValues([parsed])
  const schema: JsonSchemaNode = {
    $schema: JSON_SCHEMA_DRAFT_2020_12,
    ...rootBody,
  }

  return {
    ok: true,
    schema,
    output: JSON.stringify(schema, null, indent),
    stats,
  }
}
