import { extractJsonError, type JsonParseErrorInfo } from './jsonToTypescript'

export type PythonOutputStyle = 'dataclass' | 'pydantic' | 'typeddict'
export type PythonFieldNaming = 'snake_case' | 'preserve'
export type PythonOptionalSyntax = 'optional' | 'union'
export type PythonOptionalMode = 'auto' | 'all' | 'none'

export interface JsonToPythonOptions {
  rootName?: string
  outputStyle?: PythonOutputStyle
  fieldNaming?: PythonFieldNaming
  optionalSyntax?: PythonOptionalSyntax
  optionalMode?: PythonOptionalMode
  futureAnnotations?: boolean
  includeExample?: boolean
  indent?: 2 | 4
}

export interface MixedArrayWarning {
  path: string
  types: string[]
}

export interface JsonToPythonResult {
  code: string
  error: JsonParseErrorInfo | null
  warnings: MixedArrayWarning[]
}

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
interface JsonObject {
  [key: string]: JsonValue
}

interface PythonFieldSpec {
  originalKey: string
  pythonName: string
  pyType: string
  isOptional: boolean
  nestedClassName: string | null
  nestedIsArray: boolean
}

interface PythonClassDef {
  name: string
  fields: PythonFieldSpec[]
  needsFunctionalTypedDict: boolean
}

const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await',
  'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is',
  'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try',
  'while', 'with', 'yield',
])

const VALID_PYTHON_IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/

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

export function sanitizePythonClassName(raw: string, fallback = 'Root'): string {
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  const words = splitWords(trimmed)
  if (words.length === 0) return fallback
  let name = words
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
  if (/^[0-9]/.test(name)) {
    name = `T${name}`
  }
  if (PYTHON_KEYWORDS.has(name)) {
    name = `${name}Model`
  }
  return name
}

function toPythonClassName(key: string, isArrayItem: boolean): string {
  const words = splitWords(key)
  if (words.length === 0) {
    return isArrayItem ? 'Item' : 'NestedModel'
  }
  if (isArrayItem) {
    const last = words[words.length - 1]
    const singular = singularize(last)
    words[words.length - 1] =
      singular.toLowerCase() === last.toLowerCase() ? `${last}Item` : singular
  }
  return sanitizePythonClassName(words.join(' '), isArrayItem ? 'Item' : 'NestedModel')
}

function toSnakeCaseIdent(key: string): string {
  const words = splitWords(key)
  if (words.length === 0) return 'field'
  return words.map(w => w.toLowerCase()).join('_')
}

function formatPythonFieldIdent(
  key: string,
  naming: PythonFieldNaming,
  usedIdents: Set<string>
): string {
  let base: string
  if (naming === 'snake_case') {
    base = toSnakeCaseIdent(key)
  } else {
    base = VALID_PYTHON_IDENT.test(key)
      ? key
      : key.replace(/[^A-Za-z0-9_]+/g, '_')
  }

  if (!base || /^_+$/.test(base)) {
    base = 'field'
  }
  if (/^[0-9]/.test(base)) {
    base = `f_${base}`
  }
  if (PYTHON_KEYWORDS.has(base)) {
    base = `${base}_`
  }

  let candidate = base
  let suffix = 2
  while (usedIdents.has(candidate)) {
    candidate = `${base}_${suffix}`
    suffix++
  }
  usedIdents.add(candidate)
  return candidate
}

function isOptionalWrapped(typeStr: string): boolean {
  return typeStr.startsWith('Optional[') || typeStr.endsWith(' | None')
}

function wrapOptional(typeStr: string, syntax: PythonOptionalSyntax): string {
  if (isOptionalWrapped(typeStr)) return typeStr
  return syntax === 'optional' ? `Optional[${typeStr}]` : `${typeStr} | None`
}

function pyStringLiteral(value: string): string {
  return JSON.stringify(value)
}

