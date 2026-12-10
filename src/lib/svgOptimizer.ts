export type SvgOptimizeLevel = 'safe' | 'aggressive'
export type SvgPrecision = 0 | 1 | 2 | 3

export type SvgValidationErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_XML'
  | 'NOT_SVG_ROOT'
  | 'MULTIPLE_ROOTS'
  | 'NO_ROOT_ELEMENT'

export interface SvgOptimizeOptions {
  level?: SvgOptimizeLevel
  precision?: SvgPrecision
  removeComments?: boolean
  collapseWhitespace?: boolean
  removeEmptyAttrs?: boolean
  removeDefaultAttrs?: boolean
  roundNumbers?: boolean
  removeMetadata?: boolean
  removeUnusedDefs?: boolean
  compressPaths?: boolean
}

export interface ResolvedSvgOptimizeOptions {
  level: SvgOptimizeLevel
  precision: SvgPrecision
  removeComments: boolean
  collapseWhitespace: boolean
  removeEmptyAttrs: boolean
  removeDefaultAttrs: boolean
  roundNumbers: boolean
  removeMetadata: boolean
  removeUnusedDefs: boolean
  compressPaths: boolean
}

export interface SvgOptimizeStats {
  removedComments: number
  collapsedWhitespace: number
  removedEmptyAttrs: number
  removedDefaultAttrs: number
  roundedNumbers: number
  removedMetadata: number
  removedUnusedDefs: number
  compressedPaths: number
  strippedScripts: number
  strippedEventAttrs: number
  strippedJsUrls: number
}

export interface SvgOptimizeSuccess {
  ok: true
  optimizedSvg: string
  originalBytes: number
  optimizedBytes: number
  savedBytes: number
  compressionRatio: number
  elementCount: number
  stats: SvgOptimizeStats
}

export interface SvgOptimizeError {
  ok: false
  code: SvgValidationErrorCode
  line: number
  column: number
  message: string
  detail?: string
}

export type SvgOptimizeResult = SvgOptimizeSuccess | SvgOptimizeError

export interface SvgOptimizerExample {
  id: 'simple-icon' | 'complex-illustration'
  code: string
}

export const SVG_PRECISION_OPTIONS: readonly SvgPrecision[] = [0, 1, 2, 3]

export const SVG_OPTIMIZER_EXAMPLES: readonly SvgOptimizerExample[] = [
  {
    id: 'simple-icon',
    code: `<?xml version="1.0" encoding="UTF-8"?>
<!-- Simple brand lightning icon -->
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 64.000 64.000" width="64.00px" height="64.00px" fill="none">
  <rect id="" class="" x="4.0000" y="4.0000" width="56.0000" height="56.0000" rx="14.000" fill="#4F46E5" opacity="1" />
  <path
    id=""
    d="M 35.000 14.000 L 19.000 34.000 L 31.000 34.000 L 28.000 50.000 L 45.000 29.000 L 33.000 29.000 Z"
    fill="#FACC15"
    stroke="#FFFFFF"
    stroke-width="1.500"
    stroke-linejoin="round"
    stroke-opacity="1"
  />
</svg>`,
  },
  {
    id: 'complex-illustration',
    code: `<?xml version="1.0" encoding="UTF-8"?>
<!-- Exported vector badge illustration with metadata & unused defs -->
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" x="0" y="0" viewBox="0 0 240.000 160.000" width="240" height="160">
  <metadata>
    <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
      <rdf:Description>Created with Vector Editor 2.4</rdf:Description>
    </rdf:RDF>
  </metadata>
  <defs>
    <!-- Active sky gradient -->
    <linearGradient id="skyGrad" x1="0.000" y1="0.000" x2="0.000" y2="160.000" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" stop-opacity="1" />
      <stop offset="100%" stop-color="#312E81" stop-opacity="1" />
    </linearGradient>
    <!-- Unused gradient & pattern should be pruned in aggressive mode -->
    <linearGradient id="unusedGrad" x1="0" y1="0" x2="100" y2="100">
      <stop offset="0%" stop-color="#EF4444" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <clipPath id="unusedClip">
      <rect x="0" y="0" width="50" height="50" />
    </clipPath>
  </defs>

  <!-- Background card -->
  <rect id="" class="" x="0.000" y="0.000" width="240.000" height="160.000" rx="16.000" fill="url(#skyGrad)" opacity="1" />

  <!-- Decorative moon & stars -->
  <circle cx="188.4567" cy="42.1234" r="18.500" fill="#FDE68A" stroke="none" />
  <circle cx="48.250" cy="36.750" r="2.250" fill="#E2E8F0" opacity="0.850" />
  <circle cx="88.125" cy="24.875" r="1.750" fill="#E2E8F0" opacity="0.700" />

  <!-- Mountain silhouettes -->
  <path
    id=""
    d="M 0.000, 128.500  L 58.3456, 74.1234  L 112.7891, 108.4567  L 168.2345, 62.8912  L 240.000, 118.000  L 240.000, 160.000  L 0.000, 160.000  Z"
    fill="#1E1B4B"
    fill-rule="nonzero"
    stroke="none"
  />
  <path
    style=""
    d="M 0.000 138.250 L 72.500 102.3333 L 136.6667 132.000 L 196.1234 94.7654 L 240.000 126.500 L 240.000 160.000 L 0.000 160.000 Z"
    fill="black"
    opacity="1"
  />
</svg>`,
  },
]

export function clampPrecision(precision: number): SvgPrecision {
  if (!Number.isFinite(precision)) return 2
  const n = Math.round(precision)
  if (n <= 0) return 0
  if (n >= 3) return 3
  return n as SvgPrecision
}

