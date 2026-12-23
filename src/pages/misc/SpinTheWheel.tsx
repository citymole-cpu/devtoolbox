import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import {
  RotateCcw,
  Trash2,
  Play,
  Sparkles,
  ShieldCheck,
  History,
  AlertCircle,
  CheckCircle2,
  ListChecks,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MIN_WHEEL_ITEMS,
  MAX_WHEEL_ITEMS,
  MAX_HISTORY_ITEMS,
  WHEEL_PRESETS,
  parseWheelOptions,
  buildWheelSectors,
  computeSpinPlan,
  removeItemAtIndex,
  createHistoryEntry,
  easeOutQuart,
  describeSectorPath,
  polarToCartesian,
  formatItemsToText,
  formatHistoryForCopy,
  truncateSectorLabel,
  type SupportedLocale,
  type WheelHistoryEntry,
  type WheelErrorCode,
} from '../../lib/spinTheWheel'

interface WheelCopy {
  privacyBadge: string
  privacyNote: string
  spinBtn: string
  spinningBtn: string
  centerSpin: string
  resetBtn: string
  optionsTitle: string
  optionsHint: string
  countBadge: (count: number, max: number) => string
  removedMeta: (empty: number, dupes: number) => string
  presetsLabel: string
  dedupToggle: string
  dedupHint: string
  removeAfterToggle: string
  removeAfterHint: string
  winnerLabel: string
  winnerRemovedNotice: string
  copyWinner: string
  copyHistory: string
  clearHistory: string
  historyTitle: string
  historyEmpty: string
  removedBadge: string
  roundLabel: (n: number) => string
  remainingAfterLabel: (n: number) => string
  errorTitle: string
  errors: Record<WheelErrorCode, string>
  onlyOneLeftWarning: string
  readyHint: string
  tipKeyboard: string
  wheelAria: (count: number) => string
}

