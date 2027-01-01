import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DURATION_OPTIONS_SEC,
  EXTENSION_CATEGORIES,
  GPU_LOAD_PRESETS,
  MAX_HISTORY_RUNS,
  MAX_STORED_FRAME_SAMPLES,
  buildGpuReport,
  computeProgressPercent,
  filterExtensions,
  formatFps,
  formatMs,
  formatNumber,
  formatPair,
  formatRange,
  getLoadPreset,
  normalizeDurationSec,
  probeWebglCapabilities,
  summarizeFrameTimes,
  type CapabilityCheckItem,
  type CapabilityStatus,
  type ExtensionCategory,
  type FpsTier,
  type GpuCapabilitySnapshot,
  type GpuLoadPresetId,
  type GpuLoadRunResult,
  type GpuTier,
  type WebglBackend,
} from '../../lib/gpuTest'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircuitBoard,
  Copy,
  History,
  Info,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  XCircle,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  disclaimerTitle: string
  disclaimerBody: string
  detectBtn: string
  redetectBtn: string
  copyReportBtn: string
  copiedBtn: string
  noWebglTitle: string
  noWebglBody: string
  overviewTitle: string
  contextLabel: string
  versionLabel: string
  glslLabel: string
  vendorLabel: string
  rendererLabel: string
  unmaskedVendorLabel: string
  unmaskedRendererLabel: string
  maskedWarning: string
  softwareWarning: string
  webgpuLabel: string
  available: string
  unavailable: string
  scoreLabel: string
  tierLabel: string
  tierDescs: Record<GpuTier, string>
  contextAttrsLabel: string
  checklistTitle: string
  checklistDesc: string
  checkStatusLabels: Record<CapabilityStatus, string>
  checkNames: Record<CapabilityCheckItem['id'], string>
  limitsTitle: string
  limitsDesc: string
  limitLabels: {
    maxTextureSize: string
    maxCubeMapTextureSize: string
    maxRenderbufferSize: string
    maxViewportDims: string
    maxTextureMaxAnisotropy: string
    maxCombinedTextureImageUnits: string
    maxVertexTextureImageUnits: string
    maxTextureImageUnits: string
    maxVertexAttribs: string
    maxVertexUniformVectors: string
    maxFragmentUniformVectors: string
    maxVaryingVectors: string
    aliasedLineWidthRange: string
    aliasedPointSizeRange: string
    maxSamples: string
    max3dTextureSize: string
    maxArrayTextureLayers: string
    maxColorAttachments: string
    maxDrawBuffers: string
    maxUniformBufferBindings: string
  }
  loadTitle: string
  loadDesc: string
  presetLabel: string
  presetNames: Record<GpuLoadPresetId, string>
  durationLabel: string
  durationUnit: string
  startLoadBtn: string
  stopLoadBtn: string
  resetLoadBtn: string
  statusIdle: string
  statusRunning: string
  statusDone: string
  statusStopped: string
  liveFpsLabel: string
  backendLabel: string
  resolutionLabel: string
  avgFpsLabel: string
  medianFpsLabel: string
  lowFpsLabel: string
  avgFrameLabel: string
  p95FrameLabel: string
  jitterLabel: string
  dropsLabel: string
  fpsTierLabels: Record<FpsTier, string>
  sparklineTitle: string
  sparklineEmpty: string
  loadCaveat: string
  historyTitle: string
  historyDesc: string
  historyEmpty: string
  clearHistoryBtn: string
  colRun: string
  colPreset: string
  colBackend: string
  colAvgFps: string
  colLowFps: string
  colFrameMs: string
  colDropRate: string
  extensionsTitle: string
  extensionsDesc: string
  searchPlaceholder: string
  extAll: string
  extCategories: Record<ExtensionCategory, string>
  extMatched: (shown: number, total: number) => string
  extEmpty: string
  contextLostMsg: string
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部素材、零持久化（检测与负载结果仅存于当前内存，不写入 localStorage）。',
    disclaimerTitle: '重要说明：本机浏览器能力与帧率估算',
    disclaimerBody:
      '受浏览器隐私保护策略影响，网页只能读取有限的 GPU 信息，部分浏览器会隐藏真实显卡型号；图形负载帧率受显示器刷新率（VSync）上限、显卡驱动、后台负载与省电模式影响，结果为本机浏览器估算值，并非专业硬件跑分。',
    detectBtn: '一键检测 WebGL 能力',
    redetectBtn: '重新检测',
    copyReportBtn: '复制报告',
    copiedBtn: '已复制',
    noWebglTitle: '未检测到可用的 WebGL 上下文',
    noWebglBody: '当前浏览器可能禁用了 WebGL 或硬件加速，可尝试检查浏览器设置；下方负载测试将自动降级为 2D Canvas 估算。',
    overviewTitle: '显卡与上下文信息',
    contextLabel: '活动上下文',
    versionLabel: 'WebGL 版本',
    glslLabel: 'GLSL 版本',
    vendorLabel: '厂商 (Vendor)',
    rendererLabel: '渲染器 (Renderer)',
    unmaskedVendorLabel: '未脱敏厂商',
    unmaskedRendererLabel: '未脱敏渲染器',
    maskedWarning: '浏览器隐私限制：未返回真实 GPU 型号，当前仅展示脱敏或通用标识。',
    softwareWarning: '检测到软件渲染器：当前可能未启用硬件加速，或运行在虚拟渲染环境中。',
    webgpuLabel: 'WebGPU API 探测',
    available: '可用',
    unavailable: '不可用',
    scoreLabel: 'WebGL 能力参考分',
    tierLabel: '能力等级',
    tierDescs: {
      S: '完整现代 WebGL2 与高阶扩展支持',
      A: '良好，主流 3D 与着色器能力齐全',
      B: '基础齐全，可满足常规图形渲染',
      C: '能力受限或缺少部分关键扩展',
      D: '仅基础绘制能力，建议检查加速设置',
      unknown: '无法评估',
    },
    contextAttrsLabel: '上下文属性',
    checklistTitle: '核心能力检查清单',
    checklistDesc: '基于当前浏览器实际暴露的上下文与扩展进行判定。',
    checkStatusLabels: {
      supported: '支持',
      partial: '部分支持',
      missing: '不支持',
      unknown: '未知',
    },
    checkNames: {
      webgl1: 'WebGL 1.0 上下文',
      webgl2: 'WebGL 2.0 上下文',
      debugRendererInfo: '渲染器调试信息 (WEBGL_debug_renderer_info)',
      highResTexture: '高分辨率纹理 (≥16384 / ≥8192)',
      anisotropy: '各向异性过滤',
      instancing: '实例化绘制 (Instancing)',
      vao: '顶点数组对象 (VAO)',
      floatTexture: '浮点 / 半浮点纹理',
      colorBufferFloat: '浮点颜色渲染缓冲',
      depthTexture: '深度纹理',
      compressedTextures: '压缩纹理扩展',
      webgpuApi: 'WebGPU API (navigator.gpu)',
    },
    limitsTitle: '关键上限参数',
    limitsDesc: 'WebGL gl.getParameter() 返回的硬件与驱动上限。',
    limitLabels: {
      maxTextureSize: '最大纹理尺寸 (MAX_TEXTURE_SIZE)',
      maxCubeMapTextureSize: '最大立方体纹理 (MAX_CUBE_MAP_TEXTURE_SIZE)',
      maxRenderbufferSize: '最大渲染缓冲 (MAX_RENDERBUFFER_SIZE)',
      maxViewportDims: '最大视口尺寸 (MAX_VIEWPORT_DIMS)',
      maxTextureMaxAnisotropy: '最大各向异性过滤',
      maxCombinedTextureImageUnits: '最大纹理单元（总计）',
      maxVertexTextureImageUnits: '顶点着色器纹理单元',
      maxTextureImageUnits: '片元着色器纹理单元',
      maxVertexAttribs: '最大顶点属性数',
      maxVertexUniformVectors: '顶点 Uniform 向量上限',
      maxFragmentUniformVectors: '片元 Uniform 向量上限',
      maxVaryingVectors: 'Varying 向量上限',
      aliasedLineWidthRange: '线宽范围',
      aliasedPointSizeRange: '点大小范围',
      maxSamples: '最大 MSAA 采样 (WebGL2)',
      max3dTextureSize: '最大 3D 纹理尺寸 (WebGL2)',
      maxArrayTextureLayers: '数组纹理最大层数 (WebGL2)',
      maxColorAttachments: '最大颜色附件 (WebGL2)',
      maxDrawBuffers: '最大绘制缓冲 (WebGL2)',
      maxUniformBufferBindings: '最大 UBO 绑定 (WebGL2)',
    },
    loadTitle: '可选：图形负载帧率估算',
    loadDesc: '使用程序化着色器动画（零外部贴图）在当前画布施加载荷，分块采样帧时间。可随时停止。',
    presetLabel: '负载档位',
    presetNames: {
      light: '轻量',
      medium: '中等',
      heavy: '重载',
    },
    durationLabel: '测试时长',
    durationUnit: '秒',
    startLoadBtn: '开始负载测试',
    stopLoadBtn: '停止',
    resetLoadBtn: '重置结果',
    statusIdle: '待机中',
    statusRunning: '正在运行图形负载…',
    statusDone: '已完成',
    statusStopped: '已手动停止',
    liveFpsLabel: '实时 FPS',
    backendLabel: '渲染后端',
    resolutionLabel: '渲染分辨率',
    avgFpsLabel: '平均 FPS',
    medianFpsLabel: '中位 FPS',
    lowFpsLabel: '1% Low FPS',
    avgFrameLabel: '平均帧时间',
    p95FrameLabel: 'P95 帧时间',
    jitterLabel: '帧时间抖动',
    dropsLabel: '掉帧 (>25ms)',
    fpsTierLabels: {
      ultra: '极流畅',
      smooth: '流畅',
      good: '良好',
      playable: '可用',
      low: '偏低',
      unknown: '—',
    },
    sparklineTitle: '帧时间走势（ms，越低越流畅）',
    sparklineEmpty: '运行负载测试后显示帧时间曲线。',
    loadCaveat: '提示：浏览器通常按显示器刷新率限制帧率（如 60/120 Hz），且受电源模式与窗口后台状态影响。',
    historyTitle: '本次会话对比记录（仅内存）',
    historyDesc: '最多保留最近 10 次测试，刷新页面即清空，不写入任何本地存储。',
    historyEmpty: '暂无负载测试记录。',
    clearHistoryBtn: '清空记录',
    colRun: '#',
    colPreset: '档位',
    colBackend: '后端',
    colAvgFps: '平均 FPS',
    colLowFps: '1% Low',
    colFrameMs: '均值/P95',
    colDropRate: '掉帧率',
    extensionsTitle: 'WebGL 扩展清单与搜索',
    extensionsDesc: '按功能分类统计并支持关键字过滤。',
    searchPlaceholder: '搜索扩展名称（如 anisotropy、compressed、debug）…',
    extAll: '全部',
    extCategories: {
      compression: '纹理压缩',
      textures: '纹理与色彩',
      geometry: '几何与渲染',
      debug: '调试与控制',
      other: '其他',
    },
    extMatched: (shown, total) => `显示 ${shown} / ${total} 项`,
    extEmpty: '未找到匹配的扩展。',
    contextLostMsg: 'WebGL 上下文已丢失，负载测试已安全停止。',
  },
  'en-US': {
    privacyNote: 'Runs 100% locally in your browser with zero uploads, zero external assets, and zero persistence (in-memory only, no localStorage).',
    disclaimerTitle: 'Notice: Local Browser Estimate Only',
    disclaimerBody:
      'Due to browser privacy protections, web pages can only inspect limited GPU metadata and real model names may be masked. Render-load FPS is capped by your display refresh rate (VSync) and affected by drivers, background load, and power-saving mode — not a professional hardware benchmark.',
    detectBtn: 'Detect WebGL Capabilities',
    redetectBtn: 'Re-detect',
    copyReportBtn: 'Copy Report',
    copiedBtn: 'Copied',
    noWebglTitle: 'No WebGL Context Available',
    noWebglBody: 'WebGL or hardware acceleration may be disabled in this browser. The optional render load test below will fall back to 2D Canvas.',
    overviewTitle: 'GPU & Context Info',
    contextLabel: 'Active Context',
    versionLabel: 'WebGL Version',
    glslLabel: 'GLSL Version',
    vendorLabel: 'Vendor',
    rendererLabel: 'Renderer',
    unmaskedVendorLabel: 'Unmasked Vendor',
    unmaskedRendererLabel: 'Unmasked Renderer',
    maskedWarning: 'Browser privacy restriction: real GPU model is masked or unavailable; only generic identifier is shown.',
    softwareWarning: 'Software renderer detected: hardware acceleration may be disabled or running in a virtualized environment.',
    webgpuLabel: 'WebGPU API Check',
    available: 'Available',
    unavailable: 'Unavailable',
    scoreLabel: 'Capability Score',
    tierLabel: 'Tier',
    tierDescs: {
      S: 'Full modern WebGL2 & advanced extensions',
      A: 'Strong support for modern 3D & shaders',
      B: 'Solid baseline for general graphics',
      C: 'Limited capabilities or missing extensions',
      D: 'Basic rendering only — check acceleration',
      unknown: 'Unavailable',
    },
    contextAttrsLabel: 'Context Attributes',
    checklistTitle: 'Capability Checklist',
    checklistDesc: 'Evaluated from the active WebGL context and exposed extensions.',
    checkStatusLabels: {
      supported: 'Supported',
      partial: 'Partial',
      missing: 'Missing',
      unknown: 'Unknown',
    },
    checkNames: {
      webgl1: 'WebGL 1.0 Context',
      webgl2: 'WebGL 2.0 Context',
      debugRendererInfo: 'Debug Renderer Info (WEBGL_debug_renderer_info)',
      highResTexture: 'High-Res Texture (≥16384 / ≥8192)',
      anisotropy: 'Anisotropic Filtering',
      instancing: 'Instanced Drawing',
      vao: 'Vertex Array Objects (VAO)',
      floatTexture: 'Float / Half-Float Textures',
      colorBufferFloat: 'Float Color Render Buffer',
      depthTexture: 'Depth Texture',
      compressedTextures: 'Compressed Texture Extensions',
      webgpuApi: 'WebGPU API (navigator.gpu)',
    },
    limitsTitle: 'Key Hardware Limits',
    limitsDesc: 'Maximum values reported by WebGL gl.getParameter().',
    limitLabels: {
      maxTextureSize: 'Max Texture Size (MAX_TEXTURE_SIZE)',
      maxCubeMapTextureSize: 'Max Cube Map Size (MAX_CUBE_MAP_TEXTURE_SIZE)',
      maxRenderbufferSize: 'Max Renderbuffer Size (MAX_RENDERBUFFER_SIZE)',
      maxViewportDims: 'Max Viewport Dims (MAX_VIEWPORT_DIMS)',
      maxTextureMaxAnisotropy: 'Max Anisotropy',
      maxCombinedTextureImageUnits: 'Max Combined Texture Units',
      maxVertexTextureImageUnits: 'Vertex Texture Units',
      maxTextureImageUnits: 'Fragment Texture Units',
      maxVertexAttribs: 'Max Vertex Attribs',
      maxVertexUniformVectors: 'Max Vertex Uniform Vectors',
      maxFragmentUniformVectors: 'Max Fragment Uniform Vectors',
      maxVaryingVectors: 'Max Varying Vectors',
      aliasedLineWidthRange: 'Line Width Range',
      aliasedPointSizeRange: 'Point Size Range',
      maxSamples: 'Max MSAA Samples (WebGL2)',
      max3dTextureSize: 'Max 3D Texture Size (WebGL2)',
      maxArrayTextureLayers: 'Max Array Texture Layers (WebGL2)',
      maxColorAttachments: 'Max Color Attachments (WebGL2)',
      maxDrawBuffers: 'Max Draw Buffers (WebGL2)',
      maxUniformBufferBindings: 'Max UBO Bindings (WebGL2)',
    },
    loadTitle: 'Optional: Render Load FPS Estimate',
    loadDesc: 'Runs a procedural shader animation (zero external textures) to estimate browser frame pacing. Stop anytime.',
    presetLabel: 'Load Preset',
    presetNames: {
      light: 'Light',
      medium: 'Medium',
      heavy: 'Heavy',
    },
    durationLabel: 'Duration',
    durationUnit: 's',
    startLoadBtn: 'Start Load Test',
    stopLoadBtn: 'Stop',
    resetLoadBtn: 'Reset',
    statusIdle: 'Idle',
    statusRunning: 'Running render load…',
    statusDone: 'Completed',
    statusStopped: 'Stopped',
    liveFpsLabel: 'Live FPS',
    backendLabel: 'Backend',
    resolutionLabel: 'Render Size',
    avgFpsLabel: 'Avg FPS',
    medianFpsLabel: 'Median FPS',
    lowFpsLabel: '1% Low FPS',
    avgFrameLabel: 'Avg Frame Time',
    p95FrameLabel: 'P95 Frame Time',
    jitterLabel: 'Frame Jitter',
    dropsLabel: 'Drops (>25ms)',
    fpsTierLabels: {
      ultra: 'Ultra',
      smooth: 'Smooth',
      good: 'Good',
      playable: 'Playable',
      low: 'Low',
      unknown: '—',
    },
    sparklineTitle: 'Frame Time Trend (ms, lower is smoother)',
    sparklineEmpty: 'Run the load test to view frame time samples.',
    loadCaveat: 'Note: Browsers typically cap FPS to your monitor refresh rate (e.g. 60/120 Hz) and throttle in background tabs or battery saver mode.',
    historyTitle: 'Session Comparison (In-Memory Only)',
    historyDesc: 'Keeps up to the last 10 runs in memory; cleared on page reload with no localStorage.',
    historyEmpty: 'No load test runs yet.',
    clearHistoryBtn: 'Clear',
    colRun: '#',
    colPreset: 'Preset',
    colBackend: 'Backend',
    colAvgFps: 'Avg FPS',
    colLowFps: '1% Low',
    colFrameMs: 'Avg/P95',
    colDropRate: 'Drop %',
    extensionsTitle: 'WebGL Extensions & Search',
    extensionsDesc: 'Categorized counts with instant name filtering.',
    searchPlaceholder: 'Filter extensions (e.g. anisotropy, compressed, debug)…',
    extAll: 'All',
    extCategories: {
      compression: 'Compression',
      textures: 'Textures & Color',
      geometry: 'Geometry & Render',
      debug: 'Debug & Control',
      other: 'Other',
    },
    extMatched: (shown, total) => `Showing ${shown} / ${total}`,
    extEmpty: 'No extensions match your filter.',
    contextLostMsg: 'WebGL context was lost; load test stopped safely.',
  },
  'ja-JP': {
    privacyNote: '100% ブラウザローカル実行。外部送信・外部素材・localStorage 保存なし（結果はメモリ内のみ）。',
    disclaimerTitle: 'ご注意：ブラウザ内の推定値です',
    disclaimerBody:
      'ブラウザのプライバシー保護により取得できる GPU 情報には制限があり、実際のモデル名が隠される場合があります。描画負荷 FPS はモニターのリフレッシュレート上限（VSync）・ドライバ・負荷・省電力モードの影響を受けるため、専門ベンチマークではありません。',
    detectBtn: 'WebGL 機能を検出',
    redetectBtn: '再検出',
    copyReportBtn: 'レポートをコピー',
    copiedBtn: 'コピー済み',
    noWebglTitle: 'WebGL コンテキストが利用できません',
    noWebglBody: 'WebGL またはハードウェアアクセラレーションが無効の可能性があります。負荷テストは 2D Canvas で代替実行されます。',
    overviewTitle: 'GPU・コンテキスト情報',
    contextLabel: 'アクティブコンテキスト',
    versionLabel: 'WebGL バージョン',
    glslLabel: 'GLSL バージョン',
    vendorLabel: 'ベンダー',
    rendererLabel: 'レンダラー',
    unmaskedVendorLabel: '未マスクベンダー',
    unmaskedRendererLabel: '未マスクレンダラー',
    maskedWarning: 'ブラウザのプライバシー制限により、実際の GPU 名は取得できませんでした。',
    softwareWarning: 'ソフトウェアレンダラーを検出しました（ハードウェアアクセラレーション無効の可能性）。',
    webgpuLabel: 'WebGPU API 検出',
    available: '利用可',
    unavailable: '利用不可',
    scoreLabel: '機能参考スコア',
    tierLabel: 'ランク',
    tierDescs: {
      S: '最新の WebGL2 と拡張機能を幅広くサポート',
      A: '主要な 3D・シェーダー機能が充実',
      B: '一般的な描画に十分な基本機能',
      C: '一部機能や拡張が制限されています',
      D: '基本描画のみ（アクセラレーション設定を推奨）',
      unknown: '評価不可',
    },
    contextAttrsLabel: 'コンテキスト属性',
    checklistTitle: '主要機能チェックリスト',
    checklistDesc: '現在のコンテキストと公開拡張機能から判定しています。',
    checkStatusLabels: {
      supported: '対応',
      partial: '一部対応',
      missing: '非対応',
      unknown: '不明',
    },
    checkNames: {
      webgl1: 'WebGL 1.0 コンテキスト',
      webgl2: 'WebGL 2.0 コンテキスト',
      debugRendererInfo: 'レンダラー詳細 (WEBGL_debug_renderer_info)',
      highResTexture: '高解像度テクスチャ (≥16384 / ≥8192)',
      anisotropy: '異方性フィルタリング',
      instancing: 'インスタンシング描画',
      vao: '頂点配列オブジェクト (VAO)',
      floatTexture: '浮動小数点テクスチャ',
      colorBufferFloat: '浮動小数点カラーバッファ',
      depthTexture: '深度テクスチャ',
      compressedTextures: '圧縮テクスチャ拡張',
      webgpuApi: 'WebGPU API (navigator.gpu)',
    },
    limitsTitle: '主な上限パラメータ',
    limitsDesc: 'WebGL gl.getParameter() が返す上限値一覧。',
    limitLabels: {
      maxTextureSize: '最大テクスチャサイズ (MAX_TEXTURE_SIZE)',
      maxCubeMapTextureSize: '最大キューブマップ (MAX_CUBE_MAP_TEXTURE_SIZE)',
      maxRenderbufferSize: '最大レンダーバッファ (MAX_RENDERBUFFER_SIZE)',
      maxViewportDims: '最大ビューポート (MAX_VIEWPORT_DIMS)',
      maxTextureMaxAnisotropy: '最大異方性フィルタ',
      maxCombinedTextureImageUnits: '最大テクスチャユニット(合計)',
      maxVertexTextureImageUnits: '頂点テクスチャユニット',
      maxTextureImageUnits: 'フラグメントテクスチャユニット',
      maxVertexAttribs: '最大頂点属性数',
      maxVertexUniformVectors: '頂点 Uniform ベクトル上限',
      maxFragmentUniformVectors: 'フラグメント Uniform ベクトル上限',
      maxVaryingVectors: 'Varying ベクトル上限',
      aliasedLineWidthRange: '線幅範囲',
      aliasedPointSizeRange: '点サイズ範囲',
      maxSamples: '最大 MSAA サンプル (WebGL2)',
      max3dTextureSize: '最大 3D テクスチャ (WebGL2)',
      maxArrayTextureLayers: '配列テクスチャ最大層数 (WebGL2)',
      maxColorAttachments: '最大カラーアタッチメント (WebGL2)',
      maxDrawBuffers: '最大ドローバッファ (WebGL2)',
      maxUniformBufferBindings: '最大 UBO バインディング (WebGL2)',
    },
    loadTitle: '任意：描画負荷 FPS 推定テスト',
    loadDesc: '外部テクスチャ不要のプロシージャルシェーダーでフレーム時間を計測します。いつでも停止可能。',
    presetLabel: '負荷プリセット',
    presetNames: {
      light: '軽量',
      medium: '標準',
      heavy: '高負荷',
    },
    durationLabel: '計測時間',
    durationUnit: '秒',
    startLoadBtn: 'テスト開始',
    stopLoadBtn: '停止',
    resetLoadBtn: 'リセット',
    statusIdle: '待機中',
    statusRunning: '描画負荷テスト実行中…',
    statusDone: '完了',
    statusStopped: '手動停止',
    liveFpsLabel: 'リアルタイム FPS',
    backendLabel: 'バックエンド',
    resolutionLabel: '描画解像度',
    avgFpsLabel: '平均 FPS',
    medianFpsLabel: '中央値 FPS',
    lowFpsLabel: '1% Low FPS',
    avgFrameLabel: '平均フレーム時間',
    p95FrameLabel: 'P95 フレーム時間',
    jitterLabel: 'ジッター (StdDev)',
    dropsLabel: 'ドロップ (>25ms)',
    fpsTierLabels: {
      ultra: '超快適',
      smooth: '快適',
      good: '良好',
      playable: '実用範囲',
      low: '低め',
      unknown: '—',
    },
    sparklineTitle: 'フレーム時間推移（ms、低いほど滑らか）',
    sparklineEmpty: 'テスト実行後にフレーム時間グラフが表示されます。',
    loadCaveat: '注意：通常はリフレッシュレート上限（60/120 Hz など）で頭打ちになり、省電力設定でも変動します。',
    historyTitle: 'セッション比較履歴（メモリ内のみ）',
    historyDesc: '直近 10 回まで保持。リロードで消去され、localStorage には保存されません。',
    historyEmpty: '履歴はありません。',
    clearHistoryBtn: '履歴クリア',
    colRun: '#',
    colPreset: '負荷',
    colBackend: '方式',
    colAvgFps: '平均 FPS',
    colLowFps: '1% Low',
    colFrameMs: '平均/P95',
    colDropRate: 'ドロップ率',
    extensionsTitle: 'WebGL 拡張機能一覧・検索',
    extensionsDesc: 'カテゴリ別の件数集計と名前検索に対応。',
    searchPlaceholder: '拡張機能名を検索（例: anisotropy, compressed, debug）…',
    extAll: 'すべて',
    extCategories: {
      compression: '圧縮',
      textures: 'テクスチャ・色',
      geometry: 'ジオメトリ・描画',
      debug: 'デバッグ・制御',
      other: 'その他',
    },
    extMatched: (shown, total) => `${shown} / ${total} 件表示`,
    extEmpty: '該当する拡張機能がありません。',
    contextLostMsg: 'WebGL コンテキストが失われたため、テストを安全に停止しました。',
  },
}

