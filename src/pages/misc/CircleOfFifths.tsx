import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type ChordQuality,
  type CircleDirection,
  type DiatonicChordInfo,
  type HarmonicFunction,
  type KeyMode,
  type SynthTone,
  DEFAULT_A4_HZ,
  DEFAULT_BASE_OCTAVE,
  buildChordSchedule,
  buildPianoKeys,
  buildProgressionSchedule,
  buildScaleSchedule,
  formatKeyDisplay,
  formatNoteGlyph,
  getAllKeySpecs,
  getCirclePositions,
  getKeyDetails,
  getKeySignature,
  getRelativeKey,
  stepCircleKey,
} from '../../lib/circleOfFifths'
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Compass,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

type ChordTab = 'triads' | 'sevenths'
type PianoLabelMode = 'note' | 'degree' | 'solfege'

interface LocaleText {
  privacyNote: string
  directionLabel: string
  dirFifths: string
  dirFourths: string
  modeMajor: string
  modeMinor: string
  prevKey: string
  nextKey: string
  resetC: string
  wheelHint: string
  legendSelected: string
  legendRelative: string
  legendNeighbor: string
  legendSharps: string
  legendFlats: string
  enharmonicSwitch: (alt: string) => string
  keySignatureLabel: string
  noAccidentals: string
  sharpCount: (n: number) => string
  flatCount: (n: number) => string
  accidentalOrderLabel: string
  trebleClefLabel: string
  bassClefLabel: string
  quickLinksTitle: string
  linkRelative: string
  linkParallel: string
  linkSubdominant: string
  linkDominant: string
  scaleTitle: string
  scaleSubMajor: string
  scaleSubMinor: string
  colDegree: string
  colNote: string
  colInterval: string
  colSolfege: string
  colFreq: string
  octaveLabel: string
  toneLabel: string
  tones: Record<SynthTone, string>
  playScaleAsc: string
  playScaleUpDown: string
  playTonicChord: string
  playTonicArp: string
  stop: string
  mute: string
  unmute: string
  volumeLabel: string
  chordsTitle: string
  chordsHint: string
  triadsTab: string
  seventhsTab: string
  chordQualities: Record<ChordQuality, string>
  functions: Record<HarmonicFunction, string>
  playChord: string
  progressionsTitle: string
  progressionsHint: string
  progNames: Record<string, string>
  playProgression: string
  pianoTitle: string
  pianoHint: string
  pianoLabels: Record<PianoLabelMode, string>
  pianoLegendRoot: string
  pianoLegendChord: string
  pianoLegendScale: string
  refTableTitle: string
  refTableHint: string
  colKeyMajor: string
  colKeyMinor: string
  colSignature: string
  colOrder: string
  colEnharmonic: string
  audioUnsupported: string
  resetChordHighlight: string
  sharpSideHint: string
  flatSideHint: string
  a4Label: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端乐理计算与 Web Audio 实时合成试听，零外部音频、零网络请求、不保存任何数据（不写入 localStorage）',
    directionLabel: '排列方向',
    dirFifths: '五度圈（顺时针 +5度）',
    dirFourths: '四度圈（顺时针 +4度）',
    modeMajor: '大调',
    modeMinor: '小调',
    prevKey: '上一个调（逆时针）',
    nextKey: '下一个调（顺时针）',
    resetC: '回到 C 大调',
    wheelHint: '点击外环选择大调、内环选择关系小调；同时高亮关系调与相邻 IV / V 和弦群',
    legendSelected: '当前选中',
    legendRelative: '关系大小调',
    legendNeighbor: '相邻调 (IV / V)',
    legendSharps: '升号侧',
    legendFlats: '降号侧',
    enharmonicSwitch: (alt) => `等音调：切换为 ${alt}`,
    keySignatureLabel: '调号',
    noAccidentals: '无升降号',
    sharpCount: (n) => `${n} 个升号`,
    flatCount: (n) => `${n} 个降号`,
    accidentalOrderLabel: '升降号顺序',
    trebleClefLabel: '高音谱表',
    bassClefLabel: '低音谱表',
    quickLinksTitle: '关联调性跳转',
    linkRelative: '关系调',
    linkParallel: '同主音调',
    linkSubdominant: '下属调 (IV/iv)',
    linkDominant: '属调 (V/v)',
    scaleTitle: '音阶构成音',
    scaleSubMajor: '自然大调（全全半全全全半）',
    scaleSubMinor: '自然小调（全半全全半全全）',
    colDegree: '级数',
    colNote: '音名',
    colInterval: '音程',
    colSolfege: '唱名（固定/首调）',
    colFreq: '频率',
    octaveLabel: '起始八度',
    toneLabel: '音色',
    tones: {
      piano: '柔和钢琴',
      pluck: '拨弦',
      pad: '温暖合成',
    },
    playScaleAsc: '试听音阶',
    playScaleUpDown: '往返音阶',
    playTonicChord: '主和弦齐奏',
    playTonicArp: '主和弦分解',
    stop: '停止',
    mute: '静音',
    unmute: '取消静音',
    volumeLabel: '音量',
    chordsTitle: '调内顺阶和弦',
    chordsHint: '点击和弦卡片试听并在下方钢琴键盘高亮对应琴键',
    triadsTab: '三和弦',
    seventhsTab: '七和弦',
    chordQualities: {
      maj: '大三',
      min: '小三',
      dim: '减三',
      aug: '增三',
      maj7: '大七',
      min7: '小七',
      dom7: '属七',
      m7b5: '半减七',
    },
    functions: {
      tonic: '主功能 T',
      subdominant: '下属功能 S',
      dominant: '属功能 D',
    },
    playChord: '试听',
    progressionsTitle: '常用和弦进行',
    progressionsHint: '点击播放听当前调性下的经典进行，播放时同步高亮当前和弦',
    progNames: {
      progPop: '流行经典（I–V–vi–IV）',
      progClassic: '古典正格（I–IV–V–I）',
      progJazz: '爵士二五一（ii–V–I）',
      progCanon: '卡农进行',
      progEpic: '小调史诗（i–VI–III–VII）',
      progMinorClassic: '小调正格（i–iv–v–i）',
      progLament: '下行哀歌（i–VII–VI–v）',
      progMinorBallad: '抒情小调（i–iv–VII–III）',
    },
    playProgression: '播放进行',
    pianoTitle: '交互式钢琴键位高亮',
    pianoHint: '点击任意琴键试听单音；可切换键位标注方式',
    pianoLabels: {
      note: '音名',
      degree: '级数',
      solfege: '唱名',
    },
    pianoLegendRoot: '主音',
    pianoLegendChord: '当前和弦音',
    pianoLegendScale: '调内音',
    refTableTitle: '完整调号速查表',
    refTableHint: '包含全部 12 个位置与等音调（共 15 个常用理论调号），点击任意行跳转',
    colKeyMajor: '大调',
    colKeyMinor: '关系小调',
    colSignature: '调号',
    colOrder: '升降号顺序',
    colEnharmonic: '等音调',
    audioUnsupported: '当前浏览器不支持 Web Audio API，仍可完整浏览五度圈与乐理数据。',
    resetChordHighlight: '清除和弦高亮',
    sharpSideHint: '右侧升号调（每次顺时针增加一个升号）',
    flatSideHint: '左侧降号调（每次逆时针增加一个降号）',
    a4Label: 'A4 基准',
  },
  'en-US': {
    privacyNote: 'Pure client-side music theory & real-time Web Audio synthesis. Zero external audio, zero network requests, and nothing saved (no localStorage).',
    directionLabel: 'Orientation',
    dirFifths: 'Circle of Fifths (CW +P5)',
    dirFourths: 'Circle of Fourths (CW +P4)',
    modeMajor: 'Major',
    modeMinor: 'Minor',
    prevKey: 'Previous key (CCW)',
    nextKey: 'Next key (CW)',
    resetC: 'Reset to C Major',
    wheelHint: 'Click the outer ring for major keys or the inner ring for relative minors. Relative and adjacent IV / V keys highlight automatically.',
    legendSelected: 'Selected',
    legendRelative: 'Relative key',
    legendNeighbor: 'Neighbors (IV / V)',
    legendSharps: 'Sharp side',
    legendFlats: 'Flat side',
    enharmonicSwitch: (alt) => `Enharmonic: switch to ${alt}`,
    keySignatureLabel: 'Key Signature',
    noAccidentals: 'No sharps or flats',
    sharpCount: (n) => `${n} sharp${n === 1 ? '' : 's'}`,
    flatCount: (n) => `${n} flat${n === 1 ? '' : 's'}`,
    accidentalOrderLabel: 'Accidental Order',
    trebleClefLabel: 'Treble Clef',
    bassClefLabel: 'Bass Clef',
    quickLinksTitle: 'Related Key Jumps',
    linkRelative: 'Relative',
    linkParallel: 'Parallel',
    linkSubdominant: 'Subdominant (IV/iv)',
    linkDominant: 'Dominant (V/v)',
    scaleTitle: 'Scale Notes',
    scaleSubMajor: 'Natural Major (W–W–H–W–W–W–H)',
    scaleSubMinor: 'Natural Minor (W–H–W–W–H–W–W)',
    colDegree: 'Degree',
    colNote: 'Note',
    colInterval: 'Interval',
    colSolfege: 'Solfège (Fixed / Movable)',
    colFreq: 'Frequency',
    octaveLabel: 'Octave',
    toneLabel: 'Tone',
    tones: {
      piano: 'Soft Piano',
      pluck: 'Pluck',
      pad: 'Warm Pad',
    },
    playScaleAsc: 'Play Scale',
    playScaleUpDown: 'Up & Down',
    playTonicChord: 'Tonic Chord',
    playTonicArp: 'Arpeggiate',
    stop: 'Stop',
    mute: 'Mute',
    unmute: 'Unmute',
    volumeLabel: 'Volume',
    chordsTitle: 'Diatonic Chords',
    chordsHint: 'Click any chord card to audition it and highlight its notes on the keyboard below.',
    triadsTab: 'Triads',
    seventhsTab: '7th Chords',
    chordQualities: {
      maj: 'Major',
      min: 'Minor',
      dim: 'Dim',
      aug: 'Aug',
      maj7: 'Maj7',
      min7: 'Min7',
      dom7: 'Dom7',
      m7b5: 'Half-dim',
    },
    functions: {
      tonic: 'Tonic T',
      subdominant: 'Subdom S',
      dominant: 'Dominant D',
    },
    playChord: 'Play',
    progressionsTitle: 'Common Progressions',
    progressionsHint: 'Listen to popular progressions in the selected key with synchronized chord highlights.',
    progNames: {
      progPop: 'Pop Axis (I–V–vi–IV)',
      progClassic: 'Classic Cadence (I–IV–V–I)',
      progJazz: 'Jazz ii–V–I',
      progCanon: 'Canon Sequence',
      progEpic: 'Minor Anthem (i–VI–III–VII)',
      progMinorClassic: 'Minor Cadence (i–iv–v–i)',
      progLament: 'Lament Bass (i–VII–VI–v)',
      progMinorBallad: 'Minor Ballad (i–iv–VII–III)',
    },
    playProgression: 'Play',
    pianoTitle: 'Interactive Piano Keyboard',
    pianoHint: 'Click any key to audition the pitch. Switch label style above.',
    pianoLabels: {
      note: 'Notes',
      degree: 'Degrees',
      solfege: 'Solfège',
    },
    pianoLegendRoot: 'Tonic Root',
    pianoLegendChord: 'Selected Chord',
    pianoLegendScale: 'Scale Tone',
    refTableTitle: 'Key Signature Reference Chart',
    refTableHint: 'All 12 circle positions plus enharmonic spellings (15 theoretical keys). Click any row to select.',
    colKeyMajor: 'Major Key',
    colKeyMinor: 'Relative Minor',
    colSignature: 'Signature',
    colOrder: 'Sharps / Flats Order',
    colEnharmonic: 'Enharmonic',
    audioUnsupported: 'Web Audio API is unavailable in this browser. All theory charts remain usable.',
    resetChordHighlight: 'Clear chord',
    sharpSideHint: 'Right side adds sharps clockwise',
    flatSideHint: 'Left side adds flats counter-clockwise',
    a4Label: 'A4 Tuning',
  },
  'ja-JP': {
    privacyNote: 'ブラウザ完結の音楽理論計算と Web Audio リアルタイム合成試聴。外部音源・通信・localStorage 保存はありません。',
    directionLabel: '配列方向',
    dirFifths: '五度圏（時計回り +5度）',
    dirFourths: '四度圏（時計回り +4度）',
    modeMajor: '長調',
    modeMinor: '短調',
    prevKey: '前の調（反時計回り）',
    nextKey: '次の調（時計回り）',
    resetC: 'Cメジャーに戻る',
    wheelHint: '外側の環で長調、内側の環で平行短調を選択。平行調と隣接する IV / V 和音が同時にハイライトされます。',
    legendSelected: '選択中',
    legendRelative: '平行調',
    legendNeighbor: '隣接調 (IV / V)',
    legendSharps: 'シャープ側',
    legendFlats: 'フラット側',
    enharmonicSwitch: (alt) => `異名同音調：${alt} に切替`,
    keySignatureLabel: '調号',
    noAccidentals: '臨時記号なし',
    sharpCount: (n) => `シャープ ${n} 個`,
    flatCount: (n) => `フラット ${n} 個`,
    accidentalOrderLabel: '調号の順番',
    trebleClefLabel: 'ト音記号',
    bassClefLabel: 'ヘ音記号',
    quickLinksTitle: '関連する調へ移動',
    linkRelative: '平行調',
    linkParallel: '同主調',
    linkSubdominant: '下属調 (IV/iv)',
    linkDominant: '属調 (V/v)',
    scaleTitle: '音階の構成音',
    scaleSubMajor: '自然長音階（全全半全全全半）',
    scaleSubMinor: '自然短音階（全半全全半全全）',
    colDegree: '度数',
    colNote: '音名',
    colInterval: '音程',
    colSolfege: '階名（固定ド / 移動ド）',
    colFreq: '周波数',
    octaveLabel: '基準オクターブ',
    toneLabel: '音色',
    tones: {
      piano: 'ソフトピアノ',
      pluck: 'プラック弦',
      pad: 'ウォームパッド',
    },
    playScaleAsc: '音階を試聴',
    playScaleUpDown: '往復音階',
    playTonicChord: '主和音',
    playTonicArp: '分散和音',
    stop: '停止',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    volumeLabel: '音量',
    chordsTitle: 'ダイアトニックコード',
    chordsHint: 'コードをクリックして試聴し、下のピアノ鍵盤で構成音を確認できます。',
    triadsTab: '三和音',
    seventhsTab: '四和音（7th）',
    chordQualities: {
      maj: 'メジャー',
      min: 'マイナー',
      dim: 'ディミニッシュ',
      aug: 'オーグメント',
      maj7: 'メジャー7',
      min7: 'マイナー7',
      dom7: 'ドミナント7',
      m7b5: 'ハーフディミニッシュ',
    },
    functions: {
      tonic: 'トニック T',
      subdominant: 'サブドミナント S',
      dominant: 'ドミナント D',
    },
    playChord: '試聴',
    progressionsTitle: '定番コード進行',
    progressionsHint: '現在の調での定番進行を再生し、鳴っているコードをリアルタイム強調表示します。',
    progNames: {
      progPop: '王道ポップス（I–V–vi–IV）',
      progClassic: '古典カデンツ（I–IV–V–I）',
      progJazz: 'ジャズ ii–V–I',
      progCanon: 'カノン進行',
      progEpic: 'マイナー定番（i–VI–III–VII）',
      progMinorClassic: '短調カデンツ（i–iv–v–i）',
      progLament: 'ラメント進行（i–VII–VI–v）',
      progMinorBallad: 'バラード短調（i–iv–VII–III）',
    },
    playProgression: '再生',
    pianoTitle: 'インタラクティブ鍵盤',
    pianoHint: '各鍵盤をクリックして単音を試聴できます。ラベル表示も切替可能です。',
    pianoLabels: {
      note: '音名',
      degree: '度数',
      solfege: '階名',
    },
    pianoLegendRoot: '主音',
    pianoLegendChord: '選択コード音',
    pianoLegendScale: '音階内の音',
    refTableTitle: '調号早見表',
    refTableHint: '全12ポジション＋異名同音調（計15調号）。行をクリックするとその調へ移動します。',
    colKeyMajor: '長調',
    colKeyMinor: '平行短調',
    colSignature: '調号',
    colOrder: 'シャープ／フラットの順',
    colEnharmonic: '異名同音調',
    audioUnsupported: 'このブラウザは Web Audio API に未対応ですが、五度圏や理論表はそのまま利用できます。',
    resetChordHighlight: 'コード強調を解除',
    sharpSideHint: '右側は時計回りにシャープが増加',
    flatSideHint: '左側は反時計回りにフラットが増加',
    a4Label: 'A4 基準',
  },
}

