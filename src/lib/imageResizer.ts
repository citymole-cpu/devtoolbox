export type OutputImageFormat = 'image/png' | 'image/jpeg' | 'image/webp'

export type PresetFitMode = 'exact' | 'contain'

export type ResizeValidationErrorCode =
  | 'INVALID_SOURCE'
  | 'INVALID_NUMBER'
  | 'NON_POSITIVE'
  | 'TOO_LARGE'
  | 'PIXELS_EXCEEDED'
  | 'PERCENT_OUT_OF_RANGE'
  | 'INVALID_QUALITY'

export interface ResizeValidationError {
  ok: false
  code: ResizeValidationErrorCode
  message: string
}

export interface ResizeDimensionsResult {
  ok: true
  width: number
  height: number
  percentW: number
  percentH: number
  percentAvg: number
}

export type ResizeCalculationResult = ResizeDimensionsResult | ResizeValidationError

export interface ImageResizePreset {
  id: string
  width: number
  height: number
  category: 'screen' | 'social' | 'id-photo'
  labels: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

export const MIN_DIMENSION = 1
export const MAX_DIMENSION = 16384
export const MAX_TOTAL_PIXELS = 67_108_864 // 64 MP (e.g. 8192 x 8192)
export const MIN_PERCENT = 1
export const MAX_PERCENT = 1000
export const MIN_QUALITY = 10
export const MAX_QUALITY = 100

export const QUICK_PERCENTAGES = [25, 50, 75, 100, 150, 200] as const

export const IMAGE_RESIZE_PRESETS: readonly ImageResizePreset[] = [
  {
    id: 'fhd-1080p',
    width: 1920,
    height: 1080,
    category: 'screen',
    labels: {
      'zh-CN': '1080p 全高清',
      'en-US': '1080p Full HD',
      'ja-JP': '1080p フルHD',
    },
  },
  {
    id: 'hd-720p',
    width: 1280,
    height: 720,
    category: 'screen',
    labels: {
      'zh-CN': '720p 高清',
      'en-US': '720p HD',
      'ja-JP': '720p HD',
    },
  },
  {
    id: 'svga-800x600',
    width: 800,
    height: 600,
    category: 'screen',
    labels: {
      'zh-CN': '网页常用 4:3',
      'en-US': 'Web 4:3',
      'ja-JP': 'Web 標準 4:3',
    },
  },
  {
    id: 'wechat-avatar',
    width: 400,
    height: 400,
    category: 'social',
    labels: {
      'zh-CN': '微信头像',
      'en-US': 'WeChat Avatar',
      'ja-JP': 'アイコン正方形',
    },
  },
  {
    id: 'social-square',
    width: 1080,
    height: 1080,
    category: 'social',
    labels: {
      'zh-CN': '社媒方图',
      'en-US': 'Social Square',
      'ja-JP': 'SNS 正方形',
    },
  },
  {
    id: 'og-cover',
    width: 1200,
    height: 630,
    category: 'social',
    labels: {
      'zh-CN': '分享封面 OG',
      'en-US': 'OG Cover',
      'ja-JP': 'OGP カバー',
    },
  },
  {
    id: 'id-1inch',
    width: 295,
    height: 413,
    category: 'id-photo',
    labels: {
      'zh-CN': '一寸证件照',
      'en-US': '1-Inch ID (300 DPI)',
      'ja-JP': '証明写真 1寸',
    },
  },
  {
    id: 'id-small-2inch',
    width: 413,
    height: 531,
    category: 'id-photo',
    labels: {
      'zh-CN': '小二寸证件照',
      'en-US': 'Small 2-Inch ID',
      'ja-JP': '証明写真 小2寸',
    },
  },
  {
    id: 'id-2inch',
    width: 413,
    height: 579,
    category: 'id-photo',
    labels: {
      'zh-CN': '二寸证件照',
      'en-US': '2-Inch ID (300 DPI)',
      'ja-JP': '証明写真 2寸',
    },
  },
] as const

export const OUTPUT_FORMATS: readonly {
  mime: OutputImageFormat
  ext: string
  supportsQuality: boolean
  label: string
}[] = [
  { mime: 'image/png', ext: 'png', supportsQuality: false, label: 'PNG' },
  { mime: 'image/jpeg', ext: 'jpg', supportsQuality: true, label: 'JPEG' },
  { mime: 'image/webp', ext: 'webp', supportsQuality: true, label: 'WebP' },
] as const

const STRICT_NUMBER_REGEX = /^[+-]?(\d+(\.\d*)?|\.\d+)$/

export function parseNumericInput(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null
  }
  const trimmed = raw.trim()
  if (!trimmed || !STRICT_NUMBER_REGEX.test(trimmed)) {
    return null
  }
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function validateSourceDimensions(origWidth: number, origHeight: number): ResizeValidationError | null {
  if (
    !Number.isFinite(origWidth) ||
    !Number.isFinite(origHeight) ||
    origWidth <= 0 ||
    origHeight <= 0
  ) {
    return {
      ok: false,
      code: 'INVALID_SOURCE',
      message: 'Source image dimensions must be positive numbers.',
    }
  }
  return null
}

export function validateTargetDimensions(
  widthRaw: string | number,
  heightRaw: string | number,
  origWidth?: number,
  origHeight?: number,
): ResizeCalculationResult {
  const parsedW = parseNumericInput(widthRaw)
  const parsedH = parseNumericInput(heightRaw)
  if (parsedW === null || parsedH === null) {
    return {
      ok: false,
      code: 'INVALID_NUMBER',
      message: 'Width and height must be valid numbers.',
    }
  }
  if (parsedW <= 0 || parsedH <= 0) {
    return {
      ok: false,
      code: 'NON_POSITIVE',
      message: 'Width and height must be greater than 0.',
    }
  }

  const width = Math.round(parsedW)
  const height = Math.round(parsedH)

  if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
    return {
      ok: false,
      code: 'NON_POSITIVE',
      message: `Width and height must be at least ${MIN_DIMENSION} px.`,
    }
  }

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    return {
      ok: false,
      code: 'TOO_LARGE',
      message: `Width and height cannot exceed ${MAX_DIMENSION} px.`,
    }
  }

  if (width * height > MAX_TOTAL_PIXELS) {
    return {
      ok: false,
      code: 'PIXELS_EXCEEDED',
      message: `Total pixel count (${(width * height).toLocaleString()}) exceeds ${MAX_TOTAL_PIXELS.toLocaleString()} px limit.`,
    }
  }

  const refW = origWidth && origWidth > 0 ? origWidth : width
  const refH = origHeight && origHeight > 0 ? origHeight : height
  const percentW = roundToOneDecimal((width / refW) * 100)
  const percentH = roundToOneDecimal((height / refH) * 100)
  const percentAvg = roundToOneDecimal((percentW + percentH) / 2)

  return {
    ok: true,
    width,
    height,
    percentW,
    percentH,
    percentAvg,
  }
}

