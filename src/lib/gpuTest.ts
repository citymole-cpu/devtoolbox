/**
 * Pure frontend core module for GPU Test (WebGL/WebGL2 capability inspection & render load estimate).
 * Zero external dependencies, zero persistence, safe in Node and browser environments.
 *
 * NOTE: Browsers expose only limited GPU information due to privacy/fingerprinting protections.
 * Render load FPS is typically capped by the display refresh rate / VSync and affected by drivers,
 * background load, thermal throttling, and power-saving mode. All results are local browser estimates
 * and are NOT equivalent to native or professional hardware benchmarks.
 */

export type GpuTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'unknown'

export type FpsTier = 'ultra' | 'smooth' | 'good' | 'playable' | 'low' | 'unknown'

export type CapabilityStatus = 'supported' | 'partial' | 'missing' | 'unknown'

export type ExtensionCategory = 'compression' | 'textures' | 'geometry' | 'debug' | 'other'

export type GpuLoadPresetId = 'light' | 'medium' | 'heavy'

export type ReportLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type WebglBackend = 'webgl2' | 'webgl1' | 'canvas2d' | 'none'

export interface GpuLoadPreset {
  id: GpuLoadPresetId
  shaderIterations: number
  particleCount: number
  renderScale: number
  defaultDurationSec: number
}

export interface GpuLimits {
  maxTextureSize: number | null
  maxCubeMapTextureSize: number | null
  maxRenderbufferSize: number | null
  maxVertexAttribs: number | null
  maxVertexUniformVectors: number | null
  maxFragmentUniformVectors: number | null
  maxVaryingVectors: number | null
  maxCombinedTextureImageUnits: number | null
  maxVertexTextureImageUnits: number | null
  maxTextureImageUnits: number | null
  maxViewportDims: [number, number] | null
  aliasedLineWidthRange: [number, number] | null
  aliasedPointSizeRange: [number, number] | null
  maxTextureMaxAnisotropy: number | null
  maxSamples: number | null
  max3dTextureSize: number | null
  maxArrayTextureLayers: number | null
  maxColorAttachments: number | null
  maxDrawBuffers: number | null
  maxUniformBufferBindings: number | null
}

export interface GpuContextAttributes {
  alpha: boolean | null
  antialias: boolean | null
  depth: boolean | null
  stencil: boolean | null
  preserveDrawingBuffer: boolean | null
  powerPreference: string | null
  desynchronized: boolean | null
}

export interface RendererPrivacyInfo {
  vendor: string
  renderer: string
  unmaskedVendor: string
  unmaskedRenderer: string
  effectiveVendor: string
  effectiveRenderer: string
  isMasked: boolean
  hasUnmaskedInfo: boolean
  isSoftwareRenderer: boolean
}

export interface ExtensionEntry {
  name: string
  category: ExtensionCategory
}

export interface ExtensionHighlights {
  hasDebugRendererInfo: boolean
  hasAnisotropy: boolean
  hasFloatTextures: boolean
  hasHalfFloatTextures: boolean
  hasColorBufferFloat: boolean
  hasDepthTexture: boolean
  hasInstancing: boolean
  hasVao: boolean
  hasDrawBuffers: boolean
  hasCompressedTextures: boolean
  hasParallelCompile: boolean
  hasLoseContext: boolean
}

export interface ExtensionAnalysis {
  total: number
  entries: ExtensionEntry[]
  counts: Record<ExtensionCategory, number>
  highlights: ExtensionHighlights
}

export interface CapabilityCheckItem {
  id:
    | 'webgl1'
    | 'webgl2'
    | 'debugRendererInfo'
    | 'highResTexture'
    | 'anisotropy'
    | 'instancing'
    | 'vao'
    | 'floatTexture'
    | 'colorBufferFloat'
    | 'depthTexture'
    | 'compressedTextures'
    | 'webgpuApi'
  status: CapabilityStatus
  detail: string
}

export interface GpuCapabilitySnapshot {
  webgl1Supported: boolean
  webgl2Supported: boolean
  activeContext: 'webgl2' | 'webgl1' | 'none'
  version: string
  shadingLanguageVersion: string
  privacy: RendererPrivacyInfo
  limits: GpuLimits
  attributes: GpuContextAttributes
  extensions: ExtensionAnalysis
  hasWebGpuApi: boolean
  score: number | null
  tier: GpuTier
  checklist: CapabilityCheckItem[]
}

export interface FpsConversionOptions {
  minFps?: number
  maxFps?: number
}

export interface FrameSummaryOptions {
  dropThresholdMs?: number
  minFps?: number
  maxFps?: number
}

export interface FrameTimeSummary {
  validCount: number
  invalidCount: number
  totalDurationMs: number
  avgFrameMs: number | null
  medianFrameMs: number | null
  minFrameMs: number | null
  maxFrameMs: number | null
  p95FrameMs: number | null
  p99FrameMs: number | null
  jitterMs: number | null
  avgFps: number | null
  medianFps: number | null
  minFps: number | null
  maxFps: number | null
  onePercentLowFps: number | null
  droppedCount: number
  dropRatePercent: number | null
  tier: FpsTier
}

export interface GpuLoadRunResult {
  id: string
  preset: GpuLoadPresetId
  backend: WebglBackend
  durationSec: number
  canvasWidth: number
  canvasHeight: number
  summary: FrameTimeSummary
  frameTimesMs: number[]
}

export const DEFAULT_MIN_FPS = 1
export const DEFAULT_MAX_FPS = 1000
export const DEFAULT_DROP_THRESHOLD_MS = 25 // ~<40 FPS (1.5x of 60Hz frame budget)
export const MAX_STORED_FRAME_SAMPLES = 3600
export const MAX_HISTORY_RUNS = 10
export const DURATION_OPTIONS_SEC = [3, 5, 8, 10] as const

