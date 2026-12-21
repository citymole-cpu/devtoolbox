export type AspectRatioErrorCode =
  | 'EMPTY'
  | 'INVALID_NUMBER'
  | 'NON_POSITIVE'
  | 'OUT_OF_RANGE'

export interface AspectRatioValidationError {
  ok: false
  code: AspectRatioErrorCode
  field: 'width' | 'height' | 'ratioW' | 'ratioH' | 'targetWidth' | 'targetHeight'
}

export type Orientation = 'landscape' | 'portrait' | 'square'

export interface ApproximateRatio {
  w: number
  h: number
  label: string
  errorPct: number
}

export interface PresetResolution {
  label: string
  width: number
  height: number
}

export interface AspectRatioPreset {
  id: string
  label: string
  ratioW: number
  ratioH: number
  defaultWidth: number
  defaultHeight: number
  category: 'video' | 'photo' | 'social' | 'display'
  resolutions: PresetResolution[]
}

export interface AspectRatioAnalysis {
  ok: true
  width: number
  height: number
  ratioW: number
  ratioH: number
  ratioText: string
  decimalRatio: number
  inverseDecimalRatio: number
  decimalLabel: string
  orientation: Orientation
  isInputDecimal: boolean
  isExactIntegerRatio: boolean
  approximate: ApproximateRatio | null
  closestPreset: {
    preset: AspectRatioPreset
    errorPct: number
    isExact: boolean
  } | null
  cssAspectRatio: string
  paddingBottomPct: number
  totalPixels: number
  megapixels: number
}

export interface TargetDimensionResult {
  ok: true
  ratioW: number
  ratioH: number
  width: number
  height: number
  roundedWidth: number
  roundedHeight: number
  evenWidth: number
  evenHeight: number
  isExactInteger: boolean
  scaleFactor: number
}

export interface ScalingTableRow {
  width: number
  height: number
  exactHeight: number
  evenHeight: number
  isExactInteger: boolean
  megapixels: number
}

const MAX_DIMENSION = 1_000_000_000
const MAX_DECIMAL_PLACES = 6

