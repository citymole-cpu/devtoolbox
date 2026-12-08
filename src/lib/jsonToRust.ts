import { extractJsonError, type JsonParseErrorInfo } from './jsonToTypescript'

export type RustFieldNaming = 'snake_case' | 'preserve'
export type RustOptionalMode = 'auto' | 'all' | 'none'

export interface JsonToRustOptions {
  rootName?: string
  fieldNaming?: RustFieldNaming
  pascalCaseTypes?: boolean
  optionalMode?: RustOptionalMode
  deriveSerde?: boolean
  serdeAttrs?: boolean
  usePub?: boolean
  indent?: 2 | 4
}

export interface JsonToRustResult {
  code: string
  error: JsonParseErrorInfo | null
}

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
interface JsonObject {
  [key: string]: JsonValue
}

interface RustFieldSpec {
  originalKey: string
  rustName: string
  cleanIdent: string
  rustType: string
  isOption: boolean
}

interface RustStructDef {
  name: string
  fields: RustFieldSpec[]
}

const RUST_RAW_KEYWORDS = new Set([
  'as', 'break', 'const', 'continue', 'else', 'enum', 'extern', 'false',
  'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'mod', 'move',
  'mut', 'pub', 'ref', 'return', 'static', 'struct', 'trait', 'true',
  'type', 'unsafe', 'use', 'where', 'while', 'async', 'await', 'dyn',
  'abstract', 'become', 'box', 'do', 'final', 'macro', 'override', 'priv',
  'typeof', 'unsized', 'virtual', 'yield', 'try',
])

const RUST_NON_RAW_KEYWORDS = new Set(['self', 'Self', 'super', 'crate'])

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function singularize(word: string): string {
  if (word.length <= 2) return word
  if (/ies$/i.test(word)) return word.slice(0, -3) + 'y'
  if (/(ses|xes|zes|ches|shes)$/i.test(word)) return word.slice(0, -2)
  if (/s$/i.test(word) && !/ss$/i.test(word)) return word.slice(0, -1)
  return word
}

export function sanitizeRustTypeName(
  raw: string,
  fallback = 'Root',
  pascalCase = true
): string {
  const trimmed = raw.trim()
  if (!trimmed) return fallback

  if (!pascalCase) {
    let cleaned = trimmed.replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '')
    if (!cleaned) return fallback
    if (/^[0-9]/.test(cleaned)) cleaned = `T${cleaned}`
    if (RUST_RAW_KEYWORDS.has(cleaned) || RUST_NON_RAW_KEYWORDS.has(cleaned)) {
      cleaned = `${cleaned}_`
    }
    return cleaned
  }

  const words = splitWords(trimmed)
  if (words.length === 0) return fallback
  let name = words
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
  if (/^[0-9]/.test(name)) {
    name = `T${name}`
  }
  if (RUST_RAW_KEYWORDS.has(name) || RUST_NON_RAW_KEYWORDS.has(name)) {
    name = `${name}Type`
  }
  return name
}

function toRustStructName(
  key: string,
  isArrayItem: boolean,
  pascalCaseTypes: boolean
): string {
  const words = splitWords(key)
  if (words.length === 0) {
    return isArrayItem ? 'Item' : 'NestedStruct'
  }

  if (isArrayItem) {
    const last = words[words.length - 1]
    const singular = singularize(last)
    words[words.length - 1] = singular.toLowerCase() === last.toLowerCase()
      ? `${last}Item`
      : singular
  }

  if (!pascalCaseTypes) {
    return sanitizeRustTypeName(words.join('_'), isArrayItem ? 'Item' : 'NestedStruct', false)
  }

  return sanitizeRustTypeName(words.join(' '), isArrayItem ? 'Item' : 'NestedStruct', true)
}

function toSnakeCaseIdent(key: string): string {
  const words = splitWords(key)
  if (words.length === 0) return 'field'
  return words.map(w => w.toLowerCase()).join('_')
}