export const GPU_LOAD_PRESETS: readonly GpuLoadPreset[] = [
  { id: 'light', shaderIterations: 18, particleCount: 24, renderScale: 0.75, defaultDurationSec: 5 },
  { id: 'medium', shaderIterations: 56, particleCount: 64, renderScale: 1.0, defaultDurationSec: 5 },
  { id: 'heavy', shaderIterations: 120, particleCount: 120, renderScale: 1.25, defaultDurationSec: 5 },
] as const

export const EXTENSION_CATEGORIES: readonly ExtensionCategory[] = [
  'compression',
  'textures',
  'geometry',
  'debug',
  'other',
] as const

const MASKED_VENDOR_PATTERNS = [
  /^$/,
  /^webkit$/i,
  /^webkit\s+webgl$/i,
  /^mozilla$/i,
  /^unknown$/i,
  /^disabled$/i,
  /^unavailable$/i,
  /^n\/a$/i,
]

const MASKED_RENDERER_PATTERNS = [
  /^$/,
  /^webkit\s+webgl$/i,
  /^mozilla$/i,
  /^unknown$/i,
  /^disabled$/i,
  /^unavailable$/i,
  /^n\/a$/i,
  /^angle$/i,
]

const SOFTWARE_RENDERER_PATTERNS = [
  /swiftshader/i,
  /llvmpipe/i,
  /softpipe/i,
  /software/i,
  /basic render driver/i,
  /mesa offscreen/i,
  /warp/i,
  /subzero/i,
]

export function getLoadPreset(id: GpuLoadPresetId): GpuLoadPreset {
  return GPU_LOAD_PRESETS.find((item) => item.id === id) ?? GPU_LOAD_PRESETS[1]
}

export function isValidFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isValidPositiveNumber(value: unknown): value is number {
  return isValidFiniteNumber(value) && value > 0
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  if (min > max) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

export function normalizeDurationSec(value: unknown, fallback: number = 5): number {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return fallback
  return clamp(Math.round(num), 1, 60)
}

export function computeProgressPercent(elapsedMs: unknown, totalMs: unknown): number {
  if (!isValidPositiveNumber(totalMs) || !isValidFiniteNumber(elapsedMs)) return 0
  return clamp((elapsedMs / totalMs) * 100, 0, 100)
}

/**
 * Converts a frame duration in milliseconds to clamped FPS.
 * Returns null for NaN, Infinity, zero, negative, or non-numeric inputs.
 */
export function frameTimeMsToFps(
  frameTimeMs: unknown,
  options: FpsConversionOptions = {}
): number | null {
  if (!isValidPositiveNumber(frameTimeMs)) return null
  const minFps = isValidPositiveNumber(options.minFps) ? options.minFps : DEFAULT_MIN_FPS
  const maxFps = isValidPositiveNumber(options.maxFps) ? options.maxFps : DEFAULT_MAX_FPS
  const raw = 1000 / frameTimeMs
  if (!Number.isFinite(raw)) return null
  return clamp(raw, minFps, Math.max(minFps, maxFps))
}

export function classifyFpsTier(fps: unknown): FpsTier {
  if (!isValidPositiveNumber(fps)) return 'unknown'
  if (fps >= 100) return 'ultra'
  if (fps >= 55) return 'smooth'
  if (fps >= 40) return 'good'
  if (fps >= 24) return 'playable'
  return 'low'
}

export function classifyCapabilityTier(score: unknown): GpuTier {
  if (!isValidFiniteNumber(score) || score < 0) return 'unknown'
  if (score >= 90) return 'S'
  if (score >= 75) return 'A'
  if (score >= 55) return 'B'
  if (score >= 35) return 'C'
  return 'D'
}

function percentileSorted(sorted: readonly number[], p: number): number | null {
  if (sorted.length === 0) return null
  const ratio = clamp(p, 0, 1)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(ratio * sorted.length) - 1))
  return sorted[idx]
}

