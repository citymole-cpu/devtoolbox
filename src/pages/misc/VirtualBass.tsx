import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BASS_PATTERNS,
  BASS_STRING_COUNT,
  BASS_TONES,
  DEFAULT_A4_HZ,
  DEFAULT_BPM,
  DEFAULT_FRET_COUNT,
  DEFAULT_VOLUME,
  MAX_A4_HZ,
  MAX_BPM,
  MIN_A4_HZ,
  MIN_BPM,
  PATTERN_ROOT_OPTIONS,
  type AccidentalMode,
  type BassLabelMode,
  type BassPatternId,
  type BassToneId,
  type BassTuningId,
  buildBassFretboard,
  buildBassKeyboardMap,
  clampA4Hz,
  clampBpm,
  clampVolume,
  findPositionsByNote,
  formatFrequency,
  formatNoteDisplay,
  generateBassPattern,
  getBassPositionInfo,
  getBassTuningStrings,
} from '../../lib/virtualBass'
import {
  Keyboard,
  ListMusic,
  Play,
  Repeat,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  tuningLabel: string
  tunings: Record<BassTuningId, string>
  toneLabel: string
  tones: Record<BassToneId, string>
  labelModeLabel: string
  labelModes: Record<BassLabelMode, string>
  accidentalLabel: string
  sharpLabel: string
  flatLabel: string
  a4Label: string
  volumeLabel: string
  mute: string
  unmute: string
  stopAll: string
  nowPlaying: string
  noActiveNote: string
  stringUnit: (num: number) => string
  fretUnit: (fret: number) => string
  openFret: string
  fretboardTitle: string
  fretboardHint: string
  scrollHint: string
  resetFrets: string
  recentTitle: string
  recentEmpty: string
  clearRecent: string
  lookupTitle: string
  lookupHint: string
  lookupPlaceholder: string
  lookupClear: string
  lookupNoMatch: string
  lookupInvalid: string
  lookupMatchCount: (n: number) => string
  patternTitle: string
  patternHint: string
  patternRootLabel: string
  bpmLabel: string
  playPattern: string
  stopPattern: string
  loopLabel: string
  patterns: Record<BassPatternId, { name: string; desc: string }>
  stepLabel: (current: number, total: number) => string
  shortcutsTitle: string
  shortcutDigits: string
  shortcutLowRows: string
  shortcutHighRows: string
  shortcutTransport: string
  audioUnsupported: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成电贝斯音色（低通滤波+包络），无外部音频加载、无网络请求、不写入 localStorage（仅本页内存运行）。',
    tuningLabel: '调弦',
    tunings: {
      standard: '标准 E1–A1–D2–G2',
      'drop-d': 'Drop D (D1–A1–D2–G2)',
      'half-step-down': '降半音 (E♭1–A♭1–D♭2–G♭2)',
    },
    toneLabel: '音色',
    tones: {
      finger: '温暖指弹',
      pick: '拨片摇滚',
      slap: '击勾 Slap',
      synth: '合成低音',
    },
    labelModeLabel: '指板标注',
    labelModes: {
      note: '音名+八度',
      pitchClass: '音名',
      solfege: '唱名',
      fret: '品格',
      none: '隐藏',
    },
    accidentalLabel: '升降号',
    sharpLabel: '升号 ♯',
    flatLabel: '降号 ♭',
    a4Label: 'A4 基准',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stopAll: '止音',
    nowPlaying: '当前发声',
    noActiveNote: '点击指板品位或按键盘开始弹奏',
    stringUnit: n => `${n} 弦`,
    fretUnit: f => (f === 0 ? '空弦' : `${f} 品`),
    openFret: '空弦',
    fretboardTitle: '四弦电贝斯指板（0–15 品）',
    fretboardHint: '上方为 1 弦（G2 最细），下方为 4 弦（E1 最粗）；点击任意品位即可发声并设为该弦按品位置。',
    scrollHint: '窄屏可左右滑动查看完整 15 品指板',
    resetFrets: '恢复空弦',
    recentTitle: '最近弹奏（仅内存）',
    recentEmpty: '暂无记录',
    clearRecent: '清空',
    lookupTitle: '指板位置 ↔ 音名互查',
    lookupHint: '输入音名（如 A1、G3、F#2、Eb2）或音级（如 C、A、Bb），高亮指板上所有对应品位，点击结果即可试听。',
    lookupPlaceholder: '例如：A1、G3、C、F#2',
    lookupClear: '清除',
    lookupNoMatch: '当前 0–15 品指板范围内无此音高',
    lookupInvalid: '请输入合法音名（如 E1、A1、G3、F#2 或音级 A）',
    lookupMatchCount: n => `共找到 ${n} 个位置`,
    patternTitle: '常用贝斯线型练习',
    patternHint: '通用公版和声进行与节奏型，播放时同步高亮指板按品位置。',
    patternRootLabel: '主音',
    bpmLabel: '速度 BPM',
    playPattern: '播放线型',
    stopPattern: '停止播放',
    loopLabel: '循环',
    patterns: {
      'root-pulse': { name: '根音稳拍', desc: 'I–I–IV–V 经典根音律动' },
      'octave-jump': { name: '八度跳跃', desc: 'Disco / Rock 八度交替进行' },
      'root-fifth': { name: '根五律动', desc: '根音与纯五度稳健伴奏' },
      'walking-line': { name: '行走低音', desc: '半音趋近的通用 Walking Bass' },
      'blues-12bar': { name: '12 小节布鲁斯', desc: 'I–IV–V 十二小节公版进行' },
      'funk-syncopation': { name: '放克切分', desc: '八度与降七度切分律动' },
    },
    stepLabel: (cur, total) => `步进 ${cur}/${total}`,
    shortcutsTitle: '键盘弹奏快捷键',
    shortcutDigits: '1 / 2 / 3 / 4：拨响 4/3/2/1 弦当前按品',
    shortcutLowRows: 'Z–M：4 弦 (0–6 品) ｜ A–J：3 弦 (0–6 品)',
    shortcutHighRows: 'Q/W/E/R：2 弦 ｜ T/Y/U/I：1 弦',
    shortcutTransport: 'Space：播放/停止线型 ｜ Esc：立即止音',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法合成声音，但指板音名查询与线型推导仍可正常使用。',
  },
  'en-US': {
    privacyNote: 'Pure client-side Web Audio electric bass synthesis (low-pass filter + envelope). Zero external audio, zero network requests, and zero localStorage persistence (in-memory only).',
    tuningLabel: 'Tuning',
    tunings: {
      standard: 'Standard E1–A1–D2–G2',
      'drop-d': 'Drop D (D1–A1–D2–G2)',
      'half-step-down': 'Half-Step Down (E♭1–A♭1–D♭2–G♭2)',
    },
    toneLabel: 'Tone',
    tones: {
      finger: 'Warm Finger',
      pick: 'Rock Pick',
      slap: 'Slap Punch',
      synth: 'Sub Synth',
    },
    labelModeLabel: 'Labels',
    labelModes: {
      note: 'Note+Oct',
      pitchClass: 'Note',
      solfege: 'Solfege',
      fret: 'Fret',
      none: 'Hide',
    },
    accidentalLabel: 'Accidentals',
    sharpLabel: 'Sharp ♯',
    flatLabel: 'Flat ♭',
    a4Label: 'A4 Ref',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stopAll: 'Stop',
    nowPlaying: 'Now Playing',
    noActiveNote: 'Click any fret on the fretboard or press keys to play',
    stringUnit: n => `String ${n}`,
    fretUnit: f => (f === 0 ? 'Open' : `Fret ${f}`),
    openFret: 'Open',
    fretboardTitle: '4-String Electric Bass Fretboard (Frets 0–15)',
    fretboardHint: 'Top row is String 1 (thin G2), bottom row is String 4 (thick E1). Click any fret to pluck and set that string position.',
    scrollHint: 'Scroll horizontally on narrow screens to view all 15 frets',
    resetFrets: 'All Open',
    recentTitle: 'Recent Notes (in-memory)',
    recentEmpty: 'No notes yet',
    clearRecent: 'Clear',
    lookupTitle: 'Position ↔ Note Lookup',
    lookupHint: 'Enter a scientific note (e.g. A1, G3, F#2, Eb2) or pitch class (e.g. C, A, Bb) to highlight matching frets. Click a result to audition.',
    lookupPlaceholder: 'e.g. A1, G3, C, F#2',
    lookupClear: 'Clear',
    lookupNoMatch: 'No positions found in frets 0–15',
    lookupInvalid: 'Enter a valid note name (e.g. E1, A1, G3, F#2, or pitch class A)',
    lookupMatchCount: n => `${n} position${n === 1 ? '' : 's'} found`,
    patternTitle: 'Bassline Pattern Player',
    patternHint: 'Generic public-domain harmonic progressions and grooves with live fretboard highlighting.',
    patternRootLabel: 'Root',
    bpmLabel: 'Tempo BPM',
    playPattern: 'Play Pattern',
    stopPattern: 'Stop Pattern',
    loopLabel: 'Loop',
    patterns: {
      'root-pulse': { name: 'Root Pulse', desc: 'Steady I–I–IV–V root groove' },
      'octave-jump': { name: 'Octave Jump', desc: 'Classic disco/rock octave alternation' },
      'root-fifth': { name: 'Root & Fifth', desc: 'Solid root-to-fifth accompaniment' },
      'walking-line': { name: 'Walking Line', desc: 'Chromatic approach walking bass' },
      'blues-12bar': { name: '12-Bar Blues', desc: 'Public-domain I–IV–V 12-bar box' },
      'funk-syncopation': { name: 'Funk Groove', desc: 'Syncopated octave & flat-7 riff' },
    },
    stepLabel: (cur, total) => `Step ${cur}/${total}`,
    shortcutsTitle: 'Keyboard Shortcuts',
    shortcutDigits: '1 / 2 / 3 / 4: Pluck strings 4/3/2/1 at active fret',
    shortcutLowRows: 'Z–M: String 4 (frets 0–6) | A–J: String 3 (frets 0–6)',
    shortcutHighRows: 'Q/W/E/R: String 2 | T/Y/U/I: String 1',
    shortcutTransport: 'Space: Play/Stop pattern | Esc: Panic stop',
    audioUnsupported: 'Web Audio API is unavailable in this browser. Sound synthesis is disabled, but fretboard lookup and pattern generation still work.',
  },
  'ja-JP': {
    privacyNote: 'ブラウザ完結の Web Audio エレキベース合成（ローパス＋エンベロープ）。外部音源・通信・localStorage 保存なし（ページ内メモリのみ）。',
    tuningLabel: 'チューニング',
    tunings: {
      standard: '標準 E1–A1–D2–G2',
      'drop-d': 'Drop D (D1–A1–D2–G2)',
      'half-step-down': '半音下げ (E♭1–A♭1–D♭2–G♭2)',
    },
    toneLabel: '音色',
    tones: {
      finger: 'フィンガー',
      pick: 'ピック',
      slap: 'スラップ',
      synth: 'シンセベース',
    },
    labelModeLabel: '表示ラベル',
    labelModes: {
      note: '音名+オクターブ',
      pitchClass: '音名',
      solfege: '階名',
      fret: 'フレット',
      none: '非表示',
    },
    accidentalLabel: '臨時記号',
    sharpLabel: 'シャープ ♯',
    flatLabel: 'フラット ♭',
    a4Label: '基準 A4',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stopAll: '消音',
    nowPlaying: '発音中',
    noActiveNote: '指板をクリックするかキーボードで演奏できます',
    stringUnit: n => `${n}弦`,
    fretUnit: f => (f === 0 ? '開放' : `${f}F`),
    openFret: '開放',
    fretboardTitle: '4弦エレキベース指板（0〜15フレット）',
    fretboardHint: '上段が1弦（G2・細）、下段が4弦（E1・太）。クリックで発音し、その弦の押弦位置として選択します。',
    scrollHint: '画面が狭い場合は左右にスクロールできます',
    resetFrets: 'すべて開放',
    recentTitle: '最近弾いた音（メモリのみ）',
    recentEmpty: '履歴なし',
    clearRecent: 'クリア',
    lookupTitle: 'ポジション ↔ 音名検索',
    lookupHint: '音名（例：A1、G3、F#2、Eb2）またはピッチクラス（例：C、A、Bb）を入力すると該当フレットを強調表示します。',
    lookupPlaceholder: '例：A1、G3、C、F#2',
    lookupClear: 'クリア',
    lookupNoMatch: '0〜15フレット内に該当する音がありません',
    lookupInvalid: '有効な音名を入力してください（例：E1、A1、G3、F#2、A）',
    lookupMatchCount: n => `${n} 件見つかりました`,
    patternTitle: '定番ベースライン練習',
    patternHint: 'パブリックドメインの汎用進行・リズムパターン。再生中は指板位置を連動表示します。',
    patternRootLabel: 'ルート音',
    bpmLabel: 'テンポ BPM',
    playPattern: '再生',
    stopPattern: '停止',
    loopLabel: 'ループ',
    patterns: {
      'root-pulse': { name: 'ルート進行', desc: 'I–I–IV–V の基本ルート弾き' },
      'octave-jump': { name: 'オクターブ奏法', desc: 'ディスコ／ロック定番のオクターブ' },
      'root-fifth': { name: 'ルート＆5度', desc: '安定したルート・完全5度伴奏' },
      'walking-line': { name: 'ウォーキング', desc: '半音アプローチの汎用ベースライン' },
      'blues-12bar': { name: '12小節ブルース', desc: '汎用 I–IV–V の12小節進行' },
      'funk-syncopation': { name: 'ファンク', desc: 'オクターブと♭7のシンコペーション' },
    },
    stepLabel: (cur, total) => `ステップ ${cur}/${total}`,
    shortcutsTitle: 'キーボード演奏ショートカット',
    shortcutDigits: '1 / 2 / 3 / 4：4/3/2/1弦の選択フレットを発音',
    shortcutLowRows: 'Z–M：4弦 (0–6F) ｜ A–J：3弦 (0–6F)',
    shortcutHighRows: 'Q/W/E/R：2弦 ｜ T/Y/U/I：1弦',
    shortcutTransport: 'Space：再生/停止 ｜ Esc：一括消音',
    audioUnsupported: 'このブラウザは Web Audio API 非対応のため音は出ませんが、指板検索やパターン生成は利用できます。',
  },
}