// ---------- SVG Geometry Helpers ----------

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeRingSlice(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startDeg)
  const outerEnd = polarToCartesian(cx, cy, outerR, endDeg)
  const innerEnd = polarToCartesian(cx, cy, innerR, endDeg)
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ')
}

function formatSignatureBadge(count: number, kind: 'none' | 'sharp' | 'flat'): string {
  if (count === 0 || kind === 'none') return '0'
  return kind === 'sharp' ? `${count}♯` : `${count}♭`
}

// ---------- Miniature SVG Key Signature Staff ----------

function KeySignatureStaff({
  clef,
  kind,
  steps,
  label,
}: {
  clef: 'treble' | 'bass'
  kind: 'none' | 'sharp' | 'flat'
  steps: readonly number[]
  label: string
}) {
  const lineGap = 8
  const topLineY = 18
  const bottomLineY = topLineY + lineGap * 4 // 50
  const width = Math.max(150, 56 + steps.length * 14 + 14)
  const glyph = kind === 'sharp' ? '♯' : '♭'

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/70 px-3 py-2">
      <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</div>
      <svg
        viewBox={`0 0 ${width} 70`}
        className="w-full max-w-[220px] h-[64px] text-gray-900 dark:text-gray-100"
        role="img"
        aria-label={label}
      >
        {[0, 1, 2, 3, 4].map((lineIdx) => {
          const y = topLineY + lineIdx * lineGap
          return (
            <line
              key={lineIdx}
              x1={6}
              x2={width - 6}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeWidth={1.1}
            />
          )
        })}
        {/* Clef symbol */}
        <text
          x={11}
          y={clef === 'treble' ? 49 : 39}
          fontSize={clef === 'treble' ? 48 : 34}
          fill="currentColor"
          style={{ fontFamily: "'Noto Music', 'Segoe UI Symbol', 'Apple Symbols', serif" }}
        >
          {clef === 'treble' ? '𝄞' : '𝄢'}
        </text>
        {/* Accidentals */}
        {steps.map((step, idx) => {
          const x = 48 + idx * 14
          const y = bottomLineY - step * (lineGap / 2)
          return (
            <text
              key={`${idx}-${step}`}
              x={x}
              y={y + (kind === 'sharp' ? 5 : 4)}
              fontSize={kind === 'sharp' ? 18 : 19}
              fontWeight={600}
              textAnchor="middle"
              fill={kind === 'sharp' ? '#4f46e5' : '#0284c7'}
            >
              {glyph}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

export default function CircleOfFifths() {
  const { language } = useI18n()
  const t = LOCALES[language]

  const [selectedKeyId, setSelectedKeyId] = useState<string>('C-maj')
  const [direction, setDirection] = useState<CircleDirection>('fifths')
  const [baseOctave, setBaseOctave] = useState<number>(DEFAULT_BASE_OCTAVE)
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [tone, setTone] = useState<SynthTone>('piano')
  const [volume, setVolume] = useState<number>(0.65)
  const [muted, setMuted] = useState<boolean>(false)
  const [chordTab, setChordTab] = useState<ChordTab>('triads')
  const [pianoLabelMode, setPianoLabelMode] = useState<PianoLabelMode>('note')
  const [selectedChordIdx, setSelectedChordIdx] = useState<number | null>(null)
  const [activeMidiSet, setActiveMidiSet] = useState<Set<number>>(new Set())
  const [activeProgId, setActiveProgId] = useState<string | null>(null)
  const [activeProgStep, setActiveProgStep] = useState<number | null>(null)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const timersRef = useRef<number[]>([])
  const activeNodesRef = useRef<AudioNode[]>([])

  const circleNodes = useMemo(() => getCirclePositions(direction), [direction])
  const details = useMemo(
    () => getKeyDetails(selectedKeyId, baseOctave, a4Hz)!,
    [selectedKeyId, baseOctave, a4Hz]
  )
  const refRows = useMemo(() => getAllKeySpecs('major'), [])

  const preferFlats = details.signature.kind === 'flat'
  const pianoKeys = useMemo(
    () => buildPianoKeys(Math.min(4, Math.max(3, baseOctave)), 2, preferFlats, a4Hz),
    [baseOctave, preferFlats, a4Hz]
  )
  const whiteKeys = useMemo(() => pianoKeys.filter((k) => !k.isBlack), [pianoKeys])
  const blackKeys = useMemo(() => pianoKeys.filter((k) => k.isBlack), [pianoKeys])

  const scaleByPc = useMemo(() => {
    const map = new Map<number, (typeof details.scale)[number]>()
    details.scale.forEach((n) => map.set(n.pitchClass, n))
    return map
  }, [details])

  const activeChords = chordTab === 'triads' ? details.triads : details.sevenths
  const selectedChord: DiatonicChordInfo | null =
    selectedChordIdx !== null ? activeChords[selectedChordIdx] ?? null : null

  const highlightedChordPcs = useMemo(() => {
    if (!selectedChord) return new Set<number>()
    return new Set(selectedChord.pitchClasses)
  }, [selectedChord])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }, [])

  const stopAudio = useCallback(() => {
    clearTimers()
    activeNodesRef.current.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          ;(node as OscillatorNode).stop()
        }
        node.disconnect()
      } catch {
        // Ignore already-stopped nodes.
      }
    })
    activeNodesRef.current = []
    setIsPlaying(false)
    setActiveMidiSet(new Set())
    setActiveProgId(null)
    setActiveProgStep(null)
  }, [clearTimers])

  useEffect(() => {
    return () => {
      stopAudio()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopAudio])

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        muted ? 0 : volume * 0.45,
        audioCtxRef.current.currentTime,
        0.02
      )
    }
  }, [volume, muted])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      const ctx = new AudioCtx()
      const gain = ctx.createGain()
      gain.gain.value = muted ? 0 : volume * 0.45
      gain.connect(ctx.destination)
      audioCtxRef.current = ctx
      masterGainRef.current = gain
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [muted, volume])

  const triggerTone = useCallback(
    (ctx: AudioContext, freq: number, startTime: number, durationSec: number, synthTone: SynthTone) => {
      const dest = masterGainRef.current ?? ctx.destination
      const env = ctx.createGain()
      env.connect(dest)

      if (synthTone === 'piano') {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const mix2 = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        osc1.type = 'triangle'
        osc2.type = 'sine'
        osc1.frequency.setValueAtTime(freq, startTime)
        osc2.frequency.setValueAtTime(freq * 2, startTime)
        mix2.gain.value = 0.18
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(4800, freq * 6), startTime)
        filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.8), startTime + durationSec)

        osc1.connect(filter)
        osc2.connect(mix2)
        mix2.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.55, startTime + 0.015)
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.18, durationSec))

        osc1.start(startTime)
        osc2.start(startTime)
        osc1.stop(startTime + Math.max(0.2, durationSec + 0.04))
        osc2.stop(startTime + Math.max(0.2, durationSec + 0.04))
        activeNodesRef.current.push(osc1, osc2)
      } else if (synthTone === 'pluck') {
        const osc = ctx.createOscillator()
        const filter = ctx.createBiquadFilter()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(freq, startTime)
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(4200, freq * 7), startTime)
        filter.frequency.exponentialRampToValueAtTime(Math.max(250, freq * 1.2), startTime + Math.min(0.6, durationSec))
        osc.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.45, startTime + 0.006)
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.15, durationSec))

        osc.start(startTime)
        osc.stop(startTime + Math.max(0.18, durationSec + 0.03))
        activeNodesRef.current.push(osc)
      } else {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const filter = ctx.createBiquadFilter()
        osc1.type = 'sine'
        osc2.type = 'triangle'
        osc1.frequency.setValueAtTime(freq, startTime)
        osc2.frequency.setValueAtTime(freq * 1.004, startTime)
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(2400, freq * 4), startTime)
        osc1.connect(filter)
        osc2.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.32, startTime + 0.08)
        env.gain.setValueAtTime(0.28, startTime + Math.max(0.1, durationSec * 0.65))
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.22, durationSec + 0.12))

        osc1.start(startTime)
        osc2.start(startTime)
        osc1.stop(startTime + Math.max(0.25, durationSec + 0.16))
        osc2.stop(startTime + Math.max(0.25, durationSec + 0.16))
        activeNodesRef.current.push(osc1, osc2)
      }
    },
    []
  )

  const playSingleNote = useCallback(
    (midi: number, freq: number) => {
      const ctx = ensureAudioContext()
      if (!ctx || !Number.isFinite(freq)) return
      const now = ctx.currentTime
      triggerTone(ctx, freq, now, 0.75, tone)
      setActiveMidiSet(new Set([midi]))
      const id = window.setTimeout(() => {
        setActiveMidiSet((prev) => {
          const next = new Set(prev)
          next.delete(midi)
          return next
        })
      }, 450)
      timersRef.current.push(id)
    },
    [ensureAudioContext, triggerTone, tone]
  )

  const runSchedule = useCallback(
    (
      events: ReturnType<typeof buildScaleSchedule>,
      options?: { progId?: string; stepMidis?: number[][] }
    ) => {
      stopAudio()
      if (events.length === 0) return
      const ctx = ensureAudioContext()
      if (!ctx) return

      setIsPlaying(true)
      if (options?.progId) setActiveProgId(options.progId)

      const startAt = ctx.currentTime + 0.02
      let maxEnd = 0

      // Group visual updates by startOffsetSec
      const grouped = new Map<number, { midis: number[]; stepIndex: number; durationSec: number }>()
      events.forEach((ev) => {
        triggerTone(ctx, ev.freq, startAt + ev.startOffsetSec, ev.durationSec, tone)
        maxEnd = Math.max(maxEnd, ev.startOffsetSec + ev.durationSec)
        const key = Math.round(ev.startOffsetSec * 1000)
        const cur = grouped.get(key)
        if (cur) {
          cur.midis.push(ev.midi)
        } else {
          grouped.set(key, { midis: [ev.midi], stepIndex: ev.stepIndex, durationSec: ev.durationSec })
        }
      })

      grouped.forEach((group, delayMs) => {
        const id = window.setTimeout(() => {
          setActiveMidiSet(new Set(group.midis))
          if (options?.progId) setActiveProgStep(group.stepIndex)
        }, delayMs)
        timersRef.current.push(id)
      })

      const endId = window.setTimeout(() => {
        setIsPlaying(false)
        setActiveMidiSet(new Set())
        setActiveProgId(null)
        setActiveProgStep(null)
      }, Math.round(maxEnd * 1000) + 120)
      timersRef.current.push(endId)
    },
    [stopAudio, ensureAudioContext, triggerTone, tone]
  )

  const handleSelectKey = useCallback(
    (keyId: string) => {
      stopAudio()
      setSelectedKeyId(keyId)
      setSelectedChordIdx(null)
    },
    [stopAudio]
  )

  const handleStep = useCallback(
    (delta: number) => {
      const next = stepCircleKey(details.spec, delta)
      if (next) handleSelectKey(next.id)
    },
    [details.spec, handleSelectKey]
  )

  const handlePlayScale = useCallback(
    (mode: 'ascending' | 'updown') => {
      const events = buildScaleSchedule(details, mode, 0.27)
      runSchedule(events)
    },
    [details, runSchedule]
  )

  const handlePlayChord = useCallback(
    (midiNotes: readonly number[], arpeggiate: boolean, chordIdx?: number) => {
      if (typeof chordIdx === 'number') setSelectedChordIdx(chordIdx)
      const events = buildChordSchedule(midiNotes, a4Hz, arpeggiate, arpeggiate ? 1.35 : 1.15)
      runSchedule(events)
    },
    [a4Hz, runSchedule]
  )

  const handlePlayProgression = useCallback(
    (progId: string) => {
      const prog = details.progressions.find((p) => p.id === progId)
      if (!prog) return
      setSelectedChordIdx(null)
      const events = buildProgressionSchedule(prog, a4Hz, 0.85)
      runSchedule(events, { progId })
    },
    [details.progressions, a4Hz, runSchedule]
  )

  const switchMode = useCallback(
    (mode: KeyMode) => {
      if (mode === details.spec.mode) return
      const rel = getRelativeKey(details.spec)
      if (rel) handleSelectKey(rel.id)
    },
    [details.spec, handleSelectKey]
  )

  const relativeSpec = useMemo(() => getKeyDetails(details.neighbors.relativeId)?.spec ?? null, [details])
  const parallelSpec = useMemo(
    () => (details.neighbors.parallelId ? getKeyDetails(details.neighbors.parallelId)?.spec ?? null : null),
    [details]
  )
  const subdomSpec = useMemo(() => getKeyDetails(details.neighbors.subdominantId)?.spec ?? null, [details])
  const domSpec = useMemo(() => getKeyDetails(details.neighbors.dominantId)?.spec ?? null, [details])

  const cx = 230
  const cy = 230
  const neighborPosSet = useMemo(() => new Set(details.neighbors.neighborPositions), [details])

  const signatureSummary =
    details.signature.count === 0
      ? t.noAccidentals
      : details.signature.kind === 'sharp'
        ? t.sharpCount(details.signature.count)
        : t.flatCount(details.signature.count)

  const whiteKeyWidthPct = 100 / Math.max(1, whiteKeys.length)

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>{t.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Top Control Strip */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              {t.directionLabel}
            </span>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setDirection('fifths')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  direction === 'fifths'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {t.dirFifths}
              </button>
              <button
                type="button"
                onClick={() => setDirection('fourths')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  direction === 'fourths'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {t.dirFourths}
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => switchMode('major')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  details.spec.mode === 'major'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {t.modeMajor}
              </button>
              <button
                type="button"
                onClick={() => switchMode('minor')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  details.spec.mode === 'minor'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {t.modeMinor}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleStep(direction === 'fifths' ? -1 : 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              title={t.prevKey}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(direction === 'fifths' ? 1 : -1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              title={t.nextKey}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectKey('C-maj')}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetC}
            </button>
          </div>
        </div>

        {/* Main Grid: Circle Wheel + Selected Key Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive SVG Circle of Fifths */}
          <div className="lg:col-span-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 mb-2">
              <span>{direction === 'fifths' ? t.flatSideHint : t.sharpSideHint}</span>
              <span>{direction === 'fifths' ? t.sharpSideHint : t.flatSideHint}</span>
            </div>

            <svg
              viewBox="0 0 460 460"
              className="w-full max-w-[430px] h-auto select-none"
              role="group"
              aria-label="Circle of Fifths"
            >
              {/* Soft outer halo */}
              <circle
                cx={cx}
                cy={cy}
                r={216}
                className="fill-gray-50 dark:fill-gray-800/40 stroke-gray-200 dark:stroke-gray-700"
                strokeWidth={1.5}
              />

              {circleNodes.map((node, slotIdx) => {
                const startDeg = slotIdx * 30 - 15
                const endDeg = startDeg + 30
                const midDeg = slotIdx * 30

                const majorLabelPos = polarToCartesian(cx, cy, 175, midDeg)
                const minorLabelPos = polarToCartesian(cx, cy, 113, midDeg)
                const sigLabelPos = polarToCartesian(cx, cy, 69, midDeg)

                const isSelectedPos = details.spec.position === node.position
                const isNeighborPos = neighborPosSet.has(node.position) && !isSelectedPos

                const isSelectedMajor = isSelectedPos && details.spec.mode === 'major'
                const isSelectedMinor = isSelectedPos && details.spec.mode === 'minor'
                const isRelativeMajor = details.neighbors.relativeId === node.major.id || (node.majorEnharmonic && details.neighbors.relativeId === node.majorEnharmonic.id)
                const isRelativeMinor = details.neighbors.relativeId === node.minor.id || (node.minorEnharmonic && details.neighbors.relativeId === node.minorEnharmonic.id)

                const displayedMajor =
                  isSelectedMajor && details.enharmonic && node.majorEnharmonic?.id === details.spec.id
                    ? node.majorEnharmonic
                    : node.major
                const displayedMinor =
                  isSelectedMinor && details.enharmonic && node.minorEnharmonic?.id === details.spec.id
                    ? node.minorEnharmonic
                    : node.minor

                const majorDisplayText = node.majorEnharmonic && !isSelectedMajor
                  ? `${formatNoteGlyph(node.major.name)}/${formatNoteGlyph(node.majorEnharmonic.name)}`
                  : formatNoteGlyph(displayedMajor.name)
                const minorDisplayText = node.minorEnharmonic && !isSelectedMinor
                  ? `${formatNoteGlyph(node.minor.name)}m/${formatNoteGlyph(node.minorEnharmonic.name)}m`
                  : formatKeyDisplay(displayedMinor)

                const activeSigSpec = isSelectedPos
                  ? details.spec
                  : displayedMajor
                const sigText = formatSignatureBadge(
                  activeSigSpec.accidentalCount,
                  activeSigSpec.accidentalKind
                )

                const majorFill = isSelectedMajor
                  ? 'fill-indigo-600'
                  : isRelativeMajor
                    ? 'fill-emerald-100 dark:fill-emerald-900/50'
                    : isNeighborPos
                      ? 'fill-indigo-50 dark:fill-indigo-950/50'
                      : node.major.accidentalKind === 'sharp'
                        ? 'fill-white dark:fill-gray-900 hover:fill-indigo-50/70 dark:hover:fill-indigo-950/30'
                        : node.major.accidentalKind === 'flat'
                          ? 'fill-slate-50 dark:fill-gray-900/80 hover:fill-sky-50/80 dark:hover:fill-sky-950/30'
                          : 'fill-white dark:fill-gray-900 hover:fill-indigo-50/70 dark:hover:fill-indigo-950/30'

                const minorFill = isSelectedMinor
                  ? 'fill-indigo-600'
                  : isRelativeMinor
                    ? 'fill-emerald-100 dark:fill-emerald-900/50'
                    : isNeighborPos
                      ? 'fill-indigo-50/80 dark:fill-indigo-950/40'
                      : 'fill-gray-50 dark:fill-gray-800/80 hover:fill-indigo-50/60 dark:hover:fill-indigo-950/30'

                const majorTextClass = isSelectedMajor
                  ? 'fill-white font-bold'
                  : isRelativeMajor
                    ? 'fill-emerald-800 dark:fill-emerald-200 font-semibold'
                    : 'fill-gray-900 dark:fill-gray-100 font-semibold'

                const minorTextClass = isSelectedMinor
                  ? 'fill-white font-bold'
                  : isRelativeMinor
                    ? 'fill-emerald-800 dark:fill-emerald-200 font-semibold'
                    : 'fill-gray-600 dark:fill-gray-300 font-medium'

                const majorTargetId =
                  node.majorEnharmonic && details.spec.enharmonicId === node.major.id
                    ? node.majorEnharmonic.id
                    : displayedMajor.id
                const minorTargetId =
                  node.minorEnharmonic && details.spec.enharmonicId === node.minor.id
                    ? node.minorEnharmonic.id
                    : displayedMinor.id

                const majorFontSize = majorDisplayText.length > 3 ? 13 : 17
                const minorFontSize = minorDisplayText.length > 5 ? 9.5 : minorDisplayText.length > 3 ? 11 : 12.5

                return (
                  <g key={node.position}>
                    {/* Outer Major Wedge */}
                    <path
                      d={describeRingSlice(cx, cy, 138, 210, startDeg, endDeg)}
                      className={`${majorFill} stroke-gray-200 dark:stroke-gray-700 cursor-pointer transition-colors`}
                      strokeWidth={isSelectedMajor ? 2 : 1}
                      role="button"
                      tabIndex={0}
                      aria-label={`${majorDisplayText} ${t.modeMajor}`}
                      onClick={() => handleSelectKey(majorTargetId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleSelectKey(majorTargetId)
                        }
                      }}
                    />
                    <text
                      x={majorLabelPos.x}
                      y={majorLabelPos.y + 1}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={majorFontSize}
                      className={`${majorTextClass} pointer-events-none`}
                    >
                      {majorDisplayText}
                    </text>

                    {/* Inner Relative Minor Wedge */}
                    <path
                      d={describeRingSlice(cx, cy, 86, 138, startDeg, endDeg)}
                      className={`${minorFill} stroke-gray-200 dark:stroke-gray-700 cursor-pointer transition-colors`}
                      strokeWidth={isSelectedMinor ? 2 : 1}
                      role="button"
                      tabIndex={0}
                      aria-label={`${minorDisplayText} ${t.modeMinor}`}
                      onClick={() => handleSelectKey(minorTargetId)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleSelectKey(minorTargetId)
                        }
                      }}
                    />
                    <text
                      x={minorLabelPos.x}
                      y={minorLabelPos.y + 1}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={minorFontSize}
                      className={`${minorTextClass} pointer-events-none`}
                    >
                      {minorDisplayText}
                    </text>

                    {/* Innermost Key Signature Ring */}
                    <path
                      d={describeRingSlice(cx, cy, 52, 86, startDeg, endDeg)}
                      className={`${
                        isSelectedPos
                          ? 'fill-indigo-100 dark:fill-indigo-900/60'
                          : isNeighborPos
                            ? 'fill-indigo-50/60 dark:fill-indigo-950/30'
                            : 'fill-white/90 dark:fill-gray-900/90'
                      } stroke-gray-200 dark:stroke-gray-700 pointer-events-none`}
                      strokeWidth={0.8}
                    />
                    <text
                      x={sigLabelPos.x}
                      y={sigLabelPos.y + 0.5}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={10.5}
                      className={
                        isSelectedPos
                          ? 'fill-indigo-700 dark:fill-indigo-200 font-bold pointer-events-none'
                          : 'fill-gray-500 dark:fill-gray-400 font-medium pointer-events-none'
                      }
                    >
                      {sigText}
                    </text>
                  </g>
                )
              })}

              {/* Center Hub */}
              <circle
                cx={cx}
                cy={cy}
                r={52}
                className="fill-white dark:fill-gray-900 stroke-indigo-500/60"
                strokeWidth={2}
              />
              <text
                x={cx}
                y={cy - 8}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={details.displayName.length > 3 ? 20 : 25}
                className="fill-indigo-600 dark:fill-indigo-400 font-bold"
              >
                {details.displayName}
              </text>
              <text
                x={cx}
                y={cy + 16}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10.5}
                className="fill-gray-500 dark:fill-gray-400 font-medium"
              >
                {details.spec.mode === 'major' ? t.modeMajor : t.modeMinor} · {formatSignatureBadge(details.signature.count, details.signature.kind)}
              </text>
            </svg>

            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">{t.wheelHint}</p>

            {/* Legend */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-gray-600 dark:text-gray-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" />
                {t.legendSelected}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-800 border border-emerald-400" />
                {t.legendRelative}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 dark:bg-indigo-900 border border-indigo-300" />
                {t.legendNeighbor}
              </span>
            </div>
          </div>

          {/* Selected Key Detail Card */}
          <div className="lg:col-span-6 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
                    {details.displayName} {details.spec.mode === 'major' ? t.modeMajor : t.modeMinor}
                  </h2>
                  <span className="inline-flex items-center rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-200 px-2.5 py-0.5 text-xs font-semibold">
                    {signatureSummary}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {details.spec.mode === 'major' ? t.scaleSubMajor : t.scaleSubMinor}
                </p>
              </div>

              {details.enharmonic && (
                <button
                  type="button"
                  onClick={() => handleSelectKey(details.enharmonic!.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {t.enharmonicSwitch(`${formatKeyDisplay(details.enharmonic)} ${details.enharmonic.mode === 'major' ? t.modeMajor : t.modeMinor}`)}
                </button>
              )}
            </div>

            {/* Key signature accidental order + SVG Staves */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-gray-500 dark:text-gray-400">
                  {t.accidentalOrderLabel}:
                </span>
                {details.signature.displayAccidentals.length === 0 ? (
                  <span className="text-gray-600 dark:text-gray-300">{t.noAccidentals}</span>
                ) : (
                  details.signature.displayAccidentals.map((acc, i) => (
                    <span
                      key={`${acc}-${i}`}
                      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono font-semibold text-xs ${
                        details.signature.kind === 'sharp'
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                          : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                      }`}
                    >
                      {acc}
                    </span>
                  ))
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <KeySignatureStaff
                  clef="treble"
                  kind={details.signature.kind}
                  steps={details.signature.trebleSteps}
                  label={t.trebleClefLabel}
                />
                <KeySignatureStaff
                  clef="bass"
                  kind={details.signature.kind}
                  steps={details.signature.bassSteps}
                  label={t.bassClefLabel}
                />
              </div>
            </div>

            {/* Related Key Jumps */}
            <div>
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                {t.quickLinksTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {relativeSpec && (
                  <button
                    type="button"
                    onClick={() => handleSelectKey(relativeSpec.id)}
                    className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 px-3 py-2 text-left hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40 transition-colors"
                  >
                    <div className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                      {t.linkRelative}
                    </div>
                    <div className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                      {formatKeyDisplay(relativeSpec)}
                    </div>
                  </button>
                )}
                {parallelSpec && (
                  <button
                    type="button"
                    onClick={() => handleSelectKey(parallelSpec.id)}
                    className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                      {t.linkParallel}
                    </div>
                    <div className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      {formatKeyDisplay(parallelSpec)}
                    </div>
                  </button>
                )}
                {subdomSpec && (
                  <button
                    type="button"
                    onClick={() => handleSelectKey(subdomSpec.id)}
                    className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 px-3 py-2 text-left hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors"
                  >
                    <div className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                      {t.linkSubdominant}
                    </div>
                    <div className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                      {formatKeyDisplay(subdomSpec)}
                    </div>
                  </button>
                )}
                {domSpec && (
                  <button
                    type="button"
                    onClick={() => handleSelectKey(domSpec.id)}
                    className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 px-3 py-2 text-left hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors"
                  >
                    <div className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                      {t.linkDominant}
                    </div>
                    <div className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                      {formatKeyDisplay(domSpec)}
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Web Audio Audition Controls */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePlayScale('ascending')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 text-xs font-medium transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  {t.playScaleAsc}
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayScale('updown')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 text-xs font-medium transition-colors"
                >
                  <Music className="w-3.5 h-3.5" />
                  {t.playScaleUpDown}
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayChord(details.triads[0].midiNotes, false, 0)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 px-3 py-1.5 text-xs font-medium transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  {t.playTonicChord}
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayChord(details.triads[0].midiNotes, true, 0)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-1.5 text-xs font-medium transition-colors"
                >
                  {t.playTonicArp}
                </button>
                {isPlaying && (
                  <button
                    type="button"
                    onClick={stopAudio}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-medium"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    {t.stop}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
                <label className="inline-flex items-center gap-1.5">
                  <span>{t.toneLabel}</span>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value as SynthTone)}
                    className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-xs"
                  >
                    <option value="piano">{t.tones.piano}</option>
                    <option value="pluck">{t.tones.pluck}</option>
                    <option value="pad">{t.tones.pad}</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5">
                  <span>{t.octaveLabel}</span>
                  <select
                    value={baseOctave}
                    onChange={(e) => setBaseOctave(Number(e.target.value))}
                    className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-xs"
                  >
                    {[3, 4, 5].map((oct) => (
                      <option key={oct} value={oct}>
                        C{oct}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5">
                  <span>{t.a4Label}</span>
                  <select
                    value={a4Hz}
                    onChange={(e) => setA4Hz(Number(e.target.value))}
                    className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-xs"
                  >
                    {[415, 432, 440, 442, 444].map((hz) => (
                      <option key={hz} value={hz}>
                        {hz} Hz
                      </option>
                    ))}
                  </select>
                </label>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                    title={muted ? t.unmute : t.mute}
                  >
                    {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label={t.volumeLabel}
                    className="w-20 accent-indigo-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scale Notes Strip */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-3">
            {t.scaleTitle} · {details.displayName}
          </h3>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {[...details.scale, details.octaveNote].map((n) => {
              const isActive = activeMidiSet.has(n.midi)
              const isTonic = n.degree === 1 || n.degree === 8
              return (
                <button
                  key={`${n.degree}-${n.midi}`}
                  type="button"
                  onClick={() => playSingleNote(n.midi, n.freq)}
                  className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                    isActive
                      ? 'border-amber-400 bg-amber-100 dark:bg-amber-900/50 scale-[1.03]'
                      : isTonic
                        ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100/70'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <div className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                    {n.degreeLabel} · {n.intervalName}
                  </div>
                  <div className="text-lg font-bold text-gray-900 dark:text-white my-0.5">
                    {n.displayName}
                  </div>
                  <div className="text-[10px] text-gray-500 dark:text-gray-400">
                    {n.fixedSolfege} / {n.movableSolfege}
                  </div>
                  <div className="text-[10px] font-mono text-gray-400 dark:text-gray-500">
                    {n.freq.toFixed(1)} Hz
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Diatonic Chords */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {t.chordsTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.chordsHint}</p>
            </div>
            <div className="flex items-center gap-2">
              {selectedChordIdx !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedChordIdx(null)}
                  className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 underline"
                >
                  {t.resetChordHighlight}
                </button>
              )}
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setChordTab('triads')}
                  className={`px-3 py-1.5 font-medium ${
                    chordTab === 'triads'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {t.triadsTab}
                </button>
                <button
                  type="button"
                  onClick={() => setChordTab('sevenths')}
                  className={`px-3 py-1.5 font-medium ${
                    chordTab === 'sevenths'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {t.seventhsTab}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {activeChords.map((chord, idx) => {
              const isSelected = selectedChordIdx === idx
              const funcColor =
                chord.harmonicFunction === 'tonic'
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : chord.harmonicFunction === 'subdominant'
                    ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300'
                    : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
              return (
                <button
                  key={`${chord.degree}-${chord.symbol}`}
                  type="button"
                  onClick={() => handlePlayChord(chord.midiNotes, false, idx)}
                  className={`rounded-xl border p-3 text-left transition-all flex flex-col gap-1.5 ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/40 hover:border-indigo-300 dark:hover:border-indigo-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {chord.roman}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${funcColor}`}>
                      {t.functions[chord.harmonicFunction].split(' ').pop()}
                    </span>
                  </div>
                  <div className="text-lg font-bold text-gray-900 dark:text-white leading-tight">
                    {chord.displaySymbol}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {t.chordQualities[chord.quality]}
                  </div>
                  <div className="text-[11px] font-mono text-gray-700 dark:text-gray-300">
                    {chord.displayNotes.join(' · ')}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Common Progressions */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              {t.progressionsTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.progressionsHint}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {details.progressions.map((prog) => {
              const isCurrentProg = activeProgId === prog.id
              return (
                <div
                  key={prog.id}
                  className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40 p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {t.progNames[prog.nameKey] ?? prog.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlayProgression(prog.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 text-[11px] font-medium shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      {t.playProgression}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {prog.chords.map((chord, idx) => {
                      const activeStep = isCurrentProg && activeProgStep === idx
                      return (
                        <span
                          key={`${prog.id}-${idx}`}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium border transition-colors ${
                            activeStep
                              ? 'border-amber-500 bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          <span className="text-[10px] font-mono text-gray-400">{chord.roman}</span>
                          <span className="font-bold">{chord.displaySymbol}</span>
                        </span>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Interactive Piano Keyboard */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {t.pianoTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.pianoHint}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex items-center gap-3 text-[11px] text-gray-600 dark:text-gray-300">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" />
                  {t.pianoLegendRoot}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  {t.pianoLegendChord}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-300 dark:bg-sky-700" />
                  {t.pianoLegendScale}
                </span>
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                {(['note', 'degree', 'solfege'] as PianoLabelMode[]).map((lm) => (
                  <button
                    key={lm}
                    type="button"
                    onClick={() => setPianoLabelMode(lm)}
                    className={`px-2.5 py-1 font-medium ${
                      pianoLabelMode === lm
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {t.pianoLabels[lm]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="relative min-w-[560px] h-[168px] select-none flex">
              {whiteKeys.map((k) => {
                const scaleNote = scaleByPc.get(k.pitchClass)
                const isRoot = scaleNote?.degree === 1
                const isInChord = highlightedChordPcs.has(k.pitchClass)
                const isActive = activeMidiSet.has(k.midi)
                const label = scaleNote
                  ? pianoLabelMode === 'note'
                    ? scaleNote.displayName
                    : pianoLabelMode === 'degree'
                      ? scaleNote.degreeLabel
                      : scaleNote.movableSolfege
                  : ''

                const bgClass = isActive
                  ? 'bg-amber-300 dark:bg-amber-500'
                  : isRoot
                    ? 'bg-indigo-200 dark:bg-indigo-700'
                    : isInChord
                      ? 'bg-emerald-200 dark:bg-emerald-700'
                      : scaleNote
                        ? 'bg-sky-100 dark:bg-sky-900/60'
                        : 'bg-white dark:bg-gray-100'

                return (
                  <button
                    key={k.midi}
                    type="button"
                    onClick={() => playSingleNote(k.midi, k.freq)}
                    aria-label={`${k.displayName}${k.octave}`}
                    className={`relative flex-1 h-full border border-gray-300 dark:border-gray-500 first:rounded-bl-lg last:rounded-br-lg flex flex-col items-center justify-end pb-2 transition-colors ${bgClass}`}
                  >
                    {label && (
                      <span
                        className={`text-[10px] font-bold leading-none ${
                          isRoot ? 'text-indigo-900 dark:text-white' : 'text-gray-800 dark:text-gray-100'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                    <span className="text-[9px] text-gray-500 dark:text-gray-600 mt-1">
                      {k.displayName}
                      {k.octave}
                    </span>
                  </button>
                )
              })}

              {/* Black Keys */}
              {blackKeys.map((k) => {
                const scaleNote = scaleByPc.get(k.pitchClass)
                const isRoot = scaleNote?.degree === 1
                const isInChord = highlightedChordPcs.has(k.pitchClass)
                const isActive = activeMidiSet.has(k.midi)
                const leftPct = (k.whiteIndex + 1) * whiteKeyWidthPct - whiteKeyWidthPct * 0.34
                const widthPct = whiteKeyWidthPct * 0.68
                const label = scaleNote
                  ? pianoLabelMode === 'note'
                    ? scaleNote.displayName
                    : pianoLabelMode === 'degree'
                      ? scaleNote.degreeLabel
                      : scaleNote.movableSolfege
                  : ''

                const bgClass = isActive
                  ? 'bg-amber-400 text-gray-900'
                  : isRoot
                    ? 'bg-indigo-600 text-white'
                    : isInChord
                      ? 'bg-emerald-600 text-white'
                      : scaleNote
                        ? 'bg-sky-700 text-white'
                        : 'bg-gray-900 text-gray-400 hover:bg-gray-800'

                return (
                  <button
                    key={k.midi}
                    type="button"
                    onClick={() => playSingleNote(k.midi, k.freq)}
                    aria-label={`${k.displayName}${k.octave}`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-0 h-[62%] rounded-b-md border border-gray-950 z-10 flex flex-col items-center justify-end pb-1.5 transition-colors shadow-sm ${bgClass}`}
                  >
                    {label && <span className="text-[9px] font-bold leading-none">{label}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Complete Key Signature Reference Table */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              {t.refTableTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.refTableHint}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                  <th className="py-2 px-2 text-left font-medium">{t.colKeyMajor}</th>
                  <th className="py-2 px-2 text-left font-medium">{t.colKeyMinor}</th>
                  <th className="py-2 px-2 text-left font-medium">{t.colSignature}</th>
                  <th className="py-2 px-2 text-left font-medium">{t.colOrder}</th>
                  <th className="py-2 px-2 text-left font-medium">{t.colEnharmonic}</th>
                </tr>
              </thead>
              <tbody>
                {refRows.map((spec) => {
                  const sig = getKeySignature(spec)
                  const rel = getRelativeKey(spec)
                  const isCurrent = spec.id === details.spec.id || rel?.id === details.spec.id
                  const enh = spec.enharmonicId ? getKeyDetails(spec.enharmonicId)?.spec ?? null : null
                  return (
                    <tr
                      key={spec.id}
                      onClick={() => handleSelectKey(spec.id)}
                      className={`border-b border-gray-100 dark:border-gray-800 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/50'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <td className="py-2 px-2 font-bold text-gray-900 dark:text-white">
                        {formatKeyDisplay(spec)}
                      </td>
                      <td className="py-2 px-2 text-gray-700 dark:text-gray-300 font-medium">
                        {rel ? formatKeyDisplay(rel) : '—'}
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`inline-flex rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                            sig.kind === 'sharp'
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : sig.kind === 'flat'
                                ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {formatSignatureBadge(sig.count, sig.kind)}
                        </span>
                      </td>
                      <td className="py-2 px-2 font-mono text-gray-600 dark:text-gray-300">
                        {sig.displayAccidentals.length > 0
                          ? sig.displayAccidentals.join(' ')
                          : t.noAccidentals}
                      </td>
                      <td className="py-2 px-2 text-gray-500 dark:text-gray-400">
                        {enh ? formatKeyDisplay(enh) : '—'}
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