function medianSorted(sorted: readonly number[]): number | null {
  if (sorted.length === 0) return null
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Summarizes frame time samples (in ms) with invalid-input filtering, percentiles,
 * 1% low FPS, jitter (population stdDev), drop ratio, and FPS tier classification.
 */
export function summarizeFrameTimes(
  samples: readonly unknown[],
  options: FrameSummaryOptions = {}
): FrameTimeSummary {
  const dropThresholdMs = isValidPositiveNumber(options.dropThresholdMs)
    ? options.dropThresholdMs
    : DEFAULT_DROP_THRESHOLD_MS
  const minFps = isValidPositiveNumber(options.minFps) ? options.minFps : DEFAULT_MIN_FPS
  const maxFps = isValidPositiveNumber(options.maxFps) ? options.maxFps : DEFAULT_MAX_FPS

  if (!Array.isArray(samples) || samples.length === 0) {
    return {
      validCount: 0,
      invalidCount: 0,
      totalDurationMs: 0,
      avgFrameMs: null,
      medianFrameMs: null,
      minFrameMs: null,
      maxFrameMs: null,
      p95FrameMs: null,
      p99FrameMs: null,
      jitterMs: null,
      avgFps: null,
      medianFps: null,
      minFps: null,
      maxFps: null,
      onePercentLowFps: null,
      droppedCount: 0,
      dropRatePercent: null,
      tier: 'unknown',
    }
  }

  const valid: number[] = []
  let invalidCount = 0
  for (const item of samples) {
    if (isValidPositiveNumber(item)) {
      valid.push(item)
    } else {
      invalidCount += 1
    }
  }

  if (valid.length === 0) {
    return {
      validCount: 0,
      invalidCount,
      totalDurationMs: 0,
      avgFrameMs: null,
      medianFrameMs: null,
      minFrameMs: null,
      maxFrameMs: null,
      p95FrameMs: null,
      p99FrameMs: null,
      jitterMs: null,
      avgFps: null,
      medianFps: null,
      minFps: null,
      maxFps: null,
      onePercentLowFps: null,
      droppedCount: 0,
      dropRatePercent: null,
      tier: 'unknown',
    }
  }

  const sorted = [...valid].sort((a, b) => a - b)
  const totalDurationMs = valid.reduce((sum, v) => sum + v, 0)
  const avgFrameMs = totalDurationMs / valid.length
  const medianFrameMs = medianSorted(sorted)
  const minFrameMs = sorted[0]
  const maxFrameMs = sorted[sorted.length - 1]
  const p95FrameMs = percentileSorted(sorted, 0.95)
  const p99FrameMs = percentileSorted(sorted, 0.99)

  const variance =
    valid.reduce((sum, v) => {
      const diff = v - avgFrameMs
      return sum + diff * diff
    }, 0) / valid.length
  const jitterMs = Math.sqrt(variance)

  const avgFps = frameTimeMsToFps(avgFrameMs, { minFps, maxFps })
  const medianFps = frameTimeMsToFps(medianFrameMs, { minFps, maxFps })
  const minFpsVal = frameTimeMsToFps(maxFrameMs, { minFps, maxFps })
  const maxFpsVal = frameTimeMsToFps(minFrameMs, { minFps, maxFps })

  // 1% low FPS = average frame time of the slowest 1% frames (at least 1 frame)
  const slowCount = Math.max(1, Math.ceil(sorted.length * 0.01))
  const slowSlice = sorted.slice(sorted.length - slowCount)
  const slowAvgMs = slowSlice.reduce((sum, v) => sum + v, 0) / slowSlice.length
  const onePercentLowFps = frameTimeMsToFps(slowAvgMs, { minFps, maxFps })

  const droppedCount = valid.filter((v) => v > dropThresholdMs).length
  const dropRatePercent = (droppedCount / valid.length) * 100

  return {
    validCount: valid.length,
    invalidCount,
    totalDurationMs,
    avgFrameMs,
    medianFrameMs,
    minFrameMs,
    maxFrameMs,
    p95FrameMs,
    p99FrameMs,
    jitterMs,
    avgFps,
    medianFps,
    minFps: minFpsVal,
    maxFps: maxFpsVal,
    onePercentLowFps,
    droppedCount,
    dropRatePercent,
    tier: classifyFpsTier(avgFps),
  }
}

export function classifyExtension(name: unknown): ExtensionCategory {
  if (typeof name !== 'string') return 'other'
  const lower = name.trim().toLowerCase()
  if (!lower) return 'other'

  if (
    lower.includes('compressed_texture') ||
    lower.includes('texture_compression')
  ) {
    return 'compression'
  }

  if (
    lower.includes('texture') ||
    lower.includes('color_buffer') ||
    lower.includes('srgb') ||
    lower.includes('anisotropic') ||
    lower.includes('float_blend') ||
    lower.includes('standard_derivatives') ||
    lower.includes('depth_buffer')
  ) {
    return 'textures'
  }

  if (
    lower.includes('instanced') ||
    lower.includes('vertex_array_object') ||
    lower.includes('element_index_uint') ||
    lower.includes('draw_buffers') ||
    lower.includes('multi_draw') ||
    lower.includes('multiview') ||
    lower.includes('frag_depth') ||
    lower.includes('shader_texture_lod') ||
    lower.includes('disjoint_timer_query') ||
    lower.includes('polygon_mode') ||
    lower.includes('clip_control') ||
    lower.includes('provoking_vertex')
  ) {
    return 'geometry'
  }

  if (
    lower.includes('debug') ||
    lower.includes('lose_context') ||
    lower.includes('parallel_shader_compile') ||
    lower.includes('noperspective')
  ) {
    return 'debug'
  }

  return 'other'
}

export function analyzeExtensions(rawExtensions: unknown): ExtensionAnalysis {
  const counts: Record<ExtensionCategory, number> = {
    compression: 0,
    textures: 0,
    geometry: 0,
    debug: 0,
    other: 0,
  }

  const emptyHighlights: ExtensionHighlights = {
    hasDebugRendererInfo: false,
    hasAnisotropy: false,
    hasFloatTextures: false,
    hasHalfFloatTextures: false,
    hasColorBufferFloat: false,
    hasDepthTexture: false,
    hasInstancing: false,
    hasVao: false,
    hasDrawBuffers: false,
    hasCompressedTextures: false,
    hasParallelCompile: false,
    hasLoseContext: false,
  }

  if (!Array.isArray(rawExtensions) || rawExtensions.length === 0) {
    return { total: 0, entries: [], counts, highlights: emptyHighlights }
  }

  const seen = new Set<string>()
  const entries: ExtensionEntry[] = []

  for (const raw of rawExtensions) {
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const category = classifyExtension(trimmed)
    counts[category] += 1
    entries.push({ name: trimmed, category })
  }

  entries.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))

  const lowerNames = Array.from(seen)
  const hasMatch = (fn: (n: string) => boolean) => lowerNames.some(fn)

  const highlights: ExtensionHighlights = {
    hasDebugRendererInfo: hasMatch((n) => n === 'webgl_debug_renderer_info'),
    hasAnisotropy: hasMatch((n) => n.includes('texture_filter_anisotropic')),
    hasFloatTextures: hasMatch((n) => n.includes('oes_texture_float')),
    hasHalfFloatTextures: hasMatch((n) => n.includes('oes_texture_half_float')),
    hasColorBufferFloat: hasMatch((n) => n.includes('color_buffer_float')),
    hasDepthTexture: hasMatch((n) => n.includes('depth_texture')),
    hasInstancing: hasMatch((n) => n.includes('instanced_arrays')),
    hasVao: hasMatch((n) => n.includes('vertex_array_object')),
    hasDrawBuffers: hasMatch((n) => n.includes('draw_buffers')),
    hasCompressedTextures: counts.compression > 0,
    hasParallelCompile: hasMatch((n) => n.includes('parallel_shader_compile')),
    hasLoseContext: hasMatch((n) => n === 'webgl_lose_context'),
  }

  return {
    total: entries.length,
    entries,
    counts,
    highlights,
  }
}

