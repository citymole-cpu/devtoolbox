export type SvgBgMode = 'checkerboard' | 'white' | 'black'
export type SvgExportScale = 1 | 2 | 4

export interface SvgViewBox {
  minX: number
  minY: number
  width: number
  height: number
  raw: string
}

export interface SvgDimension {
  raw: string
  numeric: number | null
  unit: string
  pxValue: number | null
}

export interface SvgSecurityStats {
  strippedScripts: number
  strippedEventAttrs: number
  strippedJsUrls: number
}

export type SvgValidationErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_XML'
  | 'NOT_SVG_ROOT'
  | 'MULTIPLE_ROOTS'
  | 'NO_ROOT_ELEMENT'

export interface SvgParseError {
  ok: false
  code: SvgValidationErrorCode
  line: number
  column: number
  message: string
  detail?: string
}

export interface SvgParseSuccess {
  ok: true
  rawSvg: string
  sanitizedSvg: string
  viewBox: SvgViewBox | null
  widthAttr: SvgDimension | null
  heightAttr: SvgDimension | null
  resolvedWidth: number
  resolvedHeight: number
  dimensionSource: 'attributes' | 'viewBox' | 'mixed' | 'default'
  elementCount: number
  byteSize: number
  security: SvgSecurityStats
}

export type SvgParseResult = SvgParseSuccess | SvgParseError

export interface SvgExampleTemplate {
  id: 'simple-icon' | 'complex-illustration'
  code: string
}

export const SVG_ZOOM_MIN = 25
export const SVG_ZOOM_MAX = 400
export const SVG_ZOOM_PRESETS: readonly number[] = [25, 50, 100, 150, 200, 400]
export const SVG_EXPORT_SCALES: readonly SvgExportScale[] = [1, 2, 4]

