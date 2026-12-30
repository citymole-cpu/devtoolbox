import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPref,
  type ChordCandidate,
  type ChordQualityCategory,
  type MatchKind,
  CHORD_PATTERNS,
  CHORD_PRESETS,
  DEFAULT_PIANO_KEYS,
  DEFAULT_PIANO_WHITE_COUNT,
  buildAuditionSchedule,
  buildCandidateVoicingMidis,
  formatNoteGlyph,
  identifyChordsFromMidis,
  midiToFreq,
  midiToNoteName,
  parseNoteListText,
  pitchClassToGlyph,
} from '../../lib/chordIdentifier'
import {
  ArrowRight,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'

type SynthTone = 'piano' | 'pluck' | 'pad'

interface LocaleText {
  privacyNote: string
  crossLinkLabel: string
  accidentalLabel: string
  sharp: string
  flat: string
  bassLabel: string
  bassAuto: string
  includePartialLabel: string
  toneLabel: string
  tones: Record<SynthTone, string>
  mute: string
  unmute: string
  volumeLabel: string
  playSelectedBlock: string
  playSelectedArp: string
  stop: string
  clear: string
  quickInputLabel: string
  quickInputPlaceholder: string
  quickInputApply: string
  quickInputHint: string
  quickInputInvalid: (bad: string[]) => string
  quickInputEmpty: string
  presetsLabel: string
  pianoTitle: string
  pianoHint: string
  selectedNotesLabel: string
  noNotesSelected: string
  bassTag: string
  duplicatesNotice: (count: number) => string
  candidatesTitle: string
  bestMatchBadge: string
  otherMatchesTitle: string
  minTwoNotesTitle: string
  minTwoNotesHint: string
  noMatchTitle: string
  noMatchHint: string
  dyadLabel: string
  semitonesUnit: (n: number) => string
  matchBadges: Record<MatchKind, string>
  rootPosition: string
  inversionLabel: (n: number, bassGlyph: string) => string
  slashBassLabel: (bassGlyph: string) => string
  formulaLabel: string
  semitonesLabel: string
  notesLabel: string
  missingLabel: (intervals: string) => string
  playBlock: string
  playArp: string
  audioUnsupported: string
  referenceTitle: string
  referenceHint: string
  refCols: {
    symbol: string
    name: string
    formula: string
    semitones: string
  }
  categories: Record<ChordQualityCategory, string>
  rootTag: string
  omittedTag: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '纯前端和弦识别与 Web Audio 实时合成试听，零外部音频、零网络请求、不写入 localStorage（仅本页内存运行）',
    crossLinkLabel: '按和弦名查构成（和弦查询）',
    accidentalLabel: '变音拼写',
    sharp: '升号 ♯',
    flat: '降号 ♭',
    bassLabel: '低音（转位）',
    bassAuto: '自动（最低音）',
    includePartialLabel: '显示省略五音 / 接近候选',
    toneLabel: '音色',
    tones: {
      piano: '柔和钢琴',
      pluck: '温暖拨弦',
      pad: '氛围合成',
    },
    mute: '静音',
    unmute: '取消静音',
    volumeLabel: '音量',
    playSelectedBlock: '齐奏所选音',
    playSelectedArp: '分解所选音',
    stop: '停止',
    clear: '清空',
    quickInputLabel: '输入音名快选',
    quickInputPlaceholder: '例如：C E G、E-G-C 或 C Eb G Bb（支持八度如 E3 G3 C4）',
    quickInputApply: '应用到键盘',
    quickInputHint: '支持空格、逗号、短横线或斜杠分隔，支持 #/b 与 ♯/♭。',
    quickInputInvalid: (bad) => `无法识别的音名：${bad.join('、')}（有效范围 A–G，可选单升/降号与八度 0–8）`,
    quickInputEmpty: '请至少输入一个音名，或直接在下方钢琴键盘上点选音符。',
    presetsLabel: '示例和弦',
    pianoTitle: '交互式钢琴键盘（C3 – B5）',
    pianoHint: '点击琴键选中或取消选中音符，自动以最低音作为低音（橙色标记）判定转位与斜杠和弦。',
    selectedNotesLabel: '已选音符',
    noNotesSelected: '尚未选择音符',
    bassTag: '低音',
    duplicatesNotice: (count) => `已自动合并 ${count} 个八度重复音`,
    candidatesTitle: '识别结果与候选和弦',
    bestMatchBadge: '最佳匹配',
    otherMatchesTitle: '其他候选解释',
    minTwoNotesTitle: '请至少选择 2 个不同的音级',
    minTwoNotesHint: '在上方钢琴键盘点选至少 2 个不同音名，或点击「示例和弦」快速体验。',
    noMatchTitle: '未找到常见和弦匹配',
    noMatchHint: '可尝试开启「显示省略五音 / 接近候选」，或增减音符查看常见三/七/九/十一/十三和弦。',
    dyadLabel: '双音音程',
    semitonesUnit: (n) => `${n} 半音`,
    matchBadges: {
      exact: '精确匹配',
      omit5: '省略五音',
      partial: '接近匹配',
    },
    rootPosition: '原位（根音在最低音）',
    inversionLabel: (n, bassGlyph) => `第 ${n} 转位（低音 ${bassGlyph}）`,
    slashBassLabel: (bassGlyph) => `斜杠低音（非和弦音 ${bassGlyph}）`,
    formulaLabel: '音程公式',
    semitonesLabel: '半音间隔',
    notesLabel: '构成音',
    missingLabel: (intervals) => `缺少：${intervals}`,
    playBlock: '齐奏试听',
    playArp: '分解试听',
    audioUnsupported: '当前浏览器不支持 Web Audio API，识别功能仍可正常使用。',
    referenceTitle: '常见和弦公式速查',
    referenceHint: '支持 34 种以上常用三和弦、挂留、六和弦、七和弦、九/十一/十三和弦与变化属和弦识别。',
    refCols: {
      symbol: '标记',
      name: '名称',
      formula: '音程公式',
      semitones: '半音偏移',
    },
    categories: {
      triad: '三和弦 / 挂留',
      seventh: '七和弦',
      sixth: '六和弦',
      extended: '加音 / 延伸',
      altered: '变化和弦',
    },
    rootTag: '根',
    omittedTag: '缺',
  },
  'en-US': {
    privacyNote:
      'Client-side chord identification and real-time Web Audio audition. Zero external audio, zero network requests, and zero localStorage persistence.',
    crossLinkLabel: 'Look up notes by chord name (Chord Finder)',
    accidentalLabel: 'Spelling',
    sharp: 'Sharp ♯',
    flat: 'Flat ♭',
    bassLabel: 'Bass (Inversion)',
    bassAuto: 'Auto (lowest note)',
    includePartialLabel: 'Show omit-5 / partial matches',
    toneLabel: 'Tone',
    tones: {
      piano: 'Soft Piano',
      pluck: 'Warm Pluck',
      pad: 'Warm Pad',
    },
    mute: 'Mute',
    unmute: 'Unmute',
    volumeLabel: 'Volume',
    playSelectedBlock: 'Play Selected',
    playSelectedArp: 'Arpeggiate',
    stop: 'Stop',
    clear: 'Clear',
    quickInputLabel: 'Quick note input',
    quickInputPlaceholder: 'e.g. C E G, E-G-C, or C Eb G Bb (optional octaves like E3 G3 C4)',
    quickInputApply: 'Apply to Piano',
    quickInputHint: 'Separate notes with spaces, commas, hyphens, or slashes (#/b and ♯/♭ supported).',
    quickInputInvalid: (bad) =>
      `Unrecognized note(s): ${bad.join(', ')} (valid: A–G, optional single accidental, optional octave 0–8).`,
    quickInputEmpty: 'Enter at least one note name, or click keys directly on the piano keyboard below.',
    presetsLabel: 'Try an example',
    pianoTitle: 'Interactive Piano Keyboard (C3 – B5)',
    pianoHint:
      'Click keys to toggle notes. The lowest selected key is automatically treated as the bass (amber badge) for inversions and slash chords.',
    selectedNotesLabel: 'Selected Notes',
    noNotesSelected: 'No notes selected yet',
    bassTag: 'Bass',
    duplicatesNotice: (count) => `Merged ${count} duplicate octave note${count > 1 ? 's' : ''}`,
    candidatesTitle: 'Identified Chord Candidates',
    bestMatchBadge: 'Best Match',
    otherMatchesTitle: 'Other Possible Interpretations',
    minTwoNotesTitle: 'Select at least 2 distinct pitch classes',
    minTwoNotesHint: 'Click 2 or more distinct notes on the keyboard above, or pick an example preset.',
    noMatchTitle: 'No standard chord match found',
    noMatchHint: 'Try enabling "Show omit-5 / partial matches" or adding/removing a note.',
    dyadLabel: 'Interval (Dyad)',
    semitonesUnit: (n) => `${n} semitone${n === 1 ? '' : 's'}`,
    matchBadges: {
      exact: 'Exact Match',
      omit5: 'Omit 5',
      partial: 'Partial Match',
    },
    rootPosition: 'Root position',
    inversionLabel: (n, bassGlyph) => {
      const ord = n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
      return `${ord} inversion (bass ${bassGlyph})`
    },
    slashBassLabel: (bassGlyph) => `Slash bass (non-chord tone ${bassGlyph})`,
    formulaLabel: 'Formula',
    semitonesLabel: 'Semitones',
    notesLabel: 'Chord Tones',
    missingLabel: (intervals) => `Missing: ${intervals}`,
    playBlock: 'Play Block',
    playArp: 'Arpeggio',
    audioUnsupported: 'Web Audio API is unavailable in this browser; chord identification still works normally.',
    referenceTitle: 'Chord Formula Reference',
    referenceHint: 'Supports 34+ triads, suspended, 6ths, 7ths, 9th/11th/13th, and altered dominant chords.',
    refCols: {
      symbol: 'Symbol',
      name: 'Quality',
      formula: 'Formula',
      semitones: 'Semitones',
    },
    categories: {
      triad: 'Triads / Sus',
      seventh: '7ths',
      sixth: '6ths',
      extended: 'Add / Extended',
      altered: 'Altered',
    },
    rootTag: 'R',
    omittedTag: 'miss',
  },
  'ja-JP': {
    privacyNote:
      'ブラウザ完結のコード判定・Web Audio リアルタイム試聴。外部音源・通信・localStorage 保存なし（ページ内メモリのみ）。',
    crossLinkLabel: 'コード名から構成音を調べる（コード検索）',
    accidentalLabel: '臨時記号表記',
    sharp: 'シャープ ♯',
    flat: 'フラット ♭',
    bassLabel: 'ベース音（転回形）',
    bassAuto: '自動（最低音）',
    includePartialLabel: '5度省略・部分一致候補を表示',
    toneLabel: '音色',
    tones: {
      piano: 'ソフトピアノ',
      pluck: 'ウォームプラック',
      pad: 'ウォームパッド',
    },
    mute: 'ミュート',
    unmute: 'ミュート解除',
    volumeLabel: '音量',
    playSelectedBlock: '選択音を和音再生',
    playSelectedArp: 'アルペジオ再生',
    stop: '停止',
    clear: 'クリア',
    quickInputLabel: '音名クイック入力',
    quickInputPlaceholder: '例：C E G、E-G-C、C Eb G Bb（オクターブ可：E3 G3 C4）',
    quickInputApply: '鍵盤に反映',
    quickInputHint: 'スペース・カンマ・ハイフン・スラッシュ区切り、#/b と ♯/♭ に対応。',
    quickInputInvalid: (bad) =>
      `認識できない音名：${bad.join('、')}（有効範囲 A–G、単一臨時記号、オクターブ 0–8）`,
    quickInputEmpty: '音名を1つ以上入力するか、下のピアノ鍵盤をクリックしてください。',
    presetsLabel: 'サンプルコード',
    pianoTitle: 'インタラクティブピアノ鍵盤（C3 – B5）',
    pianoHint: '鍵盤をクリックして音を選択・解除。最低音はベース音（アンバー表示）として転回形・オンコードを判定します。',
    selectedNotesLabel: '選択中の音',
    noNotesSelected: '音が選択されていません',
    bassTag: 'ベース',
    duplicatesNotice: (count) => `オクターブ重複 ${count} 音を自動統合しました`,
    candidatesTitle: '判定結果・コード候補',
    bestMatchBadge: '最有力候補',
    otherMatchesTitle: 'その他の候補解釈',
    minTwoNotesTitle: '異なる音を 2 つ以上選択してください',
    minTwoNotesHint: '上のピアノ鍵盤で 2 つ以上の音を選ぶか、サンプルコードを押してください。',
    noMatchTitle: '一致する定番コードが見つかりません',
    noMatchHint: '「5度省略・部分一致候補を表示」をオンにするか、音を追加・削除してお試しください。',
    dyadLabel: '2音の音程',
    semitonesUnit: (n) => `${n} 半音`,
    matchBadges: {
      exact: '完全一致',
      omit5: '5度省略',
      partial: '近似候補',
    },
    rootPosition: '基本形（ルートが最低音）',
    inversionLabel: (n, bassGlyph) => `第 ${n} 転回形（ベース ${bassGlyph}）`,
    slashBassLabel: (bassGlyph) => `分数コード（非和声音 ${bassGlyph}）`,
    formulaLabel: '度数構成',
    semitonesLabel: '半音間隔',
    notesLabel: '構成音',
    missingLabel: (intervals) => `省略：${intervals}`,
    playBlock: '和音試聴',
    playArp: '分散試聴',
    audioUnsupported: 'このブラウザは Web Audio API 非対応ですが、コード判定はそのまま利用できます。',
    referenceTitle: '主要コード度数早見表',
    referenceHint: '34種類以上のトライアド・sus・6th・7th・9th/11th/13th・オルタードコードに対応。',
    refCols: {
      symbol: '記号',
      name: 'コード名',
      formula: '度数構成',
      semitones: '半音',
    },
    categories: {
      triad: 'トライアド / sus',
      seventh: '7th',
      sixth: '6th',
      extended: 'アド / テンション',
      altered: 'オルタード',
    },
    rootTag: 'R',
    omittedTag: '欠',
  },
}