export function filterExtensions(
  entries: readonly ExtensionEntry[],
  query: string = '',
  category: ExtensionCategory | 'all' = 'all'
): ExtensionEntry[] {
  if (!Array.isArray(entries)) return []
  const normalizedQuery = typeof query === 'string' ? query.trim().toLowerCase() : ''
  return entries.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false
    if (!normalizedQuery) return true
    return entry.name.toLowerCase().includes(normalizedQuery)
  })
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function detectRendererPrivacy(
  vendor: unknown,
  renderer: unknown,
  unmaskedVendor?: unknown,
  unmaskedRenderer?: unknown
): RendererPrivacyInfo {
  const v = cleanString(vendor)
  const r = cleanString(renderer)
  const uv = cleanString(unmaskedVendor)
  const ur = cleanString(unmaskedRenderer)

  const hasUnmaskedVendor = uv.length > 0 && !MASKED_VENDOR_PATTERNS.some((p) => p.test(uv))
  const hasUnmaskedRenderer = ur.length > 0 && !MASKED_RENDERER_PATTERNS.some((p) => p.test(ur))
  const hasUnmaskedInfo = hasUnmaskedVendor || hasUnmaskedRenderer

  const effectiveVendor = hasUnmaskedVendor ? uv : v
  const effectiveRenderer = hasUnmaskedRenderer ? ur : r

  const vendorMasked = MASKED_VENDOR_PATTERNS.some((p) => p.test(effectiveVendor))
  const rendererMasked = MASKED_RENDERER_PATTERNS.some((p) => p.test(effectiveRenderer))
  const isMasked = !hasUnmaskedInfo && (vendorMasked || rendererMasked)

  const probeTarget = `${ur} ${r} ${effectiveRenderer}`
  const isSoftwareRenderer = SOFTWARE_RENDERER_PATTERNS.some((p) => p.test(probeTarget))

  return {
    vendor: v,
    renderer: r,
    unmaskedVendor: uv,
    unmaskedRenderer: ur,
    effectiveVendor,
    effectiveRenderer,
    isMasked,
    hasUnmaskedInfo,
    isSoftwareRenderer,
  }
}

export function createEmptyLimits(): GpuLimits {
  return {
    maxTextureSize: null,
    maxCubeMapTextureSize: null,
    maxRenderbufferSize: null,
    maxVertexAttribs: null,
    maxVertexUniformVectors: null,
    maxFragmentUniformVectors: null,
    maxVaryingVectors: null,
    maxCombinedTextureImageUnits: null,
    maxVertexTextureImageUnits: null,
    maxTextureImageUnits: null,
    maxViewportDims: null,
    aliasedLineWidthRange: null,
    aliasedPointSizeRange: null,
    maxTextureMaxAnisotropy: null,
    maxSamples: null,
    max3dTextureSize: null,
    maxArrayTextureLayers: null,
    maxColorAttachments: null,
    maxDrawBuffers: null,
    maxUniformBufferBindings: null,
  }
}

