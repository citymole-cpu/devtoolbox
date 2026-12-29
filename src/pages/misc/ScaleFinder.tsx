import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPref,
  type AuditionMode,
  type GuitarTuningId,
  type ScaleCategory,
  type ScaleTypeId,
  DEFAULT_A4_HZ,
  DEFAULT_BASE_OCTAVE,
  DEFAULT_FRETS,
  DEFAULT_PIANO_WHITE_COUNT,
  FLAT_NAMES,
  GUITAR_TUNINGS,
  SCALE_TYPES,
  SHARP_NAMES,
  buildGuitarFretboard,
  buildPianoKeys,
  buildScale,
  buildScaleAuditionSchedule,
  formatNoteGlyph,
  midiToFreq,
  reverseLookupScales,
} from '../../lib/scaleFinder'
import {
  ArrowLeftRight,
  Guitar,
  Music,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

type FinderMode = 'lookup' | 'reverse'
type SynthTone = 'piano' | 'pluck' | 'pad'
type LabelDisplay = 'note' | 'degree' | 'fixed' | 'movable'

interface LocaleText {
  privacyNote: string
  modeLookup: string
  modeReverse: string
  rootLabel: string
  accidentalLabel: string
  accAuto: string
  accSharp: string
  accFlat: string
  octaveLabel: string
  a4Label: string
  categoryAll: string
  categories: Record<ScaleCategory, string>
  scaleTypeLabel: string
  formulaLabel: string
  moodLabel: string
  notesCountUnit: string
  relativeLabel: string
  jumpToRelative: string
  notesTableTitle: string
  colDegree: string
  colNote: string
  colInterval: string
  colFixedSolfege: string
  colMovableSolfege: string
  colFreq: string
  playAscending: string
  playDescending: string
  playUpDown: string
  playUnison: string
  stop: string
  toneLabel: string
  tones: Record<SynthTone, string>
  volumeLabel: string
  mute: string
  unmute: string
  speedLabel: string
  pianoTitle: string
  pianoHint: string
  pianoOctaveStart: string
  labelModeLabel: string
  labelModes: Record<LabelDisplay, string>
  guitarTitle: string
  guitarHint: string
  tuningLabel: string
  fretsLabel: string
  openStringLabel: string
  chordsTitle: string
  chordsHint: string
  triadsTab: string
  seventhsTab: string
  reverseTitle: string
  reverseHint: string
  selectedNotesLabel: string
  rootFilterLabel: string
  anyRoot: string
  exactOnlyLabel: string
  clearSelection: string
  minTwoNotes: string
  noMatches: string
  matchesCount: (n: number) => string
  exactBadge: string
  containsBadge: (extra: number) => string
  viewScale: string
  rootLegend: string
  scaleToneLegend: string
  audioUnsupported: string
  clickToAudition: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端音乐理论计算与 Web Audio 实时合成试听，零外部音频、零网络请求、不保存数据（不写入 localStorage）',
    modeLookup: '音阶查询',
    modeReverse: '按音反查音阶',
    rootLabel: '根音',
    accidentalLabel: '升降号拼写',
    accAuto: '智能',
    accSharp: '升号 ♯',
    accFlat: '降号 ♭',
    octaveLabel: '八度',
    a4Label: 'A4 基准',
    categoryAll: '全部',
    categories: {
      diatonic: '自然大调',
      minor: '小调系列',
      mode: '调式音阶',
      pentatonic: '五声/布鲁斯',
      symmetric: '对称/全半音',
    },
    scaleTypeLabel: '音阶类型',
    formulaLabel: '音程公式',
    moodLabel: '色彩倾向',
    notesCountUnit: '音',
    relativeLabel: '关系调',
    jumpToRelative: '切换',
    notesTableTitle: '构成音、级数、唱名与频率',
    colDegree: '级数 / 简谱',
    colNote: '音名',
    colInterval: '音程',
    colFixedSolfege: '固定唱名',
    colMovableSolfege: '首调唱名',
    colFreq: '频率 (Hz)',
    playAscending: '上行试听',
    playDescending: '下行试听',
    playUpDown: '往返',
    playUnison: '齐奏',
    stop: '停止',
    toneLabel: '音色',
    tones: { piano: '柔和钢琴', pluck: '拨弦', pad: '温暖合成' },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    speedLabel: '速度',
    pianoTitle: '钢琴键位图（点击琴键试听）',
    pianoHint: '红色高亮为根音，蓝紫色为音阶构成音；共 2 个八度（25 键）',
    pianoOctaveStart: '起始八度',
    labelModeLabel: '标注',
    labelModes: { note: '音名', degree: '级数', fixed: '固定唱名', movable: '首调唱名' },
    guitarTitle: '吉他指板位置图（点击品格试听）',
    guitarHint: '自上而下为 1 弦（高音）至 6 弦（低音），0 品为空弦',
    tuningLabel: '调弦',
    fretsLabel: '品数',
    openStringLabel: '空弦',
    chordsTitle: '调内顺阶和弦（点击试听）',
    chordsHint: '由本七声音阶各音三度叠置而成，可用于快速和声编配',
    triadsTab: '三和弦',
    seventhsTab: '七和弦',
    reverseTitle: '按构成音反查音阶',
    reverseHint: '选择 2 个及以上音高（可点按下方按钮或迷你琴键），实时匹配包含这些音的音阶与调式',
    selectedNotesLabel: '已选音',
    rootFilterLabel: '限定根音',
    anyRoot: '不限',
    exactOnlyLabel: '仅精确匹配',
    clearSelection: '清空',
    minTwoNotes: '请至少选择 2 个不同的音高以开始反查。',
    noMatches: '未找到符合当前筛选条件的音阶，请尝试关闭“仅精确匹配”或取消根音限定。',
    matchesCount: (n) => `找到 ${n} 个匹配音阶`,
    exactBadge: '精确匹配',
    containsBadge: (extra) => `包含（+${extra} 音）`,
    viewScale: '查看详情',
    rootLegend: '根音',
    scaleToneLegend: '音阶音',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放试听音频。',
    clickToAudition: '点击任意音名试听',
  },
  'en-US': {
    privacyNote: '100% client-side music theory & real-time Web Audio synthesis. Zero external audio, zero network requests, and nothing saved to localStorage.',
    modeLookup: 'Scale Lookup',
    modeReverse: 'Reverse Lookup',
    rootLabel: 'Root',
    accidentalLabel: 'Spelling',
    accAuto: 'Smart',
    accSharp: 'Sharps ♯',
    accFlat: 'Flats ♭',
    octaveLabel: 'Octave',
    a4Label: 'A4 Ref',
    categoryAll: 'All',
    categories: {
      diatonic: 'Diatonic',
      minor: 'Minor',
      mode: 'Modes',
      pentatonic: 'Pentatonic / Blues',
      symmetric: 'Symmetric / Chromatic',
    },
    scaleTypeLabel: 'Scale Type',
    formulaLabel: 'Formula',
    moodLabel: 'Character',
    notesCountUnit: 'notes',
    relativeLabel: 'Relative',
    jumpToRelative: 'Switch',
    notesTableTitle: 'Scale Notes, Degrees, Solfège & Frequency',
    colDegree: 'Degree',
    colNote: 'Note',
    colInterval: 'Interval',
    colFixedSolfege: 'Fixed Do',
    colMovableSolfege: 'Movable Do',
    colFreq: 'Freq (Hz)',
    playAscending: 'Ascending',
    playDescending: 'Descending',
    playUpDown: 'Up & Down',
    playUnison: 'Unison',
    stop: 'Stop',
    toneLabel: 'Tone',
    tones: { piano: 'Soft Piano', pluck: 'Pluck', pad: 'Warm Pad' },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    speedLabel: 'Speed',
    pianoTitle: 'Piano Keyboard (click keys to play)',
    pianoHint: 'Rose highlights the root; indigo highlights scale tones across 2 octaves (25 keys).',
    pianoOctaveStart: 'Start Octave',
    labelModeLabel: 'Labels',
    labelModes: { note: 'Note', degree: 'Degree', fixed: 'Fixed Do', movable: 'Movable Do' },
    guitarTitle: 'Guitar Fretboard (click dots to play)',
    guitarHint: 'High string (1st) on top to low string (6th) on bottom; fret 0 is open string.',
    tuningLabel: 'Tuning',
    fretsLabel: 'Frets',
    openStringLabel: 'Open',
    chordsTitle: 'Diatonic Chords (click to play)',
    chordsHint: 'Stacked in thirds from each degree of this 7-note scale.',
    triadsTab: 'Triads',
    seventhsTab: 'Sevenths',
    reverseTitle: 'Reverse Scale Lookup',
    reverseHint: 'Pick 2 or more pitch classes below to find matching scales and modes.',
    selectedNotesLabel: 'Selected',
    rootFilterLabel: 'Root filter',
    anyRoot: 'Any',
    exactOnlyLabel: 'Exact match only',
    clearSelection: 'Clear',
    minTwoNotes: 'Select at least 2 distinct pitch classes to search.',
    noMatches: 'No matching scales found. Try turning off exact match or clearing the root filter.',
    matchesCount: (n) => `${n} matching scales found`,
    exactBadge: 'Exact',
    containsBadge: (extra) => `Contains (+${extra})`,
    viewScale: 'Inspect',
    rootLegend: 'Root',
    scaleToneLegend: 'Scale tone',
    audioUnsupported: 'Web Audio API is unavailable in this browser; playback is disabled.',
    clickToAudition: 'Click any note to hear it',
  },
  'ja-JP': {
    privacyNote: '純フロントエンドの音楽理論計算＆Web Audio リアルタイム合成。外部音源・通信・localStorage 保存は一切ありません。',
    modeLookup: 'スケール検索',
    modeReverse: '音から逆引き',
    rootLabel: 'ルート音',
    accidentalLabel: '異名同音表記',
    accAuto: '自動',
    accSharp: 'シャープ ♯',
    accFlat: 'フラット ♭',
    octaveLabel: 'オクターブ',
    a4Label: 'A4 基準',
    categoryAll: 'すべて',
    categories: {
      diatonic: 'メジャースケール',
      minor: 'マイナー系',
      mode: 'モード',
      pentatonic: 'ペンタ／ブルース',
      symmetric: 'シンメトリック／半音階',
    },
    scaleTypeLabel: 'スケール種別',
    formulaLabel: '音程公式',
    moodLabel: '響きの特徴',
    notesCountUnit: '音',
    relativeLabel: '平行調',
    jumpToRelative: '切替',
    notesTableTitle: '構成音・度数・階名・周波数',
    colDegree: '度数',
    colNote: '音名',
    colInterval: '音程',
    colFixedSolfege: '固定ド',
    colMovableSolfege: '移動ド',
    colFreq: '周波数 (Hz)',
    playAscending: '上行再生',
    playDescending: '下行再生',
    playUpDown: '往復',
    playUnison: 'ユニゾン',
    stop: '停止',
    toneLabel: '音色',
    tones: { piano: 'ソフトピアノ', pluck: 'プラック弦', pad: 'ウォームパッド' },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    speedLabel: '速度',
    pianoTitle: 'ピアノ鍵盤（クリックで試聴）',
    pianoHint: 'ローズ色がルート音、インディゴ色が構成音（2オクターブ・25鍵）。',
    pianoOctaveStart: '開始オクターブ',
    labelModeLabel: '表示',
    labelModes: { note: '音名', degree: '度数', fixed: '固定ド', movable: '移動ド' },
    guitarTitle: 'ギター指板図（クリックで試聴）',
    guitarHint: '上から1弦（高音）〜6弦（低音）、0フレットは開放弦です。',
    tuningLabel: 'チューニング',
    fretsLabel: 'フレット数',
    openStringLabel: '開放',
    chordsTitle: 'ダイアトニックコード（クリックで試聴）',
    chordsHint: 'この7音音階の各音を3度ずつ積み上げた基本コードです。',
    triadsTab: '三和音',
    seventhsTab: '四和音',
    reverseTitle: '構成音からスケールを逆引き',
    reverseHint: '2音以上のピッチクラスを選ぶと、それらを含むスケールやモードを検索します。',
    selectedNotesLabel: '選択音',
    rootFilterLabel: 'ルート指定',
    anyRoot: '指定なし',
    exactOnlyLabel: '完全一致のみ',
    clearSelection: 'クリア',
    minTwoNotes: '2種類以上の異なる音を選択してください。',
    noMatches: '該当するスケールが見つかりません。完全一致やルート指定を解除してみてください。',
    matchesCount: (n) => `${n} 件のスケールが見つかりました`,
    exactBadge: '完全一致',
    containsBadge: (extra) => `包含（+${extra}音）`,
    viewScale: '詳細を見る',
    rootLegend: 'ルート音',
    scaleToneLegend: '構成音',
    audioUnsupported: 'このブラウザは Web Audio API に対応していないため再生できません。',
    clickToAudition: '各音をクリックして試聴',
  },
}