export const SVG_EXAMPLES: readonly SvgExampleTemplate[] = [
  {
    id: 'simple-icon',
    code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none">
  <defs>
    <linearGradient id="icon-bg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#06B6D4" />
    </linearGradient>
    <linearGradient id="icon-bolt" x1="22" y1="14" x2="42" y2="50" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FEF08A" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#icon-bg)" />
  <rect x="6" y="6" width="52" height="52" rx="14" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="1.5" />
  <path d="M35 14L19 34H31L28 50L45 29H33L35 14Z" fill="url(#icon-bolt)" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round" />
</svg>`,
  },
  {
    id: 'complex-illustration',
    code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500" fill="none">
  <defs>
    <linearGradient id="sky-grad" x1="0" y1="0" x2="0" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="55%" stop-color="#1E1B4B" />
      <stop offset="100%" stop-color="#312E81" />
    </linearGradient>
    <radialGradient id="moon-glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(610 120) scale(130)">
      <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#FDE68A" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="mountain-back" x1="400" y1="220" x2="400" y2="440" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4338CA" />
      <stop offset="100%" stop-color="#1E1B4B" />
    </linearGradient>
    <linearGradient id="mountain-front" x1="400" y1="270" x2="400" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#312E81" />
      <stop offset="100%" stop-color="#090D1F" />
    </linearGradient>
    <linearGradient id="lake-grad" x1="400" y1="395" x2="400" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1E293B" />
      <stop offset="100%" stop-color="#0F172A" />
    </linearGradient>
    <linearGradient id="rocket-body" x1="250" y1="120" x2="290" y2="210" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F8FAFC" />
      <stop offset="100%" stop-color="#CBD5E1" />
    </linearGradient>
    <linearGradient id="flame-grad" x1="270" y1="215" x2="270" y2="275" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FEF08A" />
      <stop offset="50%" stop-color="#F97316" />
      <stop offset="100%" stop-color="#EF4444" stop-opacity="0" />
    </linearGradient>
  </defs>

  <!-- Night Sky -->
  <rect width="800" height="500" fill="url(#sky-grad)" />

  <!-- Stars -->
  <g fill="#E2E8F0">
    <circle cx="84" cy="72" r="1.8" opacity="0.9" />
    <circle cx="145" cy="128" r="1.2" opacity="0.6" />
    <circle cx="210" cy="60" r="2" opacity="0.85" />
    <circle cx="320" cy="95" r="1.4" opacity="0.7" />
    <circle cx="415" cy="52" r="2.2" opacity="0.95" />
    <circle cx="490" cy="115" r="1.3" opacity="0.65" />
    <circle cx="710" cy="68" r="1.8" opacity="0.8" />
    <circle cx="745" cy="155" r="1.4" opacity="0.65" />
    <circle cx="105" cy="215" r="1.2" opacity="0.55" />
    <circle cx="368" cy="175" r="1.5" opacity="0.75" />
  </g>

  <!-- Moon & Glow -->
  <circle cx="610" cy="120" r="130" fill="url(#moon-glow)" />
  <circle cx="610" cy="120" r="42" fill="#FEF3C7" />
  <circle cx="595" cy="110" r="7" fill="#FDE68A" opacity="0.6" />
  <circle cx="624" cy="134" r="5" fill="#FDE68A" opacity="0.5" />

  <!-- Orbit Ring -->
  <ellipse cx="400" cy="255" rx="340" ry="95" transform="rotate(-10 400 255)" stroke="#818CF8" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="6 8" />

  <!-- Distant Mountains -->
  <path d="M0 390 L120 265 L235 345 L370 230 L510 340 L645 245 L800 360 L800 420 L0 420 Z" fill="url(#mountain-back)" />

  <!-- Foreground Mountains -->
  <path d="M0 405 L95 320 L215 395 L325 295 L455 395 L590 305 L705 385 L800 330 L800 415 L0 415 Z" fill="url(#mountain-front)" />

  <!-- Lake & Reflection -->
  <rect x="0" y="398" width="800" height="102" fill="url(#lake-grad)" />
  <path d="M565 415 H655 M580 430 H640 M595 445 H625" stroke="#FDE68A" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round" />
  <path d="M120 428 H220 M150 446 H260 M420 436 H510" stroke="#6366F1" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" />

  <!-- Pine Trees Silhouette -->
  <g fill="#090D1F">
    <polygon points="62,398 76,352 90,398" />
    <polygon points="84,398 102,336 120,398" />
    <polygon points="112,398 125,360 138,398" />
    <polygon points="690,398 706,348 722,398" />
    <polygon points="716,398 735,332 754,398" />
  </g>

  <!-- Stylized Rocket -->
  <g transform="rotate(24 270 175)">
    <path d="M262 215 L278 215 L274 272 L270 282 L266 272 Z" fill="url(#flame-grad)" />
    <path d="M254 190 L242 212 L256 206 Z" fill="#F43F5E" />
    <path d="M286 190 L298 212 L284 206 Z" fill="#F43F5E" />
    <path d="M270 116 C284 134 288 164 285 206 L255 206 C252 164 256 134 270 116 Z" fill="url(#rocket-body)" />
    <path d="M270 116 C278 126 282 138 284 148 L256 148 C258 138 262 126 270 116 Z" fill="#F43F5E" />
    <circle cx="270" cy="170" r="9" fill="#0EA5E9" stroke="#E2E8F0" stroke-width="2.5" />
    <rect x="261" y="206" width="18" height="7" rx="2" fill="#475569" />
  </g>
</svg>`,
  },
]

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
): SvgParseError {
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

const XML_NAME_START = /[A-Za-z_:\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/
const XML_NAME_CHAR = /[A-Za-z0-9._:\-\u00B7\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u037D\u037F-\u1FFF\u200C-\u200D\u203F-\u2040\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD]/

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
  // Strip ASCII control chars & whitespace per URL spec before checking scheme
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
  // Remove CSS declarations containing dangerous URI/expression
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
  const clean = cssText.replace(
    /url\s*\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi,
    (full, _q, inner: string) => {
      if (hasDangerousScheme(inner)) {
        stripped++
        return 'url(about:blank)'
      }
      return full
    }
  ).replace(/expression\s*\([^)]*\)/gi, () => {
    stripped++
    return 'none'
  })
  return { clean, stripped }
}