export function evaluateGpuCapabilities(input: {
  webgl1Supported: boolean
  webgl2Supported: boolean
  activeContext: 'webgl2' | 'webgl1' | 'none'
  limits: GpuLimits
  extensions: ExtensionAnalysis
  privacy: RendererPrivacyInfo
  hasWebGpuApi: boolean
}): { score: number | null; tier: GpuTier; checklist: CapabilityCheckItem[] } {
  const { webgl1Supported, webgl2Supported, activeContext, limits, extensions, hasWebGpuApi } =
    input
  const h = extensions.highlights
  const isWebgl2 = activeContext === 'webgl2'

  const maxTex = isValidPositiveNumber(limits.maxTextureSize) ? limits.maxTextureSize : 0
  const maxRb = isValidPositiveNumber(limits.maxRenderbufferSize) ? limits.maxRenderbufferSize : 0
  const maxTexUnits = isValidPositiveNumber(limits.maxCombinedTextureImageUnits)
    ? limits.maxCombinedTextureImageUnits
    : 0
  const maxAniso = isValidPositiveNumber(limits.maxTextureMaxAnisotropy)
    ? limits.maxTextureMaxAnisotropy
    : 0

  const checklist: CapabilityCheckItem[] = [
    {
      id: 'webgl1',
      status: webgl1Supported ? 'supported' : 'missing',
      detail: webgl1Supported ? 'WebGL 1.0' : '—',
    },
    {
      id: 'webgl2',
      status: webgl2Supported ? 'supported' : 'missing',
      detail: webgl2Supported ? 'WebGL 2.0' : '—',
    },
    {
      id: 'debugRendererInfo',
      status: input.privacy.hasUnmaskedInfo
        ? 'supported'
        : h.hasDebugRendererInfo
          ? 'partial'
          : 'missing',
      detail: input.privacy.hasUnmaskedInfo
        ? 'Unmasked'
        : h.hasDebugRendererInfo
          ? 'Masked'
          : 'Restricted',
    },
    {
      id: 'highResTexture',
      status:
        maxTex >= 16384
          ? 'supported'
          : maxTex >= 8192
            ? 'partial'
            : maxTex > 0
              ? 'missing'
              : 'unknown',
      detail: maxTex > 0 ? `${maxTex} px` : '—',
    },
    {
      id: 'anisotropy',
      status: h.hasAnisotropy ? (maxAniso >= 16 ? 'supported' : 'partial') : 'missing',
      detail: maxAniso > 0 ? `${maxAniso}×` : '—',
    },
    {
      id: 'instancing',
      status: isWebgl2 || h.hasInstancing ? 'supported' : 'missing',
      detail: isWebgl2 ? 'Core (WebGL2)' : h.hasInstancing ? 'Extension' : '—',
    },
    {
      id: 'vao',
      status: isWebgl2 || h.hasVao ? 'supported' : 'missing',
      detail: isWebgl2 ? 'Core (WebGL2)' : h.hasVao ? 'Extension' : '—',
    },
    {
      id: 'floatTexture',
      status: isWebgl2 || h.hasFloatTextures ? 'supported' : h.hasHalfFloatTextures ? 'partial' : 'missing',
      detail: isWebgl2
        ? 'Core (WebGL2)'
        : h.hasFloatTextures
          ? 'Float'
          : h.hasHalfFloatTextures
            ? 'Half-Float'
            : '—',
    },
    {
      id: 'colorBufferFloat',
      status: h.hasColorBufferFloat ? 'supported' : 'missing',
      detail: h.hasColorBufferFloat ? 'Supported' : '—',
    },
    {
      id: 'depthTexture',
      status: isWebgl2 || h.hasDepthTexture ? 'supported' : 'missing',
      detail: isWebgl2 ? 'Core (WebGL2)' : h.hasDepthTexture ? 'Extension' : '—',
    },
    {
      id: 'compressedTextures',
      status: h.hasCompressedTextures ? 'supported' : 'missing',
      detail: `${extensions.counts.compression}`,
    },
    {
      id: 'webgpuApi',
      status: hasWebGpuApi ? 'supported' : 'missing',
      detail: hasWebGpuApi ? 'navigator.gpu' : '—',
    },
  ]

  if (activeContext === 'none') {
    return { score: null, tier: 'unknown', checklist }
  }

  let score = 0
  // Context version (30 pts)
  if (webgl2Supported) score += 30
  else if (webgl1Supported) score += 15

  // Max texture size (20 pts)
  if (maxTex >= 16384) score += 20
  else if (maxTex >= 8192) score += 15
  else if (maxTex >= 4096) score += 10
  else if (maxTex >= 2048) score += 5

  // Renderbuffer & combined texture units (15 pts)
  if (maxRb >= 16384) score += 8
  else if (maxRb >= 8192) score += 6
  else if (maxRb >= 4096) score += 4
  else if (maxRb >= 2048) score += 2

  if (maxTexUnits >= 32) score += 7
  else if (maxTexUnits >= 16) score += 5
  else if (maxTexUnits >= 8) score += 3

  // Modern extensions & WebGL2 capabilities (25 pts)
  if (h.hasAnisotropy) score += maxAniso >= 16 ? 5 : 3
  if (isWebgl2 || h.hasInstancing) score += 4
  if (isWebgl2 || h.hasVao) score += 3
  if (isWebgl2 || h.hasFloatTextures) score += 4
  if (h.hasColorBufferFloat) score += 4
  if (h.hasCompressedTextures) score += 5

  // Bonus features (10 pts)
  if (isWebgl2 && isValidPositiveNumber(limits.maxSamples) && limits.maxSamples >= 4) score += 4
  if (hasWebGpuApi) score += 3
  if (extensions.total >= 20) score += 3
  else if (extensions.total >= 10) score += 2
  else if (extensions.total > 0) score += 1

  const clamped = clamp(Math.round(score), 0, 100)
  return {
    score: clamped,
    tier: classifyCapabilityTier(clamped),
    checklist,
  }
}

export function formatNumber(value: number | null | undefined, digits: number = 0): string {
  if (!isValidFiniteNumber(value)) return '—'
  return value.toFixed(digits)
}

export function formatFps(value: number | null | undefined): string {
  if (!isValidPositiveNumber(value)) return '—'
  return value >= 100 ? value.toFixed(0) : value.toFixed(1)
}

export function formatMs(value: number | null | undefined): string {
  if (!isValidFiniteNumber(value) || value < 0) return '—'
  return `${value.toFixed(2)} ms`
}

export function formatPair(pair: [number, number] | null | undefined): string {
  if (!pair || pair.length !== 2) return '—'
  if (!isValidFiniteNumber(pair[0]) || !isValidFiniteNumber(pair[1])) return '—'
  return `${pair[0]} × ${pair[1]}`
}

export function formatRange(range: [number, number] | null | undefined): string {
  if (!range || range.length !== 2) return '—'
  if (!isValidFiniteNumber(range[0]) || !isValidFiniteNumber(range[1])) return '—'
  return `${range[0]} – ${range[1]}`
}