export function computeDimensionsFromWidth(
  origWidth: number,
  origHeight: number,
  targetWidthRaw: string | number,
  lockRatio: boolean,
  currentHeightRaw: string | number,
): ResizeCalculationResult {
  const sourceErr = validateSourceDimensions(origWidth, origHeight)
  if (sourceErr) return sourceErr

  const parsedW = parseNumericInput(targetWidthRaw)
  if (parsedW === null) {
    return {
      ok: false,
      code: 'INVALID_NUMBER',
      message: 'Target width must be a valid number.',
    }
  }
  if (parsedW <= 0) {
    return {
      ok: false,
      code: 'NON_POSITIVE',
      message: 'Target width must be greater than 0.',
    }
  }

  const width = Math.round(parsedW)
  const nextHeight = lockRatio
    ? Math.max(MIN_DIMENSION, Math.round((width * origHeight) / origWidth))
    : currentHeightRaw

  return validateTargetDimensions(width, nextHeight, origWidth, origHeight)
}

export function computeDimensionsFromHeight(
  origWidth: number,
  origHeight: number,
  targetHeightRaw: string | number,
  lockRatio: boolean,
  currentWidthRaw: string | number,
): ResizeCalculationResult {
  const sourceErr = validateSourceDimensions(origWidth, origHeight)
  if (sourceErr) return sourceErr

  const parsedH = parseNumericInput(targetHeightRaw)
  if (parsedH === null) {
    return {
      ok: false,
      code: 'INVALID_NUMBER',
      message: 'Target height must be a valid number.',
    }
  }
  if (parsedH <= 0) {
    return {
      ok: false,
      code: 'NON_POSITIVE',
      message: 'Target height must be greater than 0.',
    }
  }

  const height = Math.round(parsedH)
  const nextWidth = lockRatio
    ? Math.max(MIN_DIMENSION, Math.round((height * origWidth) / origHeight))
    : currentWidthRaw

  return validateTargetDimensions(nextWidth, height, origWidth, origHeight)
}

export function computeDimensionsFromPercent(
  origWidth: number,
  origHeight: number,
  percentRaw: string | number,
): ResizeCalculationResult {
  const sourceErr = validateSourceDimensions(origWidth, origHeight)
  if (sourceErr) return sourceErr

  const parsedPct = parseNumericInput(percentRaw)
  if (parsedPct === null) {
    return {
      ok: false,
      code: 'INVALID_NUMBER',
      message: 'Scale percentage must be a valid number.',
    }
  }
  if (parsedPct <= 0) {
    return {
      ok: false,
      code: 'NON_POSITIVE',
      message: 'Scale percentage must be greater than 0.',
    }
  }
  if (parsedPct < MIN_PERCENT || parsedPct > MAX_PERCENT) {
    return {
      ok: false,
      code: 'PERCENT_OUT_OF_RANGE',
      message: `Scale percentage must be between ${MIN_PERCENT}% and ${MAX_PERCENT}%.`,
    }
  }

  const width = Math.max(MIN_DIMENSION, Math.round((origWidth * parsedPct) / 100))
  const height = Math.max(MIN_DIMENSION, Math.round((origHeight * parsedPct) / 100))

  return validateTargetDimensions(width, height, origWidth, origHeight)
}