export const ASPECT_RATIO_PRESETS: AspectRatioPreset[] = [
  {
    id: '16:9',
    label: '16:9',
    ratioW: 16,
    ratioH: 9,
    defaultWidth: 1920,
    defaultHeight: 1080,
    category: 'video',
    resolutions: [
      { label: '4K UHD', width: 3840, height: 2160 },
      { label: '2K QHD', width: 2560, height: 1440 },
      { label: 'Full HD (1080p)', width: 1920, height: 1080 },
      { label: 'HD+ (900p)', width: 1600, height: 900 },
      { label: 'HD (720p)', width: 1280, height: 720 },
      { label: 'SD (480p)', width: 854, height: 480 },
    ],
  },
  {
    id: '4:3',
    label: '4:3',
    ratioW: 4,
    ratioH: 3,
    defaultWidth: 1440,
    defaultHeight: 1080,
    category: 'display',
    resolutions: [
      { label: 'QXGA', width: 2048, height: 1536 },
      { label: 'UXGA', width: 1600, height: 1200 },
      { label: '1080p 4:3', width: 1440, height: 1080 },
      { label: 'XGA', width: 1024, height: 768 },
      { label: 'SVGA', width: 800, height: 600 },
      { label: 'VGA', width: 640, height: 480 },
    ],
  },
  {
    id: '21:9',
    label: '21:9',
    ratioW: 21,
    ratioH: 9,
    defaultWidth: 2560,
    defaultHeight: 1080,
    category: 'display',
    resolutions: [
      { label: '5K2K UW', width: 5120, height: 2160 },
      { label: 'UWQHD+', width: 3840, height: 1646 },
      { label: 'UWQHD', width: 3440, height: 1440 },
      { label: 'UWFHD', width: 2560, height: 1080 },
      { label: 'HD UW', width: 1680, height: 720 },
    ],
  },
  {
    id: '1:1',
    label: '1:1',
    ratioW: 1,
    ratioH: 1,
    defaultWidth: 1080,
    defaultHeight: 1080,
    category: 'social',
    resolutions: [
      { label: '2K Square', width: 2048, height: 2048 },
      { label: 'Instagram / Feed', width: 1080, height: 1080 },
      { label: 'E-commerce', width: 800, height: 800 },
      { label: 'Icon / Cover', width: 512, height: 512 },
      { label: 'Avatar', width: 400, height: 400 },
    ],
  },
  {
    id: '9:16',
    label: '9:16',
    ratioW: 9,
    ratioH: 16,
    defaultWidth: 1080,
    defaultHeight: 1920,
    category: 'social',
    resolutions: [
      { label: '4K Vertical', width: 2160, height: 3840 },
      { label: '2K Vertical', width: 1440, height: 2560 },
      { label: '1080p Shorts / Reels', width: 1080, height: 1920 },
      { label: '720p Vertical', width: 720, height: 1280 },
      { label: '540p Preview', width: 540, height: 960 },
    ],
  },
  {
    id: '3:2',
    label: '3:2',
    ratioW: 3,
    ratioH: 2,
    defaultWidth: 1500,
    defaultHeight: 1000,
    category: 'photo',
    resolutions: [
      { label: '24MP DSLR', width: 6000, height: 4000 },
      { label: '3K Photo', width: 3000, height: 2000 },
      { label: 'Surface / HiDPI', width: 2160, height: 1440 },
      { label: 'Web Feature', width: 1500, height: 1000 },
      { label: 'Blog Cover', width: 1200, height: 800 },
      { label: 'Thumbnail', width: 900, height: 600 },
    ],
  },
  {
    id: '2.39:1',
    label: '2.39:1',
    ratioW: 239,
    ratioH: 100,
    defaultWidth: 1920,
    defaultHeight: 803,
    category: 'video',
    resolutions: [
      { label: '4K DCI Scope', width: 4096, height: 1716 },
      { label: '4K UHD Scope', width: 3840, height: 1607 },
      { label: '2K DCI Scope', width: 2048, height: 858 },
      { label: '1080p Scope', width: 1920, height: 803 },
      { label: '720p Scope', width: 1280, height: 536 },
    ],
  },
  {
    id: '4:5',
    label: '4:5',
    ratioW: 4,
    ratioH: 5,
    defaultWidth: 1080,
    defaultHeight: 1350,
    category: 'social',
    resolutions: [
      { label: 'Hi-Res Portrait', width: 1600, height: 2000 },
      { label: 'Instagram Portrait', width: 1080, height: 1350 },
      { label: 'Social Card', width: 800, height: 1000 },
      { label: 'Preview', width: 640, height: 800 },
    ],
  },
  {
    id: '16:10',
    label: '16:10',
    ratioW: 16,
    ratioH: 10,
    defaultWidth: 1920,
    defaultHeight: 1200,
    category: 'display',
    resolutions: [
      { label: 'WQXGA (MacBook)', width: 2560, height: 1600 },
      { label: 'WUXGA', width: 1920, height: 1200 },
      { label: 'WSXGA+', width: 1680, height: 1050 },
      { label: 'WXGA+', width: 1440, height: 900 },
      { label: 'WXGA', width: 1280, height: 800 },
    ],
  },
]

export const STANDARD_SCALE_WIDTHS = [320, 480, 640, 720, 800, 1080, 1280, 1440, 1920, 2560, 3840]

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x || 1
}

export function parsePositiveNumber(
  raw: string | number,
  field: AspectRatioValidationError['field'],
): { ok: true; value: number } | AspectRatioValidationError {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      return { ok: false, code: 'INVALID_NUMBER', field }
    }
    if (raw <= 0) {
      return { ok: false, code: 'NON_POSITIVE', field }
    }
    if (raw > MAX_DIMENSION) {
      return { ok: false, code: 'OUT_OF_RANGE', field }
    }
    return { ok: true, value: raw }
  }

  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, code: 'EMPTY', field }
  }
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return { ok: false, code: 'INVALID_NUMBER', field }
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value)) {
    return { ok: false, code: 'INVALID_NUMBER', field }
  }
  if (value <= 0) {
    return { ok: false, code: 'NON_POSITIVE', field }
  }
  if (value > MAX_DIMENSION) {
    return { ok: false, code: 'OUT_OF_RANGE', field }
  }
  return { ok: true, value }
}

function countDecimalPlaces(n: number): number {
  if (Number.isInteger(n)) return 0
  const fixed = n.toFixed(MAX_DECIMAL_PLACES).replace(/0+$/, '')
  const idx = fixed.indexOf('.')
  return idx === -1 ? 0 : fixed.length - idx - 1
}

