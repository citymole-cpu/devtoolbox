import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPref,
  type ChordCategory,
  type ChordTypeId,
  type ChordVoicing,
  CHORD_TYPES,
  DEFAULT_PIANO_KEYS,
  DEFAULT_PIANO_WHITE_COUNT,
  FLAT_NAMES,
  GUITAR_STRING_LABELS,
  GUITAR_TUNING_MIDI,
  SHARP_NAMES,
  UKULELE_STRING_LABELS,
  UKULELE_TUNING_MIDI,
  buildAuditionSchedule,
  buildChord,
  buildPianoKeys,
  formatNoteGlyph,
  getGuitarVoicings,
  getUkuleleVoicings,
  midiToFreq,
  reverseLookupChords,
} from '../../lib/chordFinder'
import {
  Guitar,
  Music,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'

type FinderMode = 'lookup' | 'reverse'
type SynthTone = 'piano' | 'pluck' | 'pad'

interface LocaleText {
  privacyNote: string
  modeLookup: string
  modeReverse: string
  rootLabel: string
  accidentalLabel: string
  sharp: string
  flat: string
  typeLabel: string
  categoryAll: string
  categories: Record<ChordCategory, string>
  inversionLabel: string
  inversionRoot: string
  inversionN: (n: number) => string
  formulaLabel: string
  semitonesLabel: string
  notesLabel: string
  bassBadge: string
  rootBadge: string
  playBlock: string
  playArpeggio: string
  stop: string
  toneLabel: string
  tones: Record<SynthTone, string>
  mute: string
  unmute: string
  pianoTitle: string
  pianoHint: string
  guitarTitle: string
  ukuleleTitle: string
  playVoicing: string
  noVoicing: string
  omittedPrefix: string
  openTag: string
  barreLabel: string
  fretUnit: string
  reverseHint: string
  selectedNotesLabel: string
  bassNoteLabel: string
  bassAuto: string
  clearSelection: string
  playSelected: string
  minTwoNotes: string
  noMatch: string
  matchesTitle: string
  matchExact: string
  matchOmit5: string
  matchSuperset: string
  viewChordBtn: string
  audioUnsupported: string
  noteClickHint: string
  shortcutHint: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端音乐理论计算与 Web Audio 实时合成试听，零外部音频、零网络请求、不写入 localStorage（仅本页内存运行）',
    modeLookup: '按和弦查询',
    modeReverse: '按音反查和弦',
    rootLabel: '根音',
    accidentalLabel: '变音记号',
    sharp: '升号 ♯',
    flat: '降号 ♭',
    typeLabel: '和弦类型',
    categoryAll: '全部',
    categories: {
      triad: '三和弦 / 挂留',
      seventh: '七和弦',
      sixth: '六和弦',
      extended: '加音 / 延伸',
    },
    inversionLabel: '转位',
    inversionRoot: '原位',
    inversionN: (n) => `第 ${n} 转位`,
    formulaLabel: '音程公式',
    semitonesLabel: '半音间隔',
    notesLabel: '构成音',
    bassBadge: '低音',
    rootBadge: '根音',
    playBlock: '齐奏试听',
    playArpeggio: '分解试听',
    stop: '停止',
    toneLabel: '音色',
    tones: {
      piano: '柔和钢琴',
      pluck: '拨弦音色',
      pad: '温暖合成',
    },
    mute: '静音',
    unmute: '取消静音',
    pianoTitle: '钢琴键位（C3–B5）',
    pianoHint: '点击任意琴键可单音试听；靛蓝色为根音，青蓝色为其他构成音，底部标记为转位低音。',
    guitarTitle: '吉他指法（标准调弦 E–A–D–G–B–E）',
    ukuleleTitle: '尤克里里指法（标准高 G：G–C–E–A）',
    playVoicing: '试听此指法',
    noVoicing: '该和弦暂无标准低把位指法，可参考钢琴键位与构成音。',
    omittedPrefix: '省略',
    openTag: '开放',
    barreLabel: '横按',
    fretUnit: '品',
    reverseHint: '点击下方音名按钮或琴键勾选 2 个及以上音级，即可反查匹配的和弦名称与转位。',
    selectedNotesLabel: '已选音级',
    bassNoteLabel: '指定低音（可选）',
    bassAuto: '不指定',
    clearSelection: '清空',
    playSelected: '试听所选音',
    minTwoNotes: '请至少选择 2 个不同的音级进行反查。',
    noMatch: '未找到完全匹配的常见和弦，可尝试增减音级或换用转位思路。',
    matchesTitle: '匹配结果',
    matchExact: '精确匹配',
    matchOmit5: '省略五音',
    matchSuperset: '候选包含',
    viewChordBtn: '查看详情',
    audioUnsupported: '当前浏览器不支持 Web Audio 音频合成，查询与指法功能仍可正常使用。',
    noteClickHint: '点击可单音试听',
    shortcutHint: '提示：本页所有计算完全在浏览器本地完成，刷新页面后状态自动重置。',
  },
  'en-US': {
    privacyNote: 'Pure frontend music-theory engine with real-time Web Audio audition. Zero external audio, zero network requests, and zero localStorage persistence.',
    modeLookup: 'Chord Lookup',
    modeReverse: 'Reverse Lookup',
    rootLabel: 'Root Note',
    accidentalLabel: 'Accidentals',
    sharp: 'Sharps ♯',
    flat: 'Flats ♭',
    typeLabel: 'Chord Type',
    categoryAll: 'All',
    categories: {
      triad: 'Triads / Sus',
      seventh: '7th Chords',
      sixth: '6th Chords',
      extended: 'Add / Extended',
    },
    inversionLabel: 'Inversion',
    inversionRoot: 'Root Pos.',
    inversionN: (n) => (n === 1 ? '1st Inv.' : n === 2 ? '2nd Inv.' : n === 3 ? '3rd Inv.' : `${n}th Inv.`),
    formulaLabel: 'Intervals',
    semitonesLabel: 'Semitones',
    notesLabel: 'Chord Notes',
    bassBadge: 'Bass',
    rootBadge: 'Root',
    playBlock: 'Block Chord',
    playArpeggio: 'Arpeggio',
    stop: 'Stop',
    toneLabel: 'Tone',
    tones: {
      piano: 'Soft Piano',
      pluck: 'Plucked',
      pad: 'Warm Pad',
    },
    mute: 'Mute',
    unmute: 'Unmute',
    pianoTitle: 'Piano Voicing (C3–B5)',
    pianoHint: 'Click any key to audition. Indigo marks the root, teal marks other chord tones, and a ring marks an inverted bass note.',
    guitarTitle: 'Guitar Voicings (Standard E–A–D–G–B–E)',
    ukuleleTitle: 'Ukulele Voicings (High-G: G–C–E–A)',
    playVoicing: 'Play Shape',
    noVoicing: 'No common low-fret voicing available; refer to the piano keys and intervals above.',
    omittedPrefix: 'omit',
    openTag: 'Open',
    barreLabel: 'Barre',
    fretUnit: 'fr',
    reverseHint: 'Pick 2 or more pitch classes using the note buttons or keyboard below to identify matching chords.',
    selectedNotesLabel: 'Selected Notes',
    bassNoteLabel: 'Bass Note (Optional)',
    bassAuto: 'Any',
    clearSelection: 'Clear',
    playSelected: 'Play Selected',
    minTwoNotes: 'Select at least 2 distinct pitch classes to run reverse lookup.',
    noMatch: 'No matching common chords found. Try adding or removing notes.',
    matchesTitle: 'Matches',
    matchExact: 'Exact',
    matchOmit5: 'Omit 5',
    matchSuperset: 'Subset',
    viewChordBtn: 'Inspect',
    audioUnsupported: 'Web Audio API is unavailable in this browser; chord lookup and diagrams remain fully usable.',
    noteClickHint: 'Click to hear note',
    shortcutHint: 'Tip: Everything runs in memory inside your browser; refreshing resets the state.',
  },
  'ja-JP': {
    privacyNote: '純フロントエンドの音楽理論計算と Web Audio リアルタイム試聴。外部音源なし、通信なし、localStorage 保存なし（メモリ上のみで動作）。',
    modeLookup: 'コード検索',
    modeReverse: '構成音から逆引き',
    rootLabel: 'ルート音',
    accidentalLabel: '変化記号',
    sharp: 'シャープ ♯',
    flat: 'フラット ♭',
    typeLabel: 'コードタイプ',
    categoryAll: 'すべて',
    categories: {
      triad: 'トライアド / sus',
      seventh: '7thコード',
      sixth: '6thコード',
      extended: 'アド / テンション',
    },
    inversionLabel: '転回形',
    inversionRoot: '基本形',
    inversionN: (n) => `第${n}転回形`,
    formulaLabel: '度数構成',
    semitonesLabel: '半音構成',
    notesLabel: '構成音',
    bassBadge: 'ベース',
    rootBadge: 'ルート',
    playBlock: '和音で試聴',
    playArpeggio: 'アルペジオ',
    stop: '停止',
    toneLabel: '音色',
    tones: {
      piano: 'ソフトピアノ',
      pluck: 'プラック弦',
      pad: 'ウォームパッド',
    },
    mute: 'ミュート',
    unmute: 'ミュート解除',
    pianoTitle: 'ピアノ鍵盤（C3–B5）',
    pianoHint: '鍵盤をクリックすると単音試聴できます。藍色がルート音、青緑色がその他の構成音、外枠リングが転回時の最低音です。',
    guitarTitle: 'ギターコード図（標準 E–A–D–G–B–E）',
    ukuleleTitle: 'ウクレレコード図（High-G: G–C–E–A）',
    playVoicing: 'フォームを試聴',
    noVoicing: 'このコードの定番フォームはありません。ピアノ鍵盤と構成音を参考にしてください。',
    omittedPrefix: '省略',
    openTag: '開放',
    barreLabel: 'バレー',
    fretUnit: 'f',
    reverseHint: '下の音名ボタンまたは鍵盤から2音以上を選ぶと、該当するコード名と転回形を逆引きします。',
    selectedNotesLabel: '選択した音',
    bassNoteLabel: 'ベース音（任意）',
    bassAuto: '指定なし',
    clearSelection: 'クリア',
    playSelected: '選択音を試聴',
    minTwoNotes: '逆引きには異なる2音以上を選択してください。',
    noMatch: '該当する定番コードが見つかりませんでした。音の追加・削除をお試しください。',
    matchesTitle: '一致するコード',
    matchExact: '完全一致',
    matchOmit5: '5度省略',
    matchSuperset: '候補コード',
    viewChordBtn: '詳細を見る',
    audioUnsupported: 'このブラウザでは Web Audio API を利用できませんが、検索やコード図は引き続き使用できます。',
    noteClickHint: 'クリックで単音試聴',
    shortcutHint: 'ヒント：すべての処理はブラウザ内メモリで完結し、再読み込みでリセットされます。',
  },
}