export function jsonToPython(
  input: string,
  options: JsonToPythonOptions = {}
): JsonToPythonResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { code: '', error: null, warnings: [] }
  }

  let parsed: JsonValue
  try {
    parsed = JSON.parse(input) as JsonValue
  } catch (err) {
    return {
      code: '',
      error: extractJsonError(input, err),
      warnings: [],
    }
  }

  const rootName = sanitizePythonClassName(options.rootName ?? 'Root', 'Root')
  const outputStyle: PythonOutputStyle = options.outputStyle ?? 'dataclass'
  const fieldNaming: PythonFieldNaming = options.fieldNaming ?? 'snake_case'
  const optionalSyntax: PythonOptionalSyntax = options.optionalSyntax ?? 'optional'
  const optionalMode: PythonOptionalMode = options.optionalMode ?? 'auto'
  const futureAnnotations = options.futureAnnotations ?? true
  const includeExample = options.includeExample ?? true
  const indentStr = ' '.repeat(options.indent ?? 4)

  const classes: PythonClassDef[] = []
  const classMap = new Map<string, PythonClassDef>()
  const usedClassNames = new Set<string>()
  const signatureToName = new Map<string, string>()
  const warnings: MixedArrayWarning[] = []
  const warnedPaths = new Set<string>()

  function recordMixedWarning(path: string, types: string[]) {
    if (warnedPaths.has(path)) return
    warnedPaths.add(path)
    warnings.push({ path, types })
  }

  function allocateClassName(preferred: string): string {
    const base = sanitizePythonClassName(preferred, 'NestedModel')
    if (!usedClassNames.has(base)) {
      usedClassNames.add(base)
      return base
    }
    let idx = 2
    while (usedClassNames.has(`${base}${idx}`)) {
      idx++
    }
    const candidate = `${base}${idx}`
    usedClassNames.add(candidate)
    return candidate
  }

  function computeSignature(fields: PythonFieldSpec[]): string {
    return fields
      .map(f => `${f.originalKey}:${f.pythonName}:${f.pyType}`)
      .join('|')
  }

  function inferNumberType(values: number[]): 'int' | 'float' {
    return values.every(n => Number.isInteger(n)) ? 'int' : 'float'
  }

  function inferValuesType(
    values: JsonValue[],
    hintKey: string,
    path: string,
    isArrayItemContext = false
  ): {
    pyType: string
    hadNull: boolean
    isPureNull: boolean
    nestedClassName: string | null
    nestedIsArray: boolean
  } {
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
    let singleObjectClass: string | null = null
    let arrayObjectClass: string | null = null

    if (strings.length > 0) categories.push('str')
    if (numbers.length > 0) categories.push(inferNumberType(numbers))
    if (booleans.length > 0) categories.push('bool')
    if (objects.length > 0) {
      const className = registerClass(
        objects,
        toPythonClassName(hintKey, isArrayItemContext),
        path,
        false
      )
      singleObjectClass = className
      categories.push(className)
    }
    if (arrays.length > 0) {
      const allElems: JsonValue[] = []
      for (const arr of arrays) {
        allElems.push(...arr)
      }
      if (allElems.length === 0) {
        categories.push('list[Any]')
      } else {
        const inner = inferValuesType(allElems, hintKey, `${path}[]`, true)
        const elemType =
          inner.hadNull && !inner.isPureNull
            ? wrapOptional(inner.pyType, optionalSyntax)
            : inner.pyType
        arrayObjectClass = inner.nestedClassName
        categories.push(`list[${elemType}]`)
      }
    }

    if (categories.length === 0) {
      return {
        pyType: wrapOptional('Any', optionalSyntax),
        hadNull: true,
        isPureNull: true,
        nestedClassName: null,
        nestedIsArray: false,
      }
    }

    if (categories.length === 1) {
      const onlyType = categories[0]
      return {
        pyType: onlyType,
        hadNull,
        isPureNull: false,
        nestedClassName: singleObjectClass ?? arrayObjectClass,
        nestedIsArray: arrays.length > 0 && arrayObjectClass !== null,
      }
    }

    if (isArrayItemContext) {
      recordMixedWarning(path, categories)
    }

    return {
      pyType: 'Any',
      hadNull,
      isPureNull: false,
      nestedClassName: null,
      nestedIsArray: false,
    }
  }

  function registerClass(
    objects: JsonObject[],
    suggestedName: string,
    path: string,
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
    const fields: PythonFieldSpec[] = []

    for (const key of keyOrder) {
      const values = keyValues.get(key)!
      const missingInSome = (keyCounts.get(key) ?? 0) < objects.length
      const pythonName = formatPythonFieldIdent(key, fieldNaming, usedIdents)
      const childPath = path === '$' ? `$.${key}` : `${path}.${key}`
      const inferred = inferValuesType(values, key, childPath, false)

      let finalType = inferred.pyType
      let isOptional = isOptionalWrapped(finalType)

      if (optionalMode === 'all') {
        finalType = wrapOptional(finalType, optionalSyntax)
        isOptional = true
      } else if (optionalMode === 'auto') {
        if (inferred.hadNull || missingInSome) {
          finalType = wrapOptional(finalType, optionalSyntax)
          isOptional = true
        }
      } else {
        // 'none': only wrap when null is mixed with another type or pure null
        if (inferred.hadNull && !isOptional) {
          finalType = wrapOptional(finalType, optionalSyntax)
          isOptional = true
        }
      }

      fields.push({
        originalKey: key,
        pythonName,
        pyType: finalType,
        isOptional,
        nestedClassName: inferred.nestedClassName,
        nestedIsArray: inferred.nestedIsArray,
      })
    }

    const signature = computeSignature(fields)
    if (!isRoot && signatureToName.has(signature)) {
      return signatureToName.get(signature)!
    }

    const name = isRoot
      ? allocateClassName(rootName)
      : allocateClassName(suggestedName)

    const needsFunctionalTypedDict =
      outputStyle === 'typeddict' &&
      fieldNaming === 'preserve' &&
      fields.some(f => !VALID_PYTHON_IDENT.test(f.originalKey) || PYTHON_KEYWORDS.has(f.originalKey))

    const def: PythonClassDef = { name, fields, needsFunctionalTypedDict }
    if (!signatureToName.has(signature)) {
      signatureToName.set(signature, name)
    }
    classes.push(def)
    classMap.set(name, def)
    return name
  }

  let rootAliasLine: string | null = null
  let rootElementClass: string | null = null

  if (isPlainObject(parsed)) {
    registerClass([parsed], rootName, '$', true)
  } else if (Array.isArray(parsed)) {
    usedClassNames.add(rootName)
    if (parsed.length === 0) {
      rootAliasLine = `${rootName} = list[Any]`
    } else {
      const itemHint = `${rootName}Item`
      const inferred = inferValuesType(parsed, itemHint, '$', true)
      const elemType =
        inferred.hadNull && !inferred.isPureNull
          ? wrapOptional(inferred.pyType, optionalSyntax)
          : inferred.pyType
      rootElementClass = inferred.nestedClassName
      rootAliasLine = `${rootName} = list[${elemType}]`
    }
  } else {
    const inferred = inferValuesType([parsed], rootName, '$', false)
    rootAliasLine = `${rootName} = ${inferred.pyType}`
  }

  function renderClass(def: PythonClassDef): string {
    if (outputStyle === 'typeddict') {
      if (def.needsFunctionalTypedDict) {
        if (def.fields.length === 0) {
          return `${def.name} = TypedDict(${pyStringLiteral(def.name)}, {})`
        }
        const entries = def.fields.map(
          f => `${indentStr}${indentStr}${pyStringLiteral(f.originalKey)}: ${f.pyType},`
        )
        return `${def.name} = TypedDict(\n${indentStr}${pyStringLiteral(def.name)},\n${indentStr}{\n${entries.join('\n')}\n${indentStr}},\n)`
      }

      const lines = [`class ${def.name}(TypedDict):`]
      if (def.fields.length === 0) {
        lines.push(`${indentStr}pass`)
        return lines.join('\n')
      }
      for (const f of def.fields) {
        const comment = f.pythonName !== f.originalKey ? `  # JSON: ${pyStringLiteral(f.originalKey)}` : ''
        lines.push(`${indentStr}${f.pythonName}: ${f.pyType}${comment}`)
      }
      return lines.join('\n')
    }

    if (outputStyle === 'pydantic') {
      const lines = [`class ${def.name}(BaseModel):`]
      if (def.fields.length === 0) {
        lines.push(`${indentStr}pass`)
        return lines.join('\n')
      }
      const hasAlias = def.fields.some(f => f.pythonName !== f.originalKey)
      if (hasAlias) {
        lines.push(`${indentStr}model_config = ConfigDict(populate_by_name=True)`)
        lines.push('')
      }
      for (const f of def.fields) {
        const needsAlias = f.pythonName !== f.originalKey
        if (needsAlias && f.isOptional) {
          lines.push(
            `${indentStr}${f.pythonName}: ${f.pyType} = Field(default=None, alias=${pyStringLiteral(f.originalKey)})`
          )
        } else if (needsAlias) {
          lines.push(
            `${indentStr}${f.pythonName}: ${f.pyType} = Field(alias=${pyStringLiteral(f.originalKey)})`
          )
        } else if (f.isOptional) {
          lines.push(`${indentStr}${f.pythonName}: ${f.pyType} = None`)
        } else {
          lines.push(`${indentStr}${f.pythonName}: ${f.pyType}`)
        }
      }
      return lines.join('\n')
    }

    // dataclass: required (non-default) fields must precede optional (= None) fields
    const lines = ['@dataclass', `class ${def.name}:`]
    if (def.fields.length === 0) {
      lines.push(`${indentStr}pass`)
      return lines.join('\n')
    }
    const requiredFields = def.fields.filter(f => !f.isOptional)
    const optionalFields = def.fields.filter(f => f.isOptional)
    const orderedFields = [...requiredFields, ...optionalFields]

    for (const f of orderedFields) {
      const comment = f.pythonName !== f.originalKey ? `  # JSON: ${pyStringLiteral(f.originalKey)}` : ''
      const defaultSuffix = f.isOptional ? ' = None' : ''
      lines.push(`${indentStr}${f.pythonName}: ${f.pyType}${defaultSuffix}${comment}`)
    }
    return lines.join('\n')
  }

  function renderLiteral(val: JsonValue, depth: number): string {
    const pad = indentStr.repeat(depth)
    const innerPad = indentStr.repeat(depth + 1)

    if (val === null) return 'None'
    if (typeof val === 'boolean') return val ? 'True' : 'False'
    if (typeof val === 'number') return String(val)
    if (typeof val === 'string') return pyStringLiteral(val)
    if (Array.isArray(val)) {
      if (val.length === 0) return '[]'
      const preview = val.slice(0, 2)
      if (preview.every(item => !isPlainObject(item) && !Array.isArray(item))) {
        return `[${preview.map(item => renderLiteral(item, depth)).join(', ')}]`
      }
      const items = preview.map(item => `${innerPad}${renderLiteral(item, depth + 1)}`)
      return `[\n${items.join(',\n')},\n${pad}]`
    }
    const entries = Object.entries(val)
    if (entries.length === 0) return '{}'
    const lines = entries.map(
      ([k, v]) => `${innerPad}${pyStringLiteral(k)}: ${renderLiteral(v, depth + 1)}`
    )
    return `{\n${lines.join(',\n')},\n${pad}}`
  }

  function renderClassInstance(
    obj: JsonObject,
    className: string,
    depth: number
  ): string {
    const def = classMap.get(className)
    if (!def || outputStyle === 'typeddict') {
      return renderLiteral(obj, depth)
    }

    const pad = indentStr.repeat(depth)
    const innerPad = indentStr.repeat(depth + 1)
    if (def.fields.length === 0) {
      return `${className}()`
    }

    const argLines: string[] = []
    for (const field of def.fields) {
      if (!(field.originalKey in obj)) {
        if (!field.isOptional) {
          argLines.push(`${innerPad}${field.pythonName}=None`)
        }
        continue
      }
      const val = obj[field.originalKey]
      let renderedVal: string
      if (val !== null && isPlainObject(val) && field.nestedClassName && !field.nestedIsArray) {
        renderedVal = renderClassInstance(val, field.nestedClassName, depth + 1)
      } else if (Array.isArray(val) && field.nestedClassName && field.nestedIsArray) {
        const preview = val.slice(0, 2)
        if (preview.length === 0) {
          renderedVal = '[]'
        } else {
          const itemPad = indentStr.repeat(depth + 2)
          const itemLines = preview.map(item =>
            isPlainObject(item)
              ? `${itemPad}${renderClassInstance(item, field.nestedClassName!, depth + 2)}`
              : `${itemPad}${renderLiteral(item, depth + 2)}`
          )
          renderedVal = `[\n${itemLines.join(',\n')},\n${innerPad}]`
        }
      } else {
        renderedVal = renderLiteral(val, depth + 1)
      }
      argLines.push(`${innerPad}${field.pythonName}=${renderedVal}`)
    }

    if (argLines.length === 0) {
      return `${className}()`
    }
    return `${className}(\n${argLines.join(',\n')},\n${pad})`
  }

  function renderExampleBlock(): string | null {
    if (!includeExample) return null
    const lines = ['if __name__ == "__main__":']
    if (isPlainObject(parsed)) {
      if (outputStyle === 'typeddict') {
        lines.push(`${indentStr}example: ${rootName} = ${renderLiteral(parsed, 1)}`)
      } else {
        lines.push(`${indentStr}example = ${renderClassInstance(parsed, rootName, 1)}`)
      }
      lines.push(`${indentStr}print(example)`)
      return lines.join('\n')
    }

    if (Array.isArray(parsed) && rootElementClass) {
      const preview = parsed.slice(0, 2)
      const itemPad = indentStr.repeat(2)
      const items = preview.map(item =>
        isPlainObject(item) && outputStyle !== 'typeddict'
          ? `${itemPad}${renderClassInstance(item, rootElementClass!, 2)}`
          : `${itemPad}${renderLiteral(item, 2)}`
      )
      lines.push(`${indentStr}example: ${rootName} = [\n${items.join(',\n')},\n${indentStr}]`)
      lines.push(`${indentStr}print(example)`)
      return lines.join('\n')
    }

    lines.push(`${indentStr}example: ${rootName} = ${renderLiteral(parsed, 1)}`)
    lines.push(`${indentStr}print(example)`)
    return lines.join('\n')
  }

  const classBlocks = classes.map(renderClass)
  const exampleBlock = renderExampleBlock()
  const bodyBlocks: string[] = [...classBlocks]
  if (rootAliasLine) {
    bodyBlocks.push(rootAliasLine)
  }
  if (exampleBlock) {
    bodyBlocks.push(exampleBlock)
  }

  const typeText = [
    ...classes.flatMap(c => c.fields.map(f => f.pyType)),
    ...(rootAliasLine ? [rootAliasLine] : []),
  ].join('\n')
  const usesAny = /\bAny\b/.test(typeText)
  const usesOptional = optionalSyntax === 'optional' && /\bOptional\[/.test(typeText)
  const usesTypedDict = outputStyle === 'typeddict' && classes.length > 0

  const typingImports: string[] = []
  if (usesAny) typingImports.push('Any')
  if (usesOptional) typingImports.push('Optional')
  if (usesTypedDict) typingImports.push('TypedDict')

  const importLines: string[] = []
  if (futureAnnotations) {
    importLines.push('from __future__ import annotations')
  }
  if (outputStyle === 'dataclass' && classes.length > 0) {
    importLines.push('from dataclasses import dataclass')
  }
  if (typingImports.length > 0) {
    importLines.push(`from typing import ${typingImports.join(', ')}`)
  }
  if (outputStyle === 'pydantic' && classes.length > 0) {
    const pydanticImports = ['BaseModel']
    const hasAlias = classes.some(c =>
      c.fields.some(f => f.pythonName !== f.originalKey)
    )
    if (hasAlias) {
      pydanticImports.push('ConfigDict', 'Field')
    }
    importLines.push(`from pydantic import ${pydanticImports.join(', ')}`)
  }

  const sections: string[] = []
  if (importLines.length > 0) {
    sections.push(importLines.join('\n'))
  }
  sections.push(...bodyBlocks)

  return {
    code: sections.join('\n\n'),
    error: null,
    warnings,
  }
}
