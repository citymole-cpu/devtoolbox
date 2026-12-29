import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CLICK_TONES,
  DEFAULT_MAX_SAMPLES,
  DEFAULT_TIMEOUT_MS,
  TEMPO_MARKINGS,
  TIME_SIGNATURES,
  type BpmMethod,
  type ClickToneId,
  type TapStatus,
  type TapTempoState,
  type TimeSignatureId,
  addTap,
  analyzeTapState,
  calculateMeasureDuration,
  calculateSubdivisions,
  createTapTempoState,
  getTempoMarking,
  isTimedOut,
  resetTapTempoState,
} from '../../lib/tapTempo'
import {
  Activity,
  Check,
  Clock,
  Copy,
  Hand,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  tapButtonLabel: string
  tapButtonSub: string
  spaceShortcutHint: string
  bpmUnit: string
  exactLabel: string
  meanLabel: string
  medianLabel: string
  halfTime: string
  doubleTime: string
  copyBpm: string
  copied: string
  reset: string
  noDataYet: string
  statusLabels: Record<TapStatus, string>
  timeoutCountdown: string
  timeoutAutoResetNote: string
  statsTapCount: string
  statsAvgInterval: string
  statsStability: string
  statsOutliers: string
  stdDevLabel: string
  historyTitle: string
  historyEmpty: string
  legendNormal: string
  legendOutlier: string
  legendAvg: string
  tapColIndex: string
  tapColDelta: string
  tapColBpm: string
  tapColTag: string
  tagKept: string
  tagOutlier: string
  tagFast: string
  settingsTitle: string
  methodLabel: string
  outlierFilterLabel: string
  filterOn: string
  filterOff: string
  timeoutLabel: string
  windowLabel: string
  windowUnit: string
  timeSignatureLabel: string
  metronomeTitle: string
  metronomePlay: string
  metronomeStop: string
  metronomeFollowingTap: string
  metronomeManual: string
  metronomeSourceHint: string
  toneLabel: string
  tones: Record<ClickToneId, string>
  volumeLabel: string
  mute: string
  unmute: string
  audioUnsupported: string
  measureTitle: string
  measureDurationLabel: string
  beatDurationLabel: string
  barsPerMinLabel: string
  subdivisionsTitle: string
  subdivisionsHint: string
  markingsTitle: string
  markingsHint: string
  markingColTerm: string
  markingColRange: string
  markingColDesc: string
  markingColPreview: string
  previewBtn: string
  clampedNotice: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端实时计算与 Web Audio 合成节拍声，零外部音频、零网络请求、不写入 localStorage（仅本页内存运行，刷新即清空）',
    tapButtonLabel: '点击打拍',
    tapButtonSub: '鼠标 / 触屏点击，或按空格键',
    spaceShortcutHint: '快捷键：Space 打拍 · R 重置 · M 节拍器开关',
    bpmUnit: 'BPM',
    exactLabel: '精确值',
    meanLabel: '均值',
    medianLabel: '中值',
    halfTime: '半速',
    doubleTime: '倍速',
    copyBpm: '复制 BPM',
    copied: '已复制',
    reset: '重置',
    noDataYet: '连续点击至少 2 次即可测量实时 BPM',
    statusLabels: {
      idle: '等待打拍',
      need_more_taps: '已记录第 1 拍，请继续打拍',
      ok: '实时测速中',
      reset_timeout: '超时已自动开始新一轮',
      too_fast: '点击过快（疑似抖动），已忽略',
      invalid_input: '检测到异常时间戳，已保持原状态',
    },
    timeoutCountdown: '超时重置倒计时',
    timeoutAutoResetNote: '停顿超过阈值后下次打拍自动重新计数',
    statsTapCount: '有效打拍数',
    statsAvgInterval: '拍间隔',
    statsStability: '节奏稳定性',
    statsOutliers: '已剔除异常',
    stdDevLabel: '标准差',
    historyTitle: 'BPM 实时历史曲线',
    historyEmpty: '至少打拍 2 次后显示每次间隔的瞬时 BPM 曲线与明细',
    legendNormal: '有效拍',
    legendOutlier: '异常剔除',
    legendAvg: '当前结果',
    tapColIndex: '#',
    tapColDelta: '间隔',
    tapColBpm: '瞬时 BPM',
    tapColTag: '状态',
    tagKept: '保留',
    tagOutlier: '异常',
    tagFast: '过快',
    settingsTitle: '测速参数与拍号设置',
    methodLabel: 'BPM 计算口径',
    outlierFilterLabel: '异常间隔剔除',
    filterOn: '开启',
    filterOff: '关闭',
    timeoutLabel: '超时重置阈值',
    windowLabel: '滚动采样窗口',
    windowUnit: '次打拍',
    timeSignatureLabel: '拍号',
    metronomeTitle: '按测得 BPM 节拍器回放',
    metronomePlay: '开始播放',
    metronomeStop: '停止',
    metronomeFollowingTap: '已同步打拍测得速度',
    metronomeManual: '当前为手动/参考速度',
    metronomeSourceHint: '打拍后会自动同步最新 BPM；也可微调或点击下方速度术语试听',
    toneLabel: '音色',
    tones: {
      woodblock: '木鱼',
      click: '机械咔哒',
      sine: '柔和提示音',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放节拍声音',
    measureTitle: '拍号与每小节时长',
    measureDurationLabel: '每小节时长',
    beatDurationLabel: '每拍时长',
    barsPerMinLabel: '每分钟小节数',
    subdivisionsTitle: '常见音符时值对照（ms）',
    subdivisionsHint: '按四分音符 = 1 拍换算，适合延迟/混响/LFO 同步参考',
    markingsTitle: '通用速度术语区间对照',
    markingsHint: '点击任意一行可将代表速度载入节拍器试听',
    markingColTerm: '术语',
    markingColRange: 'BPM 区间',
    markingColDesc: '速度特征',
    markingColPreview: '试听',
    previewBtn: '载入',
    clampedNotice: '已钳位至支持范围 20–300 BPM',
  },
  'en-US': {
    privacyNote: 'Pure client-side calculation and Web Audio synthesized clicks. Zero external audio, zero network requests, and zero localStorage persistence (memory only).',
    tapButtonLabel: 'TAP',
    tapButtonSub: 'Click, tap screen, or press Space',
    spaceShortcutHint: 'Shortcuts: Space to tap · R to reset · M toggle playback',
    bpmUnit: 'BPM',
    exactLabel: 'Exact',
    meanLabel: 'Mean',
    medianLabel: 'Median',
    halfTime: 'Half',
    doubleTime: 'Double',
    copyBpm: 'Copy BPM',
    copied: 'Copied',
    reset: 'Reset',
    noDataYet: 'Tap at least twice to measure live BPM',
    statusLabels: {
      idle: 'Ready to tap',
      need_more_taps: 'First tap recorded — keep tapping',
      ok: 'Measuring live tempo',
      reset_timeout: 'Timed out — started a new sequence',
      too_fast: 'Tap too fast (bounce ignored)',
      invalid_input: 'Invalid timestamp ignored (state preserved)',
    },
    timeoutCountdown: 'Auto-reset countdown',
    timeoutAutoResetNote: 'Next tap after pausing starts a fresh measurement',
    statsTapCount: 'Taps',
    statsAvgInterval: 'Interval',
    statsStability: 'Stability',
    statsOutliers: 'Outliers Dropped',
    stdDevLabel: 'Std dev',
    historyTitle: 'Live BPM History Curve',
    historyEmpty: 'Tap at least twice to plot instantaneous BPM per interval',
    legendNormal: 'Kept',
    legendOutlier: 'Outlier',
    legendAvg: 'Computed BPM',
    tapColIndex: '#',
    tapColDelta: 'Δt',
    tapColBpm: 'Instant BPM',
    tapColTag: 'Status',
    tagKept: 'Kept',
    tagOutlier: 'Outlier',
    tagFast: 'Fast',
    settingsTitle: 'Calculation & Meter Settings',
    methodLabel: 'Calculation Method',
    outlierFilterLabel: 'Outlier Filtering',
    filterOn: 'On',
    filterOff: 'Off',
    timeoutLabel: 'Auto-Reset Timeout',
    windowLabel: 'Rolling Window',
    windowUnit: 'taps',
    timeSignatureLabel: 'Time Signature',
    metronomeTitle: 'Metronome Playback',
    metronomePlay: 'Play',
    metronomeStop: 'Stop',
    metronomeFollowingTap: 'Synced to tapped BPM',
    metronomeManual: 'Manual / preset BPM',
    metronomeSourceHint: 'Automatically follows new taps; fine-tune or click a tempo marking below to audition',
    toneLabel: 'Sound',
    tones: {
      woodblock: 'Woodblock',
      click: 'Crisp Click',
      sine: 'Soft Beep',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    audioUnsupported: 'Web Audio API is unavailable in this browser',
    measureTitle: 'Meter & Measure Duration',
    measureDurationLabel: 'Per Measure',
    beatDurationLabel: 'Per Beat',
    barsPerMinLabel: 'Measures / min',
    subdivisionsTitle: 'Note Subdivision Durations (ms)',
    subdivisionsHint: 'Calculated at quarter note = 1 beat — handy for delay, reverb & LFO sync',
    markingsTitle: 'Tempo Markings Reference',
    markingsHint: 'Click any row to load its representative BPM into the metronome',
    markingColTerm: 'Term',
    markingColRange: 'BPM Range',
    markingColDesc: 'Feel',
    markingColPreview: 'Preview',
    previewBtn: 'Load',
    clampedNotice: 'Clamped to supported 20–300 BPM range',
  },
  'ja-JP': {
    privacyNote: '完全フロントエンド計算＆Web Audio 合成クリック音。外部音源なし・通信なし・localStorage 保存なし（ページ内のメモリのみで動作）。',
    tapButtonLabel: 'タップ',
    tapButtonSub: 'クリック／タッチ、または Space キー',
    spaceShortcutHint: 'ショートカット：Space タップ · R リセット · M 再生切替',
    bpmUnit: 'BPM',
    exactLabel: '実測値',
    meanLabel: '平均',
    medianLabel: '中央値',
    halfTime: '半速',
    doubleTime: '倍速',
    copyBpm: 'BPM をコピー',
    copied: 'コピー済み',
    reset: 'リセット',
    noDataYet: '2 回以上タップするとリアルタイム BPM を計測します',
    statusLabels: {
      idle: '待機中',
      need_more_taps: '1 回目を記録 — 続けてタップしてください',
      ok: 'リアルタイム計測中',
      reset_timeout: 'タイムアウトにより新規計測を開始しました',
      too_fast: '連打が速すぎるため無視しました',
      invalid_input: '異常なタイムスタンプを無視しました',
    },
    timeoutCountdown: '自動リセットまで',
    timeoutAutoResetNote: '閾値以上間が空くと次のタップで新しく計測を始めます',
    statsTapCount: 'タップ数',
    statsAvgInterval: '拍間隔',
    statsStability: 'リズム安定度',
    statsOutliers: '除外した外れ値',
    stdDevLabel: '標準偏差',
    historyTitle: 'BPM リアルタイム履歴グラフ',
    historyEmpty: '2 回以上タップすると各間隔の瞬間 BPM グラフを表示します',
    legendNormal: '採用',
    legendOutlier: '外れ値',
    legendAvg: '算出 BPM',
    tapColIndex: '#',
    tapColDelta: '間隔',
    tapColBpm: '瞬間 BPM',
    tapColTag: '状態',
    tagKept: '採用',
    tagOutlier: '外れ値',
    tagFast: '速すぎ',
    settingsTitle: '計測パラメータ・拍子設定',
    methodLabel: 'BPM 算出方式',
    outlierFilterLabel: '外れ値フィルター',
    filterOn: 'オン',
    filterOff: 'オフ',
    timeoutLabel: '自動リセット時間',
    windowLabel: '集計ウィンドウ',
    windowUnit: 'タップ',
    timeSignatureLabel: '拍子',
    metronomeTitle: '測定 BPM でメトロノーム再生',
    metronomePlay: '再生',
    metronomeStop: '停止',
    metronomeFollowingTap: 'タップ測定 BPM と同期中',
    metronomeManual: '手動／プリセット速度',
    metronomeSourceHint: 'タップすると自動同期します。微調整や下の速度標語クリックでも試聴できます',
    toneLabel: '音色',
    tones: {
      woodblock: 'ウッドブロック',
      click: 'クリック音',
      sine: 'ソフトビープ',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    audioUnsupported: 'このブラウザは Web Audio API に対応していません',
    measureTitle: '拍子と 1 小節の長さ',
    measureDurationLabel: '1 小節の長さ',
    beatDurationLabel: '1 拍の長さ',
    barsPerMinLabel: '1 分あたりの小節数',
    subdivisionsTitle: '音符ごとの長さ早見表（ms）',
    subdivisionsHint: '4分音符 = 1 拍基準。ディレイ／リバーブ／LFO 設定の目安に便利です',
    markingsTitle: '速度標語（テンポ記号）一覧',
    markingsHint: '行をクリックすると代表的な BPM をメトロノームに読み込みます',
    markingColTerm: '速度標語',
    markingColRange: 'BPM 範囲',
    markingColDesc: '速度の印象',
    markingColPreview: '試聴',
    previewBtn: '読込',
    clampedNotice: '対応範囲 20–300 BPM にクランプされました',
  },
}

const TIMEOUT_OPTIONS = [2000, 2500, 3000, 4000, 5000] as const
const WINDOW_OPTIONS = [4, 8, 12, 16] as const

function getNowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

function getMarkingDesc(marking: (typeof TEMPO_MARKINGS)[number], lang: Language): string {
  if (lang === 'en-US') return marking.descEn
  if (lang === 'ja-JP') return marking.descJa
  return marking.descZh
}

function getSubdivisionLabel(
  item: { labelZh: string; labelEn: string; labelJa: string },
  lang: Language
): string {
  if (lang === 'en-US') return item.labelEn
  if (lang === 'ja-JP') return item.labelJa
  return item.labelZh
}

export default function TapTempo() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  // Pure in-memory state (zero persistence)
  const [tapState, setTapState] = useState<TapTempoState>(() => createTapTempoState())
  const [method, setMethod] = useState<BpmMethod>('mean')
  const [filterOutliers, setFilterOutliers] = useState(true)
  const [timeoutMs, setTimeoutMs] = useState<number>(DEFAULT_TIMEOUT_MS)
  const [maxSamples, setMaxSamples] = useState<number>(DEFAULT_MAX_SAMPLES)
  const [timeSignatureId, setTimeSignatureId] = useState<TimeSignatureId>('4/4')

  // Visual feedback
  const [tapPulse, setTapPulse] = useState(false)
  const [countdownRatio, setCountdownRatio] = useState(0)
  const [copied, setCopied] = useState(false)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  // Metronome playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackBpm, setPlaybackBpm] = useState(120)
  const [playbackSynced, setPlaybackSynced] = useState(false)
  const [currentBeat, setCurrentBeat] = useState<number>(-1)
  const [toneId, setToneId] = useState<ClickToneId>('woodblock')
  const [volume, setVolume] = useState(0.7)
  const [muted, setMuted] = useState(false)
  const [audioError, setAudioError] = useState(false)

  // Refs for low-latency audio & timers
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const pulseTimerRef = useRef<number | null>(null)
  const copiedTimerRef = useRef<number | null>(null)
  const beatRef = useRef(0)
  const tapStateRef = useRef(tapState)
  tapStateRef.current = tapState

  const timeSig = useMemo(
    () => TIME_SIGNATURES.find(ts => ts.id === timeSignatureId) ?? TIME_SIGNATURES[2],
    [timeSignatureId]
  )

  const metrics = useMemo(
    () =>
      analyzeTapState(tapState, {
        timeoutMs,
        maxSamples,
        filterOutliers,
        method,
      }),
    [tapState, timeoutMs, maxSamples, filterOutliers, method]
  )

  // Keep refs for latest metronome settings inside interval callback
  const playCfgRef = useRef({
    bpm: playbackBpm,
    beats: timeSig.beats,
    toneId,
    volume,
    muted,
  })
  playCfgRef.current = {
    bpm: playbackBpm,
    beats: timeSig.beats,
    toneId,
    volume,
    muted,
  }

  // Sync measured BPM into metronome whenever taps produce a valid BPM
  useEffect(() => {
    if (metrics.bpmRounded !== null && metrics.status === 'ok') {
      setPlaybackBpm(metrics.bpmRounded)
      setPlaybackSynced(true)
    }
  }, [metrics.bpmRounded, metrics.status, tapState.totalTapCount])

  const activeBpmForCalc = metrics.bpmExact ?? playbackBpm
  const measureInfo = useMemo(
    () => calculateMeasureDuration(activeBpmForCalc, timeSignatureId),
    [activeBpmForCalc, timeSignatureId]
  )
  const subdivisions = useMemo(
    () => calculateSubdivisions(activeBpmForCalc),
    [activeBpmForCalc]
  )
  const activeMarking = useMemo(
    () => metrics.tempoMarking ?? getTempoMarking(playbackBpm),
    [metrics.tempoMarking, playbackBpm]
  )

  // Timeout countdown bar animation
  useEffect(() => {
    if (tapState.lastTapMs === null) {
      setCountdownRatio(0)
      return
    }
    let rafId = 0
    const tick = () => {
      const now = getNowMs()
      const last = tapStateRef.current.lastTapMs
      if (last === null || isTimedOut(tapStateRef.current, now, timeoutMs)) {
        setCountdownRatio(0)
        return
      }
      const remaining = Math.max(0, 1 - (now - last) / timeoutMs)
      setCountdownRatio(remaining)
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [tapState.lastTapMs, timeoutMs])

  const ensureAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) {
      setAudioError(true)
      return null
    }
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      try {
        audioCtxRef.current = new AudioCtor()
      } catch {
        setAudioError(true)
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {
        /* ignore resume error */
      })
    }
    return audioCtxRef.current
  }, [])

  const triggerClick = useCallback(
    (isAccent: boolean) => {
      const cfg = playCfgRef.current
      if (cfg.muted || cfg.volume <= 0) return
      const ctx = ensureAudioCtx()
      if (!ctx) return

      const tone = CLICK_TONES[cfg.toneId] ?? CLICK_TONES.woodblock
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      const freq = isAccent ? tone.accentFreq : tone.normalFreq
      const dur = isAccent ? tone.accentDurationSec : tone.normalDurationSec
      const peakGain = Math.max(0.001, (isAccent ? tone.accentGain : tone.normalGain) * cfg.volume * 0.45)

      osc.type = tone.oscillatorType
      osc.frequency.setValueAtTime(freq, now)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.003)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + dur + 0.01)
    },
    [ensureAudioCtx]
  )

  // Metronome scheduler loop (drift-compensated setTimeout)
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setCurrentBeat(-1)
      return
    }

    ensureAudioCtx()
    beatRef.current = 0
    let expectedNext = getNowMs()

    const step = () => {
      const cfg = playCfgRef.current
      const beatIdx = beatRef.current % Math.max(1, cfg.beats)
      setCurrentBeat(beatIdx)
      triggerClick(beatIdx === 0)

      beatRef.current = (beatIdx + 1) % Math.max(1, cfg.beats)
      const intervalMs = Math.max(120, 60000 / Math.max(20, Math.min(300, cfg.bpm)))
      expectedNext += intervalMs
      const delay = Math.max(10, expectedNext - getNowMs())
      // Resync if tab was backgrounded
      if (delay > intervalMs * 2) {
        expectedNext = getNowMs() + intervalMs
      }
      timerRef.current = window.setTimeout(step, delay)
    }

    step()

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [isPlaying, ensureAudioCtx, triggerClick])

  // Release timers & AudioContext on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current)
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current)
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {
          /* ignore */
        })
      }
    }
  }, [])

  const handleTap = useCallback(() => {
    const now = getNowMs()
    setTapState(prev =>
      addTap(prev, now, {
        timeoutMs,
        maxSamples,
        filterOutliers,
        method,
      })
    )
    setTapPulse(true)
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current)
    pulseTimerRef.current = window.setTimeout(() => setTapPulse(false), 120)
  }, [timeoutMs, maxSamples, filterOutliers, method])

  const handleReset = useCallback(() => {
    setTapState(resetTapTempoState())
    setCountdownRatio(0)
    setHoveredIdx(null)
  }, [])

  const handleCopyBpm = useCallback(async () => {
    const val = metrics.bpmExact ?? playbackBpm
    try {
      await navigator.clipboard.writeText(`${val}`)
      setCopied(true)
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current)
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Fallback ignored safely
    }
  }, [metrics.bpmExact, playbackBpm])

  const adjustPlaybackBpm = useCallback((delta: number) => {
    setPlaybackBpm(prev => Math.max(20, Math.min(300, Math.round(prev + delta))))
    setPlaybackSynced(false)
  }, [])

  const loadMarkingBpm = useCallback((bpm: number) => {
    setPlaybackBpm(bpm)
    setPlaybackSynced(false)
  }, [])

  // Keyboard shortcuts: Space to tap, R to reset, M to toggle playback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        handleTap()
      } else if (e.key === 'r' || e.key === 'R') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault()
          handleReset()
        }
      } else if (e.key === 'm' || e.key === 'M') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault()
          setIsPlaying(p => !p)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleTap, handleReset])

  // SVG chart geometry
  const chartData = useMemo(() => {
    const width = 640
    const height = 190
    const padL = 44
    const padR = 18
    const padT = 18
    const padB = 28
    const plotW = width - padL - padR
    const plotH = height - padT - padB

    const items = metrics.samples.filter(s => s.instantBpm > 0)
    if (items.length === 0) return null

    const bpms = items.map(s => s.instantBpm)
    if (metrics.bpmExact !== null) bpms.push(metrics.bpmExact)
    const rawMin = Math.min(...bpms)
    const rawMax = Math.max(...bpms)
    const span = Math.max(20, rawMax - rawMin)
    const minY = Math.max(0, Math.floor((rawMin - span * 0.2) / 5) * 5)
    const maxY = Math.ceil((rawMax + span * 0.2) / 5) * 5
    const ySpan = Math.max(10, maxY - minY)

    const xFor = (i: number) =>
      items.length === 1 ? padL + plotW / 2 : padL + (i / (items.length - 1)) * plotW
    const yFor = (val: number) => padT + (1 - (val - minY) / ySpan) * plotH

    const points = items.map((s, i) => ({
      ...s,
      cx: xFor(i),
      cy: yFor(s.instantBpm),
    }))

    const linePath = points
      .filter(p => !p.isTooFast)
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`)
      .join(' ')

    const avgY = metrics.bpmExact !== null ? yFor(metrics.bpmExact) : null
    const yTicks = [minY, Math.round((minY + maxY) / 2), maxY]

    return { width, height, padL, padR, padT, padB, plotW, plotH, points, linePath, avgY, yTicks }
  }, [metrics.samples, metrics.bpmExact])

  const statusToneClass =
    metrics.status === 'ok'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
      : metrics.status === 'too_fast' || metrics.status === 'reset_timeout'
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
        : metrics.status === 'invalid_input'
          ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60'
          : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800/70 dark:text-gray-300 dark:border-gray-700'

  const hoveredPoint =
    chartData && hoveredIdx !== null ? chartData.points[hoveredIdx] ?? null : null

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Main Hero: BPM Display + Tactile TAP Pad */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* BPM Readout */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${statusToneClass}`}>
                  <Activity className="h-3.5 w-3.5" />
                  {t.statusLabels[metrics.status]}
                </span>
                {activeMarking && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {activeMarking.label}
                    <span className="font-normal opacity-80">· {getMarkingDesc(activeMarking, language)}</span>
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-3">
                <div className="font-mono text-6xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-7xl">
                  {metrics.bpmRounded !== null ? metrics.bpmRounded : '—'}
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    {t.bpmUnit}
                  </div>
                  {metrics.bpmExact !== null && (
                    <div className="font-mono text-sm text-gray-500 dark:text-gray-400">
                      {t.exactLabel}: {metrics.bpmExact.toFixed(1)}
                    </div>
                  )}
                </div>
              </div>

              {metrics.bpmExact === null && (
                <p className="text-sm text-gray-500 dark:text-gray-400">{t.noDataYet}</p>
              )}

              {metrics.wasClamped && (
                <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  {t.clampedNotice}
                </p>
              )}

              {/* Dual Mean / Median + Half / Double chips */}
              <div className="flex flex-wrap gap-2">
                <div className={`rounded-lg border px-2.5 py-1.5 text-xs ${method === 'mean' ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200' : 'border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300'}`}>
                  {t.meanLabel}:{' '}
                  <span className="font-mono font-semibold">
                    {metrics.meanBpmRaw !== null ? metrics.meanBpmRaw.toFixed(1) : '—'}
                  </span>
                </div>
                <div className={`rounded-lg border px-2.5 py-1.5 text-xs ${method === 'median' ? 'border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200' : 'border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300'}`}>
                  {t.medianLabel}:{' '}
                  <span className="font-mono font-semibold">
                    {metrics.medianBpmRaw !== null ? metrics.medianBpmRaw.toFixed(1) : '—'}
                  </span>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
                  {t.halfTime} (×0.5):{' '}
                  <span className="font-mono font-semibold">
                    {metrics.halfBpm !== null ? metrics.halfBpm.toFixed(1) : '—'}
                  </span>
                </div>
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
                  {t.doubleTime} (×2):{' '}
                  <span className="font-mono font-semibold">
                    {metrics.doubleBpm !== null ? metrics.doubleBpm.toFixed(1) : '—'}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyBpm}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? t.copied : t.copyBpm}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.reset}
                </button>
              </div>
            </div>

            {/* Big Tactile TAP Button */}
            <div className="flex flex-col items-center gap-3 lg:col-span-6">
              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault()
                  handleTap()
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.repeat) {
                    e.preventDefault()
                    handleTap()
                  }
                }}
                aria-label={t.tapButtonLabel}
                className={`group relative flex h-48 w-full max-w-md select-none touch-manipulation flex-col items-center justify-center gap-2 rounded-2xl border-2 text-white shadow-lg transition-all duration-100 focus:outline-none focus:ring-4 focus:ring-indigo-400/50 sm:h-52 ${
                  tapPulse
                    ? 'scale-[0.97] border-indigo-300 bg-indigo-500 shadow-indigo-500/40'
                    : 'border-indigo-500/60 bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-indigo-600/25'
                }`}
              >
                <Hand className={`h-10 w-10 transition-transform duration-100 ${tapPulse ? 'scale-110' : 'group-hover:scale-105'}`} />
                <span className="text-3xl font-extrabold tracking-wide">{t.tapButtonLabel}</span>
                <span className="text-xs text-indigo-100/90">{t.tapButtonSub}</span>
              </button>

              {/* Timeout auto-reset countdown bar */}
              <div className="w-full max-w-md space-y-1">
                <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {t.timeoutCountdown} ({(timeoutMs / 1000).toFixed(1)}s)
                  </span>
                  <span>{countdownRatio > 0 ? `${Math.ceil(countdownRatio * timeoutMs)} ms` : '—'}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-[width] duration-75"
                    style={{ width: `${(countdownRatio * 100).toFixed(1)}%` }}
                  />
                </div>
                <p className="text-center text-[11px] text-gray-400 dark:text-gray-500">
                  {t.spaceShortcutHint}
                </p>
              </div>
            </div>
          </div>

          {/* Stats strip */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:grid-cols-4">
            <div className="rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/60">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.statsTapCount}</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-gray-900 dark:text-white">
                {metrics.tapCount}
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/60">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.statsAvgInterval}</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-gray-900 dark:text-white">
                {metrics.selectedIntervalMs !== null ? `${Math.round(metrics.selectedIntervalMs)} ms` : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/60">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.statsStability}</div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono text-xl font-bold text-gray-900 dark:text-white">
                  {metrics.consistencyPct !== null ? `${metrics.consistencyPct}%` : '—'}
                </span>
                {metrics.stdDevMs !== null && (
                  <span className="font-mono text-[11px] text-gray-500 dark:text-gray-400">
                    σ {metrics.stdDevMs.toFixed(1)} ms
                  </span>
                )}
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/60">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{t.statsOutliers}</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-gray-900 dark:text-white">
                {metrics.outlierCount}
              </div>
            </div>
          </div>
        </div>

        {/* History Curve Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Activity className="h-4 w-4 text-indigo-500" />
              {t.historyTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                {t.legendNormal}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-amber-500 bg-white dark:bg-gray-900" />
                {t.legendOutlier}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0.5 w-3.5 bg-emerald-500" />
                {t.legendAvg}
              </span>
            </div>
          </div>

          {!chartData ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-950/30 dark:text-gray-500">
              {t.historyEmpty}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  className="h-44 w-full min-w-[320px]"
                  role="img"
                  aria-label={t.historyTitle}
                >
                  {/* Grid lines */}
                  {chartData.yTicks.map(tick => {
                    const ratio = (tick - chartData.yTicks[0]) / Math.max(1, chartData.yTicks[2] - chartData.yTicks[0])
                    const y = chartData.padT + (1 - ratio) * chartData.plotH
                    return (
                      <g key={tick}>
                        <line
                          x1={chartData.padL}
                          x2={chartData.width - chartData.padR}
                          y1={y}
                          y2={y}
                          className="stroke-gray-200 dark:stroke-gray-800"
                          strokeWidth={1}
                        />
                        <text
                          x={chartData.padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-gray-400 text-[10px] font-mono dark:fill-gray-500"
                        >
                          {tick}
                        </text>
                      </g>
                    )
                  })}

                  {/* Computed average line */}
                  {chartData.avgY !== null && (
                    <line
                      x1={chartData.padL}
                      x2={chartData.width - chartData.padR}
                      y1={chartData.avgY}
                      y2={chartData.avgY}
                      className="stroke-emerald-500"
                      strokeWidth={1.5}
                      strokeDasharray="5 4"
                    />
                  )}

                  {/* Trend polyline */}
                  {chartData.linePath && (
                    <path
                      d={chartData.linePath}
                      fill="none"
                      className="stroke-indigo-500/80"
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Points */}
                  {chartData.points.map((pt, i) => (
                    <g
                      key={pt.index}
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.cx} cy={pt.cy} r={12} fill="transparent" />
                      <circle
                        cx={pt.cx}
                        cy={pt.cy}
                        r={hoveredIdx === i ? 6 : 4.5}
                        className={
                          pt.isOutlier
                            ? 'fill-white stroke-amber-500 dark:fill-gray-900'
                            : pt.isTooFast
                              ? 'fill-rose-400 stroke-rose-600'
                              : 'fill-indigo-500 stroke-white dark:stroke-gray-900'
                        }
                        strokeWidth={2}
                      />
                      <text
                        x={pt.cx}
                        y={chartData.height - 8}
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono dark:fill-gray-500"
                      >
                        {pt.index + 1}
                      </text>
                    </g>
                  ))}
                </svg>

                {hoveredPoint && (
                  <div className="mt-1 flex items-center justify-center gap-3 rounded-lg bg-gray-100 px-3 py-1 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    <span className="font-mono font-semibold">#{hoveredPoint.index + 1}</span>
                    <span className="font-mono">{hoveredPoint.intervalMs.toFixed(1)} ms</span>
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {hoveredPoint.instantBpm.toFixed(1)} BPM
                    </span>
                    <span className={hoveredPoint.isOutlier ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                      {hoveredPoint.isOutlier ? t.tagOutlier : hoveredPoint.isTooFast ? t.tagFast : t.tagKept}
                    </span>
                  </div>
                )}
              </div>

              {/* Compact interval chips */}
              <div className="flex flex-wrap gap-1.5">
                {metrics.samples.map(s => (
                  <span
                    key={s.index}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                      s.isOutlier
                        ? 'border-amber-200 bg-amber-50 text-amber-700 line-through dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
                        : s.isTooFast
                          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300'
                    }`}
                  >
                    <span className="opacity-60">#{s.index + 1}</span>
                    <span>{Math.round(s.intervalMs)}ms</span>
                    <span className="font-semibold">{s.instantBpm.toFixed(0)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Settings + Metronome Playback side by side */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Parameters & Meter Settings */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <SlidersHorizontal className="h-4 w-4 text-indigo-500" />
              {t.settingsTitle}
            </h2>

            <div className="space-y-4">
              {/* Method & Outlier filter */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                    {t.methodLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
                    {(['mean', 'median'] as BpmMethod[]).map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`rounded-md py-1.5 text-xs font-medium transition ${
                          method === m
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                            : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                      >
                        {m === 'mean' ? t.meanLabel : t.medianLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                    {t.outlierFilterLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
                    {[true, false].map(val => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => setFilterOutliers(val)}
                        className={`rounded-md py-1.5 text-xs font-medium transition ${
                          filterOutliers === val
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                            : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                      >
                        {val ? t.filterOn : t.filterOff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Timeout */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                  {t.timeoutLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TIMEOUT_OPTIONS.map(ms => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => setTimeoutMs(ms)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        timeoutMs === ms
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                      }`}
                    >
                      {(ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1)}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Rolling window */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                  {t.windowLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {WINDOW_OPTIONS.map(win => (
                    <button
                      key={win}
                      type="button"
                      onClick={() => setMaxSamples(win)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        maxSamples === win
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                      }`}
                    >
                      {win} {t.windowUnit}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time signature */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                  {t.timeSignatureLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TIME_SIGNATURES.map(ts => (
                    <button
                      key={ts.id}
                      type="button"
                      onClick={() => setTimeSignatureId(ts.id)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                        timeSignatureId === ts.id
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                      }`}
                    >
                      {ts.id}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Metronome Playback Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                  <Music className="h-4 w-4 text-indigo-500" />
                  {t.metronomeTitle}
                </h2>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${playbackSynced ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                  {playbackSynced ? t.metronomeFollowingTap : t.metronomeManual}
                </span>
              </div>

              {audioError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                  {t.audioUnsupported}
                </div>
              )}

              {/* Playback BPM adjuster + Play/Stop */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3.5 dark:bg-gray-800/60">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustPlaybackBpm(-5)}
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 font-mono text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPlaybackBpm(-1)}
                    aria-label="Decrease BPM by 1"
                    className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <div className="min-w-[78px] text-center">
                    <div className="font-mono text-2xl font-bold text-gray-900 dark:text-white">
                      {playbackBpm}
                    </div>
                    <div className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                      BPM · {timeSignatureId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => adjustPlaybackBpm(1)}
                    aria-label="Increase BPM by 1"
                    className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPlaybackBpm(5)}
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 font-mono text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                  >
                    +5
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsPlaying(p => !p)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                    isPlaying
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-indigo-600 hover:bg-indigo-500'
                  }`}
                >
                  {isPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? t.metronomeStop : t.metronomePlay}
                </button>
              </div>

              {/* Beat LEDs */}
              <div className="flex flex-wrap items-center justify-center gap-2 py-1">
                {Array.from({ length: timeSig.beats }).map((_, idx) => {
                  const active = isPlaying && currentBeat === idx
                  const isAccent = idx === 0
                  return (
                    <div
                      key={idx}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-bold transition-all duration-75 ${
                        active
                          ? isAccent
                            ? 'scale-110 border-amber-400 bg-amber-400 text-gray-950 shadow-md shadow-amber-400/40'
                            : 'scale-110 border-indigo-500 bg-indigo-500 text-white shadow-md shadow-indigo-500/40'
                          : isAccent
                            ? 'border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300'
                            : 'border-gray-200 bg-gray-50 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  )
                })}
              </div>

              {/* Tone & Volume */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {t.toneLabel}:
                  </span>
                  {(['woodblock', 'click', 'sine'] as ClickToneId[]).map(id => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setToneId(id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        toneId === id
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {t.tones[id]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMuted(m => !m)}
                    aria-label={muted ? t.unmute : t.mute}
                    className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t.volumeLabel}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={e => {
                      const val = Number(e.target.value)
                      setVolume(val)
                      if (val > 0 && muted) setMuted(false)
                    }}
                    className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
                  />
                  <span className="w-9 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
                    {muted ? '0%' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-gray-400 dark:text-gray-500">
              {t.metronomeSourceHint}
            </p>
          </div>
        </div>

        {/* Measure Duration & Subdivisions */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Clock className="h-4 w-4 text-indigo-500" />
              {t.measureTitle} ({timeSignatureId} @ {activeBpmForCalc.toFixed(1)} BPM)
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {language === 'en-US' ? timeSig.labelEn : language === 'ja-JP' ? timeSig.labelJa : timeSig.labelZh}
            </span>
          </div>

          {measureInfo && (
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-800/60">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.beatDurationLabel}</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-gray-900 dark:text-white">
                  {measureInfo.beatDurationMs.toFixed(1)} ms
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50/70 px-4 py-3 dark:bg-indigo-950/30">
                <div className="text-xs text-indigo-700/80 dark:text-indigo-300/80">{t.measureDurationLabel}</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-indigo-700 dark:text-indigo-300">
                  {measureInfo.measureDurationSec.toFixed(2)} s
                  <span className="ml-1.5 text-xs font-normal opacity-80">
                    ({Math.round(measureInfo.measureDurationMs)} ms)
                  </span>
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-800/60">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.barsPerMinLabel}</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-gray-900 dark:text-white">
                  {measureInfo.measuresPerMinute.toFixed(1)}
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {t.subdivisionsTitle}
              </h3>
              <span className="text-[11px] text-gray-400 dark:text-gray-500">
                {t.subdivisionsHint}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {subdivisions.map(sub => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200/80 bg-gray-50/60 px-3 py-2 dark:border-gray-800 dark:bg-gray-800/40"
                >
                  <div>
                    <div className="text-xs font-medium text-gray-700 dark:text-gray-200">
                      <span className="mr-1.5 text-sm">{sub.symbol}</span>
                      {getSubdivisionLabel(sub, language)}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {sub.durationMs.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tempo Markings Reference Table */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              {t.markingsTitle}
            </h2>
            <span className="text-[11px] text-gray-400 dark:text-gray-500">
              {t.markingsHint}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <th className="py-2 pr-3 font-medium">{t.markingColTerm}</th>
                  <th className="py-2 pr-3 font-medium">{t.markingColRange}</th>
                  <th className="py-2 pr-3 font-medium">{t.markingColDesc}</th>
                  <th className="py-2 text-right font-medium">{t.markingColPreview}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                {TEMPO_MARKINGS.map(m => {
                  const isCurrent = activeMarking?.id === m.id
                  return (
                    <tr
                      key={m.id}
                      onClick={() => loadMarkingBpm(m.representativeBpm)}
                      className={`cursor-pointer transition ${
                        isCurrent
                          ? 'bg-indigo-50/80 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                          : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <td className="py-2 pr-3 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          {isCurrent && <span className="h-2 w-2 rounded-full bg-indigo-500" />}
                          {m.label}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {m.minBpm}–{m.maxBpm} BPM
                      </td>
                      <td className="py-2 pr-3 text-gray-600 dark:text-gray-400">
                        {getMarkingDesc(m, language)}
                      </td>
                      <td className="py-2 text-right">
                        <span className="inline-flex rounded-md border border-gray-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                          {t.previewBtn} {m.representativeBpm}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
