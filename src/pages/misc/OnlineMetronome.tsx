import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_BPM,
  DEFAULT_SOUND_PROFILE,
  DEFAULT_TIME_SIGNATURE,
  MAX_BPM,
  MIN_BPM,
  QUICK_BPM_PRESETS,
  TEMPO_MARKINGS,
  TIME_SIGNATURES,
  type BeatAccent,
  type SoundProfileId,
  type TapTempoStatus,
  type TimeSignatureId,
  bpmToMsPerBeat,
  clampBpm,
  cycleBeatAccent,
  getBeatToneConfig,
  getDefaultAccentPattern,
  getNextBeatIndex,
  getTempoMarking,
  getTimeSignature,
  parseBpmInput,
  recordTap,
  stepBpm,
} from '../../lib/onlineMetronome'
import {
  Hand,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface MetronomeLocale {
  play: string
  stop: string
  tapTempo: string
  reset: string
  bpmLabel: string
  msPerBeat: string
  measure: string
  beat: string
  timeSignature: string
  accentPatternHint: string
  resetAccents: string
  accentLabels: Record<BeatAccent, string>
  soundSection: string
  soundProfiles: Record<SoundProfileId, string>
  volume: string
  mute: string
  unmute: string
  testSound: string
  presetsTitle: string
  markingsTitle: string
  markingColTerm: string
  markingColRange: string
  markingColFeel: string
  tapTitle: string
  tapClear: string
  tapHint: string
  tapSamples: string
  tapAvgInterval: string
  tapDiscarded: string
  tapStatus: Record<TapTempoStatus, string>
  tapClamped: string
  bpmInputLabel: string
  bpmErrEmpty: string
  bpmErrInvalid: string
  bpmErrRange: string
  audioUnsupported: string
  shortcutsHint: string
}

const LOCALES: Record<Language, MetronomeLocale> = {
  'zh-CN': {
    play: '开始播放',
    stop: '停止',
    tapTempo: '点击测速 (Tap)',
    reset: '重置',
    bpmLabel: 'BPM',
    msPerBeat: '毫秒 / 拍',
    measure: '小节',
    beat: '拍',
    timeSignature: '拍号与重音模式',
    accentPatternHint: '点击上方任意拍点可循环切换重音：强拍 → 次强拍 → 弱拍 → 静音',
    resetAccents: '恢复默认重音',
    accentLabels: {
      accent: '强拍',
      secondary: '次强',
      normal: '弱拍',
      mute: '静音',
    },
    soundSection: '音色与音量',
    soundProfiles: {
      woodblock: '木鱼',
      click: '机械节拍',
      sine: '柔和提示音',
    },
    volume: '音量',
    mute: '静音',
    unmute: '恢复声音',
    testSound: '试听',
    presetsTitle: '常用速度预设',
    markingsTitle: '常用速度术语对照表',
    markingColTerm: '术语',
    markingColRange: 'BPM 区间',
    markingColFeel: '速度感受',
    tapTitle: 'Tap Tempo 点击测速',
    tapClear: '清除记录',
    tapHint: '连续按节奏点击“点击测速”按钮或按 T 键，自动过滤异常间隔并计算 BPM（停顿超过 2.5 秒将自动重置）。',
    tapSamples: '有效间隔',
    tapAvgInterval: '平均间隔',
    tapDiscarded: '已过滤异常',
    tapStatus: {
      empty: '等待点击…',
      need_more_taps: '请再点击至少 1 次以计算 BPM',
      ok: '已根据最近点击更新 BPM',
      reset: '间隔过长，已重新开始测速',
      too_fast: '点击过快（< 200ms），已忽略本次连击',
      invalid_input: '检测到异常时间戳，请重新点击',
    },
    tapClamped: '计算结果超出 30–240 BPM 范围，已自动钳位',
    bpmInputLabel: '精确输入',
    bpmErrEmpty: '请输入 30–240 之间的整数',
    bpmErrInvalid: '请输入有效的数字',
    bpmErrRange: 'BPM 范围仅支持 30–240，失焦时自动修正',
    audioUnsupported: '当前浏览器不支持 Web Audio API，将仅显示视觉节拍。',
    shortcutsHint: '快捷键：空格 播放/停止 · T 点击测速 · ↑/↓ ±1 BPM · Shift+↑/↓ ±5 BPM',
  },
  'en-US': {
    play: 'Start',
    stop: 'Stop',
    tapTempo: 'Tap Tempo',
    reset: 'Reset',
    bpmLabel: 'BPM',
    msPerBeat: 'ms / beat',
    measure: 'Bar',
    beat: 'Beat',
    timeSignature: 'Time Signature & Accents',
    accentPatternHint: 'Click any beat indicator above to cycle accent: Strong → Medium → Weak → Mute',
    resetAccents: 'Reset accents',
    accentLabels: {
      accent: 'Strong',
      secondary: 'Medium',
      normal: 'Weak',
      mute: 'Mute',
    },
    soundSection: 'Tone & Volume',
    soundProfiles: {
      woodblock: 'Woodblock',
      click: 'Click',
      sine: 'Soft Sine',
    },
    volume: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    testSound: 'Test',
    presetsTitle: 'Quick Tempo Presets',
    markingsTitle: 'Tempo Markings Reference',
    markingColTerm: 'Term',
    markingColRange: 'BPM Range',
    markingColFeel: 'Feel',
    tapTitle: 'Tap Tempo',
    tapClear: 'Clear',
    tapHint: 'Tap in rhythm or press T. Outlier intervals are automatically filtered (pauses over 2.5s reset the sequence).',
    tapSamples: 'Valid intervals',
    tapAvgInterval: 'Avg interval',
    tapDiscarded: 'Filtered out',
    tapStatus: {
      empty: 'Waiting for taps…',
      need_more_taps: 'Tap at least once more to calculate BPM',
      ok: 'BPM updated from recent taps',
      reset: 'Pause detected — sequence reset',
      too_fast: 'Tap too fast (< 200ms) — ignored',
      invalid_input: 'Invalid timestamp detected — please retry',
    },
    tapClamped: 'Measured BPM exceeded 30–240 and was clamped',
    bpmInputLabel: 'Exact BPM',
    bpmErrEmpty: 'Enter an integer between 30 and 240',
    bpmErrInvalid: 'Please enter a valid number',
    bpmErrRange: 'Supported range is 30–240 BPM (clamped on blur)',
    audioUnsupported: 'Web Audio API is unavailable in this browser; visual beat only.',
    shortcutsHint: 'Shortcuts: Space Play/Stop · T Tap Tempo · ↑/↓ ±1 BPM · Shift+↑/↓ ±5 BPM',
  },
  'ja-JP': {
    play: '再生',
    stop: '停止',
    tapTempo: 'タップテンポ',
    reset: 'リセット',
    bpmLabel: 'BPM',
    msPerBeat: 'ms / 拍',
    measure: '小節',
    beat: '拍',
    timeSignature: '拍子とアクセント',
    accentPatternHint: '各拍をクリックしてアクセントを切替：強拍 → 中強拍 → 弱拍 → ミュート',
    resetAccents: 'アクセントを戻す',
    accentLabels: {
      accent: '強拍',
      secondary: '中強',
      normal: '弱拍',
      mute: '無音',
    },
    soundSection: '音色・音量',
    soundProfiles: {
      woodblock: 'ウッドブロック',
      click: 'クリック',
      sine: 'ソフトサイン',
    },
    volume: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    testSound: '試聴',
    presetsTitle: 'クイックプリセット',
    markingsTitle: '速度記号リファレンス',
    markingColTerm: '速度記号',
    markingColRange: 'BPM 範囲',
    markingColFeel: '印象・表現',
    tapTitle: 'タップテンポ計測',
    tapClear: 'クリア',
    tapHint: 'リズムに合わせてボタンをクリックするか T キーを押してください。外れ値は自動除外されます（2.5 秒以上空くとリセット）。',
    tapSamples: '有効間隔',
    tapAvgInterval: '平均間隔',
    tapDiscarded: '除外数',
    tapStatus: {
      empty: 'タップ待機中…',
      need_more_taps: 'BPM を算出するにはあと 1 回以上タップしてください',
      ok: '直近のタップから BPM を更新しました',
      reset: '間隔が空いたため計測をリセットしました',
      too_fast: 'タップが速すぎます（200ms 未満）— 無視しました',
      invalid_input: '異常なタイムスタンプを検出しました',
    },
    tapClamped: '30–240 BPM の範囲外のため自動補正しました',
    bpmInputLabel: '直接入力',
    bpmErrEmpty: '30〜240 の整数を入力してください',
    bpmErrInvalid: '有効な数値を入力してください',
    bpmErrRange: 'BPM は 30〜240 の範囲で入力してください（フォーカス外れで自動補正）',
    audioUnsupported: 'このブラウザは Web Audio API に非対応のため、視覚表示のみで動作します。',
    shortcutsHint: 'ショートカット：Space 再生/停止 · T タップテンポ · ↑/↓ ±1 BPM · Shift+↑/↓ ±5 BPM',
  },
}

const LOOKAHEAD_MS = 25
const SCHEDULE_AHEAD_SECONDS = 0.1

const SOUND_PROFILE_ORDER: readonly SoundProfileId[] = ['woodblock', 'click', 'sine']

function getAudioContextConstructor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function getMarkingDesc(marking: (typeof TEMPO_MARKINGS)[number], lang: Language): string {
  if (lang === 'en-US') return marking.descEn
  if (lang === 'ja-JP') return marking.descJa
  return marking.descZh
}

function getTimeSignatureDesc(ts: (typeof TIME_SIGNATURES)[number], lang: Language): string {
  if (lang === 'en-US') return ts.descEn
  if (lang === 'ja-JP') return ts.descJa
  return ts.descZh
}

export default function OnlineMetronome() {
  const { language } = useI18n()
  const copy = LOCALES[language]

  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [bpmInput, setBpmInput] = useState<string>(String(DEFAULT_BPM))
  const [bpmError, setBpmError] = useState<'empty' | 'not_a_number' | 'out_of_range' | null>(null)
  const [timeSignature, setTimeSignature] = useState<TimeSignatureId>(DEFAULT_TIME_SIGNATURE)
  const [accents, setAccents] = useState<BeatAccent[]>(() =>
    getDefaultAccentPattern(DEFAULT_TIME_SIGNATURE)
  )
  const [soundProfile, setSoundProfile] = useState<SoundProfileId>(DEFAULT_SOUND_PROFILE)
  const [volume, setVolume] = useState<number>(0.8)
  const [muted, setMuted] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [activeBeat, setActiveBeat] = useState<number | null>(null)
  const [measureCount, setMeasureCount] = useState<number>(1)
  const [audioSupported] = useState<boolean>(() => getAudioContextConstructor() !== null)

  // Tap tempo state
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([])
  const [tapStatus, setTapStatus] = useState<TapTempoStatus>('empty')
  const [tapAvgMs, setTapAvgMs] = useState<number | null>(null)
  const [tapValidIntervals, setTapValidIntervals] = useState<number>(0)
  const [tapDiscarded, setTapDiscarded] = useState<number>(0)
  const [tapClamped, setTapClamped] = useState<boolean>(false)
  const [tapPulse, setTapPulse] = useState<boolean>(false)

  // Refs for real-time audio scheduling & cleanup
  const audioCtxRef = useRef<AudioContext | null>(null)
  const schedulerTimerRef = useRef<number | null>(null)
  const visualTimersRef = useRef<Set<number>>(new Set())
  const tapPulseTimerRef = useRef<number | null>(null)

  const nextNoteTimeRef = useRef<number>(0)
  const currentBeatRef = useRef<number>(0)
  const measureRef = useRef<number>(1)

  const bpmRef = useRef<number>(bpm)
  const accentsRef = useRef<BeatAccent[]>(accents)
  const timeSignatureRef = useRef<TimeSignatureId>(timeSignature)
  const soundProfileRef = useRef<SoundProfileId>(soundProfile)
  const volumeRef = useRef<number>(volume)
  const mutedRef = useRef<boolean>(muted)
  const isPlayingRef = useRef<boolean>(isPlaying)
  const tapTimestampsRef = useRef<number[]>(tapTimestamps)

  useEffect(() => { bpmRef.current = bpm }, [bpm])
  useEffect(() => { accentsRef.current = accents }, [accents])
  useEffect(() => { timeSignatureRef.current = timeSignature }, [timeSignature])
  useEffect(() => { soundProfileRef.current = soundProfile }, [soundProfile])
  useEffect(() => { volumeRef.current = volume }, [volume])
  useEffect(() => { mutedRef.current = muted }, [muted])
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])
  useEffect(() => { tapTimestampsRef.current = tapTimestamps }, [tapTimestamps])

  const currentTsDef = useMemo(
    () => getTimeSignature(timeSignature) ?? TIME_SIGNATURES[2],
    [timeSignature]
  )
  const currentMarking = useMemo(() => getTempoMarking(bpm), [bpm])
  const msPerBeat = useMemo(() => bpmToMsPerBeat(bpm), [bpm])

  const applyBpm = useCallback((next: number) => {
    const safe = clampBpm(next)
    setBpm(safe)
    setBpmInput(String(safe))
    setBpmError(null)
  }, [])

  const clearVisualTimers = useCallback(() => {
    for (const id of visualTimersRef.current) {
      window.clearTimeout(id)
    }
    visualTimersRef.current.clear()
  }, [])

  const closeAudioContext = useCallback(() => {
    const ctx = audioCtxRef.current
    audioCtxRef.current = null
    if (ctx) {
      try {
        if (ctx.state !== 'closed') {
          void ctx.close().catch(() => {})
        }
      } catch {
        // Ignore close errors in restricted environments
      }
    }
  }, [])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    const Ctor = getAudioContextConstructor()
    if (!Ctor) return null
    let ctx = audioCtxRef.current
    if (!ctx || ctx.state === 'closed') {
      try {
        ctx = new Ctor()
        audioCtxRef.current = ctx
      } catch {
        return null
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }, [])

  const playTone = useCallback(
    (ctx: AudioContext, accent: BeatAccent, time: number) => {
      if (mutedRef.current || volumeRef.current <= 0) return
      const cfg = getBeatToneConfig(soundProfileRef.current, accent)
      if (!cfg) return

      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const peakGain = Math.max(0.001, Math.min(1, cfg.gain * volumeRef.current * 0.45))

      osc.type = cfg.oscillatorType
      osc.frequency.setValueAtTime(cfg.frequency, time)

      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + cfg.durationSeconds)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(time)
      osc.stop(time + cfg.durationSeconds + 0.01)
    },
    []
  )

  const stopPlayback = useCallback(() => {
    if (schedulerTimerRef.current !== null) {
      window.clearInterval(schedulerTimerRef.current)
      schedulerTimerRef.current = null
    }
    clearVisualTimers()
    closeAudioContext()
    setIsPlaying(false)
    setActiveBeat(null)
    currentBeatRef.current = 0
  }, [clearVisualTimers, closeAudioContext])

  const scheduleSingleBeat = useCallback(
    (beatIndex: number, measure: number, scheduledTime: number, ctx: AudioContext | null) => {
      const pattern = accentsRef.current
      const accent: BeatAccent = pattern[beatIndex] ?? 'normal'

      if (ctx) {
        try {
          playTone(ctx, accent, scheduledTime)
        } catch {
          // Ignore audio scheduling errors
        }
        const delayMs = Math.max(0, (scheduledTime - ctx.currentTime) * 1000)
        const timerId = window.setTimeout(() => {
          visualTimersRef.current.delete(timerId)
          if (isPlayingRef.current) {
            setActiveBeat(beatIndex)
            setMeasureCount(measure)
          }
        }, delayMs)
        visualTimersRef.current.add(timerId)
      } else {
        setActiveBeat(beatIndex)
        setMeasureCount(measure)
      }
    },
    [playTone]
  )

  const startPlayback = useCallback(() => {
    if (schedulerTimerRef.current !== null) {
      window.clearInterval(schedulerTimerRef.current)
      schedulerTimerRef.current = null
    }
    clearVisualTimers()

    const ctx = ensureAudioContext()
    currentBeatRef.current = 0
    measureRef.current = 1
    setMeasureCount(1)
    isPlayingRef.current = true
    setIsPlaying(true)

    if (ctx) {
      nextNoteTimeRef.current = ctx.currentTime + 0.04
      schedulerTimerRef.current = window.setInterval(() => {
        const activeCtx = audioCtxRef.current
        if (!activeCtx || !isPlayingRef.current) return

        while (nextNoteTimeRef.current < activeCtx.currentTime + SCHEDULE_AHEAD_SECONDS) {
          const tsDef = getTimeSignature(timeSignatureRef.current) ?? TIME_SIGNATURES[2]
          const beatIdx =
            currentBeatRef.current < tsDef.beats ? currentBeatRef.current : 0
          const measure = measureRef.current

          scheduleSingleBeat(beatIdx, measure, nextNoteTimeRef.current, activeCtx)

          const secondsPerBeat = 60 / bpmRef.current
          nextNoteTimeRef.current += secondsPerBeat

          const nextBeat = getNextBeatIndex(beatIdx, tsDef.beats)
          currentBeatRef.current = nextBeat
          if (nextBeat === 0) {
            measureRef.current += 1
          }
        }
      }, LOOKAHEAD_MS)
    } else {
      // Visual-only fallback when Web Audio API is unavailable
      const tickVisual = () => {
        if (!isPlayingRef.current) return
        const tsDef = getTimeSignature(timeSignatureRef.current) ?? TIME_SIGNATURES[2]
        const beatIdx = currentBeatRef.current < tsDef.beats ? currentBeatRef.current : 0
        const measure = measureRef.current
        setActiveBeat(beatIdx)
        setMeasureCount(measure)
        const nextBeat = getNextBeatIndex(beatIdx, tsDef.beats)
        currentBeatRef.current = nextBeat
        if (nextBeat === 0) {
          measureRef.current += 1
        }
        const timerId = window.setTimeout(() => {
          visualTimersRef.current.delete(timerId)
          tickVisual()
        }, bpmToMsPerBeat(bpmRef.current))
        visualTimersRef.current.add(timerId)
      }
      tickVisual()
    }
  }, [clearVisualTimers, ensureAudioContext, scheduleSingleBeat])

  const handleTogglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stopPlayback()
    } else {
      startPlayback()
    }
  }, [startPlayback, stopPlayback])

  const handleTimeSignatureChange = useCallback((id: TimeSignatureId) => {
    setTimeSignature(id)
    setAccents(getDefaultAccentPattern(id))
    currentBeatRef.current = 0
    measureRef.current = 1
    setMeasureCount(1)
    setActiveBeat(isPlayingRef.current ? 0 : null)
  }, [])

  const handleBeatAccentClick = useCallback((index: number) => {
    setAccents(prev => prev.map((acc, i) => (i === index ? cycleBeatAccent(acc) : acc)))
  }, [])

  const handleResetAccents = useCallback(() => {
    setAccents(getDefaultAccentPattern(timeSignature))
  }, [timeSignature])

  const handleTestSound = useCallback(() => {
    const ctx = ensureAudioContext()
    if (!ctx) return
    const now = ctx.currentTime + 0.01
    playTone(ctx, 'accent', now)
    playTone(ctx, 'normal', now + 0.35)
    // Close context shortly after if not actively playing
    if (!isPlayingRef.current) {
      const id = window.setTimeout(() => {
        visualTimersRef.current.delete(id)
        if (!isPlayingRef.current) {
          closeAudioContext()
        }
      }, 650)
      visualTimersRef.current.add(id)
    }
  }, [closeAudioContext, ensureAudioContext, playTone])

  const handleBpmInputChange = (value: string) => {
    setBpmInput(value)
    const parsed = parseBpmInput(value)
    if (parsed.ok && parsed.value !== null) {
      setBpm(parsed.value)
      setBpmError(null)
    } else {
      setBpmError(parsed.error)
    }
  }

  const handleBpmInputBlur = () => {
    const parsed = parseBpmInput(bpmInput)
    if (parsed.clamped !== null) {
      applyBpm(parsed.clamped)
    } else {
      setBpmInput(String(bpm))
      setBpmError(null)
    }
  }

  const handleTap = useCallback(() => {
    const now = performance.now()
    const result = recordTap(tapTimestampsRef.current, now)
    setTapTimestamps(result.timestamps)
    setTapStatus(result.status)
    setTapAvgMs(result.averageIntervalMs)
    setTapValidIntervals(result.filteredIntervals.length)
    setTapDiscarded(result.discardedCount)
    setTapClamped(result.wasClamped)
    if (result.bpm !== null) {
      applyBpm(result.bpm)
    }

    setTapPulse(true)
    if (tapPulseTimerRef.current !== null) {
      window.clearTimeout(tapPulseTimerRef.current)
    }
    tapPulseTimerRef.current = window.setTimeout(() => {
      setTapPulse(false)
      tapPulseTimerRef.current = null
    }, 120)
  }, [applyBpm])

  const handleClearTap = useCallback(() => {
    setTapTimestamps([])
    setTapStatus('empty')
    setTapAvgMs(null)
    setTapValidIntervals(0)
    setTapDiscarded(0)
    setTapClamped(false)
  }, [])

  const handleResetAll = useCallback(() => {
    stopPlayback()
    applyBpm(DEFAULT_BPM)
    setTimeSignature(DEFAULT_TIME_SIGNATURE)
    setAccents(getDefaultAccentPattern(DEFAULT_TIME_SIGNATURE))
    setSoundProfile(DEFAULT_SOUND_PROFILE)
    setVolume(0.8)
    setMuted(false)
    setMeasureCount(1)
    handleClearTap()
  }, [applyBpm, handleClearTap, stopPlayback])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        handleTogglePlay()
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        handleTap()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        applyBpm(stepBpm(bpmRef.current, e.shiftKey ? 5 : 1))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        applyBpm(stepBpm(bpmRef.current, e.shiftKey ? -5 : -1))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [applyBpm, handleTap, handleTogglePlay])

  // Cleanup all timers and AudioContext on unmount
  useEffect(() => {
    return () => {
      isPlayingRef.current = false
      if (schedulerTimerRef.current !== null) {
        window.clearInterval(schedulerTimerRef.current)
        schedulerTimerRef.current = null
      }
      if (tapPulseTimerRef.current !== null) {
        window.clearTimeout(tapPulseTimerRef.current)
        tapPulseTimerRef.current = null
      }
      clearVisualTimers()
      closeAudioContext()
    }
  }, [clearVisualTimers, closeAudioContext])

  const getBeatDotClasses = (accent: BeatAccent, isActive: boolean): string => {
    const base =
      'relative flex flex-col items-center justify-center rounded-2xl border-2 transition-all duration-100 select-none focus:outline-none focus:ring-2 focus:ring-brand-500/50'
    const size = currentTsDef.beats > 8 ? 'h-14 min-w-[2.5rem] px-1' : 'h-20 min-w-[3.25rem] px-2'

    if (accent === 'mute') {
      return `${base} ${size} ${
        isActive
          ? 'scale-105 border-gray-400 dark:border-gray-500 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
          : 'border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 text-gray-400 dark:text-gray-600'
      }`
    }
    if (accent === 'accent') {
      return `${base} ${size} ${
        isActive
          ? 'scale-110 border-amber-500 bg-amber-500 text-white shadow-lg shadow-amber-500/35'
          : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:border-amber-400'
      }`
    }
    if (accent === 'secondary') {
      return `${base} ${size} ${
        isActive
          ? 'scale-105 border-brand-500 bg-brand-500 text-white shadow-lg shadow-brand-500/30'
          : 'border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 hover:border-brand-400'
      }`
    }
    return `${base} ${size} ${
      isActive
        ? 'scale-105 border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
    }`
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {!audioSupported && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            {copy.audioUnsupported}
          </div>
        )}

        {/* Main Metronome Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-7 shadow-sm">
          {/* Top Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
              <Music className="w-3.5 h-3.5 text-brand-500" />
              <span>{currentTsDef.id}</span>
              <span className="text-gray-400">·</span>
              <span className="tabular-nums">
                {copy.measure} {measureCount}
              </span>
              <span className="text-gray-400">·</span>
              <span className="tabular-nums">
                {copy.beat} {activeBeat !== null ? activeBeat + 1 : 0}/{currentTsDef.beats}
              </span>
            </div>

            {currentMarking && (
              <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/40 px-3 py-1 text-xs font-medium text-brand-700 dark:text-brand-300">
                <span className="font-semibold">{currentMarking.label}</span>
                <span className="text-brand-400">·</span>
                <span>{getMarkingDesc(currentMarking, language)}</span>
              </div>
            )}
          </div>

          {/* Giant BPM Display */}
          <div className="flex flex-col items-center text-center my-4">
            <div className="flex items-baseline gap-3">
              <span className="text-7xl sm:text-8xl font-bold tracking-tight tabular-nums text-gray-900 dark:text-white leading-none">
                {bpm}
              </span>
              <span className="text-xl font-semibold text-gray-400 dark:text-gray-500">
                {copy.bpmLabel}
              </span>
            </div>
            <div className="mt-2 text-sm text-gray-500 dark:text-gray-400 tabular-nums">
              {Number.isInteger(msPerBeat) ? msPerBeat : msPerBeat.toFixed(1)} {copy.msPerBeat}
            </div>
          </div>

          {/* Beat Visual Indicator Strip */}
          <div className="mt-6 mb-2">
            <div
              className={`grid gap-2.5 justify-center ${
                currentTsDef.beats <= 4
                  ? 'grid-cols-2 sm:grid-cols-4 max-w-md mx-auto'
                  : currentTsDef.beats <= 6
                    ? 'grid-cols-3 sm:grid-cols-6 max-w-2xl mx-auto'
                    : currentTsDef.beats === 7
                      ? 'grid-cols-4 sm:grid-cols-7 max-w-3xl mx-auto'
                      : 'grid-cols-4 sm:grid-cols-6 md:grid-cols-12'
              }`}
            >
              {accents.map((accent, idx) => {
                const isActive = activeBeat === idx
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleBeatAccentClick(idx)}
                    className={getBeatDotClasses(accent, isActive)}
                    title={`${copy.beat} ${idx + 1}: ${copy.accentLabels[accent]}`}
                    aria-label={`${copy.beat} ${idx + 1}: ${copy.accentLabels[accent]}`}
                  >
                    <span className="text-lg font-bold tabular-nums leading-none">
                      {idx + 1}
                    </span>
                    <span className="mt-1 text-[10px] font-medium opacity-80 leading-none">
                      {copy.accentLabels[accent]}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
              {copy.accentPatternHint}
            </p>
          </div>

          {/* Slider & Stepper Controls */}
          <div className="mt-6 flex flex-col gap-4 max-w-2xl mx-auto">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => applyBpm(stepBpm(bpm, -5))}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-semibold tabular-nums text-gray-700 dark:text-gray-200 transition-colors"
                aria-label="-5 BPM"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => applyBpm(stepBpm(bpm, -1))}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors"
                aria-label="-1 BPM"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="range"
                min={MIN_BPM}
                max={MAX_BPM}
                step={1}
                value={bpm}
                onChange={e => applyBpm(Number(e.target.value))}
                className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                aria-label={copy.bpmLabel}
              />

              <button
                type="button"
                onClick={() => applyBpm(stepBpm(bpm, 1))}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-colors"
                aria-label="+1 BPM"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => applyBpm(stepBpm(bpm, 5))}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-semibold tabular-nums text-gray-700 dark:text-gray-200 transition-colors"
                aria-label="+5 BPM"
              >
                +5
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span className="tabular-nums">{MIN_BPM} BPM</span>
              <div className="flex items-center gap-2">
                <label htmlFor="metronome-bpm-input" className="text-gray-600 dark:text-gray-300">
                  {copy.bpmInputLabel}:
                </label>
                <input
                  id="metronome-bpm-input"
                  type="text"
                  inputMode="numeric"
                  value={bpmInput}
                  onChange={e => handleBpmInputChange(e.target.value)}
                  onBlur={handleBpmInputBlur}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleBpmInputBlur()
                  }}
                  className="w-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1 text-center text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <span className="tabular-nums">{MAX_BPM} BPM</span>
            </div>

            {bpmError && (
              <p className="text-center text-xs text-amber-600 dark:text-amber-400">
                {bpmError === 'empty'
                  ? copy.bpmErrEmpty
                  : bpmError === 'not_a_number'
                    ? copy.bpmErrInvalid
                    : copy.bpmErrRange}
              </p>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold transition-all shadow-sm ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/25'
                  : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-600/25'
              }`}
            >
              {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              {isPlaying ? copy.stop : copy.play}
            </button>

            <button
              type="button"
              onClick={handleTap}
              className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-all ${
                tapPulse
                  ? 'scale-95 border-brand-500 bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-200'
                  : 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100'
              }`}
            >
              <Hand className="w-4 h-4" />
              {copy.tapTempo}
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {copy.reset}
            </button>
          </div>

          <p className="mt-4 text-center text-xs text-gray-400 dark:text-gray-500">
            {copy.shortcutsHint}
          </p>
        </section>

        {/* Quick Controls Grid: Time Signature + Sound + Tap Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Time Signature */}
          <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.timeSignature}
              </h2>
              <button
                type="button"
                onClick={handleResetAccents}
                className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
              >
                {copy.resetAccents}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {TIME_SIGNATURES.map(ts => {
                const selected = ts.id === timeSignature
                return (
                  <button
                    key={ts.id}
                    type="button"
                    onClick={() => handleTimeSignatureChange(ts.id)}
                    className={`rounded-xl border px-3 py-2.5 text-center transition-all ${
                      selected
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                    title={getTimeSignatureDesc(ts, language)}
                  >
                    <div className="text-sm tabular-nums">{ts.id}</div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                      {getTimeSignatureDesc(ts, language)}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Sound & Volume */}
          <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {copy.soundSection}
              </h2>
              <button
                type="button"
                onClick={handleTestSound}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {copy.testSound}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {SOUND_PROFILE_ORDER.map(profileId => {
                const selected = soundProfile === profileId
                return (
                  <button
                    key={profileId}
                    type="button"
                    onClick={() => setSoundProfile(profileId)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                      selected
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {copy.soundProfiles[profileId]}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMuted(v => !v)}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
                aria-label={muted ? copy.unmute : copy.mute}
                title={muted ? copy.unmute : copy.mute}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-500" />
                )}
              </button>
              <span className="text-xs text-gray-500 dark:text-gray-400 w-10">
                {copy.volume}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={e => {
                  const v = Number(e.target.value)
                  setVolume(v)
                  if (v > 0 && muted) setMuted(false)
                }}
                className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                aria-label={copy.volume}
              />
              <span className="text-xs font-medium tabular-nums text-gray-600 dark:text-gray-300 w-9 text-right">
                {Math.round((muted ? 0 : volume) * 100)}%
              </span>
            </div>
          </section>
        </div>

        {/* Tap Tempo Status Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {copy.tapTitle}
            </h2>
            {tapTimestamps.length > 0 && (
              <button
                type="button"
                onClick={handleClearTap}
                className="text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                {copy.tapClear}
              </button>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{copy.tapHint}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-lg bg-gray-100 dark:bg-gray-800 px-3 py-1.5 text-gray-700 dark:text-gray-300">
              {copy.tapStatus[tapStatus]}
            </span>
            <span className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 tabular-nums text-gray-600 dark:text-gray-300">
              {copy.tapSamples}: <strong>{tapValidIntervals}</strong>
            </span>
            <span className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 tabular-nums text-gray-600 dark:text-gray-300">
              {copy.tapAvgInterval}:{' '}
              <strong>{tapAvgMs !== null ? `${Math.round(tapAvgMs)} ms` : '—'}</strong>
            </span>
            <span className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 tabular-nums text-gray-600 dark:text-gray-300">
              {copy.tapDiscarded}: <strong>{tapDiscarded}</strong>
            </span>
          </div>
          {tapClamped && (
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">{copy.tapClamped}</p>
          )}
        </section>

        {/* Quick BPM Presets */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
            {copy.presetsTitle}
          </h2>
          <div className="flex flex-wrap gap-2">
            {QUICK_BPM_PRESETS.map(preset => {
              const active = bpm === preset.bpm
              const label =
                language === 'en-US'
                  ? preset.labelEn
                  : language === 'ja-JP'
                    ? preset.labelJa
                    : preset.labelZh
              return (
                <button
                  key={preset.bpm}
                  type="button"
                  onClick={() => applyBpm(preset.bpm)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium tabular-nums transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-600 text-white'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </section>

        {/* Tempo Markings Reference Table */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
            {copy.markingsTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-4 font-medium">{copy.markingColTerm}</th>
                  <th className="py-2 pr-4 font-medium">{copy.markingColRange}</th>
                  <th className="py-2 font-medium">{copy.markingColFeel}</th>
                </tr>
              </thead>
              <tbody>
                {TEMPO_MARKINGS.map(marking => {
                  const isCurrent = currentMarking?.id === marking.id
                  return (
                    <tr
                      key={marking.id}
                      onClick={() => applyBpm(marking.presetBpm)}
                      className={`border-b last:border-0 border-gray-100 dark:border-gray-800/70 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-brand-50/80 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <td className="py-2.5 pr-4 font-semibold">{marking.label}</td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {marking.minBpm}–{marking.maxBpm} BPM
                      </td>
                      <td className="py-2.5">{getMarkingDesc(marking, language)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
