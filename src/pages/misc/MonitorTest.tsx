import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CONTRAST_STEP_PRESETS,
  DEFAULT_CONTRAST_DARK_MAX,
  GRAYSCALE_STEP_PRESETS,
  type GradientOrientation,
  type MonitorPattern,
  type PatternGroup,
  SHARPNESS_SIZE_PRESETS,
  buildCssLinearGradient,
  buildMonitorPatterns,
  buildSharpnessCssStyle,
  clampPatternIndex,
  filterPatternsByGroup,
  generateContrastRamp,
  generateGrayscaleSteps,
  isFullscreenApiSupported,
  pickReadableForeground,
  stepPatternIndex,
} from '../../lib/monitorTest'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Monitor,
  ShieldCheck,
  Tag,
} from 'lucide-react'

interface WebkitElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

type FilterKey = 'all' | PatternGroup

interface LocaleStrings {
  privacyNote: string
  fullscreenUnsupportedTitle: string
  fullscreenUnsupportedDesc: string
  fallbackActiveNotice: string
  startFullscreenBtn: string
  startOverlayBtn: string
  exitBtn: string
  prevBtn: string
  nextBtn: string
  hideHudBtn: string
  showHudBtn: string
  clickHint: string
  groupLabels: Record<FilterKey, string>
  patternListTitle: string
  patternListHint: string
  currentPatternTitle: string
  issueLabel: string
  whatToCheckLabel: string
  tipLabel: string
  optionsTitle: string
  orientationLabel: string
  horizontal: string
  vertical: string
  stepsLabel: string
  showStepValuesLabel: string
  stripeSizeLabel: string
  shortcutsTitle: string
  shortcutClick: string
  shortcutArrows: string
  shortcutEsc: string
  shortcutHud: string
  shortcutFullscreen: string
  guideTitle: string
  guides: { title: string; body: string }[]
  disclaimer: string
}

