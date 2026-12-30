import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  A4_PRESETS,
  DEFAULT_A4_HZ,
  DEFAULT_BPM,
  DEFAULT_STOP_COUNT,
  DEFAULT_VIBRATO_DEPTH_CENTS,
  DEFAULT_VIBRATO_RATE_HZ,
  DEFAULT_VOLUME,
  MAX_A4_HZ,
  MAX_BPM,
  MIN_A4_HZ,
  MIN_BPM,
  VIOLIN_MELODIES,
  VIOLIN_TONES,
  type AccidentalMode,
  type ViolinLabelMode,
  type ViolinMelodyId,
  type ViolinPositionCell,
  type ViolinToneId,
  buildViolinFingerboard,
  buildViolinKeyboardMap,
  clampA4Hz,
  clampBpm,
  clampVolume,
  findViolinPositionsByNote,
  formatFrequency,
  formatNoteDisplay,
  getViolinOpenStrings,
  getViolinPositionInfo,
  resolveViolinMelody,
} from '../../lib/virtualViolin'
import {
  Eye,
  EyeOff,
  Keyboard,
  ListMusic,
  Play,
  Repeat,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  toneLabel: string
  tones: Record<ViolinToneId, string>
  labelModeLabel: string
  labelModes: Record<ViolinLabelMode, string>
  showNotes: string
  hideNotes: string
  accidentalLabel: string
  sharpLabel: string
  flatLabel: string
  a4Label: string
  vibratoLabel: string
  vibratoOn: string
  vibratoOff: string
  volumeLabel: string
  mute: string
  unmute: string
  stopAll: string
  nowPlaying: string
  noActiveNote: string
  stringUnit: (num: number) => string
  stopUnit: (stop: number) => string
  openLabel: string
  fingerLabel: (f: number | null) => string
  positionZones: Record<'open' | '1st' | '3rd+' | '5th+', string>
  fingerboardTitle: string
  fingerboardHint: string
  scrollHint: string
  tapeLegend: string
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
  melodyTitle: string
  melodyHint: string
  bpmLabel: string
  playMelody: string
  stopMelody: string
  loopLabel: string
  noteProgress: (cur: number, total: number) => string
  melodies: Record<ViolinMelodyId, { name: string; desc: string }>
  shortcutsTitle: string
  shortcutDigits: string
  shortcutStringsLow: string
  shortcutStringsHigh: string
  shortcutTransport: string
  audioUnsupported: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成小提琴音色（锯齿波 + 低通滤波 + 慢起音包络 + 可选揉弦 Vibrato），无外部音频、无网络请求、不写入 localStorage（仅本页内存运行）。',
    toneLabel: '音色 / 奏法',
    tones: {
      'arco-warm': '温暖拉弦 Arco',
      'arco-bright': '明亮独奏 Bright',
      pizzicato: '拨弦 Pizzicato',
    },
    labelModeLabel: '指板标注',
    labelModes: {
      note: '音名+八度',
      pitchClass: '音名',
      solfege: '唱名',
      finger: '指法 0–4',
      none: '隐藏',
    },
    showNotes: '显示音名',
    hideNotes: '隐藏音名',
    accidentalLabel: '升降号',
    sharpLabel: '升号 ♯',
    flatLabel: '降号 ♭',
    a4Label: 'A4 基准',
    vibratoLabel: '揉弦',
    vibratoOn: '揉弦开',
    vibratoOff: '揉弦关',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stopAll: '止音',
    nowPlaying: '当前音符',
    noActiveNote: '点击或按住指板任意位置即可拉奏发声',
    stringUnit: n => `${n} 弦`,
    stopUnit: s => (s === 0 ? '空弦' : `${s} 品位`),
    openLabel: '空弦',
    fingerLabel: f => (f === null ? '高把位' : f === 0 ? '空弦 (0)' : `${f} 指`),
    positionZones: {
      open: '空弦',
      '1st': '第一把位',
      '3rd+': '第三把位+',
      '5th+': '高把位',
    },
    fingerboardTitle: '小提琴四弦指板（G3–D4–A4–E5）',
    fingerboardHint: '上方为 1 弦（E5 最细），下方为 4 弦（G3 最粗）。按住持续拉奏，松开自然收弓；金色竖线为一把位常用指位参考（2/4/5/7 半音）。',
    scrollHint: '窄屏可左右滑动查看完整 12 半音音域指板',
    tapeLegend: '金线：一把位指位胶带（2/4/5/7）· 双线：八度（12）',
    recentTitle: '最近演奏（仅内存）',
    recentEmpty: '暂无记录',
    clearRecent: '清空',
    lookupTitle: '把位位置 ↔ 音名互查',
    lookupHint: '输入音名（如 C5、A4、F#4、Bb4）或音级（如 C、G、D），高亮指板上全部对应位置，点击结果即可试奏。',
    lookupPlaceholder: '例如：C5、A4、F#4、G',
    lookupClear: '清除',
    lookupNoMatch: '当前 0–12 半音指板范围内无此音高',
    lookupInvalid: '请输入合法音名（如 G3、C5、F#4 或音级 A）',
    lookupMatchCount: n => `共找到 ${n} 个位置`,
    melodyTitle: '公版旋律示例播放',
    melodyHint: '仅内置公版练习曲目，播放时实时高亮指板位置与音符序列；点击下方任意音符也可单独试奏。',
    bpmLabel: '速度 BPM',
    playMelody: '播放示例',
    stopMelody: '停止播放',
    loopLabel: '循环',
    noteProgress: (cur, total) => `第 ${cur}/${total} 音`,
    melodies: {
      twinkle: { name: '小星星', desc: 'A 大调一把位（公版民谣）' },
      'ode-to-joy': { name: '欢乐颂', desc: 'D 大调一把位（贝多芬，公版）' },
      'mary-lamb': { name: '玛丽有只小羊羔', desc: 'D 大调入门练习（公版童谣）' },
      'frere-jacques': { name: '两只老虎', desc: 'D 大调三弦衔接（公版民谣）' },
    },
    shortcutsTitle: '键盘演奏快捷键',
    shortcutDigits: '1 / 2 / 3 / 4：按住/轻按拉奏 G3 / D4 / A4 / E5 空弦',
    shortcutStringsLow: 'Z–N：4 弦(G) ｜ A–H：3 弦(D)（0/2/3/4/5/7 半音）',
    shortcutStringsHigh: 'Q–Y：2 弦(A) ｜ U–]：1 弦(E)（0/2/3/4/5/7 半音）',
    shortcutTransport: 'Space：播放/停止旋律 ｜ Esc：立即止音',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法合成声音，但指板音名查询与把位推导仍可正常使用。',
  },
  'en-US': {
    privacyNote: 'Pure client-side Web Audio violin synthesis (sawtooth + low-pass filter + slow bowed envelope + optional vibrato). Zero external audio, zero network requests, and zero localStorage persistence (in-memory only).',
    toneLabel: 'Tone / Articulation',
    tones: {
      'arco-warm': 'Warm Arco',
      'arco-bright': 'Solo Bright',
      pizzicato: 'Pizzicato',
    },
    labelModeLabel: 'Labels',
    labelModes: {
      note: 'Note+Oct',
      pitchClass: 'Note',
      solfege: 'Solfege',
      finger: 'Finger 0–4',
      none: 'Hide',
    },
    showNotes: 'Show Notes',
    hideNotes: 'Hide Notes',
    accidentalLabel: 'Accidentals',
    sharpLabel: 'Sharp ♯',
    flatLabel: 'Flat ♭',
    a4Label: 'A4 Ref',
    vibratoLabel: 'Vibrato',
    vibratoOn: 'Vibrato On',
    vibratoOff: 'Vibrato Off',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stopAll: 'Stop',
    nowPlaying: 'Active Note',
    noActiveNote: 'Click or press-and-hold any fingerboard position to bow',
    stringUnit: n => `String ${n}`,
    stopUnit: s => (s === 0 ? 'Open' : `Stop +${s}`),
    openLabel: 'Open',
    fingerLabel: f => (f === null ? 'Upper Pos.' : f === 0 ? 'Open (0)' : `Finger ${f}`),
    positionZones: {
      open: 'Open',
      '1st': '1st Pos.',
      '3rd+': '3rd+ Pos.',
      '5th+': 'Upper Pos.',
    },
    fingerboardTitle: 'Violin Fingerboard (G3–D4–A4–E5)',
    fingerboardHint: 'Top row is 1st string (E5, thinnest); bottom is 4th string (G3, thickest). Press and hold to sustain bowed notes; release to taper off. Gold lines mark classic 1st-position finger guides.',
    scrollHint: 'Swipe horizontally on narrow screens to view the full 12-semitone range',
    tapeLegend: 'Gold lines: 1st-position guides (+2/+4/+5/+7) · Double: octave (+12)',
    recentTitle: 'Recent Notes (In-Memory)',
    recentEmpty: 'No notes played yet',
    clearRecent: 'Clear',
    lookupTitle: 'Position ↔ Note Lookup',
    lookupHint: 'Enter a scientific note (e.g., C5, A4, F#4, Bb4) or pitch class (e.g., C, G, D) to highlight every matching position and click to audition.',
    lookupPlaceholder: 'e.g. C5, A4, F#4, G',
    lookupClear: 'Clear',
    lookupNoMatch: 'No matching pitch inside the 0–12 semitone range',
    lookupInvalid: 'Enter a valid note name (e.g., G3, C5, F#4, or pitch class A)',
    lookupMatchCount: n => `${n} position${n === 1 ? '' : 's'} found`,
    melodyTitle: 'Public-Domain Melody Player',
    melodyHint: 'Built-in public-domain tunes only. Highlights fingerboard positions in real time; click any note chip below to audition individually.',
    bpmLabel: 'Tempo BPM',
    playMelody: 'Play Melody',
    stopMelody: 'Stop',
    loopLabel: 'Loop',
    noteProgress: (cur, total) => `Note ${cur}/${total}`,
    melodies: {
      twinkle: { name: 'Twinkle, Twinkle, Little Star', desc: 'A Major, 1st position (public domain)' },
      'ode-to-joy': { name: 'Ode to Joy', desc: 'D Major, 1st position (Beethoven, public domain)' },
      'mary-lamb': { name: 'Mary Had a Little Lamb', desc: 'D Major beginner tune (public domain)' },
      'frere-jacques': { name: 'Frère Jacques', desc: 'D Major across G/D/A strings (public domain)' },
    },
    shortcutsTitle: 'Keyboard Shortcuts',
    shortcutDigits: '1 / 2 / 3 / 4: Hold/tap open strings G3 / D4 / A4 / E5',
    shortcutStringsLow: 'Z–N: G string ｜ A–H: D string (stops 0/2/3/4/5/7)',
    shortcutStringsHigh: 'Q–Y: A string ｜ U–]: E string (stops 0/2/3/4/5/7)',
    shortcutTransport: 'Space: Play/Stop melody ｜ Esc: Stop all sound',
    audioUnsupported: 'Web Audio API is unavailable in this browser. Fingerboard lookup and pitch calculation still work normally.',
  },
  'ja-JP': {
    privacyNote: '純フロントエンドの Web Audio リアルタイム合成（ノコギリ波＋ローパスフィルタ＋遅い立ち上がり＋ビブラート切替対応）。外部音源なし、通信なし、localStorage 保存なし（メモリ上のみで動作）。',
    toneLabel: '音色・奏法',
    tones: {
      'arco-warm': 'ウォーム弓奏 (Arco)',
      'arco-bright': 'ブライト独奏',
      pizzicato: 'ピッツィカート',
    },
    labelModeLabel: '指板ラベル',
    labelModes: {
      note: '音名+オクターブ',
      pitchClass: '音名',
      solfege: '階名',
      finger: '指番号 0–4',
      none: '非表示',
    },
    showNotes: '音名表示',
    hideNotes: '音名非表示',
    accidentalLabel: '変化記号',
    sharpLabel: 'シャープ ♯',
    flatLabel: 'フラット ♭',
    a4Label: 'A4 基準',
    vibratoLabel: 'ビブラート',
    vibratoOn: 'ビブラート ON',
    vibratoOff: 'ビブラート OFF',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stopAll: '消音',
    nowPlaying: '発音中',
    noActiveNote: '指板をクリックまたは長押しして演奏してください',
    stringUnit: n => `${n} 弦`,
    stopUnit: s => (s === 0 ? '開放弦' : `+${s} 半音`),
    openLabel: '開放',
    fingerLabel: f => (f === null ? 'ハイポジ' : f === 0 ? '開放 (0)' : `${f} の指`),
    positionZones: {
      open: '開放弦',
      '1st': '第1ポジション',
      '3rd+': '第3ポジション+',
      '5th+': 'ハイポジション',
    },
    fingerboardTitle: 'バイオリン指板（G3–D4–A4–E5）',
    fingerboardHint: '上が1弦（E5・最も細い）、下が4弦（G3・最も太い）。押し続けている間は弓奏が持続し、離すと自然に減衰します。金色の線は第1ポジションの目安です。',
    scrollHint: '画面が狭い場合は左右にスクロールして全12半音を表示できます',
    tapeLegend: '金線：第1ポジション目安（+2/+4/+5/+7）・二重線：オクターブ（+12）',
    recentTitle: '最近の演奏（メモリのみ）',
    recentEmpty: '履歴はありません',
    clearRecent: 'クリア',
    lookupTitle: 'ポジション ↔ 音名検索',
    lookupHint: '音名（例：C5、A4、F#4、Bb4）または音級（例：C、G、D）を入力して一致するポジションをハイライト。クリックで試奏できます。',
    lookupPlaceholder: '例：C5、A4、F#4、G',
    lookupClear: 'クリア',
    lookupNoMatch: '現在の 0〜12 半音範囲に該当する音高がありません',
    lookupInvalid: '有効な音名を入力してください（例：G3、C5、F#4、A）',
    lookupMatchCount: n => `${n} 箇所見つかりました`,
    melodyTitle: 'パブリックドメイン楽曲再生',
    melodyHint: 'パブリックドメインの練習曲のみ収録。再生中は指板位置と音符リストをリアルタイムでハイライトします。',
    bpmLabel: 'テンポ BPM',
    playMelody: '再生',
    stopMelody: '停止',
    loopLabel: 'ループ',
    noteProgress: (cur, total) => `${cur}/${total} 音目`,
    melodies: {
      twinkle: { name: 'きらきら星', desc: 'イ長調 第1ポジション（公有民謡）' },
      'ode-to-joy': { name: '歓喜の歌', desc: 'ニ長調 第1ポジション（ベートーヴェン）' },
      'mary-lamb': { name: 'メリーさんの羊', desc: 'ニ長調 入門曲（パブリックドメイン）' },
      'frere-jacques': { name: 'フレール・ジャック', desc: 'ニ長調 G/D/A 弦（パブリックドメイン）' },
    },
    shortcutsTitle: 'キーボードショートカット',
    shortcutDigits: '1 / 2 / 3 / 4：開放弦 G3 / D4 / A4 / E5 を演奏',
    shortcutStringsLow: 'Z–N：4弦(G) ｜ A–H：3弦(D)（0/2/3/4/5/7 半音）',
    shortcutStringsHigh: 'Q–Y：2弦(A) ｜ U–]：1弦(E)（0/2/3/4/5/7 半音）',
    shortcutTransport: 'Space：再生/停止 ｜ Esc：すべて消音',
    audioUnsupported: 'お使いのブラウザは Web Audio API に対応していませんが、音名検索・ポジション計算は利用できます。',
  },
}