export function applyPresetDimensions(
  origWidth: number,
  origHeight: number,
  presetWidth: number,
  presetHeight: number,
  fitMode: PresetFitMode = 'exact',
): ResizeCalculationResult {
  const sourceErr = validateSourceDimensions(origWidth, origHeight)
  if (sourceErr) return sourceErr

  if (fitMode === 'exact') {
    return validateTargetDimensions(presetWidth, presetHeight, origWidth, origHeight)
  }

  const scale = Math.min(presetWidth / origWidth, presetHeight / origHeight)
  const width = Math.max(MIN_DIMENSION, Math.round(origWidth * scale))
  const height = Math.max(MIN_DIMENSION, Math.round(origHeight * scale))
  return validateTargetDimensions(width, height, origWidth, origHeight)
}

export function validateQuality(qualityRaw: string | number): { ok: true; quality: number } | ResizeValidationError {
  const parsed = parseNumericInput(qualityRaw)
  if (parsed === null) {
    return {
      ok: false,
      code: 'INVALID_QUALITY',
      message: 'Quality must be a valid number.',
    }
  }
  const quality = Math.round(parsed)
  if (quality < MIN_QUALITY || quality > MAX_QUALITY) {
    return {
      ok: false,
      code: 'INVALID_QUALITY',
      message: `Quality must be between ${MIN_QUALITY} and ${MAX_QUALITY}.`,
    }
  }
  return { ok: true, quality }
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function formatAspectRatio(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '-'
  }
  const w = Math.round(width)
  const h = Math.round(height)
  const divisor = gcd(w, h)
  return `${w / divisor}:${h / divisor}`
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)))
  const value = bytes / Math.pow(k, i)
  return `${parseFloat(value.toFixed(2))} ${units[i]}`
}

export function computeSizeDeltaPercent(origBytes: number, nextBytes: number): number | null {
  if (!Number.isFinite(origBytes) || origBytes <= 0 || !Number.isFinite(nextBytes) || nextBytes < 0) {
    return null
  }
  return roundToOneDecimal(((nextBytes - origBytes) / origBytes) * 100)
}

export function getFormatExtension(format: OutputImageFormat): string {
  const found = OUTPUT_FORMATS.find((f) => f.mime === format)
  return found ? found.ext : 'png'
}

export function buildOutputFilename(
  originalName: string,
  width: number,
  height: number,
  format: OutputImageFormat,
): string {
  const trimmed = originalName.trim() || 'image'
  const dotIdx = trimmed.lastIndexOf('.')
  const baseName = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed
  const safeBase = baseName.replace(/[\\/:*?"<>|]+/g, '_')
  const ext = getFormatExtension(format)
  return `${safeBase}_${width}x${height}.${ext}`
}

export function buildResizeSummary(params: {
  fileName: string
  origWidth: number
  origHeight: number
  origSize: number
  targetWidth: number
  targetHeight: number
  targetSize: number
  format: OutputImageFormat
  quality: number
}): string {
  const {
    fileName,
    origWidth,
    origHeight,
    origSize,
    targetWidth,
    targetHeight,
    targetSize,
    format,
    quality,
  } = params
  const pctW = roundToOneDecimal((targetWidth / origWidth) * 100)
  const pctH = roundToOneDecimal((targetHeight / origHeight) * 100)
  const pctLabel = pctW === pctH ? `${pctW}%` : `${pctW}% × ${pctH}%`
  const ext = getFormatExtension(format).toUpperCase()
  const qualityPart = format === 'image/png' ? 'Lossless' : `Quality ${quality}%`
  const delta = computeSizeDeltaPercent(origSize, targetSize)
  const deltaLabel =
    delta === null ? '' : ` (${delta > 0 ? '+' : ''}${delta}%)`

  return [
    `File: ${fileName}`,
    `Original: ${origWidth} × ${origHeight} px (${formatAspectRatio(origWidth, origHeight)}, ${formatFileSize(origSize)})`,
    `Resized: ${targetWidth} × ${targetHeight} px (${formatAspectRatio(targetWidth, targetHeight)}, ${pctLabel})`,
    `Export: ${ext} · ${qualityPart} · ${formatFileSize(targetSize)}${deltaLabel}`,
  ].join('\n')
}
