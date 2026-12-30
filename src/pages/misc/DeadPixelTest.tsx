import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AUTO_CYCLE_PRESETS_MS,
  DEFAULT_AUTO_CYCLE_MS,
  type SequenceMode,
  buildColorSequence,
  clampAutoCycleMs,
  clampSequenceIndex,
  formatContrastRatio,
  formatLuminance,
  formatRgb,
  isFullscreenApiSupported,
  stepSequenceIndex,
} from '../../lib/deadPixelTest'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'

interface WebkitElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}

interface LocaleText {
  privacyNote: string
  fullscreenUnsupportedTitle: string
  fullscreenUnsupportedDesc: string
  fallbackActiveNotice: string
  startFullscreenBtn: string
  startOverlayBtn: string
  exitBtn: string
  previewHint: string
  sequenceLabel: string
  modeCore: string
  modeFull: string
  modeGrayscale: string
  autoCycleLabel: string
  autoStartBtn: string
  autoPauseBtn: string
  intervalLabel: string
  prevBtn: string
  nextBtn: string
  hideHudBtn: string
  showHudBtn: string
  resetChecklistBtn: string
  checkedCountLabel: string
  paletteTitle: string
  paletteHint: string
  checkedBadge: string
  colorInfoTitle: string
  currentColorLabel: string
  hexLabel: string
  rgbLabel: string
  luminanceLabel: string
  contrastBlackLabel: string
  contrastWhiteLabel: string
  overlayTextLabel: string
  textBlack: string
  textWhite: string
  purposeLabel: string
  controlsTitle: string
  controlClick: string
  controlKeys: string
  controlEsc: string
  controlHud: string
  controlAuto: string
  guideTitle: string
  guides: { title: string; body: string }[]
  safetyNote: string
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部素材、零持久化（仅内存记录本次已检查色块，不写入 localStorage）。',
    fullscreenUnsupportedTitle: '当前浏览器不支持原生 Fullscreen API',
    fullscreenUnsupportedDesc: '已自动降级为页面内全屏遮罩模式。仍可点击或按空格/方向键切换纯色，按 Esc 退出；如需隐藏浏览器标签栏，可手动按 F11（macOS 为 Ctrl+Cmd+F）。',
    fallbackActiveNotice: '当前为页内全屏降级模式',
    startFullscreenBtn: '开始全屏测试',
    startOverlayBtn: '页内全屏模式',
    exitBtn: '退出 (Esc)',
    previewHint: '点击预览区或上方按钮进入全屏纯色检测',
    sequenceLabel: '色序预设',
    modeCore: '基础 6 色',
    modeFull: '完整 10 色',
    modeGrayscale: '灰阶 5 级',
    autoCycleLabel: '自动轮换',
    autoStartBtn: '开始轮换',
    autoPauseBtn: '暂停轮换',
    intervalLabel: '间隔',
    prevBtn: '上一色',
    nextBtn: '下一色',
    hideHudBtn: '隐藏标注 (H)',
    showHudBtn: '显示标注 (H)',
    resetChecklistBtn: '重置已查记录',
    checkedCountLabel: '本次已查',
    paletteTitle: '纯色色板',
    paletteHint: '点击任意色块可立即切换并预览；全屏浏览时会自动标记当前色块为本次已查。',
    checkedBadge: '已查',
    colorInfoTitle: '当前颜色信息与用途',
    currentColorLabel: '当前颜色',
    hexLabel: 'HEX',
    rgbLabel: 'RGB',
    luminanceLabel: '相对亮度 (WCAG)',
    contrastBlackLabel: '对纯黑对比度',
    contrastWhiteLabel: '对纯白对比度',
    overlayTextLabel: '标注文字色',
    textBlack: '纯黑 #000000',
    textWhite: '纯白 #FFFFFF',
    purposeLabel: '检测重点',
    controlsTitle: '操作说明',
    controlClick: '点击画面：切换下一色',
    controlKeys: '空格 / → / ↓ / Enter：下一色；← / ↑：上一色',
    controlEsc: 'Esc：退出全屏或遮罩模式',
    controlHud: 'H：隐藏 / 显示角落标注文字，查看纯色画面',
    controlAuto: 'A：开启 / 暂停自动轮换',
    guideTitle: '坏点与屏幕瑕疵识别指南',
    guides: [
      {
        title: '亮点 / 常亮坏点',
        body: '在纯黑画面下格外明显，通常呈现白色、红色、绿色或蓝色固定小点；先轻轻擦拭确认不是灰尘或水渍。',
      },
      {
        title: '暗点 / 常灭坏点',
        body: '在纯白、纯红、纯绿、纯蓝画面下呈现固定黑点或灰点，尤其是纯绿背景因人眼敏感度最高而最容易发现。',
      },
      {
        title: '子像素异常 / 卡点',
        body: '在纯红/绿/蓝及其补色青/品红/黄之间切换，可判断是单个 RGB 子像素失效还是卡在常亮状态。',
      },
      {
        title: '漏光、竖纹与均匀性',
        body: '在纯黑下观察四角漏光（IPS 光晕与异常亮斑区分），在 20%/50% 灰阶下观察竖纹（Banding）、脏屏与色偏。',
      },
    ],
    safetyNote: '提示：建议将自动轮换间隔保持在 1 秒及以上，并避免在昏暗环境中长时间贴近高亮纯白屏幕。',
  },
  'en-US': {
    privacyNote: '100% client-side in your browser — zero uploads, zero external assets, and zero persistence (checked swatches live only in memory, never in localStorage).',
    fullscreenUnsupportedTitle: 'Native Fullscreen API is unavailable',
    fullscreenUnsupportedDesc: 'Automatically falling back to an in-page full-viewport overlay. Click or press Space/arrow keys to cycle solid colors, and press Esc to exit. You can also press F11 (Ctrl+Cmd+F on macOS) to hide browser chrome.',
    fallbackActiveNotice: 'In-page fullscreen fallback active',
    startFullscreenBtn: 'Start Fullscreen Test',
    startOverlayBtn: 'In-Page Fullscreen',
    exitBtn: 'Exit (Esc)',
    previewHint: 'Click the preview or button above to begin solid-color inspection',
    sequenceLabel: 'Color Sequence',
    modeCore: 'Core (6)',
    modeFull: 'Full (10)',
    modeGrayscale: 'Grayscale (5)',
    autoCycleLabel: 'Auto-cycle',
    autoStartBtn: 'Start Cycle',
    autoPauseBtn: 'Pause Cycle',
    intervalLabel: 'Interval',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    hideHudBtn: 'Hide Label (H)',
    showHudBtn: 'Show Label (H)',
    resetChecklistBtn: 'Reset Checked',
    checkedCountLabel: 'Checked',
    paletteTitle: 'Solid Color Palette',
    paletteHint: 'Click any swatch to jump to it. Colors viewed in fullscreen are automatically marked as checked for this session.',
    checkedBadge: 'Done',
    colorInfoTitle: 'Active Color Details',
    currentColorLabel: 'Current Color',
    hexLabel: 'HEX',
    rgbLabel: 'RGB',
    luminanceLabel: 'Relative Luminance',
    contrastBlackLabel: 'Contrast vs Black',
    contrastWhiteLabel: 'Contrast vs White',
    overlayTextLabel: 'Label Text Color',
    textBlack: 'Black #000000',
    textWhite: 'White #FFFFFF',
    purposeLabel: 'What to Look For',
    controlsTitle: 'Controls',
    controlClick: 'Click screen: next color',
    controlKeys: 'Space / → / ↓ / Enter: next; ← / ↑: previous',
    controlEsc: 'Esc: exit fullscreen or overlay',
    controlHud: 'H: toggle corner label overlay for a pure solid screen',
    controlAuto: 'A: toggle auto-cycle playback',
    guideTitle: 'How to Spot Screen Defects',
    guides: [
      {
        title: 'Bright / Stuck Pixels',
        body: 'Most visible on pure black as a tiny white, red, green, or blue dot. Wipe the screen gently first to rule out dust.',
      },
      {
        title: 'Dead / Dark Pixels',
        body: 'Appear as tiny black dots on white, red, green, or blue. Pure green is especially effective because eyes are most sensitive to green.',
      },
      {
        title: 'Sub-pixel Defects',
        body: 'Cycling between Red, Green, Blue and Cyan, Magenta, Yellow isolates whether a single RGB sub-pixel is dead or stuck on.',
      },
      {
        title: 'Bleed, Banding & Uniformity',
        body: 'Use pure black to check backlight bleed along edges, and 20% / 50% gray to inspect vertical banding, dirty screen effect, and tinting.',
      },
    ],
    safetyNote: 'Tip: Keep auto-cycle intervals at 1 second or longer, and avoid staring closely at bright white fills in a dark room.',
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内でローカル動作します。外部送信・外部素材・永続保存なし（確認済み記録はメモリ内のみ、localStorage への書き込みなし）。',
    fullscreenUnsupportedTitle: 'このブラウザではネイティブ Fullscreen API が利用できません',
    fullscreenUnsupportedDesc: 'ページ内の全画面オーバーレイ表示へ自動フォールバックします。クリックまたはスペース／矢印キーで色を切り替え、Esc で終了できます（タブバーを隠すには F11／macOS は Ctrl+Cmd+F を押してください）。',
    fallbackActiveNotice: 'ページ内全画面フォールバック表示中',
    startFullscreenBtn: '全画面テストを開始',
    startOverlayBtn: 'ページ内全画面',
    exitBtn: '終了 (Esc)',
    previewHint: 'プレビューまたは上のボタンを押して全画面チェックを開始',
    sequenceLabel: 'カラーシーケンス',
    modeCore: '基本 6 色',
    modeFull: 'フル 10 色',
    modeGrayscale: 'グレースケール 5 段階',
    autoCycleLabel: '自動切替',
    autoStartBtn: '自動再生',
    autoPauseBtn: '一時停止',
    intervalLabel: '間隔',
    prevBtn: '前の色',
    nextBtn: '次の色',
    hideHudBtn: 'ラベル非表示 (H)',
    showHudBtn: 'ラベル表示 (H)',
    resetChecklistBtn: '記録をリセット',
    checkedCountLabel: '確認済み',
    paletteTitle: '単色パレット',
    paletteHint: '各スウォッチをクリックして即座に切り替えられます。全画面表示で確認した色は今回のセッション内で自動マークされます。',
    checkedBadge: '確認済',
    colorInfoTitle: '現在のカラー情報と用途',
    currentColorLabel: '現在の色',
    hexLabel: 'HEX',
    rgbLabel: 'RGB',
    luminanceLabel: '相対輝度 (WCAG)',
    contrastBlackLabel: '黒とのコントラスト比',
    contrastWhiteLabel: '白とのコントラスト比',
    overlayTextLabel: 'ラベル文字色',
    textBlack: '黒 #000000',
    textWhite: '白 #FFFFFF',
    purposeLabel: '確認ポイント',
    controlsTitle: '操作方法',
    controlClick: '画面をクリック：次の色へ',
    controlKeys: 'Space / → / ↓ / Enter：次へ、← / ↑：前へ',
    controlEsc: 'Esc：全画面またはオーバーレイを終了',
    controlHud: 'H：コーナーラベルの表示／非表示を切替',
    controlAuto: 'A：自動切替の開始／一時停止',
    guideTitle: 'ドット抜け・画面不具合の確認ガイド',
    guides: [
      {
        title: '輝点（常時点灯）',
        body: '真っ黒な画面で白・赤・緑・青の小さな点として目立ちます。まずホコリや汚れでないことを軽く拭いて確認してください。',
      },
      {
        title: '黒点（常時消灯）',
        body: '白・赤・緑・青の画面で小さな黒い点として現れます。特に緑色は人の目が最も敏感なため発見しやすい色です。',
      },
      {
        title: 'サブピクセル異常',
        body: '赤・緑・青と補色のシアン・マゼンタ・イエローを切り替えることで、どのサブピクセルが欠損・固定しているか判別できます。',
      },
      {
        title: '光漏れ・バンディング・ムラ',
        body: '黒画面でバックライト漏れを、20%・50% グレー画面で縦縞バンディングや色ムラ・画面の汚れ（DSE）を確認できます。',
      },
    ],
    safetyNote: 'ご注意：自動切替は 1 秒以上の間隔を推奨します。暗い部屋で明るい白画面を至近距離で見続けないでください。',
  },
}

