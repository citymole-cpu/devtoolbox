import yaml, { type EventType, type State } from 'js-yaml'

export interface YamlParseErrorInfo {
  message: string
  line: number | null
  column: number | null
  snippet?: string
}

export interface YamlToJsonOptions {
  indent?: 2 | 4
  sortKeys?: boolean
  preserveComments?: boolean
}

export interface YamlToJsonStats {
  keys: number
  depth: number
  lines: number
  commentsExtracted: number
  documents: number
}

export interface YamlToJsonResult {
  json: string
  error: YamlParseErrorInfo | null
  stats: YamlToJsonStats | null
}

interface MultilineScalarRange {
  startLine: number
  endLine: number
  endAtEof: boolean
}

type PathSegment = string | number

interface CommentBucket {
  self: string[]
  fields: Record<string, string[]>
}

interface ScopeEntry {
  indent: number
  path: PathSegment[]
  isMappingKey: boolean
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !(value instanceof RegExp)
  )
}

function cloneAndNormalize(
  value: unknown,
  sortKeys: boolean,
  ancestors: Set<object>
): unknown {
  if (value === undefined) return null
  if (value === null || typeof value !== 'object') return value
  if (value instanceof Date) return value.toISOString()
  if (value instanceof RegExp) return value.toString()

  if (ancestors.has(value)) {
    throw new Error('CIRCULAR_REFERENCE')
  }

  ancestors.add(value)
  try {
    if (Array.isArray(value)) {
      return value.map(item => cloneAndNormalize(item, sortKeys, ancestors))
    }

    const record = value as Record<string, unknown>
    const keys = Object.keys(record)
    if (sortKeys) {
      keys.sort((a, b) => a.localeCompare(b))
    }

    const out: Record<string, unknown> = {}
    for (const key of keys) {
      out[key] = cloneAndNormalize(record[key], sortKeys, ancestors)
    }
    return out
  } finally {
    ancestors.delete(value)
  }
}

/**
 * Split a raw YAML line (outside multiline scalar interiors) into code and comment,
 * respecting single/double quoted strings and YAML `#` comment whitespace rules.
 */
function splitYamlLineComment(rawLine: string): { code: string; comment: string } {
  let quote: '"' | "'" | null = null
  for (let i = 0; i < rawLine.length; i++) {
    const ch = rawLine[i]
    if (quote === '"') {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === '"') {
        quote = null
      }
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (rawLine[i + 1] === "'") {
          i++
          continue
        }
        quote = null
      }
      continue
    }

    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }

    if (ch === '#' && (i === 0 || rawLine[i - 1] === ' ' || rawLine[i - 1] === '\t')) {
      return {
        code: rawLine.slice(0, i),
        comment: rawLine.slice(i + 1).trim(),
      }
    }
  }
  return { code: rawLine, comment: '' }
}

function unquoteYamlKey(rawKey: string): string {
  const trimmed = rawKey.trim()
  if (trimmed.length >= 2) {
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
      try {
        return JSON.parse(trimmed)
      } catch {
        return trimmed.slice(1, -1)
      }
    }
    if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
      return trimmed.slice(1, -1).replace(/''/g, "'")
    }
  }
  return trimmed
}

/**
 * Extract a mapping key name from a YAML code slice (e.g. `name: foo` or `"a:b": 1`).
 * Returns null if the slice does not represent a mapping entry.
 */
function parseMappingKey(codeTrimmed: string): { key: string; valuePart: string } | null {
  if (!codeTrimmed || codeTrimmed.startsWith('{') || codeTrimmed.startsWith('[')) {
    return null
  }
  let quote: '"' | "'" | null = null
  let flowDepth = 0
  for (let i = 0; i < codeTrimmed.length; i++) {
    const ch = codeTrimmed[i]
    if (quote === '"') {
      if (ch === '\\') {
        i++
        continue
      }
      if (ch === '"') quote = null
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (codeTrimmed[i + 1] === "'") {
          i++
          continue
        }
        quote = null
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '{' || ch === '[') {
      flowDepth++
      continue
    }
    if (ch === '}' || ch === ']') {
      flowDepth = Math.max(0, flowDepth - 1)
      continue
    }
    if (ch === ':' && flowDepth === 0) {
      const next = codeTrimmed[i + 1]
      if (next === undefined || next === ' ' || next === '\t') {
        const keyPart = codeTrimmed.slice(0, i)
        if (!keyPart.trim()) return null
        return {
          key: unquoteYamlKey(keyPart),
          valuePart: codeTrimmed.slice(i + 1).trim(),
        }
      }
    }
  }
  return null
}

