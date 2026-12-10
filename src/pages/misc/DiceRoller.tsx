import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import ToolPage from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DICE_SIDES,
  MIN_DICE_COUNT,
  MAX_DICE_COUNT,
  MIN_MODIFIER,
  MAX_MODIFIER,
  type DiceSides,
  type RollRecord,
  rollDice,
  flipCoin,
  appendRollHistory,
  clearRollHistory,
  computeRollStats,
  formatDiceNotation,
  formatTimestamp,
  formatRecordCopyText,
  formatHistoryCopyText,
  getD6Unicode,
  sanitizeDiceCount,
  sanitizeModifier,
  validateDiceConfig,
} from '../../lib/diceRoller'
import {
  Dices,
  Coins,
  Copy,
  Check,
  Trash2,
  RotateCcw,
  Keyboard,
  Plus,
  Minus,
  BarChart3,
  History,
  Sparkles,
} from 'lucide-react'

interface DiceRollerLocale {
  diceTypeLabel: string
  diceCountLabel: string
  diceCountUnit: string
  modifierLabel: string
  modifierHint: string
  quickPresetsLabel: string
  rollButton: string
  coinFlipButton: string
  currentFormula: string
  latestResultTitle: string
  coinResultTitle: string
  heads: string
  tails: string
  headsShort: string
  tailsShort: string
  totalSum: string
  rawSum: string
  modifierShort: string
  rollsDetail: string
  critMax: string
  critMin: string
  emptyStageTitle: string
  emptyStageHint: string
  statsTitle: string
  statTotalRolls: string
  statAvgTotal: string
  statAvgDie: string
  statMaxTotal: string
  statMinTotal: string
  statCoinFlips: string
  historyTitle: string
  historyCountUnit: string
  copyLatest: string
  copyAll: string
  copyItem: string
  copied: string
  clearHistory: string
  noHistoryTitle: string
  noHistoryHint: string
  shortcutsTitle: string
  shortcutSpace: string
  shortcutCoin: string
  shortcutClear: string
  coinLabel: string
  timeLabel: string
  csprngBadge: string
  boundaryHintCount: string
  boundaryHintMod: string
}