export function buildGpuReport(
  capability: GpuCapabilitySnapshot,
  loadRun: GpuLoadRunResult | null,
  locale: ReportLocale = 'zh-CN'
): string {
  const labels = {
    'zh-CN': {
      title: 'DevToolBox GPU 测试报告',
      disclaimer:
        '注意：本报告为本机浏览器估算结果，受显示器刷新率上限、驱动、后台负载与省电模式影响，非专业硬件跑分。',
      context: 'WebGL 上下文',
      version: 'GL 版本',
      glsl: 'GLSL 版本',
      vendor: '厂商 (Vendor)',
      renderer: '渲染器 (Renderer)',
      masked: '浏览器隐私限制，已隐藏真实 GPU 名称',
      software: '检测到软件渲染器（未启用硬件加速或为虚拟渲染）',
      score: '能力评分',
      webgpu: 'WebGPU API',
      limits: '关键上限参数',
      maxTex: '最大纹理尺寸',
      maxCube: '最大立方体纹理',
      maxRb: '最大渲染缓冲',
      maxAniso: '最大各向异性',
      maxUnits: '最大纹理单元(总)',
      maxViewport: '最大视口尺寸',
      extensions: '支持扩展数',
      loadTitle: '图形负载帧率测试',
      preset: '负载档位',
      backend: '渲染后端',
      resolution: '画布分辨率',
      avgFps: '平均 FPS',
      medianFps: '中位 FPS',
      lowFps: '1% Low FPS',
      frameTime: '平均 / P95 帧时间',
      jitter: '帧时间抖动 (StdDev)',
      drops: '掉帧数 (占比)',
      yes: '可用',
      no: '不可用',
    },
    'en-US': {
      title: 'DevToolBox GPU Test Report',
      disclaimer:
        'Note: Local browser estimate only. Results are capped by display refresh rate and affected by drivers, background load, and power-saving mode (not a professional hardware benchmark).',
      context: 'WebGL Context',
      version: 'GL Version',
      glsl: 'GLSL Version',
      vendor: 'Vendor',
      renderer: 'Renderer',
      masked: 'Masked or restricted by browser privacy policy',
      software: 'Software renderer detected (hardware acceleration may be disabled)',
      score: 'Capability Score',
      webgpu: 'WebGPU API',
      limits: 'Key Limits',
      maxTex: 'Max Texture Size',
      maxCube: 'Max Cube Map Size',
      maxRb: 'Max Renderbuffer Size',
      maxAniso: 'Max Anisotropy',
      maxUnits: 'Max Combined Texture Units',
      maxViewport: 'Max Viewport Dims',
      extensions: 'Supported Extensions',
      loadTitle: 'Render Load FPS Test',
      preset: 'Load Preset',
      backend: 'Render Backend',
      resolution: 'Canvas Resolution',
      avgFps: 'Average FPS',
      medianFps: 'Median FPS',
      lowFps: '1% Low FPS',
      frameTime: 'Avg / P95 Frame Time',
      jitter: 'Frame Jitter (StdDev)',
      drops: 'Dropped Frames (Ratio)',
      yes: 'Available',
      no: 'Unavailable',
    },
    'ja-JP': {
      title: 'DevToolBox GPU テストレポート',
      disclaimer:
        '注意：本レポートはブラウザ内の推定値です。リフレッシュレート上限、ドライバ、負荷、省電力モードの影響を受けます（専門ベンチマークではありません）。',
      context: 'WebGL コンテキスト',
      version: 'GL バージョン',
      glsl: 'GLSL バージョン',
      vendor: 'ベンダー',
      renderer: 'レンダラー',
      masked: 'ブラウザのプライバシー制限により詳細情報を取得できません',
      software: 'ソフトウェアレンダラーを検出（ハードウェアアクセラレーション無効の可能性）',
      score: '機能スコア',
      webgpu: 'WebGPU API',
      limits: '主な上限パラメータ',
      maxTex: '最大テクスチャサイズ',
      maxCube: '最大キューブマップ',
      maxRb: '最大レンダーバッファ',
      maxAniso: '最大異方性フィルタ',
      maxUnits: '最大テクスチャユニット(合計)',
      maxViewport: '最大ビューポート',
      extensions: '対応拡張機能数',
      loadTitle: '描画負荷 FPS テスト',
      preset: '負荷プリセット',
      backend: '描画バックエンド',
      resolution: 'キャンバス解像度',
      avgFps: '平均 FPS',
      medianFps: '中央値 FPS',
      lowFps: '1% Low FPS',
      frameTime: '平均 / P95 フレーム時間',
      jitter: 'フレームジッター (StdDev)',
      drops: 'ドロップフレーム (割合)',
      yes: '利用可',
      no: '利用不可',
    },
  }[locale]

  const lines: string[] = [
    labels.title,
    '='.repeat(labels.title.length),
    labels.disclaimer,
    '',
    `${labels.context}: ${capability.activeContext}`,
    `${labels.version}: ${capability.version || '—'}`,
    `${labels.glsl}: ${capability.shadingLanguageVersion || '—'}`,
    `${labels.vendor}: ${capability.privacy.effectiveVendor || '—'}${capability.privacy.isMasked ? ` (${labels.masked})` : ''}`,
    `${labels.renderer}: ${capability.privacy.effectiveRenderer || '—'}${capability.privacy.isSoftwareRenderer ? ` [${labels.software}]` : ''}`,
    `${labels.score}: ${capability.score !== null ? `${capability.score}/100 (${capability.tier})` : '—'}`,
    `${labels.webgpu}: ${capability.hasWebGpuApi ? labels.yes : labels.no}`,
    '',
    `[${labels.limits}]`,
    `${labels.maxTex}: ${formatNumber(capability.limits.maxTextureSize)}`,
    `${labels.maxCube}: ${formatNumber(capability.limits.maxCubeMapTextureSize)}`,
    `${labels.maxRb}: ${formatNumber(capability.limits.maxRenderbufferSize)}`,
    `${labels.maxAniso}: ${capability.limits.maxTextureMaxAnisotropy ? `${capability.limits.maxTextureMaxAnisotropy}×` : '—'}`,
    `${labels.maxUnits}: ${formatNumber(capability.limits.maxCombinedTextureImageUnits)}`,
    `${labels.maxViewport}: ${formatPair(capability.limits.maxViewportDims)}`,
    `${labels.extensions}: ${capability.extensions.total} (compression:${capability.extensions.counts.compression}, textures:${capability.extensions.counts.textures}, geometry:${capability.extensions.counts.geometry}, debug:${capability.extensions.counts.debug}, other:${capability.extensions.counts.other})`,
  ]

  if (loadRun) {
    lines.push(
      '',
      `[${labels.loadTitle}]`,
      `${labels.preset}: ${loadRun.preset} (${loadRun.durationSec}s)`,
      `${labels.backend}: ${loadRun.backend}`,
      `${labels.resolution}: ${loadRun.canvasWidth} × ${loadRun.canvasHeight}`,
      `${labels.avgFps}: ${formatFps(loadRun.summary.avgFps)} (${loadRun.summary.tier})`,
      `${labels.medianFps}: ${formatFps(loadRun.summary.medianFps)}`,
      `${labels.lowFps}: ${formatFps(loadRun.summary.onePercentLowFps)}`,
      `${labels.frameTime}: ${formatMs(loadRun.summary.avgFrameMs)} / ${formatMs(loadRun.summary.p95FrameMs)}`,
      `${labels.jitter}: ${formatMs(loadRun.summary.jitterMs)}`,
      `${labels.drops}: ${loadRun.summary.droppedCount} (${loadRun.summary.dropRatePercent !== null ? `${loadRun.summary.dropRatePercent.toFixed(1)}%` : '—'})`
    )
  }

  return lines.join('\n')
}