const URL_ATTR_NAMES = new Set([
  'href',
  'xlink:href',
  'src',
  'action',
  'formaction',
  'data',
  'poster',
])

const ANIMATION_TAG_NAMES = new Set([
  'animate',
  'set',
  'animatetransform',
  'animatemotion',
  'animatecolor',
])

export function parseViewBox(raw?: string): SvgViewBox | null {
  if (!raw) return null
  const parts = raw
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
  if (parts.length !== 4) return null
  const nums = parts.map(Number)
  if (nums.some(n => !Number.isFinite(n))) return null
  const [minX, minY, width, height] = nums
  if (width < 0 || height < 0) return null
  return { minX, minY, width, height, raw: raw.trim() }
}

export function parseSvgLength(raw?: string): SvgDimension | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const match = trimmed.match(
    /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*(px|pt|pc|in|cm|mm|em|rem|ex|ch|vw|vh|%)?$/i
  )
  if (!match) {
    return { raw: trimmed, numeric: null, unit: '', pxValue: null }
  }
  const numeric = Number(match[1])
  if (!Number.isFinite(numeric)) {
    return { raw: trimmed, numeric: null, unit: '', pxValue: null }
  }
  const unit = (match[2] ?? '').toLowerCase()
  let pxValue: number | null = null
  switch (unit) {
    case '':
    case 'px':
      pxValue = numeric
      break
    case 'pt':
      pxValue = numeric * (96 / 72)
      break
    case 'pc':
      pxValue = numeric * 16
      break
    case 'in':
      pxValue = numeric * 96
      break
    case 'cm':
      pxValue = numeric * (96 / 2.54)
      break
    case 'mm':
      pxValue = numeric * (96 / 25.4)
      break
    default:
      pxValue = null
  }
  return {
    raw: trimmed,
    numeric,
    unit,
    pxValue: pxValue !== null ? Math.round(pxValue * 100) / 100 : null,
  }
}

function resolveDimensions(
  widthAttr: SvgDimension | null,
  heightAttr: SvgDimension | null,
  viewBox: SvgViewBox | null
): {
  resolvedWidth: number
  resolvedHeight: number
  dimensionSource: 'attributes' | 'viewBox' | 'mixed' | 'default'
} {
  const wPx = widthAttr?.pxValue && widthAttr.pxValue > 0 ? widthAttr.pxValue : null
  const hPx = heightAttr?.pxValue && heightAttr.pxValue > 0 ? heightAttr.pxValue : null
  const vbW = viewBox && viewBox.width > 0 ? viewBox.width : null
  const vbH = viewBox && viewBox.height > 0 ? viewBox.height : null

  if (wPx !== null && hPx !== null) {
    return { resolvedWidth: wPx, resolvedHeight: hPx, dimensionSource: 'attributes' }
  }
  if (wPx !== null && vbW !== null && vbH !== null) {
    return {
      resolvedWidth: wPx,
      resolvedHeight: Math.round((wPx * (vbH / vbW)) * 100) / 100,
      dimensionSource: 'mixed',
    }
  }
  if (hPx !== null && vbW !== null && vbH !== null) {
    return {
      resolvedWidth: Math.round((hPx * (vbW / vbH)) * 100) / 100,
      resolvedHeight: hPx,
      dimensionSource: 'mixed',
    }
  }
  if (vbW !== null && vbH !== null) {
    return {
      resolvedWidth: Math.round(vbW * 100) / 100,
      resolvedHeight: Math.round(vbH * 100) / 100,
      dimensionSource: 'viewBox',
    }
  }
  if (wPx !== null) {
    return { resolvedWidth: wPx, resolvedHeight: 150, dimensionSource: 'mixed' }
  }
  if (hPx !== null) {
    return { resolvedWidth: 300, resolvedHeight: hPx, dimensionSource: 'mixed' }
  }
  return { resolvedWidth: 300, resolvedHeight: 150, dimensionSource: 'default' }
}