const LOCALES: Record<Language, DiceRollerLocale> = {
  'zh-CN': {
    diceTypeLabel: '骰子面数',
    diceCountLabel: '骰子数量',
    diceCountUnit: '颗',
    modifierLabel: '加值修正',
    modifierHint: `支持 ${MIN_MODIFIER} ~ +${MAX_MODIFIER}`,
    quickPresetsLabel: '常用组合',
    rollButton: '掷骰子',
    coinFlipButton: '投硬币',
    currentFormula: '当前组合',
    latestResultTitle: '投掷结果',
    coinResultTitle: '硬币正反面',
    heads: '正面 (Heads)',
    tails: '反面 (Tails)',
    headsShort: '正',
    tailsShort: '反',
    totalSum: '总和',
    rawSum: '骰面和',
    modifierShort: '修正',
    rollsDetail: '各颗点数',
    critMax: '大成功 / 满点',
    critMin: '大失败 / 最低点',
    emptyStageTitle: '准备就绪，开始投掷',
    emptyStageHint: '选择面数与颗数，点击「掷骰子」或按空格键快速投掷，也可直接投硬币做随机决策',
    statsTitle: '统计概览',
    statTotalRolls: '总投掷次数',
    statAvgTotal: '平均总和',
    statAvgDie: '平均单颗点数',
    statMaxTotal: '最大总和',
    statMinTotal: '最小总和',
    statCoinFlips: '投硬币 (正/反)',
    historyTitle: '投掷历史',
    historyCountUnit: '条',
    copyLatest: '复制结果',
    copyAll: '复制全部',
    copyItem: '复制',
    copied: '已复制',
    clearHistory: '清空历史',
    noHistoryTitle: '暂无投掷记录',
    noHistoryHint: '每次掷骰子或投硬币都会自动记录时间、每颗点数与总和',
    shortcutsTitle: '快捷键',
    shortcutSpace: '掷骰子',
    shortcutCoin: '投硬币',
    shortcutClear: '清空历史',
    coinLabel: '硬币',
    timeLabel: '时间',
    csprngBadge: 'Web Crypto 密码学安全随机',
    boundaryHintCount: `颗数已限制在 ${MIN_DICE_COUNT}–${MAX_DICE_COUNT} 颗`,
    boundaryHintMod: `修正值已限制在 ${MIN_MODIFIER}–+${MAX_MODIFIER}`,
  },
  'en-US': {
    diceTypeLabel: 'Dice Type',
    diceCountLabel: 'Dice Count',
    diceCountUnit: 'dice',
    modifierLabel: 'Modifier',
    modifierHint: `Range ${MIN_MODIFIER} to +${MAX_MODIFIER}`,
    quickPresetsLabel: 'Presets',
    rollButton: 'Roll Dice',
    coinFlipButton: 'Flip Coin',
    currentFormula: 'Formula',
    latestResultTitle: 'Roll Result',
    coinResultTitle: 'Coin Flip',
    heads: 'Heads',
    tails: 'Tails',
    headsShort: 'H',
    tailsShort: 'T',
    totalSum: 'Total',
    rawSum: 'Dice Sum',
    modifierShort: 'Mod',
    rollsDetail: 'Rolls',
    critMax: 'Max Roll',
    critMin: 'Min Roll',
    emptyStageTitle: 'Ready to Roll',
    emptyStageHint: 'Pick dice sides and count, then click Roll Dice or press Space. Or flip a coin anytime.',
    statsTitle: 'Statistics',
    statTotalRolls: 'Total Rolls',
    statAvgTotal: 'Avg Total',
    statAvgDie: 'Avg Die',
    statMaxTotal: 'Max Total',
    statMinTotal: 'Min Total',
    statCoinFlips: 'Coin (H / T)',
    historyTitle: 'Roll History',
    historyCountUnit: 'items',
    copyLatest: 'Copy Result',
    copyAll: 'Copy All',
    copyItem: 'Copy',
    copied: 'Copied',
    clearHistory: 'Clear History',
    noHistoryTitle: 'No roll history yet',
    noHistoryHint: 'Each dice roll or coin flip records individual dice, total sum, and timestamp',
    shortcutsTitle: 'Shortcuts',
    shortcutSpace: 'Roll Dice',
    shortcutCoin: 'Flip Coin',
    shortcutClear: 'Clear History',
    coinLabel: 'Coin',
    timeLabel: 'Time',
    csprngBadge: 'Web Crypto CSPRNG',
    boundaryHintCount: `Dice count clamped to ${MIN_DICE_COUNT}–${MAX_DICE_COUNT}`,
    boundaryHintMod: `Modifier clamped to ${MIN_MODIFIER}–+${MAX_MODIFIER}`,
  },
  'ja-JP': {
    diceTypeLabel: 'ダイスの種類',
    diceCountLabel: 'ダイス数',
    diceCountUnit: '個',
    modifierLabel: '修正値',
    modifierHint: `範囲 ${MIN_MODIFIER} ~ +${MAX_MODIFIER}`,
    quickPresetsLabel: 'プリセット',
    rollButton: 'ダイスを振る',
    coinFlipButton: 'コイントス',
    currentFormula: '現在の設定',
    latestResultTitle: 'ロール結果',
    coinResultTitle: 'コイントス結果',
    heads: '表 (Heads)',
    tails: '裏 (Tails)',
    headsShort: '表',
    tailsShort: '裏',
    totalSum: '合計',
    rawSum: '出目合計',
    modifierShort: '修正',
    rollsDetail: '各出目',
    critMax: '最大値',
    critMin: '最小値',
    emptyStageTitle: 'ロール準備完了',
    emptyStageHint: '面数と個数を選んで「ダイスを振る」または Space キーでロールできます。コイントスも可能です。',
    statsTitle: '統計',
    statTotalRolls: '総ロール回数',
    statAvgTotal: '平均合計',
    statAvgDie: '平均出目',
    statMaxTotal: '最大合計',
    statMinTotal: '最小合計',
    statCoinFlips: 'コイン (表/裏)',
    historyTitle: 'ロール履歴',
    historyCountUnit: '件',
    copyLatest: '結果をコピー',
    copyAll: 'すべてコピー',
    copyItem: 'コピー',
    copied: 'コピー済み',
    clearHistory: '履歴をクリア',
    noHistoryTitle: '履歴はまだありません',
    noHistoryHint: 'ダイスやコインの結果・各出目・合計・時刻が自動的に記録されます',
    shortcutsTitle: 'ショートカット',
    shortcutSpace: 'ダイスを振る',
    shortcutCoin: 'コイントス',
    shortcutClear: '履歴クリア',
    coinLabel: 'コイン',
    timeLabel: '時刻',
    csprngBadge: 'Web Crypto 暗号論的乱数',
    boundaryHintCount: `ダイス数は ${MIN_DICE_COUNT}–${MAX_DICE_COUNT} 個に制限されます`,
    boundaryHintMod: `修正値は ${MIN_MODIFIER}–+${MAX_MODIFIER} に制限されます`,
  },
}

