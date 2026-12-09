export type BarcodeFormat = 'CODE128' | 'EAN13' | 'CODE39'

export type BarcodeValidationErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_CODE128_CHARS'
  | 'INVALID_EAN13_CHARS'
  | 'INVALID_EAN13_LENGTH'
  | 'INVALID_EAN13_CHECKSUM'
  | 'INVALID_CODE39_ASTERISK'
  | 'INVALID_CODE39_CHARS'
  | 'INVALID_FG_COLOR'
  | 'INVALID_BG_COLOR'
  | 'INVALID_BAR_WIDTH'
  | 'INVALID_BAR_HEIGHT'

export interface BarcodeOptions {
  format: BarcodeFormat
  text: string
  barWidth: number
  barHeight: number
  showText: boolean
  fgColor: string
  bgColor: string
}

export interface BarcodeBarRect {
  x: number
  y: number
  width: number
  height: number
}

export interface BarcodeTextSegment {
  text: string
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
}

export interface BarcodeSuccessResult {
  ok: true
  format: BarcodeFormat
  inputText: string
  displayText: string
  checkDigit: number | null
  binary: string
  moduleCount: number
  width: number
  height: number
  fontSize: number
  rects: BarcodeBarRect[]
  textSegments: BarcodeTextSegment[]
  fgColor: string
  bgColor: string
  svg: string
}

export interface BarcodeErrorResult {
  ok: false
  error: BarcodeValidationErrorCode
  expectedCheckDigit?: number
  actualCheckDigit?: number
}

export type BarcodeGenerateResult = BarcodeSuccessResult | BarcodeErrorResult

export interface BarcodeExamplePreset {
  id: 'product-ean13' | 'express-code128' | 'inventory-code39'
  format: BarcodeFormat
  text: string
}

export const BARCODE_FORMATS: readonly BarcodeFormat[] = ['CODE128', 'EAN13', 'CODE39']

export const BARCODE_EXAMPLES: readonly BarcodeExamplePreset[] = [
  { id: 'product-ean13', format: 'EAN13', text: '690123456789' },
  { id: 'express-code128', format: 'CODE128', text: 'SF1234567890123' },
  { id: 'inventory-code39', format: 'CODE39', text: 'SKU-A102-WH' },
]

// ISO/IEC 15417 Code 128 patterns (indices 0..106; index 106 is Stop without final '11')
const CODE128_PATTERNS: readonly string[] = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100',
  '10001001100', '10011001000', '10011000100', '10001100100', '11001001000',
  '11001000100', '11000100100', '10110011100', '10011011100', '10011001110',
  '10111001100', '10011101100', '10011100110', '11001110010', '11001011100',
  '11001001110', '11011100100', '11001110100', '11101101110', '11101001100',
  '11100101100', '11100100110', '11101100100', '11100110100', '11100110010',
  '11011011000', '11011000110', '11000110110', '10100011000', '10001011000',
  '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110',
  '10111011000', '10111000110', '10001110110', '11101110110', '11010001110',
  '11000101110', '11011101000', '11011100010', '11011101110', '11101011000',
  '11101000110', '11100010110', '11101101000', '11101100010', '11100011010',
  '11101111010', '11001000010', '11110001010', '10100110000', '10100001100',
  '10010110000', '10010000110', '10000101100', '10000100110', '10110010000',
  '10110000100', '10011010000', '10011000010', '10000110100', '10000110010',
  '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100',
  '10011110010', '11110100100', '11110010100', '11110010010', '11011011110',
  '11011110110', '11110110110', '10101111000', '10100011110', '10001011110',
  '10111101000', '10111100010', '11110101000', '11110100010', '10111011110',
  '10111101110', '11101011110', '11110101110', '11010000100', '11010010000',
  '11010011100', '11000111010',
]

const CODE128_SHIFT = 98
const CODE128_CODE_B = 100
const CODE128_CODE_A = 101
const CODE128_START_A = 103
const CODE128_START_B = 104
const CODE128_STOP = 106

// EAN-13 parity and L/G/R bar encodings
const EAN13_PARITY_BY_FIRST_DIGIT: readonly string[] = [
  'LLLLLL',
  'LLGLGG',
  'LLGGLG',
  'LLGGGL',
  'LGLLGG',
  'LGGLLG',
  'LGGGLL',
  'LGLGLG',
  'LGLGGL',
  'LGGLGL',
]