function safeGetParamNumber(gl: WebGLRenderingContext | WebGL2RenderingContext, pname: number): number | null {
  try {
    const val = gl.getParameter(pname)
    return isValidFiniteNumber(val) ? val : null
  } catch {
    return null
  }
}

function safeGetParamPair(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  pname: number
): [number, number] | null {
  try {
    const val = gl.getParameter(pname)
    if (val && typeof val === 'object' && 'length' in val) {
      const arr = val as ArrayLike<unknown>
      if (typeof arr.length === 'number' && arr.length >= 2) {
        const a = Number(arr[0])
        const b = Number(arr[1])
        if (Number.isFinite(a) && Number.isFinite(b)) return [a, b]
      }
    }
    return null
  } catch {
    return null
  }
}

function safeGetParamString(gl: WebGLRenderingContext | WebGL2RenderingContext, pname: number): string {
  try {
    const val = gl.getParameter(pname)
    return typeof val === 'string' ? val.trim() : ''
  } catch {
    return ''
  }
}

function releaseContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null) {
  if (!gl) return
  try {
    const ext = gl.getExtension('WEBGL_lose_context')
    if (ext && typeof ext.loseContext === 'function') {
      ext.loseContext()
    }
  } catch {
    // Ignore cleanup errors
  }
}

function testContextSupport(contextName: 'webgl2' | 'webgl'): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const gl = canvas.getContext(contextName) as WebGLRenderingContext | WebGL2RenderingContext | null
    const ok = Boolean(gl)
    releaseContext(gl)
    return ok
  } catch {
    return false
  }
}

/**
 * Probes WebGL/WebGL2 capabilities in the current browser safely.
 * Returns a clean fallback snapshot when called outside a browser or when WebGL is unavailable.
 */
