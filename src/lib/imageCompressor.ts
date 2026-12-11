export const MAX_IMAGE_FILE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB
export const MIN_QUALITY_PERCENT = 10
export const MAX_QUALITY_PERCENT = 100
export const DEFAULT_QUALITY_PERCENT = 80

export const SUPPORTED_INPUT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
] as const

export const SUPPORTED_INPUT_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.avif',
] as const

const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'image/x-ms-bmp': 'image/bmp',
}

const EXTENSION_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
}

export type OutputImageFormat = 'auto' | 'jpeg' | 'webp' | 'png'
export type ResolvedOutputFormat = 'jpeg' | 'webp' | 'png'
export type ExifOrientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export type ImageValidationErrorCode = 'EMPTY_FILE' | 'UNSUPPORTED_TYPE' | 'FILE_TOO_LARGE'

export interface FileLikeMetadata {
  name: string
  type: string
  size: number
}

export type ImageValidationResult =
  | {
      ok: true
      mimeType: string
      extension: string
    }
  | {
      ok: false
      code: ImageValidationErrorCode
      fileName: string
      actualSizeBytes: number
      maxSizeBytes: number
    }

export interface OutputFormatInfo {
  format: ResolvedOutputFormat
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png'
  extension: '.jpg' | '.webp' | '.png'
  supportsQuality: boolean
  supportsAlpha: boolean
}

export interface TargetDimensions {
  width: number
  height: number
  scaled: boolean
}

export interface CompressionMetrics {
  originalSize: number
  compressedSize: number
  savedBytes: number
  compressionRatio: number
  isSmaller: boolean
}

export interface ImageCompressorOptions {
  format: OutputImageFormat
  quality: number
  targetSizeKb?: number | null
  maxWidth?: number | null
  maxHeight?: number | null
  fillWhiteBackground?: boolean
  autoRotateExif?: boolean
}

export interface ImageCompressResult {
  blob: Blob
  fileName: string
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png'
  format: ResolvedOutputFormat
  originalWidth: number
  originalHeight: number
  outputWidth: number
  outputHeight: number
  originalSize: number
  compressedSize: number
  savedBytes: number
  compressionRatio: number
  isSmaller: boolean
  usedQuality: number
  orientation: ExifOrientation
  reachedTargetSize: boolean
}

function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0) return ''
  return fileName.slice(dot).toLowerCase()
}

export function normalizeInputMimeType(mimeType: string): string {
  const cleaned = mimeType.trim().toLowerCase()
  return MIME_ALIASES[cleaned] ?? cleaned
}

/**
 * Validate image file metadata (size <= 20 MB and supported raster image type).
 */
export function validateImageFile(file: FileLikeMetadata): ImageValidationResult {
  const ext = getFileExtension(file.name)
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      ok: false,
      code: 'EMPTY_FILE',
      fileName: file.name,
      actualSizeBytes: Math.max(0, file.size || 0),
      maxSizeBytes: MAX_IMAGE_FILE_SIZE_BYTES,
    }
  }

  const normalizedMime = normalizeInputMimeType(file.type || '')
  let resolvedMime = ''

  if (normalizedMime) {
    if ((SUPPORTED_INPUT_MIME_TYPES as readonly string[]).includes(normalizedMime)) {
      resolvedMime = normalizedMime
    } else {
      return {
        ok: false,
        code: 'UNSUPPORTED_TYPE',
        fileName: file.name,
        actualSizeBytes: file.size,
        maxSizeBytes: MAX_IMAGE_FILE_SIZE_BYTES,
      }
    }
  } else if (ext && EXTENSION_TO_MIME[ext]) {
    resolvedMime = EXTENSION_TO_MIME[ext]
  } else {
    return {
      ok: false,
      code: 'UNSUPPORTED_TYPE',
      fileName: file.name,
      actualSizeBytes: file.size,
      maxSizeBytes: MAX_IMAGE_FILE_SIZE_BYTES,
    }
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      fileName: file.name,
      actualSizeBytes: file.size,
      maxSizeBytes: MAX_IMAGE_FILE_SIZE_BYTES,
    }
  }

  return {
    ok: true,
    mimeType: resolvedMime,
    extension: ext || `.${resolvedMime.split('/')[1] || 'img'}`,
  }
}