function pathKey(path: PathSegment[]): string {
  return path.map(seg => (typeof seg === 'number' ? `[${seg}]` : `.${seg}`)).join('')
}

function isInsideMultilineScalar(lineIdx: number, ranges: MultilineScalarRange[]): boolean {
  for (const r of ranges) {
    if (lineIdx > r.startLine && (r.endAtEof ? lineIdx <= r.endLine : lineIdx < r.endLine)) {
      return true
    }
  }
  return false
}

function extractCommentsByPath(
  input: string,
  multilineRanges: MultilineScalarRange[]
): { map: Map<string, string[]>; totalComments: number } {
  const lines = input.split(/\r?\n/)
  const commentMap = new Map<string, string[]>()
  const scopeStack: ScopeEntry[] = []
  const seqCounters = new Map<string, number>()

  let pendingComments: string[] = []
  let foundFirstContent = false
  let totalComments = 0

  const addComment = (path: PathSegment[], text: string) => {
    if (!text) return
    const key = pathKey(path)
    const list = commentMap.get(key)
    if (list) {
      list.push(text)
    } else {
      commentMap.set(key, [text])
    }
  }

  for (let i = 0; i < lines.length; i++) {
    if (isInsideMultilineScalar(i, multilineRanges)) {
      continue
    }

    const rawLine = lines[i]
    const { code, comment } = splitYamlLineComment(rawLine)
    const codeTrimmed = code.trim()

    if (comment) {
      totalComments++
    }

    if (!codeTrimmed) {
      if (comment) {
        pendingComments.push(comment)
      } else if (pendingComments.length > 0 && !foundFirstContent) {
        // Top-of-file header comments separated by a blank line belong to root
        for (const c of pendingComments) addComment([], c)
        pendingComments = []
      }
      continue
    }

    // Document separator markers
    if (codeTrimmed === '---' || codeTrimmed === '...') {
      if (pendingComments.length > 0 && !foundFirstContent) {
        for (const c of pendingComments) addComment([], c)
        pendingComments = []
      }
      if (comment) {
        addComment([], comment)
      }
      scopeStack.length = 0
      seqCounters.clear()
      continue
    }

    foundFirstContent = true

    const indent = rawLine.length - rawLine.trimStart().length

    // Sequence item: `- ...` or `-`
    if (codeTrimmed === '-' || codeTrimmed.startsWith('- ') || codeTrimmed.startsWith('-\t')) {
      while (scopeStack.length > 0) {
        const top = scopeStack[scopeStack.length - 1]
        if (top.indent > indent) {
          scopeStack.pop()
        } else if (top.indent === indent && !top.isMappingKey) {
          scopeStack.pop()
        } else {
          break
        }
      }

      const parentPath = scopeStack.length > 0 ? scopeStack[scopeStack.length - 1].path : []
      const seqId = `${pathKey(parentPath)}@${indent}`
      const nextIdx = seqCounters.get(seqId) ?? 0
      seqCounters.set(seqId, nextIdx + 1)

      const itemPath: PathSegment[] = [...parentPath, nextIdx]
      const afterDashRaw = code.slice(indent + 1)
      const dashOffset = afterDashRaw.length - afterDashRaw.trimStart().length
      const afterDashTrimmed = afterDashRaw.trim()
      const mapping = parseMappingKey(afterDashTrimmed)

      if (mapping) {
        // Comments above `- key: val` describe the object element itself
        for (const c of pendingComments) addComment(itemPath, c)
        pendingComments = []

        const itemIndent = indent + 1 + dashOffset
        scopeStack.push({ indent, path: itemPath, isMappingKey: false })

        const fieldPath: PathSegment[] = [...itemPath, mapping.key]
        if (comment) {
          addComment(fieldPath, comment)
        }
        if (mapping.key !== '<<') {
          scopeStack.push({ indent: itemIndent, path: fieldPath, isMappingKey: true })
        }
      } else {
        if (!afterDashTrimmed) {
          for (const c of pendingComments) addComment(itemPath, c)
          pendingComments = []
          if (comment) addComment(itemPath, comment)
          scopeStack.push({ indent, path: itemPath, isMappingKey: false })
        } else {
          // Scalar list item: attach comments to parent array path if any
          for (const c of pendingComments) addComment(parentPath, c)
          pendingComments = []
          if (comment) addComment(parentPath, comment)
          scopeStack.push({ indent, path: itemPath, isMappingKey: false })
        }
      }
      continue
    }

    // Mapping entry: `key: value`
    const mapping = parseMappingKey(codeTrimmed)
    if (mapping) {
      while (scopeStack.length > 0 && scopeStack[scopeStack.length - 1].indent >= indent) {
        const popped = scopeStack.pop()!
        // Reset sequence counters nested under popped scopes
        const poppedPrefix = pathKey(popped.path)
        for (const k of seqCounters.keys()) {
          if (k.startsWith(poppedPrefix + '@') || k.startsWith(poppedPrefix + '.') || k.startsWith(poppedPrefix + '[')) {
            seqCounters.delete(k)
          }
        }
      }

      const parentPath = scopeStack.length > 0 ? scopeStack[scopeStack.length - 1].path : []
      const fieldPath: PathSegment[] = [...parentPath, mapping.key]

      if (mapping.key !== '<<') {
        for (const c of pendingComments) addComment(fieldPath, c)
        pendingComments = []
        if (comment) {
          addComment(fieldPath, comment)
        }
        scopeStack.push({ indent, path: fieldPath, isMappingKey: true })
      } else {
        // Merge key `<<: *alias`: keep any preceding comment on parent object instead
        for (const c of pendingComments) addComment(parentPath, c)
        pendingComments = []
        if (comment) addComment(parentPath, comment)
      }
      continue
    }

    // Fallback: discard unmatched pending comments on non-mapping lines
    pendingComments = []
  }

  // Trailing comments at EOF attach to root if root exists
  if (pendingComments.length > 0) {
    for (const c of pendingComments) addComment([], c)
  }

  return { map: commentMap, totalComments }
}