const QUICK_PRESETS: Array<{ label: string; sides: DiceSides; count: number; modifier: number }> = [
  { label: '1D6', sides: 6, count: 1, modifier: 0 },
  { label: '2D6', sides: 6, count: 2, modifier: 0 },
  { label: '1D20', sides: 20, count: 1, modifier: 0 },
  { label: '1D20+2', sides: 20, count: 1, modifier: 2 },
  { label: '4D6', sides: 6, count: 4, modifier: 0 },
  { label: '1D100', sides: 100, count: 1, modifier: 0 },
]

// 3x3 pip layout positions (0..8) for standard D6 faces
const D6_PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

function getDiePolygonClipPath(sides: DiceSides): string | undefined {
  switch (sides) {
    case 4:
      return 'polygon(50% 4%, 96% 90%, 4% 90%)'
    case 8:
      return 'polygon(50% 2%, 96% 50%, 50% 98%, 4% 50%)'
    case 10:
      return 'polygon(50% 2%, 94% 38%, 50% 98%, 6% 38%)'
    case 12:
      return 'polygon(50% 2%, 95% 35%, 78% 92%, 22% 92%, 5% 35%)'
    case 20:
      return 'polygon(50% 2%, 94% 26%, 94% 74%, 50% 98%, 6% 74%, 6% 26%)'
    default:
      return undefined
  }
}

interface DieFaceCardProps {
  value: number
  sides: DiceSides
  rolling: boolean
  critMaxLabel: string
  critMinLabel: string
}