const EAN_L_CODES: readonly string[] = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
]

const EAN_G_CODES: readonly string[] = [
  '0100111',
  '0110011',
  '0011011',
  '0100001',
  '0011101',
  '0111001',
  '0000101',
  '0010001',
  '0001001',
  '0010111',
]

const EAN_R_CODES: readonly string[] = [
  '1110010',
  '1100110',
  '1101100',
  '1000010',
  '1011100',
  '1001110',
  '1010000',
  '1000100',
  '1001000',
  '1110100',
]

// ISO/IEC 16388 Code 39 patterns (n = narrow 1x, w = wide 3x; 5 bars + 4 interleaved spaces)
const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
}

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Compute GS1 / EAN-13 check digit from the first 12 numeric digits.
 */
export function calculateEan13CheckDigit(twelveDigits: string): number {
  if (!/^\d{12}$/.test(twelveDigits)) {
    throw new Error('EAN-13 check digit calculation requires exactly 12 digits.')
  }
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const d = twelveDigits.charCodeAt(i) - 48
    sum += i % 2 === 0 ? d : d * 3
  }
  return (10 - (sum % 10)) % 10
}

/**
 * Encode any ASCII (0-127) string into a Code 128 module bitstring.
 * Uses Code Set B for standard printable ASCII (32-126) and automatically switches/shifts
 * to Code Set A when control characters (0-31) are present.
 */
export function encodeCode128(text: string): string {
  if (!text) {
    throw new Error('Code 128 input must not be empty.')
  }
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) {
      throw new Error('Code 128 only supports ASCII characters (0-127).')
    }
  }

  let currentSet: 'A' | 'B' = text.charCodeAt(0) < 32 ? 'A' : 'B'
  const codes: number[] = [currentSet === 'A' ? CODE128_START_A : CODE128_START_B]

  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    const needsA = ch < 32
    const needsB = ch >= 96 // lowercase, `{`, `|`, `}`, `~`, DEL (127)

    if (currentSet === 'B' && needsA) {
      const nextCh = i + 1 < text.length ? text.charCodeAt(i + 1) : -1
      if (nextCh >= 0 && nextCh < 32) {
        codes.push(CODE128_CODE_A)
        currentSet = 'A'
      } else {
        codes.push(CODE128_SHIFT)
        codes.push(ch + 64)
        continue
      }
    } else if (currentSet === 'A' && needsB) {
      const nextCh = i + 1 < text.length ? text.charCodeAt(i + 1) : -1
      if (nextCh >= 96) {
        codes.push(CODE128_CODE_B)
        currentSet = 'B'
      } else {
        codes.push(CODE128_SHIFT)
        codes.push(ch - 32)
        continue
      }
    }

    if (currentSet === 'A') {
      codes.push(ch < 32 ? ch + 64 : ch - 32)
    } else {
      codes.push(ch - 32)
    }
  }

  let checksum = codes[0]
  for (let i = 1; i < codes.length; i++) {
    checksum += codes[i] * i
  }
  codes.push(checksum % 103)
  codes.push(CODE128_STOP)

  return codes.map(c => CODE128_PATTERNS[c]).join('') + '11'
}

/**
 * Encode 12- or 13-digit numeric string into EAN-13 module bitstring (95 modules).
 */
export function encodeEan13(digits12Or13: string): {
  canonicalText: string
  checkDigit: number
  binary: string
} {
  const clean = digits12Or13.trim()
  if (!/^\d+$/.test(clean) || (clean.length !== 12 && clean.length !== 13)) {
    throw new Error('EAN-13 requires 12 or 13 numeric digits.')
  }

  const base12 = clean.slice(0, 12)
  const checkDigit = calculateEan13CheckDigit(base12)
  if (clean.length === 13 && Number(clean[12]) !== checkDigit) {
    throw new Error(`Invalid EAN-13 check digit: expected ${checkDigit}, got ${clean[12]}.`)
  }

  const canonicalText = base12 + String(checkDigit)
  const firstDigit = Number(canonicalText[0])
  const parityPattern = EAN13_PARITY_BY_FIRST_DIGIT[firstDigit]

  let binary = '101' // Left guard (modules 0..2)
  for (let i = 0; i < 6; i++) {
    const digit = Number(canonicalText[i + 1])
    binary += parityPattern[i] === 'L' ? EAN_L_CODES[digit] : EAN_G_CODES[digit]
  }
  binary += '01010' // Center guard (modules 45..49)
  for (let i = 0; i < 6; i++) {
    const digit = Number(canonicalText[i + 7])
    binary += EAN_R_CODES[digit]
  }
  binary += '101' // Right guard (modules 92..94)

  return { canonicalText, checkDigit, binary }
}