/**
 * Find the best simple rational approximation p/q for a positive real value
 * using continued fractions with denominator <= maxDenom.
 */
export function approximateRational(value: number, maxDenom = 24): ApproximateRatio {
  if (!Number.isFinite(value) || value <= 0) {
    return { w: 1, h: 1, label: '1:1', errorPct: 0 }
  }

  let bestNum = Math.max(1, Math.round(value))
  let bestDen = 1
  let bestErr = Math.abs(value - bestNum / bestDen)

  for (let d = 1; d <= maxDenom; d++) {
    const n = Math.max(1, Math.round(value * d))
    const err = Math.abs(value - n / d)
    if (err + 1e-12 < bestErr) {
      bestErr = err
      bestNum = n
      bestDen = d
    }
  }

  const divisor = gcd(bestNum, bestDen)
  const w = bestNum / divisor
  const h = bestDen / divisor
  const errorPct = (Math.abs(w / h - value) / value) * 100

  return {
    w,
    h,
    label: `${w}:${h}`,
    errorPct: Number(errorPct.toFixed(3)),
  }
}

export function roundToEven(n: number): number {
  const rounded = Math.round(n / 2) * 2
  return Math.max(2, rounded)
}

export function formatNumber(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '0'
  if (Math.abs(n - Math.round(n)) < 1e-9) {
    return String(Math.round(n))
  }
  return Number(n.toFixed(maxDecimals)).toString()
}

export function isAspectRatioError(
  result: { ok: boolean },
): result is AspectRatioValidationError {
  return result.ok === false
}

export function analyzeAspectRatio(
  widthInput: string | number,
  heightInput: string | number,
): AspectRatioAnalysis | AspectRatioValidationError {
  const wParsed = parsePositiveNumber(widthInput, 'width')
  if (isAspectRatioError(wParsed)) return wParsed
  const hParsed = parsePositiveNumber(heightInput, 'height')
  if (isAspectRatioError(hParsed)) return hParsed

  const width = wParsed.value
  const height = hParsed.value
  const isInputDecimal = !Number.isInteger(width) || !Number.isInteger(height)

  const decimalRatio = width / height
  const inverseDecimalRatio = height / width

  let ratioW: number
  let ratioH: number
  let isExactIntegerRatio = true

  if (!isInputDecimal) {
    const d = gcd(width, height)
    ratioW = Math.round(width / d)
    ratioH = Math.round(height / d)
  } else {
    const decimals = Math.min(
      MAX_DECIMAL_PLACES,
      Math.max(countDecimalPlaces(width), countDecimalPlaces(height)),
    )
    const factor = Math.pow(10, decimals)
    const scaledW = Math.round(width * factor)
    const scaledH = Math.round(height * factor)
    if (scaledW <= Number.MAX_SAFE_INTEGER && scaledH <= Number.MAX_SAFE_INTEGER) {
      const d = gcd(scaledW, scaledH)
      ratioW = Math.round(scaledW / d)
      ratioH = Math.round(scaledH / d)
      const exactErr = Math.abs(ratioW / ratioH - decimalRatio) / decimalRatio
      isExactIntegerRatio = exactErr < 1e-9
    } else {
      const approx = approximateRational(decimalRatio, 100)
      ratioW = approx.w
      ratioH = approx.h
      isExactIntegerRatio = false
    }
  }

  // Provide a simple human-friendly approximation when the exact reduced ratio is complex
  // (e.g., 1366x768 -> 683:384 ≈ 16:9, or decimal inputs like 2.39:1 -> 239:100 ≈ 24:10 / 21:9)
  let approximate: ApproximateRatio | null = null
  if (ratioW > 32 || ratioH > 32 || !isExactIntegerRatio) {
    const candidate = approximateRational(decimalRatio, 24)
    if (candidate.w !== ratioW || candidate.h !== ratioH) {
      approximate = candidate
    }
  }

  // Find closest known preset within 3% tolerance
  let closestPreset: AspectRatioAnalysis['closestPreset'] = null
  for (const preset of ASPECT_RATIO_PRESETS) {
    const presetVal = preset.ratioW / preset.ratioH
    const errPct = (Math.abs(decimalRatio - presetVal) / presetVal) * 100
    if (errPct <= 3 && (!closestPreset || errPct < closestPreset.errorPct)) {
      closestPreset = {
        preset,
        errorPct: Number(errPct.toFixed(2)),
        isExact: errPct < 0.01,
      }
    }
  }

  const orientation: Orientation =
    Math.abs(width - height) < 1e-9
      ? 'square'
      : width > height
        ? 'landscape'
        : 'portrait'

  const totalPixels = Math.round(width * height)
  const megapixels = Number(((width * height) / 1_000_000).toFixed(2))

  return {
    ok: true,
    width,
    height,
    ratioW,
    ratioH,
    ratioText: `${ratioW}:${ratioH}`,
    decimalRatio,
    inverseDecimalRatio,
    decimalLabel: `${formatNumber(decimalRatio, 4)}:1`,
    orientation,
    isInputDecimal,
    isExactIntegerRatio,
    approximate,
    closestPreset,
    cssAspectRatio: `${ratioW} / ${ratioH}`,
    paddingBottomPct: Number(((height / width) * 100).toFixed(4)),
    totalPixels,
    megapixels,
  }
}