export function resolveOptimizeOptions(options?: SvgOptimizeOptions): ResolvedSvgOptimizeOptions {
  const level: SvgOptimizeLevel = options?.level === 'aggressive' ? 'aggressive' : 'safe'
  const precision = clampPrecision(options?.precision ?? 2)
  const isAggressive = level === 'aggressive'
  return {
    level,
    precision,
    removeComments: options?.removeComments ?? true,
    collapseWhitespace: options?.collapseWhitespace ?? true,
    removeEmptyAttrs: options?.removeEmptyAttrs ?? true,
    removeDefaultAttrs: options?.removeDefaultAttrs ?? true,
    roundNumbers: options?.roundNumbers ?? true,
    removeMetadata: options?.removeMetadata ?? isAggressive,
    removeUnusedDefs: options?.removeUnusedDefs ?? isAggressive,
    compressPaths: options?.compressPaths ?? isAggressive,
  }
}

interface ParsedAttr {
  name: string
  quote: '"' | "'"
  value: string
}

type SvgAstNode =
  | {
      kind: 'element'
      tagName: string
      attrs: ParsedAttr[]
      children: SvgAstNode[]
      selfClosing: boolean
    }
  | { kind: 'text'; text: string }
  | { kind: 'comment'; content: string }
  | { kind: 'cdata'; content: string }
  | { kind: 'pi'; target: string; raw: string }

interface LineCol {
  line: number
  column: number
}

function buildLineOffsets(text: string): number[] {
  const offsets = [0]
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      offsets.push(i + 1)
    }
  }
  return offsets
}