const VERTEX_SHADER_SRC = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform int uIterations;

void main() {
  vec2 p = (vUv * 2.0 - 1.0);
  p.x *= uResolution.x / max(uResolution.y, 1.0);

  vec3 col = vec3(0.06, 0.09, 0.16);
  float acc = 0.0;
  vec2 z = p;

  for (int i = 0; i < 120; i++) {
    if (i >= uIterations) break;
    float fi = float(i);
    float angle = uTime * 0.45 + fi * 0.17;
    float s = sin(angle);
    float c = cos(angle);
    z = mat2(c, -s, s, c) * z;
    z += vec2(sin(z.y * 2.1 + uTime), cos(z.x * 2.1 - uTime * 0.8)) * 0.09;
    float d = length(z - vec2(sin(fi * 0.31 + uTime * 0.3) * 0.45, cos(fi * 0.27 - uTime * 0.4) * 0.45));
    acc += 0.015 / max(d, 0.045);
  }

  float norm = acc / max(float(uIterations) * 0.18, 1.0);
  vec3 tint = 0.5 + 0.5 * cos(uTime * 0.6 + norm * 2.4 + vec3(0.0, 2.0, 4.0));
  col += tint * clamp(norm * 0.55, 0.0, 1.2);
  col *= 1.0 - 0.28 * dot(p, p);

  gl_FragColor = vec4(col, 1.0);
}
`

function getTierBadgeClass(tier: GpuTier | FpsTier): string {
  switch (tier) {
    case 'S':
    case 'ultra':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    case 'A':
    case 'smooth':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800'
    case 'B':
    case 'good':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    case 'C':
    case 'playable':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    case 'D':
    case 'low':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
  }
}

function getStatusBadgeClass(status: CapabilityStatus): string {
  switch (status) {
    case 'supported':
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    case 'partial':
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    case 'missing':
      return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700'
    default:
      return 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700'
  }
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function FrameSparkline({ samples, emptyText }: { samples: number[]; emptyText: string }) {
  if (samples.length < 2) {
    return (
      <div className="h-24 flex items-center justify-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
        {emptyText}
      </div>
    )
  }

  const width = 600
  const height = 96
  const pad = 6
  const slice = samples.length > 240 ? samples.slice(samples.length - 240) : samples
  const maxVal = Math.max(33.4, ...slice)
  const stepX = (width - pad * 2) / Math.max(1, slice.length - 1)
  const points = slice
    .map((v, i) => {
      const x = pad + i * stepX
      const y = height - pad - (Math.min(v, maxVal) / maxVal) * (height - pad * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const ref60Y = height - pad - (16.67 / maxVal) * (height - pad * 2)
  const ref30Y = height - pad - (33.33 / maxVal) * (height - pad * 2)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-24 rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800"
      role="img"
      aria-label="Frame time trend chart"
    >
      <line x1={pad} y1={ref60Y} x2={width - pad} y2={ref60Y} stroke="currentColor" strokeDasharray="4 4" className="text-emerald-400/50" />
      <text x={pad + 4} y={Math.max(12, ref60Y - 3)} fontSize="9" className="fill-emerald-600 dark:fill-emerald-400">
        16.7ms (60fps)
      </text>
      <line x1={pad} y1={ref30Y} x2={width - pad} y2={ref30Y} stroke="currentColor" strokeDasharray="4 4" className="text-amber-400/50" />
      <text x={pad + 4} y={Math.max(12, ref30Y - 3)} fontSize="9" className="fill-amber-600 dark:fill-amber-400">
        33.3ms (30fps)
      </text>
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
        className="text-brand-600 dark:text-brand-400"
      />
    </svg>
  )
}

export default function GpuTest() {
  const { language } = useI18n()
  const txt = LOCALE_TEXT[language]

  const [capability, setCapability] = useState<GpuCapabilitySnapshot>(() => probeWebglCapabilities())
  const [copied, setCopied] = useState(false)
  const [extQuery, setExtQuery] = useState('')
  const [extCategory, setExtCategory] = useState<ExtensionCategory | 'all'>('all')

  // Load test state (all in memory only)
  const [presetId, setPresetId] = useState<GpuLoadPresetId>('medium')
  const [durationSec, setDurationSec] = useState<number>(5)
  const [loadStatus, setLoadStatus] = useState<'idle' | 'running' | 'done' | 'stopped'>('idle')
  const [progressPct, setProgressPct] = useState(0)
  const [liveFps, setLiveFps] = useState<number | null>(null)
  const [liveSamples, setLiveSamples] = useState<number[]>([])
  const [activeBackend, setActiveBackend] = useState<WebglBackend>('none')
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [contextLostNote, setContextLostNote] = useState(false)
  const [latestRun, setLatestRun] = useState<GpuLoadRunResult | null>(null)
  const [history, setHistory] = useState<GpuLoadRunResult[]>([])

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const runTokenRef = useRef(0)
  const cleanupGlRef = useRef<(() => void) | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const handleDetect = useCallback(() => {
    setCapability(probeWebglCapabilities())
  }, [])

  const stopLoadTest = useCallback(
    (finalStatus: 'stopped' | 'idle' = 'stopped') => {
      runTokenRef.current += 1
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (cleanupGlRef.current) {
        cleanupGlRef.current()
        cleanupGlRef.current = null
      }
      setLoadStatus((prev) => (prev === 'running' ? finalStatus : prev))
    },
    []
  )

  useEffect(() => {
    return () => {
      stopLoadTest('idle')
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [stopLoadTest])

  const finalizeRun = useCallback(
    (
      token: number,
      samples: number[],
      backend: WebglBackend,
      preset: GpuLoadPresetId,
      durSec: number,
      w: number,
      h: number,
      completed: boolean
    ) => {
      if (token !== runTokenRef.current) return
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      if (cleanupGlRef.current) {
        cleanupGlRef.current()
        cleanupGlRef.current = null
      }

      const summary = summarizeFrameTimes(samples)
      const result: GpuLoadRunResult = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        preset,
        backend,
        durationSec: durSec,
        canvasWidth: w,
        canvasHeight: h,
        summary,
        frameTimesMs: samples,
      }
      setLiveSamples(samples)
      setLatestRun(result)
      if (completed) {
        setProgressPct(100)
      }
      setLoadStatus(completed ? 'done' : 'stopped')
      if (samples.length > 0) {
        setHistory((prev) => [result, ...prev].slice(0, MAX_HISTORY_RUNS))
      }
    },
    []
  )

  const startLoadTest = useCallback(() => {
    stopLoadTest('idle')
    setContextLostNote(false)

    const canvas = canvasRef.current
    if (!canvas) return

    const preset = getLoadPreset(presetId)
    const durSec = normalizeDurationSec(durationSec, 5)
    const totalMs = durSec * 1000
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cssWidth = Math.max(320, canvas.clientWidth || 640)
    const cssHeight = Math.max(180, canvas.clientHeight || 240)
    const targetW = Math.round(cssWidth * dpr * preset.renderScale)
    const targetH = Math.round(cssHeight * dpr * preset.renderScale)

    canvas.width = targetW
    canvas.height = targetH
    setCanvasDims({ w: targetW, h: targetH })
    setProgressPct(0)
    setLiveFps(null)
    setLiveSamples([])
    setLoadStatus('running')

    const token = runTokenRef.current + 1
    runTokenRef.current = token
    const samples: number[] = []
    let startTime = 0
    let lastTime = 0
    let lastUiUpdate = 0

    // Attempt WebGL2 -> WebGL1 -> Canvas2D fallback
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
    let backend: WebglBackend = 'none'

    try {
      gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null
      if (gl) {
        backend = 'webgl2'
      } else {
        gl = (canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' }) ||
          canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
        if (gl) backend = 'webgl1'
      }
    } catch {
      gl = null
      backend = 'none'
    }

    if (gl && (backend === 'webgl2' || backend === 'webgl1')) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC)
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC)
      const program = vs && fs ? gl.createProgram() : null

      if (vs && fs && program) {
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          const buffer = gl.createBuffer()
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          )

          const posLoc = gl.getAttribLocation(program, 'aPosition')
          const uTimeLoc = gl.getUniformLocation(program, 'uTime')
          const uResLoc = gl.getUniformLocation(program, 'uResolution')
          const uIterLoc = gl.getUniformLocation(program, 'uIterations')

          gl.useProgram(program)
          gl.enableVertexAttribArray(posLoc)
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)
          gl.uniform2f(uResLoc, targetW, targetH)
          gl.uniform1i(uIterLoc, preset.shaderIterations)
          gl.viewport(0, 0, targetW, targetH)

          const onContextLost = (e: Event) => {
            e.preventDefault()
            if (token !== runTokenRef.current) return
            setContextLostNote(true)
            finalizeRun(token, samples, backend, presetId, durSec, targetW, targetH, false)
          }
          canvas.addEventListener('webglcontextlost', onContextLost, false)

          const glRef = gl
          cleanupGlRef.current = () => {
            canvas.removeEventListener('webglcontextlost', onContextLost, false)
            try {
              if (buffer) glRef.deleteBuffer(buffer)
              glRef.deleteProgram(program)
              glRef.deleteShader(vs)
              glRef.deleteShader(fs)
            } catch {
              // ignore cleanup errors
            }
          }

          setActiveBackend(backend)

          const tick = (now: number) => {
            if (token !== runTokenRef.current) return
            if (startTime === 0) {
              startTime = now
              lastTime = now
              lastUiUpdate = now
            } else {
              const dt = now - lastTime
              lastTime = now
              if (dt > 0 && dt < 2000 && samples.length < MAX_STORED_FRAME_SAMPLES) {
                samples.push(dt)
              }
            }

            const elapsed = now - startTime
            glRef.uniform1f(uTimeLoc, elapsed * 0.001)
            glRef.drawArrays(glRef.TRIANGLES, 0, 6)

            if (now - lastUiUpdate >= 120) {
              lastUiUpdate = now
              setProgressPct(computeProgressPercent(elapsed, totalMs))
              if (samples.length > 0) {
                const tail = samples.slice(Math.max(0, samples.length - 12))
                const avgDt = tail.reduce((a, b) => a + b, 0) / tail.length
                setLiveFps(avgDt > 0 ? Math.min(1000, 1000 / avgDt) : null)
                setLiveSamples(samples.slice(Math.max(0, samples.length - 180)))
              }
            }

            if (elapsed >= totalMs) {
              finalizeRun(token, samples, backend, presetId, durSec, targetW, targetH, true)
              return
            }

            rafRef.current = requestAnimationFrame(tick)
          }

          rafRef.current = requestAnimationFrame(tick)
          return
        }
      }

      if (vs) gl.deleteShader(vs)
      if (fs) gl.deleteShader(fs)
      if (program) gl.deleteProgram(program)
    }

    // Fallback: Canvas 2D procedural animation
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setLoadStatus('idle')
      setActiveBackend('none')
      return
    }

    backend = 'canvas2d'
    setActiveBackend(backend)
    const count = preset.particleCount
    const particles = Array.from({ length: count }, (_, i) => ({
      angle: (i / count) * Math.PI * 2,
      radius: 0.15 + ((i * 37) % 100) / 140,
      speed: 0.4 + ((i * 19) % 100) / 120,
      hue: (i * 360) / count,
    }))

    const tick2d = (now: number) => {
      if (token !== runTokenRef.current) return
      if (startTime === 0) {
        startTime = now
        lastTime = now
        lastUiUpdate = now
      } else {
        const dt = now - lastTime
        lastTime = now
        if (dt > 0 && dt < 2000 && samples.length < MAX_STORED_FRAME_SAMPLES) {
          samples.push(dt)
        }
      }

      const elapsed = now - startTime
      const t = elapsed * 0.001
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)'
      ctx.fillRect(0, 0, targetW, targetH)

      const cx = targetW / 2
      const cy = targetH / 2
      const minDim = Math.min(targetW, targetH)

      for (const p of particles) {
        const a = p.angle + t * p.speed
        const x = cx + Math.cos(a) * p.radius * minDim * 0.85
        const y = cy + Math.sin(a * 1.3) * p.radius * minDim * 0.7
        const r = Math.max(4, minDim * 0.045)
        ctx.beginPath()
        ctx.fillStyle = `hsla(${(p.hue + t * 50) % 360}, 75%, 60%, 0.75)`
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (now - lastUiUpdate >= 120) {
        lastUiUpdate = now
        setProgressPct(computeProgressPercent(elapsed, totalMs))
        if (samples.length > 0) {
          const tail = samples.slice(Math.max(0, samples.length - 12))
          const avgDt = tail.reduce((a, b) => a + b, 0) / tail.length
          setLiveFps(avgDt > 0 ? Math.min(1000, 1000 / avgDt) : null)
          setLiveSamples(samples.slice(Math.max(0, samples.length - 180)))
        }
      }

      if (elapsed >= totalMs) {
        finalizeRun(token, samples, backend, presetId, durSec, targetW, targetH, true)
        return
      }

      rafRef.current = requestAnimationFrame(tick2d)
    }

    rafRef.current = requestAnimationFrame(tick2d)
  }, [durationSec, finalizeRun, presetId, stopLoadTest])

  const handleResetLoad = useCallback(() => {
    stopLoadTest('idle')
    setProgressPct(0)
    setLiveFps(null)
    setLiveSamples([])
    setLatestRun(null)
    setContextLostNote(false)
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [stopLoadTest])

  const handleCopyReport = useCallback(async () => {
    const report = buildGpuReport(capability, latestRun, language)
    try {
      await navigator.clipboard.writeText(report)
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea')
      ta.value = report
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
      } finally {
        document.body.removeChild(ta)
      }
    }
  }, [capability, latestRun, language])

  const filteredExtensions = useMemo(
    () => filterExtensions(capability.extensions.entries, extQuery, extCategory),
    [capability.extensions.entries, extQuery, extCategory]
  )

  const limitRows = useMemo(
    () => [
      { key: 'maxTextureSize', label: txt.limitLabels.maxTextureSize, value: formatNumber(capability.limits.maxTextureSize) },
      { key: 'maxCubeMapTextureSize', label: txt.limitLabels.maxCubeMapTextureSize, value: formatNumber(capability.limits.maxCubeMapTextureSize) },
      { key: 'maxRenderbufferSize', label: txt.limitLabels.maxRenderbufferSize, value: formatNumber(capability.limits.maxRenderbufferSize) },
      { key: 'maxViewportDims', label: txt.limitLabels.maxViewportDims, value: formatPair(capability.limits.maxViewportDims) },
      {
        key: 'maxTextureMaxAnisotropy',
        label: txt.limitLabels.maxTextureMaxAnisotropy,
        value: capability.limits.maxTextureMaxAnisotropy ? `${capability.limits.maxTextureMaxAnisotropy}×` : '—',
      },
      { key: 'maxCombinedTextureImageUnits', label: txt.limitLabels.maxCombinedTextureImageUnits, value: formatNumber(capability.limits.maxCombinedTextureImageUnits) },
      { key: 'maxVertexTextureImageUnits', label: txt.limitLabels.maxVertexTextureImageUnits, value: formatNumber(capability.limits.maxVertexTextureImageUnits) },
      { key: 'maxTextureImageUnits', label: txt.limitLabels.maxTextureImageUnits, value: formatNumber(capability.limits.maxTextureImageUnits) },
      { key: 'maxVertexAttribs', label: txt.limitLabels.maxVertexAttribs, value: formatNumber(capability.limits.maxVertexAttribs) },
      { key: 'maxVertexUniformVectors', label: txt.limitLabels.maxVertexUniformVectors, value: formatNumber(capability.limits.maxVertexUniformVectors) },
      { key: 'maxFragmentUniformVectors', label: txt.limitLabels.maxFragmentUniformVectors, value: formatNumber(capability.limits.maxFragmentUniformVectors) },
      { key: 'maxVaryingVectors', label: txt.limitLabels.maxVaryingVectors, value: formatNumber(capability.limits.maxVaryingVectors) },
      { key: 'aliasedLineWidthRange', label: txt.limitLabels.aliasedLineWidthRange, value: formatRange(capability.limits.aliasedLineWidthRange) },
      { key: 'aliasedPointSizeRange', label: txt.limitLabels.aliasedPointSizeRange, value: formatRange(capability.limits.aliasedPointSizeRange) },
      { key: 'maxSamples', label: txt.limitLabels.maxSamples, value: formatNumber(capability.limits.maxSamples) },
      { key: 'max3dTextureSize', label: txt.limitLabels.max3dTextureSize, value: formatNumber(capability.limits.max3dTextureSize) },
      { key: 'maxArrayTextureLayers', label: txt.limitLabels.maxArrayTextureLayers, value: formatNumber(capability.limits.maxArrayTextureLayers) },
      { key: 'maxColorAttachments', label: txt.limitLabels.maxColorAttachments, value: formatNumber(capability.limits.maxColorAttachments) },
      { key: 'maxDrawBuffers', label: txt.limitLabels.maxDrawBuffers, value: formatNumber(capability.limits.maxDrawBuffers) },
      { key: 'maxUniformBufferBindings', label: txt.limitLabels.maxUniformBufferBindings, value: formatNumber(capability.limits.maxUniformBufferBindings) },
    ],
    [capability.limits, txt.limitLabels]
  )

  const displayedSamples = loadStatus === 'running' ? liveSamples : (latestRun?.frameTimesMs ?? liveSamples)

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy & estimation banners */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-sm text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{txt.privacyNote}</span>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-sm text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="font-medium">{txt.disclaimerTitle}</div>
              <p className="mt-0.5 text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                {txt.disclaimerBody}
              </p>
            </div>
          </div>
        </div>

        {/* Action toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <CircuitBoard className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                {capability.activeContext === 'none'
                  ? txt.noWebglTitle
                  : `${capability.activeContext.toUpperCase()} · ${capability.extensions.total} ext`}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {capability.privacy.effectiveRenderer || '—'}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetect}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              {capability.activeContext === 'none' ? txt.detectBtn : txt.redetectBtn}
            </button>
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              {copied ? txt.copiedBtn : txt.copyReportBtn}
            </button>
          </div>
        </div>

        {/* No WebGL warning */}
        {capability.activeContext === 'none' && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div>
              <div className="font-semibold">{txt.noWebglTitle}</div>
              <p className="mt-1 text-xs opacity-90">{txt.noWebglBody}</p>
            </div>
          </div>
        )}

        {/* Overview & Score */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
              {txt.overviewTitle}
            </h2>
            {capability.privacy.isMasked && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{txt.maskedWarning}</span>
              </div>
            )}
            {capability.privacy.isSoftwareRenderer && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{txt.softwareWarning}</span>
              </div>
            )}
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.contextLabel}</dt>
                <dd className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {capability.activeContext === 'none' ? 'none' : capability.activeContext.toUpperCase()}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.webgpuLabel}</dt>
                <dd className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                  {capability.hasWebGpuApi ? txt.available : txt.unavailable}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3 sm:col-span-2">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.rendererLabel}</dt>
                <dd className="mt-1 font-mono text-xs break-all text-gray-900 dark:text-gray-100">
                  {capability.privacy.effectiveRenderer || '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.vendorLabel}</dt>
                <dd className="mt-1 font-mono text-xs break-all text-gray-900 dark:text-gray-100">
                  {capability.privacy.effectiveVendor || '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.versionLabel}</dt>
                <dd className="mt-1 font-mono text-xs break-all text-gray-900 dark:text-gray-100">
                  {capability.version || '—'}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3 sm:col-span-2">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.glslLabel}</dt>
                <dd className="mt-1 font-mono text-xs break-all text-gray-900 dark:text-gray-100">
                  {capability.shadingLanguageVersion || '—'}
                </dd>
              </div>
              {capability.privacy.hasUnmaskedInfo && (
                <>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                    <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.unmaskedVendorLabel}</dt>
                    <dd className="mt-1 font-mono text-xs break-all text-gray-700 dark:text-gray-300">
                      {capability.privacy.unmaskedVendor || '—'}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                    <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.unmaskedRendererLabel}</dt>
                    <dd className="mt-1 font-mono text-xs break-all text-gray-700 dark:text-gray-300">
                      {capability.privacy.unmaskedRenderer || '—'}
                    </dd>
                  </div>
                </>
              )}
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3 sm:col-span-2">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.contextAttrsLabel}</dt>
                <dd className="mt-1.5 flex flex-wrap gap-2 font-mono text-xs">
                  {(['alpha', 'antialias', 'depth', 'stencil', 'preserveDrawingBuffer'] as const).map((k) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300"
                    >
                      {k}: {capability.attributes[k] === null ? '—' : String(capability.attributes[k])}
                    </span>
                  ))}
                  {capability.attributes.powerPreference && (
                    <span className="px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300">
                      powerPreference: {capability.attributes.powerPreference}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{txt.scoreLabel}</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-5xl font-bold tracking-tight tabular-nums text-gray-900 dark:text-gray-100">
                  {capability.score !== null ? capability.score : '—'}
                </span>
                <span className="text-sm text-gray-400">/ 100</span>
              </div>
              <div className="mt-3 w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all duration-300"
                  style={{ width: `${capability.score ?? 0}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">{txt.tierLabel}</span>
                <span className={`px-2.5 py-0.5 text-sm font-bold rounded-full border ${getTierBadgeClass(capability.tier)}`}>
                  {capability.tier === 'unknown' ? '—' : capability.tier}
                </span>
              </div>
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                {txt.tierDescs[capability.tier]}
              </p>
            </div>
          </div>
        </div>

        {/* Optional Render Load Test */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {txt.loadTitle}
              </h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{txt.loadDesc}</p>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {loadStatus === 'idle' && txt.statusIdle}
              {loadStatus === 'running' && txt.statusRunning}
              {loadStatus === 'done' && txt.statusDone}
              {loadStatus === 'stopped' && txt.statusStopped}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{txt.presetLabel}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-950">
                {GPU_LOAD_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={loadStatus === 'running'}
                    onClick={() => setPresetId(p.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50 ${
                      presetId === p.id
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    {txt.presetNames[p.id]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{txt.durationLabel}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-950">
                {DURATION_OPTIONS_SEC.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={loadStatus === 'running'}
                    onClick={() => setDurationSec(sec)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50 ${
                      durationSec === sec
                        ? 'bg-brand-600 text-white'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    {sec}{txt.durationUnit}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {loadStatus === 'running' ? (
                <button
                  type="button"
                  onClick={() => {
                    stopLoadTest('stopped')
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium transition-colors"
                >
                  <Square className="w-4 h-4" />
                  {txt.stopLoadBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startLoadTest}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
                >
                  <Play className="w-4 h-4" />
                  {txt.startLoadBtn}
                </button>
              )}
              <button
                type="button"
                onClick={handleResetLoad}
                className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {txt.resetLoadBtn}
              </button>
            </div>
          </div>

          {contextLostNote && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
              {txt.contextLostMsg}
            </div>
          )}

          {/* Canvas preview + live overlay */}
          <div className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-slate-950">
            <canvas ref={canvasRef} className="w-full h-56 sm:h-64 block" />
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-xs font-mono">
                {txt.liveFpsLabel}: {formatFps(loadStatus === 'running' ? liveFps : latestRun?.summary.avgFps)}
              </span>
              {activeBackend !== 'none' && (
                <span className="px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-xs font-mono">
                  {txt.backendLabel}: {activeBackend}
                </span>
              )}
              {canvasDims.w > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-xs font-mono">
                  {txt.resolutionLabel}: {canvasDims.w}×{canvasDims.h}
                </span>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-150"
                style={{ width: `${progressPct.toFixed(1)}%` }}
              />
            </div>
            <span className="text-xs font-mono tabular-nums text-gray-600 dark:text-gray-400 w-12 text-right">
              {progressPct.toFixed(0)}%
            </span>
          </div>

          {/* Summary KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.avgFpsLabel}</div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {formatFps(latestRun?.summary.avgFps)}
                </span>
                {latestRun && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${getTierBadgeClass(latestRun.summary.tier)}`}>
                    {txt.fpsTierLabels[latestRun.summary.tier]}
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.medianFpsLabel}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatFps(latestRun?.summary.medianFps)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.lowFpsLabel}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatFps(latestRun?.summary.onePercentLowFps)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.avgFrameLabel}</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatMs(latestRun?.summary.avgFrameMs)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.p95FrameLabel}</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatMs(latestRun?.summary.p95FrameMs)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.jitterLabel}</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatMs(latestRun?.summary.jitterMs)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.dropsLabel}</div>
              <div className="mt-1 text-base font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {latestRun
                  ? `${latestRun.summary.droppedCount} (${latestRun.summary.dropRatePercent?.toFixed(1) ?? '0.0'}%)`
                  : '—'}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
              {txt.sparklineTitle}
            </div>
            <FrameSparkline samples={displayedSamples} emptyText={txt.sparklineEmpty} />
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400">{txt.loadCaveat}</p>
        </section>

        {/* Session history */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <History className="w-4 h-4 text-gray-500" />
                {txt.historyTitle}
              </h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{txt.historyDesc}</p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-xs px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {txt.clearHistoryBtn}
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400 py-3">{txt.historyEmpty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="py-2 pr-3">{txt.colRun}</th>
                    <th className="py-2 pr-3">{txt.colPreset}</th>
                    <th className="py-2 pr-3">{txt.colBackend}</th>
                    <th className="py-2 pr-3">{txt.colAvgFps}</th>
                    <th className="py-2 pr-3">{txt.colLowFps}</th>
                    <th className="py-2 pr-3">{txt.colFrameMs}</th>
                    <th className="py-2">{txt.colDropRate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                  {history.map((run, idx) => (
                    <tr key={run.id} className="text-gray-800 dark:text-gray-200">
                      <td className="py-2 pr-3">{history.length - idx}</td>
                      <td className="py-2 pr-3 font-sans">{txt.presetNames[run.preset]} ({run.durationSec}{txt.durationUnit})</td>
                      <td className="py-2 pr-3">{run.backend}</td>
                      <td className="py-2 pr-3 font-semibold">{formatFps(run.summary.avgFps)}</td>
                      <td className="py-2 pr-3">{formatFps(run.summary.onePercentLowFps)}</td>
                      <td className="py-2 pr-3">{formatMs(run.summary.avgFrameMs)} / {formatMs(run.summary.p95FrameMs)}</td>
                      <td className="py-2">{run.summary.dropRatePercent !== null ? `${run.summary.dropRatePercent.toFixed(1)}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Capability Checklist */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.checklistTitle}</h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 mb-4">{txt.checklistDesc}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {capability.checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 px-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.status === 'supported' ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
                  ) : item.status === 'partial' ? (
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-500" />
                  ) : (
                    <XCircle className="w-4 h-4 flex-shrink-0 text-gray-400" />
                  )}
                  <span className="truncate text-gray-800 dark:text-gray-200 font-medium">
                    {txt.checkNames[item.id]}
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded border whitespace-nowrap ${getStatusBadgeClass(item.status)}`}>
                  {item.detail !== '—' ? item.detail : txt.checkStatusLabels[item.status]}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Key Hardware Limits */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.limitsTitle}</h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 mb-4">{txt.limitsDesc}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {limitRows.map((row) => (
              <div
                key={row.key}
                className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3"
              >
                <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">{row.label}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Extensions Explorer */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.extensionsTitle}</h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{txt.extensionsDesc}</p>
            </div>
            <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
              {txt.extMatched(filteredExtensions.length, capability.extensions.total)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={extQuery}
                onChange={(e) => setExtQuery(e.target.value)}
                placeholder={txt.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setExtCategory('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  extCategory === 'all'
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-gray-50 dark:bg-gray-950 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {txt.extAll} ({capability.extensions.total})
              </button>
              {EXTENSION_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExtCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    extCategory === cat
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-950 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {txt.extCategories[cat]} ({capability.extensions.counts[cat]})
                </button>
              ))}
            </div>
          </div>

          {filteredExtensions.length === 0 ? (
            <div className="text-xs text-gray-500 dark:text-gray-400 py-6 text-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
              {txt.extEmpty}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredExtensions.map((ext) => (
                <span
                  key={ext.name}
                  title={txt.extCategories[ext.category]}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-xs font-mono text-gray-800 dark:text-gray-200"
                >
                  <span>{ext.name}</span>
                  <span className="text-[10px] font-sans text-gray-400">{txt.extCategories[ext.category]}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </ToolPage>
  )
}
