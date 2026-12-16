import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SERUM_NICKEL_NMOL_L,
  MAX_SERUM_NICKEL_UG_DL,
  MAX_SERUM_NICKEL_UG_L,
  MIN_SERUM_NICKEL_NMOL_L,
  MIN_SERUM_NICKEL_UG_DL,
  MIN_SERUM_NICKEL_UG_L,
  NI_ATOMIC_WEIGHT,
  SERUM_NICKEL_ELEVATED_WATCH_MIN_UG_L,
  SERUM_NICKEL_GENERAL_MAX_UG_L,
  SERUM_NICKEL_HIGH_MIN_UG_L,
  SERUM_NICKEL_NMOL_PER_UG_DL,
  SERUM_NICKEL_NMOL_PER_UG_L,
  SERUM_NICKEL_REFERENCE_RANGES,
  SERUM_NICKEL_UG_DL_PER_UG_L,
  SERUM_NICKEL_UG_L_PER_NMOL,
  SERUM_NICKEL_UG_L_PER_UG_DL,
  convertSerumNickel,
  parseAndCalculateSerumNickel,
  type SerumNickelBand,
  type SerumNickelErrorCode,
  type SerumNickelUnit,
} from '../../lib/serumNickelConverter'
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

interface SerumNickelPreset {
  id:
    | 'typical_0_8ug_l'
    | 'boundary_2_0ug_l'
    | 'watch_0_3ug_dl'
    | 'elevated_5_0ug_l'
    | 'high_170_39nmol'
    | 'high_25ug_l'
  unit: SerumNickelUnit
  value: string
}

