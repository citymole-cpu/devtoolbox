import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_CAPO,
  DEFAULT_FRET_COUNT,
  DEFAULT_STRUM_SPREAD_MS,
  DEFAULT_VOLUME,
  GUITAR_CHORDS,
  GUITAR_TONES,
  MAX_CAPO,
  MAX_STRUM_SPREAD_MS,
  MIN_CAPO,
  MIN_STRUM_SPREAD_MS,
  STANDARD_TUNING,
  STRING_COUNT,
  type ChordCategory,
  type FretLabelMode,
  type GuitarChordDef,
  type GuitarChordId,
  type GuitarToneId,
  type StrumDirection,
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
  generatePluckedStringSamples,
  getChordById,
  getFretFrequency,
  getFretMidi,
  midiToNoteName,
  midiToSolfege,
  toggleFretPosition,
  toggleStringMute,
} from '../../lib/virtualGuitar'
import {
  ArrowDown,
  ArrowUp,
  Guitar,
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
  toneLabel: string
  tones: Record<GuitarToneId, string>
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
    privacyNote: '纯前端 Web Audio 实时合成拨弦音色，无外部音频加载、无网络请求、不写入 localStorage（仅本页内存运行）',
    toneLabel: '音色',
    tones: {
      acoustic: '原声钢弦',
      nylon: '尼龙古典',
      clean: '清音电吉他',
      warm: '暖音爵士',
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
    noActiveNote: '点击指板、扫弦区或按 1–6 / Space 开始弹奏',
    stringPrefix: '第',
    stringSuffix: '弦',
    fretLabel: '品',
    openLabel: '空弦',
    mutedLabel: '闷音',
    fretboardHint: '点击品格按压并拨弦（再点同品格松开为空弦）；点击左侧 O/X 可切换该弦闷音。',
    scrollHint: '窄屏可左右滑动指板',
    strumPadTitle: '扫弦区',
    strumPadHint: '按住鼠标或手指在琴弦上上下划动即可连贯扫弦',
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
    shortcutStrings: '1–6：单拨第 6 弦（低 E）至第 1 弦（高 E）',
    shortcutChords: 'Q–Y / A–L：一键切换常用和弦指型',
    shortcutStrum: 'Space：下扫 · Shift+Space：上扫',
    shortcutMute: 'Esc：立即止音 · 0：恢复全部空弦',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放声音。',
    notesLabel: '组成音',
    barreLabel: '横按',
  },
  'en-US': {
    privacyNote: '100% browser Web Audio plucked-string synthesis. No audio downloads, no network requests, zero localStorage persistence (in-memory only).',
    toneLabel: 'Tone',
    tones: {
      acoustic: 'Acoustic Steel',
      nylon: 'Classical Nylon',
      clean: 'Clean Electric',
      warm: 'Warm Jazz',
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
    noActiveNote: 'Click the fretboard, drag across the strum pad, or press 1–6 / Space',
    stringPrefix: 'String ',
    stringSuffix: '',
    fretLabel: 'Fret ',
    openLabel: 'Open',
    mutedLabel: 'Muted',
    fretboardHint: 'Click any fret to press & pluck (click again to release to open). Click O/X on the left to toggle mute.',
    scrollHint: 'Scroll horizontally on narrow screens',
    strumPadTitle: 'Strum Pad',
    strumPadHint: 'Press and drag up or down across the strings to strum',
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
    shortcutStrings: '1–6: Pluck string 6 (low E) to string 1 (high E)',
    shortcutChords: 'Q–Y / A–L: Select chord shapes',
    shortcutStrum: 'Space: Strum down · Shift+Space: Strum up',
    shortcutMute: 'Esc: Stop sound · 0: Reset to open strings',
    audioUnsupported: 'Web Audio API is not supported in this browser.',
    notesLabel: 'Notes',
    barreLabel: 'Barre',
  },
  'ja-JP': {
    privacyNote: 'Web Audio API によるブラウザ内リアルタイム弦合成。外部音源・通信・localStorage 保存なし（メモリ内動作のみ）。',
    toneLabel: '音色',
    tones: {
      acoustic: 'アコースティック',
      nylon: 'クラシックナイロン',
      clean: 'クリーンエレキ',
      warm: 'ウォームジャズ',
    },
    capoLabel: 'カポ',
    capoNone: 'なし',
    fretRangeLabel: 'フレット数',
    fretsSuffix: '',
    labelsTitle: '表示',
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
    autoStrum: 'コード選択で鳴らす',
    currentChordLabel: '現在のフォーム',
    customShape: 'カスタム',
    openShape: '開放弦',
    nowPlaying: '直近の発音',
    noActiveNote: '指板のクリック、ストローク欄のドラッグ、または 1–6 / Space で演奏できます',
    stringPrefix: '第',
    stringSuffix: '弦',
    fretLabel: 'F',
    openLabel: '開放',
    mutedLabel: '消音',
    fretboardHint: 'フレットをクリックすると押弦して発音します（同フレット再クリックで開放）。左端の O/X でミュート切替。',
    scrollHint: '狭い画面では左右にスクロールできます',
    strumPadTitle: 'ストロークパッド',
    strumPadHint: '押したまま上下にドラッグすると連続してストロークできます',
    chordsTitle: '基本コード一覧',
    chordFilterAll: 'すべて',
    chordCategories: {
      major: 'メジャー',
      minor: 'マイナー',
      seventh: 'セブンス',
    },
    recentTitle: '最近弾いた音',
    recentEmpty: '履歴なし',
    clearRecent: 'クリア',
    shortcutTitle: 'キーボード操作',
    shortcutStrings: '1–6：6弦（低音E）〜1弦（高音E）をピッキング',
    shortcutChords: 'Q–Y / A–L：コードフォームを切替',
    shortcutStrum: 'Space：ダウンストローク · Shift+Space：アップストローク',
    shortcutMute: 'Esc：全音停止 · 0：全開放弦にリセット',
    audioUnsupported: 'このブラウザは Web Audio API に対応していないため音を再生できません。',
    notesLabel: '構成音',
    barreLabel: 'バレー',
  },
}

interface RecentNoteEntry {
  id: number
  noteName: string
  stringNumber: number
  fret: number
  frequencyHz: number
}

const MAX_RECENT_NOTES = 12
const MAX_BUFFER_CACHE = 96

function ChordDiagramSvg({
  fretting,
  chord,
  className = '',
}: {
  fretting: readonly (number | null)[]
  chord: GuitarChordDef | null
  className?: string
}) {
  const numericFrets = fretting.filter((f): f is number => typeof f === 'number' && f > 0)
  const maxFret = numericFrets.length > 0 ? Math.max(...numericFrets) : 3
  const minFret = numericFrets.length > 0 ? Math.min(...numericFrets) : 1
  const baseFret = maxFret <= 4 ? 1 : minFret
  const fretRows = 4

  const leftPad = 14
  const topPad = 18
  const colW = 14
  const rowH = 16
  const width = leftPad * 2 + colW * 5
  const height = topPad + rowH * fretRows + 12

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
      {/* Nut or base fret indicator */}
      {baseFret === 1 ? (
        <line
          x1={leftPad - 1}
          y1={topPad}
          x2={leftPad + colW * 5 + 1}
          y2={topPad}
          className="stroke-gray-800 dark:stroke-gray-100"
          strokeWidth={3.2}
        />
      ) : (
        <text
          x={leftPad - 5}
          y={topPad + rowH * 0.7}
          textAnchor="end"
          fontSize={8}
          className="fill-gray-600 dark:fill-gray-300 font-semibold"
        >
          {baseFret}
        </text>
      )}

      {/* Horizontal fret lines */}
      {Array.from({ length: fretRows + 1 }).map((_, r) => (
        <line
          key={r}
          x1={leftPad}
          y1={topPad + r * rowH}
          x2={leftPad + colW * 5}
          y2={topPad + r * rowH}
          className="stroke-gray-300 dark:stroke-gray-600"
          strokeWidth={r === 0 ? 1 : 1}
        />
      ))}

      {/* Vertical strings (left=6th low E, right=1st high E) */}
      {Array.from({ length: STRING_COUNT }).map((_, i) => (
        <line
          key={i}
          x1={leftPad + i * colW}
          y1={topPad}
          x2={leftPad + i * colW}
          y2={topPad + fretRows * rowH}
          className="stroke-gray-400 dark:stroke-gray-500"
          strokeWidth={1.6 - i * 0.14}
        />
      ))}

      {/* Barre indicator */}
      {chord?.barre && chord.barre.fret >= baseFret && chord.barre.fret < baseFret + fretRows && (
        <rect
          x={leftPad + chord.barre.fromStringIndex * colW - 5}
          y={topPad + (chord.barre.fret - baseFret + 0.5) * rowH - 4.5}
          width={(chord.barre.toStringIndex - chord.barre.fromStringIndex) * colW + 10}
          height={9}
          rx={4.5}
          className="fill-amber-500/85 dark:fill-amber-400/90"
        />
      )}

      {/* Open / Mute markers and fretted dots */}
      {fretting.map((fret, i) => {
        const cx = leftPad + i * colW
        if (fret === null) {
          return (
            <text
              key={i}
              x={cx}
              y={topPad - 6}
              textAnchor="middle"
              fontSize={9}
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
              cy={topPad - 9}
              r={3.2}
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
            <circle cx={cx} cy={cy} r={5} className="fill-amber-600 dark:fill-amber-400" />
            {finger !== null && (
              <text
                x={cx}
                y={cy + 2.8}
                textAnchor="middle"
                fontSize={7.2}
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

export default function VirtualGuitar() {
  const { language } = useI18n()
  const txt = LOCALES[language]

  const [tone, setTone] = useState<GuitarToneId>('acoustic')
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)
  const [capo, setCapo] = useState<number>(DEFAULT_CAPO)
  const [fretCount, setFretCount] = useState<12 | 15>(DEFAULT_FRET_COUNT)
  const [labelMode, setLabelMode] = useState<FretLabelMode>('note')
  const [strumSpreadMs, setStrumSpreadMs] = useState<number>(DEFAULT_STRUM_SPREAD_MS)
  const [autoStrum, setAutoStrum] = useState<boolean>(true)
  const [chordFilter, setChordFilter] = useState<'all' | ChordCategory>('all')

  const [fretting, setFretting] = useState<(number | null)[]>(() => applyChordFretting('C') ?? createOpenFretting())
  const [selectedChordId, setSelectedChordId] = useState<GuitarChordId | null>('C')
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

  const fretboard = useMemo(() => buildFretboard(fretCount, capo), [fretCount, capo])
  const matchedChordId = useMemo(() => detectChordName(fretting), [fretting])
  const activeChordDef = useMemo(
    () => (matchedChordId ? getChordById(matchedChordId) ?? null : null),
    [matchedChordId]
  )
  const keyboardBinding = useMemo(() => buildKeyboardBinding(), [])

  const filteredChords = useMemo(
    () => (chordFilter === 'all' ? GUITAR_CHORDS : GUITAR_CHORDS.filter(c => c.category === chordFilter)),
    [chordFilter]
  )

  const currentPitchSummary = useMemo(() => {
    const names: string[] = []
    for (let i = 0; i < STRING_COUNT; i += 1) {
      const f = fretting[i]
      if (f === null) continue
      const midi = getFretMidi(i, f, capo)
      const label = midi === null ? null : midiToNoteName(midi)
      if (label && !names.includes(label)) names.push(label)
    }
    return names.join(' · ')
  }, [fretting, capo])

  // Visual top-to-bottom order: String 1 (high E4) on top -> String 6 (low E2) on bottom
  const displayStringOrder = useMemo(() => [5, 4, 3, 2, 1, 0], [])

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
      bodyFilter.Q.value = 1.4
      lowpassFilter.type = 'lowpass'
      lowpassFilter.Q.value = 0.7

      compressor.threshold.value = -12
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.004
      compressor.release.value = 0.14

      bodyFilter.connect(lowpassFilter)
      lowpassFilter.connect(compressor)
      compressor.connect(masterGain)
      masterGain.connect(ctx.destination)

      const cfg = GUITAR_TONES[tone]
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

  // Sync audio parameters when tone/volume/muted changes
  useEffect(() => {
    const ctx = audioCtxRef.current
    if (!ctx) return
    const cfg = GUITAR_TONES[tone]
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
    (ctx: AudioContext, frequencyHz: number, toneId: GuitarToneId): AudioBuffer | null => {
      const cfg = GUITAR_TONES[toneId]
      const key = `${toneId}|${ctx.sampleRate}|${frequencyHz.toFixed(2)}`
      const cached = bufferCacheRef.current.get(key)
      if (cached) return cached

      const samples = generatePluckedStringSamples(
        ctx.sampleRate,
        frequencyHz,
        cfg.durationSec,
        cfg,
        1337 + Math.round(frequencyHz * 10)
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
    }, 520)
    vibTimersRef.current.set(stringIndex, timer)
  }, [])

  const pushRecentNote = useCallback((stringIndex: number, fret: number, midi: number, frequencyHz: number) => {
    const entry: RecentNoteEntry = {
      id: noteSeqRef.current++,
      noteName: midiToNoteName(midi) ?? '—',
      stringNumber: STANDARD_TUNING[stringIndex]?.stringNumber ?? stringIndex + 1,
      fret,
      frequencyHz,
    }
    setActiveNote(entry)
    setRecentNotes(prev => [entry, ...prev].slice(0, MAX_RECENT_NOTES))
  }, [])

  const pluckString = useCallback(
    (stringIndex: number, fretOverride?: number, velocity: number = 0.9) => {
      const targetFret = fretOverride !== undefined ? fretOverride : fretting[stringIndex]
      if (targetFret === null || targetFret === undefined || targetFret < 0) return

      const midi = getFretMidi(stringIndex, targetFret, capo)
      const freq = getFretFrequency(stringIndex, targetFret, capo)
      if (midi === null || freq === null) return

      triggerVibration(stringIndex)
      pushRecentNote(stringIndex, targetFret, midi, freq)

      const ctx = ensureAudioGraph()
      if (!ctx || !bodyFilterRef.current || muted) return

      const buffer = getOrCreateBuffer(ctx, freq, tone)
      if (!buffer) return

      const source = ctx.createBufferSource()
      source.buffer = buffer

      const noteGain = ctx.createGain()
      const safeVel = Math.max(0.2, Math.min(1, velocity))
      noteGain.gain.setValueAtTime(safeVel * 0.85, ctx.currentTime)

      source.connect(noteGain)
      noteGain.connect(bodyFilterRef.current)

      activeSourcesRef.current.add(source)
      source.onended = () => {
        activeSourcesRef.current.delete(source)
        try {
          source.disconnect()
          noteGain.disconnect()
        } catch {
          // ignore disconnect errors on closed context
        }
      }

      source.start(ctx.currentTime)
    },
    [fretting, capo, ensureAudioGraph, muted, tone, getOrCreateBuffer, triggerVibration, pushRecentNote]
  )

  const clearStrumTimers = useCallback(() => {
    for (const id of strumTimersRef.current) {
      window.clearTimeout(id)
    }
    strumTimersRef.current = []
  }, [])

  const stopAllSounds = useCallback(() => {
    clearStrumTimers()
    const ctx = audioCtxRef.current
    for (const src of activeSourcesRef.current) {
      try {
        src.stop(ctx ? ctx.currentTime : 0)
        src.disconnect()
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear()
    setVibratingStrings({})
  }, [clearStrumTimers])

  const performStrum = useCallback(
    (
      direction: StrumDirection,
      targetFretting: readonly (number | null)[] = fretting,
      spreadOverride?: number
    ) => {
      clearStrumTimers()
      const spread = clampStrumSpreadMs(spreadOverride ?? strumSpreadMs)
      const events = buildStrumSchedule(targetFretting, {
        direction,
        startTimeMs: 0,
        spreadMs: spread,
        capo,
      })
      if (events.length === 0) return

      // Prime audio context synchronously within the user gesture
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
    [fretting, strumSpreadMs, capo, clearStrumTimers, ensureAudioGraph, pluckString]
  )

  const handleSelectChord = useCallback(
    (chordId: GuitarChordId) => {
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

  const handleResetOpen = useCallback(() => {
    const open = createOpenFretting()
    setFretting(open)
    setSelectedChordId(null)
  }, [])

  const handleMuteAll = useCallback(() => {
    setFretting([null, null, null, null, null, null])
    setSelectedChordId(null)
    stopAllSounds()
  }, [stopAllSounds])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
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
        performStrum(e.shiftKey ? 'up' : 'down')
        return
      }
      if (e.code === 'Escape') {
        stopAllSounds()
        return
      }
      if (e.code === 'Digit0') {
        handleResetOpen()
        return
      }
      const strIdx = keyboardBinding.stringMap[e.code]
      if (strIdx !== undefined) {
        e.preventDefault()
        pluckString(strIdx)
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
  }, [keyboardBinding, performStrum, stopAllSounds, handleResetOpen, pluckString, handleSelectChord])

  // Cleanup on unmount
  useEffect(() => {
    const vibTimers = vibTimersRef.current
    return () => {
      clearStrumTimers()
      for (const t of vibTimers.values()) window.clearTimeout(t)
      vibTimers.clear()
      const ctx = audioCtxRef.current
      if (ctx) {
        void ctx.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [clearStrumTimers])

  // Pointer drag strumming across strum pad
  const handleStrumPadPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null
      const attr = el?.closest('[data-strum-string]')?.getAttribute('data-strum-string')
      if (attr === null || attr === undefined) return
      const idx = Number(attr)
      if (!Number.isInteger(idx) || idx < 0 || idx >= STRING_COUNT) return
      if (lastStrumStringRef.current === idx) return
      lastStrumStringRef.current = idx
      pluckString(idx, undefined, 0.88)
    },
    [pluckString]
  )

  const handleStrumPadDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      isStrummingPadRef.current = true
      lastStrumStringRef.current = null
      ensureAudioGraph()
      handleStrumPadPointer(e.clientX, e.clientY)
    },
    [ensureAudioGraph, handleStrumPadPointer]
  )

  const handleStrumPadMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isStrummingPadRef.current) return
      handleStrumPadPointer(e.clientX, e.clientY)
    },
    [handleStrumPadPointer]
  )

  const handleStrumPadUp = useCallback(() => {
    isStrummingPadRef.current = false
    lastStrumStringRef.current = null
  }, [])

  useEffect(() => {
    window.addEventListener('pointerup', handleStrumPadUp)
    window.addEventListener('pointercancel', handleStrumPadUp)
    return () => {
      window.removeEventListener('pointerup', handleStrumPadUp)
      window.removeEventListener('pointercancel', handleStrumPadUp)
    }
  }, [handleStrumPadUp])

  const getCellLabel = (fret: number, midi: number): string => {
    if (labelMode === 'none') return ''
    if (labelMode === 'fret') return String(fret)
    if (labelMode === 'solfege') return midiToSolfege(midi) ?? ''
    return midiToNoteName(midi) ?? ''
  }

  return (
    <ToolPage>
      <style>{`
        @keyframes vg-string-shake {
          0% { transform: translateY(0); }
          15% { transform: translateY(-2.4px); }
          30% { transform: translateY(2.2px); }
          45% { transform: translateY(-1.7px); }
          60% { transform: translateY(1.3px); }
          75% { transform: translateY(-0.8px); }
          90% { transform: translateY(0.4px); }
          100% { transform: translateY(0); }
        }
        .vg-vibrating {
          animation: vg-string-shake 0.45s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }
      `}</style>

      <div className="flex flex-col gap-5">
        {/* Privacy / Zero-persistence badge */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>{txt.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-sm text-amber-800 dark:text-amber-200">
            {txt.audioUnsupported}
          </div>
        )}

        {/* Controls Panel */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            {/* Tone presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Guitar className="w-3.5 h-3.5" />
                {txt.toneLabel}
              </span>
              <div className="inline-flex flex-wrap rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 gap-0.5">
                {(Object.keys(GUITAR_TONES) as GuitarToneId[]).map(tId => (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => setTone(tId)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      tone === tId
                        ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {txt.tones[tId]}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume, Mute, Panic */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                aria-label={muted ? txt.unmute : txt.mute}
                title={muted ? txt.unmute : txt.mute}
                className={`p-1.5 rounded-lg border transition-colors ${
                  muted
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <label className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span className="sr-only">{txt.volumeLabel}</span>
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
                  className="w-20 sm:w-24 accent-amber-600"
                />
                <span className="w-8 tabular-nums text-right">{Math.round((muted ? 0 : volume) * 100)}%</span>
              </label>
              <button
                type="button"
                onClick={stopAllSounds}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Square className="w-3 h-3 fill-current" />
                {txt.panicBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-3 border-t border-gray-100 dark:border-gray-800 text-xs">
            {/* Capo */}
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-gray-500 dark:text-gray-400">{txt.capoLabel}</span>
              <button
                type="button"
                onClick={() => setCapo(c => clampCapo(c - 1))}
                disabled={capo <= MIN_CAPO}
                className="p-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                aria-label={`${txt.capoLabel} -`}
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="min-w-[2.5rem] text-center font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                {capo === 0 ? txt.capoNone : `${capo}`}
              </span>
              <button
                type="button"
                onClick={() => setCapo(c => clampCapo(c + 1))}
                disabled={capo >= MAX_CAPO}
                className="p-1 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                aria-label={`${txt.capoLabel} +`}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Fret count */}
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-gray-500 dark:text-gray-400">{txt.fretRangeLabel}</span>
              <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5">
                {([12, 15] as const).map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFretCount(n)}
                    className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                      fretCount === n
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {n}
                    {txt.fretsSuffix}
                  </button>
                ))}
              </div>
            </div>

            {/* Label mode */}
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-gray-500 dark:text-gray-400">{txt.labelsTitle}</span>
              <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5">
                {(['note', 'solfege', 'fret', 'none'] as FretLabelMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                      labelMode === mode
                        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {txt.labelModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Strum spread */}
            <label className="flex items-center gap-2 ml-auto">
              <span className="font-medium text-gray-500 dark:text-gray-400">{txt.strumSpeedLabel}</span>
              <input
                type="range"
                min={MIN_STRUM_SPREAD_MS}
                max={MAX_STRUM_SPREAD_MS}
                step={1}
                value={strumSpreadMs}
                onChange={e => setStrumSpreadMs(clampStrumSpreadMs(Number(e.target.value)))}
                className="w-20 accent-amber-600"
              />
              <span className="w-11 text-right tabular-nums text-gray-700 dark:text-gray-300">
                {strumSpreadMs}
                {txt.msUnit}
              </span>
            </label>
          </div>
        </div>

        {/* Current Chord Card + Strum Actions + Now Playing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex items-center gap-4">
            <ChordDiagramSvg fretting={fretting} chord={activeChordDef} className="w-24 h-24 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.currentChordLabel}</div>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 tracking-tight flex items-center gap-2">
                <span>
                  {activeChordDef?.name ??
                    (fretting.every(f => f === 0) ? txt.openShape : txt.customShape)}
                </span>
                {activeChordDef?.barre && (
                  <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-200">
                    {txt.barreLabel} {activeChordDef.barre.fret}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 truncate">
                {txt.notesLabel}:{' '}
                <span className="font-mono text-gray-800 dark:text-gray-200">
                  {currentPitchSummary || txt.mutedLabel}
                </span>
              </div>
              <div className="mt-2 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                TAB: {fretting.map(f => (f === null ? 'X' : f)).join(' ')}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => performStrum('down')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <ArrowDown className="w-4 h-4" />
                {txt.strumDown}
              </button>
              <button
                type="button"
                onClick={() => performStrum('up')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60 text-sm font-semibold transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
                {txt.strumUp}
              </button>
              <button
                type="button"
                onClick={() => performStrum('down', fretting, 155)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                {txt.arpeggio}
              </button>
              <button
                type="button"
                onClick={handleResetOpen}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {txt.openStrings}
              </button>
              <button
                type="button"
                onClick={handleMuteAll}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300 transition-colors"
              >
                {txt.muteAll}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Music className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                <span className="text-gray-500 dark:text-gray-400">{txt.nowPlaying}:</span>
                {activeNote ? (
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {activeNote.noteName} · {txt.stringPrefix}
                    {activeNote.stringNumber}
                    {txt.stringSuffix} · {activeNote.fret === 0 ? txt.openLabel : `${txt.fretLabel}${activeNote.fret}`} ·{' '}
                    {formatFrequency(activeNote.frequencyHz)}
                  </span>
                ) : (
                  <span className="text-gray-400 dark:text-gray-500 truncate">{txt.noActiveNote}</span>
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={autoStrum}
                  onChange={e => setAutoStrum(e.target.checked)}
                  className="rounded accent-amber-600"
                />
                <span>{txt.autoStrum}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Interactive Fretboard + Strum Pad */}
        <div className="rounded-2xl border border-amber-900/20 dark:border-amber-900/40 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-gray-500 dark:text-gray-400">
            <span>{txt.fretboardHint}</span>
            <span className="sm:hidden text-amber-600 dark:text-amber-400">{txt.scrollHint}</span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
            {/* Fretboard */}
            <div className="xl:col-span-10 overflow-x-auto pb-1">
              <div
                className="min-w-[780px] rounded-xl overflow-hidden border-2 border-amber-950/60 dark:border-amber-900/70 select-none"
                style={{
                  background: 'linear-gradient(180deg, #3b2416 0%, #4b2d1b 50%, #2f1b10 100%)',
                }}
              >
                {/* Fret number header */}
                <div className="flex bg-amber-950/80 text-amber-200/80 text-[10px] font-mono border-b border-amber-800/60">
                  <div className="w-[82px] flex-shrink-0 px-2 py-1 text-center">STR</div>
                  {Array.from({ length: fretCount + 1 }).map((_, fret) => (
                    <div
                      key={fret}
                      className={`py-1 text-center border-l border-amber-800/40 ${
                        fret === 0 ? 'w-[54px] flex-shrink-0 bg-stone-900/50' : 'flex-1'
                      } ${fret === capo && capo > 0 ? 'bg-amber-500/40 text-amber-100 font-bold' : ''}`}
                    >
                      {fret === 0 ? '0' : fret}
                    </div>
                  ))}
                </div>

                {/* 6 Strings */}
                <div className="relative">
                  {displayStringOrder.map(stringIdx => {
                    const strDef = STANDARD_TUNING[stringIdx]
                    const pressedFret = fretting[stringIdx]
                    const isMuted = pressedFret === null
                    const isVib = stringIdx in vibratingStrings
                    const vibKey = vibratingStrings[stringIdx] ?? 0
                    const cells = fretboard[stringIdx]

                    return (
                      <div
                        key={stringIdx}
                        className="relative flex items-center h-[42px] border-b border-amber-950/40 last:border-b-0"
                      >
                        {/* String control head (Mute / Open / Key hint) */}
                        <div className="w-[82px] flex-shrink-0 h-full flex items-center justify-between px-1.5 bg-amber-950/90 border-r-2 border-stone-200/80 z-20">
                          <button
                            type="button"
                            onClick={() => handleMuteToggle(stringIdx)}
                            title={isMuted ? txt.openLabel : txt.mutedLabel}
                            className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center transition-colors ${
                              isMuted
                                ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                                : pressedFret === 0
                                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                                  : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                            }`}
                          >
                            {isMuted ? '×' : pressedFret === 0 ? 'O' : pressedFret}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isMuted) {
                                handleMuteToggle(stringIdx)
                                pluckString(stringIdx, 0, 0.9)
                              } else {
                                pluckString(stringIdx)
                              }
                            }}
                            className="flex flex-col items-end leading-tight text-amber-100 hover:text-amber-300 transition-colors"
                            title={`${txt.stringPrefix}${strDef.stringNumber}${txt.stringSuffix} (${strDef.name}${strDef.octave})`}
                          >
                            <span className="text-[11px] font-bold font-mono">
                              {strDef.name}
                              {strDef.octave}
                            </span>
                            <span className="text-[9px] text-amber-300/75 font-mono">
                              #{strDef.stringNumber} [{strDef.keyHint}]
                            </span>
                          </button>
                        </div>

                        {/* Continuous metallic string wire spanning all frets */}
                        <div
                          key={`wire-${vibKey}`}
                          className={`pointer-events-none absolute left-[82px] right-0 z-10 ${isVib ? 'vg-vibrating' : ''}`}
                          style={{
                            height: `${strDef.gaugePx}px`,
                            opacity: isMuted ? 0.3 : 0.96,
                            background: strDef.wound
                              ? 'linear-gradient(180deg, #f3d69c 0%, #c8964c 50%, #7d5620 100%)'
                              : 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 55%, #64748b 100%)',
                            boxShadow: isVib ? '0 0 8px rgba(251, 191, 36, 0.9)' : '0 1px 2px rgba(0,0,0,0.45)',
                          }}
                        />

                        {/* Fret cells */}
                        {cells.map(cell => {
                          const isSelected = pressedFret === cell.fret
                          const isCapoBar = capo > 0 && cell.fret === capo
                          const showSingleDot = stringIdx === 2 && cell.isMarkerFret
                          const showDoubleDot =
                            (stringIdx === 1 || stringIdx === 4) && cell.isDoubleMarkerFret
                          const cellLabel = getCellLabel(cell.fret, cell.effectiveMidi)

                          return (
                            <button
                              key={cell.fret}
                              type="button"
                              onClick={() => handleFretCellClick(stringIdx, cell.fret)}
                              aria-label={`${txt.stringPrefix}${cell.stringNumber}${txt.stringSuffix} ${cell.fret === 0 ? txt.openLabel : `${txt.fretLabel}${cell.fret}`} ${cell.noteName}`}
                              className={`relative h-full flex items-center justify-center group transition-colors ${
                                cell.fret === 0
                                  ? 'w-[54px] flex-shrink-0 border-r-[4px] border-stone-200/90 bg-stone-900/35 hover:bg-amber-400/15'
                                  : 'flex-1 border-r-2 border-stone-400/60 hover:bg-amber-300/15'
                              }`}
                            >
                              {/* Pearloid inlay markers */}
                              {showSingleDot && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -bottom-[6px] w-3 h-3 rounded-full bg-amber-100/75 shadow-inner z-0"
                                />
                              )}
                              {showDoubleDot && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute w-2.5 h-2.5 rounded-full bg-amber-100/75 shadow-inner z-0"
                                />
                              )}

                              {/* Capo visual bar */}
                              {isCapoBar && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-y-0 right-1 w-2 bg-gradient-to-b from-amber-300 to-amber-600 rounded-sm opacity-80 z-10"
                                />
                              )}

                              {/* Pressed fret dot or subtle hover label */}
                              <span
                                className={`relative z-20 inline-flex items-center justify-center rounded-full text-[10px] font-bold font-mono transition-all ${
                                  isSelected
                                    ? 'w-7 h-7 bg-amber-400 text-amber-950 shadow-md ring-2 ring-amber-100 scale-105'
                                    : cellLabel
                                      ? 'px-1.5 py-0.5 bg-black/45 text-amber-50/90 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                                      : 'w-2 h-2 bg-amber-300/60 opacity-0 group-hover:opacity-100'
                                }`}
                              >
                                {isSelected
                                  ? labelMode === 'none'
                                    ? '●'
                                    : cellLabel
                                  : cellLabel}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Strum Pad */}
            <div className="xl:col-span-2 flex flex-col rounded-xl border border-amber-200 dark:border-amber-900/50 bg-gradient-to-b from-amber-50/80 to-orange-50/50 dark:from-amber-950/30 dark:to-gray-900 overflow-hidden">
              <div className="px-3 py-2 border-b border-amber-200/70 dark:border-amber-900/40 text-center">
                <div className="text-xs font-semibold text-amber-800 dark:text-amber-200">{txt.strumPadTitle}</div>
                <div className="text-[10px] text-amber-700/75 dark:text-amber-300/70 leading-snug mt-0.5">
                  {txt.strumPadHint}
                </div>
              </div>
              <div
                onPointerDown={handleStrumPadDown}
                onPointerMove={handleStrumPadMove}
                style={{ touchAction: 'none' }}
                className="flex-1 flex flex-col justify-between min-h-[168px] cursor-ns-resize select-none"
              >
                {displayStringOrder.map(stringIdx => {
                  const strDef = STANDARD_TUNING[stringIdx]
                  const pressedFret = fretting[stringIdx]
                  const isMuted = pressedFret === null
                  const isVib = stringIdx in vibratingStrings
                  return (
                    <div
                      key={stringIdx}
                      data-strum-string={stringIdx}
                      className="flex-1 relative flex items-center justify-between px-3 hover:bg-amber-400/10"
                    >
                      <span className="text-[10px] font-mono font-semibold text-amber-900/70 dark:text-amber-200/70 z-10 pointer-events-none">
                        {strDef.name}
                        {strDef.octave}
                      </span>
                      <div
                        className={`absolute inset-x-0 pointer-events-none ${isVib ? 'vg-vibrating' : ''}`}
                        style={{
                          height: `${Math.max(1.5, strDef.gaugePx)}px`,
                          opacity: isMuted ? 0.25 : 0.9,
                          background: strDef.wound
                            ? 'linear-gradient(90deg, #b47c2e, #f2d08f, #b47c2e)'
                            : 'linear-gradient(90deg, #64748b, #e2e8f0, #64748b)',
                        }}
                      />
                      <span
                        className={`text-[10px] font-mono z-10 pointer-events-none px-1 rounded ${
                          isMuted
                            ? 'text-rose-500/80'
                            : 'bg-white/75 dark:bg-gray-900/75 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {isMuted ? '×' : midiToNoteName(getFretMidi(stringIdx, pressedFret, capo) ?? 0)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Chord Library */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{txt.chordsTitle}</h2>
            <div className="inline-flex flex-wrap rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 text-xs">
              {(['all', 'major', 'minor', 'seventh'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setChordFilter(cat)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    chordFilter === cat
                      ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-300 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  {cat === 'all' ? txt.chordFilterAll : txt.chordCategories[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
            {filteredChords.map(chord => {
              const isSelected = selectedChordId === chord.id && matchedChordId === chord.id
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => handleSelectChord(chord.id)}
                  className={`group flex flex-col items-center rounded-xl border p-2 transition-all ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 shadow-sm ring-1 ring-amber-400/50'
                      : 'border-gray-200 dark:border-gray-800 hover:border-amber-400/70 hover:bg-amber-50/40 dark:hover:bg-amber-950/20'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-xs mb-0.5">
                    <span className="font-bold text-gray-900 dark:text-gray-100">{chord.name}</span>
                    {chord.keyHint && (
                      <span className="text-[10px] font-mono px-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                        {chord.keyHint}
                      </span>
                    )}
                  </div>
                  <ChordDiagramSvg fretting={chord.frets} chord={chord} className="w-16 h-16" />
                </button>
              )
            })}
          </div>
        </div>

        {/* Bottom Info: Recent Notes & Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300">{txt.recentTitle}</h3>
              {recentNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecentNotes([])
                    setActiveNote(null)
                  }}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-500 transition-colors"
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
                {recentNotes.map(n => (
                  <span
                    key={n.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] font-mono text-amber-800 dark:text-amber-200"
                  >
                    <strong>{n.noteName}</strong>
                    <span className="text-amber-600/75 dark:text-amber-300/70">#{n.stringNumber}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm text-xs text-gray-600 dark:text-gray-300 space-y-1.5">
            <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">{txt.shortcutTitle}</h3>
            <p>{txt.shortcutStrings}</p>
            <p>{txt.shortcutChords}</p>
            <p>{txt.shortcutStrum}</p>
            <p>{txt.shortcutMute}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