export default function DeadPixelTest() {
  const { language } = useI18n()
  const txt = TEXT[language] ?? TEXT['zh-CN']

  const [mode, setMode] = useState<SequenceMode>('full')
  const sequence = useMemo(() => buildColorSequence(mode), [mode])

  const [index, setIndex] = useState(0)
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  const [isTesting, setIsTesting] = useState(false)
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false)
  const [usingFallback, setUsingFallback] = useState(false)
  const [showHud, setShowHud] = useState(true)
  const [autoCycle, setAutoCycle] = useState(false)
  const [intervalMs, setIntervalMs] = useState(DEFAULT_AUTO_CYCLE_MS)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const usingFallbackRef = useRef(false)
  const fullscreenSupported = useMemo(() => isFullscreenApiSupported(), [])

  const safeIndex = clampSequenceIndex(index, sequence.length)
  const activeColor = sequence[safeIndex] ?? sequence[0]

  const markChecked = useCallback((colorId: string) => {
    setCheckedIds(prev => (prev.includes(colorId) ? prev : [...prev, colorId]))
  }, [])

  const goStep = useCallback(
    (delta: number) => {
      setIndex(prev => stepSequenceIndex(prev, delta, sequence.length, true))
    },
    [sequence.length],
  )

  const handleModeChange = useCallback((nextMode: SequenceMode) => {
    setMode(nextMode)
    setIndex(0)
  }, [])

  const exitTest = useCallback(async () => {
    usingFallbackRef.current = false
    setAutoCycle(false)
    setIsTesting(false)
    setUsingFallback(false)
    const doc = document as WebkitDocument
    const activeFs = doc.fullscreenElement ?? doc.webkitFullscreenElement
    if (activeFs) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen()
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen()
        }
      } catch {
        // Ignore browser exit rejections cleanly
      }
    }
    setIsNativeFullscreen(false)
  }, [])

  const startTest = useCallback(
    async (forceFallback = false) => {
      flushSync(() => {
        setShowHud(true)
        setIsTesting(true)
        markChecked(activeColor.id)
      })

      if (forceFallback || !fullscreenSupported) {
        usingFallbackRef.current = true
        setUsingFallback(true)
        setIsNativeFullscreen(false)
        return
      }

      const el = stageRef.current as WebkitElement | null
      if (!el) {
        usingFallbackRef.current = true
        setUsingFallback(true)
        return
      }

      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen()
          usingFallbackRef.current = false
          setUsingFallback(false)
          setIsNativeFullscreen(true)
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen()
          usingFallbackRef.current = false
          setUsingFallback(false)
          setIsNativeFullscreen(true)
        } else {
          usingFallbackRef.current = true
          setUsingFallback(true)
          setIsNativeFullscreen(false)
        }
      } catch {
        usingFallbackRef.current = true
        setUsingFallback(true)
        setIsNativeFullscreen(false)
      }
    },
    [activeColor.id, fullscreenSupported, markChecked],
  )

  // Mark viewed color as checked while actively testing.
  useEffect(() => {
    if (isTesting && activeColor) {
      markChecked(activeColor.id)
    }
  }, [activeColor, isTesting, markChecked])

  // Sync when the user exits native fullscreen via browser UI or Esc.
  useEffect(() => {
    const onFsChange = () => {
      const doc = document as WebkitDocument
      const activeFs = doc.fullscreenElement ?? doc.webkitFullscreenElement
      if (activeFs) {
        usingFallbackRef.current = false
        setIsNativeFullscreen(true)
        setUsingFallback(false)
      } else {
        setIsNativeFullscreen(false)
        if (!usingFallbackRef.current) {
          setIsTesting(false)
          setAutoCycle(false)
        }
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    document.addEventListener('webkitfullscreenchange', onFsChange as EventListener)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      document.removeEventListener('webkitfullscreenchange', onFsChange as EventListener)
    }
  }, [])

  // Auto-cycle timer.
  useEffect(() => {
    if (!autoCycle) return
    const safeDelay = clampAutoCycleMs(intervalMs)
    const timer = window.setInterval(() => {
      setIndex(prev => stepSequenceIndex(prev, 1, sequence.length, true))
    }, safeDelay)
    return () => window.clearInterval(timer)
  }, [autoCycle, intervalMs, sequence.length])

  // Keyboard shortcuts during testing.
  useEffect(() => {
    if (!isTesting) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault()
        goStep(1)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        goStep(-1)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        void exitTest()
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        setShowHud(v => !v)
      } else if (e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setAutoCycle(v => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [exitTest, goStep, isTesting])

  // Prevent background scrolling while the in-page overlay is visible.
  useEffect(() => {
    if (!isTesting) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isTesting])

  const checkedInCurrentMode = useMemo(
    () => sequence.filter(c => checkedIds.includes(c.id)).length,
    [checkedIds, sequence],
  )

  const fgColor = activeColor.foreground
  const hudBg = fgColor === '#000000' ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.62)'
  const hudBorder = fgColor === '#000000' ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.22)'

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy / zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{txt.privacyNote}</span>
        </div>

        {/* Unsupported Fullscreen API notice */}
        {!fullscreenSupported && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold">{txt.fullscreenUnsupportedTitle}</p>
              <p className="mt-0.5 opacity-90">{txt.fullscreenUnsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Main stage preview + controls */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-5">
          {/* Interactive Preview Area */}
          <button
            type="button"
            onClick={() => void startTest(false)}
            style={{ backgroundColor: activeColor.hex, color: fgColor }}
            className="relative w-full h-56 sm:h-72 rounded-xl border border-gray-300 dark:border-gray-700 overflow-hidden transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer flex flex-col items-center justify-center gap-2 select-none"
          >
            <div
              className="flex flex-col items-center gap-1.5 px-5 py-3 rounded-xl backdrop-blur-sm"
              style={{ backgroundColor: hudBg, border: `1px solid ${hudBorder}` }}
            >
              <div className="flex items-center gap-2 text-lg font-bold">
                <Monitor className="w-5 h-5" />
                <span>{activeColor.labels[language] ?? activeColor.labels['zh-CN']}</span>
                <span className="font-mono text-sm opacity-80">{activeColor.hex}</span>
              </div>
              <div className="text-xs sm:text-sm opacity-90 flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{txt.previewHint}</span>
              </div>
              <div className="text-[11px] font-mono opacity-75">
                {safeIndex + 1} / {sequence.length}
              </div>
            </div>
          </button>

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void startTest(false)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
                <span>{txt.startFullscreenBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => void startTest(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium text-sm transition-colors"
              >
                <Monitor className="w-4 h-4" />
                <span>{txt.startOverlayBtn}</span>
              </button>
              <div className="inline-flex rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => goStep(-1)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">{txt.prevBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goStep(1)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-sm border-l border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <span className="hidden sm:inline">{txt.nextBtn}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoCycle(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  autoCycle
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {autoCycle ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{autoCycle ? txt.autoPauseBtn : txt.autoStartBtn}</span>
              </button>
              <label className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                <span>{txt.intervalLabel}</span>
                <select
                  value={intervalMs}
                  onChange={e => setIntervalMs(clampAutoCycleMs(Number(e.target.value)))}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-sm text-gray-900 dark:text-gray-100"
                >
                  {AUTO_CYCLE_PRESETS_MS.map(ms => (
                    <option key={ms} value={ms}>
                      {(ms / 1000).toFixed(1)}s
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Sequence selector + session checklist summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">{txt.sequenceLabel}:</span>
              {(
                [
                  { id: 'full', label: txt.modeFull },
                  { id: 'core', label: txt.modeCore },
                  { id: 'grayscale', label: txt.modeGrayscale },
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleModeChange(opt.id)}
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                    mode === opt.id
                      ? 'border-brand-500 bg-brand-600 text-white'
                      : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>
                  {txt.checkedCountLabel}: <strong className="font-mono text-gray-900 dark:text-gray-100">{checkedInCurrentMode}/{sequence.length}</strong>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{txt.resetChecklistBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Swatch palette grid */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-3">
          <div>
            <h2 className="text-base font-semibold">{txt.paletteTitle}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{txt.paletteHint}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {sequence.map((color, i) => {
              const selected = i === safeIndex
              const checked = checkedIds.includes(color.id)
              return (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => {
                    setIndex(i)
                    markChecked(color.id)
                  }}
                  className={`group rounded-xl border p-2 text-left transition-all ${
                    selected
                      ? 'border-brand-500 ring-2 ring-brand-500/30 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-400 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className="h-12 w-full rounded-lg border border-black/10 dark:border-white/15 flex items-end justify-end p-1"
                    style={{ backgroundColor: color.hex }}
                  >
                    {checked && (
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium"
                        style={{
                          color: color.foreground,
                          backgroundColor: color.foreground === '#000000' ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)',
                        }}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {txt.checkedBadge}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <span className="text-xs font-medium truncate">
                      {color.labels[language] ?? color.labels['zh-CN']}
                    </span>
                    <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {color.hex}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Active color telemetry & controls */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-base font-semibold">{txt.colorInfoTitle}</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.currentColorLabel}</dt>
                <dd className="mt-1 font-semibold flex items-center gap-2">
                  <span
                    className="inline-block w-3.5 h-3.5 rounded-sm border border-black/15 dark:border-white/25"
                    style={{ backgroundColor: activeColor.hex }}
                  />
                  <span>{activeColor.labels[language] ?? activeColor.labels['zh-CN']}</span>
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.hexLabel} / {txt.rgbLabel}</dt>
                <dd className="mt-1 font-mono text-xs sm:text-sm font-medium">
                  {activeColor.hex} · {formatRgb(activeColor.rgb)}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.luminanceLabel}</dt>
                <dd className="mt-1 font-mono text-xs sm:text-sm font-medium">{formatLuminance(activeColor.luminance)}</dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.overlayTextLabel}</dt>
                <dd className="mt-1 font-mono text-xs sm:text-sm font-medium">
                  {activeColor.foreground === '#000000' ? txt.textBlack : txt.textWhite}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.contrastBlackLabel}</dt>
                <dd className="mt-1 font-mono text-xs sm:text-sm font-medium">{formatContrastRatio(activeColor.contrastOnBlack)}</dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{txt.contrastWhiteLabel}</dt>
                <dd className="mt-1 font-mono text-xs sm:text-sm font-medium">{formatContrastRatio(activeColor.contrastOnWhite)}</dd>
              </div>
            </dl>
            <div className="rounded-lg bg-brand-50/60 dark:bg-brand-950/30 border border-brand-100 dark:border-brand-900/50 p-3 text-sm">
              <span className="font-semibold text-brand-800 dark:text-brand-200">{txt.purposeLabel}: </span>
              <span className="text-brand-900/90 dark:text-brand-100/90">
                {activeColor.purpose[language] ?? activeColor.purpose['zh-CN']}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-base font-semibold">{txt.controlsTitle}</h2>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                <span>{txt.controlClick}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                <span>{txt.controlKeys}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                <span>{txt.controlEsc}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                <span>{txt.controlHud}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                <span>{txt.controlAuto}</span>
              </li>
            </ul>
            <p className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
              {txt.safetyNote}
            </p>
          </div>
        </div>

        {/* Inspection guide */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold">{txt.guideTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {txt.guides.map(item => (
              <div key={item.title} className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fullscreen / fallback solid-color stage */}
      {isTesting && (
        <div
          ref={stageRef}
          onClick={() => goStep(1)}
          style={{ backgroundColor: activeColor.hex, color: fgColor }}
          className="fixed inset-0 z-50 w-screen h-screen cursor-pointer select-none"
          role="dialog"
          aria-modal="true"
          aria-label={activeColor.labels[language] ?? activeColor.labels['zh-CN']}
        >
          {showHud && (
            <div
              onClick={e => e.stopPropagation()}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 max-w-[92vw] rounded-2xl px-4 py-2.5 backdrop-blur-sm flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs sm:text-sm"
              style={{ backgroundColor: hudBg, border: `1px solid ${hudBorder}`, color: fgColor }}
            >
              <div className="font-semibold flex items-center gap-1.5">
                <span>{activeColor.labels[language] ?? activeColor.labels['zh-CN']}</span>
                <span className="font-mono opacity-80">{activeColor.hex}</span>
                <span className="font-mono opacity-75">
                  ({safeIndex + 1}/{sequence.length})
                </span>
              </div>

              {usingFallback && !isNativeFullscreen && (
                <span className="text-[11px] opacity-80 px-2 py-0.5 rounded-full" style={{ border: `1px solid ${hudBorder}` }}>
                  {txt.fallbackActiveNotice}
                </span>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goStep(-1)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 transition-opacity"
                  style={{ border: `1px solid ${hudBorder}` }}
                  title={txt.prevBtn}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{txt.prevBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goStep(1)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 transition-opacity"
                  style={{ border: `1px solid ${hudBorder}` }}
                  title={txt.nextBtn}
                >
                  <span className="hidden sm:inline">{txt.nextBtn}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoCycle(v => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 transition-opacity"
                  style={{ border: `1px solid ${hudBorder}` }}
                  title={autoCycle ? txt.autoPauseBtn : txt.autoStartBtn}
                >
                  {autoCycle ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowHud(false)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:opacity-80 transition-opacity"
                  style={{ border: `1px solid ${hudBorder}` }}
                  title={txt.hideHudBtn}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{txt.hideHudBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void exitTest()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium hover:opacity-80 transition-opacity"
                  style={{ border: `1px solid ${hudBorder}` }}
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>{txt.exitBtn}</span>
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
              aria-label={txt.showHudBtn}
              title={txt.showHudBtn}
              className="fixed bottom-4 right-4 p-2 rounded-full opacity-20 hover:opacity-90 transition-opacity"
              style={{ backgroundColor: hudBg, color: fgColor, border: `1px solid ${hudBorder}` }}
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </ToolPage>
  )
}
