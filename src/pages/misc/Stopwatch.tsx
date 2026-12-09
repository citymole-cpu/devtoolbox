import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import ToolPage from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type StopwatchState,
  createStopwatchState,
  isStopwatchRunning,
  getElapsedMs,
  toggleStopwatch,
  resetStopwatch,
  recordLap,
  clearLaps,
  formatStopwatchParts,
  formatStopwatchTime,
  analyzeLaps,
  formatLapsText,
} from '../../lib/stopwatch'
import {
  Play,
  Pause,
  RotateCcw,
  Flag,
  Copy,
  Check,
  Trash2,
  Keyboard,
  Timer,
} from 'lucide-react'

interface StopwatchLocale {
  ready: string
  running: string
  paused: string
  start: string
  pause: string
  resume: string
  lap: string
  reset: string
  currentLap: string
  lapsTitle: string
  lapCountUnit: string
  copyLaps: string
  copied: string
  clearLaps: string
  colLap: string
  colLapTime: string
  colTotalTime: string
  fastest: string
  slowest: string
  averageLap: string
  totalLaps: string
  noLapsTitle: string
  noLapsHint: string
  shortcutsTitle: string
  shortcutSpace: string
  shortcutLap: string
  shortcutReset: string
  precisionHint: string
}

const LOCALES: Record<Language, StopwatchLocale> = {
  'zh-CN': {
    ready: '就绪',
    running: '计时中',
    paused: '已暂停',
    start: '开始',
    pause: '暂停',
    resume: '继续',
    lap: '计次',
    reset: '重置',
    currentLap: '当前圈',
    lapsTitle: '圈速记录',
    lapCountUnit: '圈',
    copyLaps: '复制记录',
    copied: '已复制',
    clearLaps: '清空',
    colLap: '圈次',
    colLapTime: '单圈用时',
    colTotalTime: '总用时',
    fastest: '最快',
    slowest: '最慢',
    averageLap: '平均圈速',
    totalLaps: '总圈数',
    noLapsTitle: '暂无计次记录',
    noLapsHint: '开始计时后点击「计次」或按 L 键记录每一圈的用时与总用时',
    shortcutsTitle: '快捷键',
    shortcutSpace: '开始 / 暂停',
    shortcutLap: '计次',
    shortcutReset: '重置',
    precisionHint: '高精度时间戳计时 · 10ms 显示精度（超 1 小时自动切换 HH:MM:SS.cs）',
  },
  'en-US': {
    ready: 'Ready',
    running: 'Running',
    paused: 'Paused',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    lap: 'Lap',
    reset: 'Reset',
    currentLap: 'Current Lap',
    lapsTitle: 'Lap Times',
    lapCountUnit: 'laps',
    copyLaps: 'Copy',
    copied: 'Copied',
    clearLaps: 'Clear',
    colLap: 'Lap',
    colLapTime: 'Lap Time',
    colTotalTime: 'Total Time',
    fastest: 'Fastest',
    slowest: 'Slowest',
    averageLap: 'Avg Lap',
    totalLaps: 'Total Laps',
    noLapsTitle: 'No laps recorded yet',
    noLapsHint: 'Start the stopwatch and click Lap or press L to record split and total times',
    shortcutsTitle: 'Shortcuts',
    shortcutSpace: 'Start / Pause',
    shortcutLap: 'Lap',
    shortcutReset: 'Reset',
    precisionHint: 'High-resolution timestamp clock · 10ms precision (auto-switches to HH:MM:SS.cs after 1h)',
  },
  'ja-JP': {
    ready: '待機中',
    running: '計測中',
    paused: '一時停止',
    start: '開始',
    pause: '一時停止',
    resume: '再開',
    lap: 'ラップ',
    reset: 'リセット',
    currentLap: '現在のラップ',
    lapsTitle: 'ラップ記録',
    lapCountUnit: 'ラップ',
    copyLaps: 'コピー',
    copied: 'コピー済み',
    clearLaps: 'クリア',
    colLap: 'ラップ',
    colLapTime: 'ラップタイム',
    colTotalTime: '合計タイム',
    fastest: '最速',
    slowest: '最遅',
    averageLap: '平均ラップ',
    totalLaps: 'ラップ数',
    noLapsTitle: 'ラップ記録はまだありません',
    noLapsHint: '計測開始後に「ラップ」ボタンまたは L キーで各ラップと合計タイムを記録できます',
    shortcutsTitle: 'ショートカット',
    shortcutSpace: '開始 / 一時停止',
    shortcutLap: 'ラップ',
    shortcutReset: 'リセット',
    precisionHint: '高精度タイムスタンプ計測 · 10ms 精度（1時間超で HH:MM:SS.cs 表示）',
  },
}

function getNowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
}

export default function Stopwatch() {
  const { language } = useI18n()
  const txt = LOCALES[language] || LOCALES['zh-CN']

  const [swState, setSwState] = useState<StopwatchState>(() => createStopwatchState())
  const [displayMs, setDisplayMs] = useState<number>(0)
  const [copied, setCopied] = useState<boolean>(false)

  const stateRef = useRef<StopwatchState>(swState)
  stateRef.current = swState

  const rafRef = useRef<number | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const running = isStopwatchRunning(swState)

  // Smooth drift-free display loop driven by performance.now()
  useEffect(() => {
    if (!running) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      setDisplayMs(getElapsedMs(stateRef.current, getNowMs()))
      return
    }

    const tick = () => {
      setDisplayMs(getElapsedMs(stateRef.current, getNowMs()))
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [running])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleToggle = useCallback(() => {
    const now = getNowMs()
    setSwState(prev => {
      const next = toggleStopwatch(prev, now)
      setDisplayMs(getElapsedMs(next, now))
      return next
    })
  }, [])

  const handleLap = useCallback(() => {
    const now = getNowMs()
    setSwState(prev => {
      if (!isStopwatchRunning(prev)) return prev
      return recordLap(prev, now)
    })
  }, [])

  const handleReset = useCallback(() => {
    setSwState(resetStopwatch())
    setDisplayMs(0)
    setCopied(false)
  }, [])

  const handleClearLaps = useCallback(() => {
    setSwState(prev => clearLaps(prev))
    setCopied(false)
  }, [])

  const canReset = running || displayMs > 0 || swState.laps.length > 0

  // Keyboard shortcuts: Space (start/pause), L (lap), R (reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault()
        handleToggle()
        return
      }

      const key = e.key.toLowerCase()
      if (key === 'l') {
        if (isStopwatchRunning(stateRef.current)) {
          e.preventDefault()
          handleLap()
        }
      } else if (key === 'r') {
        const current = stateRef.current
        const currentElapsed = getElapsedMs(current, getNowMs())
        if (isStopwatchRunning(current) || currentElapsed > 0 || current.laps.length > 0) {
          e.preventDefault()
          handleReset()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleToggle, handleLap, handleReset])

  const parts = formatStopwatchParts(displayMs)
  const lastLapTotalMs =
    swState.laps.length > 0 ? swState.laps[swState.laps.length - 1].totalTimeMs : 0
  const currentLapMs = Math.max(0, displayMs - lastLapTotalMs)

  const lapAnalysis = useMemo(() => analyzeLaps(swState.laps), [swState.laps])
  const fastestSet = useMemo(
    () => new Set(lapAnalysis.fastestLapNumbers),
    [lapAnalysis.fastestLapNumbers]
  )
  const slowestSet = useMemo(
    () => new Set(lapAnalysis.slowestLapNumbers),
    [lapAnalysis.slowestLapNumbers]
  )
  const newestFirstLaps = useMemo(() => [...swState.laps].reverse(), [swState.laps])

  const handleCopyLaps = useCallback(async () => {
    if (swState.laps.length === 0) return
    const text = formatLapsText(swState.laps, {
      lapHeader: txt.colLap,
      lapTimeHeader: txt.colLapTime,
      totalTimeHeader: txt.colTotalTime,
      fastestTag: txt.fastest,
      slowestTag: txt.slowest,
    })
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
      } finally {
        document.body.removeChild(textarea)
      }
    }
  }, [swState.laps, txt])

  const statusText = running ? txt.running : displayMs > 0 ? txt.paused : txt.ready
  const statusBadgeClass = running
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
    : displayMs > 0
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70'
      : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'

  const primaryActionLabel = running ? txt.pause : displayMs > 0 ? txt.resume : txt.start

  return (
    <ToolPage>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Main Stopwatch Card */}
        <div className="bg-white dark:bg-slate-800 p-6 sm:p-10 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center space-y-6 shadow-sm">
          {/* Status Pill */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeClass}`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  running
                    ? 'bg-emerald-500 animate-pulse'
                    : displayMs > 0
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                }`}
              />
              {statusText}
            </span>

            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5" />
              {txt.precisionHint}
            </span>
          </div>

          {/* Large Digital Readout */}
          <div className="py-4 sm:py-6 flex flex-col items-center text-center select-none">
            <div
              className="font-mono tabular-nums font-black tracking-tight text-slate-900 dark:text-slate-50 text-5xl sm:text-7xl leading-none"
              aria-live="off"
              aria-label={parts.formatted}
            >
              {parts.showHours && (
                <>
                  <span>{parts.hours}</span>
                  <span className="text-slate-400 dark:text-slate-500 mx-0.5">:</span>
                </>
              )}
              <span>{parts.minutes}</span>
              <span className="text-slate-400 dark:text-slate-500 mx-0.5">:</span>
              <span>{parts.seconds}</span>
              <span className="text-3xl sm:text-5xl text-brand-600 dark:text-brand-400 font-bold">
                .{parts.centiseconds}
              </span>
            </div>

            {/* Current Lap Sub-readout */}
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <span className="font-medium">{txt.currentLap}:</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatStopwatchTime(currentLapMs)}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="w-full flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleToggle}
              className={`min-w-[132px] px-6 py-3 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors ${
                running
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{primaryActionLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleLap}
              disabled={!running}
              className="min-w-[116px] px-5 py-3 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700/70 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <Flag className="w-4 h-4" />
              <span>{txt.lap}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={!canReset}
              className="min-w-[116px] px-5 py-3 rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{txt.reset}</span>
            </button>
          </div>

          {/* Keyboard Shortcuts Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-700/70 w-full">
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
                L
              </kbd>
              {txt.shortcutLap}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                R
              </kbd>
              {txt.shortcutReset}
            </span>
          </div>
        </div>

        {/* Lap Summary Cards (when >= 1 lap) */}
        {swState.laps.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{txt.totalLaps}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {swState.laps.length}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">{txt.averageLap}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {lapAnalysis.averageLapMs !== null
                  ? formatStopwatchTime(lapAnalysis.averageLapMs)
                  : '--'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 p-4">
              <div className="text-xs text-emerald-700 dark:text-emerald-400">{txt.fastest}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {lapAnalysis.minLapMs !== null && lapAnalysis.fastestLapNumber !== null
                  ? formatStopwatchTime(lapAnalysis.minLapMs)
                  : '--'}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-rose-200/80 dark:border-rose-800/60 p-4">
              <div className="text-xs text-rose-700 dark:text-rose-400">{txt.slowest}</div>
              <div className="mt-1 text-lg font-bold font-mono tabular-nums text-rose-700 dark:text-rose-300">
                {lapAnalysis.maxLapMs !== null && lapAnalysis.slowestLapNumber !== null
                  ? formatStopwatchTime(lapAnalysis.maxLapMs)
                  : '--'}
              </div>
            </div>
          </div>
        )}

        {/* Lap List Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                {txt.lapsTitle}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                {swState.laps.length} {txt.lapCountUnit}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLaps}
                disabled={swState.laps.length === 0}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? txt.copied : txt.copyLaps}</span>
              </button>

              <button
                type="button"
                onClick={handleClearLaps}
                disabled={swState.laps.length === 0}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{txt.clearLaps}</span>
              </button>
            </div>
          </div>

          {swState.laps.length === 0 ? (
            <div className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {txt.noLapsTitle}
              </div>
              <p className="mt-1 text-xs">{txt.noLapsHint}</p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-xs uppercase text-slate-500 dark:text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-5 py-3 text-left font-semibold">{txt.colLap}</th>
                    <th className="px-5 py-3 text-right font-semibold">{txt.colLapTime}</th>
                    <th className="px-5 py-3 text-right font-semibold">{txt.colTotalTime}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                  {newestFirstLaps.map(lap => {
                    const isFastest = fastestSet.has(lap.lapNumber)
                    const isSlowest = slowestSet.has(lap.lapNumber)
                    const rowHighlight = isFastest
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                      : isSlowest
                        ? 'bg-rose-50/60 dark:bg-rose-950/20'
                        : ''

                    return (
                      <tr key={lap.lapNumber} className={rowHighlight}>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                              #{String(lap.lapNumber).padStart(2, '0')}
                            </span>
                            {isFastest && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                                {txt.fastest}
                              </span>
                            )}
                            {isSlowest && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                                {txt.slowest}
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className={`px-5 py-3 text-right font-mono tabular-nums font-semibold ${
                            isFastest
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : isSlowest
                                ? 'text-rose-700 dark:text-rose-300'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {formatStopwatchTime(lap.lapTimeMs)}
                        </td>
                        <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatStopwatchTime(lap.totalTimeMs)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