interface ParsedAttr {
  name: string
  quote: '"' | "'"
  value: string
}

/**
 * 解析、校验并安全清理 SVG 字符串。
 * - 验证 XML 良构性，发现错误返回精确行号与列号
 * - 验证根元素为 <svg>
 * - 提取 viewBox 与宽高属性并推算实际尺寸
 * - 剥离 <script> 标签、on* 事件属性、javascript: 链接
 */
export function parseAndSanitizeSvg(input: string): SvgParseResult {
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
  const stack: Array<{ name: string; line: number; column: number }> = []
  const outputChunks: string[] = []
  const security: SvgSecurityStats = {
    strippedScripts: 0,
    strippedEventAttrs: 0,
    strippedJsUrls: 0,
  }

  let rootCount = 0
  let rootTagName = ''
  let rootAttrs: Map<string, string> | null = null
  let elementCount = 0
  let scriptDepth = 0
  let styleDepth = 0
  let usesXlink = false
  let hasXlinkNs = false
  let rootInsertNsIndex = -1

  let pos = 0
  const len = normalized.length

  while (pos < len) {
    const ltIdx = normalized.indexOf('<', pos)
    if (ltIdx === -1) {
      const tail = normalized.slice(pos)
      if (stack.length === 0 && tail.trim().length > 0) {
        const nonWsOffset = pos + tail.search(/\S/)
        return makeXmlError(offsets, nonWsOffset, 'Unexpected text outside root <svg> element')
      }
      if (scriptDepth === 0) {
        if (styleDepth > 0) {
          const { clean, stripped } = sanitizeStyleBlock(tail)
          security.strippedJsUrls += stripped
          outputChunks.push(clean)
        } else {
          outputChunks.push(tail)
        }
      }
      break
    }

    if (ltIdx > pos) {
      const textSegment = normalized.slice(pos, ltIdx)
      if (stack.length === 0 && textSegment.trim().length > 0) {
        const nonWsOffset = pos + textSegment.search(/\S/)
        return makeXmlError(offsets, nonWsOffset, 'Unexpected text outside root <svg> element')
      }
      if (scriptDepth === 0) {
        if (styleDepth > 0) {
          const { clean, stripped } = sanitizeStyleBlock(textSegment)
          security.strippedJsUrls += stripped
          outputChunks.push(clean)
        } else {
          outputChunks.push(textSegment)
        }
      }
    }

    pos = ltIdx

    // Comment <!-- ... -->
    if (normalized.startsWith('<!--', pos)) {
      const closeIdx = normalized.indexOf('-->', pos + 4)
      if (closeIdx === -1) {
        return makeXmlError(offsets, pos, 'Unclosed XML comment "<!--"')
      }
      // XML forbids "--" inside comments
      const commentBody = normalized.slice(pos + 4, closeIdx)
      if (commentBody.includes('--')) {
        return makeXmlError(offsets, pos + 4 + commentBody.indexOf('--'), 'Invalid "--" inside XML comment')
      }
      if (scriptDepth === 0) {
        outputChunks.push(normalized.slice(pos, closeIdx + 3))
      }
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
      if (scriptDepth === 0) {
        if (styleDepth > 0) {
          const inner = normalized.slice(pos + 9, closeIdx)
          const { clean, stripped } = sanitizeStyleBlock(inner)
          security.strippedJsUrls += stripped
          outputChunks.push(`<![CDATA[${clean}]]>`)
        } else {
          outputChunks.push(normalized.slice(pos, closeIdx + 3))
        }
      }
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
      // Do not forward DOCTYPE into sanitized preview SVG for safety
      pos = p
      continue
    }

    // Other <! declarations (invalid if unrecognized)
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
      if (scriptDepth === 0 && targetRead.name.toLowerCase() !== 'xml') {
        outputChunks.push(normalized.slice(pos, closeIdx + 2))
      }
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
      if (top.name !== nameRead.name) {
        return makeXmlError(
          offsets,
          pos,
          `Mismatched closing tag </${nameRead.name}>; expected </${top.name}> (opened at line ${top.line})`
        )
      }

      const local = localTagName(nameRead.name).toLowerCase()
      if (local === 'script') {
        scriptDepth = Math.max(0, scriptDepth - 1)
      } else if (scriptDepth === 0) {
        if (local === 'style') {
          styleDepth = Math.max(0, styleDepth - 1)
        }
        outputChunks.push(`</${nameRead.name}>`)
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

      // Attributes must be separated by whitespace after tag name or previous attribute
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

    if (p > len || (normalized[p - 1] !== '>')) {
      return makeXmlError(offsets, tagStart, `Unclosed tag <${tagName}>`)
    }

    const { line, column } = getLineCol(offsets, tagStart)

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
      rootTagName = tagName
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
      rootAttrs = new Map(parsedAttrs.map(a => [a.name, a.value]))
      hasXlinkNs = parsedAttrs.some(a => a.name === 'xmlns:xlink')
    }

    elementCount++

    if (!selfClosing) {
      stack.push({ name: tagName, line, column })
    }

    const local = localTagName(tagName).toLowerCase()
    if (local === 'script') {
      security.strippedScripts++
      if (!selfClosing) {
        scriptDepth++
      }
      pos = p
      continue
    }

    if (scriptDepth > 0) {
      pos = p
      continue
    }

    if (local === 'style' && !selfClosing) {
      styleDepth++
    }

    const isRootSvg = stack.length === 1 || (selfClosing && rootCount === 1 && elementCount === 1)
    const cleanAttrs: string[] = []
    let hasXmlns = false

    // Check animation target if <animate>/<set>
    const attrMapLower = new Map(parsedAttrs.map(a => [a.name.toLowerCase(), a.value]))
    const animatedAttrName = attrMapLower.get('attributename')?.trim().toLowerCase() ?? ''
    const isAnimDangerousTarget =
      ANIMATION_TAG_NAMES.has(local) &&
      (URL_ATTR_NAMES.has(animatedAttrName) || /^on[a-z0-9_-]*$/i.test(animatedAttrName))

    for (const attr of parsedAttrs) {
      const attrLower = attr.name.toLowerCase()

      if (attrLower === 'xmlns') {
        hasXmlns = true
      }
      if (attrLower.startsWith('xlink:')) {
        usesXlink = true
      }

      // 1. Strip on* event attributes
      if (/^on[a-z0-9_-]*$/i.test(attr.name)) {
        security.strippedEventAttrs++
        continue
      }

      // 2. Strip javascript: / vbscript: / data:text/html URLs
      if (URL_ATTR_NAMES.has(attrLower) && hasDangerousScheme(attr.value)) {
        security.strippedJsUrls++
        continue
      }

      // 3. Sanitize SMIL animation targeting href/on* with javascript: or event handlers
      if (
        isAnimDangerousTarget &&
        (attrLower === 'to' || attrLower === 'from' || attrLower === 'values' || attrLower === 'by')
      ) {
        if (/^on[a-z0-9_-]*$/i.test(animatedAttrName) || hasDangerousScheme(attr.value)) {
          security.strippedJsUrls++
          continue
        }
      }

      // 4. Sanitize inline style attribute
      if (attrLower === 'style') {
        const { clean, stripped } = sanitizeStyleValue(attr.value)
        if (stripped > 0) {
          security.strippedJsUrls += stripped
          if (!clean) continue
          cleanAttrs.push(`${attr.name}=${attr.quote}${clean}${attr.quote}`)
          continue
        }
      }

      cleanAttrs.push(`${attr.name}=${attr.quote}${attr.value}${attr.quote}`)
    }

    if (isRootSvg && !hasXmlns) {
      cleanAttrs.unshift('xmlns="http://www.w3.org/2000/svg"')
    }

    const attrStr = cleanAttrs.length > 0 ? ` ${cleanAttrs.join(' ')}` : ''
    if (isRootSvg) {
      outputChunks.push(`<${tagName}${attrStr}`)
      rootInsertNsIndex = outputChunks.length
      outputChunks.push(selfClosing ? ' />' : '>')
    } else {
      outputChunks.push(`<${tagName}${attrStr}${selfClosing ? ' />' : '>'}`)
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
      message: `Line ${unclosed.line}, Col ${unclosed.column}: Unclosed tag <${unclosed.name}>`,
      detail: unclosed.name,
    }
  }

  if (rootCount === 0 || !rootTagName) {
    return {
      ok: false,
      code: 'NO_ROOT_ELEMENT',
      line: 1,
      column: 1,
      message: 'Line 1, Col 1: No root <svg> element found',
    }
  }

  if (usesXlink && !hasXlinkNs && rootInsertNsIndex >= 0) {
    outputChunks.splice(rootInsertNsIndex, 0, ' xmlns:xlink="http://www.w3.org/1999/xlink"')
  }

  const sanitizedSvg = outputChunks.join('').trim()
  const viewBox = parseViewBox(rootAttrs?.get('viewBox'))
  const widthAttr = parseSvgLength(rootAttrs?.get('width'))
  const heightAttr = parseSvgLength(rootAttrs?.get('height'))
  const { resolvedWidth, resolvedHeight, dimensionSource } = resolveDimensions(
    widthAttr,
    heightAttr,
    viewBox
  )

  const encoder = new TextEncoder()
  const byteSize = encoder.encode(normalized).length

  return {
    ok: true,
    rawSvg: normalized,
    sanitizedSvg,
    viewBox,
    widthAttr,
    heightAttr,
    resolvedWidth,
    resolvedHeight,
    dimensionSource,
    elementCount,
    byteSize,
    security,
  }
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 100
  return Math.min(SVG_ZOOM_MAX, Math.max(SVG_ZOOM_MIN, Math.round(zoom)))
}

