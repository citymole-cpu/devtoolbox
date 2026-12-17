import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_URINE_MOLYBDENUM_NMOL_L,
  MAX_URINE_MOLYBDENUM_UG_DL,
  MAX_URINE_MOLYBDENUM_UG_L,
  MIN_URINE_MOLYBDENUM_NMOL_L,
  MIN_URINE_MOLYBDENUM_UG_DL,
  MIN_URINE_MOLYBDENUM_UG_L,
  MO_ATOMIC_WEIGHT,
  URINE_MOLYBDENUM_GENERAL_MAX_UG_L,
  URINE_MOLYBDENUM_HIGH_MIN_UG_L,
  URINE_MOLYBDENUM_NMOL_PER_UG_DL,
  URINE_MOLYBDENUM_NMOL_PER_UG_L,
  URINE_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
  URINE_MOLYBDENUM_REFERENCE_RANGES,
  URINE_MOLYBDENUM_UG_DL_PER_UG_L,
  URINE_MOLYBDENUM_UG_L_PER_NMOL,
  URINE_MOLYBDENUM_UG_L_PER_UG_DL,
  convertUrineMolybdenum,
  parseAndCalculateUrineMolybdenum,
  type UrineMolybdenumBand,
  type UrineMolybdenumErrorCode,
  type UrineMolybdenumUnit,
} from '../../lib/urineMolybdenumConverter'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface UrineMolybdenumPreset {
  id:
    | 'typical_45ug_l'
    | 'boundary_160ug_l'
    | 'watch_25ug_dl'
    | 'occ_500ug_l'
    | 'high_15633nmol'
    | 'high_2500ug_l'
  unit: UrineMolybdenumUnit
  value: string
}