function getLineCol(offsets: number[], index: number): LineCol {
  let lo = 0
  let hi = offsets.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (offsets[mid] <= index) {
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  const lineIdx = Math.max(0, lo - 1)
  return {
    line: lineIdx + 1,
    column: index - offsets[lineIdx] + 1,
  }
}

function makeXmlError(
  offsets: number[],
  index: number,
  message: string,
  code: SvgValidationErrorCode = 'INVALID_XML',
  detail?: string
): SvgOptimizeError {
  const { line, column } = getLineCol(offsets, Math.max(0, index))
  return {
    ok: false,
    code,
    line,
    column,
    message: `Line ${line}, Col ${column}: ${message}`,
    detail,
  }
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n'
}

const XML_NAME_START =
  /[A-Za-z_:\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/
const XML_NAME_CHAR =
  /[A-Za-z0-9._:\-\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/

function readXmlName(input: string, start: number): { name: string; end: number } | null {
  if (start >= input.length || !XML_NAME_START.test(input[start])) {
    return null
  }
  let end = start + 1
  while (end < input.length && XML_NAME_CHAR.test(input[end])) {
    end++
  }
  return { name: input.slice(start, end), end }
}

function localTagName(name: string): string {
  const colonIdx = name.indexOf(':')
  return colonIdx >= 0 ? name.slice(colonIdx + 1) : name
}

function parseSvgAst(
  input: string
): { ok: true; root: Extract<SvgAstNode, { kind: 'element' }>; leadingNodes: SvgAstNode[] } | SvgOptimizeError {
  const normalized = input.replace(/^\uFEFF/, '')
  if (!normalized.trim()) {
    return {
      ok: false,
      code: 'EMPTY_INPUT',
      line: 1,
      column: 1,
      message: 'Line 1, Col 1: SVG input is empty',
    }
  }

  const offsets = buildLineOffsets(normalized)
  const leadingNodes: SvgAstNode[] = []
  const stack: Array<{
    node: Extract<SvgAstNode, { kind: 'element' }>
    line: number
    column: number
  }> = []

  let root: Extract<SvgAstNode, { kind: 'element' }> | null = null
  let rootCount = 0
  let pos = 0
  const len = normalized.length

  const appendNode = (node: SvgAstNode) => {
    if (stack.length > 0) {
      stack[stack.length - 1].node.children.push(node)
    } else if (!root) {
      leadingNodes.push(node)
    }
  }

  while (pos < len) {
    const ltIdx = normalized.indexOf('<', pos)
    if (ltIdx === -1) {
      const tail = normalized.slice(pos)
      if (stack.length === 0 && tail.trim().length > 0) {
        const nonWsOffset = pos + tail.search(/\S/)
        return makeXmlError(offsets, nonWsOffset, 'Unexpected text outside root <svg> element')
      }
      if (stack.length > 0 && tail.length > 0) {
        appendNode({ kind: 'text', text: tail })
      }
      break
    }

    if (ltIdx > pos) {
      const textSegment = normalized.slice(pos, ltIdx)
      if (stack.length === 0 && textSegment.trim().length > 0) {
        const nonWsOffset = pos + textSegment.search(/\S/)
        return makeXmlError(offsets, nonWsOffset, 'Unexpected text outside root <svg> element')
      }
      if (stack.length > 0) {
        appendNode({ kind: 'text', text: textSegment })
      }
    }

    pos = ltIdx

    // XML comment <!-- ... -->
    if (normalized.startsWith('<!--', pos)) {
      const closeIdx = normalized.indexOf('-->', pos + 4)
      if (closeIdx === -1) {
        return makeXmlError(offsets, pos, 'Unclosed XML comment "<!--"')
      }
      const commentBody = normalized.slice(pos + 4, closeIdx)
      if (commentBody.includes('--')) {
        return makeXmlError(offsets, pos + 4 + commentBody.indexOf('--'), 'Invalid "--" inside XML comment')
      }
      appendNode({ kind: 'comment', content: commentBody })
      pos = closeIdx + 3
      continue
    }

    // CDATA <![CDATA[ ... ]]>
    if (normalized.startsWith('<![CDATA[', pos)) {
      const closeIdx = normalized.indexOf(']]>', pos + 9)
      if (closeIdx === -1) {
        return makeXmlError(offsets, pos, 'Unclosed CDATA section "<![CDATA["')
      }
      if (stack.length === 0) {
        return makeXmlError(offsets, pos, 'CDATA section cannot appear outside root element')
      }
      appendNode({ kind: 'cdata', content: normalized.slice(pos + 9, closeIdx) })
      pos = closeIdx + 3
      continue
    }

    // DOCTYPE <!DOCTYPE ...>
    if (normalized.slice(pos, pos + 9).toUpperCase() === '<!DOCTYPE') {
      if (stack.length > 0) {
        return makeXmlError(offsets, pos, 'DOCTYPE declaration must appear before root element')
      }
      let p = pos + 9
      let bracketDepth = 0
      let quoteChar: string | null = null
      let closed = false
      while (p < len) {
        const ch = normalized[p]
        if (quoteChar) {
          if (ch === quoteChar) quoteChar = null
        } else {
          if (ch === '"' || ch === "'") quoteChar = ch
          else if (ch === '[') bracketDepth++
          else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1)
          else if (ch === '>' && bracketDepth === 0) {
            closed = true
            p++
            break
          }
        }
        p++
      }
      if (!closed) {
        return makeXmlError(offsets, pos, 'Unclosed DOCTYPE declaration')
      }
      pos = p
      continue
    }

    if (normalized.startsWith('<!', pos)) {
      return makeXmlError(offsets, pos, 'Invalid XML declaration or malformed tag')
    }

    // Processing instruction <? ... ?>
    if (normalized.startsWith('<?', pos)) {
      const closeIdx = normalized.indexOf('?>', pos + 2)
      if (closeIdx === -1) {
        return makeXmlError(offsets, pos, 'Unclosed processing instruction "<?"')
      }
      const targetRead = readXmlName(normalized, pos + 2)
      if (!targetRead) {
        return makeXmlError(offsets, pos + 2, 'Missing processing instruction target name')
      }
      appendNode({
        kind: 'pi',
        target: targetRead.name,
        raw: normalized.slice(pos, closeIdx + 2),
      })
      pos = closeIdx + 2
      continue
    }

    // Closing tag </name>
    if (normalized.startsWith('</', pos)) {
      const nameRead = readXmlName(normalized, pos + 2)
      if (!nameRead) {
        return makeXmlError(offsets, pos, 'Invalid closing tag name')
      }
      let p = nameRead.end
      while (p < len && isWhitespace(normalized[p])) p++
      if (p >= len || normalized[p] !== '>') {
        return makeXmlError(offsets, p, `Expected ">" to close </${nameRead.name}>`)
      }
      if (stack.length === 0) {
        return makeXmlError(offsets, pos, `Unexpected closing tag </${nameRead.name}> with no matching opening tag`)
      }
      const top = stack.pop()!
      if (top.node.tagName !== nameRead.name) {
        return makeXmlError(
          offsets,
          pos,
          `Mismatched closing tag </${nameRead.name}>; expected </${top.node.tagName}> (opened at line ${top.line})`
        )
      }
      pos = p + 1
      continue
    }

    // Opening or self-closing tag <name ...>
    const tagStart = pos
    const nameRead = readXmlName(normalized, pos + 1)
    if (!nameRead) {
      return makeXmlError(offsets, pos, 'Invalid or missing XML tag name after "<"')
    }
    const tagName = nameRead.name
    let p = nameRead.end
    const parsedAttrs: ParsedAttr[] = []
    const seenAttrNames = new Set<string>()
    let selfClosing = false

    while (p < len) {
      const wsStart = p
      while (p < len && isWhitespace(normalized[p])) p++

      if (p >= len) {
        return makeXmlError(offsets, tagStart, `Unclosed tag <${tagName}>`)
      }

      if (normalized[p] === '>') {
        p++
        break
      }

      if (normalized.startsWith('/>', p)) {
        selfClosing = true
        p += 2
        break
      }

      if (p === wsStart) {
        return makeXmlError(offsets, p, `Unexpected character "${normalized[p]}" in tag <${tagName}>`)
      }

      const attrRead = readXmlName(normalized, p)
      if (!attrRead) {
        return makeXmlError(offsets, p, `Invalid attribute name in tag <${tagName}>`)
      }
      const attrName = attrRead.name
      if (seenAttrNames.has(attrName)) {
        return makeXmlError(offsets, p, `Duplicate attribute "${attrName}" on <${tagName}>`)
      }
      seenAttrNames.add(attrName)
      p = attrRead.end

      while (p < len && isWhitespace(normalized[p])) p++
      if (p >= len || normalized[p] !== '=') {
        return makeXmlError(offsets, p, `Expected "=" after attribute "${attrName}" on <${tagName}>`)
      }
      p++
      while (p < len && isWhitespace(normalized[p])) p++

      if (p >= len || (normalized[p] !== '"' && normalized[p] !== "'")) {
        return makeXmlError(offsets, p, `Attribute "${attrName}" value must be quoted`)
      }
      const quote = normalized[p] as '"' | "'"
      p++
      const valStart = p
      while (p < len && normalized[p] !== quote) {
        if (normalized[p] === '<') {
          return makeXmlError(offsets, p, `Unescaped "<" inside attribute "${attrName}" value`)
        }
        p++
      }
      if (p >= len) {
        return makeXmlError(offsets, valStart - 1, `Unclosed quote for attribute "${attrName}"`)
      }
      const attrValue = normalized.slice(valStart, p)
      p++
      parsedAttrs.push({ name: attrName, quote, value: attrValue })
    }

    if (p > len || normalized[p - 1] !== '>') {
      return makeXmlError(offsets, tagStart, `Unclosed tag <${tagName}>`)
    }

    const { line, column } = getLineCol(offsets, tagStart)
    const elemNode: Extract<SvgAstNode, { kind: 'element' }> = {
      kind: 'element',
      tagName,
      attrs: parsedAttrs,
      children: [],
      selfClosing,
    }

    if (stack.length === 0) {
      rootCount++
      if (rootCount > 1) {
        return {
          ok: false,
          code: 'MULTIPLE_ROOTS',
          line,
          column,
          message: `Line ${line}, Col ${column}: Multiple root elements found (<${tagName}>)`,
          detail: tagName,
        }
      }
      if (localTagName(tagName) !== 'svg') {
        return {
          ok: false,
          code: 'NOT_SVG_ROOT',
          line,
          column,
          message: `Line ${line}, Col ${column}: Root element must be <svg>, found <${tagName}>`,
          detail: tagName,
        }
      }
      root = elemNode
    } else {
      appendNode(elemNode)
    }

    if (!selfClosing) {
      stack.push({ node: elemNode, line, column })
    }

    pos = p
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1]
    return {
      ok: false,
      code: 'INVALID_XML',
      line: unclosed.line,
      column: unclosed.column,
      message: `Line ${unclosed.line}, Col ${unclosed.column}: Unclosed tag <${unclosed.node.tagName}>`,
      detail: unclosed.node.tagName,
    }
  }

  if (rootCount === 0 || !root) {
    return {
      ok: false,
      code: 'NO_ROOT_ELEMENT',
      line: 1,
      column: 1,
      message: 'Line 1, Col 1: No root <svg> element found',
    }
  }

  return { ok: true, root, leadingNodes }
}

function decodeHtmlEntitiesForSecurity(val: string): string {
  return val
    .replace(/&#x([0-9a-fA-F]+);?/g, (_, hex) => {
      const cp = parseInt(hex, 16)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const cp = parseInt(dec, 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ''
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
}

function hasDangerousScheme(value: string): boolean {
  const decoded = decodeHtmlEntitiesForSecurity(value)
  const compact = decoded.replace(/[\u0000-\u0020]+/g, '').toLowerCase()
  return (
    compact.startsWith('javascript:') ||
    compact.startsWith('vbscript:') ||
    compact.startsWith('data:text/html')
  )
}

function sanitizeStyleValue(value: string): { clean: string; stripped: number } {
  const decoded = decodeHtmlEntitiesForSecurity(value)
  const dangerousPattern = /(?:javascript\s*:|vbscript\s*:|expression\s*\(|data\s*:\s*text\/html)/i
  if (!dangerousPattern.test(decoded)) {
    return { clean: value, stripped: 0 }
  }
  const declarations = value.split(';')
  const kept: string[] = []
  let stripped = 0
  for (const decl of declarations) {
    const trimmed = decl.trim()
    if (!trimmed) continue
    if (dangerousPattern.test(decodeHtmlEntitiesForSecurity(trimmed))) {
      stripped++
    } else {
      kept.push(trimmed)
    }
  }
  return { clean: kept.join('; '), stripped }
}

function sanitizeStyleBlock(cssText: string): { clean: string; stripped: number } {
  let stripped = 0
  const clean = cssText
    .replace(/url\s*\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi, (full, _q, inner: string) => {
      if (hasDangerousScheme(inner)) {
        stripped++
        return 'url(about:blank)'
      }
      return full
    })
    .replace(/expression\s*\([^)]*\)/gi, () => {
      stripped++
      return 'none'
    })
  return { clean, stripped }
}

const URL_ATTR_NAMES = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'data', 'poster'])

const ANIMATION_TAG_NAMES = new Set(['animate', 'set', 'animatetransform', 'animatemotion', 'animatecolor'])

const TEXT_PRESERVE_TAGS = new Set(['text', 'tspan', 'textpath', 'pre', 'title', 'desc'])

const NUMERIC_LIST_ATTRS = new Set([
  'viewbox',
  'points',
  'stroke-dasharray',
  'transform',
  'gradienttransform',
  'patterntransform',
  'd',
])

const NUMERIC_VALUE_ATTRS = new Set([
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'width',
  'height',
  'dx',
  'dy',
  'fx',
  'fy',
  'stroke-width',
  'stroke-miterlimit',
  'stroke-dashoffset',
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'stop-opacity',
  'offset',
  'font-size',
  'letter-spacing',
  'word-spacing',
  'stddeviation',
])

const INHERITED_PRESENTATION_ATTRS = new Set([
  'fill',
  'fill-opacity',
  'fill-rule',
  'clip-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'opacity',
  'display',
  'visibility',
  'overflow',
  'font-style',
  'font-weight',
  'text-anchor',
])

function isColorBlack(val: string): boolean {
  const c = val.trim().toLowerCase().replace(/\s+/g, '')
  return c === 'black' || c === '#000' || c === '#000000' || c === 'rgb(0,0,0)'
}

function isDefaultPresentationAttr(
  tagLocal: string,
  attrNameLower: string,
  attrValue: string,
  inherited: ReadonlyMap<string, string>
): boolean {
  const trimmed = attrValue.trim()
  const lower = trimmed.toLowerCase()

  // Do not remove presentation default if an ancestor explicitly set this attribute to something non-default
  const parentVal = inherited.get(attrNameLower)
  if (parentVal !== undefined) {
    return false
  }

  switch (attrNameLower) {
    case 'fill':
      return isColorBlack(trimmed)
    case 'fill-opacity':
    case 'stroke-opacity':
    case 'opacity':
      return Number(trimmed) === 1
    case 'fill-rule':
    case 'clip-rule':
      return lower === 'nonzero'
    case 'stroke':
      return lower === 'none'
    case 'stroke-width':
      return lower === '1' || lower === '1px'
    case 'stroke-linecap':
      return lower === 'butt'
    case 'stroke-linejoin':
      return lower === 'miter'
    case 'stroke-miterlimit':
      return Number(trimmed) === 4
    case 'stroke-dasharray':
      return lower === 'none'
    case 'stroke-dashoffset':
      return lower === '0' || lower === '0px'
    case 'display':
      return lower === 'inline'
    case 'visibility':
    case 'overflow':
      return lower === 'visible'
    case 'font-style':
    case 'font-weight':
      return lower === 'normal'
    case 'text-anchor':
      return lower === 'start'
    case 'stop-color':
      return tagLocal === 'stop' && isColorBlack(trimmed)
    case 'stop-opacity':
      return tagLocal === 'stop' && Number(trimmed) === 1
    default:
      return false
  }
}

function isDefaultElementAttr(tagLocal: string, attrNameLower: string, attrValue: string): boolean {
  const lower = attrValue.trim().toLowerCase()
  if (attrNameLower === 'xml:space') return lower === 'default'
  if (tagLocal === 'svg') {
    if (attrNameLower === 'x' || attrNameLower === 'y') return lower === '0' || lower === '0px'
    if (attrNameLower === 'version') return lower === '1.1'
    if (attrNameLower === 'baseprofile') return lower === 'full'
    if (attrNameLower === 'preserveaspectratio') return attrValue.trim().replace(/\s+/g, ' ') === 'xMidYMid meet'
    if (attrNameLower === 'zoomandpan') return lower === 'magnify'
  }
  if (tagLocal === 'rect' || tagLocal === 'use' || tagLocal === 'image') {
    if (attrNameLower === 'x' || attrNameLower === 'y') return lower === '0' || lower === '0px'
  }
  if (tagLocal === 'lineargradient' || tagLocal === 'radialgradient') {
    if (attrNameLower === 'gradientunits') return attrValue.trim() === 'objectBoundingBox'
    if (attrNameLower === 'spreadmethod') return lower === 'pad'
  }
  if (tagLocal === 'pattern' && attrNameLower === 'patternunits') {
    return attrValue.trim() === 'objectBoundingBox'
  }
  if (tagLocal === 'mask' && attrNameLower === 'maskunits') {
    return attrValue.trim() === 'objectBoundingBox'
  }
  if (tagLocal === 'clippath' && attrNameLower === 'clippathunits') {
    return attrValue.trim() === 'userSpaceOnUse'
  }
  return false
}

function formatNumberToken(raw: string, precision: SvgPrecision): { value: string; changed: boolean } {
  const n = Number(raw)
  if (!Number.isFinite(n)) {
    return { value: raw, changed: false }
  }
  const factor = 10 ** precision
  let rounded = Math.round(n * factor) / factor
  if (Object.is(rounded, -0) || rounded === 0) {
    rounded = 0
  }
  let formatted = rounded.toFixed(precision)
  if (precision > 0) {
    formatted = formatted.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '')
  }
  return { value: formatted, changed: formatted !== raw }
}