function attachComments(
  value: unknown,
  path: PathSegment[],
  commentMap: Map<string, string[]>,
  sortKeys: boolean
): unknown {
  if (Array.isArray(value)) {
    return value.map((item, idx) =>
      attachComments(item, [...path, idx], commentMap, sortKeys)
    )
  }

  if (!isPlainObject(value)) {
    return value
  }

  const bucket: CommentBucket = {
    self: [...(commentMap.get(pathKey(path)) ?? [])],
    fields: {},
  }

  const processedEntries: Array<[string, unknown]> = []
  const keys = Object.keys(value)
  if (sortKeys) {
    keys.sort((a, b) => a.localeCompare(b))
  }

  for (const key of keys) {
    const childVal = value[key]
    const childPath = [...path, key]
    if (isPlainObject(childVal)) {
      processedEntries.push([key, attachComments(childVal, childPath, commentMap, sortKeys)])
    } else if (Array.isArray(childVal)) {
      const childComments = commentMap.get(pathKey(childPath))
      if (childComments && childComments.length > 0) {
        bucket.fields[key] = childComments
      }
      processedEntries.push([key, attachComments(childVal, childPath, commentMap, sortKeys)])
    } else {
      const childComments = commentMap.get(pathKey(childPath))
      if (childComments && childComments.length > 0) {
        bucket.fields[key] = childComments
      }
      processedEntries.push([key, childVal])
    }
  }

  const result: Record<string, unknown> = {}
  const fieldKeys = Object.keys(bucket.fields)
  const hasSelf = bucket.self.length > 0
  const hasFields = fieldKeys.length > 0

  if (hasSelf || hasFields) {
    if (!hasFields) {
      result._comment = bucket.self.join(' / ')
    } else {
      const commentObj: Record<string, string> = {}
      if (hasSelf) {
        commentObj._self = bucket.self.join(' / ')
      }
      for (const fk of fieldKeys) {
        commentObj[fk] = bucket.fields[fk].join(' / ')
      }
      result._comment = commentObj
    }
  }

  for (const [k, v] of processedEntries) {
    result[k] = v
  }
  return result
}