const PRESETS: readonly UrineMolybdenumPreset[] = [
  { id: 'typical_45ug_l', unit: 'ug_l', value: '45' },
  { id: 'boundary_160ug_l', unit: 'ug_l', value: '160' },
  { id: 'watch_25ug_dl', unit: 'ug_dl', value: '25' },
  { id: 'occ_500ug_l', unit: 'ug_l', value: '500' },
  { id: 'high_15633nmol', unit: 'nmol_l', value: '15633.15' },
  { id: 'high_2500ug_l', unit: 'ug_l', value: '2500' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineMolybdenumBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  occupational_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: UrineMolybdenumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 2500

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_URINE_MOLYBDENUM_UG_L,
    max: URINE_MOLYBDENUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 160.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: URINE_MOLYBDENUM_GENERAL_MAX_UG_L,
    max: URINE_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '160.00 – 499.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: URINE_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: URINE_MOLYBDENUM_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '500.00 – 1499.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_MOLYBDENUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 1500.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.1' },
  { pct: 26, label: '160' },
  { pct: 50, label: '500' },
  { pct: 76, label: '1500' },
  { pct: 100, label: '2500+' },
]

function computeGaugePct(ugL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugL < seg.max - 1e-9 || seg.band === 'high_alert') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const URINE_MOLYBDENUM_UNIT_OPTIONS: readonly {
  id: UrineMolybdenumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: UrineMolybdenumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineMolybdenumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineMolybdenumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineMolybdenum({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Urinary molybdenum is commonly used for occupational molybdenum exposure monitoring (alloy steel production, molybdenum catalysts, molybdenum disulfide lubricants). Dietary intake and molybdenum-containing supplements can also affect urinary molybdenum levels. Evaluate spot urine results together with urine creatinine correction (µg/g Cr) and exposure history. If elevated, investigate occupational exposure and consult a physician—do NOT attempt unsupervised chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_45ug_l: '45 µg/L (General Ref)',
          boundary_160ug_l: '160 µg/L (1667.54 nmol/L)',
          watch_25ug_dl: '25 µg/dL (250 µg/L)',
          occ_500ug_l: '500 µg/L (Occupational Watch)',
          high_15633nmol: '15633.15 nmol/L (1500 µg/L)',
          high_2500ug_l: '2500 µg/L (High Alert)',
        } as Record<UrineMolybdenumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Molybdenum (Mo) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Urinary Molybdenum Input Unit',
        inputLabel: 'Urinary Molybdenum (Mo) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_MOLYBDENUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_MOLYBDENUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Molybdenum Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Molybdenum Alert — Check Occupational Exposure, Pair with Exposure History & See a Doctor',
        criticalWarningBody:
          'Urinary molybdenum ≥ 500 µg/L (and especially ≥ 1500 µg/L / ≥ 15633.15 nmol/L) requires prompt review of occupational molybdenum exposure (alloy/stainless steel manufacturing, molybdenum catalysts, molybdenum disulfide lubricants, mining/welding) as well as dietary/supplement and water sources, repeat testing with urine creatinine correction (µg/g Cr), and medical evaluation with exposure history. Do NOT attempt unsupervised chelation.',
        clinicalNoteTitle:
          'Diet & Molybdenum Supplements Can Affect Levels · Creatinine Correction & Exposure History',
        clinicalNoteBody:
          'Molybdenum is an essential trace element: dietary intake (legumes, grains, organ meats) and molybdenum-containing multivitamin/mineral supplements can noticeably raise urinary molybdenum without toxicity. Spot urine µg/L also varies with hydration—interpret alongside urine creatinine correction (µg/g Cr) and exposure history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 160 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (160–499.99 µg/L)',
          occupational_watch: 'Occupational Watch Tier (500–1499.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 1500 µg/L)',
        } as Record<UrineMolybdenumBand, string>,
        refSectionTitle:
          'Urinary Molybdenum Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'Because molybdenum is an essential dietary trace element, unexposed populations commonly have measurable urinary molybdenum (typically median ~30–60 µg/L and up to ~150–160 µg/L at upper reference limits). Higher values can stem from occupational exposure (alloy steel, catalysts, lubricants) or dietary/supplement intake. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Urinary Molybdenum (Mo) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'Occupational Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<UrineMolybdenumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed general populations (< ~160 µg/L; varies with diet and hydration).',
          mild_watch:
            'Above typical unexposed upper reference limit (160–499.99 µg/L). Review molybdenum-containing supplements, diet/water intake, hydration via urine creatinine correction (µg/g Cr), or low-level exposure.',
          occupational_watch:
            'Occupational exposure watch range (500–1499.99 µg/L). Check workplace exposure to alloy steel dust/fumes, Mo catalysts, or MoS₂ lubricants, repeat with urine creatinine correction, and consult a clinician with exposure history.',
          high_alert:
            'Markedly elevated (≥ 1500 µg/L). Promptly investigate occupational exposure and supplement/water sources, pair with urine creatinine correction & exposure history for medical evaluation. Never self-chelate.',
        } as Record<UrineMolybdenumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Mo ≈ 95.95 g/mol)',
            desc: `Calculated from molybdenum atomic weight (${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 10.42 nmol/L); 1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL.`,
          },
          {
            title: 'Occupational Exposure Monitoring (Alloy Steel, Catalysts, Lubricants)',
            desc: 'Urinary molybdenum reflects recent molybdenum absorption and is used in occupational health monitoring for alloy/stainless steel manufacturing, molybdenum catalyst handling, and molybdenum disulfide lubricant production.',
          },
          {
            title: 'Diet & Molybdenum Supplements Affect Urinary Levels',
            desc: 'Legume/grain-rich diets, elevated drinking-water molybdenum, and multivitamin/mineral supplements containing molybdenum can raise urinary molybdenum excretion without occupational exposure.',
          },
          {
            title: 'Exposure History, Medical Evaluation & Never Self-Chelate',
            desc: 'If urinary molybdenum is elevated, check occupational exposure and seek medical evaluation together with urine creatinine correction (µg/g Cr) and exposure history—never self-chelate. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Molybdenum Conversion Report',
        reportResultPrefix: 'Converted Urinary Molybdenum (Mo)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Mo = ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L (exact 1000/${MO_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Urinary molybdenum is used for occupational exposure monitoring (alloy steel, catalysts, lubricants), and diet or molybdenum supplements can also affect levels. If elevated, check occupational exposure and see a doctor with exposure history—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary molybdenum unit.',
          empty_value: 'Please enter a urinary molybdenum value.',
          invalid_value: 'Please enter a valid numeric urinary molybdenum value.',
          non_positive_value: 'Urinary molybdenum value must be greater than 0.',
          value_out_of_range: `Urinary molybdenum must be between ${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L (${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL, ${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L).`,
        } as Record<UrineMolybdenumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。尿中モリブデンは合金鋼・触媒・潤滑剤等の職業曝露モニタリングに用いられ、食事やモリブデン含有サプリメントの摂取でも変動し得ます。随時尿は尿中クレアチニン補正（µg/g Cr）と曝露歴を併せて評価し、上昇時は職業曝露を確認して受診し、自己判断のキレート排泄は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_45ug_l: '45 µg/L（一般目安）',
          boundary_160ug_l: '160 µg/L（1667.54 nmol/L）',
          watch_25ug_dl: '25 µg/dL（250 µg/L）',
          occ_500ug_l: '500 µg/L（職業確認域）',
          high_15633nmol: '15633.15 nmol/L（1500 µg/L）',
          high_2500ug_l: '2500 µg/L（著明高値）',
        } as Record<UrineMolybdenumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '尿中モリブデン（Mo）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '尿中モリブデン 入力単位',
        inputLabel: '尿中モリブデン（Mo）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_MOLYBDENUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_MOLYBDENUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中モリブデン 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中モリブデン上昇への注意 — 職業曝露確認、曝露歴を添えて受診を（自己キレート厳禁）',
        criticalWarningBody:
          '尿中モリブデンが 500 µg/L 以上（特に 1500 µg/L 以上 / 15633.15 nmol/L 以上）の場合は、合金鋼製造・モリブデン触媒・二硫化モリブデン潤滑剤等の職業曝露やサプリメント・飲料水要因を速やかに確認し、尿中クレアチニン補正（µg/g Cr）と曝露歴を添えて受診してください。自己判断のキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '食事・サプリメントの影響 · クレアチニン補正と曝露歴の併用評価',
        clinicalNoteBody:
          'モリブデンは必須微量元素であり、豆類・穀類などの食事やモリブデン含有マルチビタミン/ミネラルサプリメントでも尿中排泄量が増加し得ます。随時尿 µg/L は尿の濃縮・希釈の影響を受けるため、尿中クレアチニン補正（µg/g Cr）と曝露歴を併せて評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 160 µg/L）',
          mild_watch: '軽度上昇・経過確認域（160–499.99 µg/L）',
          occupational_watch: '職業曝露確認域（500–1499.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 1500 µg/L）',
        } as Record<UrineMolybdenumBand, string>,
        refSectionTitle:
          '尿中モリブデンの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          'モリブデンは必須微量元素のため非曝露の一般集団でも尿中に検出され、一般に中央値約 30–60 µg/L、上限目安はおよそ 150–160 µg/L 未満です。合金鋼・触媒・潤滑剤などの職業曝露監視や食事・サプリメント摂取で上昇し得ます。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '尿中モリブデン（Mo）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          occupational_watch: '職業曝露確認域',
          high_alert: '著明高値警戒域',
        } as Record<UrineMolybdenumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般集団でよくみられる背景水準（約 160 µg/L 未満、食事や水分摂取により変動）。',
          mild_watch:
            '一般上限目安をやや上回る区分（160–499.99 µg/L）。モリブデン含有サプリメント、食事・飲料水、尿濃縮（クレアチニン補正 µg/g Cr）または軽微な曝露を確認してください。',
          occupational_watch:
            '職業曝露の経過確認を要する水準（500–1499.99 µg/L）。合金鋼粉塵/ヒューム・触媒・潤滑剤作業の換気や保護具を確認し、クレアチニン補正と曝露歴を添えて受診してください。',
          high_alert:
            '著明高値域（≥ 1500 µg/L）。早急に職業曝露源とサプリメント・飲料水を確認し、クレアチニン補正と曝露歴を添えて受診してください。自己キレート排泄は厳禁です。',
        } as Record<UrineMolybdenumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'モリブデン原子量（Mo ≈ 95.95 g/mol）に基づく換算口径',
            desc: `モリブデン原子量 ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 10.42 nmol/L）、1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL です。`,
          },
          {
            title: '職業曝露モニタリング（合金鋼・触媒・潤滑剤）',
            desc: '尿中モリブデンは近日の吸収を反映し、合金鋼・ステンレス鋼製造、モリブデン系触媒、二硫化モリブデン潤滑剤などの職業曝露監視に用いられます。',
          },
          {
            title: '食事・含モリブデンサプリメントによる変動',
            desc: '豆類・穀類中心の食事やモリブデン配合マルチビタミン・ミネラルサプリメントの摂取でも尿中モリブデンは上昇するため、摂取歴を確認してください。',
          },
          {
            title: '曝露歴を踏まえた受診評価・自己キレート厳禁',
            desc: '高値時は職業曝露を確認し、尿中クレアチニン補正（µg/g Cr）と曝露歴を踏まえて受診してください。自己判断のキレート排泄は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中モリブデン単位換算レポート',
        reportResultPrefix: '換算結果（尿中モリブデン Mo）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Mo = ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L（厳密値 1000/${MO_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。尿中モリブデンは合金鋼・触媒・潤滑剤等の職業曝露監視に用いられ、食事やサプリメント摂取でも変動します。上昇時は職業曝露を確認し曝露歴を添えて受診し、自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中モリブデン単位です。',
          empty_value: '尿中モリブデンの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L（${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL、${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L）です。`,
        } as Record<UrineMolybdenumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业暴露并就医 · 切勿自行排钼',
      disclaimerBody:
        '参考区间因实验室与人群而异。尿钼常用于钼职业接触监测（如合金钢冶炼、含钼催化剂生产、二硫化钼润滑剂作业等），膳食结构与含钼补充剂摄入亦可明显影响尿钼水平。单次随机尿建议结合尿肌酐校正（µg/g Cr）与暴露史综合评估；若升高须核查职业暴露并结合暴露史就医评估，切勿自行购买或服用排钼/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_45ug_l: '45 µg/L（一般常见）',
        boundary_160ug_l: '160 µg/L（1667.54 nmol/L）',
        watch_25ug_dl: '25 µg/dL（250 µg/L）',
        occ_500ug_l: '500 µg/L（职业关注区）',
        high_15633nmol: '15633.15 nmol/L（1500 µg/L）',
        high_2500ug_l: '2500 µg/L（显著升高）',
      } as Record<UrineMolybdenumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿钼三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '尿钼输入单位',
      inputLabel: '尿钼（Mo）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_MOLYBDENUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${URINE_MOLYBDENUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿钼参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿钼明显 / 显著升高提示 — 请排查职业暴露并结合暴露史就医 · 切勿自行排钼',
      criticalWarningBody:
        '尿钼达到 ≥ 500 µg/L（尤其 ≥ 1500 µg/L 或 ≥ 15633.15 nmol/L）须高度重视，请尽快排查钼职业接触源（如合金钢/不锈钢冶炼、钼催化剂、二硫化钼润滑剂等）以及含钼补充剂与饮水来源，并结合同期尿肌酐校正（µg/g Cr）及暴露史就医评估。严禁自行购买或使用螯合排钼药物。',
      clinicalNoteTitle:
        '膳食与含钼补充剂亦可影响尿钼 · 须结合肌酐校正与暴露史评估',
      clinicalNoteBody:
        '钼属于人体必需微量元素，豆类、谷物等膳食摄入及含钼复合维生素/矿物质补充剂均可使尿钼明显升高；随机尿 µg/L 亦受饮水浓缩影响，判读时须结合尿肌酐校正（µg/g Cr）及暴露史。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 160 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（160–499.99 µg/L）',
        occupational_watch: '职业接触关注区（500–1499.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 1500 µg/L）',
      } as Record<UrineMolybdenumBand, string>,
      refSectionTitle:
        '尿钼常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '钼为人体必需微量元素，一般无职业暴露人群尿中亦可检出一定水平（常见中位数约 30–60 µg/L，多数参考上限在 150–160 µg/L 以下）。涉钼职业健康监护（如合金钢、催化剂、润滑剂作业）及高钼膳食或补充剂摄入可使尿钼升高。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '尿钼（Mo）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业关注区',
        high_alert: '显著升高警戒区',
      } as Record<UrineMolybdenumBand, string>,
      rowNotes: {
        general_typical:
          '一般非职业暴露人群常见背景范围（多低于约 160 µg/L，随膳食与饮水浓缩度波动）。',
        mild_watch:
          '高于一般参考上限（160–499.99 µg/L）。常见于含钼膳食补充剂、高钼膳食/饮水、尿液浓缩或低水平接触，建议结合尿肌酐校正（µg/g Cr）及补充剂/暴露史复核。',
        occupational_watch:
          '进入职业接触需重点关注区间（500–1499.99 µg/L）。须核查合金钢粉尘/烟尘、钼催化剂或二硫化钼润滑剂岗位的通风防护，结合尿肌酐校正与暴露史复查并就医评估。',
        high_alert:
          '显著升高警戒区（≥ 1500 µg/L）。须尽快排查钼职业接触源及补充剂/饮水因素，结合尿肌酐校正与暴露史及时就医评估，切勿自行排钼。',
      } as Record<UrineMolybdenumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于钼原子量（Mo ≈ 95.95 g/mol）的换算口径',
          desc: `按钼原子量 ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${URINE_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 10.42 nmol/L），1 µg/dL = ${URINE_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${URINE_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL。`,
        },
        {
          title: '钼职业接触监测（合金钢、催化剂、润滑剂）',
          desc: '尿钼主要反映近期钼吸收，常用于合金钢/不锈钢冶炼、含钼催化剂生产及二硫化钼润滑剂等职业接触监测。',
        },
        {
          title: '膳食与含钼补充剂亦可影响尿钼水平',
          desc: '富含豆类/谷物的膳食、高钼饮水以及含钼复合维生素/矿物质补充剂均可使尿钼升高，判读前须核对膳食与补充剂摄入史。',
        },
        {
          title: '结合暴露史就医评估 · 切勿自行排钼',
          desc: '发现尿钼升高应排查职业暴露并结合尿肌酐校正（µg/g Cr）与暴露史就医评估，切勿自行服用排钼螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿钼单位换算报告',
      reportResultPrefix: '尿钼换算结果（Mo）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：钼原子量 Mo ≈ ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L（精确值 1000/${MO_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。尿钼常用于钼职业接触监测（合金钢、催化剂、润滑剂），膳食与含钼补充剂亦可影响水平；升高须查职业暴露并结合暴露史就医、切勿自行排钼。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿钼单位。',
        empty_value: '请输入尿钼数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿钼数值必须大于 0。',
        value_out_of_range: `请输入有效尿钼范围：${MIN_URINE_MOLYBDENUM_UG_L}–${MAX_URINE_MOLYBDENUM_UG_L} µg/L（${MIN_URINE_MOLYBDENUM_UG_DL}–${MAX_URINE_MOLYBDENUM_UG_DL} µg/dL，${MIN_URINE_MOLYBDENUM_NMOL_L}–${MAX_URINE_MOLYBDENUM_NMOL_L} nmol/L）。`,
      } as Record<UrineMolybdenumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineMolybdenumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineMolybdenum(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineMolybdenumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUgL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  µg/L:   ${data.ugL.toFixed(2)} µg/L`,
      `  µg/dL:  ${data.ugDl.toFixed(3)} µg/dL`,
      `  nmol/L: ${data.nmolL.toFixed(2)} nmol/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      ui.reportBasisLine,
      '------------------------------',
      ui.reportDisclaimer,
    ].join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Medical Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Presets & Actions Toolbar */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[p.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </section>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.converterTitle}
              </h2>
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {URINE_MOLYBDENUM_UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      unit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="urine-molybdenum-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-molybdenum-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_MOLYBDENUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </section>

          {/* Results Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.resultsTitle}
              </h2>
              {data && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[data.band]}`}
                >
                  {ui.bands[data.band]}
                </span>
              )}
            </div>

            {data ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ug_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ug_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugDl.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'nmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      nmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.nmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.nmol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugL.toFixed(2)} µg/L ({data.ugDl.toFixed(3)} µg/dL ·{' '}
                      {data.nmolL.toFixed(2)} nmol/L)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {SPECTRUM_SEGMENTS.map(seg => (
                        <div
                          key={seg.band}
                          style={{ width: `${seg.widthPct}%` }}
                          className={seg.color}
                          title={seg.title}
                        />
                      ))}
                    </div>
                    <div
                      className="absolute top-1 -translate-x-1/2 pointer-events-none"
                      style={{ left: `${gaugePct}%` }}
                    >
                      <div className="w-3 h-5 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                    </div>
                    <div className="relative mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      {SPECTRUM_TICKS.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === SPECTRUM_TICKS.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < SPECTRUM_TICKS.length - 1
                              ? '-translate-x-1/2'
                              : ''
                          }`}
                        >
                          {tick.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Contextual Clinical Alerts */}
                {data.isOccupationalWatchOrAbove && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.criticalWarningTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.criticalWarningBody}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">{ui.clinicalNoteTitle}</div>
                    <p className="leading-relaxed">{ui.clinicalNoteBody}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Reference Intervals Table */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.refSectionTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.refSectionSubtitle}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.tableTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {URINE_MOLYBDENUM_REFERENCE_RANGES.map(row => {
                    const activeBand = data?.band
                    return (
                      <tr
                        key={row.id}
                        className={
                          activeBand === row.band
                            ? 'bg-brand-50/40 dark:bg-brand-950/20'
                            : undefined
                        }
                      >
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                          >
                            {ui.rowLabels[row.band]}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.nmolLRange}
                        </td>
                        <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                          {ui.rowNotes[row.band]}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Conversion Formulas & Clinical Caveats */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.formulaSectionTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ui.caveats.map(item => (
              <div
                key={item.title}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