function formatRustFieldIdent(
  key: string,
  naming: RustFieldNaming,
  usedIdents: Set<string>
): { rustName: string; cleanIdent: string } {
  let base =
    naming === 'snake_case'
      ? toSnakeCaseIdent(key)
      : key.replace(/[^A-Za-z0-9_]+/g, '_')

  if (!base || /^_+$/.test(base)) {
    base = 'field'
  }
  if (/^[0-9]/.test(base)) {
    base = `f_${base}`
  }

  let clean = base
  if (RUST_NON_RAW_KEYWORDS.has(clean)) {
    clean = `${clean}_`
  }

  let candidateClean = clean
  let suffix = 2
  while (usedIdents.has(candidateClean)) {
    candidateClean = `${base}_${suffix}`
    suffix++
  }
  usedIdents.add(candidateClean)

  const rustName = RUST_RAW_KEYWORDS.has(candidateClean)
    ? `r#${candidateClean}`
    : candidateClean

  return { rustName, cleanIdent: candidateClean }
}

function wrapOption(typeStr: string): string {
  if (typeStr.startsWith('Option<')) return typeStr
  return `Option<${typeStr}>`
}

export function jsonToRust(
  input: string,
  options: JsonToRustOptions = {}
): JsonToRustResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { code: '', error: null }
  }

  let parsed: JsonValue
  try {
    parsed = JSON.parse(input) as JsonValue
  } catch (err) {
    return {
      code: '',
      error: extractJsonError(input, err),
    }
  }

  const pascalCaseTypes = options.pascalCaseTypes ?? true
  const rootName = sanitizeRustTypeName(options.rootName ?? 'Root', 'Root', pascalCaseTypes)
  const fieldNaming: RustFieldNaming = options.fieldNaming ?? 'snake_case'
  const optionalMode: RustOptionalMode = options.optionalMode ?? 'auto'
  const deriveSerde = options.deriveSerde ?? true
  const serdeAttrs = options.serdeAttrs ?? true
  const usePub = options.usePub ?? true
  const indentStr = ' '.repeat(options.indent ?? 4)

  const structs: RustStructDef[] = []
  const usedStructNames = new Set<string>()
  const signatureToName = new Map<string, string>()

  function allocateStructName(preferred: string): string {
    const base = sanitizeRustTypeName(preferred, 'NestedStruct', pascalCaseTypes)
    if (!usedStructNames.has(base)) {
      usedStructNames.add(base)
      return base
    }
    let idx = 2
    while (usedStructNames.has(`${base}${idx}`)) {
      idx++
    }
    const candidate = `${base}${idx}`
    usedStructNames.add(candidate)
    return candidate
  }

  function computeSignature(fields: RustFieldSpec[]): string {
    return fields
      .map(f => `${f.originalKey}:${f.rustName}:${f.rustType}`)
      .join('|')
  }

  function inferPrimitiveType(values: number[]): 'i64' | 'f64' {
    return values.every(n => Number.isInteger(n)) ? 'i64' : 'f64'
  }

  function inferValuesType(
    values: JsonValue[],
    hintKey: string,
    isArrayItemContext = false
  ): { rustType: string; hadNull: boolean } {
    let hadNull = false
    const strings: string[] = []
    const numbers: number[] = []
    const booleans: boolean[] = []
    const objects: JsonObject[] = []
    const arrays: JsonValue[][] = []

    for (const val of values) {
      if (val === null) {
        hadNull = true
      } else if (typeof val === 'string') {
        strings.push(val)
      } else if (typeof val === 'number') {
        numbers.push(val)
      } else if (typeof val === 'boolean') {
        booleans.push(val)
      } else if (Array.isArray(val)) {
        arrays.push(val)
      } else if (isPlainObject(val)) {
        objects.push(val)
      }
    }

    const categories: string[] = []
    if (strings.length > 0) categories.push('String')
    if (numbers.length > 0) categories.push(inferPrimitiveType(numbers))
    if (booleans.length > 0) categories.push('bool')
    if (objects.length > 0) {
      const structName = registerStruct(
        objects,
        toRustStructName(hintKey, isArrayItemContext, pascalCaseTypes),
        false
      )
      categories.push(structName)
    }
    if (arrays.length > 0) {
      const allElems: JsonValue[] = []
      for (const arr of arrays) {
        allElems.push(...arr)
      }
      if (allElems.length === 0) {
        categories.push('Vec<serde_json::Value>')
      } else {
        const inner = inferValuesType(allElems, hintKey, true)
        const elemType = inner.hadNull ? wrapOption(inner.rustType) : inner.rustType
        categories.push(`Vec<${elemType}>`)
      }
    }

    if (categories.length === 0) {
      // Only null values observed
      return { rustType: 'Option<serde_json::Value>', hadNull: true }
    }

    if (categories.length === 1) {
      return { rustType: categories[0], hadNull }
    }

    // Heterogeneous non-null types fall back to serde_json::Value
    return { rustType: 'serde_json::Value', hadNull }
  }

  function registerStruct(
    objects: JsonObject[],
    suggestedName: string,
    isRoot: boolean
  ): string {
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

    const usedIdents = new Set<string>()
    const fields: RustFieldSpec[] = []

    for (const key of keyOrder) {
      const values = keyValues.get(key)!
      const missingInSome = (keyCounts.get(key) ?? 0) < objects.length
      const { rustName, cleanIdent } = formatRustFieldIdent(key, fieldNaming, usedIdents)
      const inferred = inferValuesType(values, key, false)

      let finalType = inferred.rustType
      let isOption = finalType.startsWith('Option<')

      if (optionalMode === 'all') {
        finalType = wrapOption(finalType)
        isOption = true
      } else if (optionalMode === 'auto') {
        if (inferred.hadNull || missingInSome) {
          finalType = wrapOption(finalType)
          isOption = true
        }
      } else {
        // 'none': only wrap if null was mixed with another type (or pure null -> Option<serde_json::Value>)
        if (inferred.hadNull && !isOption) {
          finalType = wrapOption(finalType)
          isOption = true
        }
      }

      fields.push({
        originalKey: key,
        rustName,
        cleanIdent,
        rustType: finalType,
        isOption,
      })
    }

    const signature = computeSignature(fields)
    if (!isRoot && signatureToName.has(signature)) {
      return signatureToName.get(signature)!
    }

    const name = isRoot
      ? allocateStructName(rootName)
      : allocateStructName(suggestedName)

    if (!signatureToName.has(signature)) {
      signatureToName.set(signature, name)
    }
    structs.push({ name, fields })
    return name
  }

  const pubPrefix = usePub ? 'pub ' : ''

  function renderStruct(def: RustStructDef): string {
    const lines: string[] = []
    if (deriveSerde) {
      lines.push('#[derive(Serialize, Deserialize)]')
    }
    if (def.fields.length === 0) {
      lines.push(`${pubPrefix}struct ${def.name} {}`)
      return lines.join('\n')
    }

    lines.push(`${pubPrefix}struct ${def.name} {`)
    for (const field of def.fields) {
      if (deriveSerde && serdeAttrs) {
        const attrs: string[] = []
        if (field.cleanIdent !== field.originalKey) {
          attrs.push(`rename = ${JSON.stringify(field.originalKey)}`)
        }
        if (field.isOption) {
          attrs.push('skip_serializing_if = "Option::is_none"')
        }
        if (attrs.length > 0) {
          lines.push(`${indentStr}#[serde(${attrs.join(', ')})]`)
        }
      }
      lines.push(`${indentStr}${pubPrefix}${field.rustName}: ${field.rustType},`)
    }
    lines.push('}')
    return lines.join('\n')
  }

  let rootAliasLine: string | null = null

  if (isPlainObject(parsed)) {
    registerStruct([parsed], rootName, true)
  } else if (Array.isArray(parsed)) {
    usedStructNames.add(rootName)
    if (parsed.length === 0) {
      rootAliasLine = `${pubPrefix}type ${rootName} = Vec<serde_json::Value>;`
    } else {
      const itemHint = `${rootName}Item`
      const inferred = inferValuesType(parsed, itemHint, false)
      const elemType = inferred.hadNull ? wrapOption(inferred.rustType) : inferred.rustType
      rootAliasLine = `${pubPrefix}type ${rootName} = Vec<${elemType}>;`
    }
  } else {
    const inferred = inferValuesType([parsed], rootName, false)
    rootAliasLine = `${pubPrefix}type ${rootName} = ${inferred.rustType};`
  }

  // Put Root struct first, followed by nested structs in discovery order
  const orderedStructs = [...structs].sort((a, b) => {
    if (a.name === rootName) return -1
    if (b.name === rootName) return 1
    return 0
  })

  const blocks: string[] = []
  if (deriveSerde && orderedStructs.length > 0) {
    blocks.push('use serde::{Deserialize, Serialize};')
  }
  if (rootAliasLine) {
    blocks.push(rootAliasLine)
  }
  for (const def of orderedStructs) {
    blocks.push(renderStruct(def))
  }

  return {
    code: blocks.join('\n\n'),
    error: null,
  }
}