export function clampQualityPercent(quality: number): number {
  if (!Number.isFinite(quality)) return DEFAULT_QUALITY_PERCENT
  return Math.min(MAX_QUALITY_PERCENT, Math.max(MIN_QUALITY_PERCENT, Math.round(quality)))
}

export function qualityPercentToCanvasQuality(qualityPercent: number): number {
  return Number((clampQualityPercent(qualityPercent) / 100).toFixed(2))
}

const FORMAT_INFO_MAP: Record<ResolvedOutputFormat, OutputFormatInfo> = {
  jpeg: {
    format: 'jpeg',
    mimeType: 'image/jpeg',
    extension: '.jpg',
    supportsQuality: true,
    supportsAlpha: false,
  },
  webp: {
    format: 'webp',
    mimeType: 'image/webp',
    extension: '.webp',
    supportsQuality: true,
    supportsAlpha: true,
  },
  png: {
    format: 'png',
    mimeType: 'image/png',
    extension: '.png',
    supportsQuality: false,
    supportsAlpha: true,
  },
}

/**
 * Resolve output format metadata from source MIME type and requested output format.
 */
export function resolveOutputFormat(
  inputMimeType: string,
  requestedFormat: OutputImageFormat
): OutputFormatInfo {
  if (requestedFormat !== 'auto') {
    return FORMAT_INFO_MAP[requestedFormat]
  }

  const normalized = normalizeInputMimeType(inputMimeType)
  if (normalized === 'image/jpeg') return FORMAT_INFO_MAP.jpeg
  if (normalized === 'image/png') return FORMAT_INFO_MAP.png
  if (normalized === 'image/webp') return FORMAT_INFO_MAP.webp

  // Canvas cannot re-encode animated GIF/BMP/AVIF natively across browsers; WebP gives optimal compression.
  return FORMAT_INFO_MAP.webp
}

export function buildCompressedFileName(originalName: string, extension: string): string {
  const trimmed = originalName.trim() || 'image'
  const dot = trimmed.lastIndexOf('.')
  const stem = dot > 0 ? trimmed.slice(0, dot) : trimmed
  const cleanExt = extension.startsWith('.') ? extension : `.${extension}`
  return `${stem}-compressed${cleanExt}`
}

/**
 * Compute proportional resize dimensions constrained by optional maxWidth / maxHeight.
 * Never upscales beyond original dimensions.
 */
export function calculateTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth?: number | null,
  maxHeight?: number | null
): TargetDimensions {
  const safeW = Math.max(1, Math.round(srcWidth))
  const safeH = Math.max(1, Math.round(srcHeight))

  const validMaxW = maxWidth != null && Number.isFinite(maxWidth) && maxWidth > 0 ? maxWidth : null
  const validMaxH = maxHeight != null && Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : null

  if (!validMaxW && !validMaxH) {
    return { width: safeW, height: safeH, scaled: false }
  }

  const ratioW = validMaxW ? validMaxW / safeW : 1
  const ratioH = validMaxH ? validMaxH / safeH : 1
  const scale = Math.min(1, ratioW, ratioH)

  if (scale >= 1) {
    return { width: safeW, height: safeH, scaled: false }
  }

  const outW = Math.max(1, Math.round(safeW * scale))
  const outH = Math.max(1, Math.round(safeH * scale))
  return {
    width: outW,
    height: outH,
    scaled: outW !== safeW || outH !== safeH,
  }
}

export function computeCompressionMetrics(
  originalSize: number,
  compressedSize: number
): CompressionMetrics {
  const safeOrig = Math.max(0, originalSize)
  const safeComp = Math.max(0, compressedSize)
  const savedBytes = safeOrig - safeComp
  const compressionRatio =
    safeOrig > 0 ? Number((((safeOrig - safeComp) / safeOrig) * 100).toFixed(1)) : 0

  return {
    originalSize: safeOrig,
    compressedSize: safeComp,
    savedBytes,
    compressionRatio,
    isSmaller: safeComp < safeOrig,
  }
}