export function computeExportDimensions(
  width: number,
  height: number,
  scale: SvgExportScale
): { width: number; height: number } {
  const safeW = Number.isFinite(width) && width > 0 ? width : 300
  const safeH = Number.isFinite(height) && height > 0 ? height : 150
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  }
}

/**
 * 为 Canvas/PNG 栅格化注入显式宽高，保证 1x/2x/4x 导出按矢量高分辨率渲染。
 */
export function prepareSvgForExport(
  sanitizedSvg: string,
  targetWidth: number,
  targetHeight: number
): string {
  return sanitizedSvg.replace(/<((?:[A-Za-z_][\w-]*:)?svg)\b([^>]*?)(\/?)>/, (_full, tag, attrs: string, selfClose: string) => {
    let updated = attrs
      .replace(/\s+width\s*=\s*(?:"[^"]*"|'[^']*')/i, '')
      .replace(/\s+height\s*=\s*(?:"[^"]*"|'[^']*')/i, '')
    updated = `${updated} width="${targetWidth}" height="${targetHeight}"`
    return `<${tag}${updated}${selfClose}>`
  })
}

export async function renderSvgToPngBlob(
  sanitizedSvg: string,
  baseWidth: number,
  baseHeight: number,
  scale: SvgExportScale
): Promise<{ blob: Blob; width: number; height: number }> {
  const { width, height } = computeExportDimensions(baseWidth, baseHeight, scale)
  const exportSvg = prepareSvgForExport(sanitizedSvg, width, height)
  const svgBlob = new Blob([exportSvg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Failed to decode SVG into image'))
      image.src = url
    })

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable')
    }
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(result => {
        if (result) resolve(result)
        else reject(new Error('Failed to encode PNG blob'))
      }, 'image/png')
    })

    return { blob, width, height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function formatSvgCode(svg: string): string {
  // Lightweight readable indentation without altering text content inside tags
  const result = parseAndSanitizeSvg(svg)
  if (!result.ok) return svg
  return result.rawSvg.trim()
}