interface RecentBassNote {
  seq: number
  stringNumber: number
  fret: number
  noteName: string
  midi: number
  frequencyHz: number
}

interface ActiveVoice {
  stop: () => void
}

const MAX_RECENT_NOTES = 14
const QUICK_LOOKUP_NOTES = ['E1', 'A1', 'D2', 'G2', 'C2', 'F2', 'G3', 'E', 'A', 'D', 'G', 'C']
const INLAY_FRETS = new Set([3, 5, 7, 9, 12, 15])

export default function VirtualBass() {
  const { language } = useI18n()
  const txt = LOCALES[language] ?? LOCALES['zh-CN']

  const [tuning, setTuning] = useState<BassTuningId>('standard')
  const [tone, setTone] = useState<BassToneId>('finger')
  const [labelMode, setLabelMode] = useState<BassLabelMode>('note')
  const [accidental, setAccidental] = useState<AccidentalMode>('sharp')
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)

  // Active fretted position per internal stringIndex (0=4th E1 .. 3=1st G2)
  const [activeFrets, setActiveFrets] = useState<number[]>([0, 0, 0, 0])
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({})
  const [lastPlayed, setLastPlayed] = useState<RecentBassNote | null>(null)
  const [recentNotes, setRecentNotes] = useState<RecentBassNote[]>([])
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  // Position <-> note lookup
  const [lookupInput, setLookupInput] = useState<string>('')

  // Bassline pattern player
  const [patternId, setPatternId] = useState<BassPatternId>('octave-jump')
  const [patternRoot, setPatternRoot] = useState<string>('E')
  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [loopPattern, setLoopPattern] = useState<boolean>(true)
  const [isPlayingPattern, setIsPlayingPattern] = useState<boolean>(false)
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1)
  const [patternHighlightCell, setPatternHighlightCell] = useState<string | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const activeVoicesRef = useRef<Set<ActiveVoice>>(new Set())
  const vibTimersRef = useRef<Map<number, number>>(new Map())
  const noteSeqRef = useRef<number>(1)
  const patternTimerRef = useRef<number | null>(null)
  const patternCursorRef = useRef<number>(0)

  const tuningStrings = useMemo(
    () => getBassTuningStrings(tuning, accidental, a4Hz),
    [tuning, accidental, a4Hz]
  )
  const fretboard = useMemo(
    () => buildBassFretboard(DEFAULT_FRET_COUNT, tuning, accidental, a4Hz),
    [tuning, accidental, a4Hz]
  )
  const keyboardMap = useMemo(() => buildBassKeyboardMap(), [])

  // Visual top-to-bottom order matching bass TAB: String 1 (G2) on top -> String 4 (E1) on bottom
  const displayOrder = useMemo(() => [3, 2, 1, 0], [])

  const lookupResult = useMemo(() => {
    const trimmed = lookupInput.trim()
    if (!trimmed) return { status: 'empty' as const, matches: [] }
    const matches = findPositionsByNote(trimmed, tuning, accidental, a4Hz, DEFAULT_FRET_COUNT)
    if (matches.length === 0) {
      // Check if it was valid syntax but simply out of 0..15 fretboard range
      const isSyntaxValid = /^([A-Ga-g])([#b♯♭]?)(-?\d)?$/.test(trimmed)
      return {
        status: isSyntaxValid ? ('nomatch' as const) : ('invalid' as const),
        matches: [],
      }
    }
    return { status: 'ok' as const, matches }
  }, [lookupInput, tuning, accidental, a4Hz])

  const lookupCellSet = useMemo(() => {
    const set = new Set<string>()
    for (const m of lookupResult.matches) {
      set.add(`${m.stringNumber}:${m.fret}`)
    }
    return set
  }, [lookupResult.matches])

  const patternDef = useMemo(
    () => BASS_PATTERNS.find(p => p.id === patternId) ?? BASS_PATTERNS[0],
    [patternId]
  )
  const patternSteps = useMemo(
    () => generateBassPattern(patternId, patternRoot, tuning, accidental, a4Hz),
    [patternId, patternRoot, tuning, accidental, a4Hz]
  )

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
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -14
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.004
      compressor.release.value = 0.14

      const masterGain = ctx.createGain()
      masterGain.gain.value = muted ? 0 : clampVolume(volume)

      compressor.connect(masterGain)
      masterGain.connect(ctx.destination)

      audioCtxRef.current = ctx
      masterGainRef.current = masterGain
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }, [muted, volume])

  useEffect(() => {
    const ctx = audioCtxRef.current
    const master = masterGainRef.current
    if (!ctx || !master) return
    master.gain.setTargetAtTime(muted ? 0 : clampVolume(volume), ctx.currentTime, 0.015)
  }, [muted, volume])

  const stopAllVoices = useCallback(() => {
    activeVoicesRef.current.forEach(voice => {
      try {
        voice.stop()
      } catch {
        // Ignore already-stopped nodes
      }
    })
    activeVoicesRef.current.clear()
  }, [])

  const triggerStringVibration = useCallback((stringNumber: number) => {
    setVibratingStrings(prev => ({ ...prev, [stringNumber]: (prev[stringNumber] ?? 0) + 1 }))
    const existing = vibTimersRef.current.get(stringNumber)
    if (existing !== undefined) window.clearTimeout(existing)
    const timer = window.setTimeout(() => {
      setVibratingStrings(prev => {
        if (!(stringNumber in prev)) return prev
        const next = { ...prev }
        delete next[stringNumber]
        return next
      })
      vibTimersRef.current.delete(stringNumber)
    }, 360)
    vibTimersRef.current.set(stringNumber, timer)
  }, [])

  const synthesizeBassNote = useCallback(
    (frequencyHz: number, durationOverrideSec?: number, velocity: number = 1) => {
      if (muted || volume <= 0 || !Number.isFinite(frequencyHz) || frequencyHz <= 0) return
      const ctx = ensureAudioGraph()
      const master = masterGainRef.current
      if (!ctx || !master) return

      const cfg = BASS_TONES[tone]
      const now = ctx.currentTime
      const holdSec = Math.max(0.18, Math.min(2.2, durationOverrideSec ?? cfg.noteDurationSec))
      const stopAt = now + holdSec + cfg.releaseSec + 0.04

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = cfg.filterQ
      filter.frequency.setValueAtTime(cfg.filterBaseHz, now)
      filter.frequency.exponentialRampToValueAtTime(Math.max(cfg.filterBaseHz + 20, cfg.filterPeakHz), now + 0.012)
      filter.frequency.exponentialRampToValueAtTime(cfg.filterBaseHz, now + cfg.filterDecaySec + 0.02)

      const env = ctx.createGain()
      const peakGain = cfg.masterGain * Math.max(0.25, Math.min(1, velocity)) * 0.55
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(peakGain, now + cfg.attackSec)
      env.gain.exponentialRampToValueAtTime(Math.max(0.0008, peakGain * cfg.sustainLevel), now + cfg.attackSec + cfg.decaySec)
      env.gain.setValueAtTime(Math.max(0.0008, peakGain * cfg.sustainLevel), now + holdSec)
      env.gain.exponentialRampToValueAtTime(0.0001, now + holdSec + cfg.releaseSec)

      const oscMain = ctx.createOscillator()
      oscMain.type = cfg.oscType
      oscMain.frequency.setValueAtTime(frequencyHz, now)

      const oscSub = ctx.createOscillator()
      oscSub.type = cfg.subOscType
      oscSub.frequency.setValueAtTime(Math.max(20, frequencyHz * 0.5), now)
      const subGain = ctx.createGain()
      subGain.gain.value = cfg.subGainRatio

      const oscHarm = ctx.createOscillator()
      oscHarm.type = 'triangle'
      oscHarm.frequency.setValueAtTime(frequencyHz * cfg.harmonicRatio, now)
      const harmGain = ctx.createGain()
      harmGain.gain.value = cfg.harmonicGainRatio

      oscMain.connect(filter)
      oscSub.connect(subGain)
      subGain.connect(filter)
      oscHarm.connect(harmGain)
      harmGain.connect(filter)
      filter.connect(env)
      env.connect(master)

      let stopped = false
      const voice: ActiveVoice = {
        stop: () => {
          if (stopped) return
          stopped = true
          const t = ctx.currentTime
          env.gain.cancelScheduledValues(t)
          env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), t)
          env.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
          try {
            oscMain.stop(t + 0.04)
            oscSub.stop(t + 0.04)
            oscHarm.stop(t + 0.04)
          } catch {
            // ignore
          }
        },
      }
      activeVoicesRef.current.add(voice)

      oscMain.onended = () => {
        activeVoicesRef.current.delete(voice)
        filter.disconnect()
        env.disconnect()
        subGain.disconnect()
        harmGain.disconnect()
      }

      oscMain.start(now)
      oscSub.start(now)
      oscHarm.start(now)
      oscMain.stop(stopAt)
      oscSub.stop(stopAt)
      oscHarm.stop(stopAt)
    },
    [ensureAudioGraph, muted, tone, volume]
  )

  const playPosition = useCallback(
    (
      stringNumber: number,
      fret: number,
      options?: { setActiveFret?: boolean; durationSec?: number; velocity?: number; recordRecent?: boolean }
    ) => {
      const info = getBassPositionInfo(stringNumber, fret, tuning, accidental, a4Hz)
      if (!info) return

      if (options?.setActiveFret !== false) {
        setActiveFrets(prev => {
          const next = [...prev]
          next[info.stringIndex] = info.fret
          return next
        })
      }

      triggerStringVibration(info.stringNumber)
      synthesizeBassNote(info.frequencyHz, options?.durationSec, options?.velocity ?? 1)

      const entry: RecentBassNote = {
        seq: noteSeqRef.current++,
        stringNumber: info.stringNumber,
        fret: info.fret,
        noteName: info.noteName,
        midi: info.midi,
        frequencyHz: info.frequencyHz,
      }
      setLastPlayed(entry)
      if (options?.recordRecent !== false) {
        setRecentNotes(prev => [entry, ...prev].slice(0, MAX_RECENT_NOTES))
      }
    },
    [a4Hz, accidental, synthesizeBassNote, triggerStringVibration, tuning]
  )

  const stopPattern = useCallback(() => {
    if (patternTimerRef.current !== null) {
      window.clearInterval(patternTimerRef.current)
      patternTimerRef.current = null
    }
    setIsPlayingPattern(false)
    setCurrentStepIndex(-1)
    setPatternHighlightCell(null)
  }, [])

  // Pattern scheduler loop
  useEffect(() => {
    if (!isPlayingPattern) return
    const safeBpm = clampBpm(bpm)
    const stepMs = Math.max(80, Math.round((60_000 / safeBpm) / patternDef.stepsPerBeat))
    const stepMap = new Map(patternSteps.map(s => [s.step, s]))

    const runStep = () => {
      const step = patternCursorRef.current
      setCurrentStepIndex(step)
      const ev = stepMap.get(step)
      if (ev) {
        setPatternHighlightCell(`${ev.stringNumber}:${ev.fret}`)
        const durSec = (60 / safeBpm) * ev.durationBeats
        playPosition(ev.stringNumber, ev.fret, {
          setActiveFret: false,
          durationSec: durSec,
          velocity: ev.accent ? 1 : 0.78,
          recordRecent: false,
        })
      } else {
        setPatternHighlightCell(null)
      }

      const nextStep = step + 1
      if (nextStep >= patternDef.totalSteps) {
        if (loopPattern) {
          patternCursorRef.current = 0
        } else {
          stopPattern()
        }
      } else {
        patternCursorRef.current = nextStep
      }
    }

    runStep()
    patternTimerRef.current = window.setInterval(runStep, stepMs)
    return () => {
      if (patternTimerRef.current !== null) {
        window.clearInterval(patternTimerRef.current)
        patternTimerRef.current = null
      }
    }
  }, [bpm, isPlayingPattern, loopPattern, patternDef, patternSteps, playPosition, stopPattern])

  const handleTogglePattern = useCallback(() => {
    if (isPlayingPattern) {
      stopPattern()
    } else {
      patternCursorRef.current = 0
      setIsPlayingPattern(true)
    }
  }, [isPlayingPattern, stopPattern])

  // Keyboard bindings
  useEffect(() => {
    const codeToEntry = new Map(keyboardMap.map(item => [item.code, item]))
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return
      }

      if (e.code === 'Escape') {
        stopPattern()
        stopAllVoices()
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        handleTogglePattern()
        return
      }
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
        // 1=4th string (lowest), 2=3rd, 3=2nd, 4=1st (highest)
        const idx = Number(e.code.slice(-1)) - 1
        const stringNumber = BASS_STRING_COUNT - idx
        playPosition(stringNumber, activeFrets[idx] ?? 0)
        return
      }
      const mapped = codeToEntry.get(e.code)
      if (mapped) {
        playPosition(mapped.stringNumber, mapped.fret)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeFrets, handleTogglePattern, keyboardMap, playPosition, stopAllVoices, stopPattern])

  // Cleanup on unmount
  useEffect(() => {
    const vibTimers = vibTimersRef.current
    return () => {
      if (patternTimerRef.current !== null) {
        window.clearInterval(patternTimerRef.current)
        patternTimerRef.current = null
      }
      vibTimers.forEach(t => window.clearTimeout(t))
      vibTimers.clear()
      stopAllVoices()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopAllVoices])

  const getCellDisplayText = (noteName: string, pitchClass: string, solfege: string, fret: number): string => {
    switch (labelMode) {
      case 'note':
        return formatNoteDisplay(noteName)
      case 'pitchClass':
        return formatNoteDisplay(pitchClass)
      case 'solfege':
        return solfege
      case 'fret':
        return String(fret)
      case 'none':
        return ''
    }
  }

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / zero persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-4 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{txt.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
            {txt.audioUnsupported}
          </div>
        )}

        {/* Top Control Bar */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Tuning */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                {txt.tuningLabel}
              </label>
              <select
                value={tuning}
                onChange={e => setTuning(e.target.value as BassTuningId)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {(['standard', 'drop-d', 'half-step-down'] as BassTuningId[]).map(id => (
                  <option key={id} value={id}>
                    {txt.tunings[id]}
                  </option>
                ))}
              </select>
            </div>

            {/* Tone */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                {txt.toneLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['finger', 'pick', 'slap', 'synth'] as BassToneId[]).map(id => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTone(id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors border ${
                      tone === id
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {txt.tones[id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Label Mode & Accidentals */}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
                {txt.labelModeLabel} / {txt.accidentalLabel}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {(['note', 'pitchClass', 'solfege', 'fret', 'none'] as BassLabelMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`rounded-md px-2 py-1 text-xs font-medium border transition-colors ${
                      labelMode === mode
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {txt.labelModes[mode]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAccidental('sharp')}
                  className={`rounded-md px-2 py-1 text-xs border transition-colors ${
                    accidental === 'sharp'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {txt.sharpLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setAccidental('flat')}
                  className={`rounded-md px-2 py-1 text-xs border transition-colors ${
                    accidental === 'flat'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {txt.flatLabel}
                </button>
              </div>
            </div>

            {/* Volume / Mute / A4 / Panic */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {txt.volumeLabel}: {Math.round((muted ? 0 : volume) * 100)}%
                </span>
                <span>
                  {txt.a4Label}: {a4Hz} Hz
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  title={muted ? txt.unmute : txt.mute}
                  className="inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-2 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  {muted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={e => {
                    const next = clampVolume(Number(e.target.value))
                    setVolume(next)
                    if (next > 0 && muted) setMuted(false)
                  }}
                  className="flex-1 accent-brand-600"
                  aria-label={txt.volumeLabel}
                />
                <button
                  type="button"
                  onClick={() => {
                    stopPattern()
                    stopAllVoices()
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                >
                  <Square className="w-3 h-3" />
                  {txt.stopAll}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={MIN_A4_HZ}
                  max={MAX_A4_HZ}
                  step={1}
                  value={a4Hz}
                  onChange={e => setA4Hz(clampA4Hz(Number(e.target.value)))}
                  className="flex-1 accent-indigo-600"
                  aria-label={txt.a4Label}
                />
                <button
                  type="button"
                  onClick={() => setA4Hz(DEFAULT_A4_HZ)}
                  className="text-[11px] px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  440
                </button>
              </div>
            </div>
          </div>

          {/* Live Readout Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.nowPlaying}</span>
              {lastPlayed ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-lg bg-brand-600 px-2.5 py-1 text-sm font-bold text-white font-mono">
                    {formatNoteDisplay(lastPlayed.noteName)}
                  </span>
                  <span className="rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                    {txt.stringUnit(lastPlayed.stringNumber)} · {txt.fretUnit(lastPlayed.fret)}
                  </span>
                  <span className="rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-mono text-gray-700 dark:text-gray-300">
                    MIDI {lastPlayed.midi}
                  </span>
                  <span className="rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs font-mono text-gray-700 dark:text-gray-300">
                    {formatFrequency(lastPlayed.frequencyHz)}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-gray-400 dark:text-gray-500">{txt.noActiveNote}</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveFrets([0, 0, 0, 0])}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {txt.resetFrets}
            </button>
          </div>
        </div>

        {/* Interactive 4-String Bass Fretboard */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                {txt.fretboardTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{txt.fretboardHint}</p>
            </div>
            <span className="text-[11px] text-gray-400 dark:text-gray-500 sm:hidden">{txt.scrollHint}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[920px] rounded-xl border border-amber-900/40 bg-gradient-to-b from-stone-900 via-stone-800 to-stone-900 p-3 shadow-inner">
              {/* Fret Number Header */}
              <div className="grid grid-cols-[74px_62px_repeat(15,minmax(0,1fr))] items-center mb-1.5 text-[11px] font-mono text-stone-300">
                <div className="text-center font-sans text-stone-400">String</div>
                <div className="text-center">{txt.openFret}</div>
                {Array.from({ length: DEFAULT_FRET_COUNT }, (_, i) => i + 1).map(fret => (
                  <div
                    key={fret}
                    className={`text-center ${INLAY_FRETS.has(fret) ? 'text-amber-300 font-bold' : 'text-stone-400'}`}
                  >
                    {fret}
                  </div>
                ))}
              </div>

              {/* String Rows */}
              <div className="relative space-y-0">
                {displayOrder.map(stringIndex => {
                  const stringDef = tuningStrings[stringIndex]
                  const row = fretboard[stringIndex]
                  const isVibrating = Boolean(vibratingStrings[stringDef.stringNumber])
                  return (
                    <div
                      key={stringDef.stringNumber}
                      className="relative grid grid-cols-[74px_62px_repeat(15,minmax(0,1fr))] items-center h-12"
                    >
                      {/* String visual wire across frets 0..15 */}
                      <div
                        className={`pointer-events-none absolute left-[74px] right-0 top-1/2 -translate-y-1/2 transition-transform duration-75 ${
                          isVibrating ? 'translate-y-[calc(-50%+1.5px)] brightness-150' : ''
                        }`}
                        style={{
                          height: `${stringDef.gaugePx}px`,
                          background: isVibrating
                            ? 'linear-gradient(90deg, #fde68a, #f59e0b, #fde68a)'
                            : 'linear-gradient(180deg, #e7e5e4 0%, #a8a29e 50%, #78716c 100%)',
                          boxShadow: isVibrating ? '0 0 8px rgba(245, 158, 11, 0.9)' : '0 1px 2px rgba(0,0,0,0.65)',
                        }}
                      />

                      {/* String Header Button (plucks active fret) */}
                      <button
                        type="button"
                        onClick={() => playPosition(stringDef.stringNumber, activeFrets[stringIndex] ?? 0)}
                        className="relative z-10 mr-1.5 flex flex-col items-center justify-center rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600/70 py-1 px-1 text-stone-100 transition-colors"
                        title={`${txt.stringUnit(stringDef.stringNumber)} (${formatNoteDisplay(stringDef.noteName)})`}
                      >
                        <span className="text-[11px] font-bold leading-none">
                          {stringDef.stringNumber} · {formatNoteDisplay(stringDef.noteName)}
                        </span>
                        <span className="text-[10px] font-mono text-amber-300/90 mt-0.5 leading-none">
                          [{stringDef.keyHint}]
                        </span>
                      </button>

                      {/* Fret Cells 0..15 */}
                      {row.map(cell => {
                        const cellKey = `${cell.stringNumber}:${cell.fret}`
                        const isActiveFret = activeFrets[stringIndex] === cell.fret
                        const isLookupMatch = lookupCellSet.has(cellKey)
                        const isPatternHit = patternHighlightCell === cellKey
                        const label = getCellDisplayText(cell.noteName, cell.pitchClass, cell.solfege, cell.fret)

                        return (
                          <button
                            key={cellKey}
                            type="button"
                            onClick={() => playPosition(cell.stringNumber, cell.fret)}
                            className={`relative z-10 h-full flex items-center justify-center group focus:outline-none ${
                              cell.fret === 0
                                ? 'border-r-[5px] border-r-amber-100/90 bg-stone-950/35'
                                : 'border-r border-r-stone-400/50 hover:bg-white/5'
                            }`}
                            title={`${txt.stringUnit(cell.stringNumber)} · ${txt.fretUnit(cell.fret)} — ${formatNoteDisplay(
                              cell.noteName
                            )} (${formatFrequency(cell.frequencyHz)})`}
                          >
                            {/* Inlay dot markers placed behind middle strings */}
                            {stringIndex === 1 && cell.isMarkerFret && !cell.isDoubleMarkerFret && (
                              <span className="pointer-events-none absolute -top-1.5 w-3 h-3 rounded-full bg-amber-200/30" />
                            )}
                            {cell.isDoubleMarkerFret && (stringIndex === 2 || stringIndex === 0) && (
                              <span className="pointer-events-none absolute w-2.5 h-2.5 rounded-full bg-amber-200/35" />
                            )}

                            {/* Note badge */}
                            <span
                              className={`inline-flex items-center justify-center min-w-[28px] h-7 px-1 rounded-full text-[11px] font-mono font-semibold transition-all ${
                                isPatternHit
                                  ? 'bg-emerald-500 text-white scale-110 shadow-[0_0_12px_rgba(16,185,129,0.95)] ring-2 ring-emerald-200'
                                  : isLookupMatch
                                    ? 'bg-amber-400 text-stone-950 scale-105 shadow-[0_0_10px_rgba(251,191,36,0.8)] ring-2 ring-amber-200'
                                    : isActiveFret
                                      ? 'bg-brand-600 text-white shadow-md ring-2 ring-brand-300/80'
                                      : labelMode === 'none'
                                        ? 'opacity-0 group-hover:opacity-100 bg-stone-700/90 text-stone-100'
                                        : 'bg-stone-900/75 text-stone-200/90 border border-stone-600/40 group-hover:bg-stone-700 group-hover:text-white'
                              }`}
                            >
                              {label || formatNoteDisplay(cell.noteName)}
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

          {/* Recent Notes Trail (in memory only) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-1.5 min-h-[26px]">
              <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{txt.recentTitle}:</span>
              {recentNotes.length === 0 ? (
                <span className="text-xs text-gray-400 dark:text-gray-500">{txt.recentEmpty}</span>
              ) : (
                recentNotes.map(item => (
                  <button
                    key={item.seq}
                    type="button"
                    onClick={() => playPosition(item.stringNumber, item.fret, { recordRecent: false })}
                    className="rounded-md bg-gray-100 dark:bg-gray-800 hover:bg-brand-100 dark:hover:bg-brand-900/40 px-2 py-0.5 text-[11px] font-mono text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 transition-colors"
                  >
                    {formatNoteDisplay(item.noteName)}
                    <span className="text-gray-400 ml-1">
                      {item.stringNumber}:{item.fret}
                    </span>
                  </button>
                ))
              )}
            </div>
            {recentNotes.length > 0 && (
              <button
                type="button"
                onClick={() => setRecentNotes([])}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {txt.clearRecent}
              </button>
            )}
          </div>
        </div>

        {/* Bottom Panels: Lookup + Pattern Player */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Position <-> Note Lookup */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{txt.lookupTitle}</h3>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{txt.lookupHint}</p>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={e => setLookupInput(e.target.value)}
                placeholder={txt.lookupPlaceholder}
                className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {lookupInput && (
                <button
                  type="button"
                  onClick={() => setLookupInput('')}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  {txt.lookupClear}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_LOOKUP_NOTES.map(note => (
                <button
                  key={note}
                  type="button"
                  onClick={() => setLookupInput(note)}
                  className={`rounded-md px-2 py-1 text-xs font-mono border transition-colors ${
                    lookupInput.trim().toUpperCase() === note.toUpperCase()
                      ? 'bg-amber-400 text-stone-950 border-amber-500 font-semibold'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                  }`}
                >
                  {formatNoteDisplay(note)}
                </button>
              ))}
            </div>

            <div className="pt-1 min-h-[52px]">
              {lookupResult.status === 'invalid' && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{txt.lookupInvalid}</p>
              )}
              {lookupResult.status === 'nomatch' && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{txt.lookupNoMatch}</p>
              )}
              {lookupResult.status === 'ok' && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
                    {txt.lookupMatchCount(lookupResult.matches.length)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lookupResult.matches.map(m => (
                      <button
                        key={`${m.stringNumber}:${m.fret}`}
                        type="button"
                        onClick={() => playPosition(m.stringNumber, m.fret)}
                        className="rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 px-2.5 py-1 text-xs font-mono text-amber-900 dark:text-amber-100 transition-colors"
                      >
                        {txt.stringUnit(m.stringNumber)} · {txt.fretUnit(m.fret)} — {formatNoteDisplay(m.noteName)} (
                        {formatFrequency(m.frequencyHz)})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bassline Pattern Player */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{txt.patternTitle}</h3>
              </div>
              {isPlayingPattern && (
                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                  {txt.stepLabel(currentStepIndex + 1, patternDef.totalSteps)}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{txt.patternHint}</p>

            {/* Pattern Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BASS_PATTERNS.map(p => {
                const meta = txt.patterns[p.id]
                const selected = patternId === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPatternId(p.id)
                      setBpm(p.recommendedBpm)
                      patternCursorRef.current = 0
                    }}
                    className={`rounded-xl border p-2.5 text-left transition-colors ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">{meta.name}</div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{meta.desc}</div>
                  </button>
                )
              })}
            </div>

            {/* Root, BPM, Play Controls */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">{txt.patternRootLabel}</span>
                <select
                  value={patternRoot}
                  onChange={e => setPatternRoot(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-xs font-mono text-gray-900 dark:text-gray-100"
                >
                  {PATTERN_ROOT_OPTIONS.map(r => (
                    <option key={r} value={r}>
                      {formatNoteDisplay(r)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {txt.bpmLabel}: <strong className="font-mono text-gray-900 dark:text-gray-100">{bpm}</strong>
                </span>
                <input
                  type="range"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  step={1}
                  value={bpm}
                  onChange={e => setBpm(clampBpm(Number(e.target.value)))}
                  className="flex-1 accent-emerald-600"
                />
              </div>

              <button
                type="button"
                onClick={() => setLoopPattern(l => !l)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  loopPattern
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                {txt.loopLabel}
              </button>

              <button
                type="button"
                onClick={handleTogglePattern}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors ${
                  isPlayingPattern ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isPlayingPattern ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlayingPattern ? txt.stopPattern : txt.playPattern}
              </button>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcut Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Keyboard className="w-4 h-4 text-brand-500" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{txt.shortcutsTitle}</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-gray-600 dark:text-gray-300">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">{txt.shortcutDigits}</div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">{txt.shortcutLowRows}</div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">{txt.shortcutHighRows}</div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 px-3 py-2">{txt.shortcutTransport}</div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