const WHITE_KEYS = DEFAULT_PIANO_KEYS.filter((k) => !k.isBlack)
const BLACK_KEYS = DEFAULT_PIANO_KEYS.filter((k) => k.isBlack)

export default function ChordIdentifier() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']
  const langKey = language === 'en-US' ? 'en' : language === 'ja-JP' ? 'ja' : 'zh'

  // Default example: C major triad (C4, E4, G4)
  const [selectedMidis, setSelectedMidis] = useState<number[]>([60, 64, 67])
  const [accidental, setAccidental] = useState<AccidentalPref>('sharp')
  const [bassOverride, setBassOverride] = useState<number | 'auto'>('auto')
  const [includePartial, setIncludePartial] = useState(true)
  const [quickInput, setQuickInput] = useState('C E G')
  const [inputError, setInputError] = useState<string | null>(null)
  const [tone, setTone] = useState<SynthTone>('piano')
  const [volume, setVolume] = useState(0.7)
  const [muted, setMuted] = useState(false)
  const [playingMidis, setPlayingMidis] = useState<Set<number>>(new Set())
  const [audioSupported, setAudioSupported] = useState(true)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const activeNodesRef = useRef<Array<{ stop: () => void }>>([])
  const timersRef = useRef<number[]>([])

  // Ensure AudioContext cleanup on unmount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const AC =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) setAudioSupported(false)
    }
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id))
      timersRef.current = []
      activeNodesRef.current.forEach((n) => {
        try {
          n.stop()
        } catch {
          // ignore
        }
      })
      activeNodesRef.current = []
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AC =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AC()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const stopPlayback = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    activeNodesRef.current.forEach((n) => {
      try {
        n.stop()
      } catch {
        // ignore already stopped
      }
    })
    activeNodesRef.current = []
    setPlayingMidis(new Set())
  }, [])

  const playSingleNote = useCallback(
    (midi: number, durationSec: number = 1.15) => {
      if (muted || volume <= 0) return
      const ctx = getAudioContext()
      if (!ctx) return
      const freq = midiToFreq(midi)
      if (!freq) return

      const now = ctx.currentTime
      const masterGain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'

      const vol = Math.max(0.001, Math.min(volume, 1)) * 0.24

      if (tone === 'piano') {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        osc1.type = 'triangle'
        osc2.type = 'sine'
        osc1.frequency.setValueAtTime(freq, now)
        osc2.frequency.setValueAtTime(freq * 2, now)
        const g2 = ctx.createGain()
        g2.gain.setValueAtTime(0.18, now)
        filter.frequency.setValueAtTime(Math.min(freq * 6, 4200), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.5, 450), now + durationSec)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(vol, now + 0.015)
        masterGain.gain.exponentialRampToValueAtTime(vol * 0.45, now + 0.18)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
        osc1.connect(filter)
        osc2.connect(g2)
        g2.connect(filter)
        filter.connect(masterGain)
        masterGain.connect(ctx.destination)
        osc1.start(now)
        osc2.start(now)
        osc1.stop(now + durationSec + 0.05)
        osc2.stop(now + durationSec + 0.05)
        activeNodesRef.current.push({
          stop: () => {
            masterGain.gain.cancelScheduledValues(ctx.currentTime)
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02)
            osc1.stop(ctx.currentTime + 0.08)
            osc2.stop(ctx.currentTime + 0.08)
          },
        })
      } else if (tone === 'pluck') {
        const osc = ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(freq, now)
        filter.frequency.setValueAtTime(Math.min(freq * 7, 3600), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.2, 320), now + durationSec * 0.65)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(vol * 0.78, now + 0.008)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.85)
        osc.connect(filter)
        filter.connect(masterGain)
        masterGain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + durationSec + 0.05)
        activeNodesRef.current.push({
          stop: () => {
            masterGain.gain.cancelScheduledValues(ctx.currentTime)
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02)
            osc.stop(ctx.currentTime + 0.08)
          },
        })
      } else {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        osc1.type = 'sine'
        osc2.type = 'triangle'
        osc1.frequency.setValueAtTime(freq, now)
        osc2.frequency.setValueAtTime(freq, now)
        osc2.detune.setValueAtTime(5, now)
        filter.frequency.setValueAtTime(Math.min(freq * 3.5, 2200), now)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(vol * 0.6, now + 0.14)
        masterGain.gain.setValueAtTime(vol * 0.52, now + Math.max(0.2, durationSec - 0.35))
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.2)
        osc1.connect(filter)
        osc2.connect(filter)
        filter.connect(masterGain)
        masterGain.connect(ctx.destination)
        osc1.start(now)
        osc2.start(now)
        osc1.stop(now + durationSec + 0.25)
        osc2.stop(now + durationSec + 0.25)
        activeNodesRef.current.push({
          stop: () => {
            masterGain.gain.cancelScheduledValues(ctx.currentTime)
            masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03)
            osc1.stop(ctx.currentTime + 0.1)
            osc2.stop(ctx.currentTime + 0.1)
          },
        })
      }
    },
    [getAudioContext, muted, tone, volume]
  )

  const playMidis = useCallback(
    (midis: readonly number[], mode: 'block' | 'arpeggio') => {
      if (midis.length === 0) return
      stopPlayback()
      const schedule = buildAuditionSchedule(midis, mode, 135)
      const durationSec = mode === 'arpeggio' ? 0.95 : 1.35

      if (mode === 'block') {
        setPlayingMidis(new Set(midis))
      }

      let maxDelay = 0
      schedule.forEach(({ midi, delayMs }) => {
        if (delayMs > maxDelay) maxDelay = delayMs
        const timer = window.setTimeout(() => {
          playSingleNote(midi, durationSec)
          if (mode === 'arpeggio') {
            setPlayingMidis((prev) => {
              const next = new Set(prev)
              next.add(midi)
              return next
            })
          }
        }, delayMs)
        timersRef.current.push(timer)
      })

      const clearTimer = window.setTimeout(() => {
        setPlayingMidis(new Set())
        activeNodesRef.current = []
      }, maxDelay + Math.round(durationSec * 1000))
      timersRef.current.push(clearTimer)
    },
    [playSingleNote, stopPlayback]
  )

  const sortedMidis = useMemo(() => [...selectedMidis].sort((a, b) => a - b), [selectedMidis])
  const selectedMidiSet = useMemo(() => new Set(sortedMidis), [sortedMidis])
  const uniqueSelectedPcs = useMemo(() => {
    const out: number[] = []
    const seen = new Set<number>()
    for (const m of sortedMidis) {
      const pc = m % 12
      if (!seen.has(pc)) {
        seen.add(pc)
        out.push(pc)
      }
    }
    return out
  }, [sortedMidis])

  // Keep bassOverride valid if the user deselects that pitch class
  const effectiveBassOverride = useMemo(() => {
    if (bassOverride === 'auto') return undefined
    if (uniqueSelectedPcs.includes(bassOverride)) return bassOverride
    return undefined
  }, [bassOverride, uniqueSelectedPcs])

  const result = useMemo(
    () =>
      identifyChordsFromMidis(sortedMidis, {
        accidental,
        bassPitchClass: effectiveBassOverride,
        includePartial,
        maxResults: 20,
      }),
    [accidental, effectiveBassOverride, includePartial, sortedMidis]
  )

  const activeBassMidi = useMemo(() => {
    if (sortedMidis.length === 0) return null
    if (effectiveBassOverride === undefined) return sortedMidis[0]
    return sortedMidis.find((m) => m % 12 === effectiveBassOverride) ?? sortedMidis[0]
  }, [effectiveBassOverride, sortedMidis])

  const handleToggleKey = useCallback(
    (midi: number) => {
      playSingleNote(midi, 0.75)
      setSelectedMidis((prev) => {
        const exists = prev.includes(midi)
        const next = exists ? prev.filter((m) => m !== midi) : [...prev, midi].sort((a, b) => a - b)
        setQuickInput(
          next
            .map((m) => formatNoteGlyph(midiToNoteName(m, accidental) ?? ''))
            .filter(Boolean)
            .join(' ')
        )
        setInputError(null)
        return next
      })
    },
    [accidental, playSingleNote]
  )

  const handleApplyQuickInput = useCallback(() => {
    const parsed = parseNoteListText(quickInput)
    if (parsed.tokens.length === 0) {
      setInputError(t.quickInputEmpty)
      return
    }
    if (parsed.invalid.length > 0) {
      setInputError(t.quickInputInvalid(parsed.invalid))
      return
    }
    setInputError(null)

    // Auto-switch accidental spelling if user explicitly typed flats/sharps
    const hasFlat = parsed.valid.some((n) => n.accidentalHint === 'flat')
    const hasSharp = parsed.valid.some((n) => n.accidentalHint === 'sharp')
    if (hasFlat && !hasSharp) setAccidental('flat')
    else if (hasSharp && !hasFlat) setAccidental('sharp')

    // Map parsed notes into ascending MIDIs inside C3..B5 (48..83)
    const mapped: number[] = []
    let prevMidi = 59 // start around C4 when no octaves given
    for (const note of parsed.valid) {
      let midi: number
      if (note.midi !== null) {
        midi = note.midi
        while (midi < 48) midi += 12
        while (midi > 83) midi -= 12
      } else {
        // Place monotonically ascending so input order defines bass note
        midi = prevMidi + 1
        while (midi % 12 !== note.pitchClass) midi += 1
        while (midi > 83) midi -= 12
      }
      prevMidi = midi
      if (!mapped.includes(midi)) mapped.push(midi)
    }
    mapped.sort((a, b) => a - b)
    setSelectedMidis(mapped)
    setBassOverride('auto')
    if (mapped.length > 0) {
      playMidis(mapped, 'arpeggio')
    }
  }, [playMidis, quickInput, t])

  const handleSelectPreset = useCallback(
    (midis: readonly number[], label: string) => {
      stopPlayback()
      const next = [...midis].sort((a, b) => a - b)
      setSelectedMidis(next)
      setBassOverride('auto')
      setInputError(null)
      if (label.includes('b') || label.includes('♭')) setAccidental('flat')
      setQuickInput(
        next
          .map((m) => formatNoteGlyph(midiToNoteName(m, label.includes('♭') ? 'flat' : accidental) ?? ''))
          .join(' ')
      )
      playMidis(next, 'arpeggio')
    },
    [accidental, playMidis, stopPlayback]
  )

  const handleClear = useCallback(() => {
    stopPlayback()
    setSelectedMidis([])
    setBassOverride('auto')
    setQuickInput('')
    setInputError(null)
  }, [stopPlayback])

  const handlePlayCandidate = useCallback(
    (candidate: ChordCandidate, mode: 'block' | 'arpeggio') => {
      const midis = buildCandidateVoicingMidis(candidate, 48)
      playMidis(midis, mode)
    },
    [playMidis]
  )

  const primaryCandidate = result.ok && result.candidates.length > 0 ? result.candidates[0] : null
  const secondaryCandidates = result.ok && result.candidates.length > 1 ? result.candidates.slice(1) : []

  const getInversionDescription = (c: ChordCandidate) => {
    if (c.isRootPosition) return t.rootPosition
    if (c.inversion > 0 && c.bassGlyph) return t.inversionLabel(c.inversion, c.bassGlyph)
    if (c.bassGlyph) return t.slashBassLabel(c.bassGlyph)
    return t.rootPosition
  }

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy & cross-link header bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t.privacyNote}</span>
          </div>
          <Link
            to="/misc/chord-finder"
            className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
          >
            <Music className="w-3.5 h-3.5" />
            {t.crossLinkLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!audioSupported && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Accidental toggle */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.accidentalLabel}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAccidental('sharp')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    accidental === 'sharp'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400'
                  }`}
                >
                  {t.sharp}
                </button>
                <button
                  type="button"
                  onClick={() => setAccidental('flat')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    accidental === 'flat'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400'
                  }`}
                >
                  {t.flat}
                </button>
              </div>
            </div>

            {/* Bass override */}
            <div className="space-y-1.5">
              <label htmlFor="chord-id-bass" className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.bassLabel}
              </label>
              <select
                id="chord-id-bass"
                value={effectiveBassOverride === undefined ? 'auto' : String(effectiveBassOverride)}
                onChange={(e) => setBassOverride(e.target.value === 'auto' ? 'auto' : Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="auto">{t.bassAuto}</option>
                {uniqueSelectedPcs.map((pc) => (
                  <option key={pc} value={String(pc)}>
                    {pitchClassToGlyph(pc, accidental)}
                  </option>
                ))}
              </select>
            </div>

            {/* Synth tone */}
            <div className="space-y-1.5">
              <label htmlFor="chord-id-tone" className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.toneLabel}
              </label>
              <select
                id="chord-id-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as SynthTone)}
                className="w-full px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option value="piano">{t.tones.piano}</option>
                <option value="pluck">{t.tones.pluck}</option>
                <option value="pad">{t.tones.pad}</option>
              </select>
            </div>

            {/* Volume / mute */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                <span>{t.volumeLabel}</span>
                <span>{muted ? '0%' : `${Math.round(volume * 100)}%`}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? t.unmute : t.mute}
                  className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-indigo-400"
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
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
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Action buttons & partial match toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={sortedMidis.length === 0}
                onClick={() => playMidis(sortedMidis, 'block')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <Play className="w-3.5 h-3.5" />
                {t.playSelectedBlock}
              </button>
              <button
                type="button"
                disabled={sortedMidis.length === 0}
                onClick={() => playMidis(sortedMidis, 'arpeggio')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <Waves className="w-3.5 h-3.5" />
                {t.playSelectedArp}
              </button>
              <button
                type="button"
                onClick={stopPlayback}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                <Square className="w-3.5 h-3.5" />
                {t.stop}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.clear}
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePartial}
                onChange={(e) => setIncludePartial(e.target.checked)}
                className="rounded border-gray-300 accent-indigo-600"
              />
              {t.includePartialLabel}
            </label>
          </div>
        </div>

        {/* Quick note input + Preset examples */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleApplyQuickInput()
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1 space-y-1">
              <label htmlFor="chord-id-input" className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.quickInputLabel}
              </label>
              <input
                id="chord-id-input"
                type="text"
                value={quickInput}
                onChange={(e) => {
                  setQuickInput(e.target.value)
                  if (inputError) setInputError(null)
                }}
                placeholder={t.quickInputPlaceholder}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs font-semibold bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-300 transition"
              >
                {t.quickInputApply}
              </button>
            </div>
          </form>
          {inputError ? (
            <p className="text-xs text-rose-600 dark:text-rose-400">{inputError}</p>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400">{t.quickInputHint}</p>
          )}

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{t.presetsLabel}:</span>
            {CHORD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.midis, preset.label)}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Piano Keyboard */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.pianoTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t.pianoHint}</p>
            </div>
            {/* Selected note pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.selectedNotesLabel}:</span>
              {sortedMidis.length === 0 ? (
                <span className="text-xs text-gray-400">{t.noNotesSelected}</span>
              ) : (
                sortedMidis.map((midi) => {
                  const isBass = midi === activeBassMidi
                  const label = formatNoteGlyph(midiToNoteName(midi, accidental) ?? '')
                  return (
                    <button
                      key={midi}
                      type="button"
                      onClick={() => handleToggleKey(midi)}
                      title={label}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold font-mono transition ${
                        isBass
                          ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                          : 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700'
                      }`}
                    >
                      {label}
                      {isBass && <span className="text-[10px] font-sans opacity-80">{t.bassTag}</span>}
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {result.ok && result.duplicateCount > 0 && (
            <p className="text-xs text-gray-500 dark:text-gray-400">{t.duplicatesNotice(result.duplicateCount)}</p>
          )}

          <div className="overflow-x-auto pb-2">
            <div
              className="relative select-none mx-auto"
              style={{ width: `${Math.max(DEFAULT_PIANO_WHITE_COUNT * 42, 680)}px`, height: '176px' }}
            >
              {/* White keys */}
              <div className="flex h-full w-full">
                {WHITE_KEYS.map((key) => {
                  const isSelected = selectedMidiSet.has(key.midi)
                  const isBass = key.midi === activeBassMidi
                  const isPlaying = playingMidis.has(key.midi)
                  const name = accidental === 'flat' ? key.nameFlat : key.nameSharp
                  return (
                    <button
                      key={key.midi}
                      type="button"
                      onClick={() => handleToggleKey(key.midi)}
                      aria-label={`${name}${key.octave}`}
                      aria-pressed={isSelected}
                      className={`relative flex-1 h-full border border-gray-300 dark:border-gray-600 rounded-b-md flex flex-col items-center justify-end pb-2.5 transition-colors ${
                        isPlaying
                          ? 'bg-emerald-200 dark:bg-emerald-700'
                          : isBass
                            ? 'bg-amber-200 dark:bg-amber-600/80'
                            : isSelected
                              ? 'bg-indigo-200 dark:bg-indigo-600/80'
                              : 'bg-white dark:bg-gray-100 hover:bg-gray-100 dark:hover:bg-gray-200'
                      }`}
                    >
                      {isSelected && (
                        <span
                          className={`mb-1.5 w-3 h-3 rounded-full ${
                            isBass ? 'bg-amber-600 dark:bg-amber-200' : 'bg-indigo-600 dark:bg-indigo-100'
                          }`}
                        />
                      )}
                      <span
                        className={`text-[11px] font-semibold font-mono leading-none ${
                          isBass || isSelected
                            ? 'text-gray-900 dark:text-white'
                            : key.pitchClass === 0
                              ? 'text-gray-800'
                              : 'text-gray-500'
                        }`}
                      >
                        {name}
                      </span>
                      <span className="text-[9px] text-gray-500 dark:text-gray-600 leading-tight">{key.octave}</span>
                    </button>
                  )
                })}
              </div>

              {/* Black keys */}
              {BLACK_KEYS.map((key) => {
                const isSelected = selectedMidiSet.has(key.midi)
                const isBass = key.midi === activeBassMidi
                const isPlaying = playingMidis.has(key.midi)
                const name = accidental === 'flat' ? key.nameFlat : key.nameSharp
                const leftPercent = ((key.whiteIndex + 0.65) / DEFAULT_PIANO_WHITE_COUNT) * 100
                const widthPercent = (0.7 / DEFAULT_PIANO_WHITE_COUNT) * 100
                return (
                  <button
                    key={key.midi}
                    type="button"
                    onClick={() => handleToggleKey(key.midi)}
                    aria-label={`${name}${key.octave}`}
                    aria-pressed={isSelected}
                    style={{ left: `${leftPercent}%`, width: `${widthPercent}%` }}
                    className={`absolute top-0 h-[62%] z-10 rounded-b-md border border-gray-900 flex flex-col items-center justify-end pb-2 transition-colors ${
                      isPlaying
                        ? 'bg-emerald-500'
                        : isBass
                          ? 'bg-amber-500'
                          : isSelected
                            ? 'bg-indigo-500'
                            : 'bg-gray-900 hover:bg-gray-700'
                    }`}
                  >
                    {isSelected && <span className="mb-1 w-2 h-2 rounded-full bg-white" />}
                    <span className="text-[9px] font-mono text-white leading-none">{name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Identification Results */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-500" />
              {t.candidatesTitle}
            </h2>
            {result.ok && result.candidates.length > 0 && (
              <span className="text-xs text-gray-500 dark:text-gray-400">{result.candidates.length}</span>
            )}
          </div>

          {!result.ok ? (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300">
              {t.quickInputInvalid('invalidInputs' in result ? [...result.invalidInputs] : [])}
            </div>
          ) : result.status === 'too_few_notes' ? (
            <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{t.minTwoNotesTitle}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t.minTwoNotesHint}</p>
            </div>
          ) : (
            <>
              {/* Dyad interval hint when 2 unique notes selected */}
              {result.dyadInterval && (
                <div className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-sky-800 dark:text-sky-200">
                    <span className="font-semibold mr-2">{t.dyadLabel}:</span>
                    <span className="font-mono font-bold mr-2">
                      {pitchClassToGlyph(result.dyadInterval.fromPitchClass, accidental)} →{' '}
                      {pitchClassToGlyph(result.dyadInterval.toPitchClass, accidental)}
                    </span>
                    <span className="font-semibold">
                      {result.dyadInterval[langKey]} ({result.dyadInterval.short})
                    </span>
                  </div>
                  <span className="text-xs font-mono text-sky-700 dark:text-sky-300">
                    {t.semitonesUnit(result.dyadInterval.semitones)}
                  </span>
                </div>
              )}

              {result.status === 'no_match' ? (
                <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center space-y-1.5">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{t.noMatchTitle}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t.noMatchHint}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Best match hero card */}
                  {primaryCandidate && (
                    <div className="rounded-xl border-2 border-indigo-500/70 bg-gradient-to-br from-indigo-50/70 to-white dark:from-indigo-950/40 dark:to-gray-900 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-600 text-white">
                              {t.bestMatchBadge}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                primaryCandidate.matchKind === 'exact'
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                  : primaryCandidate.matchKind === 'omit5'
                                    ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                              }`}
                            >
                              {t.matchBadges[primaryCandidate.matchKind]}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-3 pt-1">
                            <span className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white font-mono">
                              {primaryCandidate.displaySymbol}
                            </span>
                            <span className="text-base font-medium text-gray-600 dark:text-gray-300">
                              {primaryCandidate.pattern.name[langKey]}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {getInversionDescription(primaryCandidate)}
                            {primaryCandidate.missingIntervals.length > 0 && (
                              <span className="ml-2 text-amber-600 dark:text-amber-400">
                                · {t.missingLabel(primaryCandidate.missingIntervals.join(', '))}
                              </span>
                            )}
                          </p>
                          {primaryCandidate.pattern.usage && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {primaryCandidate.pattern.usage[langKey]}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePlayCandidate(primaryCandidate, 'block')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition"
                          >
                            <Play className="w-3.5 h-3.5" />
                            {t.playBlock}
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlayCandidate(primaryCandidate, 'arpeggio')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-gray-800 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition"
                          >
                            <Waves className="w-3.5 h-3.5" />
                            {t.playArp}
                          </button>
                        </div>
                      </div>

                      {/* Chord tone chips */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-indigo-200/60 dark:border-indigo-900/60">
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            {t.notesLabel}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {primaryCandidate.notes.map((n) => (
                              <div
                                key={`${n.pitchClass}-${n.interval}`}
                                className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 ${
                                  n.isPresent
                                    ? n.isBass
                                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100'
                                      : 'bg-white dark:bg-gray-800 border-indigo-200 dark:border-indigo-800 text-gray-900 dark:text-gray-100'
                                    : 'bg-gray-50 dark:bg-gray-900 border-dashed border-gray-300 dark:border-gray-700 text-gray-400'
                                }`}
                              >
                                <span className="font-mono font-bold">{n.glyph}</span>
                                <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                                  {n.interval}
                                </span>
                                <span className="text-[10px] text-gray-400">{n.solfege}</span>
                                {n.isRoot && (
                                  <span className="text-[9px] px-1 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-200">
                                    {t.rootTag}
                                  </span>
                                )}
                                {!n.isPresent && (
                                  <span className="text-[9px] px-1 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                                    {t.omittedTag}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-4 items-start text-xs">
                          <div>
                            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                              {t.formulaLabel}
                            </div>
                            <div className="font-mono font-semibold text-gray-800 dark:text-gray-100 mt-1">
                              {primaryCandidate.formulaText}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                              {t.semitonesLabel}
                            </div>
                            <div className="font-mono font-semibold text-gray-800 dark:text-gray-100 mt-1">
                              {primaryCandidate.semitoneText}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Other candidates grid */}
                  {secondaryCandidates.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                        {t.otherMatchesTitle}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {secondaryCandidates.map((cand) => (
                          <div
                            key={cand.id}
                            className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                                    {cand.displaySymbol}
                                  </span>
                                  <div className="text-xs text-gray-600 dark:text-gray-300">
                                    {cand.pattern.name[langKey]}
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                    cand.matchKind === 'exact'
                                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                      : cand.matchKind === 'omit5'
                                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                                  }`}
                                >
                                  {t.matchBadges[cand.matchKind]}
                                </span>
                              </div>
                              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                {getInversionDescription(cand)}
                                {cand.missingIntervals.length > 0 && (
                                  <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                                    · {t.missingLabel(cand.missingIntervals.join(', '))}
                                  </span>
                                )}
                              </p>
                              <div className="flex flex-wrap gap-1 pt-1">
                                {cand.notes.map((n) => (
                                  <span
                                    key={`${n.pitchClass}-${n.interval}`}
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                                      n.isPresent
                                        ? 'bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700'
                                        : 'border border-dashed border-gray-300 dark:border-gray-600 text-gray-400'
                                    }`}
                                  >
                                    {n.glyph}
                                    <span className="text-[9px] text-gray-400 ml-0.5">({n.interval})</span>
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-2 border-t border-gray-200/70 dark:border-gray-700/70">
                              <button
                                type="button"
                                onClick={() => handlePlayCandidate(cand, 'block')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition"
                              >
                                <Play className="w-3 h-3" />
                                {t.playBlock}
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePlayCandidate(cand, 'arpeggio')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition"
                              >
                                <Waves className="w-3 h-3" />
                                {t.playArp}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Formula Reference Table */}
        <details className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          <summary className="px-4 py-3 cursor-pointer select-none text-sm font-semibold text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800/50 flex flex-wrap items-center justify-between gap-2">
            <span>{t.referenceTitle}</span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{t.referenceHint}</span>
          </summary>
          <div className="overflow-x-auto border-t border-gray-100 dark:border-gray-800">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.refCols.symbol}</th>
                  <th className="px-4 py-2 font-medium">{t.refCols.name}</th>
                  <th className="px-4 py-2 font-medium">{t.refCols.formula}</th>
                  <th className="px-4 py-2 font-medium">{t.refCols.semitones}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {CHORD_PATTERNS.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40">
                    <td className="px-4 py-1.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      C{p.symbol}
                    </td>
                    <td className="px-4 py-1.5 text-gray-800 dark:text-gray-200">{p.name[langKey]}</td>
                    <td className="px-4 py-1.5 font-mono text-gray-600 dark:text-gray-300">
                      {p.intervals.join(' – ')}
                    </td>
                    <td className="px-4 py-1.5 font-mono text-gray-500 dark:text-gray-400">
                      {p.semitones.join(' – ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </ToolPage>
  )
}