/**
 * Encode uppercase alphanumeric + `- . space $ / + %` string into Code 39 bitstring.
 * Wraps with `*` start/stop delimiters and uses 3:1 wide-to-narrow module ratio.
 */
export function encodeCode39(text: string): string {
  if (!text) {
    throw new Error('Code 39 input must not be empty.')
  }
  if (text.includes('*')) {
    throw new Error('Code 39 data must not include reserved "*" delimiter.')
  }
  if (!/^[0-9A-Z\-. $/+%]+$/.test(text)) {
    throw new Error('Code 39 supports only A-Z, 0-9, space, and - . $ / + %.')
  }

  const full = `*${text}*`
  const chunks: string[] = []
  for (let idx = 0; idx < full.length; idx++) {
    const pattern = CODE39_PATTERNS[full[idx]]
    let symbolBits = ''
    for (let elem = 0; elem < pattern.length; elem++) {
      const isBar = elem % 2 === 0
      const width = pattern[elem] === 'w' ? 3 : 1
      symbolBits += (isBar ? '1' : '0').repeat(width)
    }
    chunks.push(symbolBits)
  }
  return chunks.join('0')
}

function isEanGuardModule(index: number): boolean {
  return (index >= 0 && index <= 2) || (index >= 45 && index <= 49) || (index >= 92 && index <= 94)
}

function buildBarRuns(
  binary: string,
  startX: number,
  topY: number,
  barWidth: number,
  barHeight: number,
  guardExtension: number,
  isEan13: boolean
): BarcodeBarRect[] {
  const rects: BarcodeBarRect[] = []
  let i = 0
  while (i < binary.length) {
    if (binary[i] !== '1') {
      i++
      continue
    }
    const guard = isEan13 && isEanGuardModule(i)
    let j = i + 1
    while (
      j < binary.length &&
      binary[j] === '1' &&
      (!isEan13 || isEanGuardModule(j) === guard)
    ) {
      j++
    }
    rects.push({
      x: startX + i * barWidth,
      y: topY,
      width: (j - i) * barWidth,
      height: barHeight + (guard ? guardExtension : 0),
    })
    i = j
  }
  return rects
}