function roundNumbersInText(text: string, precision: SvgPrecision): { value: string; count: number } {
  let count = 0
  // Match numeric literals not attached to identifiers/hex colors (supports leading signs and unit suffixes like px/%)
  const value = text.replace(
    /(^|[\s,(])([+-]?(?:\d+\.\d+|\d+\.|\.\d+|\d+)(?:[eE][+-]?\d+)?)/g,
    (full, prefix: string, numStr: string) => {
      if (!/[.eE]/.test(numStr) && numStr !== '-0') {
        return full
      }
      const res = formatNumberToken(numStr, precision)
      if (res.changed) count++
      return `${prefix}${res.value}`
    }
  )
  return { value, count }
}

function processPathData(
  d: string,
  opts: { roundNumbers: boolean; precision: SvgPrecision; compressPaths: boolean; collapseWhitespace: boolean }
): { value: string; roundedCount: number; compressed: boolean; wsCollapsed: boolean } {
  const tokenRe = /([MmZzLlHhVvCcSsQqTtAa])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g
  const tokens: Array<{ type: 'cmd' | 'num'; val: string }> = []
  let roundedCount = 0
  let m: RegExpExecArray | null
  while ((m = tokenRe.exec(d)) !== null) {
    if (m[1]) {
      tokens.push({ type: 'cmd', val: m[1] })
    } else if (m[2]) {
      let numVal = m[2]
      if (opts.roundNumbers && (/[.eE]/.test(numVal) || numVal === '-0')) {
        const res = formatNumberToken(numVal, opts.precision)
        if (res.changed) roundedCount++
        numVal = res.value
      }
      tokens.push({ type: 'num', val: numVal })
    }
  }

  if (tokens.length === 0) {
    const trimmed = opts.collapseWhitespace || opts.compressPaths ? d.trim() : d
    return {
      value: trimmed,
      roundedCount: 0,
      compressed: opts.compressPaths && trimmed.length < d.length,
      wsCollapsed: opts.collapseWhitespace && trimmed !== d,
    }
  }

  if (opts.compressPaths) {
    let out = ''
    let prevType: 'cmd' | 'num' | null = null
    let prevVal = ''
    for (const tok of tokens) {
      if (tok.type === 'cmd') {
        out += tok.val
      } else {
        if (prevType === 'num') {
          const startsWithMinus = tok.val.startsWith('-')
          const startsWithDotAfterDot = tok.val.startsWith('.') && prevVal.includes('.')
          if (!startsWithMinus && !startsWithDotAfterDot) {
            out += ' '
          }
        }
        out += tok.val
      }
      prevType = tok.type
      prevVal = tok.val
    }
    return {
      value: out,
      roundedCount,
      compressed: out.length < d.length,
      wsCollapsed: false,
    }
  }

  // Non-aggressive: round numbers cleanly, and collapse whitespace if requested
  if (opts.collapseWhitespace) {
    let out = ''
    for (let i = 0; i < tokens.length; i++) {
      if (i > 0) out += ' '
      out += tokens[i].val
    }
    return {
      value: out,
      roundedCount,
      compressed: false,
      wsCollapsed: out !== d,
    }
  }

  // Preserve original spacing/commas while replacing only rounded numbers
  if (!opts.roundNumbers) {
    return { value: d, roundedCount: 0, compressed: false, wsCollapsed: false }
  }
  let idx = 0
  let rebuilt = ''
  let lastEnd = 0
  const replaceRe = /([MmZzLlHhVvCcSsQqTtAa])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g
  let rm: RegExpExecArray | null
  while ((rm = replaceRe.exec(d)) !== null) {
    rebuilt += d.slice(lastEnd, rm.index)
    rebuilt += tokens[idx]?.val ?? rm[0]
    lastEnd = rm.index + rm[0].length
    idx++
  }
  rebuilt += d.slice(lastEnd)
  return { value: rebuilt, roundedCount, compressed: false, wsCollapsed: false }
}

function collectRefsFromString(text: string, targetSet: Set<string>): void {
  const urlRe = /url\(\s*['"]?#([^)'"\s]+)['"]?\s*\)/gi
  let m: RegExpExecArray | null
  while ((m = urlRe.exec(text)) !== null) {
    if (m[1]) targetSet.add(m[1])
  }
}

function collectReferencesInNode(
  node: SvgAstNode,
  refs: Set<string>,
  skipDefs: boolean
): void {
  if (node.kind === 'text' || node.kind === 'cdata') {
    collectRefsFromString(node.kind === 'text' ? node.text : node.content, refs)
    return
  }
  if (node.kind !== 'element') return

  const local = localTagName(node.tagName).toLowerCase()
  if (skipDefs && local === 'defs') return

  for (const attr of node.attrs) {
    const nameLower = attr.name.toLowerCase()
    const val = attr.value.trim()
    if (!val) continue
    collectRefsFromString(val, refs)
    if ((nameLower === 'href' || nameLower === 'xlink:href') && val.startsWith('#')) {
      const id = val.slice(1).trim()
      if (id) refs.add(id)
    }
    if (nameLower === 'begin' || nameLower === 'end') {
      const dotMatch = val.match(/([A-Za-z_][\w:-]*)\./g)
      if (dotMatch) {
        for (const dm of dotMatch) refs.add(dm.slice(0, -1))
      }
    }
  }

  for (const child of node.children) {
    collectReferencesInNode(child, refs, skipDefs)
  }
}

function collectIdsInSubtree(node: SvgAstNode, ids: Set<string>): void {
  if (node.kind !== 'element') return
  for (const attr of node.attrs) {
    if (attr.name === 'id' && attr.value.trim()) {
      ids.add(attr.value.trim())
    }
  }
  for (const child of node.children) {
    collectIdsInSubtree(child, ids)
  }
}

function pruneUnusedDefs(root: Extract<SvgAstNode, { kind: 'element' }>, stats: SvgOptimizeStats): void {
  const referencedIds = new Set<string>()
  collectReferencesInNode(root, referencedIds, true)

  // Collect all <defs> element nodes in the document
  const defsNodes: Array<Extract<SvgAstNode, { kind: 'element' }>> = []
  const findDefs = (node: SvgAstNode) => {
    if (node.kind !== 'element') return
    if (localTagName(node.tagName).toLowerCase() === 'defs') {
      defsNodes.push(node)
    } else {
      for (const child of node.children) findDefs(child)
    }
  }
  findDefs(root)
  if (defsNodes.length === 0) return

  // Transitive closure of references inside <defs>
  let changed = true
  while (changed) {
    changed = false
    for (const defs of defsNodes) {
      for (const child of defs.children) {
        if (child.kind !== 'element') continue
        const childLocal = localTagName(child.tagName).toLowerCase()
        if (childLocal === 'style') {
          const beforeSize = referencedIds.size
          collectReferencesInNode(child, referencedIds, false)
          if (referencedIds.size > beforeSize) changed = true
          continue
        }
        const subtreeIds = new Set<string>()
        collectIdsInSubtree(child, subtreeIds)
        const isReferenced = [...subtreeIds].some(id => referencedIds.has(id))
        if (isReferenced) {
          const beforeSize = referencedIds.size
          collectReferencesInNode(child, referencedIds, false)
          if (referencedIds.size > beforeSize) changed = true
        }
      }
    }
  }

  // Filter unreferenced children inside each <defs>
  for (const defs of defsNodes) {
    const keptChildren: SvgAstNode[] = []
    for (const child of defs.children) {
      if (child.kind !== 'element') {
        keptChildren.push(child)
        continue
      }
      const childLocal = localTagName(child.tagName).toLowerCase()
      if (childLocal === 'style') {
        keptChildren.push(child)
        continue
      }
      const subtreeIds = new Set<string>()
      collectIdsInSubtree(child, subtreeIds)
      const isReferenced = [...subtreeIds].some(id => referencedIds.has(id))
      if (isReferenced) {
        keptChildren.push(child)
      } else {
        stats.removedUnusedDefs++
      }
    }
    defs.children = keptChildren
  }
}

function collapseAttributeWhitespace(nameLower: string, value: string): { value: string; changed: boolean } {
  const collapsed = value.replace(/\s+/g, ' ').trim()
  let next = collapsed
  if (nameLower === 'style') {
    next = collapsed
      .replace(/\s*;\s*/g, ';')
      .replace(/\s*:\s*/g, ':')
      .replace(/;+$/, '')
  } else if (nameLower === 'viewbox' || nameLower === 'points') {
    next = collapsed.replace(/\s*,\s*/g, ' ')
  }
  return { value: next, changed: next !== value }
}

function collapseCssWhitespace(css: string): { value: string; changed: boolean } {
  const cleaned = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
  return { value: cleaned, changed: cleaned !== css }
}

function serializeNode(node: SvgAstNode, collapseWs: boolean): string {
  switch (node.kind) {
    case 'comment':
      return `<!--${node.content}-->`
    case 'cdata':
      return `<![CDATA[${node.content}]]>`
    case 'pi':
      return node.raw
    case 'text':
      return node.text
    case 'element': {
      const attrsStr =
        node.attrs.length > 0
          ? ' ' + node.attrs.map(a => `${a.name}=${a.quote}${a.value}${a.quote}`).join(' ')
          : ''
      if (node.children.length === 0) {
        return `<${node.tagName}${attrsStr}${collapseWs ? '/>' : ' />'}`
      }
      const inner = node.children.map(c => serializeNode(c, collapseWs)).join('')
      return `<${node.tagName}${attrsStr}>${inner}</${node.tagName}>`
    }
  }
}

/**
 * 解析、校验、安全清理并优化压缩 SVG 字符串。
 */
export function optimizeSvg(input: string, options?: SvgOptimizeOptions): SvgOptimizeResult {
  const parsed = parseSvgAst(input)
  if (!parsed.ok) {
    return parsed as SvgOptimizeError
  }

  const opts = resolveOptimizeOptions(options)
  const stats: SvgOptimizeStats = {
    removedComments: 0,
    collapsedWhitespace: 0,
    removedEmptyAttrs: 0,
    removedDefaultAttrs: 0,
    roundedNumbers: 0,
    removedMetadata: 0,
    removedUnusedDefs: 0,
    compressedPaths: 0,
    strippedScripts: 0,
    strippedEventAttrs: 0,
    strippedJsUrls: 0,
  }

  let elementCount = 0

  // Handle leading nodes (comments / PIs before <svg>)
  const keptLeading: SvgAstNode[] = []
  for (const node of parsed.leadingNodes) {
    if (node.kind === 'comment') {
      if (opts.removeComments) {
        stats.removedComments++
        continue
      }
      keptLeading.push(node)
    } else if (node.kind === 'pi') {
      if (opts.collapseWhitespace && node.target.toLowerCase() === 'xml') {
        stats.collapsedWhitespace++
        continue
      }
      keptLeading.push(node)
    }
  }

  // Pass 1: Security sanitization + structural pruning (comments, metadata, scripts)
  const sanitizeAndPrune = (
    node: Extract<SvgAstNode, { kind: 'element' }>,
    insideStyle: boolean,
    preserveWhitespace: boolean
  ): boolean => {
    const tagLocal = localTagName(node.tagName).toLowerCase()
    if (tagLocal === 'script') {
      stats.strippedScripts++
      return false
    }
    if (opts.removeMetadata && tagLocal === 'metadata') {
      stats.removedMetadata++
      return false
    }

    const isStyleElem = insideStyle || tagLocal === 'style'
    const isPreserveWs = preserveWhitespace || TEXT_PRESERVE_TAGS.has(tagLocal)

    // Security sanitize attributes
    const attrMapLower = new Map(node.attrs.map(a => [a.name.toLowerCase(), a.value]))
    const animatedAttrName = attrMapLower.get('attributename')?.trim().toLowerCase() ?? ''
    const isAnimDangerousTarget =
      ANIMATION_TAG_NAMES.has(tagLocal) &&
      (URL_ATTR_NAMES.has(animatedAttrName) || /^on[a-z0-9_-]*$/i.test(animatedAttrName))

    const cleanAttrs: ParsedAttr[] = []
    for (const attr of node.attrs) {
      const nameLower = attr.name.toLowerCase()
      if (/^on[a-z0-9_-]*$/i.test(attr.name)) {
        stats.strippedEventAttrs++
        continue
      }
      if (URL_ATTR_NAMES.has(nameLower) && hasDangerousScheme(attr.value)) {
        stats.strippedJsUrls++
        continue
      }
      if (
        isAnimDangerousTarget &&
        (nameLower === 'to' || nameLower === 'from' || nameLower === 'values' || nameLower === 'by')
      ) {
        if (/^on[a-z0-9_-]*$/i.test(animatedAttrName) || hasDangerousScheme(attr.value)) {
          stats.strippedJsUrls++
          continue
        }
      }
      if (nameLower === 'style') {
        const { clean, stripped } = sanitizeStyleValue(attr.value)
        if (stripped > 0) {
          stats.strippedJsUrls += stripped
          if (!clean) continue
          cleanAttrs.push({ ...attr, value: clean })
          continue
        }
      }
      cleanAttrs.push(attr)
    }
    node.attrs = cleanAttrs

    const keptChildren: SvgAstNode[] = []
    for (const child of node.children) {
      if (child.kind === 'comment') {
        if (opts.removeComments) {
          stats.removedComments++
          continue
        }
        keptChildren.push(child)
      } else if (child.kind === 'pi') {
        if (opts.collapseWhitespace && child.target.toLowerCase() === 'xml') {
          stats.collapsedWhitespace++
          continue
        }
        keptChildren.push(child)
      } else if (child.kind === 'text') {
        if (isStyleElem) {
          const { clean, stripped } = sanitizeStyleBlock(child.text)
          stats.strippedJsUrls += stripped
          child.text = clean
          if (opts.collapseWhitespace) {
            const collapsed = collapseCssWhitespace(child.text)
            if (collapsed.changed) stats.collapsedWhitespace++
            child.text = collapsed.value
          }
          if (child.text.length > 0) keptChildren.push(child)
        } else if (!isPreserveWs && opts.collapseWhitespace) {
          if (!child.text.trim()) {
            if (child.text.length > 0) stats.collapsedWhitespace++
            continue
          }
          const collapsed = child.text.replace(/\s+/g, ' ').trim()
          if (collapsed !== child.text) stats.collapsedWhitespace++
          child.text = collapsed
          keptChildren.push(child)
        } else {
          keptChildren.push(child)
        }
      } else if (child.kind === 'cdata') {
        if (isStyleElem) {
          const { clean, stripped } = sanitizeStyleBlock(child.content)
          stats.strippedJsUrls += stripped
          child.content = clean
        }
        keptChildren.push(child)
      } else if (child.kind === 'element') {
        if (sanitizeAndPrune(child, isStyleElem, isPreserveWs)) {
          keptChildren.push(child)
        }
      }
    }
    node.children = keptChildren
    return true
  }

  sanitizeAndPrune(parsed.root, false, false)

  // Pass 2: Prune unreferenced elements inside <defs> (aggressive mode)
  if (opts.removeUnusedDefs) {
    pruneUnusedDefs(parsed.root, stats)
    // Remove empty <defs> containers
    const removeEmptyDefs = (node: Extract<SvgAstNode, { kind: 'element' }>) => {
      const next: SvgAstNode[] = []
      for (const child of node.children) {
        if (child.kind !== 'element') {
          next.push(child)
          continue
        }
        removeEmptyDefs(child)
        if (localTagName(child.tagName).toLowerCase() === 'defs' && child.children.length === 0) {
          continue
        }
        next.push(child)
      }
      node.children = next
    }
    removeEmptyDefs(parsed.root)
  }

  // Pass 3: Attribute optimization (empty attrs, number rounding, path compression, default attrs, whitespace)
  const optimizeAttributes = (
    node: Extract<SvgAstNode, { kind: 'element' }>,
    inherited: Map<string, string>
  ) => {
    elementCount++
    const tagLocal = localTagName(node.tagName).toLowerCase()

    const optimizedAttrs: ParsedAttr[] = []
    for (const attr of node.attrs) {
      const nameLower = attr.name.toLowerCase()
      let val = attr.value

      // 1. Remove empty attributes
      if (opts.removeEmptyAttrs && val.trim() === '' && nameLower !== 'd') {
        stats.removedEmptyAttrs++
        continue
      }

      // 2 & 3. Handle path `d` rounding & compression, or numeric attribute rounding
      if (tagLocal === 'path' && nameLower === 'd') {
        const pathRes = processPathData(val, opts)
        if (pathRes.roundedCount > 0) {
          stats.roundedNumbers += pathRes.roundedCount
        }
        if (pathRes.compressed) {
          stats.compressedPaths++
        }
        if (pathRes.wsCollapsed) {
          stats.collapsedWhitespace++
        }
        val = pathRes.value
      } else {
        if (opts.roundNumbers && (NUMERIC_LIST_ATTRS.has(nameLower) || NUMERIC_VALUE_ATTRS.has(nameLower))) {
          const rounded = roundNumbersInText(val, opts.precision)
          if (rounded.count > 0) {
            stats.roundedNumbers += rounded.count
            val = rounded.value
          }
        }

        // 4. Collapse whitespace inside attribute values
        if (opts.collapseWhitespace) {
          const collapsed = collapseAttributeWhitespace(nameLower, val)
          if (collapsed.changed) {
            stats.collapsedWhitespace++
            val = collapsed.value
          }
        }
      }

      // Re-check empty after style/whitespace cleanup
      if (opts.removeEmptyAttrs && val.trim() === '' && nameLower !== 'd') {
        stats.removedEmptyAttrs++
        continue
      }

      // 5. Remove default attribute values
      if (
        opts.removeDefaultAttrs &&
        (isDefaultPresentationAttr(tagLocal, nameLower, val, inherited) ||
          isDefaultElementAttr(tagLocal, nameLower, val))
      ) {
        stats.removedDefaultAttrs++
        continue
      }

      optimizedAttrs.push({ ...attr, value: val })
    }

    node.attrs = optimizedAttrs

    // Track remaining non-default presentation attributes for children
    const nextInherited = new Map(inherited)
    for (const attr of optimizedAttrs) {
      const nameLower = attr.name.toLowerCase()
      if (INHERITED_PRESENTATION_ATTRS.has(nameLower) && attr.value.trim()) {
        nextInherited.set(nameLower, attr.value.trim())
      }
    }

    for (const child of node.children) {
      if (child.kind === 'element') {
        optimizeAttributes(child, nextInherited)
      }
    }
  }

  optimizeAttributes(parsed.root, new Map())

  const leadingStr = keptLeading
    .map(n => serializeNode(n, opts.collapseWhitespace))
    .join(opts.collapseWhitespace ? '' : '\n')
  const rootStr = serializeNode(parsed.root, opts.collapseWhitespace)
  const optimizedSvg =
    leadingStr.length > 0
      ? `${leadingStr}${opts.collapseWhitespace ? '' : '\n'}${rootStr}`
      : rootStr

  const encoder = new TextEncoder()
  const originalBytes = encoder.encode(input).length
  const optimizedBytes = encoder.encode(optimizedSvg).length
  const savedBytes = originalBytes - optimizedBytes
  const compressionRatio =
    originalBytes > 0 ? Math.round((savedBytes / originalBytes) * 10000) / 100 : 0

  return {
    ok: true,
    optimizedSvg,
    originalBytes,
    optimizedBytes,
    savedBytes,
    compressionRatio,
    elementCount,
    stats,
  }
}