export function probeWebglCapabilities(): GpuCapabilitySnapshot {
  const hasWebGpuApi =
    typeof navigator !== 'undefined' &&
    'gpu' in navigator &&
    Boolean((navigator as { gpu?: unknown }).gpu)

  if (typeof document === 'undefined') {
    const privacy = detectRendererPrivacy('', '')
    const extensions = analyzeExtensions([])
    const limits = createEmptyLimits()
    const evaluated = evaluateGpuCapabilities({
      webgl1Supported: false,
      webgl2Supported: false,
      activeContext: 'none',
      limits,
      extensions,
      privacy,
      hasWebGpuApi,
    })
    return {
      webgl1Supported: false,
      webgl2Supported: false,
      activeContext: 'none',
      version: '',
      shadingLanguageVersion: '',
      privacy,
      limits,
      attributes: {
        alpha: null,
        antialias: null,
        depth: null,
        stencil: null,
        preserveDrawingBuffer: null,
        powerPreference: null,
        desynchronized: null,
      },
      extensions,
      hasWebGpuApi,
      ...evaluated,
    }
  }

  let canvas: HTMLCanvasElement | null = null
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  let activeContext: 'webgl2' | 'webgl1' | 'none' = 'none'
  let webgl2Supported = false
  let webgl1Supported = false

  try {
    canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' }) as WebGL2RenderingContext | null
    if (gl) {
      activeContext = 'webgl2'
      webgl2Supported = true
      webgl1Supported = testContextSupport('webgl')
    } else {
      gl = (canvas.getContext('webgl', { powerPreference: 'high-performance' }) ||
        canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
      if (gl) {
        activeContext = 'webgl1'
        webgl1Supported = true
      }
    }
  } catch {
    gl = null
    activeContext = 'none'
  }

  if (!gl || activeContext === 'none') {
    const privacy = detectRendererPrivacy('', '')
    const extensions = analyzeExtensions([])
    const limits = createEmptyLimits()
    const evaluated = evaluateGpuCapabilities({
      webgl1Supported,
      webgl2Supported,
      activeContext: 'none',
      limits,
      extensions,
      privacy,
      hasWebGpuApi,
    })
    return {
      webgl1Supported,
      webgl2Supported,
      activeContext: 'none',
      version: '',
      shadingLanguageVersion: '',
      privacy,
      limits,
      attributes: {
        alpha: null,
        antialias: null,
        depth: null,
        stencil: null,
        preserveDrawingBuffer: null,
        powerPreference: null,
        desynchronized: null,
      },
      extensions,
      hasWebGpuApi,
      ...evaluated,
    }
  }

  try {
    const version = safeGetParamString(gl, gl.VERSION)
    const shadingLanguageVersion = safeGetParamString(gl, gl.SHADING_LANGUAGE_VERSION)
    const vendor = safeGetParamString(gl, gl.VENDOR)
    const renderer = safeGetParamString(gl, gl.RENDERER)

    let unmaskedVendor = ''
    let unmaskedRenderer = ''
    try {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
      if (debugInfo) {
        unmaskedVendor = safeGetParamString(gl, debugInfo.UNMASKED_VENDOR_WEBGL)
        unmaskedRenderer = safeGetParamString(gl, debugInfo.UNMASKED_RENDERER_WEBGL)
      }
    } catch {
      // Privacy restriction or extension unavailable
    }

    let rawExtensions: string[] = []
    try {
      const extList = gl.getSupportedExtensions()
      if (Array.isArray(extList)) rawExtensions = extList
    } catch {
      rawExtensions = []
    }

    const extensions = analyzeExtensions(rawExtensions)
    const privacy = detectRendererPrivacy(vendor, renderer, unmaskedVendor, unmaskedRenderer)

    let maxAniso: number | null = null
    try {
      const anisoExt =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
      if (anisoExt && typeof anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT === 'number') {
        maxAniso = safeGetParamNumber(gl, anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)
      }
    } catch {
      maxAniso = null
    }

    const isGl2 = activeContext === 'webgl2'
    const gl2 = isGl2 ? (gl as WebGL2RenderingContext) : null

    const limits: GpuLimits = {
      maxTextureSize: safeGetParamNumber(gl, gl.MAX_TEXTURE_SIZE),
      maxCubeMapTextureSize: safeGetParamNumber(gl, gl.MAX_CUBE_MAP_TEXTURE_SIZE),
      maxRenderbufferSize: safeGetParamNumber(gl, gl.MAX_RENDERBUFFER_SIZE),
      maxVertexAttribs: safeGetParamNumber(gl, gl.MAX_VERTEX_ATTRIBS),
      maxVertexUniformVectors: safeGetParamNumber(gl, gl.MAX_VERTEX_UNIFORM_VECTORS),
      maxFragmentUniformVectors: safeGetParamNumber(gl, gl.MAX_FRAGMENT_UNIFORM_VECTORS),
      maxVaryingVectors: safeGetParamNumber(gl, gl.MAX_VARYING_VECTORS),
      maxCombinedTextureImageUnits: safeGetParamNumber(gl, gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),
      maxVertexTextureImageUnits: safeGetParamNumber(gl, gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),
      maxTextureImageUnits: safeGetParamNumber(gl, gl.MAX_TEXTURE_IMAGE_UNITS),
      maxViewportDims: safeGetParamPair(gl, gl.MAX_VIEWPORT_DIMS),
      aliasedLineWidthRange: safeGetParamPair(gl, gl.ALIASED_LINE_WIDTH_RANGE),
      aliasedPointSizeRange: safeGetParamPair(gl, gl.ALIASED_POINT_SIZE_RANGE),
      maxTextureMaxAnisotropy: maxAniso,
      maxSamples: gl2 ? safeGetParamNumber(gl2, gl2.MAX_SAMPLES) : null,
      max3dTextureSize: gl2 ? safeGetParamNumber(gl2, gl2.MAX_3D_TEXTURE_SIZE) : null,
      maxArrayTextureLayers: gl2 ? safeGetParamNumber(gl2, gl2.MAX_ARRAY_TEXTURE_LAYERS) : null,
      maxColorAttachments: gl2 ? safeGetParamNumber(gl2, gl2.MAX_COLOR_ATTACHMENTS) : null,
      maxDrawBuffers: gl2 ? safeGetParamNumber(gl2, gl2.MAX_DRAW_BUFFERS) : null,
      maxUniformBufferBindings: gl2 ? safeGetParamNumber(gl2, gl2.MAX_UNIFORM_BUFFER_BINDINGS) : null,
    }

    const attrs = gl.getContextAttributes?.() ?? null
    const attributes: GpuContextAttributes = {
      alpha: typeof attrs?.alpha === 'boolean' ? attrs.alpha : null,
      antialias: typeof attrs?.antialias === 'boolean' ? attrs.antialias : null,
      depth: typeof attrs?.depth === 'boolean' ? attrs.depth : null,
      stencil: typeof attrs?.stencil === 'boolean' ? attrs.stencil : null,
      preserveDrawingBuffer:
        typeof attrs?.preserveDrawingBuffer === 'boolean' ? attrs.preserveDrawingBuffer : null,
      powerPreference:
        typeof (attrs as { powerPreference?: unknown } | null)?.powerPreference === 'string'
          ? ((attrs as { powerPreference: string }).powerPreference)
          : null,
      desynchronized:
        typeof (attrs as { desynchronized?: unknown } | null)?.desynchronized === 'boolean'
          ? ((attrs as { desynchronized: boolean }).desynchronized)
          : null,
    }

    const evaluated = evaluateGpuCapabilities({
      webgl1Supported,
      webgl2Supported,
      activeContext,
      limits,
      extensions,
      privacy,
      hasWebGpuApi,
    })

    return {
      webgl1Supported,
      webgl2Supported,
      activeContext,
      version,
      shadingLanguageVersion,
      privacy,
      limits,
      attributes,
      extensions,
      hasWebGpuApi,
      ...evaluated,
    }
  } finally {
    releaseContext(gl)
  }
}
