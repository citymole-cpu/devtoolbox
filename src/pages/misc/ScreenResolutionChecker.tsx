import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Compass,
  Info,
  Layers,
  Maximize2,
  Monitor,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  COMMON_RESOLUTIONS,
  SCREEN_PRESETS,
  analyzeScreenMetrics,
  formatDpr,
  formatPixelCount,
  formatResolution,
  formatScreenReport,
  readScreenEnvironment,
  type ScreenMetricsInput,
  type ScreenPreset,
  type ScreenReportLang,
} from '../../lib/screenResolution'

function readCurrentEnv(): ScreenMetricsInput {
  return readScreenEnvironment(typeof window !== 'undefined' ? window : null)
}

export default function ScreenResolutionChecker() {
  const { language: appLang } = useI18n()
  const lang: ScreenReportLang =
    appLang === 'en-US' || appLang === 'ja-JP' ? appLang : 'zh-CN'

  const [sourceMode, setSourceMode] = useState<'live' | string>('live')
  const [metricsInput, setMetricsInput] = useState<ScreenMetricsInput>(() => readCurrentEnv())
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string>(() =>
    new Date().toLocaleTimeString()
  )

  const refreshLive = useCallback(() => {
    setMetricsInput(readCurrentEnv())
    setLiveUpdatedAt(new Date().toLocaleTimeString())
    setSourceMode('live')
  }, [])

  useEffect(() => {
    if (sourceMode !== 'live') return
    const handleResize = () => {
      setMetricsInput(readCurrentEnv())
      setLiveUpdatedAt(new Date().toLocaleTimeString())
    }
    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [sourceMode])

  const analysis = useMemo(() => analyzeScreenMetrics(metricsInput), [metricsInput])

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        liveBadge: 'Live Detection',
        presetBadge: 'Preset Simulation',
        liveDesc: `Auto-updates on window resize (last updated ${liveUpdatedAt})`,
        presetDesc: 'Previewing a preset device profile. Click Reset to return to your live screen.',
        refresh: 'Refresh Live',
        reset: 'Reset to Live',
        copyReport: 'Copy Full Report',
        presetsLabel: 'Quick Presets / Samples',
        screenTitle: 'Screen Resolution',
        screenSub: 'Logical CSS pixels (screen.width × screen.height)',
        physicalTitle: 'Estimated Physical Pixels',
        physicalSub: 'Estimate: logical × DPR (varies with OS/browser zoom)',
        viewportTitle: 'Browser Viewport (inner)',
        viewportSub: 'window.innerWidth × window.innerHeight',
        availTitle: 'Available Screen Area',
        availSub: 'Excludes taskbar/dock (availWidth × availHeight)',
        outerTitle: 'Browser Window (outer)',
        outerSub: 'Includes browser chrome (outerWidth × outerHeight)',
        dprTitle: 'Device Pixel Ratio',
        dprSub: 'window.devicePixelRatio',
        colorTitle: 'Color / Pixel Depth',
        colorSub: 'screen.colorDepth / pixelDepth',
        orientTitle: 'Orientation',
        orientSub: 'screen.orientation',
        breakpointLabel: 'Tailwind Breakpoint',
        aspectLabel: 'Aspect Ratio',
        totalPixelsLabel: 'Total Pixels (Logical)',
        estPhysicalPixelsLabel: 'Est. Physical Pixels',
        previewTitle: 'Visual Proportion Preview',
        previewScreen: 'Screen',
        previewAvail: 'Available',
        previewViewport: 'Viewport',
        closestLabel: 'Closest Standard Resolution',
        exactMatch: 'Exact match',
        rotatedMatch: 'Rotated match',
        nearMatch: 'Closest match',
        tableTitle: 'Common Resolutions Reference',
        colName: 'Standard / Device',
        colResolution: 'Resolution (px)',
        colAspect: 'Aspect Ratio',
        colCategory: 'Category',
        colTypicalDpr: 'Typical DPR',
        colStatus: 'Match',
        catLabels: {
          mobile: 'Mobile',
          tablet: 'Tablet',
          laptop: 'Laptop',
          desktop: 'Desktop',
          ultrawide: 'Ultrawide',
        } as Record<string, string>,
        privacyNote:
          'All metrics are read locally in your browser via Screen & Window APIs. Zero network requests, zero data uploads, zero persistence.',
        estimateNote:
          'Note: Physical pixel dimensions are estimated as logical pixels × DPR and may differ when browser zoom or fractional OS scaling is active.',
        reportTitle: 'Text Summary Report',
        invalidData: 'Unable to parse valid screen dimensions.',
        copyShort: 'Copy',
      }
    }

    if (lang === 'ja-JP') {
      return {
        liveBadge: 'リアルタイム検出',
        presetBadge: 'プリセット比較',
        liveDesc: `ウィンドウリサイズで自動更新（最終更新 ${liveUpdatedAt}）`,
        presetDesc: 'プリセット端末を表示中です。「ライブに戻す」で現在の画面に戻れます。',
        refresh: '再検出',
        reset: 'ライブに戻す',
        copyReport: 'レポートをコピー',
        presetsLabel: 'クイックプリセット / サンプル',
        screenTitle: '画面解像度',
        screenSub: '論理 CSS ピクセル (screen.width × screen.height)',
        physicalTitle: '物理ピクセル（推定）',
        physicalSub: '推定値: 論理ピクセル × DPR（ズーム倍率で変動）',
        viewportTitle: 'ビューポート (inner)',
        viewportSub: 'window.innerWidth × window.innerHeight',
        availTitle: '利用可能領域',
        availSub: 'タスクバー等を除く (availWidth × availHeight)',
        outerTitle: 'ウィンドウ外寸 (outer)',
        outerSub: 'ツールバー含む (outerWidth × outerHeight)',
        dprTitle: 'デバイスピクセル比',
        dprSub: 'window.devicePixelRatio',
        colorTitle: '色深度 / ピクセル深度',
        colorSub: 'screen.colorDepth / pixelDepth',
        orientTitle: '画面の向き',
        orientSub: 'screen.orientation',
        breakpointLabel: 'Tailwind ブレークポイント',
        aspectLabel: 'アスペクト比',
        totalPixelsLabel: '総画素数（論理）',
        estPhysicalPixelsLabel: '総画素数（推定物理）',
        previewTitle: '画面比率プレビュー',
        previewScreen: '画面全体',
        previewAvail: '利用可能',
        previewViewport: 'ビューポート',
        closestLabel: '最も近い標準解像度',
        exactMatch: '完全一致',
        rotatedMatch: '回転一致',
        nearMatch: '最も近い',
        tableTitle: '主要解像度リファレンス表',
        colName: '標準 / デバイス',
        colResolution: '解像度 (px)',
        colAspect: '比率',
        colCategory: 'カテゴリ',
        colTypicalDpr: '標準 DPR',
        colStatus: '一致状態',
        catLabels: {
          mobile: 'モバイル',
          tablet: 'タブレット',
          laptop: 'ノートPC',
          desktop: 'デスクトップ',
          ultrawide: 'ウルトラワイド',
        } as Record<string, string>,
        privacyNote:
          'すべての数値はブラウザ内でローカルに読み取ります。ネットワーク通信・アップロード・保存は一切行いません。',
        estimateNote:
          '※ 物理ピクセルは「論理ピクセル × DPR」による推定値です。OS スケーリングやブラウザズームの影響を受ける場合があります。',
        reportTitle: 'テキストサマリーレポート',
        invalidData: '有効な画面サイズを読み取れませんでした。',
        copyShort: 'コピー',
      }
    }

    return {
      liveBadge: '实时检测中',
      presetBadge: '预设模拟模式',
      liveDesc: `窗口 resize 时自动刷新（上次更新 ${liveUpdatedAt}）`,
      presetDesc: '当前为预设设备模拟数据，点击“重置为实时”即可恢复本机屏幕信息。',
      refresh: '重新检测',
      reset: '重置为实时',
      copyReport: '复制完整报告',
      presetsLabel: '快捷预设 / 示例设备',
      screenTitle: '屏幕分辨率',
      screenSub: '逻辑像素 (screen.width × screen.height)',
      physicalTitle: '物理像素（估算）',
      physicalSub: '估算公式：逻辑像素 × DPR（受缩放影响）',
      viewportTitle: '浏览器视口 (inner)',
      viewportSub: 'window.innerWidth × window.innerHeight',
      availTitle: '可用屏幕区域',
      availSub: '扣除任务栏/Dock (availWidth × availHeight)',
      outerTitle: '浏览器窗口 (outer)',
      outerSub: '含地址栏/边框 (outerWidth × outerHeight)',
      dprTitle: '设备像素比 (DPR)',
      dprSub: 'window.devicePixelRatio',
      colorTitle: '色深 / 像素深度',
      colorSub: 'screen.colorDepth / pixelDepth',
      orientTitle: '屏幕方向',
      orientSub: 'screen.orientation',
      breakpointLabel: 'Tailwind 断点',
      aspectLabel: '宽高比',
      totalPixelsLabel: '总像素（逻辑）',
      estPhysicalPixelsLabel: '总像素（物理估算）',
      previewTitle: '比例示意图',
      previewScreen: '屏幕',
      previewAvail: '可用区',
      previewViewport: '视口',
      closestLabel: '最接近常见分辨率',
      exactMatch: '完全匹配',
      rotatedMatch: '旋转匹配',
      nearMatch: '最接近',
      tableTitle: '常见分辨率对照表',
      colName: '规格 / 常见设备',
      colResolution: '逻辑分辨率 (px)',
      colAspect: '比例',
      colCategory: '类型',
      colTypicalDpr: '常见 DPR',
      colStatus: '匹配状态',
      catLabels: {
        mobile: '手机',
        tablet: '平板',
        laptop: '笔记本',
        desktop: '桌面',
        ultrawide: '带鱼屏',
      } as Record<string, string>,
      privacyNote:
        '全部参数仅在浏览器本地通过 Screen / Window API 读取，零网络请求、零数据上传、零持久化存储。',
      estimateNote:
        '说明：物理像素按「逻辑像素 × DPR」估算，当开启浏览器缩放或操作系统非整数缩放时，可能与显示器硬件物理像素存在差异。',
      reportTitle: '汇总报告文本',
      invalidData: '未能获取有效的屏幕尺寸数据。',
      copyShort: '复制',
    }
  }, [lang, liveUpdatedAt])

  const handleSelectPreset = useCallback((preset: ScreenPreset) => {
    setSourceMode(preset.id)
    setMetricsInput(preset.input)
  }, [])

  const reportText = useMemo(() => {
    if (!analysis.ok) return ''
    return formatScreenReport(analysis.data, lang)
  }, [analysis, lang])

  const previewGeometry = useMemo(() => {
    if (!analysis.ok) return null
    const d = analysis.data
    const availW = Math.min(100, Math.max(8, (d.availWidth / d.screenWidth) * 100))
    const availH = Math.min(100, Math.max(8, (d.availHeight / d.screenHeight) * 100))
    const vpW = Math.min(100, Math.max(8, (d.viewportWidth / d.screenWidth) * 100))
    const vpH = Math.min(100, Math.max(8, (d.viewportHeight / d.screenHeight) * 100))
    return {
      aspectRatio: `${d.screenWidth} / ${d.screenHeight}`,
      availW: `${availW.toFixed(1)}%`,
      availH: `${availH.toFixed(1)}%`,
      vpW: `${vpW.toFixed(1)}%`,
      vpH: `${vpH.toFixed(1)}%`,
    }
  }, [analysis])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Status & Actions */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  sourceMode === 'live'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    sourceMode === 'live' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {sourceMode === 'live' ? ui.liveBadge : ui.presetBadge}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {sourceMode === 'live' ? ui.liveDesc : ui.presetDesc}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshLive}
                className="btn-secondary btn-sm inline-flex items-center gap-1.5"
              >
                {sourceMode === 'live' ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>{sourceMode === 'live' ? ui.refresh : ui.reset}</span>
              </button>
              <CopyButton text={reportText} label={ui.copyReport} className="btn-primary btn-sm" />
            </div>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}
            </span>
            {SCREEN_PRESETS.map((preset) => {
              const active = sourceMode === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-400 dark:border-brand-600 text-brand-700 dark:text-brand-300'
                      : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  {preset.label[lang]}
                </button>
              )
            })}
          </div>
        </div>

        {!analysis.ok ? (
          <div className="card p-6 text-center text-red-600 dark:text-red-400">
            {ui.invalidData}
          </div>
        ) : (
          <>
            {/* Hero Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Screen Resolution */}
              <div className="card p-5 flex flex-col justify-between gap-3 border-brand-200/80 dark:border-brand-800/60">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
                    <Monitor className="w-4 h-4" />
                    <span className="text-sm font-medium">{ui.screenTitle}</span>
                  </div>
                  <CopyButton
                    text={`${analysis.data.screenWidth}x${analysis.data.screenHeight}`}
                    label={ui.copyShort}
                  />
                </div>
                <div className="font-mono text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                  {formatResolution(analysis.data.screenWidth, analysis.data.screenHeight)}
                  <span className="text-sm font-normal text-gray-500 ml-1.5">px</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.screenSub}</span>
                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-gray-700 dark:text-gray-300">
                    {analysis.data.screenAspectRatio}
                  </span>
                </div>
              </div>

              {/* Estimated Physical Pixels */}
              <div className="card p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                    <Layers className="w-4 h-4" />
                    <span className="text-sm font-medium">{ui.physicalTitle}</span>
                  </div>
                  <CopyButton
                    text={`${analysis.data.estimatedPhysicalWidth}x${analysis.data.estimatedPhysicalHeight}`}
                    label={ui.copyShort}
                  />
                </div>
                <div className="font-mono text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                  {formatResolution(
                    analysis.data.estimatedPhysicalWidth,
                    analysis.data.estimatedPhysicalHeight
                  )}
                  <span className="text-sm font-normal text-gray-500 ml-1.5">px</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.physicalSub}</div>
              </div>

              {/* Viewport */}
              <div className="card p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <Maximize2 className="w-4 h-4" />
                    <span className="text-sm font-medium">{ui.viewportTitle}</span>
                  </div>
                  <CopyButton
                    text={`${analysis.data.viewportWidth}x${analysis.data.viewportHeight}`}
                    label={ui.copyShort}
                  />
                </div>
                <div className="font-mono text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                  {formatResolution(analysis.data.viewportWidth, analysis.data.viewportHeight)}
                  <span className="text-sm font-normal text-gray-500 ml-1.5">px</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.viewportSub}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 font-mono text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    {ui.breakpointLabel}: {analysis.data.viewportBreakpoint}
                  </span>
                </div>
              </div>
            </div>

            {/* Secondary Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.availTitle}
                </div>
                <div className="font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {formatResolution(analysis.data.availWidth, analysis.data.availHeight)} px
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500">{ui.availSub}</div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.outerTitle}
                </div>
                <div className="font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {formatResolution(analysis.data.outerWidth, analysis.data.outerHeight)} px
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500">{ui.outerSub}</div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Smartphone className="w-3.5 h-3.5" />
                  {ui.dprTitle}
                </div>
                <div className="font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {formatDpr(analysis.data.devicePixelRatio)}
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500">{ui.dprSub}</div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Palette className="w-3.5 h-3.5" />
                  {ui.colorTitle}
                </div>
                <div className="font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {analysis.data.colorDepth}-bit / {analysis.data.pixelDepth}-bit
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500">{ui.colorSub}</div>
              </div>
            </div>

            {/* Extra Info & Visual Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="card p-5 space-y-4">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-brand-500" />
                  {ui.previewTitle}
                </h2>
                {previewGeometry && (
                  <div className="flex items-center justify-center p-4 bg-gray-50 dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 min-h-[190px]">
                    <div
                      className="relative w-full max-w-[300px] max-h-[180px] rounded border-2 border-brand-500 bg-brand-50/40 dark:bg-brand-950/20 overflow-hidden"
                      style={{ aspectRatio: previewGeometry.aspectRatio }}
                    >
                      <div
                        className="absolute top-0 left-0 border-r border-b border-dashed border-indigo-500 bg-indigo-100/40 dark:bg-indigo-900/20"
                        style={{
                          width: previewGeometry.availW,
                          height: previewGeometry.availH,
                        }}
                      />
                      <div
                        className="absolute top-0 left-0 border-2 border-emerald-500 bg-emerald-200/35 dark:bg-emerald-900/35 flex items-center justify-center"
                        style={{
                          width: previewGeometry.vpW,
                          height: previewGeometry.vpH,
                        }}
                      >
                        <span className="font-mono text-[10px] font-semibold text-emerald-900 dark:text-emerald-200 px-1 py-0.5 rounded bg-white/75 dark:bg-gray-950/75">
                          {analysis.data.viewportWidth}×{analysis.data.viewportHeight}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm border-2 border-brand-500 bg-brand-50/60 inline-block" />
                    {ui.previewScreen}: {formatResolution(analysis.data.screenWidth, analysis.data.screenHeight)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm border border-dashed border-indigo-500 bg-indigo-100/60 inline-block" />
                    {ui.previewAvail}: {formatResolution(analysis.data.availWidth, analysis.data.availHeight)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm border-2 border-emerald-500 bg-emerald-200/50 inline-block" />
                    {ui.previewViewport}: {formatResolution(analysis.data.viewportWidth, analysis.data.viewportHeight)}
                  </span>
                </div>
              </div>

              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.reportTitle}
                  </h2>
                  <CopyButton text={reportText} label={ui.copyShort} />
                </div>
                <pre className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-xs font-mono text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                  {reportText}
                </pre>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{ui.orientTitle}</div>
                    <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {analysis.data.orientationType} ({analysis.data.orientationAngle}°)
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{ui.totalPixelsLabel}</div>
                    <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {formatPixelCount(analysis.data.screenWidth, analysis.data.screenHeight)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Common Resolutions Reference Table */}
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h2>
                {analysis.data.closestResolution && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/40 px-2.5 py-1 rounded-full border border-brand-200 dark:border-brand-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {ui.closestLabel}: {analysis.data.closestResolution.entry.name} (
                    {formatResolution(
                      analysis.data.closestResolution.entry.width,
                      analysis.data.closestResolution.entry.height
                    )}
                    )
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-900/70 text-xs uppercase text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colName}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colResolution}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colAspect}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colCategory}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colTypicalDpr}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {COMMON_RESOLUTIONS.map((entry) => {
                      const isClosest =
                        analysis.data.closestResolution?.entry.id === entry.id
                      const exact =
                        isClosest && analysis.data.closestResolution?.exact
                      const rotated =
                        isClosest && analysis.data.closestResolution?.rotated
                      return (
                        <tr
                          key={entry.id}
                          className={
                            isClosest
                              ? 'bg-brand-50/70 dark:bg-brand-950/35'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {entry.name}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            {formatResolution(entry.width, entry.height)}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {entry.aspectLabel}
                          </td>
                          <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {ui.catLabels[entry.category] ?? entry.category}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {entry.typicalDpr ? formatDpr(entry.typicalDpr) : '—'}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            {isClosest ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-200">
                                <CheckCircle2 className="w-3 h-3" />
                                {exact
                                  ? rotated
                                    ? ui.rotatedMatch
                                    : ui.exactMatch
                                  : ui.nearMatch}
                              </span>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-700">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2 text-xs text-gray-500 dark:text-gray-400">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                <span>{ui.estimateNote}</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{ui.privacyNote}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