/**
 * Heuristic size estimator (bytes) from dimensions, output format, and quality (10-100).
 * Optionally factors in original pixel density when source metadata is available.
 */
export function estimateOutputSizeBytes(params: {
  width: number
  height: number
  format: ResolvedOutputFormat
  qualityPercent: number
  originalWidth?: number
  originalHeight?: number
  originalSizeBytes?: number
}): number {
  const width = Math.max(1, Math.round(params.width))
  const height = Math.max(1, Math.round(params.height))
  const pixels = width * height
  const q = clampQualityPercent(params.qualityPercent)

  // Normalized quality factor in [0, 1] with non-linear curve (JPEG/WebP size grows faster near 90-100)
  const qNorm = (q - MIN_QUALITY_PERCENT) / (MAX_QUALITY_PERCENT - MIN_QUALITY_PERCENT)

  let bpp: number
  if (params.format === 'jpeg') {
    bpp = 0.16 + 2.2 * Math.pow(qNorm, 1.8)
  } else if (params.format === 'webp') {
    bpp = 0.11 + 1.55 * Math.pow(qNorm, 1.8)
  } else {
    // Lossless PNG baseline ~3.2 bpp for typical photos/UI screenshots
    bpp = 3.2
  }

  let estimated = Math.round((pixels * bpp) / 8)

  if (
    params.originalWidth &&
    params.originalHeight &&
    params.originalSizeBytes &&
    params.originalWidth > 0 &&
    params.originalHeight > 0 &&
    params.originalSizeBytes > 0
  ) {
    const pixelRatio = pixels / (params.originalWidth * params.originalHeight)
    if (params.format === 'png') {
      estimated = Math.round(params.originalSizeBytes * pixelRatio)
    } else {
      const scaledOriginal = params.originalSizeBytes * pixelRatio
      estimated = Math.round((estimated + scaledOriginal * (0.2 + 0.8 * qNorm)) / 2)
    }
  }

  return Math.max(256, estimated)
}

/**
 * Parse EXIF Orientation tag (0x0112) from a JPEG ArrayBuffer.
 * Returns 1 when no valid EXIF orientation is present.
 */
export function parseExifOrientation(buffer: ArrayBuffer): ExifOrientation {
  if (buffer.byteLength < 12) return 1
  const view = new DataView(buffer)

  // Check JPEG SOI marker 0xFFD8
  if (view.getUint16(0, false) !== 0xffd8) return 1

  let offset = 2
  const len = buffer.byteLength

  while (offset + 4 <= len) {
    if (view.getUint8(offset) !== 0xff) break
    const marker = view.getUint8(offset + 1)
    offset += 2

    // SOS (Start of Scan) or EOI: stop scanning headers
    if (marker === 0xda || marker === 0xd9) break
    // Standalone markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue

    if (offset + 2 > len) break
    const segmentLength = view.getUint16(offset, false)
    if (segmentLength < 2 || offset + segmentLength > len) break

    // APP1 (0xE1) with "Exif\0\0"
    if (marker === 0xe1 && segmentLength >= 16) {
      const isExif =
        view.getUint8(offset + 2) === 0x45 && // E
        view.getUint8(offset + 3) === 0x78 && // x
        view.getUint8(offset + 4) === 0x69 && // i
        view.getUint8(offset + 5) === 0x66 && // f
        view.getUint8(offset + 6) === 0x00 &&
        view.getUint8(offset + 7) === 0x00

      if (isExif) {
        const tiffStart = offset + 8
        const segmentEnd = offset + segmentLength
        if (tiffStart + 8 > segmentEnd) return 1

        const endianTag = view.getUint16(tiffStart, false)
        const littleEndian = endianTag === 0x4949
        if (!littleEndian && endianTag !== 0x4d4d) return 1

        if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) return 1

        const ifd0Rel = view.getUint32(tiffStart + 4, littleEndian)
        const ifd0Start = tiffStart + ifd0Rel
        if (ifd0Start + 2 > segmentEnd) return 1

        const entryCount = view.getUint16(ifd0Start, littleEndian)
        for (let i = 0; i < entryCount; i++) {
          const entryOffset = ifd0Start + 2 + i * 12
          if (entryOffset + 12 > segmentEnd) break
          const tagId = view.getUint16(entryOffset, littleEndian)
          if (tagId === 0x0112) {
            const val = view.getUint16(entryOffset + 8, littleEndian)
            if (val >= 1 && val <= 8) {
              return val as ExifOrientation
            }
            return 1
          }
        }
        return 1
      }
    }

    offset += segmentLength
  }

  return 1
}