const TEXT: Record<Language, LocaleStrings> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地纯前端生成，零外部图片素材、零数据上传、零持久化（不保存任何设置或结果，不写入 localStorage）。',
    fullscreenUnsupportedTitle: '当前浏览器不支持原生 Fullscreen API',
    fullscreenUnsupportedDesc: '已自动降级为页面内大图遮罩模式。仍可点击画面或按左右方向键/空格切换图案，按 Esc 退出；如需隐藏浏览器栏，可手动按 F11（macOS 为 Ctrl+Cmd+F）。',
    fallbackActiveNotice: '页内全屏降级模式',
    startFullscreenBtn: '全屏测试',
    startOverlayBtn: '页内大图模式',
    exitBtn: '退出 (Esc)',
    prevBtn: '上一个',
    nextBtn: '下一个',
    hideHudBtn: '隐藏标注 (H)',
    showHudBtn: '显示标注 (H)',
    clickHint: '点击画面或按 → / 空格 切换下一个图案，← 上一个，Esc 退出',
    groupLabels: {
      all: '全部图案',
      solid: '纯色均匀',
      gradient: '渐变色带',
      contrast: '对比度阶梯',
      grayscale: '灰阶阶梯',
      sharpness: '清晰度条纹',
    },
    patternListTitle: '测试图案清单',
    patternListHint: '按类别筛选或点击任意缩略图直接切换，全部图案由 CSS/HTML 实时绘制，无外部图片。',
    currentPatternTitle: '当前图案检测重点',
    issueLabel: '排查问题',
    whatToCheckLabel: '看什么',
    tipLabel: '建议',
    optionsTitle: '当前图案参数',
    orientationLabel: '渐变方向',
    horizontal: '水平',
    vertical: '垂直',
    stepsLabel: '阶梯级数',
    showStepValuesLabel: '显示 RGB 数值',
    stripeSizeLabel: '线条/格点宽度',
    shortcutsTitle: '快捷键与操作',
    shortcutClick: '点击画面 / 空格键：切换到下一个图案',
    shortcutArrows: '方向键 ← / →：上一个 / 下一个图案',
    shortcutEsc: 'Esc：退出全屏或页内大图模式',
    shortcutHud: 'H：显示或隐藏全屏叠加标注',
    shortcutFullscreen: 'F：进入全屏测试',
    guideTitle: '显示器综合检测建议',
    guides: [
      {
        title: '1. 关闭护眼与动态对比度',
        body: '测试前先关闭系统的夜览/护眼色温、自动亮度与显示器的动态对比度/HDR 增强，以便客观判断真实色阶与偏色。',
      },
      {
        title: '2. 确认原生分辨率与 100% 缩放',
        body: '检查垂直/水平 1px 细条纹和棋盘格时，尽量在显示器原生分辨率和 100% 缩放下观看，否则非整数缩放会出现模糊或摩尔纹。',
      },
      {
        title: '3. 区分色带与硬件故障',
        body: '平滑渐变出现明显断层时，除面板 bit 数外，也可能来自显卡输出设为了 Limited RGB（16–235）或 6-bit 色彩模式。',
      },
      {
        title: '4. 对比度死黑与死白',
        body: '暗部对比度阶梯前几格不可区分时检查亮度与黑场电平；亮部末尾几格合并为纯白时适当调低显示器对比度。',
      },
    ],
    disclaimer: '本工具专注于纯色均匀性、渐变色带、对比度阶梯、灰阶与清晰度等综合显示检查（坏点专测可使用站内“坏点测试”工具）。所有内容仅在当前内存运行，不保存、不上传。',
  },
  'en-US': {
    privacyNote: '100% client-side generated via CSS/HTML. Zero external images, zero uploads, and zero persistence (nothing is saved or written to localStorage).',
    fullscreenUnsupportedTitle: 'Native Fullscreen API is unavailable in this browser',
    fullscreenUnsupportedDesc: 'Automatically falls back to an in-page fullscreen overlay. Click the pattern or press Left/Right arrows/Space to cycle, and press Esc to exit. Press F11 (Ctrl+Cmd+F on macOS) to hide browser chrome.',
    fallbackActiveNotice: 'In-page overlay fallback',
    startFullscreenBtn: 'Fullscreen Test',
    startOverlayBtn: 'In-Page Large View',
    exitBtn: 'Exit (Esc)',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    hideHudBtn: 'Hide Labels (H)',
    showHudBtn: 'Show Labels (H)',
    clickHint: 'Click stage or press → / Space for next, ← for previous, Esc to exit',
    groupLabels: {
      all: 'All Patterns',
      solid: 'Solid Colors',
      gradient: 'Gradients',
      contrast: 'Contrast Steps',
      grayscale: 'Grayscale',
      sharpness: 'Sharpness',
    },
    patternListTitle: 'Test Pattern List',
    patternListHint: 'Filter by category or click any live CSS thumbnail to jump straight to that pattern.',
    currentPatternTitle: 'What to Inspect',
    issueLabel: 'Target Issue',
    whatToCheckLabel: 'What to Look For',
    tipLabel: 'Tip',
    optionsTitle: 'Pattern Options',
    orientationLabel: 'Gradient Direction',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    stepsLabel: 'Step Count',
    showStepValuesLabel: 'Show RGB Values',
    stripeSizeLabel: 'Stripe / Cell Size',
    shortcutsTitle: 'Controls & Shortcuts',
    shortcutClick: 'Click pattern / Space: next test pattern',
    shortcutArrows: 'Arrow Left / Right: previous / next pattern',
    shortcutEsc: 'Esc: exit fullscreen or in-page overlay',
    shortcutHud: 'H: show or hide fullscreen overlay annotations',
    shortcutFullscreen: 'F: enter fullscreen test',
    guideTitle: 'Monitor Check Tips',
    guides: [
      {
        title: '1. Disable Night Shift & Auto-Brightness',
        body: 'Turn off Night Shift / Eye Comfort, auto-brightness, and dynamic contrast / HDR boosts before judging color uniformity and neutral gray.',
      },
      {
        title: '2. Use Native Resolution & 100% Scaling',
        body: 'For accurate 1px vertical/horizontal stripe and checkerboard inspection, test at native resolution and 100% OS display scaling.',
      },
      {
        title: '3. Check Output Range for Banding',
        body: 'Visible stepping on smooth gradients can come from panel bit depth, or from GPU output set to Limited RGB (16–235) instead of Full (0–255).',
      },
      {
        title: '4. Dial In Black Crush & White Clipping',
        body: 'If the darkest bars merge into black, adjust brightness/black level. If the brightest bars clip into flat white, lower the contrast slider.',
      },
    ],
    disclaimer: 'This tool focuses on overall display checks: uniformity, color banding, contrast clipping, grayscale separation, and sharpness (use our Dead Pixel Test tool for dedicated pixel-defect checks). Everything stays in memory only—nothing is saved or uploaded.',
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内の CSS/HTML で生成します。外部画像なし、データ送信なし、保存なし（localStorage へは一切書き込みません）。',
    fullscreenUnsupportedTitle: 'このブラウザはネイティブ Fullscreen API に非対応です',
    fullscreenUnsupportedDesc: 'ページ内フルスクリーンオーバーレイへ自動フォールバックします。クリックや左右キー／スペースキーで切り替え、Esc で終了できます。ブラウザ枠を隠す場合は F11（macOS は Ctrl+Cmd+F）を押してください。',
    fallbackActiveNotice: 'ページ内オーバーレイ表示中',
    startFullscreenBtn: 'フルスクリーンテスト',
    startOverlayBtn: 'ページ内拡大モード',
    exitBtn: '終了 (Esc)',
    prevBtn: '前へ',
    nextBtn: '次へ',
    hideHudBtn: '注釈を隠す (H)',
    showHudBtn: '注釈を表示 (H)',
    clickHint: 'クリックまたは → / スペースで次へ、← で前へ、Esc で終了',
    groupLabels: {
      all: 'すべて',
      solid: '単色均一性',
      gradient: 'グラデーション',
      contrast: 'コントラスト段階',
      grayscale: 'グレースケール',
      sharpness: '鮮鋭度パターン',
    },
    patternListTitle: 'テストパターン一覧',
    patternListHint: 'カテゴリ絞り込み、またはサムネイルをクリックして即座に切り替えられます。外部素材は不使用です。',
    currentPatternTitle: 'このパターンの確認ポイント',
    issueLabel: 'チェック項目',
    whatToCheckLabel: '確認内容',
    tipLabel: 'ヒント',
    optionsTitle: '表示オプション',
    orientationLabel: 'グラデーション方向',
    horizontal: '水平',
    vertical: '垂直',
    stepsLabel: '段階数',
    showStepValuesLabel: 'RGB 数値を表示',
    stripeSizeLabel: '線幅 / マス幅',
    shortcutsTitle: '操作とショートカット',
    shortcutClick: 'クリック / スペースキー：次のパターンへ',
    shortcutArrows: '← / → キー：前 / 次のパターンへ',
    shortcutEsc: 'Esc：フルスクリーン／拡大表示を終了',
    shortcutHud: 'H：全画面時の案内オーバーレイ表示切替',
    shortcutFullscreen: 'F：フルスクリーンテストを開始',
    guideTitle: 'モニター総合チェックのコツ',
    guides: [
      {
        title: '1. 夜間モードと自動輝度をオフに',
        body: '正確な色偏りや階調確認のため、ブルーライトカット、自動輝度、ダイナミックコントラスト等をオフにして確認してください。',
      },
      {
        title: '2. ネイティブ解像度・倍率 100% を推奨',
        body: '1px 縦横細線やチェッカーボードは、ネイティブ解像度かつ OS の表示倍率 100% で見ると拡大ぼけやモアレを正確に判別できます。',
      },
      {
        title: '3. バンディングは出力レンジも確認',
        body: 'グラデーションの段差はパネルのビット数だけでなく、GPU 出力が Limited RGB（16–235）になっていることが原因の場合があります。',
      },
      {
        title: '4. 黒つぶれ・白飛びの調整目安',
        body: '暗部バーの左端が見分けられない時は輝度・黒レベルを、右端が白く潰れる時はコントラスト設定を少し下げて調整してください。',
      },
    ],
    disclaimer: '本ツールは色ムラ・光漏れ・バンディング・コントラスト・グレースケール・鮮鋭度などの総合表示チェック向けです（ドット抜け専用は「ドット抜けチェック」ツールをご利用ください）。設定や結果は一切保存・送信しません。',
  },
}