const WHEEL_I18N: Record<SupportedLocale, WheelCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote: '所有选项解析、随机抽取与转盘动画均在浏览器本地完成，零网络请求，选项与历史记录不会上传或保存，刷新页面即清空。',
    spinBtn: '开始旋转',
    spinningBtn: '旋转中…',
    centerSpin: '开始',
    resetBtn: '重置',
    optionsTitle: '选项列表（每行一个）',
    optionsHint: `支持 ${MIN_WHEEL_ITEMS}–${MAX_WHEEL_ITEMS} 个选项，自动过滤空行。`,
    countBadge: (count, max) => `${count} / ${max}`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`已过滤 ${empty} 个空行`)
      if (dupes > 0) parts.push(`已去重 ${dupes} 项`)
      return parts.join(' · ')
    },
    presetsLabel: '快速预设',
    dedupToggle: '去重选项',
    dedupHint: '自动移除完全相同的重复行',
    removeAfterToggle: '抽中后移除',
    removeAfterHint: '不放回抽取，适合点名与逐项分配',
    winnerLabel: '本次抽中',
    winnerRemovedNotice: '已自动从选项列表中移除该项',
    copyWinner: '复制结果',
    copyHistory: '复制历史',
    clearHistory: '清空',
    historyTitle: '抽取历史',
    historyEmpty: '暂无抽取记录，点击“开始旋转”试试吧。',
    removedBadge: '已移除',
    roundLabel: n => `第 ${n} 轮`,
    remainingAfterLabel: n => `剩 ${n} 项`,
    errorTitle: '选项无效',
    errors: {
      empty: '请至少输入 2 个非空选项（每行一个）。',
      too_few: `至少需要 ${MIN_WHEEL_ITEMS} 个有效选项才能转动转盘。`,
      too_many: `最多支持 ${MAX_WHEEL_ITEMS} 个选项，请精简后再试。`,
    },
    onlyOneLeftWarning: '仅剩 1 个选项，无法继续旋转。请补充选项或点击“重置”。',
    readyHint: '点击转盘中心或“开始旋转”按钮抽奖',
    tipKeyboard: '提示：按空格键（不在输入框内时）也可启动转盘。',
    wheelAria: count => `包含 ${count} 个等分选项的抽奖转盘`,
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote: 'All option parsing, random selection, and wheel animation run locally in your browser with zero network requests. Options and history are never uploaded or persisted.',
    spinBtn: 'Spin the Wheel',
    spinningBtn: 'Spinning…',
    centerSpin: 'SPIN',
    resetBtn: 'Reset',
    optionsTitle: 'Options (one per line)',
    optionsHint: `Supports ${MIN_WHEEL_ITEMS}–${MAX_WHEEL_ITEMS} options. Blank lines are removed automatically.`,
    countBadge: (count, max) => `${count} / ${max}`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`${empty} blank removed`)
      if (dupes > 0) parts.push(`${dupes} duplicate removed`)
      return parts.join(' · ')
    },
    presetsLabel: 'Presets',
    dedupToggle: 'Deduplicate options',
    dedupHint: 'Remove exact duplicate lines automatically',
    removeAfterToggle: 'Remove winner after spin',
    removeAfterHint: 'Draw without replacement for name picking',
    winnerLabel: 'Winner',
    winnerRemovedNotice: 'Removed from the wheel automatically',
    copyWinner: 'Copy Winner',
    copyHistory: 'Copy History',
    clearHistory: 'Clear',
    historyTitle: 'Spin History',
    historyEmpty: 'No spins yet. Click “Spin the Wheel” to start.',
    removedBadge: 'Removed',
    roundLabel: n => `#${n}`,
    remainingAfterLabel: n => `${n} left`,
    errorTitle: 'Invalid options',
    errors: {
      empty: `Please enter at least ${MIN_WHEEL_ITEMS} non-empty options (one per line).`,
      too_few: `At least ${MIN_WHEEL_ITEMS} valid options are required to spin.`,
      too_many: `Maximum ${MAX_WHEEL_ITEMS} options are supported. Please shorten your list.`,
    },
    onlyOneLeftWarning: 'Only 1 option left. Add more options or click Reset to spin again.',
    readyHint: 'Click the center hub or “Spin the Wheel” to draw',
    tipKeyboard: 'Tip: press Space (outside the text box) to spin.',
    wheelAria: count => `Prize wheel with ${count} equal sectors`,
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote: '選択肢の解析・抽選・アニメーションはすべてブラウザ内で完結し、通信は一切発生しません。入力内容や履歴は送信・保存されず、再読み込みで消去されます。',
    spinBtn: 'ルーレットを回す',
    spinningBtn: '回転中…',
    centerSpin: '回す',
    resetBtn: 'リセット',
    optionsTitle: '選択肢（1行につき1項目）',
    optionsHint: `${MIN_WHEEL_ITEMS}〜${MAX_WHEEL_ITEMS} 項目まで対応。空行は自動除外されます。`,
    countBadge: (count, max) => `${count} / ${max}`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`空行 ${empty} 件除外`)
      if (dupes > 0) parts.push(`重複 ${dupes} 件除外`)
      return parts.join(' · ')
    },
    presetsLabel: 'プリセット',
    dedupToggle: '重複を除外',
    dedupHint: '同じ内容の行を自動でまとめます',
    removeAfterToggle: '当選後に除外',
    removeAfterHint: '重複なしで順番に抽選したい場合に便利です',
    winnerLabel: '当選結果',
    winnerRemovedNotice: '当選項目をリストから自動で除外しました',
    copyWinner: '結果をコピー',
    copyHistory: '履歴をコピー',
    clearHistory: 'クリア',
    historyTitle: '抽選履歴',
    historyEmpty: 'まだ履歴がありません。「ルーレットを回す」を押してください。',
    removedBadge: '除外済',
    roundLabel: n => `#${n}`,
    remainingAfterLabel: n => `残 ${n}`,
    errorTitle: '入力エラー',
    errors: {
      empty: `${MIN_WHEEL_ITEMS} 件以上の選択肢を1行ずつ入力してください。`,
      too_few: `ルーレットを回すには最低 ${MIN_WHEEL_ITEMS} 件の選択肢が必要です。`,
      too_many: `選択肢は最大 ${MAX_WHEEL_ITEMS} 件までです。減らしてからお試しください。`,
    },
    onlyOneLeftWarning: '残りが 1 件のみのため回せません。項目を追加するか「リセット」を押してください。',
    readyHint: '中央のボタンまたは「ルーレットを回す」で開始',
    tipKeyboard: 'ヒント：入力欄以外の場所で Space キーを押しても回せます。',
    wheelAria: count => `${count} 等分の抽選ルーレット`,
  },
}