export function generateBarcode(options: BarcodeOptions): BarcodeGenerateResult {
  const { format, text, barWidth, barHeight, showText, fgColor, bgColor } = options

  if (!HEX_COLOR_RE.test(fgColor.trim())) {
    return { ok: false, error: 'INVALID_FG_COLOR' }
  }
  if (!HEX_COLOR_RE.test(bgColor.trim())) {
    return { ok: false, error: 'INVALID_BG_COLOR' }
  }
  if (!Number.isFinite(barWidth) || barWidth < 1 || barWidth > 5) {
    return { ok: false, error: 'INVALID_BAR_WIDTH' }
  }
  if (!Number.isFinite(barHeight) || barHeight < 40 || barHeight > 220) {
    return { ok: false, error: 'INVALID_BAR_HEIGHT' }
  }

  let binary = ''
  let displayText = text
  let checkDigit: number | null = null

  if (format === 'CODE128') {
    if (!text) {
      return { ok: false, error: 'EMPTY_INPUT' }
    }
    for (let i = 0; i < text.length; i++) {
      if (text.charCodeAt(i) > 127) {
        return { ok: false, error: 'INVALID_CODE128_CHARS' }
      }
    }
    binary = encodeCode128(text)
    displayText = text
  } else if (format === 'EAN13') {
    const clean = text.trim()
    if (!clean) {
      return { ok: false, error: 'EMPTY_INPUT' }
    }
    if (!/^\d+$/.test(clean)) {
      return { ok: false, error: 'INVALID_EAN13_CHARS' }
    }
    if (clean.length !== 12 && clean.length !== 13) {
      return { ok: false, error: 'INVALID_EAN13_LENGTH' }
    }
    const expected = calculateEan13CheckDigit(clean.slice(0, 12))
    if (clean.length === 13) {
      const actual = Number(clean[12])
      if (actual !== expected) {
        return {
          ok: false,
          error: 'INVALID_EAN13_CHECKSUM',
          expectedCheckDigit: expected,
          actualCheckDigit: actual,
        }
      }
    }
    const encoded = encodeEan13(clean)
    binary = encoded.binary
    displayText = encoded.canonicalText
    checkDigit = encoded.checkDigit
  } else {
    if (!text) {
      return { ok: false, error: 'EMPTY_INPUT' }
    }
    if (text.includes('*')) {
      return { ok: false, error: 'INVALID_CODE39_ASTERISK' }
    }
    if (!/^[0-9A-Z\-. $/+%]+$/.test(text)) {
      return { ok: false, error: 'INVALID_CODE39_CHARS' }
    }
    binary = encodeCode39(text)
    displayText = text
  }

  const normalizedFg = fgColor.trim().toUpperCase()
  const normalizedBg = bgColor.trim().toUpperCase()

  const leftQuietModules = format === 'EAN13' ? 12 : 10
  const rightQuietModules = 10
  const topPadding = Math.max(10, Math.round(barWidth * 4))
  const bottomPadding = showText ? Math.max(8, Math.round(barWidth * 3)) : topPadding
  const fontSize = Math.max(12, Math.min(20, Math.round(barWidth * 6 + 4)))
  const guardExtension = format === 'EAN13' && showText ? Math.round(fontSize * 0.45) : 0
  const textAreaHeight = showText ? Math.round(fontSize * 1.45) : 0

  const startX = leftQuietModules * barWidth
  const width = (leftQuietModules + binary.length + rightQuietModules) * barWidth
  const height = topPadding + barHeight + textAreaHeight + bottomPadding

  const rects = buildBarRuns(
    binary,
    startX,
    topPadding,
    barWidth,
    barHeight,
    guardExtension,
    format === 'EAN13'
  )

  const textSegments: BarcodeTextSegment[] = []
  if (showText) {
    const baselineY = topPadding + barHeight + Math.round(fontSize * 1.15)
    if (format === 'EAN13') {
      const leftGroupCenterX = startX + (3 + 21) * barWidth
      const rightGroupCenterX = startX + (3 + 42 + 5 + 21) * barWidth
      const firstDigitX = Math.max(4, startX - Math.round(barWidth * 2.5))
      textSegments.push(
        { text: displayText[0], x: firstDigitX, y: baselineY, anchor: 'end' },
        { text: displayText.slice(1, 7), x: leftGroupCenterX, y: baselineY, anchor: 'middle' },
        { text: displayText.slice(7, 13), x: rightGroupCenterX, y: baselineY, anchor: 'middle' }
      )
    } else {
      textSegments.push({
        text: displayText,
        x: width / 2,
        y: baselineY,
        anchor: 'middle',
      })
    }
  }

  const rectElements = rects
    .map(r => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="${normalizedFg}"/>`)
    .join('')

  const textElements = textSegments
    .map(
      seg =>
        `<text x="${seg.x}" y="${seg.y}" text-anchor="${seg.anchor}" fill="${normalizedFg}" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="${fontSize}" font-weight="600">${escapeXml(seg.text)}</text>`
    )
    .join('')

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">`,
    `<rect width="100%" height="100%" fill="${normalizedBg}"/>`,
    rectElements,
    textElements,
    `</svg>`,
  ].join('')

  return {
    ok: true,
    format,
    inputText: text,
    displayText,
    checkDigit,
    binary,
    moduleCount: binary.length,
    width,
    height,
    fontSize,
    rects,
    textSegments,
    fgColor: normalizedFg,
    bgColor: normalizedBg,
    svg,
  }
}

export function renderBarcodeToCanvas(
  canvas: HTMLCanvasElement,
  result: BarcodeSuccessResult,
  scale = 2
): void {
  canvas.width = result.width * scale
  canvas.height = result.height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.save()
  ctx.scale(scale, scale)
  ctx.fillStyle = result.bgColor
  ctx.fillRect(0, 0, result.width, result.height)

  ctx.fillStyle = result.fgColor
  for (const r of result.rects) {
    ctx.fillRect(r.x, r.y, r.width, r.height)
  }

  if (result.textSegments.length > 0) {
    ctx.font = `600 ${result.fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
    ctx.textBaseline = 'alphabetic'
    for (const seg of result.textSegments) {
      ctx.textAlign = seg.anchor === 'middle' ? 'center' : seg.anchor
      ctx.fillText(seg.text, seg.x, seg.y)
    }
  }
  ctx.restore()
}