export function getOrientedDimensions(
  width: number,
  height: number,
  orientation: ExifOrientation
): { width: number; height: number } {
  if (orientation >= 5 && orientation <= 8) {
    return { width: height, height: width }
  }
  return { width, height }
}

/**
 * Apply Canvas 2D transform matching EXIF orientation 1..8 onto target dimensions.
 */
export function applyExifOrientationTransform(
  ctx: CanvasRenderingContext2D,
  orientation: ExifOrientation,
  targetWidth: number,
  targetHeight: number
): void {
  switch (orientation) {
    case 2:
      ctx.transform(-1, 0, 0, 1, targetWidth, 0)
      break
    case 3:
      ctx.transform(-1, 0, 0, -1, targetWidth, targetHeight)
      break
    case 4:
      ctx.transform(1, 0, 0, -1, 0, targetHeight)
      break
    case 5:
      ctx.transform(0, 1, 1, 0, 0, 0)
      break
    case 6:
      ctx.transform(0, 1, -1, 0, targetWidth, 0)
      break
    case 7:
      ctx.transform(0, -1, -1, 0, targetWidth, targetHeight)
      break
    case 8:
      ctx.transform(0, -1, 1, 0, 0, targetHeight)
      break
    case 1:
    default:
      break
  }
}

export interface TargetQualitySearchOutcome<T> {
  quality: number
  result: T
  size: number
  reachedTargetSize: boolean
}

/**
 * Binary search highest quality in [minQuality, maxQuality] whose encoded size <= targetBytes.
 */
export async function findQualityForTargetSize<T>(
  encodeFn: (qualityPercent: number) => Promise<{ size: number; payload: T }>,
  targetBytes: number,
  maxQuality = MAX_QUALITY_PERCENT,
  minQuality = MIN_QUALITY_PERCENT
): Promise<TargetQualitySearchOutcome<T>> {
  const safeMin = clampQualityPercent(minQuality)
  const safeMax = Math.max(safeMin, clampQualityPercent(maxQuality))

  // First try maxQuality: if already under target, no need to degrade quality further.
  const maxAttempt = await encodeFn(safeMax)
  if (maxAttempt.size <= targetBytes) {
    return {
      quality: safeMax,
      result: maxAttempt.payload,
      size: maxAttempt.size,
      reachedTargetSize: true,
    }
  }

  let low = safeMin
  let high = safeMax - 1
  let bestUnder: { quality: number; payload: T; size: number } | null = null
  let smallestOver: { quality: number; payload: T; size: number } = {
    quality: safeMax,
    payload: maxAttempt.payload,
    size: maxAttempt.size,
  }

  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const attempt = await encodeFn(mid)

    if (attempt.size <= targetBytes) {
      bestUnder = { quality: mid, payload: attempt.payload, size: attempt.size }
      low = mid + 1
    } else {
      if (attempt.size < smallestOver.size) {
        smallestOver = { quality: mid, payload: attempt.payload, size: attempt.size }
      }
      high = mid - 1
    }
  }

  if (bestUnder) {
    return {
      quality: bestUnder.quality,
      result: bestUnder.payload,
      size: bestUnder.size,
      reachedTargetSize: true,
    }
  }

  return {
    quality: smallestOver.quality,
    result: smallestOver.payload,
    size: smallestOver.size,
    reachedTargetSize: false,
  }
}

interface DecodedImageSource {
  source: CanvasImageSource
  rawWidth: number
  rawHeight: number
  browserAppliedExif: boolean
  cleanup: () => void
}