export function calculateHeightFromWidth(
  ratioWInput: string | number,
  ratioHInput: string | number,
  targetWidthInput: string | number,
): TargetDimensionResult | AspectRatioValidationError {
  const rw = parsePositiveNumber(ratioWInput, 'ratioW')
  if (isAspectRatioError(rw)) return rw
  const rh = parsePositiveNumber(ratioHInput, 'ratioH')
  if (isAspectRatioError(rh)) return rh
  const tw = parsePositiveNumber(targetWidthInput, 'targetWidth')
  if (isAspectRatioError(tw)) return tw

  const exactHeight = (tw.value * rh.value) / rw.value
  const roundedWidth = Math.max(1, Math.round(tw.value))
  const roundedHeight = Math.max(1, Math.round(exactHeight))
  const isExactInteger = Math.abs(exactHeight - Math.round(exactHeight)) < 1e-9

  return {
    ok: true,
    ratioW: rw.value,
    ratioH: rh.value,
    width: tw.value,
    height: exactHeight,
    roundedWidth,
    roundedHeight,
    evenWidth: roundToEven(tw.value),
    evenHeight: roundToEven(exactHeight),
    isExactInteger,
    scaleFactor: tw.value / rw.value,
  }
}

export function calculateWidthFromHeight(
  ratioWInput: string | number,
  ratioHInput: string | number,
  targetHeightInput: string | number,
): TargetDimensionResult | AspectRatioValidationError {
  const rw = parsePositiveNumber(ratioWInput, 'ratioW')
  if (isAspectRatioError(rw)) return rw
  const rh = parsePositiveNumber(ratioHInput, 'ratioH')
  if (isAspectRatioError(rh)) return rh
  const th = parsePositiveNumber(targetHeightInput, 'targetHeight')
  if (isAspectRatioError(th)) return th

  const exactWidth = (th.value * rw.value) / rh.value
  const roundedWidth = Math.max(1, Math.round(exactWidth))
  const roundedHeight = Math.max(1, Math.round(th.value))
  const isExactInteger = Math.abs(exactWidth - Math.round(exactWidth)) < 1e-9

  return {
    ok: true,
    ratioW: rw.value,
    ratioH: rh.value,
    width: exactWidth,
    height: th.value,
    roundedWidth,
    roundedHeight,
    evenWidth: roundToEven(exactWidth),
    evenHeight: roundToEven(th.value),
    isExactInteger,
    scaleFactor: th.value / rh.value,
  }
}

export function generateScalingTable(
  ratioWInput: string | number,
  ratioHInput: string | number,
  widths: number[] = STANDARD_SCALE_WIDTHS,
): ScalingTableRow[] {
  const rw = parsePositiveNumber(ratioWInput, 'ratioW')
  const rh = parsePositiveNumber(ratioHInput, 'ratioH')
  if (isAspectRatioError(rw) || isAspectRatioError(rh)) return []

  return widths
    .filter((w) => Number.isFinite(w) && w > 0)
    .map((width) => {
      const exactHeight = (width * rh.value) / rw.value
      const height = Math.max(1, Math.round(exactHeight))
      const isExactInteger = Math.abs(exactHeight - height) < 1e-9
      return {
        width,
        height,
        exactHeight: Number(exactHeight.toFixed(2)),
        evenHeight: roundToEven(exactHeight),
        isExactInteger,
        megapixels: Number(((width * height) / 1_000_000).toFixed(2)),
      }
    })
}
