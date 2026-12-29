import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalMode,
  type ChordComplexity,
  type HarmonicFunction,
  type KeyMode,
  type PlayStyle,
  type ProgressionStyle,
  type ProgressionTemplate,
  type ResolvedChord,
  type SynthTone,
  type VoicingMode,
  CHROMATIC_KEY_CHOICES,
  DEFAULT_A4_HZ,
  DEFAULT_BPM,
  MAX_BPM,
  MIN_BPM,
  PROGRESSION_STYLES,
  buildScaleNotes,
  clampBpm,
  convertChordsTextToRomans,
  convertRomansTextToChords,
  formatProgressionText,
  generateRandomProgression,
  getDiatonicChordPalette,
  getTemplatesByStyle,
  midiToFreq,
  resolveProgression,
  toDisplayAccidentals,
} from '../../lib/chordProgressionGenerator'
import {
  ArrowLeftRight,
  Check,
  Copy,
  ListMusic,
  Play,
  Plus,
  Repeat,
  ShieldCheck,
  Shuffle,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  keyLabel: string
  modeLabel: string
  major: string
  minor: string
  spellingLabel: string
  spellingAuto: string
  spellingSharp: string
  spellingFlat: string
  glyphLabel: string
  complexityLabel: string
  complexityTemplate: string
  complexityTriad: string
  complexitySeventh: string
  randomSection: string
  randomBtn: string
  bars4: string
  bars8: string
  progressionTitle: string
  progressionSubtitle: (key: string, count: number) => string
  playBtn: string
  stopBtn: string
  loopBtn: string
  bpmLabel: string
  beatsLabel: string
  beatsUnit: (n: number) => string
  toneLabel: string
  tones: Record<SynthTone, string>
  voicingLabel: string
  voicingClose: string
  voicingSmooth: string
  playStyleLabel: string
  playStyleBlock: string
  playStyleArp: string
  volumeLabel: string
  mute: string
  unmute: string
  copyChords: string
  copyRomans: string
  copyBoth: string
  copied: string
  spaceHint: string
  audioUnsupported: string
  chordNotes: string
  removeChord: string
  emptyProgression: string
  functions: Record<HarmonicFunction, string>
  paletteTitle: string
  paletteSubtitle: string
  scaleLabel: string
  appendTip: string
  templatesTitle: string
  allStyles: string
  styles: Record<ProgressionStyle, string>
  loadTemplate: string
  noTemplates: string
  converterTitle: string
  converterSubtitle: string
  romanToChordTab: string
  chordToRomanTab: string
  converterPlaceholderRoman: string
  converterPlaceholderChord: string
  loadIntoPlayer: string
  invalidTokens: (items: string) => string
  resultLabel: string
  noValidResult: string
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯浏览器本地计算与 Web Audio 实时合成试听，零外部音频、零上传、零持久化（不写入 localStorage，刷新后重置）。',
    keyLabel: '调性主音',
    modeLabel: '调式',
    major: '大调',
    minor: '自然小调',
    spellingLabel: '升降号拼写',
    spellingAuto: '自动',
    spellingSharp: '升号 (#)',
    spellingFlat: '降号 (b)',
    glyphLabel: '♯/♭ 符号',
    complexityLabel: '和弦构成',
    complexityTemplate: '模板默认',
    complexityTriad: '三和弦',
    complexitySeventh: '七和弦',
    randomSection: '随机生成',
    randomBtn: '随机进行',
    bars4: '4 小节',
    bars8: '8 小节',
    progressionTitle: '当前和弦进行',
    progressionSubtitle: (key, count) => `${key} · 共 ${count} 个和弦 · 点击卡片可单独试听`,
    playBtn: '连贯试听',
    stopBtn: '停止',
    loopBtn: '循环',
    bpmLabel: '速度 BPM',
    beatsLabel: '每和弦拍数',
    beatsUnit: n => `${n} 拍`,
    toneLabel: '音色',
    tones: {
      piano: '柔和钢琴',
      pluck: '温暖拨弦',
      pad: '柔美合成垫',
    },
    voicingLabel: '声部排列',
    voicingClose: '密集原位',
    voicingSmooth: '平滑连接',
    playStyleLabel: '奏法',
    playStyleBlock: '柱式齐奏',
    playStyleArp: '分解琶音',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    copyChords: '复制和弦名',
    copyRomans: '复制级数',
    copyBoth: '复制双行',
    copied: '已复制',
    spaceHint: '提示：按空格键可随时开始/停止连贯试听',
    audioUnsupported: '当前浏览器不支持 Web Audio API，仍可查看与复制和弦进行。',
    chordNotes: '构成音',
    removeChord: '移除',
    emptyProgression: '当前进行为空，请从下方模板选择、随机生成或点击顺阶和弦添加。',
    functions: {
      tonic: '主功能 (T)',
      subdominant: '下属功能 (S)',
      dominant: '属功能 (D)',
    },
    paletteTitle: '调内顺阶和弦（点击试听 / 添加）',
    paletteSubtitle: '依据当前调性与和弦构成自动推导，点击 + 追加到进行末尾。',
    scaleLabel: '音阶构成音',
    appendTip: '追加到进行',
    templatesTitle: '常用和弦进行模板',
    allStyles: '全部风格',
    styles: {
      pop: '流行',
      ballad: '抒情',
      jazz: '爵士',
      rock: '摇滚',
      blues: '布鲁斯',
      rnb: 'R&B / Lo-Fi',
      classical: '古典',
    },
    loadTemplate: '加载',
    noTemplates: '当前筛选条件下暂无模板，可切换风格或调式查看。',
    converterTitle: '罗马数字级数 ⇄ 和弦名互转',
    converterSubtitle: '相对于当前所选调性实时转换，支持空格、逗号或短横线分隔。',
    romanToChordTab: '级数 → 和弦名',
    chordToRomanTab: '和弦名 → 级数',
    converterPlaceholderRoman: '例如：I - V - vi - IV 或 ii7 V7 Imaj7',
    converterPlaceholderChord: '例如：C - G - Am - F 或 Am7 D7 Gmaj7',
    loadIntoPlayer: '载入试听区',
    invalidTokens: items => `无法识别的记号（已跳过）：${items}`,
    resultLabel: '转换结果',
    noValidResult: '请输入有效的和弦名或罗马数字级数。',
  },
  'en-US': {
    privacyNote: '100% client-side computation and real-time Web Audio synthesis. Zero external audio, zero uploads, and zero localStorage persistence.',
    keyLabel: 'Key Root',
    modeLabel: 'Mode',
    major: 'Major',
    minor: 'Natural Minor',
    spellingLabel: 'Accidental Spelling',
    spellingAuto: 'Auto',
    spellingSharp: 'Sharps (#)',
    spellingFlat: 'Flats (b)',
    glyphLabel: '♯/♭ Glyphs',
    complexityLabel: 'Voicing Type',
    complexityTemplate: 'Template',
    complexityTriad: 'Triads',
    complexitySeventh: '7th Chords',
    randomSection: 'Randomize',
    randomBtn: 'Generate Random',
    bars4: '4 Bars',
    bars8: '8 Bars',
    progressionTitle: 'Active Chord Progression',
    progressionSubtitle: (key, count) => `${key} · ${count} chords · Click any card to audition`,
    playBtn: 'Play All',
    stopBtn: 'Stop',
    loopBtn: 'Loop',
    bpmLabel: 'Tempo (BPM)',
    beatsLabel: 'Beats / Chord',
    beatsUnit: n => `${n} beats`,
    toneLabel: 'Tone',
    tones: {
      piano: 'Soft Piano',
      pluck: 'Warm Pluck',
      pad: 'Warm Pad',
    },
    voicingLabel: 'Voice Leading',
    voicingClose: 'Close Root',
    voicingSmooth: 'Smooth',
    playStyleLabel: 'Playback',
    playStyleBlock: 'Block',
    playStyleArp: 'Arpeggio',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    copyChords: 'Copy Chords',
    copyRomans: 'Copy Numerals',
    copyBoth: 'Copy Both',
    copied: 'Copied',
    spaceHint: 'Tip: Press Space to play or stop the progression.',
    audioUnsupported: 'Web Audio API is unavailable in this browser. You can still view and copy progressions.',
    chordNotes: 'Notes',
    removeChord: 'Remove',
    emptyProgression: 'No chords loaded. Pick a template, generate a random loop, or append from the diatonic palette below.',
    functions: {
      tonic: 'Tonic (T)',
      subdominant: 'Subdominant (S)',
      dominant: 'Dominant (D)',
    },
    paletteTitle: 'Diatonic Chord Palette',
    paletteSubtitle: 'Derived from the active key. Click a chord to audition or use + to append it.',
    scaleLabel: 'Scale Notes',
    appendTip: 'Append to progression',
    templatesTitle: 'Common Progression Templates',
    allStyles: 'All Styles',
    styles: {
      pop: 'Pop',
      ballad: 'Ballad',
      jazz: 'Jazz',
      rock: 'Rock',
      blues: 'Blues',
      rnb: 'R&B / Lo-Fi',
      classical: 'Classical',
    },
    loadTemplate: 'Load',
    noTemplates: 'No templates match this filter. Try switching style or mode.',
    converterTitle: 'Roman Numeral ⇄ Chord Name Converter',
    converterSubtitle: 'Converts relative to the active key. Separate chords with spaces, commas, or hyphens.',
    romanToChordTab: 'Roman → Chord',
    chordToRomanTab: 'Chord → Roman',
    converterPlaceholderRoman: 'e.g. I - V - vi - IV or ii7 V7 Imaj7',
    converterPlaceholderChord: 'e.g. C - G - Am - F or Am7 D7 Gmaj7',
    loadIntoPlayer: 'Load into Player',
    invalidTokens: items => `Unrecognized tokens (skipped): ${items}`,
    resultLabel: 'Converted Result',
    noValidResult: 'Enter valid chord names or Roman numerals to convert.',
  },
  'ja-JP': {
    privacyNote: 'すべてブラウザ内の計算と Web Audio リアルタイム合成で動作します。外部音源・通信・localStorage 保存はありません。',
    keyLabel: 'キー（主音）',
    modeLabel: '調性',
    major: 'メジャー（長調）',
    minor: 'ナチュラルマイナー',
    spellingLabel: '臨時記号の表記',
    spellingAuto: '自動',
    spellingSharp: 'シャープ (#)',
    spellingFlat: 'フラット (b)',
    glyphLabel: '♯/♭ 記号',
    complexityLabel: 'コード構成',
    complexityTemplate: 'テンプレート',
    complexityTriad: '三和音',
    complexitySeventh: '四和音 (7th)',
    randomSection: 'ランダム生成',
    randomBtn: 'ランダム進行',
    bars4: '4 小節',
    bars8: '8 小節',
    progressionTitle: '現在のコード進行',
    progressionSubtitle: (key, count) => `${key} · 全 ${count} コード · カードをクリックして単音試聴`,
    playBtn: '連続再生',
    stopBtn: '停止',
    loopBtn: 'ループ',
    bpmLabel: 'テンポ BPM',
    beatsLabel: '拍数 / コード',
    beatsUnit: n => `${n} 拍`,
    toneLabel: '音色',
    tones: {
      piano: 'ソフトピアノ',
      pluck: 'ウォームプラック',
      pad: 'ウォームパッド',
    },
    voicingLabel: 'ボイシング',
    voicingClose: '密集基本形',
    voicingSmooth: 'スムーズ連結',
    playStyleLabel: '奏法',
    playStyleBlock: 'ブロック和音',
    playStyleArp: 'アルペジオ',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    copyChords: 'コード名をコピー',
    copyRomans: '度数をコピー',
    copyBoth: '両方をコピー',
    copied: 'コピーしました',
    spaceHint: 'ヒント：Space キーで再生 / 停止を切り替えられます。',
    audioUnsupported: 'このブラウザは Web Audio API に未対応ですが、コード進行の確認とコピーは利用できます。',
    chordNotes: '構成音',
    removeChord: '削除',
    emptyProgression: 'コードがありません。テンプレート選択・ランダム生成・ダイアトニックパレットから追加してください。',
    functions: {
      tonic: 'トニック (T)',
      subdominant: 'サブドミナント (S)',
      dominant: 'ドミナント (D)',
    },
    paletteTitle: 'ダイアトニックコード一覧',
    paletteSubtitle: '現在のキーから自動計算。クリックで試聴、+ で進行末尾へ追加します。',
    scaleLabel: 'スケール構成音',
    appendTip: '進行に追加',
    templatesTitle: '定番コード進行テンプレート',
    allStyles: 'すべて',
    styles: {
      pop: 'ポップス',
      ballad: 'バラード',
      jazz: 'ジャズ',
      rock: 'ロック',
      blues: 'ブルース',
      rnb: 'R&B / Lo-Fi',
      classical: 'クラシック',
    },
    loadTemplate: '読込',
    noTemplates: '該当するテンプレートがありません。スタイルや調性を変更してください。',
    converterTitle: 'ローマ数字度数 ⇄ コード名 相互変換',
    converterSubtitle: '現在のキーを基準にリアルタイム変換。スペース・カンマ・ハイフン区切りに対応。',
    romanToChordTab: '度数 → コード名',
    chordToRomanTab: 'コード名 → 度数',
    converterPlaceholderRoman: '例：I - V - vi - IV または ii7 V7 Imaj7',
    converterPlaceholderChord: '例：C - G - Am - F または Am7 D7 Gmaj7',
    loadIntoPlayer: '試聴エリアに反映',
    invalidTokens: items => `認識できない表記（スキップ）：${items}`,
    resultLabel: '変換結果',
    noValidResult: '有効なコード名またはローマ数字度数を入力してください。',
  },
}