const PRESETS: readonly SerumNickelPreset[] = [
  { id: 'typical_0_8ug_l', unit: 'ug_l', value: '0.8' },
  { id: 'boundary_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'watch_0_3ug_dl', unit: 'ug_dl', value: '0.3' },
  { id: 'elevated_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'high_170_39nmol', unit: 'nmol_l', value: '170.39' },
  { id: 'high_25ug_l', unit: 'ug_l', value: '25' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumNickelBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  elevated_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: SerumNickelBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 25

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_NICKEL_UG_L,
    max: SERUM_NICKEL_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 2.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_NICKEL_GENERAL_MAX_UG_L,
    max: SERUM_NICKEL_ELEVATED_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '2.00 – 4.99 µg/L',
  },
  {
    band: 'elevated_watch',
    min: SERUM_NICKEL_ELEVATED_WATCH_MIN_UG_L,
    max: SERUM_NICKEL_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '5.00 – 9.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_NICKEL_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 10.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '2.0' },
  { pct: 50, label: '5.0' },
  { pct: 76, label: '10.0' },
  { pct: 100, label: '25+' },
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

const SERUM_NICKEL_UNIT_OPTIONS: readonly {
  id: SerumNickelUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumNickelUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumNickelConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumNickelUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumNickel({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Evaluate Implants/Occupational Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum nickel is typically low in unexposed individuals, whereas nickel-alloy implants (orthopedic, dental, cardiovascular) and occupational exposure (electroplating, stainless-steel welding) can raise levels, and specimens are highly susceptible to pre-analytical contamination (e.g., standard stainless-steel needles/tubes). Elevated readings require medical evaluation considering implant and occupational history—do NOT attempt unsupervised nickel removal or chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L (General Ref)',
          boundary_2_0ug_l: '2.0 µg/L (34.08 nmol/L)',
          watch_0_3ug_dl: '0.3 µg/dL (3.0 µg/L)',
          elevated_5_0ug_l: '5.0 µg/L (85.19 nmol/L)',
          high_170_39nmol: '170.39 nmol/L (10 µg/L)',
          high_25ug_l: '25 µg/L (High Alert)',
        } as Record<SerumNickelPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Nickel Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Nickel Input Unit',
        inputLabel: 'Serum Nickel (Ni) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L · 1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL · 1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_NICKEL_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_NICKEL_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Nickel Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Nickel Alert — Review Implants, Occupational Exposure & Specimen Contamination with a Physician',
        criticalWarningBody:
          'Serum nickel ≥ 5.0 µg/L (and especially ≥ 10.0 µg/L / ≥ 170.39 nmol/L) requires medical evaluation combining nickel-alloy implant history (joint prostheses, stents, dental alloys), occupational exposure (electroplating, stainless-steel welding), and repeat testing using trace-element-free collection tubes to rule out contamination. Never attempt unsupervised chelation or self-treatment.',
        clinicalNoteTitle:
          'Implants, Electroplating/Welding & High Contamination Risk',
        clinicalNoteBody:
          'Serum nickel specimens are easily contaminated by standard stainless-steel needles, non-trace-element tubes, or skin/lab dust. Nickel-containing alloys in orthopedic/dental implants and occupational activities (electroplating, stainless-steel welding) can also elevate serum nickel. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 2.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (2.0–4.99 µg/L)',
          elevated_watch: 'Elevated Exposure / Implant Watch (5.0–9.99 µg/L)',
          high_alert: 'Marked Elevation Alert (≥ 10.0 µg/L)',
        } as Record<SerumNickelBand, string>,
        refSectionTitle:
          'Serum Nickel Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, serum nickel is typically low (many labs cite < 1.0–2.0 µg/L). Nickel-alloy implants, occupational electroplating/stainless-steel welding, and collection contamination are frequent causes of higher values. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Nickel (Ni) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          elevated_watch: 'Elevated Watch Tier',
          high_alert: 'Marked Elevation Alert',
        } as Record<SerumNickelBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for most unexposed adults without metal implants (< ~2.0 µg/L; some labs cite < 1.0 µg/L).',
          mild_watch:
            'Slightly above typical unexposed baseline (2.0–4.99 µg/L). Confirm trace-element-free collection (rule out needle/tube contamination) and note any metal implants or mild exposure.',
          elevated_watch:
            'Elevated tier (5.0–9.99 µg/L). Evaluate occupational exposure (electroplating, stainless-steel welding), nickel-alloy implant status, and confirm with repeat trace-element-free draw and medical review.',
          high_alert:
            'Markedly elevated (≥ 10.0 µg/L). Seek prompt medical evaluation combining implant and occupational exposure history and contamination verification. Do NOT self-chelate.',
        } as Record<SerumNickelBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Ni ≈ 58.69 g/mol)',
            desc: `Calculated from nickel atomic weight (${NI_ATOMIC_WEIGHT} g/mol): 1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL = 1000/${NI_ATOMIC_WEIGHT} ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L (≈ 17.04 nmol/L); 1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L = 0.005869 µg/dL.`,
          },
          {
            title: 'High Specimen Contamination Susceptibility',
            desc: 'Serum nickel concentrations are very low in unexposed people and easily falsely elevated by standard stainless-steel venipuncture needles, non-trace-element collection tubes, or environmental dust. Unexpected highs often warrant repeat trace-element-free collection.',
          },
          {
            title: 'Nickel-Alloy Implants & Occupational Exposure',
            desc: 'Orthopedic joint prostheses, dental alloys, and stents containing nickel can release trace ions over time. Occupational electroplating, stainless-steel welding, and alloy/battery manufacturing are also key exposure sources.',
          },
          {
            title: 'Medical Evaluation Required · Never Self-Chelate',
            desc: 'Elevated serum nickel must be assessed by a physician together with implant and occupational exposure history; never take unsupervised chelators or "detox" regimens. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Nickel Conversion Report',
        reportResultPrefix: 'Converted Serum Nickel (Ni)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Ni = ${NI_ATOMIC_WEIGHT} g/mol, 1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L (exact 1000/${NI_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. General population serum nickel is usually low; nickel-alloy implants, occupational exposure (electroplating/stainless-steel welding), and specimen contamination can elevate readings. If elevated, consult a physician with implant & occupational exposure history and do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum nickel unit.',
          empty_value: 'Please enter a serum nickel value.',
          invalid_value: 'Please enter a valid numeric serum nickel value.',
          non_positive_value: 'Serum nickel value must be greater than 0.',
          value_out_of_range: `Serum nickel must be between ${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L (${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL, ${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L).`,
        } as Record<SerumNickelErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・インプラント/職業曝露歴を含め受診評価を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。一般集団の血清ニッケルは低値であることが多い一方、ニッケル合金インプラントや職業曝露（電気めっき・ステンレス鋼溶接など）で上昇することがあり、検体自体も採取器具・環境由来の汚染を非常に受けやすい項目です。高値の場合はインプラント歴と職業曝露歴を合わせて医師の診察を受け、自己判断のキレート・排泄療法は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L（一般目安）',
          boundary_2_0ug_l: '2.0 µg/L（34.08 nmol/L）',
          watch_0_3ug_dl: '0.3 µg/dL（3.0 µg/L）',
          elevated_5_0ug_l: '5.0 µg/L（85.19 nmol/L）',
          high_170_39nmol: '170.39 nmol/L（10 µg/L）',
          high_25ug_l: '25 µg/L（著明高値）',
        } as Record<SerumNickelPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清ニッケル（Ni）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清ニッケル 入力単位',
        inputLabel: '血清ニッケル（Ni）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L · 1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL · 1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_NICKEL_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_NICKEL_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清ニッケル 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清ニッケル上昇への注意 — インプラント・職業曝露・検体汚染の確認と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '血清ニッケルが 5.0 µg/L 以上（特に 10.0 µg/L 以上 / 170.39 nmol/L 以上）の場合は、ニッケル合金インプラント（人工関節・歯科金属・ステント等）や職業曝露（電気めっき・ステンレス鋼溶接等）の有無と微量元素専用採血管での汚染除外再検を含め、医師の診察を受けてください。自己判断でのキレート剤・排泄療法は厳禁です。',
        clinicalNoteTitle:
          'ニッケル合金インプラント・職業曝露（めっき/溶接）・検体汚染リスク',
        clinicalNoteBody:
          '血清ニッケルは一般集団では非常に低濃度であるため、通常のステンレス採血針や非専用採血管・環境粉塵による偽高値が起こりやすい項目です。また、金属インプラントや電気めっき・ステンレス溶接などの職業曝露でも上昇します。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 2.0 µg/L）',
          mild_watch: '軽度上昇・汚染/経過確認域（2.0–4.99 µg/L）',
          elevated_watch: '曝露・インプラント確認域（5.0–9.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 10.0 µg/L）',
        } as Record<SerumNickelBand, string>,
        refSectionTitle:
          '血清ニッケルの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般成人では血清ニッケルは低値（多くの検査機関で約 1.0–2.0 µg/L 未満）に保たれます。ニッケル合金インプラント、電気めっき・ステンレス鋼溶接などの職業曝露、採血時の検体汚染が主な上昇要因です。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清ニッケル（Ni）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          elevated_watch: '曝露・経過確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumNickelBand, string>,
        rowNotes: {
          general_typical:
            '非曝露かつ金属インプラントのない一般成人でよくみられる水準（約 2.0 µg/L 未満、施設により < 1.0 µg/L 等）。',
          mild_watch:
            '一般背景をやや上回る区分（2.0–4.99 µg/L）。採血針や採血管による汚染の可能性と、金属インプラントや軽微な曝露歴を確認してください。',
          elevated_watch:
            '上昇確認区分（5.0–9.99 µg/L）。電気めっき・ステンレス溶接等の職業曝露やニッケル合金インプラントの状態を確認し、微量元素専用管での再検と医師相談を行ってください。',
          high_alert:
            '著明高値域（≥ 10.0 µg/L）。インプラント歴・職業曝露歴と検体汚染の有無を含め、速やかに医師の評価を受けてください。自己判断のキレート治療は厳禁です。',
        } as Record<SerumNickelBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'ニッケル原子量（Ni ≈ 58.69 g/mol）に基づく換算口径',
            desc: `ニッケル原子量 ${NI_ATOMIC_WEIGHT} g/mol より、1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL = 1000/${NI_ATOMIC_WEIGHT} ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L（≈ 17.04 nmol/L）、1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L = 0.005869 µg/dL です。`,
          },
          {
            title: '検体汚染（コンタミネーション）の影響を受けやすい',
            desc: '血清ニッケルは極めて低濃度のため、一般的なステンレス製採血針・非微量元素用採血管・皮膚や環境粉塵で容易に高値化します。予期せぬ高値は専用採血器具での再検確認が重要です。',
          },
          {
            title: 'ニッケル合金インプラント・職業曝露の影響',
            desc: '整形外科人工関節、歯科金属、血管ステントなどのニッケル含有インプラントや、電気めっき・ステンレス鋼溶接・電池/合金製造の職業曝露は血清ニッケル上昇の代表的要因です。',
          },
          {
            title: '曝露歴を含めた受診評価・自己キレート禁止・検査機関差',
            desc: '高値時はインプラント歴と職業曝露歴を医師に伝えて評価を受け、自己判断のキレート排泄は絶対に行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清ニッケル単位換算レポート',
        reportResultPrefix: '換算結果（血清ニッケル Ni）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Ni = ${NI_ATOMIC_WEIGHT} g/mol、1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L（厳密値 1000/${NI_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。一般集団の血清ニッケルは低値が多く、ニッケル合金インプラントや職業曝露（めっき/ステンレス溶接）、検体汚染で上昇し得ます。高値時はインプラント歴・職業曝露歴を含め受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清ニッケル単位です。',
          empty_value: '血清ニッケルの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L（${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL、${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L）です。`,
        } as Record<SerumNickelErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须结合植入物与职业暴露史就医评估 · 切勿自行排镍',
      disclaimerBody:
        '参考区间因实验室与人群而异。一般未暴露人群血清镍通常较低；体内含镍合金植入物（骨科人工关节、牙科修复体、心血管支架等）与职业接触（如电镀、不锈钢焊接等）可导致血清镍升高，且血清镍样本极易受常规不锈钢采血针、非专用采血管或环境粉尘污染而出现假性升高。若结果升高，须结合植入物与职业暴露史及时就医评估并排查采样污染，切勿自行服用排镍或螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_8ug_l: '0.8 µg/L（一般常见）',
        boundary_2_0ug_l: '2.0 µg/L（34.08 nmol/L）',
        watch_0_3ug_dl: '0.3 µg/dL（3.0 µg/L）',
        elevated_5_0ug_l: '5.0 µg/L（85.19 nmol/L）',
        high_170_39nmol: '170.39 nmol/L（10 µg/L）',
        high_25ug_l: '25 µg/L（显著升高）',
      } as Record<SerumNickelPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清镍三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清镍输入单位',
      inputLabel: '血清镍（Ni）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L · 1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL · 1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_NICKEL_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_NICKEL_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清镍参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清镍明显 / 显著升高提示 — 请结合植入物与职业暴露史就医评估、排查采样污染、切勿自行排镍',
      criticalWarningBody:
        '血清镍达到 ≥ 5.0 µg/L（尤其 ≥ 10.0 µg/L 或 ≥ 170.39 nmol/L）须引起重视，请结合镍合金植入物（关节假体、牙科金属、心脏支架等）状态、职业暴露史（电镀、不锈钢焊接、合金/电池生产等）以及是否使用微量元素专用采血管复核排除样本污染，及时就医由临床医生综合评估。严禁自行购买或使用螯合排镍药物。',
      clinicalNoteTitle:
        '镍合金植入物、职业接触（电镀/不锈钢焊接）与样本极易污染提示',
      clinicalNoteBody:
        '一般人群血清镍浓度很低，普通不锈钢针头、非微量元素专用管或皮肤/空气粉尘极易造成标本污染假性升高；此外，镍合金植入物释放及电镀、不锈钢焊接等职业接触也可使数值升高。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 2.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（2.0–4.99 µg/L）',
        elevated_watch: '职业 / 植入物重点关注区（5.0–9.99 µg/L）',
        high_alert: '显著升高警戒区间（≥ 10.0 µg/L）',
      } as Record<SerumNickelBand, string>,
      refSectionTitle:
        '血清镍常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无镍暴露且无金属植入物人群血清镍通常较低（许多临床实验室以约 < 1.0–2.0 µg/L 为常见参考上限）；镍合金植入物佩戴者及电镀、不锈钢焊接等职业接触人群数值可升高，且采样极易受污染干扰。下表仅为常见参考分层，不同实验室、人群与标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清镍（Ni）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        elevated_watch: '重点关注评估区',
        high_alert: '显著升高警戒区',
      } as Record<SerumNickelBand, string>,
      rowNotes: {
        general_typical:
          '一般无职业接触且无金属植入物人群常见背景范围（多低于约 2.0 µg/L，部分实验室标 < 1.0 µg/L）。',
        mild_watch:
          '高于一般背景（2.0–4.99 µg/L）。须核查采样是否采用微量元素专用管以排除不锈钢针头/环境污染，并留意金属植入物或轻微接触史。',
        elevated_watch:
          '升高关注区间（5.0–9.99 µg/L）。应排查电镀、不锈钢焊接等职业暴露或镍合金植入物磨损/释放，建议用专用无污染采血管复查并就医评估。',
        high_alert:
          '显著升高区间（≥ 10.0 µg/L）。须结合植入物与职业暴露史并核实样本是否受污染，及时就医评估，切勿自行排镍。',
      } as Record<SerumNickelBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于镍原子量（Ni ≈ 58.69 g/mol）的换算口径',
          desc: `按镍原子量 ${NI_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = ${SERUM_NICKEL_UG_DL_PER_UG_L} µg/dL = 1000/${NI_ATOMIC_WEIGHT} ≈ ${SERUM_NICKEL_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 17.04 nmol/L），1 µg/dL = ${SERUM_NICKEL_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_NICKEL_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_NICKEL_UG_L_PER_NMOL} µg/L = 0.005869 µg/dL。`,
        },
        {
          title: '样本极易受不锈钢器具与环境污染',
          desc: '正常人血清镍含量极低，普通不锈钢采血针、非微量元素专用采血管或皮肤/实验室粉尘均可导致假性升高。意外升高时往往需要用防污染专用管复采核实。',
        },
        {
          title: '镍合金植入物与职业接触（电镀 / 不锈钢焊接）',
          desc: '骨科人工关节、牙科合金或血管支架等含镍植入物随时间可能释放微量镍离子；电镀作业、不锈钢焊接及镍合金/电池加工也是重要职业暴露来源。',
        },
        {
          title: '升高须结合暴露史就医评估 · 切勿自行排镍',
          desc: '发现血清镍升高须携带植入物与职业暴露史就医由医生评估，切勿自行服用螯合排镍药物或保健偏方。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清镍单位换算报告',
      reportResultPrefix: '血清镍换算结果（Ni）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：镍原子量 Ni ≈ ${NI_ATOMIC_WEIGHT} g/mol，1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L（精确值 1000/${NI_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。一般人群血清镍通常较低；镍合金植入物、电镀/不锈钢焊接等职业接触及样本污染均可升高数值。升高须结合植入物与职业暴露史就医评估、切勿自行排镍。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清镍单位。',
        empty_value: '请输入血清镍数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清镍数值必须大于 0。',
        value_out_of_range: `请输入有效血清镍范围：${MIN_SERUM_NICKEL_UG_L}–${MAX_SERUM_NICKEL_UG_L} µg/L（${MIN_SERUM_NICKEL_UG_DL}–${MAX_SERUM_NICKEL_UG_DL} µg/dL，${MIN_SERUM_NICKEL_NMOL_L}–${MAX_SERUM_NICKEL_NMOL_L} nmol/L）。`,
      } as Record<SerumNickelErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumNickelUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumNickel(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumNickelPreset) => {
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
                {SERUM_NICKEL_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-nickel-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-nickel-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_NICKEL_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                {data.isElevatedWatchOrAbove && (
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
                  {SERUM_NICKEL_REFERENCE_RANGES.map(row => {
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