const FILTER_KEYS: readonly FilterKey[] = ['all', 'solid', 'gradient', 'contrast', 'grayscale', 'sharpness']

function PatternCanvas({
  pattern,
  gradientOrientation,
  contrastStepsCount,
  grayscaleStepsCount,
  showStepValues,
  sharpnessSizePx,
  compact = false,
}: {
  pattern: MonitorPattern
  gradientOrientation: GradientOrientation
  contrastStepsCount: number
  grayscaleStepsCount: number
  showStepValues: boolean
  sharpnessSizePx: number
  compact?: boolean
}) {
  if (pattern.group === 'solid') {
    return <div className="w-full h-full" style={{ backgroundColor: pattern.hex ?? '#000000' }} />
  }

  if (pattern.group === 'gradient') {
    const bg = buildCssLinearGradient(pattern.gradientChannel, gradientOrientation) ?? '#000000'
    return <div className="w-full h-full" style={{ backgroundImage: bg }} />
  }

  if (pattern.group === 'contrast') {
    const dir = pattern.contrastDirection ?? 'dark'
    const steps = generateContrastRamp(dir, compact ? 10 : contrastStepsCount, DEFAULT_CONTRAST_DARK_MAX)
    return (
      <div className="w-full h-full flex">
        {steps.map(step => {
          const fg = pickReadableForeground(step.hex)
          return (
            <div
              key={step.index}
              className="flex-1 h-full flex items-end justify-center pb-3 select-none"
              style={{ backgroundColor: step.hex, color: fg }}
            >
              {!compact && showStepValues && (
                <span className="text-[10px] sm:text-xs font-mono leading-none opacity-80 [writing-mode:vertical-rl] rotate-180 sm:[writing-mode:horizontal-tb] sm:rotate-0">
                  {step.value}
                </span>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  if (pattern.group === 'grayscale') {
    const steps = generateGrayscaleSteps(compact ? 10 : grayscaleStepsCount)
    return (
      <div className="w-full h-full flex">
        {steps.map(step => {
          const fg = pickReadableForeground(step.hex)
          return (
            <div
              key={step.index}
              className="flex-1 h-full flex items-end justify-center pb-3 select-none"
              style={{ backgroundColor: step.hex, color: fg }}
            >
              {!compact && showStepValues && (
                <span className="text-[10px] sm:text-xs font-mono leading-none opacity-80 [writing-mode:vertical-rl] rotate-180 sm:[writing-mode:horizontal-tb] sm:rotate-0">
                  {step.value}
                </span>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  // sharpness
  const size = compact ? (pattern.sharpnessKind === 'crosshatch' ? 2 : 2) : sharpnessSizePx
  const style = buildSharpnessCssStyle(pattern.sharpnessKind ?? 'vertical-stripes', size)
  return <div className="w-full h-full" style={style} />
}

export default function MonitorTest() {
  const { language } = useI18n()
  const t = TEXT[language] ?? TEXT['zh-CN']

  const allPatterns = useMemo(() => buildMonitorPatterns(), [])
  const [filterGroup, setFilterGroup] = useState<FilterKey>('all')
  const [currentIndex, setCurrentIndex] = useState(0)

  const [gradientOrientation, setGradientOrientation] = useState<GradientOrientation>('horizontal')
  const [grayscaleStepsCount, setGrayscaleStepsCount] = useState<number>(16)
  const [contrastStepsCount, setContrastStepsCount] = useState<number>(16)
  const [showStepValues, setShowStepValues] = useState<boolean>(true)
  const [sharpnessSizePx, setSharpnessSizePx] = useState<number>(1)

  const [isOverlayOpen, setIsOverlayOpen] = useState(false)
  const [isFallbackMode, setIsFallbackMode] = useState(false)
  const [showHud, setShowHud] = useState(true)

  const stageRef = useRef<WebkitElement | null>(null)
  const fullscreenSupported = useMemo(() => isFullscreenApiSupported(), [])

  const visiblePatterns = useMemo(
    () => filterPatternsByGroup(allPatterns, filterGroup),
    [allPatterns, filterGroup],
  )

  const activeIndex = clampPatternIndex(currentIndex, allPatterns.length)
  const activePattern = allPatterns[activeIndex] ?? allPatterns[0]

  const goStep = useCallback(
    (delta: number) => {
      setCurrentIndex(prev => stepPatternIndex(prev, delta, allPatterns.length, true))
    },
    [allPatterns.length],
  )

  const selectPatternById = useCallback(
    (id: string) => {
      const idx = allPatterns.findIndex(p => p.id === id)
      if (idx >= 0) {
        setCurrentIndex(idx)
        const target = allPatterns[idx]
        if (target?.defaultSizePx !== undefined && target.group === 'sharpness') {
          setSharpnessSizePx(target.defaultSizePx)
        }
      }
    },
    [allPatterns],
  )

  const exitOverlay = useCallback(async () => {
    const doc = document as WebkitDocument
    try {
      if (doc.fullscreenElement) {
        await doc.exitFullscreen?.()
      } else if (doc.webkitFullscreenElement) {
        await doc.webkitExitFullscreen?.()
      }
    } catch {
      // Ignore exit errors and still close overlay
    }
    setIsOverlayOpen(false)
    setIsFallbackMode(false)
  }, [])

  const openOverlay = useCallback(
    async (preferNative: boolean) => {
      flushSync(() => {
        setIsOverlayOpen(true)
        setIsFallbackMode(!preferNative || !fullscreenSupported)
        setShowHud(true)
      })
      if (!preferNative || !fullscreenSupported) return
      const el = stageRef.current
      if (!el) {
        setIsFallbackMode(true)
        return
      }
      try {
        if (typeof el.requestFullscreen === 'function') {
          await el.requestFullscreen()
          setIsFallbackMode(false)
        } else if (typeof el.webkitRequestFullscreen === 'function') {
          await el.webkitRequestFullscreen()
          setIsFallbackMode(false)
        } else {
          setIsFallbackMode(true)
        }
      } catch {
        setIsFallbackMode(true)
      }
    },
    [fullscreenSupported],
  )

  useEffect(() => {
    const handleFsChange = () => {
      const doc = document as WebkitDocument
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement)
      if (!active && !isFallbackMode && isOverlayOpen) {
        setIsOverlayOpen(false)
      }
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    document.addEventListener('webkitfullscreenchange', handleFsChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange)
      document.removeEventListener('webkitfullscreenchange', handleFsChange)
    }
  }, [isFallbackMode, isOverlayOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }
      if (e.key === 'Escape' && isOverlayOpen) {
        e.preventDefault()
        void exitOverlay()
        return
      }
      if (e.key === 'ArrowRight' || (isOverlayOpen && e.key === ' ')) {
        e.preventDefault()
        goStep(1)
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goStep(-1)
        return
      }
      if (e.key === 'h' || e.key === 'H') {
        if (isOverlayOpen) {
          e.preventDefault()
          setShowHud(v => !v)
        }
        return
      }
      if ((e.key === 'f' || e.key === 'F') && !isOverlayOpen && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        void openOverlay(true)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [exitOverlay, goStep, isOverlayOpen, openOverlay])

  // Prevent background scroll while in-page overlay is open
  useEffect(() => {
    if (!isOverlayOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOverlayOpen])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Fullscreen Fallback Alert */}
        {!fullscreenSupported && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-medium">{t.fullscreenUnsupportedTitle}</p>
              <p className="mt-0.5 text-xs opacity-90">{t.fullscreenUnsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Controls Bar + Interactive Preview Stage */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <Monitor className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {activePattern.labels[language] ?? activePattern.labels['zh-CN']}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {activeIndex + 1} / {allPatterns.length} · {activePattern.issueTag[language] ?? activePattern.issueTag['zh-CN']}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goStep(-1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t.prevBtn}
              </button>
              <button
                type="button"
                onClick={() => goStep(1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {t.nextBtn}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void openOverlay(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                {t.startOverlayBtn}
              </button>
              <button
                type="button"
                onClick={() => void openOverlay(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                {t.startFullscreenBtn}
              </button>
            </div>
          </div>

          {/* Clickable Preview Stage */}
          <button
            type="button"
            onClick={() => goStep(1)}
            aria-label={t.nextBtn}
            className="mt-4 block h-64 w-full overflow-hidden rounded-xl border border-gray-300 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-700 sm:h-80"
          >
            <PatternCanvas
              pattern={activePattern}
              gradientOrientation={gradientOrientation}
              contrastStepsCount={contrastStepsCount}
              grayscaleStepsCount={grayscaleStepsCount}
              showStepValues={showStepValues}
              sharpnessSizePx={sharpnessSizePx}
            />
          </button>

          <p className="mt-2.5 text-center text-xs text-gray-500 dark:text-gray-400">
            {t.clickHint}
          </p>
        </div>

        {/* Active Pattern Info + Dynamic Controls */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Tag className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              {t.currentPatternTitle}
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-wrap gap-2">
                <dt className="shrink-0 font-medium text-gray-500 dark:text-gray-400">{t.issueLabel}:</dt>
                <dd className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {activePattern.issueTag[language] ?? activePattern.issueTag['zh-CN']}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500 dark:text-gray-400">{t.whatToCheckLabel}:</dt>
                <dd className="mt-0.5 text-gray-800 dark:text-gray-200">
                  {activePattern.whatToCheck[language] ?? activePattern.whatToCheck['zh-CN']}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-gray-500 dark:text-gray-400">{t.tipLabel}:</dt>
                <dd className="mt-0.5 text-gray-600 dark:text-gray-400">
                  {activePattern.tip[language] ?? activePattern.tip['zh-CN']}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.optionsTitle}</h3>
            <div className="mt-3 space-y-4 text-sm">
              {activePattern.group === 'gradient' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t.orientationLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['horizontal', 'vertical'] as const).map(ori => (
                      <button
                        key={ori}
                        type="button"
                        onClick={() => setGradientOrientation(ori)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          gradientOrientation === ori
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {ori === 'horizontal' ? t.horizontal : t.vertical}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activePattern.group === 'contrast' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      {t.stepsLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {CONTRAST_STEP_PRESETS.map(count => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setContrastStepsCount(count)}
                          className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                            contrastStepsCount === count
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={showStepValues}
                      onChange={e => setShowStepValues(e.target.checked)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    {t.showStepValuesLabel}
                  </label>
                </>
              )}

              {activePattern.group === 'grayscale' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      {t.stepsLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {GRAYSCALE_STEP_PRESETS.map(count => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setGrayscaleStepsCount(count)}
                          className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                            grayscaleStepsCount === count
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={showStepValues}
                      onChange={e => setShowStepValues(e.target.checked)}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    {t.showStepValuesLabel}
                  </label>
                </>
              )}

              {activePattern.group === 'sharpness' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t.stripeSizeLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {SHARPNESS_SIZE_PRESETS.map(sz => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSharpnessSizePx(sz)}
                        className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                          sharpnessSizePx === sz
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {activePattern.sharpnessKind === 'crosshatch' ? `${sz * 8}px` : `${sz}px`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activePattern.group === 'solid' && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs dark:border-gray-700 dark:bg-gray-800/60">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500 dark:text-gray-400">HEX</span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">{activePattern.hex}</span>
                  </div>
                </div>
              )}

              <div className="border-t border-gray-100 pt-3 dark:border-gray-800">
                <p className="mb-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">{t.shortcutsTitle}</p>
                <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                  <li>{t.shortcutClick}</li>
                  <li>{t.shortcutArrows}</li>
                  <li>{t.shortcutEsc}</li>
                  <li>{t.shortcutHud}</li>
                  <li>{t.shortcutFullscreen}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Pattern Grid Selector */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.patternListTitle}</h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t.patternListHint}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FILTER_KEYS.map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterGroup(key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    filterGroup === key
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  {t.groupLabels[key]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visiblePatterns.map(p => {
              const isSelected = p.id === activePattern.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPatternById(p.id)}
                  className={`group overflow-hidden rounded-xl border text-left transition ${
                    isSelected
                      ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                      : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="h-20 w-full border-b border-gray-200 dark:border-gray-700">
                    <PatternCanvas
                      pattern={p}
                      gradientOrientation={gradientOrientation}
                      contrastStepsCount={contrastStepsCount}
                      grayscaleStepsCount={grayscaleStepsCount}
                      showStepValues={false}
                      sharpnessSizePx={sharpnessSizePx}
                      compact
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {p.labels[language] ?? p.labels['zh-CN']}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-gray-500 dark:text-gray-400">
                      {p.issueTag[language] ?? p.issueTag['zh-CN']}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Guide Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.guideTitle}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {t.guides.map(item => (
              <div
                key={item.title}
                className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/40"
              >
                <h4 className="text-xs font-semibold text-gray-900 dark:text-gray-100">{item.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t.disclaimer}</p>
        </div>
      </div>

      {/* Fullscreen / In-page Overlay Stage */}
      {isOverlayOpen && (
        <div
          ref={stageRef}
          className="fixed inset-0 z-50 h-screen w-screen cursor-pointer select-none overflow-hidden"
          onClick={() => goStep(1)}
          role="dialog"
          aria-modal="true"
          aria-label={activePattern.labels[language] ?? activePattern.labels['zh-CN']}
        >
          <PatternCanvas
            pattern={activePattern}
            gradientOrientation={gradientOrientation}
            contrastStepsCount={contrastStepsCount}
            grayscaleStepsCount={grayscaleStepsCount}
            showStepValues={showStepValues}
            sharpnessSizePx={sharpnessSizePx}
          />

          {showHud && (
            <div
              className="pointer-events-auto absolute bottom-5 left-1/2 flex w-[min(92vw,720px)] -translate-x-1/2 flex-col gap-2 rounded-2xl border border-white/20 bg-black/75 px-4 py-3 text-white shadow-xl backdrop-blur-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">
                      {activePattern.labels[language] ?? activePattern.labels['zh-CN']}
                    </span>
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-mono">
                      {activeIndex + 1}/{allPatterns.length}
                    </span>
                    {isFallbackMode && (
                      <span className="rounded bg-amber-500/30 px-1.5 py-0.5 text-[11px] text-amber-200">
                        {t.fallbackActiveNotice}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-white/80">
                    {activePattern.issueTag[language] ?? activePattern.issueTag['zh-CN']} —{' '}
                    {activePattern.whatToCheck[language] ?? activePattern.whatToCheck['zh-CN']}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goStep(-1)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    {t.prevBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => goStep(1)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25"
                  >
                    {t.nextBtn}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHud(false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {t.hideHudBtn}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void exitOverlay()}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600/85 px-2.5 py-1 text-xs font-medium hover:bg-red-600"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  {t.exitBtn}
                </button>
              </div>
            </div>
          )}

          {!showHud && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation()
                setShowHud(true)
              }}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1.5 text-[11px] text-white/90 opacity-60 backdrop-blur hover:opacity-100"
            >
              <Eye className="h-3.5 w-3.5" />
              {t.showHudBtn}
            </button>
          )}
        </div>
      )}
    </ToolPage>
  )
}