function collectStats(
  value: unknown,
  depth = 0
): { keys: number; maxDepth: number } {
  if (Array.isArray(value)) {
    let keys = 0
    let maxDepth = depth
    for (const item of value) {
      const sub = collectStats(item, depth + 1)
      keys += sub.keys
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth
    }
    return { keys, maxDepth }
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value).filter(([k]) => k !== '_comment')
    let keys = entries.length
    let maxDepth = entries.length > 0 ? depth + 1 : depth
    for (const [, v] of entries) {
      const sub = collectStats(v, depth + 1)
      keys += sub.keys
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth
    }
    return { keys, maxDepth }
  }

  return { keys: 0, maxDepth: depth }
}

function extractYamlError(err: unknown): YamlParseErrorInfo {
  if (err && typeof err === 'object') {
    const yamlErr = err as {
      reason?: string
      message?: string
      mark?: { line?: number; column?: number; snippet?: string }
    }
    const line =
      typeof yamlErr.mark?.line === 'number' ? yamlErr.mark.line + 1 : null
    const column =
      typeof yamlErr.mark?.column === 'number' ? yamlErr.mark.column + 1 : null
    const message = yamlErr.reason || yamlErr.message || 'Invalid YAML syntax'
    return {
      message,
      line,
      column,
      snippet: yamlErr.mark?.snippet,
    }
  }
  return {
    message: String(err || 'Invalid YAML syntax'),
    line: null,
    column: null,
  }
}

export function yamlToJson(
  input: string,
  options: YamlToJsonOptions = {}
): YamlToJsonResult {
  if (!input.trim()) {
    return { json: '', error: null, stats: null }
  }

  const indent = options.indent ?? 2
  const sortKeys = options.sortKeys ?? false
  const preserveComments = options.preserveComments ?? false

  const multilineRanges: MultilineScalarRange[] = []
  const openStack: Array<{ line: number }> = []

  const listener = (event: EventType, state: State) => {
    if (event === 'open') {
      openStack.push({ line: state.line })
    } else if (event === 'close') {
      const start = openStack.pop()
      if (state.kind === 'scalar' && start && state.line > start.line) {
        multilineRanges.push({
          startLine: start.line,
          endLine: state.line,
          endAtEof: state.position >= input.length,
        })
      }
    }
  }

  let parsed: unknown
  let documents = 1

  try {
    parsed = yaml.load(input, { listener })
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : ''
    if (errMsg.includes('expected a single document in the stream')) {
      try {
        const docs = yaml.loadAll(input)
        parsed = docs
        documents = docs.length
      } catch (multiErr) {
        return { json: '', error: extractYamlError(multiErr), stats: null }
      }
    } else {
      return { json: '', error: extractYamlError(err), stats: null }
    }
  }

  let normalized: unknown
  try {
    normalized = cloneAndNormalize(parsed, sortKeys, new Set())
  } catch (err) {
    if (err instanceof Error && err.message === 'CIRCULAR_REFERENCE') {
      return {
        json: '',
        error: {
          message:
            'Circular YAML alias reference detected; cannot serialize cyclic structures to JSON.',
          line: null,
          column: null,
        },
        stats: null,
      }
    }
    throw err
  }

  let commentsExtracted = 0
  if (preserveComments) {
    const { map, totalComments } = extractCommentsByPath(input, multilineRanges)
    commentsExtracted = totalComments
    if (documents === 1) {
      normalized = attachComments(normalized, [], map, sortKeys)
    }
  }

  const json = JSON.stringify(normalized, null, indent)
  const { keys, maxDepth } = collectStats(normalized)

  return {
    json,
    error: null,
    stats: {
      keys,
      depth: maxDepth,
      lines: json ? json.split('\n').length : 0,
      commentsExtracted,
      documents,
    },
  }
}