const FUNCTION_BADGE_CLASSES: Record<HarmonicFunction, string> = {
  tonic: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
  subdominant: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800/60',
  dominant: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
}

function getTemplateLabel(tpl: ProgressionTemplate, lang: Language): string {
  if (lang === 'en-US') return tpl.labelEn
  if (lang === 'ja-JP') return tpl.labelJa
  return tpl.labelZh
}

function getTemplateDesc(tpl: ProgressionTemplate, lang: Language): string {
  if (lang === 'en-US') return tpl.descEn
  if (lang === 'ja-JP') return tpl.descJa
  return tpl.descZh
}

function getAudioContextCtor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function scheduleChordAudio(
  ctx: AudioContext,
  master: GainNode,
  midiNotes: readonly number[],
  durationSec: number,
  tone: SynthTone,
  playStyle: PlayStyle,
  startTime: number
): void {
  if (midiNotes.length === 0) return
  const perNoteGain = Math.min(0.28, 0.72 / Math.max(2, midiNotes.length))

  midiNotes.forEach((midi, idx) => {
    const freq = midiToFreq(midi, DEFAULT_A4_HZ)
    const noteStart = playStyle === 'arpeggio' ? startTime + idx * Math.min(0.11, durationSec * 0.18) : startTime
    const noteDur = Math.max(0.2, durationSec - (noteStart - startTime))

    const env = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'

    if (tone === 'piano') {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      osc1.type = 'triangle'
      osc2.type = 'sine'
      osc1.frequency.setValueAtTime(freq, noteStart)
      osc2.frequency.setValueAtTime(freq * 2, noteStart)
      const osc2Gain = ctx.createGain()
      osc2Gain.gain.setValueAtTime(0.18, noteStart)

      filter.frequency.setValueAtTime(Math.min(3600, freq * 6), noteStart)
      filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 2), noteStart + noteDur)

      env.gain.setValueAtTime(0.0001, noteStart)
      env.gain.linearRampToValueAtTime(perNoteGain, noteStart + 0.015)
      env.gain.exponentialRampToValueAtTime(Math.max(0.001, perNoteGain * 0.35), noteStart + noteDur * 0.4)
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDur + 0.08)

      osc1.connect(filter)
      osc2.connect(osc2Gain)
      osc2Gain.connect(filter)
      filter.connect(env)
      env.connect(master)

      osc1.start(noteStart)
      osc2.start(noteStart)
      osc1.stop(noteStart + noteDur + 0.1)
      osc2.stop(noteStart + noteDur + 0.1)
    } else if (tone === 'pluck') {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, noteStart)
      filter.frequency.setValueAtTime(Math.min(2800, freq * 5), noteStart)
      filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.4), noteStart + Math.min(0.6, noteDur))

      env.gain.setValueAtTime(0.0001, noteStart)
      env.gain.linearRampToValueAtTime(perNoteGain * 0.9, noteStart + 0.008)
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + Math.min(noteDur + 0.05, 1.4))

      osc.connect(filter)
      filter.connect(env)
      env.connect(master)

      osc.start(noteStart)
      osc.stop(noteStart + noteDur + 0.1)
    } else {
      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      osc1.type = 'sine'
      osc2.type = 'triangle'
      osc1.frequency.setValueAtTime(freq, noteStart)
      osc2.frequency.setValueAtTime(freq * 1.003, noteStart)
      const osc2Gain = ctx.createGain()
      osc2Gain.gain.setValueAtTime(0.45, noteStart)

      filter.frequency.setValueAtTime(Math.min(1800, freq * 3.5), noteStart)

      env.gain.setValueAtTime(0.0001, noteStart)
      env.gain.linearRampToValueAtTime(perNoteGain * 0.85, noteStart + Math.min(0.22, noteDur * 0.35))
      env.gain.setValueAtTime(perNoteGain * 0.72, noteStart + noteDur * 0.75)
      env.gain.exponentialRampToValueAtTime(0.0001, noteStart + noteDur + 0.15)

      osc1.connect(filter)
      osc2.connect(osc2Gain)
      osc2Gain.connect(filter)
      filter.connect(env)
      env.connect(master)

      osc1.start(noteStart)
      osc2.start(noteStart)
      osc1.stop(noteStart + noteDur + 0.18)
      osc2.stop(noteStart + noteDur + 0.18)
    }
  })
}

