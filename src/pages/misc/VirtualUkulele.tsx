import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_CAPO,
  DEFAULT_FRET_COUNT,
  DEFAULT_STRUM_SPREAD_MS,
  DEFAULT_VOLUME,
  MAX_CAPO,
  MAX_STRUM_SPREAD_MS,
  MIN_CAPO,
  MIN_STRUM_SPREAD_MS,
  STRING_COUNT,
  UKULELE_CHORDS,
  UKULELE_TONES,
  type ChordCategory,
  type FretLabelMode,
  type StrumDirection,
  type UkuleleChordDef,
  type UkuleleChordId,
  type UkuleleToneId,
  type UkuleleTuningId,
  applyChordFretting,
  buildFretboard,
  buildKeyboardBinding,
  buildStrumSchedule,
  clampCapo,
  clampStrumSpreadMs,
  clampVolume,
  createOpenFretting,
  detectChordName,
  formatFrequency,
  generateUkuleleSamples,
  getChordById,
  getFretFrequency,
  getFretMidi,
  getTuningStrings,
  midiToNoteName,
  midiToSolfege,
  toggleFretPosition,
  toggleStringMute,
} from '../../lib/virtualUkulele'
import {
  ArrowDown,
  ArrowUp,
  Minus,
  Music,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  tuningLabel: string
  tunings: Record<UkuleleTuningId, string>
  toneLabel: string
  tones: Record<UkuleleToneId, string>
  capoLabel: string
  capoNone: string
  fretRangeLabel: string
  fretsSuffix: string
  labelsTitle: string
  labelModes: Record<FretLabelMode, string>
  volumeLabel: string
  mute: string
  unmute: string
  panicBtn: string
  strumSpeedLabel: string
  msUnit: string
  strumDown: string
  strumUp: string
  arpeggio: string
  openStrings: string
  muteAll: string
  autoStrum: string
  currentChordLabel: string
  customShape: string
  openShape: string
  nowPlaying: string
  noActiveNote: string
  stringPrefix: string
  stringSuffix: string
  fretLabel: string
  openLabel: string
  mutedLabel: string
  fretboardHint: string
  scrollHint: string
  strumPadTitle: string
  strumPadHint: string
  chordsTitle: string
  chordFilterAll: string
  chordCategories: Record<ChordCategory, string>
  recentTitle: string
  recentEmpty: string
  clearRecent: string
  shortcutTitle: string
  shortcutStrings: string
  shortcutChords: string
  shortcutStrum: string
  shortcutMute: string
  audioUnsupported: string
  notesLabel: string
  barreLabel: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成尤克里里音色，无外部音频加载、无网络请求、不写入 localStorage（仅本页内存运行）',
    tuningLabel: '调弦',
    tunings: {
      'high-g': '高 G (G4-C4-E4-A4)',
      'low-g': '低 G (G3-C4-E4-A4)',
    },
    toneLabel: '音色',
    tones: {
      soprano: '经典高音',
      concert: '温暖中音',
      tenor: '明亮次中音',
      mellow: '柔和尼龙',
    },
    capoLabel: '变调夹',
    capoNone: '无',
    fretRangeLabel: '品数',
    fretsSuffix: '品',
    labelsTitle: '指板标注',
    labelModes: {
      note: '音名',
      solfege: '唱名',
      fret: '品格',
      none: '隐藏',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    panicBtn: '止音',
    strumSpeedLabel: '扫弦间隔',
    msUnit: 'ms',
    strumDown: '下扫',
    strumUp: '上扫',
    arpeggio: '分解和弦',
    openStrings: '全部空弦',
    muteAll: '全部制音',
    autoStrum: '选和弦即扫弦',
    currentChordLabel: '当前指型',
    customShape: '自定义指型',
    openShape: '空弦',
    nowPlaying: '当前发声',
    noActiveNote: '点击指板、扫弦区或按 1–4 / Space 开始弹奏',
    stringPrefix: '第',
    stringSuffix: '弦',
    fretLabel: '品',
    openLabel: '空弦',
    mutedLabel: '闷音',
    fretboardHint: '点击品格按压并拨弦（再点同品格松开为空弦）；点击左侧 O/X 可切换该弦闷音。',
    scrollHint: '窄屏可左右滑动指板',
    strumPadTitle: '扫弦区',
    strumPadHint: '按住鼠标或手指在四根琴弦上上下划动即可连贯扫弦',
    chordsTitle: '常用和弦库',
    chordFilterAll: '全部',
    chordCategories: {
      major: '大三和弦',
      minor: '小三和弦',
      seventh: '七和弦',
    },
    recentTitle: '最近拨弦',
    recentEmpty: '暂无记录',
    clearRecent: '清空',
    shortcutTitle: '键盘快捷键',
    shortcutStrings: '1–4：单拨第 4 弦（G）至第 1 弦（A）',
    shortcutChords: 'Q–U / A–L：一键切换常用和弦指型',
    shortcutStrum: 'Space：下扫 · Shift+Space：上扫',
    shortcutMute: 'Esc：立即止音 · 0：恢复全部空弦',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放声音。',
    notesLabel: '组成音',
    barreLabel: '横按',
  },
  'en-US': {
    privacyNote: '100% browser Web Audio ukulele synthesis. No audio downloads, no network requests, zero localStorage persistence (in-memory only).',
    tuningLabel: 'Tuning',
    tunings: {
      'high-g': 'High G (G4-C4-E4-A4)',
      'low-g': 'Low G (G3-C4-E4-A4)',
    },
    toneLabel: 'Tone',
    tones: {
      soprano: 'Classic Soprano',
      concert: 'Warm Concert',
      tenor: 'Bright Tenor',
      mellow: 'Soft Nylon',
    },
    capoLabel: 'Capo',
    capoNone: 'Off',
    fretRangeLabel: 'Frets',
    fretsSuffix: '',
    labelsTitle: 'Labels',
    labelModes: {
      note: 'Note',
      solfege: 'Solfege',
      fret: 'Fret',
      none: 'None',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    panicBtn: 'Stop Sound',
    strumSpeedLabel: 'Strum Spread',
    msUnit: 'ms',
    strumDown: 'Strum Down',
    strumUp: 'Strum Up',
    arpeggio: 'Arpeggio',
    openStrings: 'Open All',
    muteAll: 'Mute All',
    autoStrum: 'Auto-strum chords',
    currentChordLabel: 'Current Shape',
    customShape: 'Custom',
    openShape: 'Open Strings',
    nowPlaying: 'Last Note',
    noActiveNote: 'Click the fretboard, drag across the strum pad, or press 1–4 / Space',
    stringPrefix: 'String ',
    stringSuffix: '',
    fretLabel: 'Fret ',
    openLabel: 'Open',
    mutedLabel: 'Muted',
    fretboardHint: 'Click any fret to press & pluck (click again to release to open). Click O/X on the left to toggle mute.',
    scrollHint: 'Scroll horizontally on narrow screens',
    strumPadTitle: 'Strum Pad',
    strumPadHint: 'Press and drag up or down across the 4 strings to strum',
    chordsTitle: 'Chord Library',
    chordFilterAll: 'All',
    chordCategories: {
      major: 'Major',
      minor: 'Minor',
      seventh: 'Seventh',
    },
    recentTitle: 'Recent Notes',
    recentEmpty: 'No notes yet',
    clearRecent: 'Clear',
    shortcutTitle: 'Keyboard Shortcuts',
    shortcutStrings: '1–4: Pluck string 4 (G) to string 1 (A)',
    shortcutChords: 'Q–U / A–L: Select chord shapes',
    shortcutStrum: 'Space: Strum down · Shift+Space: Strum up',
    shortcutMute: 'Esc: Stop sound · 0: Reset to open strings',
    audioUnsupported: 'Web Audio API is not supported in this browser.',
    notesLabel: 'Notes',
    barreLabel: 'Barre',
  },
  'ja-JP': {
    privacyNote: 'Web Audio API によるブラウザ内リアルタイム合成ウクレレ。外部音源・通信・localStorage 保存なし（メモリ内動作のみ）。',
    tuningLabel: 'チューニング',
    tunings: {
      'high-g': 'High G (G4-C4-E4-A4)',
      'low-g': 'Low G (G3-C4-E4-A4)',
    },
    toneLabel: '音色',
    tones: {
      soprano: 'ソプラノ',
      concert: 'コンサート',
      tenor: 'テナー',
      mellow: 'メロウナイロン',
    },
    capoLabel: 'カポ',
    capoNone: 'なし',
    fretRangeLabel: 'フレット数',
    fretsSuffix: 'F',
    labelsTitle: '指板表示',
    labelModes: {
      note: '音名',
      solfege: '階名',
      fret: 'フレット',
      none: '非表示',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    panicBtn: '消音',
    strumSpeedLabel: 'ストローク間隔',
    msUnit: 'ms',
    strumDown: 'ダウン',
    strumUp: 'アップ',
    arpeggio: 'アルペジオ',
    openStrings: '全開放弦',
    muteAll: '全ミュート',
    autoStrum: 'コード選択で弾く',
    currentChordLabel: '現在のフォーム',
    customShape: 'カスタム',
    openShape: '開放弦',
    nowPlaying: '発音中',
    noActiveNote: '指板やストロークパッドをクリック、または 1–4 / Space で演奏',
    stringPrefix: '',
    stringSuffix: '弦',
    fretLabel: 'F',
    openLabel: '開放',
    mutedLabel: 'ミュート',
    fretboardHint: 'フレットをクリックして押弦＆発音（同じフレットをもう一度押すと開放）。左の O/X でミュート切替。',
    scrollHint: '狭い画面では横にスクロールできます',
    strumPadTitle: 'ストロークパッド',
    strumPadHint: '4本の弦の上をマウスや指で上下になぞってストローク演奏',
    chordsTitle: '基本コード集',
    chordFilterAll: 'すべて',
    chordCategories: {
      major: 'メジャー',
      minor: 'マイナー',
      seventh: 'セブンス',
    },
    recentTitle: '最近の音',
    recentEmpty: 'まだ記録がありません',
    clearRecent: 'クリア',
    shortcutTitle: 'キーボード操作',
    shortcutStrings: '1–4：4弦（G）〜1弦（A）を単音弾き',
    shortcutChords: 'Q–U / A–L：定番コードに切替',
    shortcutStrum: 'Space：ダウン · Shift+Space：アップ',
    shortcutMute: 'Esc：即時消音 · 0：全開放弦に戻す',
    audioUnsupported: 'このブラウザは Web Audio API に対応していません。',
    notesLabel: '構成音',
    barreLabel: 'セーハ',
  },
}

interface RecentNoteEntry {
  id: number
  noteName: string
  stringNumber: number
  fret: number
  frequencyHz: number
}

const MAX_RECENT_NOTES = 10
const MAX_BUFFER_CACHE = 96

function UkuleleChordDiagram({
  chord,
  fretting,
  compact = false,
}: {
  chord: UkuleleChordDef | null
  fretting: readonly (number | null)[]
  compact?: boolean
}) {
  const fretRows = 4
  const positiveFrets = fretting.filter((f): f is number => typeof f === 'number' && f > 0)
  const maxPos = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 0
  const minPos = positiveFrets.length > 0 ? Math.min(...positiveFrets) : 1
  const baseFret = maxPos <= 4 ? 1 : minPos

  const colW = compact ? 15 : 22
  const rowH = compact ? 14 : 20
  const leftPad = compact ? 16 : 24
  const rightPad = compact ? 12 : 18
  const topPad = compact ? 18 : 26
  const bottomPad = compact ? 12 : 16
  const width = leftPad + colW * 3 + rightPad
  const height = topPad + rowH * fretRows + bottomPad

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="select-none shrink-0"
      aria-hidden="true"
    >
      {/* Nut or base fret number */}
      {baseFret === 1 ? (
        <line
          x1={leftPad}
          y1={topPad}
          x2={leftPad + colW * 3}
          y2={topPad}
          className="stroke-gray-800 dark:stroke-gray-100"
          strokeWidth={compact ? 3 : 3.6}
        />
      ) : (
        <text
          x={leftPad - 5}
          y={topPad + rowH * 0.7}
          textAnchor="end"
          fontSize={compact ? 8 : 10}
          className="fill-gray-600 dark:fill-gray-300 font-semibold"
        >
          {baseFret}
        </text>
      )}

      {/* Horizontal frets */}
      {Array.from({ length: fretRows + 1 }).map((_, r) => (
        <line
          key={r}
          x1={leftPad}
          y1={topPad + r * rowH}
          x2={leftPad + colW * 3}
          y2={topPad + r * rowH}
          className="stroke-gray-300 dark:stroke-gray-600"
          strokeWidth={1}
        />
      ))}

      {/* Vertical strings (left=4th G, right=1st A) */}
      {Array.from({ length: STRING_COUNT }).map((_, i) => (
        <line
          key={i}
          x1={leftPad + i * colW}
          y1={topPad}
          x2={leftPad + i * colW}
          y2={topPad + fretRows * rowH}
          className="stroke-gray-400 dark:stroke-gray-500"
          strokeWidth={i === 1 ? 1.8 : i === 2 ? 1.5 : 1.3}
        />
      ))}

      {/* Barre indicator */}
      {chord?.barre && chord.barre.fret >= baseFret && chord.barre.fret < baseFret + fretRows && (
        <rect
          x={leftPad + chord.barre.fromStringIndex * colW - (compact ? 4.5 : 6)}
          y={topPad + (chord.barre.fret - baseFret + 0.5) * rowH - (compact ? 4 : 5.5)}
          width={(chord.barre.toStringIndex - chord.barre.fromStringIndex) * colW + (compact ? 9 : 12)}
          height={compact ? 8 : 11}
          rx={compact ? 4 : 5.5}
          className="fill-teal-500/85 dark:fill-teal-400/90"
        />
      )}

      {/* Open / Mute markers and finger dots */}
      {fretting.map((fret, i) => {
        const cx = leftPad + i * colW
        if (fret === null) {
          return (
            <text
              key={i}
              x={cx}
              y={topPad - (compact ? 5 : 7)}
              textAnchor="middle"
              fontSize={compact ? 9 : 11}
              className="fill-rose-500 dark:fill-rose-400 font-bold"
            >
              ×
            </text>
          )
        }
        if (fret === 0) {
          return (
            <circle
              key={i}
              cx={cx}
              cy={topPad - (compact ? 8 : 10)}
              r={compact ? 3 : 3.8}
              fill="none"
              className="stroke-emerald-600 dark:stroke-emerald-400"
              strokeWidth={1.5}
            />
          )
        }
        const rel = fret - baseFret + 1
        if (rel < 1 || rel > fretRows) return null
        const cy = topPad + (rel - 0.5) * rowH
        const finger = chord?.fingers[i] ?? null
        return (
          <g key={i}>
            <circle
              cx={cx}
              cy={cy}
              r={compact ? 4.8 : 6.4}
              className="fill-teal-600 dark:fill-teal-400"
            />
            {finger !== null && (
              <text
                x={cx}
                y={cy + (compact ? 2.6 : 3.4)}
                textAnchor="middle"
                fontSize={compact ? 7 : 8.8}
                className="fill-white dark:fill-gray-950 font-bold"
              >
                {finger}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export default function VirtualUkulele() {
  const { language } = useI18n()
  const txt = LOCALES[language]

  const [tuning, setTuning] = useState<UkuleleTuningId>('high-g')
  const [tone, setTone] = useState<UkuleleToneId>('soprano')
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)
  const [capo, setCapo] = useState<number>(DEFAULT_CAPO)
  const [fretCount, setFretCount] = useState<12 | 15>(DEFAULT_FRET_COUNT)
  const [labelMode, setLabelMode] = useState<FretLabelMode>('note')
  const [strumSpreadMs, setStrumSpreadMs] = useState<number>(DEFAULT_STRUM_SPREAD_MS)
  const [autoStrum, setAutoStrum] = useState<boolean>(true)
  const [chordFilter, setChordFilter] = useState<'all' | ChordCategory>('all')

  const [fretting, setFretting] = useState<(number | null)[]>(() => applyChordFretting('C') ?? createOpenFretting())
  const [selectedChordId, setSelectedChordId] = useState<UkuleleChordId | null>('C')
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({})
  const [activeNote, setActiveNote] = useState<RecentNoteEntry | null>(null)
  const [recentNotes, setRecentNotes] = useState<RecentNoteEntry[]>([])
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const bodyFilterRef = useRef<BiquadFilterNode | null>(null)
  const lowpassFilterRef = useRef<BiquadFilterNode | null>(null)
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set())
  const bufferCacheRef = useRef<Map<string, AudioBuffer>>(new Map())
  const strumTimersRef = useRef<number[]>([])
  const vibTimersRef = useRef<Map<number, number>>(new Map())
  const noteSeqRef = useRef<number>(1)
  const lastStrumStringRef = useRef<number | null>(null)
  const isStrummingPadRef = useRef<boolean>(false)

  const tuningStrings = useMemo(() => getTuningStrings(tuning), [tuning])
  const fretboard = useMemo(() => buildFretboard(fretCount, capo, 440, tuning), [fretCount, capo, tuning])
  const matchedChordId = useMemo(() => detectChordName(fretting), [fretting])
  const activeChordDef = useMemo(
    () => (matchedChordId ? getChordById(matchedChordId) ?? null : null),
    [matchedChordId]
  )
  const keyboardBinding = useMemo(() => buildKeyboardBinding(), [])

  const filteredChords = useMemo(
    () => (chordFilter === 'all' ? UKULELE_CHORDS : UKULELE_CHORDS.filter(c => c.category === chordFilter)),
    [chordFilter]
  )

  const currentPitchSummary = useMemo(() => {
    const names: string[] = []
    for (let i = 0; i < STRING_COUNT; i += 1) {
      const f = fretting[i]
      if (f === null) continue
      const midi = getFretMidi(i, f, capo, tuning)
      const label = midi === null ? null : midiToNoteName(midi)
      if (label && !names.includes(label)) names.push(label)
    }
    return names.join(' · ')
  }, [fretting, capo, tuning])

  // Visual top-to-bottom order matching standard ukulele tab: String 1 (A4) on top -> String 4 (G4/G3) on bottom
  const displayStringOrder = useMemo(() => [3, 2, 1, 0], [])

  const ensureAudioGraph = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      const ctx = new AudioCtor()
      const masterGain = ctx.createGain()
      const bodyFilter = ctx.createBiquadFilter()
      const lowpassFilter = ctx.createBiquadFilter()
      const compressor = ctx.createDynamicsCompressor()

      bodyFilter.type = 'peaking'
      bodyFilter.Q.value = 1.6
      lowpassFilter.type = 'lowpass'
      lowpassFilter.Q.value = 0.7

      compressor.threshold.value = -12
      compressor.knee.value = 16
      compressor.ratio.value = 4
      compressor.attack.value = 0.004
      compressor.release.value = 0.12

      bodyFilter.connect(lowpassFilter)
      lowpassFilter.connect(compressor)
      compressor.connect(masterGain)
      masterGain.connect(ctx.destination)

      const cfg = UKULELE_TONES[tone]
      bodyFilter.frequency.value = cfg.bodyFreqHz
      bodyFilter.gain.value = cfg.bodyGainDb
      lowpassFilter.frequency.value = cfg.filterCutoffHz
      masterGain.gain.value = muted ? 0 : clampVolume(volume) * cfg.masterGain

      audioCtxRef.current = ctx
      masterGainRef.current = masterGain
      bodyFilterRef.current = bodyFilter
      lowpassFilterRef.current = lowpassFilter
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }, [tone, volume, muted])

  useEffect(() => {
    const ctx = audioCtxRef.current
    if (!ctx) return
    const cfg = UKULELE_TONES[tone]
    const now = ctx.currentTime
    if (bodyFilterRef.current) {
      bodyFilterRef.current.frequency.setTargetAtTime(cfg.bodyFreqHz, now, 0.02)
      bodyFilterRef.current.gain.setTargetAtTime(cfg.bodyGainDb, now, 0.02)
    }
    if (lowpassFilterRef.current) {
      lowpassFilterRef.current.frequency.setTargetAtTime(cfg.filterCutoffHz, now, 0.02)
    }
    if (masterGainRef.current) {
      const target = muted ? 0 : clampVolume(volume) * cfg.masterGain
      masterGainRef.current.gain.setTargetAtTime(target, now, 0.015)
    }
  }, [tone, volume, muted])

  const getOrCreateBuffer = useCallback(
    (ctx: AudioContext, frequencyHz: number, toneId: UkuleleToneId): AudioBuffer | null => {
      const cfg = UKULELE_TONES[toneId]
      const key = `${toneId}|${ctx.sampleRate}|${frequencyHz.toFixed(2)}`
      const cached = bufferCacheRef.current.get(key)
      if (cached) return cached

      const samples = generateUkuleleSamples(
        ctx.sampleRate,
        frequencyHz,
        cfg.durationSec,
        cfg,
        2026 + Math.round(frequencyHz * 10)
      )
      if (samples.length === 0) return null

      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
      buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)

      if (bufferCacheRef.current.size >= MAX_BUFFER_CACHE) {
        const oldestKey = bufferCacheRef.current.keys().next().value
        if (oldestKey !== undefined) bufferCacheRef.current.delete(oldestKey)
      }
      bufferCacheRef.current.set(key, buffer)
      return buffer
    },
    []
  )

  const triggerVibration = useCallback((stringIndex: number) => {
    setVibratingStrings(prev => ({ ...prev, [stringIndex]: (prev[stringIndex] ?? 0) + 1 }))
    const existingTimer = vibTimersRef.current.get(stringIndex)
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer)
    }
    const timer = window.setTimeout(() => {
      setVibratingStrings(prev => {
        if (!(stringIndex in prev)) return prev
        const next = { ...prev }
        delete next[stringIndex]
        return next
      })
      vibTimersRef.current.delete(stringIndex)
    }, 480)
    vibTimersRef.current.set(stringIndex, timer)
  }, [])

  const pushRecentNote = useCallback(
    (stringIndex: number, fret: number, midi: number, frequencyHz: number) => {
      const entry: RecentNoteEntry = {
        id: noteSeqRef.current++,
        noteName: midiToNoteName(midi) ?? '—',
        stringNumber: tuningStrings[stringIndex]?.stringNumber ?? stringIndex + 1,
        fret,
        frequencyHz,
      }
      setActiveNote(entry)
      setRecentNotes(prev => [entry, ...prev].slice(0, MAX_RECENT_NOTES))
    },
    [tuningStrings]
  )

  const pluckString = useCallback(
    (stringIndex: number, fretOverride?: number, velocity: number = 0.9) => {
      const targetFret = fretOverride !== undefined ? fretOverride : fretting[stringIndex]
      if (targetFret === null || targetFret === undefined) return
      const midi = getFretMidi(stringIndex, targetFret, capo, tuning)
      const freq = getFretFrequency(stringIndex, targetFret, capo, 440, tuning)
      if (midi === null || freq === null) return

      triggerVibration(stringIndex)
      pushRecentNote(stringIndex, targetFret, midi, freq)

      const ctx = ensureAudioGraph()
      const dest = bodyFilterRef.current
      if (!ctx || !dest) return
      const buffer = getOrCreateBuffer(ctx, freq, tone)
      if (!buffer) return

      const source = ctx.createBufferSource()
      const noteGain = ctx.createGain()
      source.buffer = buffer
      noteGain.gain.value = Math.max(0.15, Math.min(1, velocity))
      source.connect(noteGain)
      noteGain.connect(dest)

      activeSourcesRef.current.add(source)
      source.onended = () => {
        activeSourcesRef.current.delete(source)
        noteGain.disconnect()
      }
      source.start()
    },
    [fretting, capo, tuning, tone, ensureAudioGraph, getOrCreateBuffer, triggerVibration, pushRecentNote]
  )

  const clearStrumTimers = useCallback(() => {
    for (const id of strumTimersRef.current) {
      window.clearTimeout(id)
    }
    strumTimersRef.current = []
  }, [])

  const stopAllSound = useCallback(() => {
    clearStrumTimers()
    for (const source of activeSourcesRef.current) {
      try {
        source.stop()
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear()
    for (const timer of vibTimersRef.current.values()) {
      window.clearTimeout(timer)
    }
    vibTimersRef.current.clear()
    setVibratingStrings({})
  }, [clearStrumTimers])

  useEffect(() => {
    return () => {
      clearStrumTimers()
      for (const timer of vibTimersRef.current.values()) {
        window.clearTimeout(timer)
      }
      vibTimersRef.current.clear()
      for (const source of activeSourcesRef.current) {
        try {
          source.stop()
        } catch {
          // ignore
        }
      }
      activeSourcesRef.current.clear()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
      bufferCacheRef.current.clear()
    }
  }, [clearStrumTimers])

  const performStrum = useCallback(
    (direction: StrumDirection, frettingOverride?: readonly (number | null)[], spreadOverride?: number) => {
      clearStrumTimers()
      const shape = frettingOverride ?? fretting
      const spread = clampStrumSpreadMs(spreadOverride ?? strumSpreadMs)
      const events = buildStrumSchedule(shape, {
        direction,
        startTimeMs: 0,
        spreadMs: spread,
        capo,
        tuning,
      })
      if (events.length === 0) return

      ensureAudioGraph()
      for (const ev of events) {
        if (ev.timeMs === 0) {
          pluckString(ev.stringIndex, ev.fret, ev.velocity)
        } else {
          const timerId = window.setTimeout(() => {
            pluckString(ev.stringIndex, ev.fret, ev.velocity)
          }, ev.timeMs)
          strumTimersRef.current.push(timerId)
        }
      }
    },
    [fretting, strumSpreadMs, capo, tuning, clearStrumTimers, ensureAudioGraph, pluckString]
  )

  const handleSelectChord = useCallback(
    (chordId: UkuleleChordId) => {
      const nextFretting = applyChordFretting(chordId)
      if (!nextFretting) return
      setFretting(nextFretting)
      setSelectedChordId(chordId)
      if (autoStrum) {
        performStrum('down', nextFretting)
      }
    },
    [autoStrum, performStrum]
  )

  const handleFretCellClick = useCallback(
    (stringIndex: number, fret: number) => {
      const nextFretting = toggleFretPosition(fretting, stringIndex, fret)
      setFretting(nextFretting)
      setSelectedChordId(detectChordName(nextFretting))
      const newVal = nextFretting[stringIndex]
      if (newVal !== null) {
        pluckString(stringIndex, newVal, 0.92)
      }
    },
    [fretting, pluckString]
  )

  const handleMuteToggle = useCallback(
    (stringIndex: number) => {
      const next = toggleStringMute(fretting, stringIndex)
      setFretting(next)
      setSelectedChordId(detectChordName(next))
    },
    [fretting]
  )

  const handleOpenAll = useCallback(() => {
    const next = createOpenFretting()
    setFretting(next)
    setSelectedChordId(null)
  }, [])

  const handleMuteAll = useCallback(() => {
    stopAllSound()
    setFretting([null, null, null, null])
    setSelectedChordId(null)
  }, [stopAllSound])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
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
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.code === 'Escape') {
        stopAllSound()
        return
      }
      if (e.code === 'Digit0') {
        e.preventDefault()
        handleOpenAll()
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        performStrum(e.shiftKey ? 'up' : 'down')
        return
      }
      const stringIdx = keyboardBinding.stringMap[e.code]
      if (stringIdx !== undefined) {
        e.preventDefault()
        pluckString(stringIdx)
        return
      }
      const chordId = keyboardBinding.chordMap[e.code]
      if (chordId) {
        e.preventDefault()
        handleSelectChord(chordId)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [keyboardBinding, pluckString, handleSelectChord, handleOpenAll, performStrum, stopAllSound])

  // Strum pad pointer sweep handler
  const handleStrumPadPointer = useCallback(
    (clientY: number, currentTarget: HTMLDivElement) => {
      const rect = currentTarget.getBoundingClientRect()
      if (rect.height <= 0) return
      const relY = Math.max(0, Math.min(rect.height - 1, clientY - rect.top))
      const row = Math.floor((relY / rect.height) * STRING_COUNT)
      const stringIdx = displayStringOrder[Math.max(0, Math.min(STRING_COUNT - 1, row))]
      if (stringIdx !== lastStrumStringRef.current) {
        lastStrumStringRef.current = stringIdx
        pluckString(stringIdx, undefined, 0.88)
      }
    },
    [displayStringOrder, pluckString]
  )

  const formatCellLabel = (cell: { noteName: string; pitchClass: string; solfege: string; fret: number }) => {
    switch (labelMode) {
      case 'note':
        return cell.pitchClass
      case 'solfege':
        return cell.solfege
      case 'fret':
        return String(cell.fret)
      case 'none':
        return ''
    }
  }

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy / zero-persistence notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            {txt.privacyNote}
          </span>
          {!audioSupported && (
            <span className="font-medium text-rose-600 dark:text-rose-400">{txt.audioUnsupported}</span>
          )}
        </div>

        {/* Control bar */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            {/* Tuning */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.tuningLabel}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                {(['high-g', 'low-g'] as UkuleleTuningId[]).map(tId => (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => setTuning(tId)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      tuning === tId
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {txt.tunings[tId]}
                  </button>
                ))}
              </div>
            </div>

            {/* Tone selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.toneLabel}</span>
              <div className="inline-flex flex-wrap rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                {(['soprano', 'concert', 'tenor', 'mellow'] as UkuleleToneId[]).map(toneId => (
                  <button
                    key={toneId}
                    type="button"
                    onClick={() => setTone(toneId)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      tone === toneId
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {txt.tones[toneId]}
                  </button>
                ))}
              </div>
            </div>

            {/* Capo */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.capoLabel}</span>
              <button
                type="button"
                aria-label="Capo down"
                onClick={() => setCapo(c => clampCapo(c - 1))}
                disabled={capo <= MIN_CAPO}
                className="p-1 rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-xs font-mono font-semibold text-gray-900 dark:text-gray-100">
                {capo === 0 ? txt.capoNone : `+${capo}`}
              </span>
              <button
                type="button"
                aria-label="Capo up"
                onClick={() => setCapo(c => clampCapo(c + 1))}
                disabled={capo >= MAX_CAPO}
                className="p-1 rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Fret count */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.fretRangeLabel}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                {([12, 15] as const).map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setFretCount(cnt)}
                    className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition ${
                      fretCount === cnt
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {cnt}{txt.fretsSuffix}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 dark:border-gray-800 pt-3">
            {/* Label mode */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.labelsTitle}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                {(['note', 'solfege', 'fret', 'none'] as FretLabelMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition ${
                      labelMode === mode
                        ? 'bg-teal-600 text-white'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {txt.labelModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume + Mute + Stop */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <span>{txt.volumeLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={muted ? 0 : volume}
                  onChange={e => {
                    const v = clampVolume(Number(e.target.value))
                    setVolume(v)
                    if (v > 0 && muted) setMuted(false)
                  }}
                  className="w-24 accent-teal-600"
                />
                <span className="w-9 text-right font-mono tabular-nums">
                  {Math.round((muted ? 0 : volume) * 100)}%
                </span>
              </label>

              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-teal-600" />}
                {muted ? txt.unmute : txt.mute}
              </button>

              <button
                type="button"
                onClick={stopAllSound}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50"
              >
                <Square className="w-3 h-3 fill-current" />
                {txt.panicBtn}
              </button>
            </div>
          </div>
        </div>

        {/* Status + Current Chord + Strum actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Active Chord Card */}
          <div className="lg:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex items-center gap-4">
            <UkuleleChordDiagram chord={activeChordDef} fretting={fretting} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {txt.currentChordLabel}
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl font-bold text-teal-700 dark:text-teal-300 font-mono">
                  {activeChordDef
                    ? activeChordDef.name
                    : fretting.every(f => f === 0)
                      ? txt.openShape
                      : selectedChordId
                        ? selectedChordId
                        : txt.customShape}
                </span>
                {activeChordDef?.barre && (
                  <span className="rounded-full bg-teal-100 dark:bg-teal-900/50 px-2 py-0.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
                    {txt.barreLabel} {activeChordDef.barre.fret}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-300 font-mono">
                {txt.notesLabel}: {currentPitchSummary || '—'}
              </div>
              <div className="pt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                {activeNote ? (
                  <span className="font-mono text-gray-800 dark:text-gray-100 truncate">
                    {activeNote.noteName} · {txt.stringPrefix}{activeNote.stringNumber}{txt.stringSuffix}{' '}
                    {activeNote.fret === 0 ? txt.openLabel : `${txt.fretLabel}${activeNote.fret}`} ·{' '}
                    {formatFrequency(activeNote.frequencyHz)}
                  </span>
                ) : (
                  <span className="truncate">{txt.noActiveNote}</span>
                )}
              </div>
            </div>
          </div>

          {/* Strum Controls + Interactive Strum Pad */}
          <div className="lg:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col sm:flex-row gap-4">
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => performStrum('down')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition"
                >
                  <ArrowDown className="w-4 h-4" />
                  {txt.strumDown}
                </button>
                <button
                  type="button"
                  onClick={() => performStrum('up')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition"
                >
                  <ArrowUp className="w-4 h-4" />
                  {txt.strumUp}
                </button>
                <button
                  type="button"
                  onClick={() => performStrum('down', undefined, 130)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-800 dark:text-gray-100 transition"
                >
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  {txt.arpeggio}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                <label className="flex items-center gap-2">
                  <span>{txt.strumSpeedLabel}</span>
                  <input
                    type="range"
                    min={MIN_STRUM_SPREAD_MS}
                    max={MAX_STRUM_SPREAD_MS}
                    value={strumSpreadMs}
                    onChange={e => setStrumSpreadMs(clampStrumSpreadMs(Number(e.target.value)))}
                    className="w-24 accent-amber-600"
                  />
                  <span className="w-12 font-mono tabular-nums">{strumSpreadMs}{txt.msUnit}</span>
                </label>

                <button
                  type="button"
                  onClick={handleOpenAll}
                  className="inline-flex items-center gap-1 rounded border border-gray-200 dark:border-gray-700 px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <RotateCcw className="w-3 h-3" />
                  {txt.openStrings}
                </button>
                <button
                  type="button"
                  onClick={handleMuteAll}
                  className="inline-flex items-center gap-1 rounded border border-gray-200 dark:border-gray-700 px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  {txt.muteAll}
                </button>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoStrum}
                    onChange={e => setAutoStrum(e.target.checked)}
                    className="rounded border-gray-300 accent-teal-600"
                  />
                  <span>{txt.autoStrum}</span>
                </label>
              </div>
            </div>

            {/* Interactive drag strum pad */}
            <div className="sm:w-48 shrink-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">{txt.strumPadTitle}</span>
              </div>
              <div
                role="application"
                aria-label={txt.strumPadTitle}
                onPointerDown={e => {
                  isStrummingPadRef.current = true
                  lastStrumStringRef.current = null
                  e.currentTarget.setPointerCapture(e.pointerId)
                  handleStrumPadPointer(e.clientY, e.currentTarget)
                }}
                onPointerMove={e => {
                  if (!isStrummingPadRef.current) return
                  handleStrumPadPointer(e.clientY, e.currentTarget)
                }}
                onPointerUp={() => {
                  isStrummingPadRef.current = false
                  lastStrumStringRef.current = null
                }}
                onPointerCancel={() => {
                  isStrummingPadRef.current = false
                  lastStrumStringRef.current = null
                }}
                className="relative h-24 rounded-xl border border-amber-300/70 dark:border-amber-700/60 bg-gradient-to-b from-amber-50 via-orange-50/70 to-amber-100 dark:from-amber-950/60 dark:via-stone-900 dark:to-amber-950/50 cursor-ns-resize select-none touch-none overflow-hidden flex flex-col justify-evenly px-3 shadow-inner"
              >
                {/* Soundhole ring decoration */}
                <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-20 w-20 rounded-full border-4 border-amber-700/20 dark:border-amber-500/20 bg-stone-900/15 dark:bg-black/45" />
                {displayStringOrder.map(sIdx => {
                  const def = tuningStrings[sIdx]
                  const isMuted = fretting[sIdx] === null
                  const isVib = Boolean(vibratingStrings[sIdx])
                  return (
                    <div key={sIdx} className="relative z-10 flex items-center gap-2">
                      <span className="w-5 text-[10px] font-mono font-bold text-amber-900/70 dark:text-amber-200/70">
                        {def.name}
                      </span>
                      <div
                        className={`flex-1 rounded-full transition-all duration-150 ${
                          isMuted
                            ? 'bg-gray-400/40 dark:bg-gray-600/40'
                            : isVib
                              ? 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.9)] -translate-y-[1px]'
                              : 'bg-gradient-to-r from-amber-200 via-white to-amber-200 dark:from-amber-100/80 dark:via-white dark:to-amber-100/80 shadow-sm'
                        }`}
                        style={{ height: `${Math.max(2, def.gaugePx + (isVib ? 1.2 : 0))}px` }}
                      />
                    </div>
                  )
                })}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">{txt.strumPadHint}</p>
            </div>
          </div>
        </div>

        {/* 4-String Interactive Fretboard */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span>{txt.fretboardHint}</span>
            <span className="md:hidden font-medium text-amber-600 dark:text-amber-400">{txt.scrollHint}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div
              className="min-w-[780px] rounded-xl border-2 border-amber-900/40 dark:border-amber-800/70 bg-gradient-to-b from-amber-950 via-[#4a2b14] to-amber-950 shadow-lg overflow-hidden"
            >
              {/* Fret numbers header */}
              <div
                className="grid border-b border-amber-800/60 bg-amber-950/90 text-[10px] font-mono text-amber-200/80"
                style={{ gridTemplateColumns: `88px repeat(${fretCount}, minmax(44px, 1fr))` }}
              >
                <div className="flex items-center justify-center py-1.5 border-r border-amber-700/60">
                  {capo > 0 ? `CAPO +${capo}` : 'NUT'}
                </div>
                {Array.from({ length: fretCount }).map((_, idx) => {
                  const f = idx + 1
                  const isSingle = fretboard[0][f]?.isMarkerFret
                  const isDouble = fretboard[0][f]?.isDoubleMarkerFret
                  return (
                    <div
                      key={f}
                      className={`flex items-center justify-center py-1.5 border-r border-amber-800/40 ${
                        isDouble || isSingle ? 'text-amber-100 font-bold' : ''
                      }`}
                    >
                      {f}
                    </div>
                  )
                })}
              </div>

              {/* Strings rows (top = 1st A4, bottom = 4th G4/G3) */}
              <div className="relative">
                {/* Inlay pearl dots behind strings */}
                <div
                  className="pointer-events-none absolute inset-0 grid"
                  style={{ gridTemplateColumns: `88px repeat(${fretCount}, minmax(44px, 1fr))` }}
                >
                  <div />
                  {Array.from({ length: fretCount }).map((_, idx) => {
                    const f = idx + 1
                    const isSingle = fretboard[0][f]?.isMarkerFret
                    const isDouble = fretboard[0][f]?.isDoubleMarkerFret
                    return (
                      <div key={f} className="relative flex flex-col items-center justify-center gap-12">
                        {isSingle && (
                          <span className="h-3 w-3 rounded-full bg-amber-100/35 shadow-inner" />
                        )}
                        {isDouble && (
                          <>
                            <span className="h-3 w-3 rounded-full bg-amber-100/40 shadow-inner" />
                            <span className="h-3 w-3 rounded-full bg-amber-100/40 shadow-inner" />
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>

                {displayStringOrder.map(sIdx => {
                  const strDef = tuningStrings[sIdx]
                  const row = fretboard[sIdx]
                  const pressedFret = fretting[sIdx]
                  const isVib = Boolean(vibratingStrings[sIdx])

                  return (
                    <div
                      key={sIdx}
                      className="relative grid h-12 border-b last:border-b-0 border-amber-900/30"
                      style={{ gridTemplateColumns: `88px repeat(${fretCount}, minmax(44px, 1fr))` }}
                    >
                      {/* Continuous string wire */}
                      <div
                        className={`pointer-events-none absolute left-[88px] right-0 top-1/2 -translate-y-1/2 z-10 transition-all duration-150 ${
                          pressedFret === null
                            ? 'bg-stone-500/40'
                            : isVib
                              ? 'bg-teal-300 shadow-[0_0_10px_rgba(94,234,212,0.95)]'
                              : strDef.wound
                                ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700'
                                : 'bg-gradient-to-b from-white via-amber-50 to-amber-200/80'
                        }`}
                        style={{ height: `${Math.max(1.4, strDef.gaugePx + (isVib ? 1.1 : 0))}px` }}
                      />

                      {/* Open string / Mute nut cell */}
                      <div className="relative z-20 flex items-center justify-between gap-1 px-1.5 bg-[#2c190a] border-r-4 border-amber-100/85">
                        <button
                          type="button"
                          onClick={() => handleMuteToggle(sIdx)}
                          title={pressedFret === null ? txt.openLabel : txt.mutedLabel}
                          className={`h-6 w-6 rounded text-[11px] font-bold flex items-center justify-center transition ${
                            pressedFret === null
                              ? 'bg-rose-500/90 text-white'
                              : pressedFret === 0
                                ? 'bg-emerald-500/90 text-white'
                                : 'bg-amber-900/80 text-amber-200 hover:bg-amber-800'
                          }`}
                        >
                          {pressedFret === null ? '×' : pressedFret === 0 ? 'O' : '•'}
                        </button>
                        <button
                          type="button"
                          onClick={() => pluckString(sIdx)}
                          className="flex-1 h-8 rounded px-1 text-left flex flex-col justify-center leading-tight hover:bg-amber-800/60 transition"
                        >
                          <span className="text-[11px] font-bold text-amber-100 font-mono">
                            {row[0].noteName}
                          </span>
                          <span className="text-[9px] text-amber-300/75 font-mono">
                            #{strDef.stringNumber} [{strDef.keyHint}]
                          </span>
                        </button>
                      </div>

                      {/* Fret cells 1..fretCount */}
                      {row.slice(1).map(cell => {
                        const isPressed = pressedFret === cell.fret
                        const label = formatCellLabel(cell)
                        return (
                          <button
                            key={cell.fret}
                            type="button"
                            onClick={() => handleFretCellClick(sIdx, cell.fret)}
                            aria-label={`${txt.stringPrefix}${strDef.stringNumber}${txt.stringSuffix} ${txt.fretLabel}${cell.fret} ${cell.noteName}`}
                            className="relative z-20 flex items-center justify-center border-r border-amber-200/45 hover:bg-amber-400/15 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-teal-400 transition"
                          >
                            {isPressed ? (
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold font-mono shadow-md transition ${
                                  isVib
                                    ? 'bg-teal-300 text-gray-950 scale-110 ring-2 ring-white'
                                    : 'bg-teal-500 text-white ring-2 ring-teal-200/80'
                                }`}
                              >
                                {label || '●'}
                              </span>
                            ) : (
                              label && (
                                <span className="rounded px-1 py-0.5 text-[10px] font-mono text-amber-100/70 bg-black/25 hover:bg-black/50 hover:text-white transition">
                                  {label}
                                </span>
                              )
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Chord Library */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{txt.chordsTitle}</h2>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
              {(['all', 'major', 'minor', 'seventh'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setChordFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                    chordFilter === cat
                      ? 'bg-teal-600 text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {cat === 'all' ? txt.chordFilterAll : txt.chordCategories[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {filteredChords.map(chord => {
              const isActive = matchedChordId === chord.id
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => handleSelectChord(chord.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 transition ${
                    isActive
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 ring-1 ring-teal-500/40'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 hover:border-teal-300 dark:hover:border-teal-700'
                  }`}
                >
                  <div className="w-full flex items-center justify-between px-0.5">
                    <span className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                      {chord.name}
                    </span>
                    {chord.keyHint && (
                      <kbd className="rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-1 text-[10px] font-mono text-gray-500 dark:text-gray-400">
                        {chord.keyHint}
                      </kbd>
                    )}
                  </div>
                  <UkuleleChordDiagram chord={chord} fretting={chord.frets} compact />
                  <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                    {chord.pitchClasses.join('-')}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Recent Notes & Keyboard Guide */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                {txt.recentTitle}
              </h3>
              {recentNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRecentNotes([])}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  <Trash2 className="w-3 h-3" />
                  {txt.clearRecent}
                </button>
              )}
            </div>
            {recentNotes.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500">{txt.recentEmpty}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recentNotes.map((entry, idx) => (
                  <span
                    key={entry.id}
                    className={`rounded-md px-2 py-1 text-xs font-mono ${
                      idx === 0
                        ? 'bg-teal-600 text-white font-semibold'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {entry.noteName}
                    <span className="opacity-70 ml-1 text-[10px]">
                      S{entry.stringNumber}:{entry.fret}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
            <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-2">
              {txt.shortcutTitle}
            </h3>
            <p>• {txt.shortcutStrings}</p>
            <p>• {txt.shortcutChords}</p>
            <p>• {txt.shortcutStrum}</p>
            <p>• {txt.shortcutMute}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