function DieFaceCard({ value, sides, rolling, critMaxLabel, critMinLabel }: DieFaceCardProps) {
  const isCritMax = sides > 2 && value === sides
  const isCritMin = sides > 2 && value === 1 && sides >= 10

  if (sides === 6) {
    const pips = D6_PIP_MAP[value] ?? []
    const unicode = getD6Unicode(value)
    return (
      <div
        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl p-3 bg-gradient-to-br from-white to-slate-100 dark:from-slate-700 dark:to-slate-800 border-2 shadow-md flex items-center justify-center transition-transform duration-150 select-none ${
          rolling ? 'scale-95 rotate-6' : 'scale-100 rotate-0'
        } ${
          value === 6
            ? 'border-emerald-400 dark:border-emerald-500 ring-2 ring-emerald-400/30'
            : 'border-slate-300 dark:border-slate-600'
        }`}
        aria-label={`D6 ${unicode} ${value}`}
        title={isCritMax ? critMaxLabel : undefined}
      >
        <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center gap-0.5">
          {Array.from({ length: 9 }, (_, idx) => {
            const active = pips.includes(idx)
            return (
              <span
                key={idx}
                className={`rounded-full transition-all ${
                  active
                    ? value === 1
                      ? 'w-4 h-4 bg-rose-500 dark:bg-rose-400 shadow-inner'
                      : value === 6
                        ? 'w-3 h-3 bg-emerald-600 dark:bg-emerald-400 shadow-inner'
                        : 'w-3 h-3 bg-slate-800 dark:bg-slate-100 shadow-inner'
                    : 'w-2 h-2 bg-transparent'
                }`}
              />
            )
          })}
        </div>
        <span className="absolute -bottom-2 right-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-white dark:bg-slate-950 dark:text-slate-200 shadow">
          {unicode} {value}
        </span>
      </div>
    )
  }

  const clipPath = getDiePolygonClipPath(sides)
  const accentFrame = isCritMax
    ? 'border-emerald-400 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-2 ring-emerald-400/30'
    : isCritMin
      ? 'border-rose-400 dark:border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 ring-2 ring-rose-400/30'
      : 'border-slate-200 dark:border-slate-600 bg-slate-50/90 dark:bg-slate-900/70'

  const polyColor = isCritMax
    ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
    : isCritMin
      ? 'bg-gradient-to-br from-rose-500 to-red-600 text-white'
      : 'bg-gradient-to-br from-brand-500 to-indigo-600 text-white'

  return (
    <div
      className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 shadow-sm flex flex-col items-center justify-center p-1.5 transition-transform duration-150 select-none ${
        rolling ? 'scale-95 -rotate-6' : 'scale-100 rotate-0'
      } ${accentFrame}`}
      aria-label={`D${sides}: ${value}`}
      title={isCritMax ? critMaxLabel : isCritMin ? critMinLabel : `D${sides}: ${value}`}
    >
      <div
        className={`w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center shadow-inner ${
          clipPath ? '' : 'rounded-full'
        } ${polyColor}`}
        style={clipPath ? { clipPath } : undefined}
      >
        <span
          className={`font-mono tabular-nums font-black leading-none ${
            sides === 100 && value === 100
              ? 'text-lg sm:text-xl'
              : sides === 4
                ? 'text-xl sm:text-2xl translate-y-1.5'
                : 'text-2xl sm:text-3xl'
          }`}
        >
          {value}
        </span>
      </div>
      <span className="absolute top-1 left-1.5 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
        D{sides}
      </span>
    </div>
  )
}