const REVERSE_PIANO_KEYS = buildPianoKeys(60, 83) // C4..B5 (2 octaves)
const REVERSE_WHITE_COUNT = REVERSE_PIANO_KEYS.filter((k) => !k.isBlack).length

function getChordTypeName(type: (typeof CHORD_TYPES)[number], lang: Language): string {
  if (lang === 'en-US') return type.name.en
  if (lang === 'ja-JP') return type.name.ja
  return type.name.zh
}

function getPitchLabel(pc: number, pref: AccidentalPref): string {
  return formatNoteGlyph(pref === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc])
}

interface ChordDiagramProps {
  voicing: ChordVoicing
  stringLabels: readonly string[]
  accentClass: string
  fretUnit: string
  openTag: string
  barreLabel: string
  omittedPrefix: string
}

function ChordDiagramSvg({
  voicing,
  stringLabels,
  accentClass,
  fretUnit,
  openTag,
  barreLabel,
  omittedPrefix,
}: ChordDiagramProps) {
  const stringCount = voicing.frets.length
  const fretRows = 5
  const padLeft = 24
  const padRight = 16
  const padTop = 30
  const padBottom = 26
  const stringGap = stringCount === 6 ? 20 : 28
  const fretGap = 24
  const width = padLeft + padRight + (stringCount - 1) * stringGap
  const height = padTop + padBottom + fretRows * fretGap
  const showNut = voicing.baseFret === 1

  const xOf = (s: number) => padLeft + s * stringGap
  const yOf = (row: number) => padTop + row * fretGap

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
          {voicing.isOpen ? openTag : `${voicing.baseFret}${fretUnit}`}
        </span>
        {voicing.barre && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
            {barreLabel} {voicing.barre.fret}
          </span>
        )}
        {voicing.omittedIntervals.length > 0 && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
            {omittedPrefix} {voicing.omittedIntervals.join('/')}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full max-w-[180px] h-auto select-none"
        role="img"
        aria-label={voicing.label}
      >
        {/* Nut or base fret indicator */}
        {showNut ? (
          <line
            x1={padLeft - 1}
            y1={padTop}
            x2={xOf(stringCount - 1) + 1}
            y2={padTop}
            stroke="currentColor"
            strokeWidth={4}
            className="text-gray-800 dark:text-gray-200"
          />
        ) : (
          <text
            x={padLeft - 8}
            y={yOf(0.5) + 4}
            textAnchor="end"
            fontSize={11}
            fontWeight={600}
            className="fill-gray-600 dark:fill-gray-300"
          >
            {voicing.baseFret}
          </text>
        )}

        {/* Fret horizontal lines */}
        {Array.from({ length: fretRows + 1 }, (_, r) => (
          <line
            key={`f-${r}`}
            x1={padLeft}
            y1={yOf(r)}
            x2={xOf(stringCount - 1)}
            y2={yOf(r)}
            stroke="currentColor"
            strokeWidth={r === 0 && !showNut ? 1.5 : 1}
            className="text-gray-300 dark:text-gray-700"
          />
        ))}

        {/* String vertical lines */}
        {Array.from({ length: stringCount }, (_, s) => (
          <line
            key={`s-${s}`}
            x1={xOf(s)}
            y1={padTop}
            x2={xOf(s)}
            y2={yOf(fretRows)}
            stroke="currentColor"
            strokeWidth={1 + ((stringCount - 1 - s) / stringCount) * 0.9}
            className="text-gray-400 dark:text-gray-600"
          />
        ))}

        {/* Barre bar */}
        {voicing.barre && (() => {
          const relRow = voicing.barre.fret - voicing.baseFret + 0.5
          if (relRow < 0.2 || relRow > fretRows) return null
          const x1 = xOf(voicing.barre.fromString)
          const x2 = xOf(voicing.barre.toString)
          return (
            <rect
              x={x1 - 7}
              y={yOf(relRow) - 7}
              width={x2 - x1 + 14}
              height={14}
              rx={7}
              className={accentClass}
              opacity={0.85}
            />
          )
        })()}

        {/* Open / Muted indicators and fretted dots */}
        {voicing.frets.map((fret, s) => {
          const cx = xOf(s)
          const label = stringLabels[s] ?? ''
          return (
            <g key={`n-${s}`}>
              {fret === null ? (
                <text
                  x={cx}
                  y={padTop - 10}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  className="fill-rose-500 dark:fill-rose-400"
                >
                  ×
                </text>
              ) : fret === 0 ? (
                <circle
                  cx={cx}
                  cy={padTop - 13}
                  r={5}
                  fill="none"
                  strokeWidth={1.8}
                  className="stroke-emerald-600 dark:stroke-emerald-400"
                />
              ) : (
                (() => {
                  const relRow = fret - voicing.baseFret + 0.5
                  if (relRow < 0.2 || relRow > fretRows + 0.2) return null
                  const cy = yOf(relRow)
                  const finger = voicing.fingers[s]
                  return (
                    <g>
                      <circle cx={cx} cy={cy} r={8} className={accentClass} />
                      {finger !== null && (
                        <text
                          x={cx}
                          y={cy + 3.5}
                          textAnchor="middle"
                          fontSize={10}
                          fontWeight={700}
                          className="fill-white"
                        >
                          {finger}
                        </text>
                      )}
                    </g>
                  )
                })()
              )}

              {/* Bottom string label */}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                fontSize={10}
                className="fill-gray-500 dark:fill-gray-400 font-mono"
              >
                {label.replace(/\d/, '')}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function ChordFinder() {
  const { language } = useI18n()
  const txt = LOCALES[language] ?? LOCALES['zh-CN']

  const [mode, setMode] = useState<FinderMode>('lookup')
  const [rootPc, setRootPc] = useState<number>(0) // C
  const [chordTypeId, setChordTypeId] = useState<ChordTypeId>('major')
  const [inversion, setInversion] = useState<number>(0)
  const [accidental, setAccidental] = useState<AccidentalPref>('sharp')
  const [categoryFilter, setCategoryFilter] = useState<ChordCategory | 'all'>('all')
  const [tone, setTone] = useState<SynthTone>('piano')
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.65)
  const [activeGuitarIdx, setActiveGuitarIdx] = useState(0)
  const [activeUkuleleIdx, setActiveUkuleleIdx] = useState(0)
  const [playingMidis, setPlayingMidis] = useState<number[]>([])
  const [audioUnsupported, setAudioUnsupported] = useState(false)

  // Reverse lookup state
  const [selectedPcs, setSelectedPcs] = useState<number[]>([0, 4, 7]) // C-E-G
  const [reverseBass, setReverseBass] = useState<number | null>(null)

  // Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timersRef = useRef<number[]>([])

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    setPlayingMidis([])
  }, [])

  useEffect(() => {
    return () => {
      clearScheduled()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [clearScheduled])

  const getAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) {
      setAudioUnsupported(true)
      return null
    }
    if (!audioCtxRef.current) {
      try {
        audioCtxRef.current = new Ctor()
      } catch {
        setAudioUnsupported(true)
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const playSingleMidi = useCallback(
    (midi: number, durationSec = 1.1, toneOverride?: SynthTone) => {
      if (muted) return
      const freq = midiToFreq(midi)
      if (!freq) return
      const ctx = getAudioCtx()
      if (!ctx) return

      const now = ctx.currentTime
      const chosenTone = toneOverride ?? tone
      const masterGain = ctx.createGain()
      const safeVol = Math.min(Math.max(volume, 0), 1) * 0.24
      masterGain.connect(ctx.destination)

      const osc1 = ctx.createOscillator()
      const osc2 = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'

      if (chosenTone === 'pluck') {
        osc1.type = 'triangle'
        osc2.type = 'sawtooth'
        filter.frequency.setValueAtTime(Math.min(freq * 7, 5200), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 320), now + durationSec)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(safeVol, now + 0.008)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
      } else if (chosenTone === 'pad') {
        osc1.type = 'sine'
        osc2.type = 'triangle'
        osc2.detune.value = 6
        filter.frequency.setValueAtTime(Math.min(freq * 4, 2400), now)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(safeVol * 0.72, now + 0.14)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.35)
      } else {
        // soft piano
        osc1.type = 'triangle'
        osc2.type = 'sine'
        osc2.frequency.setValueAtTime(freq * 2, now)
        filter.frequency.setValueAtTime(Math.min(freq * 6, 4200), now)
        filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.6, 420), now + durationSec)
        masterGain.gain.setValueAtTime(0.0001, now)
        masterGain.gain.linearRampToValueAtTime(safeVol, now + 0.012)
        masterGain.gain.exponentialRampToValueAtTime(safeVol * 0.45, now + 0.18)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)
      }

      osc1.frequency.setValueAtTime(freq, now)
      if (chosenTone !== 'piano') {
        osc2.frequency.setValueAtTime(freq, now)
      }

      const g2 = ctx.createGain()
      g2.gain.value = chosenTone === 'piano' ? 0.22 : 0.35

      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)
      filter.connect(masterGain)

      const stopAt = now + durationSec + (chosenTone === 'pad' ? 0.4 : 0.08)
      osc1.start(now)
      osc2.start(now)
      osc1.stop(stopAt)
      osc2.stop(stopAt)
    },
    [getAudioCtx, muted, tone, volume]
  )

  const playSequence = useCallback(
    (midis: readonly number[], playMode: 'block' | 'arpeggio', stepMs = 150, toneOverride?: SynthTone) => {
      clearScheduled()
      const schedule = buildAuditionSchedule(midis, playMode, stepMs)
      if (!schedule.length) return

      for (const item of schedule) {
        if (item.delayMs === 0) {
          playSingleMidi(item.midi, playMode === 'block' ? 1.35 : 1.15, toneOverride)
          setPlayingMidis((prev) => (prev.includes(item.midi) ? prev : [...prev, item.midi]))
        } else {
          const tid = window.setTimeout(() => {
            playSingleMidi(item.midi, 1.1, toneOverride)
            setPlayingMidis((prev) => (prev.includes(item.midi) ? prev : [...prev, item.midi]))
          }, item.delayMs)
          timersRef.current.push(tid)
        }
      }

      const endTid = window.setTimeout(() => {
        setPlayingMidis([])
      }, (schedule[schedule.length - 1]?.delayMs ?? 0) + 950)
      timersRef.current.push(endTid)
    },
    [clearScheduled, playSingleMidi]
  )

  const builtResult = useMemo(
    () => buildChord(rootPc, chordTypeId, { inversion, accidental }),
    [rootPc, chordTypeId, inversion, accidental]
  )
  const chord = builtResult.ok ? builtResult.chord : null

  // Reset inversion and voicing selection when chord type changes safely
  const handleSelectType = useCallback((id: ChordTypeId) => {
    setChordTypeId(id)
    setInversion(0)
    setActiveGuitarIdx(0)
    setActiveUkuleleIdx(0)
  }, [])

  const handleSelectRoot = useCallback((pc: number) => {
    setRootPc(pc)
    setActiveGuitarIdx(0)
    setActiveUkuleleIdx(0)
  }, [])

  const guitarVoicings = useMemo(
    () => getGuitarVoicings(rootPc, chordTypeId, 4),
    [rootPc, chordTypeId]
  )
  const ukuleleVoicings = useMemo(
    () => getUkuleleVoicings(rootPc, chordTypeId, 4),
    [rootPc, chordTypeId]
  )

  const filteredChordTypes = useMemo(() => {
    if (categoryFilter === 'all') return CHORD_TYPES
    return CHORD_TYPES.filter((c) => c.category === categoryFilter)
  }, [categoryFilter])

  const reverseResult = useMemo(
    () =>
      reverseLookupChords(selectedPcs, {
        bassPitchClass: reverseBass,
        accidental,
        maxResults: 18,
      }),
    [selectedPcs, reverseBass, accidental]
  )

  const toggleReversePc = useCallback((pc: number) => {
    setSelectedPcs((prev) => {
      if (prev.includes(pc)) {
        const next = prev.filter((p) => p !== pc)
        if (reverseBass === pc) setReverseBass(null)
        return next
      }
      return [...prev, pc]
    })
  }, [reverseBass])

  const playVoicing = useCallback(
    (voicing: ChordVoicing, tuningMidi: readonly number[]) => {
      const midis: number[] = []
      for (let s = 0; s < voicing.frets.length; s++) {
        const f = voicing.frets[s]
        if (f !== null) {
          midis.push(tuningMidi[s] + f)
        }
      }
      playSequence(midis, 'arpeggio', 85, 'pluck')
    },
    [playSequence]
  )

  // Highlight sets for piano keyboard in Lookup mode
  const chordMidiSet = useMemo(
    () => new Set(chord ? chord.notes.map((n) => n.midi) : []),
    [chord]
  )
  const chordRootMidiSet = useMemo(
    () => new Set(chord ? chord.notes.filter((n) => n.isRoot).map((n) => n.midi) : []),
    [chord]
  )
  const bassMidi = chord && chord.inversion > 0 ? chord.notes[0].midi : null

  const activeGuitarVoicing = guitarVoicings[activeGuitarIdx] ?? guitarVoicings[0] ?? null
  const activeUkuleleVoicing = ukuleleVoicings[activeUkuleleIdx] ?? ukuleleVoicings[0] ?? null

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>{txt.privacyNote}</span>
        </div>

        {audioUnsupported && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
            {txt.audioUnsupported}
          </div>
        )}

        {/* Mode Switch + Audio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3">
          <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
            <button
              type="button"
              onClick={() => setMode('lookup')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === 'lookup'
                  ? 'bg-white dark:bg-gray-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Music className="w-4 h-4" />
              {txt.modeLookup}
            </button>
            <button
              type="button"
              onClick={() => setMode('reverse')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === 'reverse'
                  ? 'bg-white dark:bg-gray-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Search className="w-4 h-4" />
              {txt.modeReverse}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Accidental toggle */}
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setAccidental('sharp')}
                className={`px-2.5 py-1.5 font-medium transition-colors ${
                  accidental === 'sharp'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {txt.sharp}
              </button>
              <button
                type="button"
                onClick={() => setAccidental('flat')}
                className={`px-2.5 py-1.5 font-medium transition-colors ${
                  accidental === 'flat'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {txt.flat}
              </button>
            </div>

            {/* Tone selector */}
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as SynthTone)}
              aria-label={txt.toneLabel}
              className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-xs text-gray-700 dark:text-gray-200"
            >
              <option value="piano">{txt.tones.piano}</option>
              <option value="pluck">{txt.tones.pluck}</option>
              <option value="pad">{txt.tones.pad}</option>
            </select>

            {/* Mute & Volume */}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? txt.unmute : txt.mute}
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-1.5 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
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
              aria-label="Volume"
              className="w-20 accent-indigo-600"
            />
          </div>
        </div>

        {mode === 'lookup' && chord ? (
          <>
            {/* Selectors Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-4">
              {/* Root Note Selector */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  {txt.rootLabel}
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {Array.from({ length: 12 }, (_, pc) => {
                    const active = pc === rootPc
                    return (
                      <button
                        key={pc}
                        type="button"
                        onClick={() => handleSelectRoot(pc)}
                        className={`rounded-lg py-2 text-sm font-semibold transition-all border ${
                          active
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:border-indigo-400'
                        }`}
                      >
                        {getPitchLabel(pc, accidental)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Chord Type Category Filter + Buttons */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {txt.typeLabel}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'triad', 'seventh', 'sixth', 'extended'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                          categoryFilter === cat
                            ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {cat === 'all' ? txt.categoryAll : txt.categories[cat]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {filteredChordTypes.map((ct) => {
                    const active = ct.id === chordTypeId
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => handleSelectType(ct.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium border transition-colors ${
                          active
                            ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-teal-400'
                        }`}
                      >
                        <span className="font-semibold">{ct.symbol || 'Maj'}</span>
                        <span className="ml-1.5 opacity-80 hidden sm:inline">
                          {getChordTypeName(ct, language)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Inversion Selector */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">
                  {txt.inversionLabel}:
                </span>
                {Array.from({ length: chord.maxInversion + 1 }, (_, inv) => {
                  const active = inv === inversion
                  return (
                    <button
                      key={inv}
                      type="button"
                      onClick={() => setInversion(inv)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-400'
                      }`}
                    >
                      {inv === 0 ? txt.inversionRoot : txt.inversionN(inv)}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Chord Result Summary + Audition */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white font-mono">
                      {chord.displaySymbol}
                    </h2>
                    <span className="text-base font-medium text-indigo-600 dark:text-indigo-400">
                      {chord.rootGlyph} {getChordTypeName(chord.type, language)}
                    </span>
                    {chord.inversion > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 font-medium">
                        {txt.inversionN(chord.inversion)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {txt.formulaLabel}:{' '}
                      <strong className="font-mono text-gray-800 dark:text-gray-200">
                        {chord.formulaText}
                      </strong>
                    </span>
                    <span>
                      {txt.semitonesLabel}:{' '}
                      <strong className="font-mono text-gray-800 dark:text-gray-200">
                        {chord.semitoneText}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Audition buttons */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => playSequence(chord.notes.map((n) => n.midi), 'block')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-sm font-medium transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    {txt.playBlock}
                  </button>
                  <button
                    type="button"
                    onClick={() => playSequence(chord.notes.map((n) => n.midi), 'arpeggio', 165)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-sm font-medium transition-colors"
                  >
                    <Waves className="w-4 h-4" />
                    {txt.playArpeggio}
                  </button>
                  <button
                    type="button"
                    onClick={clearScheduled}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 px-3 py-2 text-sm font-medium transition-colors"
                  >
                    <Square className="w-3.5 h-3.5" />
                    {txt.stop}
                  </button>
                </div>
              </div>

              {/* Chord notes pills */}
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                  {txt.notesLabel}（{txt.noteClickHint}）
                </div>
                <div className="flex flex-wrap gap-2">
                  {chord.notes.map((note) => {
                    const isSounding = playingMidis.includes(note.midi)
                    return (
                      <button
                        key={note.midi}
                        type="button"
                        onClick={() => playSingleMidi(note.midi, 0.9)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                          note.isRoot
                            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40'
                            : 'border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30'
                        } ${isSounding ? 'ring-2 ring-amber-400 scale-[1.03]' : 'hover:shadow-sm'}`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-bold font-mono text-gray-900 dark:text-white">
                              {note.noteWithOctave}
                            </span>
                            {note.isRoot && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-600 text-white font-medium">
                                {txt.rootBadge}
                              </span>
                            )}
                            {note.isBass && chord.inversion > 0 && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500 text-white font-medium">
                                {txt.bassBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                            {note.intervalLabel} · {note.solfege} · {note.freqHz.toFixed(1)} Hz
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Piano Keyboard Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {txt.pianoTitle}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">{txt.pianoHint}</span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="relative min-w-[680px] h-36 select-none">
                  {/* White keys */}
                  <div className="flex h-full">
                    {DEFAULT_PIANO_KEYS.filter((k) => !k.isBlack).map((key) => {
                      const active = chordMidiSet.has(key.midi)
                      const isRoot = chordRootMidiSet.has(key.midi)
                      const isBass = bassMidi === key.midi
                      const label = accidental === 'flat' ? key.nameFlat : key.nameSharp
                      return (
                        <button
                          key={key.midi}
                          type="button"
                          onClick={() => playSingleMidi(key.midi, 0.9)}
                          title={`${label}${key.octave}`}
                          className={`relative flex-1 h-full border border-gray-300 dark:border-gray-700 rounded-b-md flex flex-col justify-end items-center pb-2 transition-colors ${
                            isRoot
                              ? 'bg-indigo-500 text-white border-indigo-600'
                              : active
                              ? 'bg-teal-400 dark:bg-teal-500 text-gray-950 border-teal-500'
                              : 'bg-white dark:bg-gray-100 text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          {isBass && (
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white mb-1" />
                          )}
                          <span className="text-[10px] font-mono font-semibold leading-none">
                            {active || key.pitchClass === 0 ? `${label}${key.pitchClass === 0 ? key.octave : ''}` : ''}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Black keys */}
                  {DEFAULT_PIANO_KEYS.filter((k) => k.isBlack).map((key) => {
                    const active = chordMidiSet.has(key.midi)
                    const isRoot = chordRootMidiSet.has(key.midi)
                    const isBass = bassMidi === key.midi
                    const whiteW = 100 / DEFAULT_PIANO_WHITE_COUNT
                    const leftPct = (key.whiteIndex + 0.68) * whiteW
                    const widthPct = whiteW * 0.64
                    const label = accidental === 'flat' ? key.nameFlat : key.nameSharp
                    return (
                      <button
                        key={key.midi}
                        type="button"
                        onClick={() => playSingleMidi(key.midi, 0.9)}
                        title={`${label}${key.octave}`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute top-0 h-[62%] rounded-b-md border z-10 flex flex-col justify-end items-center pb-1.5 transition-colors ${
                          isRoot
                            ? 'bg-indigo-700 border-indigo-400 text-white'
                            : active
                            ? 'bg-teal-600 border-teal-300 text-white'
                            : 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'
                        }`}
                      >
                        {isBass && (
                          <span className="w-2 h-2 rounded-full bg-amber-400 ring-1 ring-white mb-0.5" />
                        )}
                        {active && (
                          <span className="text-[9px] font-mono font-semibold leading-none">
                            {label}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Guitar & Ukulele Chord Diagrams */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Guitar Card */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Guitar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {txt.guitarTitle}
                    </h3>
                  </div>
                  {activeGuitarVoicing && (
                    <button
                      type="button"
                      onClick={() => playVoicing(activeGuitarVoicing, GUITAR_TUNING_MIDI)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 text-xs font-medium"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {txt.playVoicing}
                    </button>
                  )}
                </div>

                {guitarVoicings.length > 0 ? (
                  <div className="space-y-3">
                    {guitarVoicings.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {guitarVoicings.map((v, idx) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setActiveGuitarIdx(idx)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                              idx === activeGuitarIdx
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {activeGuitarVoicing && (
                      <div className="flex justify-center py-1">
                        <ChordDiagramSvg
                          voicing={activeGuitarVoicing}
                          stringLabels={GUITAR_STRING_LABELS}
                          accentClass="fill-indigo-600 dark:fill-indigo-500"
                          fretUnit={txt.fretUnit}
                          openTag={txt.openTag}
                          barreLabel={txt.barreLabel}
                          omittedPrefix={txt.omittedPrefix}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400 py-8 text-center">
                    {txt.noVoicing}
                  </p>
                )}
              </div>

              {/* Ukulele Card */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {txt.ukuleleTitle}
                    </h3>
                  </div>
                  {activeUkuleleVoicing && (
                    <button
                      type="button"
                      onClick={() => playVoicing(activeUkuleleVoicing, UKULELE_TUNING_MIDI)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 px-2.5 py-1 text-xs font-medium"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {txt.playVoicing}
                    </button>
                  )}
                </div>

                {ukuleleVoicings.length > 0 ? (
                  <div className="space-y-3">
                    {ukuleleVoicings.length > 1 && (
                      <div className="flex flex-wrap gap-1.5">
                        {ukuleleVoicings.map((v, idx) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setActiveUkuleleIdx(idx)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                              idx === activeUkuleleIdx
                                ? 'bg-teal-600 border-teal-600 text-white'
                                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    )}
                    {activeUkuleleVoicing && (
                      <div className="flex justify-center py-1">
                        <ChordDiagramSvg
                          voicing={activeUkuleleVoicing}
                          stringLabels={UKULELE_STRING_LABELS}
                          accentClass="fill-teal-600 dark:fill-teal-500"
                          fretUnit={txt.fretUnit}
                          openTag={txt.openTag}
                          barreLabel={txt.barreLabel}
                          omittedPrefix={txt.omittedPrefix}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400 py-8 text-center">
                    {txt.noVoicing}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Reverse Lookup Mode */
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-4">
              <p className="text-xs text-gray-600 dark:text-gray-400">{txt.reverseHint}</p>

              {/* 12 Pitch-Class Toggle Buttons */}
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                {Array.from({ length: 12 }, (_, pc) => {
                  const active = selectedPcs.includes(pc)
                  return (
                    <button
                      key={pc}
                      type="button"
                      onClick={() => {
                        toggleReversePc(pc)
                        playSingleMidi(60 + pc, 0.7)
                      }}
                      className={`rounded-lg py-2 text-sm font-semibold border transition-colors ${
                        active
                          ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-teal-400'
                      }`}
                    >
                      {getPitchLabel(pc, accidental)}
                    </button>
                  )
                })}
              </div>

              {/* 2-Octave clickable piano keyboard for Reverse Lookup */}
              <div className="overflow-x-auto pb-1">
                <div className="relative min-w-[520px] h-28 select-none">
                  <div className="flex h-full">
                    {REVERSE_PIANO_KEYS.filter((k) => !k.isBlack).map((key) => {
                      const active = selectedPcs.includes(key.pitchClass)
                      const label = accidental === 'flat' ? key.nameFlat : key.nameSharp
                      return (
                        <button
                          key={key.midi}
                          type="button"
                          onClick={() => {
                            toggleReversePc(key.pitchClass)
                            playSingleMidi(key.midi, 0.7)
                          }}
                          className={`flex-1 h-full border border-gray-300 dark:border-gray-700 rounded-b-md flex flex-col justify-end items-center pb-1.5 transition-colors ${
                            active
                              ? 'bg-teal-400 dark:bg-teal-500 text-gray-950 border-teal-600'
                              : 'bg-white dark:bg-gray-100 text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          <span className="text-[10px] font-mono font-semibold">{label}</span>
                        </button>
                      )
                    })}
                  </div>
                  {REVERSE_PIANO_KEYS.filter((k) => k.isBlack).map((key) => {
                    const active = selectedPcs.includes(key.pitchClass)
                    const whiteW = 100 / REVERSE_WHITE_COUNT
                    const leftPct = (key.whiteIndex + 0.68) * whiteW
                    const widthPct = whiteW * 0.64
                    const label = accidental === 'flat' ? key.nameFlat : key.nameSharp
                    return (
                      <button
                        key={key.midi}
                        type="button"
                        onClick={() => {
                          toggleReversePc(key.pitchClass)
                          playSingleMidi(key.midi, 0.7)
                        }}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute top-0 h-[60%] rounded-b-md border z-10 flex flex-col justify-end items-center pb-1 transition-colors ${
                          active
                            ? 'bg-teal-600 border-teal-300 text-white'
                            : 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800'
                        }`}
                      >
                        {active && <span className="text-[9px] font-mono">{label}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Selected notes + bass selector + actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {txt.selectedNotesLabel}:
                  </span>
                  {selectedPcs.map((pc) => (
                    <span
                      key={pc}
                      className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 text-xs font-mono font-semibold text-teal-800 dark:text-teal-200"
                    >
                      {getPitchLabel(pc, accidental)}
                    </span>
                  ))}
                  {selectedPcs.length > 0 && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 ml-2">
                      <span>{txt.bassNoteLabel}:</span>
                      <select
                        value={reverseBass === null ? '' : String(reverseBass)}
                        onChange={(e) =>
                          setReverseBass(e.target.value === '' ? null : Number(e.target.value))
                        }
                        className="rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-0.5 text-xs text-gray-800 dark:text-gray-200"
                      >
                        <option value="">{txt.bassAuto}</option>
                        {selectedPcs.map((pc) => (
                          <option key={pc} value={pc}>
                            {getPitchLabel(pc, accidental)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={selectedPcs.length === 0}
                    onClick={() =>
                      playSequence(
                        selectedPcs.map((pc) => 60 + pc),
                        'block'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 disabled:opacity-40 hover:bg-indigo-700 text-white px-3 py-1.5 text-xs font-medium"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {txt.playSelected}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPcs([])
                      setReverseBass(null)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 px-3 py-1.5 text-xs font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {txt.clearSelection}
                  </button>
                </div>
              </div>
            </div>

            {/* Reverse Matches List */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                {txt.matchesTitle} ({reverseResult.matches.length})
              </h3>

              {selectedPcs.length < 2 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 py-4 text-center">
                  {txt.minTwoNotes}
                </p>
              ) : reverseResult.matches.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 py-4 text-center">
                  {txt.noMatch}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {reverseResult.matches.map((m) => {
                    const badgeClass =
                      m.matchKind === 'exact'
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        : m.matchKind === 'omit5'
                        ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    const badgeText =
                      m.matchKind === 'exact'
                        ? txt.matchExact
                        : m.matchKind === 'omit5'
                        ? txt.matchOmit5
                        : txt.matchSuperset
                    return (
                      <button
                        key={`${m.rootPitchClass}-${m.type.id}-${m.inversion}`}
                        type="button"
                        onClick={() => {
                          setRootPc(m.rootPitchClass)
                          setChordTypeId(m.type.id)
                          setInversion(m.inversion)
                          setActiveGuitarIdx(0)
                          setActiveUkuleleIdx(0)
                          setMode('lookup')
                        }}
                        className="flex flex-col items-start gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-indigo-400 p-3 text-left transition-colors"
                      >
                        <div className="flex items-center justify-between w-full gap-2">
                          <span className="text-xl font-bold font-mono text-gray-900 dark:text-white">
                            {m.displaySymbol}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${badgeClass}`}>
                            {badgeText}
                          </span>
                        </div>
                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          {getChordTypeName(m.type, language)} ·{' '}
                          <span className="font-mono">
                            {m.pitchClasses.map((pc) => getPitchLabel(pc, accidental)).join(' ')}
                          </span>
                        </span>
                        <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                          {txt.viewChordBtn} →
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 dark:text-gray-500 text-center">{txt.shortcutHint}</p>
      </div>
    </ToolPage>
  )
}