export default function ChordProgressionGenerator() {
  const { language } = useI18n()
  const t = LOCALE_TEXT[language]

  const [keyRoot, setKeyRoot] = useState<string>('C')
  const [mode, setMode] = useState<KeyMode>('major')
  const [accidentalMode, setAccidentalMode] = useState<AccidentalMode>('auto')
  const [useUnicodeGlyphs, setUseUnicodeGlyphs] = useState<boolean>(true)
  const [complexity, setComplexity] = useState<ChordComplexity>('template')
  const [tokens, setTokens] = useState<string[]>(['I', 'V', 'vi', 'IV'])
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>('axis-pop')
  const [styleFilter, setStyleFilter] = useState<ProgressionStyle | 'all'>('all')
  const [randomLength, setRandomLength] = useState<4 | 8>(4)

  // Audio playback settings
  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [beatsPerChord, setBeatsPerChord] = useState<2 | 4>(4)
  const [tone, setTone] = useState<SynthTone>('piano')
  const [voicing, setVoicing] = useState<VoicingMode>('smooth')
  const [playStyle, setPlayStyle] = useState<PlayStyle>('block')
  const [loop, setLoop] = useState<boolean>(false)
  const [volume, setVolume] = useState<number>(0.7)
  const [muted, setMuted] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [activeChordIdx, setActiveChordIdx] = useState<number | null>(null)
  const [audioSupported] = useState<boolean>(() => getAudioContextCtor() !== null)

  // Copy feedback
  const [copiedKind, setCopiedKind] = useState<'chords' | 'romans' | 'both' | null>(null)

  // Bidirectional converter state
  const [converterDir, setConverterDir] = useState<'romanToChord' | 'chordToRoman'>('romanToChord')
  const [converterInput, setConverterInput] = useState<string>('I - V - vi - IV')

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const playbackTimerRef = useRef<number | null>(null)
  const playbackStateRef = useRef<{ playing: boolean; idx: number }>({ playing: false, idx: 0 })

  const resolvedChords = useMemo(
    () =>
      resolveProgression(tokens, keyRoot, mode, {
        accidentalMode,
        complexity,
        voicing,
      }),
    [tokens, keyRoot, mode, accidentalMode, complexity, voicing]
  )

  const scaleNotes = useMemo(
    () => buildScaleNotes(keyRoot, mode, accidentalMode) ?? [],
    [keyRoot, mode, accidentalMode]
  )

  const diatonicPalette = useMemo(
    () => getDiatonicChordPalette(keyRoot, mode, accidentalMode) ?? [],
    [keyRoot, mode, accidentalMode]
  )

  const filteredTemplates = useMemo(
    () => getTemplatesByStyle(styleFilter, 'all'),
    [styleFilter]
  )

  const romanConvertResult = useMemo(
    () =>
      convertRomansTextToChords(converterInput, keyRoot, mode, {
        accidentalMode,
        complexity,
        voicing,
      }),
    [converterInput, keyRoot, mode, accidentalMode, complexity, voicing]
  )

  const chordConvertResult = useMemo(
    () => convertChordsTextToRomans(converterInput, keyRoot, mode),
    [converterInput, keyRoot, mode]
  )

  const displayKeyLabel = useMemo(() => {
    const rootDisplay = useUnicodeGlyphs ? toDisplayAccidentals(keyRoot) : keyRoot
    const modeDisplay = mode === 'major' ? t.major : t.minor
    return `${rootDisplay} ${modeDisplay}`
  }, [keyRoot, mode, useUnicodeGlyphs, t.major, t.minor])

  const ensureAudio = useCallback((): { ctx: AudioContext; master: GainNode } | null => {
    const Ctor = getAudioContextCtor()
    if (!Ctor) return null
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.setValueAtTime(muted ? 0 : volume, ctx.currentTime)
      master.connect(ctx.destination)
      audioCtxRef.current = ctx
      masterGainRef.current = master
    }
    const ctx = audioCtxRef.current
    const master = masterGainRef.current!
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined)
    }
    return { ctx, master }
  }, [muted, volume])

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        muted ? 0 : volume,
        audioCtxRef.current.currentTime,
        0.02
      )
    }
  }, [muted, volume])

  const stopPlayback = useCallback(() => {
    playbackStateRef.current.playing = false
    if (playbackTimerRef.current !== null) {
      window.clearTimeout(playbackTimerRef.current)
      playbackTimerRef.current = null
    }
    setIsPlaying(false)
    setActiveChordIdx(null)
  }, [])

  const auditionChord = useCallback(
    (midiNotes: readonly number[], durationSec = 1.15) => {
      if (!audioSupported || midiNotes.length === 0) return
      const audio = ensureAudio()
      if (!audio) return
      scheduleChordAudio(
        audio.ctx,
        audio.master,
        midiNotes,
        durationSec,
        tone,
        playStyle,
        audio.ctx.currentTime + 0.01
      )
    },
    [audioSupported, ensureAudio, tone, playStyle]
  )

  const chordsRef = useRef(resolvedChords)
  chordsRef.current = resolvedChords
  const loopRef = useRef(loop)
  loopRef.current = loop
  const bpmRef = useRef(bpm)
  bpmRef.current = bpm
  const beatsRef = useRef(beatsPerChord)
  beatsRef.current = beatsPerChord
  const toneRef = useRef(tone)
  toneRef.current = tone
  const playStyleRef = useRef(playStyle)
  playStyleRef.current = playStyle

  const startPlayback = useCallback(() => {
    if (!audioSupported || chordsRef.current.length === 0) return
    stopPlayback()
    const audio = ensureAudio()
    if (!audio) return

    playbackStateRef.current = { playing: true, idx: 0 }
    setIsPlaying(true)

    const step = () => {
      if (!playbackStateRef.current.playing) return
      const list = chordsRef.current
      if (list.length === 0) {
        stopPlayback()
        return
      }
      const idx = playbackStateRef.current.idx
      if (idx >= list.length) {
        if (loopRef.current) {
          playbackStateRef.current.idx = 0
          step()
        } else {
          stopPlayback()
        }
        return
      }
      const chord = list[idx]
      const chordDurationSec = (60 / clampBpm(bpmRef.current)) * beatsRef.current
      setActiveChordIdx(idx)
      scheduleChordAudio(
        audio.ctx,
        audio.master,
        chord.midiNotes,
        chordDurationSec * 0.96,
        toneRef.current,
        playStyleRef.current,
        audio.ctx.currentTime + 0.01
      )
      playbackStateRef.current.idx = idx + 1
      playbackTimerRef.current = window.setTimeout(step, chordDurationSec * 1000)
    }

    step()
  }, [audioSupported, ensureAudio, stopPlayback])

  // Keyboard shortcut: Space to toggle playback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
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
      e.preventDefault()
      if (isPlaying) {
        stopPlayback()
      } else {
        startPlayback()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isPlaying, startPlayback, stopPlayback])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      playbackStateRef.current.playing = false
      if (playbackTimerRef.current !== null) {
        window.clearTimeout(playbackTimerRef.current)
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => undefined)
      }
    }
  }, [])

  const handleLoadTemplate = (tpl: ProgressionTemplate) => {
    stopPlayback()
    setMode(tpl.mode)
    setTokens([...tpl.tokens])
    setActiveTemplateId(tpl.id)
  }

  const handleRandomGenerate = () => {
    stopPlayback()
    const generated = generateRandomProgression(
      mode,
      randomLength,
      complexity === 'seventh' ? 'seventh' : 'triad'
    )
    setTokens([...generated])
    setActiveTemplateId(null)
  }

  const handleAppendDegree = (romanToken: string) => {
    setTokens(prev => [...prev, romanToken])
    setActiveTemplateId(null)
  }

  const handleRemoveChord = (idx: number) => {
    stopPlayback()
    setTokens(prev => prev.filter((_, i) => i !== idx))
    setActiveTemplateId(null)
  }

  const handleCopy = async (kind: 'chords' | 'romans' | 'both') => {
    const text = formatProgressionText(resolvedChords, kind, useUnicodeGlyphs, ' - ')
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedKind(kind)
    window.setTimeout(() => setCopiedKind(prev => (prev === kind ? null : prev)), 1600)
  }

  const handleLoadConvertedIntoPlayer = () => {
    stopPlayback()
    if (converterDir === 'romanToChord') {
      if (romanConvertResult.chords.length === 0) return
      setTokens(romanConvertResult.chords.map(c => c.roman))
    } else {
      if (chordConvertResult.romans.length === 0) return
      setTokens(chordConvertResult.romans.map(r => r.roman))
    }
    setActiveTemplateId(null)
  }

  const handleSwitchConverterDir = (dir: 'romanToChord' | 'chordToRoman') => {
    setConverterDir(dir)
    if (dir === 'romanToChord') {
      setConverterInput(formatProgressionText(resolvedChords, 'romans', false, ' - ') || 'I - V - vi - IV')
    } else {
      setConverterInput(formatProgressionText(resolvedChords, 'chords', false, ' - ') || 'C - G - Am - F')
    }
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy Banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          {/* Key Selector */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {t.keyLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70">
                {(['major', 'minor'] as KeyMode[]).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      stopPlayback()
                      setMode(m)
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      mode === m
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    {m === 'major' ? t.major : t.minor}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
              {CHROMATIC_KEY_CHOICES.map(k => {
                const label = useUnicodeGlyphs ? toDisplayAccidentals(k) : k
                const active = keyRoot === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKeyRoot(k)}
                    className={`py-2 rounded-lg text-sm font-semibold border transition-all ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:border-brand-400 dark:hover:border-brand-500'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Options Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            {/* Spelling */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 block">
                {t.spellingLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['auto', t.spellingAuto],
                    ['sharp', t.spellingSharp],
                    ['flat', t.spellingFlat],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAccidentalMode(val)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      accidentalMode === val
                        ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setUseUnicodeGlyphs(v => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    useUnicodeGlyphs
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.glyphLabel}
                </button>
              </div>
            </div>

            {/* Chord Complexity */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 block">
                {t.complexityLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['template', t.complexityTemplate],
                    ['triad', t.complexityTriad],
                    ['seventh', t.complexitySeventh],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setComplexity(val)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      complexity === val
                        ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Random Generator */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400 block">
                {t.randomSection}
              </label>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70">
                  {([4, 8] as const).map(len => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setRandomLength(len)}
                      className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                        randomLength === len
                          ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {len === 4 ? t.bars4 : t.bars8}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleRandomGenerate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium transition-colors"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{t.randomBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Active Progression Display & Player */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span>{t.progressionTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {t.progressionSubtitle(displayKeyLabel, resolvedChords.length)}
              </p>
            </div>

            {/* Copy Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['chords', t.copyChords],
                  ['romans', t.copyRomans],
                  ['both', t.copyBoth],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  disabled={resolvedChords.length === 0}
                  onClick={() => handleCopy(kind)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors"
                >
                  {copiedKind === kind ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKind === kind ? t.copied : label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Chord Cards Grid */}
          {resolvedChords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
              {t.emptyProgression}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {resolvedChords.map((chord: ResolvedChord, idx: number) => {
                const isActive = activeChordIdx === idx
                const symbolText = useUnicodeGlyphs ? chord.displaySymbol : chord.symbol
                const romanText = useUnicodeGlyphs ? chord.displayRoman : chord.roman
                const notesText = (useUnicodeGlyphs ? chord.displayNotes : chord.notes).join(' · ')
                return (
                  <div
                    key={`${idx}-${chord.symbol}`}
                    onClick={() => auditionChord(chord.midiNotes)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        auditionChord(chord.midiNotes)
                      }
                    }}
                    className={`group relative rounded-xl border p-4 cursor-pointer transition-all select-none flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 ring-2 ring-brand-500/40 shadow-md -translate-y-0.5'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-white dark:hover:bg-gray-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 font-mono">
                        #{idx + 1} · {romanText}
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation()
                          handleRemoveChord(idx)
                        }}
                        title={t.removeChord}
                        aria-label={t.removeChord}
                        className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-center py-1">
                      <div className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                        {symbolText}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="text-[11px] text-center text-gray-500 dark:text-gray-400 font-mono truncate">
                        {t.chordNotes}: {notesText}
                      </div>
                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                            FUNCTION_BADGE_CLASSES[chord.harmonicFunction]
                          }`}
                        >
                          {t.functions[chord.harmonicFunction]}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Playback Controls Bar */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!audioSupported || resolvedChords.length === 0}
                onClick={isPlaying ? stopPlayback : startPlayback}
                className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-40 ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-brand-600 hover:bg-brand-700'
                }`}
              >
                {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? t.stopBtn : t.playBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setLoop(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  loop
                    ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>{t.loopBtn}</span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  aria-label={muted ? t.unmute : t.mute}
                  className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:text-brand-600"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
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
                  aria-label={t.volumeLabel}
                  className="w-24 accent-brand-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-200/70 dark:border-gray-700/60">
              {/* BPM */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{t.bpmLabel}</span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{bpm}</span>
                </div>
                <input
                  type="range"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  step={2}
                  value={bpm}
                  onChange={e => setBpm(clampBpm(Number(e.target.value)))}
                  className="w-full accent-brand-600"
                />
              </div>

              {/* Beats per chord */}
              <div className="space-y-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 block">{t.beatsLabel}</span>
                <div className="flex gap-1.5">
                  {([2, 4] as const).map(b => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBeatsPerChord(b)}
                      className={`flex-1 py-1 rounded-md text-xs font-medium border transition-colors ${
                        beatsPerChord === b
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {t.beatsUnit(b)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tone */}
              <div className="space-y-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 block">{t.toneLabel}</span>
                <select
                  value={tone}
                  onChange={e => setTone(e.target.value as SynthTone)}
                  className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-200"
                >
                  {(['piano', 'pluck', 'pad'] as SynthTone[]).map(tn => (
                    <option key={tn} value={tn}>
                      {t.tones[tn]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Voicing & Style */}
              <div className="space-y-1">
                <span className="text-xs text-gray-500 dark:text-gray-400 block">
                  {t.voicingLabel} / {t.playStyleLabel}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setVoicing(v => (v === 'smooth' ? 'close' : 'smooth'))}
                    className="flex-1 py-1 px-1.5 rounded-md text-[11px] font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:border-brand-400 truncate"
                  >
                    {voicing === 'smooth' ? t.voicingSmooth : t.voicingClose}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayStyle(s => (s === 'block' ? 'arpeggio' : 'block'))}
                    className="flex-1 py-1 px-1.5 rounded-md text-[11px] font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:border-brand-400 truncate"
                  >
                    {playStyle === 'block' ? t.playStyleBlock : t.playStyleArp}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-gray-400 dark:text-gray-500">{t.spaceHint}</p>
          </div>
        </section>

        {/* Diatonic Chord Palette */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">{t.paletteTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.paletteSubtitle}</p>
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-lg font-mono">
              {t.scaleLabel}:{' '}
              {scaleNotes.map(n => (useUnicodeGlyphs ? n.displayName : n.noteName)).join(' - ')}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {diatonicPalette.map(deg => {
              const romanToken = complexity === 'seventh' ? deg.romanSeventh : deg.romanTriad
              const resolved = resolveProgression([romanToken], keyRoot, mode, {
                accidentalMode,
                complexity: complexity === 'seventh' ? 'seventh' : 'triad',
              })[0]
              if (!resolved) return null
              const symbolText = useUnicodeGlyphs ? resolved.displaySymbol : resolved.symbol
              const romanText = useUnicodeGlyphs ? resolved.displayRoman : resolved.roman
              return (
                <div
                  key={deg.degree}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-2.5 flex flex-col items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => auditionChord(resolved.midiNotes)}
                    className="w-full text-center hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {romanText}
                    </div>
                    <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                      {symbolText}
                    </div>
                  </button>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                      FUNCTION_BADGE_CLASSES[deg.harmonicFunction]
                    }`}
                  >
                    {deg.harmonicFunction === 'tonic' ? 'T' : deg.harmonicFunction === 'subdominant' ? 'S' : 'D'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAppendDegree(romanToken)}
                    title={t.appendTip}
                    className="inline-flex items-center justify-center gap-0.5 w-full py-1 rounded-md text-[11px] font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{symbolText}</span>
                  </button>
                </div>
              )
            })}
          </div>
        </section>

        {/* Templates Library */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{t.templatesTitle}</h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setStyleFilter('all')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                  styleFilter === 'all'
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {t.allStyles}
              </button>
              {PROGRESSION_STYLES.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyleFilter(s)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    styleFilter === s
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {t.styles[s]}
                </button>
              ))}
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
              {t.noTemplates}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTemplates.map(tpl => {
                const previewChords = resolveProgression(tpl.tokens, keyRoot, tpl.mode, {
                  accidentalMode,
                  complexity,
                })
                const selected = activeTemplateId === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplate(tpl)}
                    className={`text-left rounded-xl border p-3.5 transition-all flex flex-col justify-between gap-2 ${
                      selected
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 hover:border-brand-400 dark:hover:border-brand-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                        {getTemplateLabel(tpl, language)}
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-200 flex-shrink-0">
                        {t.styles[tpl.style]} · {tpl.mode === 'major' ? t.major : t.minor}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-brand-700 dark:text-brand-300 truncate">
                      {tpl.tokens.map(tok => (useUnicodeGlyphs ? toDisplayAccidentals(tok) : tok)).join(' – ')}
                    </div>
                    <div className="text-xs font-mono text-gray-700 dark:text-gray-300 truncate">
                      {previewChords.map(c => (useUnicodeGlyphs ? c.displaySymbol : c.symbol)).join(' - ')}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2">
                      {getTemplateDesc(tpl, language)}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* Bidirectional Converter */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span>{t.converterTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {t.converterSubtitle} ({displayKeyLabel})
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/70">
              <button
                type="button"
                onClick={() => handleSwitchConverterDir('romanToChord')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  converterDir === 'romanToChord'
                    ? 'bg-brand-600 text-white'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {t.romanToChordTab}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchConverterDir('chordToRoman')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  converterDir === 'chordToRoman'
                    ? 'bg-brand-600 text-white'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {t.chordToRomanTab}
              </button>
            </div>
          </div>

          <input
            type="text"
            value={converterInput}
            onChange={e => setConverterInput(e.target.value)}
            placeholder={
              converterDir === 'romanToChord'
                ? t.converterPlaceholderRoman
                : t.converterPlaceholderChord
            }
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-4 py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
          />

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                {t.resultLabel}
              </div>
              {converterDir === 'romanToChord' ? (
                romanConvertResult.chords.length > 0 ? (
                  <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 break-words">
                    {romanConvertResult.chords
                      .map(c => (useUnicodeGlyphs ? c.displaySymbol : c.symbol))
                      .join(' - ')}
                  </div>
                ) : (
                  <div className="text-sm text-gray-400">{t.noValidResult}</div>
                )
              ) : chordConvertResult.romans.length > 0 ? (
                <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 break-words">
                  {chordConvertResult.romans
                    .map(r => (useUnicodeGlyphs ? toDisplayAccidentals(r.roman) : r.roman))
                    .join(' - ')}
                </div>
              ) : (
                <div className="text-sm text-gray-400">{t.noValidResult}</div>
              )}

              {converterDir === 'romanToChord' && romanConvertResult.invalid.length > 0 && (
                <div className="text-xs text-amber-600 dark:text-amber-400">
                  {t.invalidTokens(romanConvertResult.invalid.join(', '))}
                </div>
              )}
              {converterDir === 'chordToRoman' && chordConvertResult.invalid.length > 0 && (
                <div className="text-xs text-amber-600 dark:text-amber-400">
                  {t.invalidTokens(chordConvertResult.invalid.join(', '))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={
                converterDir === 'romanToChord'
                  ? romanConvertResult.chords.length === 0
                  : chordConvertResult.romans.length === 0
              }
              onClick={handleLoadConvertedIntoPlayer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-medium transition-colors flex-shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t.loadIntoPlayer}</span>
            </button>
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