interface RecentViolinNote {
  seq: number
  stringNumber: number
  stop: number
  noteName: string
  frequencyHz: number
  midi: number
  fingerHint: number | null
  positionZone: 'open' | '1st' | '3rd+' | '5th+'
}

interface ActiveVoice {
  stop: (immediate?: boolean) => void
  released: boolean
}

export default function VirtualViolin() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  const [tone, setTone] = useState<ViolinToneId>('arco-warm')
  const [labelMode, setLabelMode] = useState<ViolinLabelMode>('note')
  const [accidental, setAccidental] = useState<AccidentalMode>('sharp')
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [vibratoEnabled, setVibratoEnabled] = useState<boolean>(true)
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)

  const [activeKeyId, setActiveKeyId] = useState<string | null>(null)
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({})
  const [lastPlayed, setLastPlayed] = useState<RecentViolinNote | null>(null)
  const [recentNotes, setRecentNotes] = useState<RecentViolinNote[]>([])
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  // Position <-> note lookup
  const [lookupInput, setLookupInput] = useState<string>('')

  // Public-domain melody playback
  const [melodyId, setMelodyId] = useState<ViolinMelodyId>('twinkle')
  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [loopMelody, setLoopMelody] = useState<boolean>(true)
  const [isPlayingMelody, setIsPlayingMelody] = useState<boolean>(false)
  const [currentMelodyIndex, setCurrentMelodyIndex] = useState<number>(-1)
  const [melodyHighlightKey, setMelodyHighlightKey] = useState<string | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const activeVoicesRef = useRef<Set<ActiveVoice>>(new Set())
  const heldVoicesRef = useRef<Map<string, ActiveVoice>>(new Map())
  const vibTimersRef = useRef<Map<number, number>>(new Map())
  const noteSeqRef = useRef<number>(1)
  const melodyTimerRef = useRef<number | null>(null)
  const melodyCursorRef = useRef<number>(0)

  const openStrings = useMemo(
    () => getViolinOpenStrings(accidental, a4Hz),
    [accidental, a4Hz]
  )
  const fingerboard = useMemo(
    () => buildViolinFingerboard(DEFAULT_STOP_COUNT, accidental, a4Hz),
    [accidental, a4Hz]
  )
  const keyboardMap = useMemo(() => buildViolinKeyboardMap(), [])

  // Visual top-to-bottom order matching violin notation/tab: String 1 (E5) on top -> String 4 (G3) on bottom
  const displayOrder = useMemo(() => [3, 2, 1, 0], [])

  const lookupResult = useMemo(() => {
    const trimmed = lookupInput.trim()
    if (!trimmed) return { status: 'empty' as const, matches: [] as ViolinPositionCell[] }
    const matches = findViolinPositionsByNote(trimmed, accidental, a4Hz, DEFAULT_STOP_COUNT)
    if (matches.length === 0) {
      const isSyntaxValid = /^([A-Ga-g])([#b♯♭]?)(-?\d)?$/.test(trimmed)
      return {
        status: isSyntaxValid ? ('nomatch' as const) : ('invalid' as const),
        matches: [] as ViolinPositionCell[],
      }
    }
    return { status: 'ok' as const, matches }
  }, [lookupInput, accidental, a4Hz])

  const lookupCellSet = useMemo(() => {
    const set = new Set<string>()
    for (const m of lookupResult.matches) {
      set.add(`${m.stringNumber}:${m.stop}`)
    }
    return set
  }, [lookupResult.matches])

  const melodyDef = useMemo(
    () => VIOLIN_MELODIES.find(m => m.id === melodyId) ?? VIOLIN_MELODIES[0],
    [melodyId]
  )
  const melodyNotes = useMemo(
    () => resolveViolinMelody(melodyId, accidental, a4Hz),
    [melodyId, accidental, a4Hz]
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
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 3.5
      compressor.attack.value = 0.008
      compressor.release.value = 0.16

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

  const stopAllVoices = useCallback((immediate = true) => {
    activeVoicesRef.current.forEach(voice => {
      try {
        voice.stop(immediate)
      } catch {
        // Ignore already-stopped nodes
      }
    })
    activeVoicesRef.current.clear()
    heldVoicesRef.current.clear()
    setActiveKeyId(null)
  }, [])

  const triggerStringVibration = useCallback((stringNumber: number, holdMs: number = 420) => {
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
    }, holdMs)
    vibTimersRef.current.set(stringNumber, timer)
  }, [])

  const startViolinVoice = useCallback(
    (frequencyHz: number, sustainUntilRelease: boolean, durationOverrideSec?: number): ActiveVoice | null => {
      if (muted || volume <= 0 || !Number.isFinite(frequencyHz) || frequencyHz <= 0) return null
      const ctx = ensureAudioGraph()
      const master = masterGainRef.current
      if (!ctx || !master) return null

      const cfg = VIOLIN_TONES[tone]
      const now = ctx.currentTime
      const peakGain = cfg.masterGain * 0.42

      const bodyEq = ctx.createBiquadFilter()
      bodyEq.type = 'peaking'
      bodyEq.frequency.value = cfg.bodyResonanceHz
      bodyEq.Q.value = 1.6
      bodyEq.gain.value = cfg.bodyResonanceGainDb

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = cfg.filterQ
      if (cfg.isBowed) {
        filter.frequency.setValueAtTime(Math.max(400, cfg.filterCutoffHz * 0.65), now)
        filter.frequency.linearRampToValueAtTime(cfg.filterPeakHz, now + cfg.attackSec)
        filter.frequency.setTargetAtTime(cfg.filterCutoffHz, now + cfg.attackSec, 0.18)
      } else {
        filter.frequency.setValueAtTime(cfg.filterPeakHz, now)
        filter.frequency.exponentialRampToValueAtTime(cfg.filterCutoffHz, now + 0.24)
      }

      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(peakGain, now + cfg.attackSec)
      if (cfg.isBowed) {
        env.gain.exponentialRampToValueAtTime(
          Math.max(0.0008, peakGain * cfg.sustainLevel),
          now + cfg.attackSec + cfg.decaySec
        )
      } else {
        env.gain.exponentialRampToValueAtTime(0.0001, now + cfg.attackSec + cfg.decaySec + cfg.releaseSec)
      }

      const oscMain = ctx.createOscillator()
      oscMain.type = cfg.oscType
      oscMain.frequency.setValueAtTime(frequencyHz, now)

      const oscChorus = ctx.createOscillator()
      oscChorus.type = cfg.chorusOscType
      oscChorus.frequency.setValueAtTime(frequencyHz, now)
      oscChorus.detune.setValueAtTime(cfg.chorusDetuneCents, now)
      const chorusGain = ctx.createGain()
      chorusGain.gain.value = cfg.chorusGainRatio

      const oscOvertone = ctx.createOscillator()
      oscOvertone.type = 'sine'
      oscOvertone.frequency.setValueAtTime(Math.min(18000, frequencyHz * 2), now)
      const overtoneGain = ctx.createGain()
      overtoneGain.gain.value = cfg.overtoneGainRatio

      let lfo: OscillatorNode | null = null
      let lfoGain: GainNode | null = null
      if (cfg.isBowed && vibratoEnabled) {
        lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.setValueAtTime(DEFAULT_VIBRATO_RATE_HZ, now)
        lfoGain = ctx.createGain()
        // Smooth delayed vibrato onset like a real violinist bowing into a note
        lfoGain.gain.setValueAtTime(0, now)
        lfoGain.gain.linearRampToValueAtTime(DEFAULT_VIBRATO_DEPTH_CENTS, now + 0.24)
        lfo.connect(lfoGain)
        lfoGain.connect(oscMain.detune)
        lfoGain.connect(oscChorus.detune)
        lfo.start(now)
      }

      oscMain.connect(bodyEq)
      oscChorus.connect(chorusGain)
      chorusGain.connect(bodyEq)
      oscOvertone.connect(overtoneGain)
      overtoneGain.connect(bodyEq)
      bodyEq.connect(filter)
      filter.connect(env)
      env.connect(master)

      let autoReleaseTimer: number | null = null
      const startedAtMs = Date.now()
      const minHoldMs = cfg.isBowed ? 240 : 120

      const voice: ActiveVoice = {
        released: false,
        stop: (immediate = false) => {
          if (voice.released) return
          voice.released = true
          if (autoReleaseTimer !== null) {
            window.clearTimeout(autoReleaseTimer)
            autoReleaseTimer = null
          }
          const finishRelease = () => {
            try {
              const tNow = ctx.currentTime
              const rel = immediate ? Math.min(0.08, cfg.releaseSec) : cfg.releaseSec
              env.gain.cancelScheduledValues(tNow)
              env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), tNow)
              env.gain.exponentialRampToValueAtTime(0.0001, tNow + rel)
              const stopAt = tNow + rel + 0.04
              oscMain.stop(stopAt)
              oscChorus.stop(stopAt)
              oscOvertone.stop(stopAt)
              if (lfo) lfo.stop(stopAt)
            } catch {
              // Ignore already-stopped nodes
            }
            activeVoicesRef.current.delete(voice)
          }
          if (!immediate && cfg.isBowed) {
            const elapsed = Date.now() - startedAtMs
            if (elapsed < minHoldMs) {
              window.setTimeout(finishRelease, minHoldMs - elapsed)
              return
            }
          }
          finishRelease()
        },
      }

      const cleanupTimerMs = cfg.isBowed
        ? sustainUntilRelease
          ? 8500
          : Math.max(220, Math.min(4000, (durationOverrideSec ?? cfg.defaultHoldSec) * 1000))
        : (cfg.attackSec + cfg.decaySec + cfg.releaseSec + 0.08) * 1000

      oscMain.start(now)
      oscChorus.start(now)
      oscOvertone.start(now)
      activeVoicesRef.current.add(voice)

      autoReleaseTimer = window.setTimeout(() => {
        voice.stop(false)
      }, cleanupTimerMs)

      return voice
    },
    [ensureAudioGraph, muted, tone, vibratoEnabled, volume]
  )

  const recordPlayed = useCallback((info: ViolinPositionCell) => {
    const entry: RecentViolinNote = {
      seq: noteSeqRef.current++,
      stringNumber: info.stringNumber,
      stop: info.stop,
      noteName: info.noteName,
      frequencyHz: info.frequencyHz,
      midi: info.midi,
      fingerHint: info.fingerHint,
      positionZone: info.positionZone,
    }
    setLastPlayed(entry)
    setRecentNotes(prev => [entry, ...prev].slice(0, 12))
  }, [])

  const playOneShot = useCallback(
    (stringNumber: number, stop: number, durationOverrideSec?: number) => {
      const info = getViolinPositionInfo(stringNumber, stop, accidental, a4Hz)
      if (!info) return
      const keyId = `${stringNumber}:${stop}`
      setActiveKeyId(keyId)
      triggerStringVibration(stringNumber, Math.max(320, (durationOverrideSec ?? 0.45) * 1000))
      recordPlayed(info)
      startViolinVoice(info.frequencyHz, false, durationOverrideSec)
      window.setTimeout(() => {
        setActiveKeyId(prev => (prev === keyId ? null : prev))
      }, Math.max(180, (durationOverrideSec ?? 0.35) * 700))
    },
    [a4Hz, accidental, recordPlayed, startViolinVoice, triggerStringVibration]
  )

  const handlePressStart = useCallback(
    (stringNumber: number, stop: number) => {
      const info = getViolinPositionInfo(stringNumber, stop, accidental, a4Hz)
      if (!info) return
      const keyId = `${stringNumber}:${stop}`
      const existing = heldVoicesRef.current.get(keyId)
      if (existing) {
        existing.stop(true)
        heldVoicesRef.current.delete(keyId)
      }
      setActiveKeyId(keyId)
      triggerStringVibration(stringNumber, 1200)
      recordPlayed(info)
      const voice = startViolinVoice(info.frequencyHz, true)
      if (voice) heldVoicesRef.current.set(keyId, voice)
    },
    [a4Hz, accidental, recordPlayed, startViolinVoice, triggerStringVibration]
  )

  const handlePressEnd = useCallback((stringNumber: number, stop: number) => {
    const keyId = `${stringNumber}:${stop}`
    const voice = heldVoicesRef.current.get(keyId)
    if (voice) {
      voice.stop(false)
      heldVoicesRef.current.delete(keyId)
    }
    setActiveKeyId(prev => (prev === keyId ? null : prev))
  }, [])

  const stopMelody = useCallback(() => {
    if (melodyTimerRef.current !== null) {
      window.clearTimeout(melodyTimerRef.current)
      melodyTimerRef.current = null
    }
    setIsPlayingMelody(false)
    setCurrentMelodyIndex(-1)
    setMelodyHighlightKey(null)
  }, [])

  const startMelody = useCallback(() => {
    stopMelody()
    if (melodyNotes.length === 0) return
    setIsPlayingMelody(true)
    melodyCursorRef.current = 0

    const scheduleNext = () => {
      const idx = melodyCursorRef.current
      if (idx >= melodyNotes.length) {
        if (loopMelody) {
          melodyCursorRef.current = 0
        } else {
          stopMelody()
          return
        }
      }
      const safeIdx = melodyCursorRef.current
      const note = melodyNotes[safeIdx]
      if (!note) {
        stopMelody()
        return
      }
      const beatMs = (60 / clampBpm(bpm)) * 1000
      const noteMs = Math.max(120, note.beats * beatMs)
      setCurrentMelodyIndex(safeIdx)
      setMelodyHighlightKey(`${note.stringNumber}:${note.stop}`)
      playOneShot(note.stringNumber, note.stop, Math.max(0.22, (noteMs * 0.88) / 1000))

      melodyCursorRef.current = safeIdx + 1
      melodyTimerRef.current = window.setTimeout(scheduleNext, noteMs)
    }

    scheduleNext()
  }, [bpm, loopMelody, melodyNotes, playOneShot, stopMelody])

  const handleSelectMelody = useCallback(
    (nextId: ViolinMelodyId) => {
      stopMelody()
      setMelodyId(nextId)
      const def = VIOLIN_MELODIES.find(m => m.id === nextId)
      if (def) setBpm(def.recommendedBpm)
    },
    [stopMelody]
  )

  useEffect(() => {
    if (isPlayingMelody) {
      stopMelody()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [melodyId])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return
      }
      if (e.repeat) return

      if (e.code === 'Escape') {
        e.preventDefault()
        stopMelody()
        stopAllVoices(true)
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        if (isPlayingMelody) stopMelody()
        else startMelody()
        return
      }
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
        const map: Record<string, number> = { Digit1: 4, Digit2: 3, Digit3: 2, Digit4: 1 }
        const sNum = map[e.code]
        e.preventDefault()
        handlePressStart(sNum, 0)
        return
      }
      const mapped = keyboardMap.find(k => k.code === e.code)
      if (mapped) {
        e.preventDefault()
        handlePressStart(mapped.stringNumber, mapped.stop)
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
        const map: Record<string, number> = { Digit1: 4, Digit2: 3, Digit3: 2, Digit4: 1 }
        handlePressEnd(map[e.code], 0)
        return
      }
      const mapped = keyboardMap.find(k => k.code === e.code)
      if (mapped) {
        handlePressEnd(mapped.stringNumber, mapped.stop)
      }
    }

    const onWindowBlur = () => {
      stopAllVoices(true)
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onWindowBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [handlePressEnd, handlePressStart, isPlayingMelody, keyboardMap, startMelody, stopAllVoices, stopMelody])

  useEffect(() => {
    const timers = vibTimersRef.current
    return () => {
      if (melodyTimerRef.current !== null) window.clearTimeout(melodyTimerRef.current)
      timers.forEach(timer => window.clearTimeout(timer))
      timers.clear()
      activeVoicesRef.current.forEach(v => {
        try {
          v.stop(true)
        } catch {
          // ignore
        }
      })
      activeVoicesRef.current.clear()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  const renderCellLabel = (cell: ViolinPositionCell): string => {
    if (labelMode === 'none') return ''
    if (labelMode === 'note') return formatNoteDisplay(cell.noteName)
    if (labelMode === 'pitchClass') return formatNoteDisplay(cell.pitchClass)
    if (labelMode === 'solfege') return cell.solfege
    if (labelMode === 'finger') {
      return cell.fingerHint === null ? `+${cell.stop}` : String(cell.fingerHint)
    }
    return ''
  }

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy / offline badge */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p>{t.privacyNote}</p>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Tone selector */}
            <div className="space-y-1.5 lg:col-span-4">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.toneLabel}</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['arco-warm', 'arco-bright', 'pizzicato'] as ViolinToneId[]).map(id => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTone(id)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      tone === id
                        ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t.tones[id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Label & note visibility */}
            <div className="space-y-1.5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.labelModeLabel}</label>
                <button
                  type="button"
                  onClick={() => setLabelMode(prev => (prev === 'none' ? 'note' : 'none'))}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {labelMode === 'none' ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {labelMode === 'none' ? t.showNotes : t.hideNotes}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['note', 'pitchClass', 'solfege', 'finger', 'none'] as ViolinLabelMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      labelMode === mode
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t.labelModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Accidental & Vibrato */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.accidentalLabel}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAccidental('sharp')}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      accidental === 'sharp'
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.sharpLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccidental('flat')}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
                      accidental === 'flat'
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.flatLabel}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.vibratoLabel}</label>
                <button
                  type="button"
                  onClick={() => setVibratoEnabled(v => !v)}
                  disabled={tone === 'pizzicato'}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    vibratoEnabled && tone !== 'pizzicato'
                      ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <Waves className="h-3.5 w-3.5" />
                  {vibratoEnabled ? t.vibratoOn : t.vibratoOff}
                </button>
              </div>
            </div>
          </div>

          {/* Second row: A4 calibration + Volume + Stop */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{t.a4Label}</span>
              {A4_PRESETS.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setA4Hz(preset)}
                  className={`rounded-md border px-2 py-1 font-mono text-xs transition ${
                    a4Hz === preset
                      ? 'border-amber-500 bg-amber-500 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {preset} Hz
                </button>
              ))}
              <input
                type="number"
                min={MIN_A4_HZ}
                max={MAX_A4_HZ}
                step={1}
                value={a4Hz}
                onChange={e => setA4Hz(clampA4Hz(Number(e.target.value)))}
                className="w-20 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                aria-label={t.a4Label}
              />
            </div>

            <div className="flex flex-1 min-w-[200px] items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                title={muted ? t.unmute : t.mute}
                aria-label={muted ? t.unmute : t.mute}
              >
                {muted || volume === 0 ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.volumeLabel}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={e => {
                  const val = clampVolume(Number(e.target.value))
                  setVolume(val)
                  if (val > 0 && muted) setMuted(false)
                }}
                className="h-1.5 flex-1 cursor-pointer accent-amber-500"
              />
              <span className="w-9 text-right font-mono text-xs text-slate-600 dark:text-slate-300">
                {muted ? '0%' : `${Math.round(volume * 100)}%`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                stopMelody()
                stopAllVoices(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Square className="h-3.5 w-3.5" />
              {t.stopAll}
            </button>
          </div>
        </div>

        {/* Now Playing Readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 px-4 py-3 dark:border-amber-900/50 dark:from-amber-950/30 dark:via-slate-900 dark:to-amber-950/30">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              {t.nowPlaying}
            </span>
            {lastPlayed ? (
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  {formatNoteDisplay(lastPlayed.noteName)}
                </span>
                <span className="font-mono text-sm text-amber-700 dark:text-amber-300">
                  {formatFrequency(lastPlayed.frequencyHz)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {t.stringUnit(lastPlayed.stringNumber)} · {t.stopUnit(lastPlayed.stop)} · MIDI {lastPlayed.midi}
                </span>
                <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {t.fingerLabel(lastPlayed.fingerHint)} · {t.positionZones[lastPlayed.positionZone]}
                </span>
              </div>
            ) : (
              <span className="text-sm text-slate-500 dark:text-slate-400">{t.noActiveNote}</span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.tapeLegend}</span>
        </div>

        {/* Interactive Violin Fingerboard */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.fingerboardTitle}</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.fingerboardHint}</p>
            </div>
            <span className="text-[11px] text-slate-400 sm:hidden">{t.scrollHint}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[780px] select-none rounded-xl border-2 border-amber-900/40 bg-gradient-to-b from-stone-900 via-stone-950 to-stone-900 p-3 shadow-inner">
              {/* Column header: semitone stop numbers */}
              <div className="mb-1.5 grid grid-cols-[88px_repeat(13,minmax(48px,1fr))] items-center gap-1">
                <div className="text-center text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                  G-D-A-E
                </div>
                {Array.from({ length: DEFAULT_STOP_COUNT + 1 }, (_, stop) => (
                  <div
                    key={stop}
                    className={`text-center font-mono text-[10px] font-semibold ${
                      stop === 0
                        ? 'text-amber-300'
                        : stop === 2 || stop === 4 || stop === 5 || stop === 7
                          ? 'text-amber-400/90'
                          : stop === 12
                            ? 'text-rose-300'
                            : 'text-stone-400'
                    }`}
                  >
                    {stop === 0 ? t.openLabel : `+${stop}`}
                  </div>
                ))}
              </div>

              {/* Four violin strings (E5 on top -> G3 on bottom) */}
              <div className="space-y-2">
                {displayOrder.map(stringIndex => {
                  const sDef = openStrings[stringIndex]
                  const row = fingerboard[stringIndex] ?? []
                  const isVibrating = Boolean(vibratingStrings[sDef.stringNumber])
                  return (
                    <div
                      key={sDef.stringNumber}
                      className="grid grid-cols-[88px_repeat(13,minmax(48px,1fr))] items-center gap-1"
                    >
                      {/* String name badge / open-string shortcut */}
                      <button
                        type="button"
                        onPointerDown={e => {
                          e.preventDefault()
                          handlePressStart(sDef.stringNumber, 0)
                        }}
                        onPointerUp={() => handlePressEnd(sDef.stringNumber, 0)}
                        onPointerLeave={() => handlePressEnd(sDef.stringNumber, 0)}
                        onPointerCancel={() => handlePressEnd(sDef.stringNumber, 0)}
                        className={`flex h-11 items-center justify-between rounded-lg border px-2 text-left transition ${
                          isVibrating
                            ? 'border-amber-400 bg-amber-500/30 text-amber-100 shadow-sm shadow-amber-500/30'
                            : 'border-stone-700 bg-stone-800/80 text-stone-200 hover:border-amber-500/60'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold">{formatNoteDisplay(sDef.noteName)}</div>
                          <div className="text-[10px] text-stone-400">{t.stringUnit(sDef.stringNumber)}</div>
                        </div>
                        <kbd className="rounded bg-stone-700/90 px-1 py-0.5 font-mono text-[10px] text-amber-300">
                          {sDef.keyHint}
                        </kbd>
                      </button>

                      {/* Stops 0..12 */}
                      {row.map(cell => {
                        const cellKey = `${cell.stringNumber}:${cell.stop}`
                        const isActive = activeKeyId === cellKey
                        const isMelody = melodyHighlightKey === cellKey
                        const isLookup = lookupCellSet.has(cellKey)
                        const label = renderCellLabel(cell)

                        return (
                          <button
                            key={cellKey}
                            type="button"
                            onPointerDown={e => {
                              e.preventDefault()
                              handlePressStart(cell.stringNumber, cell.stop)
                            }}
                            onPointerUp={() => handlePressEnd(cell.stringNumber, cell.stop)}
                            onPointerLeave={() => handlePressEnd(cell.stringNumber, cell.stop)}
                            onPointerCancel={() => handlePressEnd(cell.stringNumber, cell.stop)}
                            title={`${t.stringUnit(cell.stringNumber)} · ${t.stopUnit(cell.stop)} · ${formatNoteDisplay(cell.noteName)} (${formatFrequency(cell.frequencyHz)})`}
                            className={`group relative flex h-11 items-center justify-center rounded-md border transition touch-none ${
                              cell.isOpen
                                ? 'border-r-4 border-amber-200/80 bg-stone-800/90'
                                : cell.isOctaveGuide
                                  ? 'border-r-2 border-double border-rose-400/70 bg-stone-900/70'
                                  : cell.isTapeGuide
                                    ? 'border-r-2 border-amber-500/60 bg-stone-900/70'
                                    : 'border-stone-800 bg-stone-950/60'
                            } ${
                              isActive
                                ? 'z-10 scale-[1.03] border-amber-300 bg-amber-500/90 shadow-lg shadow-amber-500/40'
                                : isMelody
                                  ? 'z-10 border-emerald-300 bg-emerald-500/80 shadow-md shadow-emerald-500/30'
                                  : isLookup
                                    ? 'border-sky-400 bg-sky-500/35 ring-1 ring-sky-300/70'
                                    : 'hover:bg-amber-900/30'
                            }`}
                          >
                            {/* Physical string line across cell */}
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 transition ${
                                isVibrating
                                  ? 'bg-gradient-to-r from-amber-200 via-white to-amber-200 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                                  : 'bg-gradient-to-r from-stone-400 via-stone-200 to-stone-400 opacity-75'
                              }`}
                              style={{ height: `${sDef.gaugePx}px` }}
                            />
                            {/* Note pill */}
                            {label && (
                              <span
                                className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none shadow-sm ${
                                  isActive
                                    ? 'bg-stone-950/90 text-amber-200'
                                    : isMelody
                                      ? 'bg-stone-950/85 text-emerald-200'
                                      : isLookup
                                        ? 'bg-sky-950/90 text-sky-100'
                                        : cell.isOpen
                                          ? 'bg-amber-950/90 text-amber-200'
                                          : cell.isTapeGuide
                                            ? 'bg-stone-800/95 text-amber-100'
                                            : 'bg-stone-900/90 text-stone-200 group-hover:text-amber-100'
                                }`}
                              >
                                {label}
                              </span>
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

        {/* Lower two-column section: Lookup + Melody Player */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Position <-> Note Lookup */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4 text-sky-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.lookupTitle}</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.lookupHint}</p>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={e => setLookupInput(e.target.value)}
                placeholder={t.lookupPlaceholder}
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setLookupInput('')}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t.lookupClear}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {['G3', 'D4', 'A4', 'C5', 'F#4', 'E5'].map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setLookupInput(q)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700 hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {formatNoteDisplay(q)}
                </button>
              ))}
            </div>

            <div className="mt-3 min-h-[56px]">
              {lookupResult.status === 'invalid' && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{t.lookupInvalid}</p>
              )}
              {lookupResult.status === 'nomatch' && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{t.lookupNoMatch}</p>
              )}
              {lookupResult.status === 'ok' && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-sky-700 dark:text-sky-300">
                    {t.lookupMatchCount(lookupResult.matches.length)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lookupResult.matches.map(m => (
                      <button
                        key={`${m.stringNumber}:${m.stop}`}
                        type="button"
                        onClick={() => playOneShot(m.stringNumber, m.stop, 0.55)}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-left text-xs text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
                      >
                        <span className="font-mono font-semibold">{formatNoteDisplay(m.noteName)}</span>{' '}
                        <span className="text-[11px] opacity-80">
                          ({t.stringUnit(m.stringNumber)} · {t.stopUnit(m.stop)})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Public-Domain Melody Player */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListMusic className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.melodyTitle}</h2>
              </div>
              {isPlayingMelody && currentMelodyIndex >= 0 && (
                <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {t.noteProgress(currentMelodyIndex + 1, melodyNotes.length)}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.melodyHint}</p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {VIOLIN_MELODIES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMelody(m.id)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition ${
                    melodyId === m.id
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-semibold">{t.melodies[m.id].name}</div>
                  <div className="mt-0.5 text-[10px] opacity-75">{t.melodies[m.id].desc}</div>
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={isPlayingMelody ? stopMelody : startMelody}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition ${
                  isPlayingMelody
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isPlayingMelody ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlayingMelody ? t.stopMelody : t.playMelody}
              </button>

              <button
                type="button"
                onClick={() => setLoopMelody(l => !l)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  loopMelody
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                {t.loopLabel}
              </button>

              <div className="flex flex-1 min-w-[140px] items-center gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{t.bpmLabel}</span>
                <input
                  type="range"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  step={2}
                  value={bpm}
                  onChange={e => setBpm(clampBpm(Number(e.target.value)))}
                  className="h-1.5 flex-1 cursor-pointer accent-emerald-500"
                />
                <span className="w-8 text-right font-mono text-xs text-slate-700 dark:text-slate-200">{bpm}</span>
              </div>
            </div>

            {/* Clickable note chips */}
            <div className="mt-3 flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950/50">
              {melodyNotes.map(note => (
                <button
                  key={`${melodyDef.id}-${note.stepIndex}`}
                  type="button"
                  onClick={() => playOneShot(note.stringNumber, note.stop, 0.45)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition ${
                    currentMelodyIndex === note.stepIndex
                      ? 'bg-emerald-500 font-bold text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-emerald-100 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-emerald-900/50'
                  }`}
                >
                  {formatNoteDisplay(note.noteName)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Recent notes + Keyboard Shortcuts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.recentTitle}</h2>
              {recentNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRecentNotes([])}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500 dark:text-slate-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.clearRecent}
                </button>
              )}
            </div>
            <div className="mt-2.5 flex min-h-[34px] flex-wrap gap-1.5">
              {recentNotes.length === 0 ? (
                <span className="text-xs text-slate-400">{t.recentEmpty}</span>
              ) : (
                recentNotes.map(n => (
                  <button
                    key={n.seq}
                    type="button"
                    onClick={() => playOneShot(n.stringNumber, n.stop, 0.45)}
                    className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs text-amber-900 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
                  >
                    {formatNoteDisplay(n.noteName)}{' '}
                    <span className="text-[10px] opacity-70">{n.stringNumber}S+{n.stop}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.shortcutsTitle}</h2>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li>{t.shortcutDigits}</li>
              <li>{t.shortcutStringsLow}</li>
              <li>{t.shortcutStringsHigh}</li>
              <li>{t.shortcutTransport}</li>
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