export default function DiceRoller() {
  const { language } = useI18n()
  const txt = LOCALES[language] || LOCALES['zh-CN']

  const [sides, setSides] = useState<DiceSides>(6)
  const [countInput, setCountInput] = useState<string>('2')
  const [modifierInput, setModifierInput] = useState<string>('0')
  const [history, setHistory] = useState<RollRecord[]>([])
  const [latest, setLatest] = useState<RollRecord | null>(null)
  const [isAnimating, setIsAnimating] = useState<boolean>(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const parsedCount = countInput.trim() === '' ? 0 : Number(countInput)
  const parsedModifier =
    modifierInput.trim() === '' || modifierInput.trim() === '-' || modifierInput.trim() === '+'
      ? 0
      : Number(modifierInput)

  const validation = useMemo(
    () =>
      validateDiceConfig({
        sides,
        count: parsedCount,
        modifier: parsedModifier,
      }),
    [sides, parsedCount, parsedModifier]
  )

  const safeCount = validation.clamped.count
  const safeModifier = validation.clamped.modifier
  const currentNotation = formatDiceNotation(sides, safeCount, safeModifier)

  const countOutOfBounds =
    validation.errors.includes('countTooLow') ||
    validation.errors.includes('countTooHigh') ||
    validation.errors.includes('countInvalid')
  const modifierOutOfBounds =
    validation.errors.includes('modifierTooLow') ||
    validation.errors.includes('modifierTooHigh') ||
    validation.errors.includes('modifierInvalid')

  const triggerAnimation = useCallback(() => {
    setIsAnimating(true)
    if (animTimerRef.current) clearTimeout(animTimerRef.current)
    animTimerRef.current = setTimeout(() => {
      setIsAnimating(false)
    }, 180)
  }, [])

  const handleRollDice = useCallback(() => {
    const record = rollDice({ sides, count: safeCount, modifier: safeModifier })
    setCountInput(String(record.count))
    setModifierInput(String(record.modifier))
    setLatest(record)
    setHistory(prev => appendRollHistory(prev, record))
    triggerAnimation()
  }, [sides, safeCount, safeModifier, triggerAnimation])

  const handleFlipCoin = useCallback(() => {
    const record = flipCoin()
    setLatest(record)
    setHistory(prev => appendRollHistory(prev, record))
    triggerAnimation()
  }, [triggerAnimation])

  const handleClearHistory = useCallback(() => {
    setHistory(clearRollHistory())
    setLatest(null)
    setCopiedId(null)
  }, [])

  const applyPreset = (preset: { sides: DiceSides; count: number; modifier: number }) => {
    setSides(preset.sides)
    setCountInput(String(preset.count))
    setModifierInput(String(preset.modifier))
  }

  const stepCount = (delta: number) => {
    const next = sanitizeDiceCount(safeCount + delta)
    setCountInput(String(next))
  }

  const stepModifier = (delta: number) => {
    const next = sanitizeModifier(safeModifier + delta)
    setModifierInput(String(next))
  }

  const copyLabels = useMemo(
    () => ({
      coinLabel: txt.coinLabel,
      headsLabel: txt.heads,
      tailsLabel: txt.tails,
      totalLabel: txt.totalSum,
      rollsLabel: txt.rollsDetail,
      modifierLabel: txt.modifierShort,
      timeLabel: txt.timeLabel,
    }),
    [txt]
  )

  const copyText = useCallback(async (text: string, tag: string) => {
    if (!text) return
    const markCopied = () => {
      setCopiedId(tag)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800)
    }

    try {
      await navigator.clipboard.writeText(text)
      markCopied()
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        markCopied()
      } finally {
        document.body.removeChild(textarea)
      }
    }
  }, [])

  // Keyboard shortcuts: Space (roll dice), C (flip coin), R (clear history)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
        if (tag === 'BUTTON' && target.dataset.spaceNative === 'true') {
          return
        }
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault()
        handleRollDice()
        return
      }

      const key = e.key.toLowerCase()
      if (key === 'c') {
        e.preventDefault()
        handleFlipCoin()
      } else if (key === 'r') {
        e.preventDefault()
        handleClearHistory()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRollDice, handleFlipCoin, handleClearHistory])

  const stats = useMemo(() => computeRollStats(history), [history])

  return (
    <ToolPage>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Control & Stage Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Controls Card */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-800 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-5">
            {/* Header badge */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/70">
                <Sparkles className="w-3.5 h-3.5" />
                {txt.csprngBadge}
              </span>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                {currentNotation}
              </span>
            </div>

            {/* Dice Sides */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                {txt.diceTypeLabel}
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-2">
                {DICE_SIDES.map(d => {
                  const active = sides === d
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSides(d)}
                      className={`py-2 px-2 rounded-xl font-mono text-sm font-bold border transition-all ${
                        active
                          ? 'bg-brand-600 border-brand-600 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-400 dark:hover:border-brand-500'
                      }`}
                    >
                      D{d}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Dice Count (1-10) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="dice-count-input"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {txt.diceCountLabel} ({MIN_DICE_COUNT}–{MAX_DICE_COUNT})
                </label>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {safeCount} {txt.diceCountUnit}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-space-native="true"
                  onClick={() => stepCount(-1)}
                  disabled={safeCount <= MIN_DICE_COUNT}
                  aria-label="Decrease dice count"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="dice-count-input"
                  type="number"
                  min={MIN_DICE_COUNT}
                  max={MAX_DICE_COUNT}
                  value={countInput}
                  onChange={e => setCountInput(e.target.value)}
                  onBlur={() => setCountInput(String(safeCount))}
                  className="w-full px-3 py-2 text-center font-mono font-bold text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="button"
                  data-space-native="true"
                  onClick={() => stepCount(1)}
                  disabled={safeCount >= MAX_DICE_COUNT}
                  aria-label="Increase dice count"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 6, 10].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCountInput(String(n))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-colors ${
                      safeCount === n
                        ? 'bg-brand-50 border-brand-400 text-brand-700 dark:bg-brand-950/50 dark:border-brand-600 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {countOutOfBounds && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  {txt.boundaryHintCount}
                </p>
              )}
            </div>

            {/* Modifier */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="dice-modifier-input"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {txt.modifierLabel}
                </label>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {txt.modifierHint}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-space-native="true"
                  onClick={() => stepModifier(-1)}
                  disabled={safeModifier <= MIN_MODIFIER}
                  aria-label="Decrease modifier"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="dice-modifier-input"
                  type="number"
                  min={MIN_MODIFIER}
                  max={MAX_MODIFIER}
                  value={modifierInput}
                  onChange={e => setModifierInput(e.target.value)}
                  onBlur={() => setModifierInput(String(safeModifier))}
                  className="w-full px-3 py-2 text-center font-mono font-bold text-base rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="button"
                  data-space-native="true"
                  onClick={() => stepModifier(1)}
                  disabled={safeModifier >= MAX_MODIFIER}
                  aria-label="Increase modifier"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[-5, -2, -1, 0, 1, 2, 5].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModifierInput(String(m))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-colors ${
                      safeModifier === m
                        ? 'bg-brand-50 border-brand-400 text-brand-700 dark:bg-brand-950/50 dark:border-brand-600 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {m > 0 ? `+${m}` : m}
                  </button>
                ))}
              </div>
              {modifierOutOfBounds && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  {txt.boundaryHintMod}
                </p>
              )}
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                {txt.quickPresetsLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map(p => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-brand-400 dark:hover:border-brand-500 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleRollDice}
                className="py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Dices className="w-4 h-4" />
                <span>{txt.rollButton}</span>
              </button>
              <button
                type="button"
                data-space-native="true"
                onClick={handleFlipCoin}
                className="py-3 px-4 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 active:scale-[0.98] text-amber-800 dark:text-amber-200 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              >
                <Coins className="w-4 h-4" />
                <span>{txt.coinFlipButton}</span>
              </button>
            </div>
          </div>

          {/* Right Stage Display Card */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {latest?.type === 'coin' ? txt.coinResultTitle : txt.latestResultTitle}
                </span>
                {latest && (
                  <span className="px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                    {latest.type === 'coin' ? txt.coinLabel : latest.notation}
                  </span>
                )}
              </div>

              {latest && (
                <button
                  type="button"
                  data-space-native="true"
                  onClick={() => copyText(formatRecordCopyText(latest, copyLabels), 'latest')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-1.5 transition-colors"
                >
                  {copiedId === 'latest' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'latest' ? txt.copied : txt.copyLatest}</span>
                </button>
              )}
            </div>

            {/* Stage Content */}
            {!latest ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-4xl select-none">
                  🎲
                </div>
                <div className="space-y-1 max-w-sm">
                  <div className="text-base font-semibold text-slate-800 dark:text-slate-100">
                    {txt.emptyStageTitle}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {txt.emptyStageHint}
                  </p>
                </div>
              </div>
            ) : latest.type === 'coin' ? (
              <div className="flex-1 flex flex-col items-center justify-center py-6 space-y-5">
                <div
                  className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center shadow-lg border-4 transition-transform duration-150 select-none ${
                    isAnimating ? 'scale-90 rotate-12' : 'scale-100 rotate-0'
                  } ${
                    latest.coinFace === 'heads'
                      ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 border-amber-200 text-amber-950'
                      : 'bg-gradient-to-br from-slate-200 via-slate-300 to-slate-500 border-slate-100 text-slate-900'
                  }`}
                  aria-label={latest.coinFace === 'heads' ? txt.heads : txt.tails}
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-dashed border-current/35 flex flex-col items-center justify-center">
                    <span className="text-3xl sm:text-4xl font-black tracking-tight">
                      {latest.coinFace === 'heads' ? txt.headsShort : txt.tailsShort}
                    </span>
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
                    {latest.coinFace === 'heads' ? txt.heads : txt.tails}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {formatTimestamp(latest.timestamp)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center space-y-6 py-2">
                {/* Large Total Display */}
                <div className="text-center">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {txt.totalSum}
                  </div>
                  <div
                    className={`text-6xl sm:text-7xl font-black font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-50 transition-transform duration-150 ${
                      isAnimating ? 'scale-105' : 'scale-100'
                    }`}
                  >
                    {latest.total}
                  </div>
                  {(latest.count > 1 || latest.modifier !== 0) && (
                    <div className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-xs font-mono text-slate-600 dark:text-slate-300">
                      <span>
                        {txt.rawSum}: {latest.rawSum}
                      </span>
                      {latest.modifier !== 0 && (
                        <>
                          <span>{latest.modifier > 0 ? '+' : '-'}</span>
                          <span>
                            {Math.abs(latest.modifier)} ({txt.modifierShort})
                          </span>
                          <span>=</span>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {latest.total}
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Large Dice Faces */}
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                  {latest.rolls.map((val, idx) => (
                    <DieFaceCard
                      key={`${latest.id}-${idx}`}
                      value={val}
                      sides={latest.sides as DiceSides}
                      rolling={isAnimating}
                      critMaxLabel={txt.critMax}
                      critMinLabel={txt.critMin}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Shortcuts Footer */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Keyboard className="w-3.5 h-3.5" />
                {txt.shortcutsTitle}:
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                  Space
                </kbd>
                {txt.shortcutSpace}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                  C
                </kbd>
                {txt.shortcutCoin}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                  R
                </kbd>
                {txt.shortcutClear}
              </span>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <BarChart3 className="w-4 h-4 text-brand-500" />
            <span>{txt.statsTitle}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">{txt.statTotalRolls}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.totalRolls}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">{txt.statAvgTotal}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.averageTotal !== null ? stats.averageTotal.toFixed(2) : '--'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">{txt.statAvgDie}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {stats.averageDie !== null ? stats.averageDie.toFixed(2) : '--'}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 p-3.5">
              <div className="text-xs text-emerald-700 dark:text-emerald-400">{txt.statMaxTotal}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {stats.maxTotal !== null ? stats.maxTotal : '--'}
              </div>
            </div>
            <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/60 p-3.5">
              <div className="text-xs text-rose-700 dark:text-rose-400">{txt.statMinTotal}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-300">
                {stats.minTotal !== null ? stats.minTotal : '--'}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 p-3.5">
              <div className="text-xs text-amber-700 dark:text-amber-400">{txt.statCoinFlips}</div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-800 dark:text-amber-300">
                {stats.coinFlips > 0 ? `${stats.headsCount} / ${stats.tailsCount}` : '0 / 0'}
              </div>
            </div>
          </div>
        </div>

        {/* History List */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                {txt.historyTitle}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                {history.length} {txt.historyCountUnit}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-space-native="true"
                onClick={() => copyText(formatHistoryCopyText(history, copyLabels), 'all')}
                disabled={history.length === 0}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                {copiedId === 'all' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedId === 'all' ? txt.copied : txt.copyAll}</span>
              </button>

              <button
                type="button"
                data-space-native="true"
                onClick={handleClearHistory}
                disabled={history.length === 0}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{txt.clearHistory}</span>
              </button>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
              <RotateCcw className="w-6 h-6 mx-auto mb-2 opacity-40" />
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {txt.noHistoryTitle}
              </div>
              <p className="mt-1 text-xs">{txt.noHistoryHint}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/70 max-h-96 overflow-y-auto">
              {history.map(item => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                      {formatTimestamp(item.timestamp)}
                    </span>

                    {item.type === 'coin' ? (
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.coinFace === 'heads'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {txt.coinLabel}: {item.coinFace === 'heads' ? txt.heads : txt.tails}
                      </span>
                    ) : (
                      <>
                        <span className="px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                          {item.notation}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {item.rolls.map((val, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-xs font-mono text-slate-700 dark:text-slate-200"
                            >
                              {item.sides === 6 ? `${getD6Unicode(val)} ${val}` : val}
                            </span>
                          ))}
                        </div>
                        {item.modifier !== 0 && (
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            ({item.modifier > 0 ? `+${item.modifier}` : item.modifier})
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {item.type === 'dice' && (
                      <span className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-slate-100">
                        = {item.total}
                      </span>
                    )}
                    <button
                      type="button"
                      data-space-native="true"
                      onClick={() => copyText(formatRecordCopyText(item, copyLabels), item.id)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 flex items-center gap-1 transition-colors"
                      title={txt.copyItem}
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === item.id ? txt.copied : txt.copyItem}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