async function decodeImageFile(file: File): Promise<DecodedImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'none' })
      return {
        source: bitmap,
        rawWidth: bitmap.width,
        rawHeight: bitmap.height,
        browserAppliedExif: false,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Fallback to HTMLImageElement if imageOrientation:'none' or codec is unsupported
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to decode image'))
      el.src = url
    })
    return {
      source: img,
      rawWidth: img.naturalWidth || img.width,
      rawHeight: img.naturalHeight || img.height,
      browserAppliedExif: true,
      cleanup: () => URL.revokeObjectURL(url),
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) {
          reject(new Error(`Canvas toBlob failed for ${mimeType}`))
          return
        }
        resolve(blob)
      },
      mimeType,
      quality
    )
  })
}

/**
 * Compress a validated image File purely in the browser via Canvas.
 */
export async function compressImageFile(
  file: File,
  options: ImageCompressorOptions
): Promise<ImageCompressResult> {
  const validation = validateImageFile(file)
  if ('code' in validation) {
    throw new Error(`Invalid image file (${validation.code}): ${validation.fileName}`)
  }

  const buffer = await file.arrayBuffer()
  const detectedOrientation = parseExifOrientation(buffer)
  const decoded = await decodeImageFile(file)

  try {
    const applyOrientation: ExifOrientation =
      options.autoRotateExif !== false && !decoded.browserAppliedExif ? detectedOrientation : 1

    const oriented = getOrientedDimensions(decoded.rawWidth, decoded.rawHeight, applyOrientation)
    const target = calculateTargetDimensions(
      oriented.width,
      oriented.height,
      options.maxWidth,
      options.maxHeight
    )

    const canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('2D canvas context is unavailable')
    }

    const formatInfo = resolveOutputFormat(validation.mimeType, options.format)
    const shouldFillWhite =
      (options.fillWhiteBackground === true && formatInfo.format !== 'png') ||
      !formatInfo.supportsAlpha

    if (shouldFillWhite) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, target.width, target.height)
    } else {
      ctx.clearRect(0, 0, target.width, target.height)
    }

    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    applyExifOrientationTransform(ctx, applyOrientation, target.width, target.height)
    const drawW = applyOrientation >= 5 ? target.height : target.width
    const drawH = applyOrientation >= 5 ? target.width : target.height
    ctx.drawImage(decoded.source, 0, 0, drawW, drawH)
    ctx.restore()

    const baseQuality = clampQualityPercent(options.quality)
    const targetBytes =
      options.targetSizeKb && Number.isFinite(options.targetSizeKb) && options.targetSizeKb > 0
        ? Math.round(options.targetSizeKb * 1024)
        : null

    let finalBlob: Blob
    let usedQuality = baseQuality
    let reachedTargetSize = true

    if (targetBytes && formatInfo.supportsQuality) {
      const searchOutcome = await findQualityForTargetSize(
        async qPercent => {
          const b = await canvasToBlob(
            canvas,
            formatInfo.mimeType,
            qualityPercentToCanvasQuality(qPercent)
          )
          return { size: b.size, payload: b }
        },
        targetBytes,
        baseQuality,
        MIN_QUALITY_PERCENT
      )
      finalBlob = searchOutcome.result
      usedQuality = searchOutcome.quality
      reachedTargetSize = searchOutcome.reachedTargetSize
    } else {
      finalBlob = await canvasToBlob(
        canvas,
        formatInfo.mimeType,
        qualityPercentToCanvasQuality(baseQuality)
      )
      if (targetBytes) {
        reachedTargetSize = finalBlob.size <= targetBytes
      }
    }

    const metrics = computeCompressionMetrics(file.size, finalBlob.size)

    return {
      blob: finalBlob,
      fileName: buildCompressedFileName(file.name, formatInfo.extension),
      mimeType: formatInfo.mimeType,
      format: formatInfo.format,
      originalWidth: oriented.width,
      originalHeight: oriented.height,
      outputWidth: target.width,
      outputHeight: target.height,
      originalSize: metrics.originalSize,
      compressedSize: metrics.compressedSize,
      savedBytes: metrics.savedBytes,
      compressionRatio: metrics.compressionRatio,
      isSmaller: metrics.isSmaller,
      usedQuality,
      orientation: detectedOrientation,
      reachedTargetSize,
    }
  } finally {
    decoded.cleanup()
  }
}