const FRET_MARKERS = new Set([3, 5, 7, 9, 15, 17, 19, 21])
const DOUBLE_FRET_MARKERS = new Set([12])

function getScaleName(scale: (typeof SCALE_TYPES)[number], lang: Language): string {
  if (lang === 'en-US') return scale.nameEn
  if (lang === 'ja-JP') return scale.nameJa
  return scale.nameZh
}

function getScaleMood(scale: (typeof SCALE_TYPES)[number], lang: Language): string {
  if (lang === 'en-US') return scale.moodEn
  if (lang === 'ja-JP') return scale.moodJa
  return scale.moodZh
}

function getTuningName(tuning: (typeof GUITAR_TUNINGS)[number], lang: Language): string {
  if (lang === 'en-US') return tuning.nameEn
  if (lang === 'ja-JP') return tuning.nameJa
  return tuning.nameZh
}

export default function ScaleFinder() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  const [mode, setMode] = useState<FinderMode>('lookup')
  const [rootPc, setRootPc] = useState<number>(0) // C
  const [scaleId, setScaleId] = useState<ScaleTypeId>('major')
  const [categoryFilter, setCategoryFilter] = useState<ScaleCategory | 'all'>('all')
  const [accidentalPref, setAccidentalPref] = useState<AccidentalPref>('auto')
  const [baseOctave, setBaseOctave] = useState<number>(DEFAULT_BASE_OCTAVE)
  const [pianoStartOctave, setPianoStartOctave] = useState<number>(3)
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [labelDisplay, setLabelDisplay] = useState<LabelDisplay>('note')
  const [tuningId, setTuningId] = useState<GuitarTuningId>('standard')
  const [fretCount, setFretCount] = useState<number>(DEFAULT_FRETS)
  const [chordTab, setChordTab] = useState<'triad' | 'seventh'>('triad')

  // Audio controls
  const [tone, setTone] = useState<SynthTone>('piano')
  const [volume, setVolume] = useState<number>(0.65)
  const [muted, setMuted] = useState<boolean>(false)
  const [stepSec, setStepSec] = useState<number>(0.26)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [activeMidis, setActiveMidis] = useState<Set<number>>(new Set())
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  // Reverse lookup state
  const [reverseSelected, setReverseSelected] = useState<number[]>([0, 4, 7]) // C, E, G
  const [reverseExactOnly, setReverseExactOnly] = useState<boolean>(false)
  const [reverseRootFilter, setReverseRootFilter] = useState<number | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const activeNodesRef = useRef<Set<AudioNode>>(new Set())
  const timersRef = useRef<number[]>([])

  useEffect(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) setAudioSupported(false)
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id))
      timersRef.current = []
      activeNodesRef.current.forEach((node) => {
        try {
          if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
            ;(node as OscillatorNode).stop()
          }
          node.disconnect()
        } catch {
          // ignore already-stopped nodes
        }
      })
      activeNodesRef.current.clear()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  const getAudioCtx = useCallback((): AudioContext | null => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const stopPlayback = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    activeNodesRef.current.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          ;(node as OscillatorNode).stop()
        }
        node.disconnect()
      } catch {
        // ignore
      }
    })
    activeNodesRef.current.clear()
    setIsPlaying(false)
    setActiveMidis(new Set())
  }, [])

  const triggerFreq = useCallback(
    (freq: number, startOffsetSec: number, durationSec: number, gainScale = 1) => {
      if (muted || volume <= 0 || !Number.isFinite(freq) || freq <= 0) return
      const ctx = getAudioCtx()
      if (!ctx) return

      const now = ctx.currentTime + Math.max(0, startOffsetSec)
      const peakGain = Math.min(0.45, Math.max(0.01, volume * 0.28 * gainScale))

      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, now)
      master.connect(ctx.destination)

      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'

      if (tone === 'piano') {
        osc1.type = 'triangle'
        osc1.frequency.setValueAtTime(freq, now)
        osc2.type = 'sine'
        osc2.frequency.setValueAtTime(freq * 2, now)
        const subGain = ctx.createGain()
        subGain.gain.setValueAtTime(0.25, now)
        osc2.connect(subGain)
        subGain.connect(filter)
        osc1.connect(filter)
        filter.frequency.setValueAtTime(Math.min(5200, freq * 6), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 2.2), now + durationSec)
        master.gain.linearRampToValueAtTime(peakGain, now + 0.012)
        master.gain.exponentialRampToValueAtTime(peakGain * 0.52, now + 0.14)
        master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.22)
      } else if (tone === 'pluck') {
        osc1.type = 'sawtooth'
        osc1.frequency.setValueAtTime(freq, now)
        osc2.type = 'triangle'
        osc2.frequency.setValueAtTime(freq, now)
        osc1.connect(filter)
        osc2.connect(filter)
        filter.frequency.setValueAtTime(Math.min(4800, freq * 8), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.4), now + durationSec * 0.75)
        master.gain.linearRampToValueAtTime(peakGain * 0.9, now + 0.006)
        master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.16)
      } else {
        // Warm pad
        osc1.type = 'sine'
        osc1.frequency.setValueAtTime(freq, now)
        osc2.type = 'triangle'
        osc2.frequency.setValueAtTime(freq * 1.003, now)
        osc1.connect(filter)
        osc2.connect(filter)
        filter.frequency.setValueAtTime(Math.min(2400, freq * 4), now)
        master.gain.linearRampToValueAtTime(peakGain * 0.75, now + 0.09)
        master.gain.setValueAtTime(peakGain * 0.65, now + Math.max(0.1, durationSec * 0.7))
        master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.35)
      }

      filter.connect(master)

      const stopAt = now + durationSec + 0.4
      osc1.start(now)
      osc2.start(now)
      osc1.stop(stopAt)
      osc2.stop(stopAt)

      activeNodesRef.current.add(osc1)
      activeNodesRef.current.add(osc2)
      activeNodesRef.current.add(master)

      osc1.onended = () => {
        activeNodesRef.current.delete(osc1)
        activeNodesRef.current.delete(osc2)
        activeNodesRef.current.delete(master)
        try {
          osc1.disconnect()
          osc2.disconnect()
          filter.disconnect()
          master.disconnect()
        } catch {
          // ignore
        }
      }
    },
    [getAudioCtx, muted, tone, volume],
  )

  const playSingleMidi = useCallback(
    (midi: number, durationSec = 0.65) => {
      const freq = midiToFreq(midi, a4Hz)
      if (!freq) return
      triggerFreq(freq, 0, durationSec)
      setActiveMidis((prev) => {
        const next = new Set(prev)
        next.add(midi)
        return next
      })
      const tid = window.setTimeout(() => {
        setActiveMidis((prev) => {
          const next = new Set(prev)
          next.delete(midi)
          return next
        })
      }, Math.round(durationSec * 900))
      timersRef.current.push(tid)
    },
    [a4Hz, triggerFreq],
  )

  const playChordMidis = useCallback(
    (midis: readonly number[]) => {
      stopPlayback()
      setIsPlaying(true)
      const activeSet = new Set(midis)
      setActiveMidis(activeSet)
      const scaleGain = Math.min(1, 2.1 / Math.max(1, midis.length))
      midis.forEach((m, idx) => {
        const freq = midiToFreq(m, a4Hz)
        if (freq) triggerFreq(freq, idx * 0.035, 1.15, scaleGain)
      })
      const tid = window.setTimeout(() => {
        setIsPlaying(false)
        setActiveMidis(new Set())
      }, 1250)
      timersRef.current.push(tid)
    },
    [a4Hz, stopPlayback, triggerFreq],
  )

  const scaleResult = useMemo(
    () => buildScale(rootPc, scaleId, { accidentalPref, baseOctave, a4Hz }),
    [rootPc, scaleId, accidentalPref, baseOctave, a4Hz],
  )

  const filteredScaleTypes = useMemo(() => {
    if (categoryFilter === 'all') return SCALE_TYPES
    return SCALE_TYPES.filter((s) => s.category === categoryFilter)
  }, [categoryFilter])

  const pianoStartMidi = (pianoStartOctave + 1) * 12
  const pianoKeys = useMemo(
    () => buildPianoKeys(scaleResult, pianoStartMidi, DEFAULT_PIANO_WHITE_COUNT),
    [scaleResult, pianoStartMidi],
  )
  const whiteKeys = useMemo(() => pianoKeys.filter((k) => !k.isBlack), [pianoKeys])
  const blackKeys = useMemo(() => pianoKeys.filter((k) => k.isBlack), [pianoKeys])

  const guitarBoard = useMemo(
    () => buildGuitarFretboard(scaleResult, tuningId, fretCount),
    [scaleResult, tuningId, fretCount],
  )

  const reverseMatches = useMemo(
    () =>
      reverseLookupScales(reverseSelected, {
        exactOnly: reverseExactOnly,
        rootFilter: reverseRootFilter,
        accidentalPref,
      }),
    [reverseSelected, reverseExactOnly, reverseRootFilter, accidentalPref],
  )

  const playScale = useCallback(
    (auditionMode: AuditionMode) => {
      if (!scaleResult) return
      stopPlayback()
      const events = buildScaleAuditionSchedule(scaleResult, auditionMode, stepSec)
      if (events.length === 0) return

      setIsPlaying(true)
      const gainScale = auditionMode === 'unison' ? Math.min(1, 2.2 / Math.max(1, events.length)) : 1

      events.forEach((ev) => {
        triggerFreq(ev.frequency, ev.startSec, ev.durationSec, gainScale)
        const onId = window.setTimeout(() => {
          setActiveMidis((prev) => {
            const next = new Set(prev)
            next.add(ev.midi)
            return next
          })
        }, Math.round(ev.startSec * 1000))
        const offId = window.setTimeout(() => {
          setActiveMidis((prev) => {
            const next = new Set(prev)
            next.delete(ev.midi)
            return next
          })
        }, Math.round((ev.startSec + Math.min(ev.durationSec, 0.9)) * 1000))
        timersRef.current.push(onId, offId)
      })

      const totalMs =
        Math.max(...events.map((e) => e.startSec + e.durationSec)) * 1000 + 250
      const doneId = window.setTimeout(() => {
        setIsPlaying(false)
        setActiveMidis(new Set())
      }, Math.round(totalMs))
      timersRef.current.push(doneId)
    },
    [scaleResult, stepSec, stopPlayback, triggerFreq],
  )

  const toggleReverseNote = useCallback(
    (pc: number) => {
      setReverseSelected((prev) => {
        if (prev.includes(pc)) return prev.filter((x) => x !== pc)
        return [...prev, pc].sort((a, b) => a - b)
      })
      playSingleMidi(60 + pc, 0.45)
    },
    [playSingleMidi],
  )

  const rootButtonNames = useMemo(
    () => (accidentalPref === 'flat' ? FLAT_NAMES : SHARP_NAMES),
    [accidentalPref],
  )

  const getItemLabel = (item: {
    displayName: string
    degree: string | null
    fixedSolfege: string | null
    movableSolfege: string | null
  }): string => {
    if (labelDisplay === 'degree') return formatNoteGlyph(item.degree ?? '')
    if (labelDisplay === 'fixed') return formatNoteGlyph(item.fixedSolfege ?? '')
    if (labelDisplay === 'movable') return formatNoteGlyph(item.movableSolfege ?? '')
    return item.displayName
  }

  // Guitar SVG dimensions
  const fretWidth = fretCount > 15 ? 46 : 54
  const openColWidth = 44
  const stringGap = 28
  const padTop = 30
  const padBottom = 30
  const padRight = 20
  const svgWidth = openColWidth + fretCount * fretWidth + padRight
  const svgHeight = padTop + (guitarBoard.rows.length - 1) * stringGap + padBottom

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.privacyNote}</span>
          </div>
          {!audioSupported && (
            <span className="font-medium text-amber-700 dark:text-amber-300">{t.audioUnsupported}</span>
          )}
        </div>

        {/* Mode switcher + Audio controls bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => setMode('lookup')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                mode === 'lookup'
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Music className="h-4 w-4" />
              {t.modeLookup}
            </button>
            <button
              type="button"
              onClick={() => setMode('reverse')}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                mode === 'reverse'
                  ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Search className="h-4 w-4" />
              {t.modeReverse}
            </button>
          </div>

          {/* Synth tone & volume */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">{t.toneLabel}</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as SynthTone)}
                className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value="piano">{t.tones.piano}</option>
                <option value="pluck">{t.tones.pluck}</option>
                <option value="pad">{t.tones.pad}</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                title={muted ? t.unmute : t.mute}
                className="rounded-lg border border-gray-300 p-1.5 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setVolume(v)
                  if (v > 0 && muted) setMuted(false)
                }}
                aria-label={t.volumeLabel}
                className="w-20 accent-indigo-600"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">{t.a4Label}</span>
              <select
                value={a4Hz}
                onChange={(e) => setA4Hz(Number(e.target.value))}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value={432}>432 Hz</option>
                <option value={440}>440 Hz</option>
                <option value={442}>442 Hz</option>
              </select>
            </div>
          </div>
        </div>

        {mode === 'lookup' && scaleResult ? (
          <>
            {/* Selector panel */}
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              {/* Root & Spelling & Octave */}
              <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {t.rootLabel}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{t.clickToAudition}</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                    {rootButtonNames.map((name, idx) => {
                      const active = rootPc === idx
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setRootPc(idx)
                            playSingleMidi((baseOctave + 1) * 12 + idx, 0.5)
                          }}
                          className={`rounded-lg py-2 text-sm font-semibold transition ${
                            active
                              ? 'bg-rose-600 text-white shadow-sm'
                              : 'border border-gray-200 bg-gray-50 text-gray-800 hover:border-indigo-400 hover:bg-indigo-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-indigo-500'
                          }`}
                        >
                          {formatNoteGlyph(name)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {t.accidentalLabel}
                    </div>
                    <div className="flex rounded-lg bg-gray-100 p-0.5 text-xs dark:bg-gray-800">
                      {(['auto', 'sharp', 'flat'] as const).map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => setAccidentalPref(pref)}
                          className={`rounded-md px-2.5 py-1.5 font-medium transition ${
                            accidentalPref === pref
                              ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                              : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                          }`}
                        >
                          {pref === 'auto' ? t.accAuto : pref === 'sharp' ? t.accSharp : t.accFlat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {t.octaveLabel}
                    </div>
                    <select
                      value={baseOctave}
                      onChange={(e) => setBaseOctave(Number(e.target.value))}
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                    >
                      {[2, 3, 4, 5].map((oct) => (
                        <option key={oct} value={oct}>
                          C{oct}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Category filter & scale types */}
              <div className="space-y-2.5 border-t border-gray-100 pt-3.5 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {t.scaleTypeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      categoryFilter === 'all'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {t.categoryAll}
                  </button>
                  {(['diatonic', 'minor', 'mode', 'pentatonic', 'symmetric'] as ScaleCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                        categoryFilter === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {t.categories[cat]}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredScaleTypes.map((st) => {
                    const active = st.id === scaleId
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setScaleId(st.id)}
                        className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100'
                            : 'border-gray-200 bg-gray-50/70 text-gray-800 hover:border-indigo-300 hover:bg-white dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-200 dark:hover:border-indigo-600'
                        }`}
                      >
                        <span className="text-xs font-semibold leading-snug">{getScaleName(st, language)}</span>
                        <span className="mt-0.5 font-mono text-[10px] text-gray-500 dark:text-gray-400">
                          {st.stepFormula}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Summary & Playback Card */}
            <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-rose-50/40 p-5 shadow-sm dark:border-indigo-900/60 dark:from-indigo-950/30 dark:via-gray-900 dark:to-rose-950/20">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                      {scaleResult.rootDisplayName} {getScaleName(scaleResult.scale, language)}
                    </h2>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">
                      {scaleResult.notes.length} {t.notesCountUnit}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
                    <span>
                      <strong className="font-semibold text-gray-800 dark:text-gray-100">{t.formulaLabel}:</strong>{' '}
                      <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono dark:bg-gray-800">
                        {scaleResult.scale.stepFormula}
                      </code>
                    </span>
                    <span>
                      <strong className="font-semibold text-gray-800 dark:text-gray-100">{t.moodLabel}:</strong>{' '}
                      {getScaleMood(scaleResult.scale, language)}
                    </span>
                    {scaleResult.relative && (
                      <button
                        type="button"
                        onClick={() => {
                          setRootPc(scaleResult.relative!.rootPc)
                          setScaleId(scaleResult.relative!.scaleId)
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-gray-800 dark:text-indigo-300"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        {t.relativeLabel}: {scaleResult.relative.rootDisplayName}{' '}
                        {language === 'en-US'
                          ? scaleResult.relative.nameEn
                          : language === 'ja-JP'
                            ? scaleResult.relative.nameJa
                            : scaleResult.relative.nameZh}{' '}
                        ({t.jumpToRelative})
                      </button>
                    )}
                  </div>
                </div>

                {/* Playback controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playScale('ascending')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {t.playAscending}
                  </button>
                  <button
                    type="button"
                    onClick={() => playScale('descending')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-gray-800 dark:text-indigo-300"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {t.playDescending}
                  </button>
                  <button
                    type="button"
                    onClick={() => playScale('updown')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  >
                    {t.playUpDown}
                  </button>
                  <button
                    type="button"
                    onClick={() => playScale('unison')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  >
                    {t.playUnison}
                  </button>
                  {isPlaying && (
                    <button
                      type="button"
                      onClick={stopPlayback}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Square className="h-3.5 w-3.5" />
                      {t.stop}
                    </button>
                  )}
                  <select
                    value={stepSec}
                    onChange={(e) => setStepSec(Number(e.target.value))}
                    aria-label={t.speedLabel}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  >
                    <option value={0.42}>0.6×</option>
                    <option value={0.26}>1.0×</option>
                    <option value={0.18}>1.5×</option>
                  </select>
                </div>
              </div>

              {/* Scale note pills */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {scaleResult.notes.map((n, idx) => {
                  const isActive = activeMidis.has(n.midi)
                  const isRoot = idx === 0
                  return (
                    <button
                      key={`${n.pitchClass}-${idx}`}
                      type="button"
                      onClick={() => playSingleMidi(n.midi, 0.7)}
                      className={`flex min-w-[64px] flex-col items-center rounded-xl border px-3 py-2 transition ${
                        isActive
                          ? 'scale-105 border-amber-400 bg-amber-100 text-amber-900 shadow-md dark:border-amber-400 dark:bg-amber-500/30 dark:text-amber-100'
                          : isRoot
                            ? 'border-rose-300 bg-rose-600 text-white shadow-sm hover:bg-rose-700 dark:border-rose-500'
                            : 'border-indigo-200 bg-white text-gray-900 hover:border-indigo-400 hover:bg-indigo-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100'
                      }`}
                    >
                      <span className={`text-[10px] font-mono ${isRoot && !isActive ? 'text-rose-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        {n.jianpu} · {n.intervalLabel}
                      </span>
                      <span className="text-lg font-bold leading-tight">{n.displayName}</span>
                      <span className={`text-[10px] ${isRoot && !isActive ? 'text-rose-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        {n.movableSolfege}
                      </span>
                    </button>
                  )
                })}
                {/* Closing octave pill */}
                <button
                  type="button"
                  onClick={() => playSingleMidi(scaleResult.octaveClosingMidi, 0.7)}
                  className={`flex min-w-[64px] flex-col items-center rounded-xl border border-dashed px-3 py-2 transition ${
                    activeMidis.has(scaleResult.octaveClosingMidi)
                      ? 'scale-105 border-amber-400 bg-amber-100 text-amber-900 shadow-md'
                      : 'border-rose-300 bg-rose-50/70 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                  }`}
                >
                  <span className="text-[10px] font-mono text-rose-500 dark:text-rose-300">8 · P8</span>
                  <span className="text-lg font-bold leading-tight">{scaleResult.rootDisplayName}</span>
                  <span className="text-[10px] text-rose-500 dark:text-rose-300">Do</span>
                </button>
              </div>
            </div>

            {/* Piano Keyboard Visualization */}
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t.pianoTitle}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t.pianoHint}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-full bg-rose-600" />
                    <span className="text-gray-600 dark:text-gray-300">{t.rootLegend}</span>
                    <span className="ml-2 inline-block h-3 w-3 rounded-full bg-indigo-500" />
                    <span className="text-gray-600 dark:text-gray-300">{t.scaleToneLegend}</span>
                  </div>
                  <select
                    value={pianoStartOctave}
                    onChange={(e) => setPianoStartOctave(Number(e.target.value))}
                    aria-label={t.pianoOctaveStart}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                  >
                    {[2, 3, 4].map((o) => (
                      <option key={o} value={o}>
                        C{o}–C{o + 2}
                      </option>
                    ))}
                  </select>
                  <div className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-gray-800">
                    {(['note', 'degree', 'fixed', 'movable'] as LabelDisplay[]).map((lm) => (
                      <button
                        key={lm}
                        type="button"
                        onClick={() => setLabelDisplay(lm)}
                        className={`rounded-md px-2 py-1 font-medium transition ${
                          labelDisplay === lm
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                            : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
                        }`}
                      >
                        {t.labelModes[lm]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="relative mx-auto select-none" style={{ width: `${whiteKeys.length * 44}px`, height: '164px' }}>
                  {/* White keys */}
                  <div className="flex h-full">
                    {whiteKeys.map((key) => {
                      const active = activeMidis.has(key.midi)
                      return (
                        <button
                          key={key.midi}
                          type="button"
                          onClick={() => playSingleMidi(key.midi, 0.7)}
                          style={{ width: '44px' }}
                          title={`${key.noteName} (${key.frequency.toFixed(1)} Hz)`}
                          className={`relative flex h-full flex-col items-center justify-end rounded-b-lg border border-gray-300 pb-2 transition dark:border-gray-700 ${
                            active
                              ? 'bg-amber-200 dark:bg-amber-500/60'
                              : key.isRoot
                                ? 'bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/70'
                                : key.isInScale
                                  ? 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50'
                                  : 'bg-white hover:bg-gray-50 dark:bg-gray-800 dark:hover:bg-gray-700'
                          }`}
                        >
                          {key.isInScale && (
                            <span
                              className={`mb-1 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm ${
                                key.isRoot ? 'bg-rose-600' : 'bg-indigo-500'
                              }`}
                            >
                              {getItemLabel(key)}
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500">
                            {key.pitchClass === 0 ? `C${key.octave}` : ''}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Black keys */}
                  {blackKeys.map((key) => {
                    const active = activeMidis.has(key.midi)
                    const leftPx = (key.whiteIndex + 1) * 44 - 14
                    return (
                      <button
                        key={key.midi}
                        type="button"
                        onClick={() => playSingleMidi(key.midi, 0.7)}
                        style={{ left: `${leftPx}px`, width: '28px', height: '100px' }}
                        title={`${key.noteName} (${key.frequency.toFixed(1)} Hz)`}
                        className={`absolute top-0 z-10 flex flex-col items-center justify-end rounded-b-md border border-gray-900 pb-2 shadow-md transition ${
                          active
                            ? 'bg-amber-400 text-gray-900'
                            : key.isRoot
                              ? 'bg-rose-700 text-white hover:bg-rose-600'
                              : key.isInScale
                                ? 'bg-indigo-700 text-white hover:bg-indigo-600'
                                : 'bg-gray-900 text-gray-300 hover:bg-gray-700 dark:bg-gray-950'
                        }`}
                      >
                        {key.isInScale && (
                          <span className="text-[10px] font-bold leading-none">{getItemLabel(key)}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Guitar Fretboard SVG */}
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                    <Guitar className="h-4 w-4 text-indigo-500" />
                    {t.guitarTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t.guitarHint}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span>{t.tuningLabel}</span>
                    <select
                      value={tuningId}
                      onChange={(e) => setTuningId(e.target.value as GuitarTuningId)}
                      className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                    >
                      {GUITAR_TUNINGS.map((tn) => (
                        <option key={tn.id} value={tn.id}>
                          {getTuningName(tn, language)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span>{t.fretsLabel}</span>
                    <select
                      value={fretCount}
                      onChange={(e) => setFretCount(Number(e.target.value))}
                      className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                    >
                      <option value={12}>12</option>
                      <option value={15}>15</option>
                      <option value={17}>17</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full min-w-[680px] select-none"
                  role="img"
                  aria-label={t.guitarTitle}
                >
                  {/* Fretboard wood background */}
                  <rect
                    x={openColWidth}
                    y={padTop - 8}
                    width={fretCount * fretWidth}
                    height={(guitarBoard.rows.length - 1) * stringGap + 16}
                    rx={6}
                    className="fill-amber-50/90 dark:fill-stone-800/90"
                  />

                  {/* Nut (fret 0 divider) */}
                  <line
                    x1={openColWidth}
                    y1={padTop - 8}
                    x2={openColWidth}
                    y2={padTop + (guitarBoard.rows.length - 1) * stringGap + 8}
                    strokeWidth={5}
                    className="stroke-stone-700 dark:stroke-stone-300"
                  />

                  {/* Fret lines & fret numbers */}
                  {Array.from({ length: fretCount }, (_, i) => {
                    const fretNum = i + 1
                    const x = openColWidth + fretNum * fretWidth
                    const midX = x - fretWidth / 2
                    const midY = padTop + ((guitarBoard.rows.length - 1) * stringGap) / 2
                    return (
                      <g key={fretNum}>
                        <line
                          x1={x}
                          y1={padTop - 8}
                          x2={x}
                          y2={padTop + (guitarBoard.rows.length - 1) * stringGap + 8}
                          strokeWidth={1.5}
                          className="stroke-stone-300 dark:stroke-stone-600"
                        />
                        {FRET_MARKERS.has(fretNum) && (
                          <circle cx={midX} cy={midY} r={5} className="fill-stone-300/70 dark:fill-stone-600/70" />
                        )}
                        {DOUBLE_FRET_MARKERS.has(fretNum) && (
                          <>
                            <circle cx={midX} cy={midY - 28} r={5} className="fill-stone-300/70 dark:fill-stone-600/70" />
                            <circle cx={midX} cy={midY + 28} r={5} className="fill-stone-300/70 dark:fill-stone-600/70" />
                          </>
                        )}
                        <text
                          x={midX}
                          y={svgHeight - 8}
                          textAnchor="middle"
                          fontSize={11}
                          className="fill-gray-500 font-mono dark:fill-gray-400"
                        >
                          {fretNum}
                        </text>
                      </g>
                    )
                  })}

                  <text
                    x={openColWidth / 2}
                    y={svgHeight - 8}
                    textAnchor="middle"
                    fontSize={10}
                    className="fill-gray-500 dark:fill-gray-400"
                  >
                    {t.openStringLabel}
                  </text>

                  {/* Strings */}
                  {guitarBoard.rows.map((row, rowIdx) => {
                    const y = padTop + rowIdx * stringGap
                    const thickness = 1.2 + rowIdx * 0.42
                    const label = guitarBoard.tuning.labels[guitarBoard.tuning.labels.length - 1 - rowIdx]
                    return (
                      <g key={`str-${rowIdx}`}>
                        <text
                          x={10}
                          y={y + 4}
                          fontSize={11}
                          fontWeight={600}
                          className="fill-gray-500 font-mono dark:fill-gray-400"
                        >
                          {formatNoteGlyph(label)}
                        </text>
                        <line
                          x1={openColWidth}
                          y1={y}
                          x2={openColWidth + fretCount * fretWidth}
                          y2={y}
                          strokeWidth={thickness}
                          className="stroke-stone-500/80 dark:stroke-stone-400/70"
                        />
                        {row.map((pos) => {
                          if (!pos.isInScale) return null
                          const cx =
                            pos.fret === 0
                              ? openColWidth - 15
                              : openColWidth + pos.fret * fretWidth - fretWidth / 2
                          const active = activeMidis.has(pos.midi)
                          const lbl = getItemLabel(pos)
                          return (
                            <g
                              key={`p-${rowIdx}-${pos.fret}`}
                              onClick={() => playSingleMidi(pos.midi, 0.7)}
                              className="cursor-pointer"
                            >
                              <title>{`${pos.noteName} · ${t.openStringLabel === 'Open' ? `S${pos.stringNumber} F${pos.fret}` : `${pos.stringNumber}弦 ${pos.fret}品`} (${pos.frequency.toFixed(1)} Hz)`}</title>
                              <circle
                                cx={cx}
                                cy={y}
                                r={active ? 12.5 : pos.isRoot ? 11.5 : 10.5}
                                className={
                                  active
                                    ? 'fill-amber-400 stroke-amber-700'
                                    : pos.isRoot
                                      ? 'fill-rose-600 stroke-rose-800 dark:stroke-rose-300'
                                      : 'fill-indigo-600 stroke-indigo-800 dark:fill-indigo-500 dark:stroke-indigo-200'
                                }
                                strokeWidth={1.2}
                              />
                              <text
                                x={cx}
                                y={y + 3.5}
                                textAnchor="middle"
                                fontSize={lbl.length > 2 ? 8 : 9.5}
                                fontWeight={700}
                                className={active ? 'fill-gray-900' : 'fill-white'}
                              >
                                {lbl}
                              </text>
                            </g>
                          )
                        })}
                      </g>
                    )
                  })}
                </svg>
              </div>
            </div>

            {/* Diatonic chords (only for 7-note scales) */}
            {scaleResult.diatonicChords.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t.chordsTitle}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t.chordsHint}</p>
                  </div>
                  <div className="flex rounded-lg bg-gray-100 p-0.5 text-xs dark:bg-gray-800">
                    <button
                      type="button"
                      onClick={() => setChordTab('triad')}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        chordTab === 'triad'
                          ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {t.triadsTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChordTab('seventh')}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        chordTab === 'seventh'
                          ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-900 dark:text-indigo-400'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {t.seventhsTab}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {scaleResult.diatonicChords.map((ch) => {
                    const sym = chordTab === 'triad' ? ch.symbol : ch.seventhSymbol
                    const midis = chordTab === 'triad' ? ch.midiNotes : ch.seventhMidiNotes
                    return (
                      <button
                        key={ch.degreeIndex}
                        type="button"
                        onClick={() => playChordMidis(midis)}
                        className="flex flex-col items-center rounded-xl border border-gray-200 bg-gray-50/70 p-2.5 transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-gray-700 dark:bg-gray-800/70 dark:hover:border-indigo-500"
                      >
                        <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                          {ch.roman}
                        </span>
                        <span className="mt-0.5 text-base font-bold text-gray-900 dark:text-white">{sym}</span>
                        <span className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
                          {ch.notes.join(' · ')}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Notes Detail Table */}
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t.notesTableTitle}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                      <th className="px-3 py-2 font-medium">{t.colDegree}</th>
                      <th className="px-3 py-2 font-medium">{t.colNote}</th>
                      <th className="px-3 py-2 font-medium">{t.colInterval}</th>
                      <th className="px-3 py-2 font-medium">{t.colFixedSolfege}</th>
                      <th className="px-3 py-2 font-medium">{t.colMovableSolfege}</th>
                      <th className="px-3 py-2 font-medium text-right">{t.colFreq}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {scaleResult.notes.map((n, idx) => (
                      <tr
                        key={`${n.pitchClass}-${idx}`}
                        onClick={() => playSingleMidi(n.midi, 0.6)}
                        className="cursor-pointer transition hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30"
                      >
                        <td className="px-3 py-2 font-mono font-semibold text-gray-700 dark:text-gray-200">
                          {n.jianpu}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 font-bold ${
                              idx === 0
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                            }`}
                          >
                            {n.displayName}
                            {n.octave}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-gray-600 dark:text-gray-300">{n.intervalLabel}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{formatNoteGlyph(n.fixedSolfege)}</td>
                        <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{n.movableSolfege}</td>
                        <td className="px-3 py-2 text-right font-mono text-gray-700 dark:text-gray-300">
                          {n.frequency.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* Reverse Lookup Mode */
          <div className="space-y-4">
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t.reverseTitle}</h2>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t.reverseHint}</p>
              </div>

              {/* 12 Pitch class selector */}
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                {rootButtonNames.map((name, pc) => {
                  const selected = reverseSelected.includes(pc)
                  return (
                    <button
                      key={pc}
                      type="button"
                      onClick={() => toggleReverseNote(pc)}
                      className={`rounded-xl py-2.5 text-sm font-bold transition ${
                        selected
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'border border-gray-200 bg-gray-50 text-gray-800 hover:border-indigo-400 hover:bg-indigo-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {formatNoteGlyph(name)}
                    </button>
                  )
                })}
              </div>

              {/* Filters & Selected readout */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-600 dark:text-gray-300">{t.selectedNotesLabel}:</span>
                  {reverseSelected.length === 0 ? (
                    <span className="text-gray-400">—</span>
                  ) : (
                    reverseSelected.map((pc) => (
                      <span
                        key={pc}
                        className="rounded-md bg-indigo-100 px-2 py-0.5 font-mono font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
                      >
                        {formatNoteGlyph(rootButtonNames[pc])}
                      </span>
                    ))
                  )}
                  <button
                    type="button"
                    onClick={() => setReverseSelected([])}
                    className="ml-1 inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-0.5 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t.clearSelection}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <span>{t.rootFilterLabel}</span>
                    <select
                      value={reverseRootFilter === null ? '' : String(reverseRootFilter)}
                      onChange={(e) => setReverseRootFilter(e.target.value === '' ? null : Number(e.target.value))}
                      className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                    >
                      <option value="">{t.anyRoot}</option>
                      {rootButtonNames.map((n, pc) => (
                        <option key={pc} value={pc}>
                          {formatNoteGlyph(n)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={reverseExactOnly}
                      onChange={(e) => setReverseExactOnly(e.target.checked)}
                      className="rounded border-gray-300 accent-indigo-600"
                    />
                    {t.exactOnlyLabel}
                  </label>
                </div>
              </div>
            </div>

            {/* Results */}
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              {reverseSelected.length < 2 ? (
                <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{t.minTwoNotes}</p>
              ) : reverseMatches.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{t.noMatches}</p>
              ) : (
                <>
                  <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {t.matchesCount(reverseMatches.length)}
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {reverseMatches.slice(0, 60).map((m) => (
                      <div
                        key={`${m.rootPc}-${m.scale.id}`}
                        className="flex flex-col justify-between rounded-xl border border-gray-200 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-bold text-gray-900 dark:text-white">
                              {m.rootDisplayName} {getScaleName(m.scale, language)}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                m.matchType === 'exact'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200'
                                  : 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200'
                              }`}
                            >
                              {m.matchType === 'exact' ? t.exactBadge : t.containsBadge(m.extraNotesCount)}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {m.displayNotes.map((dn, i) => (
                              <span
                                key={`${dn}-${i}`}
                                className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                                  i === 0
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                    : 'bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-300'
                                }`}
                              >
                                {dn}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRootPc(m.rootPc)
                            setScaleId(m.scale.id)
                            setCategoryFilter('all')
                            setMode('lookup')
                          }}
                          className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          {t.viewScale}
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