const WHEEL_SIZE = 440
const WHEEL_CX = WHEEL_SIZE / 2
const WHEEL_CY = WHEEL_SIZE / 2
const WHEEL_RADIUS = 196

function getLabelStyle(count: number): { fontSize: number; maxChars: number; radiusRatio: number; showText: boolean } {
  if (count <= 6) return { fontSize: 16, maxChars: 12, radiusRatio: 0.62, showText: true }
  if (count <= 12) return { fontSize: 14, maxChars: 11, radiusRatio: 0.64, showText: true }
  if (count <= 20) return { fontSize: 11.5, maxChars: 9, radiusRatio: 0.67, showText: true }
  if (count <= 36) return { fontSize: 9.5, maxChars: 7, radiusRatio: 0.72, showText: true }
  if (count <= 60) return { fontSize: 7.5, maxChars: 5, radiusRatio: 0.77, showText: true }
  return { fontSize: 6.2, maxChars: 4, radiusRatio: 0.8, showText: true }
}

function getDefaultText(locale: SupportedLocale): string {
  return formatItemsToText(WHEEL_PRESETS[0].items[locale])
}

function formatTime(ts: number, locale: SupportedLocale): string {
  try {
    return new Date(ts).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function SpinTheWheel() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = WHEEL_I18N[locale]

  const [rawText, setRawText] = useState<string>(() => getDefaultText(locale))
  const [activePresetId, setActivePresetId] = useState<string>(WHEEL_PRESETS[0].id)
  const [deduplicate, setDeduplicate] = useState<boolean>(true)
  const [removeAfterPick, setRemoveAfterPick] = useState<boolean>(false)

  const [rotation, setRotation] = useState<number>(0)
  const [isSpinning, setIsSpinning] = useState<boolean>(false)
  const [lastWinner, setLastWinner] = useState<{
    label: string
    round: number
    removed: boolean
  } | null>(null)
  const [history, setHistory] = useState<WheelHistoryEntry[]>([])
  const [roundCounter, setRoundCounter] = useState<number>(0)

  const rotationRef = useRef<number>(0)
  const rafRef = useRef<number | null>(null)
  const isSpinningRef = useRef<boolean>(false)
  const lastLocaleRef = useRef<SupportedLocale>(locale)

  useEffect(() => {
    rotationRef.current = rotation
  }, [rotation])

  useEffect(() => {
    isSpinningRef.current = isSpinning
  }, [isSpinning])

  // Switch preset sample text automatically if the user has not edited away from a pristine preset.
  useEffect(() => {
    if (lastLocaleRef.current === locale) return
    const prevLocale = lastLocaleRef.current
    lastLocaleRef.current = locale
    if (isSpinningRef.current) return
    const matched = WHEEL_PRESETS.find(
      p => formatItemsToText(p.items[prevLocale]) === rawText
    )
    if (matched) {
      setRawText(formatItemsToText(matched.items[locale]))
      setActivePresetId(matched.id)
    }
  }, [locale, rawText])

  // Clean up animation frame on unmount.
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [])

  const parsed = useMemo(
    () => parseWheelOptions(rawText, { deduplicate, minItems: MIN_WHEEL_ITEMS, maxItems: MAX_WHEEL_ITEMS }),
    [rawText, deduplicate]
  )

  const sectors = useMemo(
    () => (parsed.items.length > 0 ? buildWheelSectors(parsed.items) : []),
    [parsed.items]
  )

  const labelStyle = useMemo(
    () => getLabelStyle(Math.max(1, sectors.length)),
    [sectors.length]
  )

  const canSpin = parsed.ok && !isSpinning

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const handleSpin = useCallback(() => {
    if (isSpinningRef.current || !parsed.ok) return

    const snapshotItems = [...parsed.items]
    const currentRot = rotationRef.current
    const plan = computeSpinPlan(snapshotItems, currentRot)
    const nextRound = roundCounter + 1

    setIsSpinning(true)
    isSpinningRef.current = true
    setLastWinner(null)

    const startTime = performance.now()
    const duration = plan.durationMs

    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1
      const eased = easeOutQuart(progress)
      const nextAngle = plan.startRotation + plan.deltaAngle * eased
      rotationRef.current = nextAngle
      setRotation(nextAngle)

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step)
        return
      }

      rafRef.current = null
      rotationRef.current = plan.targetRotation
      setRotation(plan.targetRotation)
      setIsSpinning(false)
      isSpinningRef.current = false
      setRoundCounter(nextRound)

      const shouldRemove = removeAfterPick
      let remainingAfter = snapshotItems.length
      if (shouldRemove) {
        const nextItems = removeItemAtIndex(snapshotItems, plan.winnerIndex)
        remainingAfter = nextItems.length
        setRawText(formatItemsToText(nextItems))
      }

      const entry = createHistoryEntry({
        label: plan.winnerLabel,
        index: plan.winnerIndex,
        round: nextRound,
        remainingCountAfter: remainingAfter,
        removedAfterPick: shouldRemove,
      })

      setLastWinner({
        label: plan.winnerLabel,
        round: nextRound,
        removed: shouldRemove,
      })
      setHistory(prev => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS))
    }

    rafRef.current = requestAnimationFrame(step)
  }, [parsed.ok, parsed.items, roundCounter, removeAfterPick])

  // Keyboard shortcut: Space triggers spin when not typing in inputs.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (canSpin) {
        e.preventDefault()
        handleSpin()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [canSpin, handleSpin])

  const handleSelectPreset = (presetId: string) => {
    const preset = WHEEL_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    stopAnimation()
    setIsSpinning(false)
    isSpinningRef.current = false
    setActivePresetId(preset.id)
    setRawText(formatItemsToText(preset.items[locale]))
    setLastWinner(null)
    setRotation(0)
    rotationRef.current = 0
  }

  const handleReset = () => {
    stopAnimation()
    setIsSpinning(false)
    isSpinningRef.current = false
    const preset = WHEEL_PRESETS.find(p => p.id === activePresetId) ?? WHEEL_PRESETS[0]
    setRawText(formatItemsToText(preset.items[locale]))
    setActivePresetId(preset.id)
    setRotation(0)
    rotationRef.current = 0
    setLastWinner(null)
    setHistory([])
    setRoundCounter(0)
  }

  const handleClearHistory = () => {
    setHistory([])
    setRoundCounter(0)
  }

  const historyCopyText = useMemo(() => formatHistoryForCopy(history), [history])
  const removedMeta = copy.removedMeta(parsed.removedEmpty, parsed.removedDuplicates)

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy notice */}
        <div className="flex flex-wrap items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-0.5">
            <span className="font-semibold">{copy.privacyBadge}</span>
            <p className="text-emerald-700/90 dark:text-emerald-300/80">{copy.privacyNote}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Wheel + Winner banner */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-sm flex flex-col items-center gap-5">
              {/* Wheel stage */}
              <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center select-none">
                {/* Fixed 12 o'clock pointer */}
                <div
                  className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 -translate-y-0.5 z-20 drop-shadow-md"
                  aria-hidden="true"
                >
                  <svg width="36" height="38" viewBox="0 0 36 38">
                    <path
                      d="M18 36 L4 8 A14 14 0 0 1 32 8 Z"
                      fill="#111827"
                      stroke="#ffffff"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <circle cx="18" cy="11" r="4" fill="#f59e0b" />
                  </svg>
                </div>

                {/* SVG Wheel */}
                {sectors.length > 0 ? (
                  <svg
                    viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
                    className="w-full h-full drop-shadow-lg"
                    role="img"
                    aria-label={copy.wheelAria(sectors.length)}
                  >
                    {/* Outer decorative rim */}
                    <circle
                      cx={WHEEL_CX}
                      cy={WHEEL_CY}
                      r={WHEEL_RADIUS + 8}
                      className="fill-gray-100 dark:fill-gray-800 stroke-gray-300 dark:stroke-gray-700"
                      strokeWidth="3"
                    />

                    {/* Rotating sectors group */}
                    <g transform={`rotate(${rotation} ${WHEEL_CX} ${WHEEL_CY})`}>
                      {sectors.map(sector => {
                        const pathData = describeSectorPath(
                          WHEEL_CX,
                          WHEEL_CY,
                          WHEEL_RADIUS,
                          sector.startAngle,
                          sector.endAngle
                        )
                        const textPoint = polarToCartesian(
                          WHEEL_CX,
                          WHEEL_CY,
                          WHEEL_RADIUS * labelStyle.radiusRatio,
                          sector.midAngle
                        )
                        // Rotate label along radius so text reads cleanly outward from center.
                        // Clock-angle midAngle - 90 places text along the radial ray.
                        const isLeftHalf = sector.midAngle > 180
                        const textAngle = isLeftHalf
                          ? sector.midAngle + 90
                          : sector.midAngle - 90

                        return (
                          <g key={`${sector.index}-${sector.label}`}>
                            <path
                              d={pathData}
                              fill={sector.color}
                              stroke="#ffffff"
                              strokeWidth={sectors.length > 40 ? 0.8 : 1.6}
                            />
                            {labelStyle.showText && (
                              <text
                                x={textPoint.x}
                                y={textPoint.y}
                                fill="#ffffff"
                                fontSize={labelStyle.fontSize}
                                fontWeight="600"
                                textAnchor="middle"
                                dominantBaseline="central"
                                transform={`rotate(${textAngle} ${textPoint.x} ${textPoint.y})`}
                                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}
                              >
                                {truncateSectorLabel(sector.label, labelStyle.maxChars)}
                              </text>
                            )}
                          </g>
                        )
                      })}

                      {/* Subtle peg dots around rim */}
                      {sectors.length <= 36 &&
                        sectors.map(sector => {
                          const peg = polarToCartesian(
                            WHEEL_CX,
                            WHEEL_CY,
                            WHEEL_RADIUS + 4,
                            sector.startAngle
                          )
                          return (
                            <circle
                              key={`peg-${sector.index}`}
                              cx={peg.x}
                              cy={peg.y}
                              r="2.4"
                              fill="#f59e0b"
                              stroke="#ffffff"
                              strokeWidth="0.7"
                            />
                          )
                        })}
                    </g>

                    {/* Inner hub ring */}
                    <circle
                      cx={WHEEL_CX}
                      cy={WHEEL_CY}
                      r="38"
                      fill="#ffffff"
                      stroke="#e5e7eb"
                      strokeWidth="3"
                    />
                  </svg>
                ) : (
                  <div className="w-[88%] h-[88%] rounded-full border-4 border-dashed border-gray-200 dark:border-gray-700 flex items-center justify-center p-8 text-center text-sm text-gray-400">
                    {copy.errors.empty}
                  </div>
                )}

                {/* Center spin button */}
                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={!canSpin}
                  aria-label={copy.spinBtn}
                  className="absolute z-10 w-[70px] h-[70px] rounded-full bg-brand-600 hover:bg-brand-700 active:scale-95 disabled:bg-gray-400 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wider shadow-lg ring-4 ring-white dark:ring-gray-900 transition-all flex items-center justify-center"
                >
                  {isSpinning ? '…' : copy.centerSpin}
                </button>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={!canSpin}
                  className="btn-primary px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isSpinning ? copy.spinningBtn : copy.spinBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-secondary px-4 py-2.5 text-sm inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{copy.resetBtn}</span>
                </button>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                {!parsed.ok && parsed.error === 'too_few' && parsed.items.length === 1
                  ? copy.onlyOneLeftWarning
                  : `${copy.readyHint} · ${copy.tipKeyboard}`}
              </p>
            </div>

            {/* Winner announcement card */}
            {lastWinner && (
              <div
                role="status"
                aria-live="polite"
                className="bg-gradient-to-r from-brand-50 to-amber-50 dark:from-brand-950/50 dark:to-amber-950/30 rounded-2xl border border-brand-200 dark:border-brand-800/70 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-brand-700 dark:text-brand-300 flex items-center gap-2">
                      <span>{copy.winnerLabel}</span>
                      <span className="px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/60 font-mono text-[11px]">
                        {copy.roundLabel(lastWinner.round)}
                      </span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-50 break-words mt-0.5">
                      {lastWinner.label}
                    </div>
                    {lastWinner.removed && (
                      <div className="mt-1 inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{copy.winnerRemovedNotice}</span>
                      </div>
                    )}
                  </div>
                </div>

                <CopyButton
                  text={lastWinner.label}
                  label={copy.copyWinner}
                  className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5"
                />
              </div>
            )}
          </div>

          {/* Right column: Options + Presets + Toggles + History */}
          <div className="lg:col-span-5 space-y-4">
            {/* Options card */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {copy.optionsTitle}
                  </h2>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono font-medium ${
                    parsed.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {copy.countBadge(parsed.items.length, MAX_WHEEL_ITEMS)}
                </span>
              </div>

              {/* Presets */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.presetsLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {WHEEL_PRESETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isSpinning}
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                        activePresetId === preset.id
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-300 dark:hover:border-brand-700'
                      }`}
                    >
                      {preset.label[locale]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea */}
              <div className="space-y-1.5">
                <textarea
                  value={rawText}
                  disabled={isSpinning}
                  onChange={e => setRawText(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  aria-label={copy.optionsTitle}
                  className="input-base w-full font-mono text-sm leading-relaxed resize-y disabled:opacity-60"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{copy.optionsHint}</span>
                  {removedMeta && (
                    <span className="text-amber-600 dark:text-amber-400">{removedMeta}</span>
                  )}
                </div>
              </div>

              {/* Validation error */}
              {!parsed.ok && parsed.error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">{copy.errorTitle}: </span>
                    <span>{copy.errors[parsed.error]}</span>
                  </div>
                </div>
              )}

              {/* Toggle switches */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {copy.dedupToggle}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.dedupHint}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={deduplicate}
                    disabled={isSpinning}
                    onChange={e => setDeduplicate(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>

                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {copy.removeAfterToggle}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.removeAfterHint}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={removeAfterPick}
                    disabled={isSpinning}
                    onChange={e => setRemoveAfterPick(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>
              </div>
            </div>

            {/* History card */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {copy.historyTitle}
                  </h2>
                  {history.length > 0 && (
                    <span className="text-xs font-mono text-gray-400">({history.length})</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {history.length > 0 && (
                    <>
                      <CopyButton text={historyCopyText} label={copy.copyHistory} />
                      <button
                        type="button"
                        onClick={handleClearHistory}
                        className="btn-ghost btn-sm inline-flex items-center gap-1 text-gray-500 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{copy.clearHistory}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 py-4 text-center">
                  {copy.historyEmpty}
                </p>
              ) : (
                <ul className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
                  {history.map(entry => (
                    <li
                      key={entry.id}
                      className="py-2 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[11px] font-mono text-gray-500 dark:text-gray-400 flex-shrink-0">
                          {copy.roundLabel(entry.round)}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100 truncate">
                          {entry.label}
                        </span>
                        {entry.removedAfterPick && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10px] font-medium flex-shrink-0">
                            {copy.removedBadge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono flex-shrink-0">
                        <span>{copy.remainingAfterLabel(entry.remainingCountAfter)}</span>
                        <span>{formatTime(entry.timestamp, locale)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
