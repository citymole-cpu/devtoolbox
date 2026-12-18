import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SERUM_THALLIUM_NMOL_L,
  MAX_SERUM_THALLIUM_UG_DL,
  MAX_SERUM_THALLIUM_UG_L,
  MIN_SERUM_THALLIUM_NMOL_L,
  MIN_SERUM_THALLIUM_UG_DL,
  MIN_SERUM_THALLIUM_UG_L,
  SERUM_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
  SERUM_THALLIUM_GENERAL_MAX_UG_L,
  SERUM_THALLIUM_HIGH_MIN_UG_L,
  SERUM_THALLIUM_NMOL_PER_UG_DL,
  SERUM_THALLIUM_NMOL_PER_UG_L,
  SERUM_THALLIUM_REFERENCE_RANGES,
  SERUM_THALLIUM_UG_DL_PER_NMOL,
  SERUM_THALLIUM_UG_DL_PER_UG_L,
  SERUM_THALLIUM_UG_L_PER_NMOL,
  SERUM_THALLIUM_UG_L_PER_UG_DL,
  TL_ATOMIC_WEIGHT,
  convertSerumThallium,
  parseAndCalculateSerumThallium,
  type SerumThalliumBand,
  type SerumThalliumErrorCode,
  type SerumThalliumUnit,
} from '../../lib/serumThalliumConverter'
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

interface SerumThalliumPreset {
  id:
    | 'typical_0_2ug_l'
    | 'boundary_1ug_l'
    | 'watch_0_5ug_dl'
    | 'occ_10ug_l'
    | 'high_97_86nmol'
    | 'high_100ug_l'
  unit: SerumThalliumUnit
  value: string
}

const PRESETS: readonly SerumThalliumPreset[] = [
  { id: 'typical_0_2ug_l', unit: 'ug_l', value: '0.2' },
  { id: 'boundary_1ug_l', unit: 'ug_l', value: '1' },
  { id: 'watch_0_5ug_dl', unit: 'ug_dl', value: '0.5' },
  { id: 'occ_10ug_l', unit: 'ug_l', value: '10' },
  { id: 'high_97_86nmol', unit: 'nmol_l', value: '97.86' },
  { id: 'high_100ug_l', unit: 'ug_l', value: '100' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumThalliumBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  exposure_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: SerumThalliumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 100

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_THALLIUM_UG_L,
    max: SERUM_THALLIUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_THALLIUM_GENERAL_MAX_UG_L,
    max: SERUM_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'exposure_watch',
    min: SERUM_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
    max: SERUM_THALLIUM_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '5.00 – 19.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_THALLIUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 20.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.01' },
  { pct: 26, label: '1' },
  { pct: 50, label: '5' },
  { pct: 76, label: '20' },
  { pct: 100, label: '100+' },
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

const SERUM_THALLIUM_UNIT_OPTIONS: readonly {
  id: SerumThalliumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumThalliumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumThalliumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumThalliumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumThallium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Seek Immediate Care If Elevated · Never Self-Treat',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum thallium (Tl) is normally extremely low; thallium is a highly toxic heavy metal, and occupational exposure (electronics, optical glass, specialty alloys) or accidental ingestion/poisoning can sharply elevate blood/serum thallium. If elevated, seek immediate medical attention to investigate poisoning or occupational exposure together with exposure history—NEVER attempt self-chelation or unsupervised thallium removal.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_2ug_l: '0.2 µg/L (General Ref)',
          boundary_1ug_l: '1 µg/L (4.89 nmol/L)',
          watch_0_5ug_dl: '0.5 µg/dL (5 µg/L)',
          occ_10ug_l: '10 µg/L (Exposure Watch)',
          high_97_86nmol: '97.86 nmol/L (20 µg/L)',
          high_100ug_l: '100 µg/L (High Alert)',
        } as Record<SerumThalliumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Thallium (Tl) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Thallium Input Unit',
        inputLabel: 'Serum Thallium (Tl) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L · 1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_THALLIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_THALLIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Thallium Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Thallium Alert — Seek Immediate Medical Attention & Investigate Poisoning / Occupational Exposure',
        criticalWarningBody:
          'Serum thallium ≥ 5 µg/L (and especially ≥ 20 µg/L / ≥ 97.86 nmol/L) requires urgent medical evaluation to investigate accidental ingestion, poisoning, or occupational exposure (electronics, optical glass, alloys). Interpret together with exposure history and clinical findings. NEVER attempt unsupervised chelation or self-administered thallium removal.',
        clinicalNoteTitle:
          'Normally Extremely Low · Highly Toxic Element · Evaluate With Exposure History',
        clinicalNoteBody:
          'Serum thallium is typically extremely low in unexposed individuals. Thallium is highly toxic and rapidly distributes into tissues, so blood/serum thallium is best evaluated together with exposure history, symptoms, and (when ordered) urinary thallium. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (1–4.99 µg/L)',
          exposure_watch: 'Exposure / Toxicity Watch (5–19.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 20 µg/L)',
        } as Record<SerumThalliumBand, string>,
        refSectionTitle:
          'Serum Thallium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, serum thallium is normally extremely low (most unexposed adults < 0.5–1 µg/L). Occupational exposure (electronics, optical glass, alloys) or accidental ingestion/poisoning can elevate blood/serum thallium sharply. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Thallium (Tl) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Toxicology Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          exposure_watch: 'Exposure Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<SerumThalliumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed individuals (< ~1 µg/L; varies by lab assay and population).',
          mild_watch:
            'Slightly above typical unexposed background (1–4.99 µg/L). Review environmental or low-level occupational contact and specimen contamination, and confirm with repeat testing and exposure history.',
          exposure_watch:
            'Elevated exposure watch range (5–19.99 µg/L). Promptly seek medical evaluation and investigate occupational exposure (electronics, optical glass, alloys) or accidental exposure alongside exposure history.',
          high_alert:
            'Markedly elevated / high toxicity alert (≥ 20 µg/L). Seek immediate medical care and urgently investigate thallium poisoning or severe occupational exposure (acute poisoning often exceeds 50–100 µg/L). Evaluate with exposure history; never self-chelate.',
        } as Record<SerumThalliumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Tl ≈ 204.38 g/mol)',
            desc: `Calculated from thallium atomic weight (${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 4.89 nmol/L); 1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L = ${SERUM_THALLIUM_UG_DL_PER_NMOL} µg/dL.`,
          },
          {
            title: 'Normally Extremely Low & High Toxicity Risk',
            desc: 'Thallium is a highly toxic heavy metal and is normally present only at trace levels in serum. Accidental ingestion or poisoning can cause severe gastrointestinal, neurological, and dermatologic (alopecia) injury.',
          },
          {
            title:
              'Occupational Exposure (Electronics, Optical Glass, Alloys)',
            desc: 'Occupational thallium exposure may occur in electronics/semiconductor components, infrared optical glass manufacturing, low-temperature specialty alloys, and smelting/refining.',
          },
          {
            title:
              'Seek Immediate Care, Assess Exposure History & Never Self-Treat',
            desc: 'If serum thallium is elevated, seek immediate medical attention to investigate poisoning or occupational exposure, evaluate alongside full exposure history, and NEVER attempt self-chelation. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Thallium Conversion Report',
        reportResultPrefix: 'Converted Serum Thallium (Tl)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Tl = ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L (exact 1000/${TL_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum thallium is normally extremely low; thallium is highly toxic and occupational exposure (electronics, optical glass, alloys) or accidental ingestion/poisoning can elevate blood/serum thallium. If elevated, seek immediate medical care to investigate poisoning/occupational exposure with exposure history—do NOT self-treat or self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum thallium unit.',
          empty_value: 'Please enter a serum thallium value.',
          invalid_value: 'Please enter a valid numeric serum thallium value.',
          non_positive_value: 'Serum thallium value must be greater than 0.',
          value_out_of_range: `Serum thallium must be between ${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L (${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL, ${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L).`,
        } as Record<SerumThalliumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・上昇時は直ちに受診を・自己排泄厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清タリウム（Tl）は通常極めて低値ですが、タリウムは劇毒元素であり、職業曝露（電子部品、光学ガラス、合金など）や誤飲・中毒により血中・血清タリウムが上昇します。上昇時は直ちに受診して中毒・職業曝露を確認し、曝露歴と併せて専門評価を受けてください。自己判断の排泄・キレート処置は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_2ug_l: '0.2 µg/L（一般目安）',
          boundary_1ug_l: '1 µg/L（4.89 nmol/L）',
          watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
          occ_10ug_l: '10 µg/L（曝露確認域）',
          high_97_86nmol: '97.86 nmol/L（20 µg/L）',
          high_100ug_l: '100 µg/L（著明高値）',
        } as Record<SerumThalliumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清タリウム（Tl）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清タリウム 入力単位',
        inputLabel: '血清タリウム（Tl）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L · 1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_THALLIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_THALLIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清タリウム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清タリウム上昇警戒 — 直ちに受診し中毒・職業曝露を確認（自己排泄・自己キレート厳禁）',
        criticalWarningBody:
          '血清タリウムが 5 µg/L 以上（特に 20 µg/L 以上 / 97.86 nmol/L 以上）の場合は、誤飲・中毒または電子部品・光学ガラス・合金などの職業曝露を早急に確認するため直ちに受診し、曝露歴を添えて専門評価を受けてください。自己判断の排泄薬・キレート剤使用は厳禁です。',
        clinicalNoteTitle:
          '通常は極めて低値・劇毒元素 · 曝露歴と臨床所見を併せて評価',
        clinicalNoteBody:
          '非曝露者の血清タリウムは通常極めて低値です。タリウムは強い毒性を持ち組織へ速やかに分布するため、血中・血清タリウムは曝露歴や臨床症状（必要に応じて尿中タリウムも併用）と併せて評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1 µg/L）',
          mild_watch: '軽度上昇・経過確認域（1–4.99 µg/L）',
          exposure_watch: '曝露・中毒確認域（5–19.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 20 µg/L）',
        } as Record<SerumThalliumBand, string>,
        refSectionTitle:
          '血清タリウムの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では血清タリウムは通常極めて低値（多くは < 0.5–1 µg/L 前後）です。電子・光学ガラス・合金などの職業曝露や誤飲・中毒で血中・血清タリウムが上昇します。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清タリウム（Tl）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・中毒学上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          exposure_watch: '曝露・中毒確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumThalliumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般集団でよくみられる背景水準（約 1 µg/L 未満、検査法・集団により変動）。',
          mild_watch:
            '一般上限目安をやや上回る区分（1–4.99 µg/L）。環境・軽微な職業曝露や採血コンタミネーションを確認し、曝露歴と再検で評価してください。',
          exposure_watch:
            '曝露・中毒の精密確認を要する水準（5–19.99 µg/L）。速やかに受診し、電子・光学ガラス・合金などの職業曝露や誤飲の可能性を曝露歴と併せて確認してください。',
          high_alert:
            '著明高値・中毒警戒域（≥ 20 µg/L）。直ちに医療機関を受診し、タリウム中毒や重度職業曝露を緊急確認してください（急性中毒では 50–100 µg/L 超となることも多い）。自己排泄・自己キレートは厳禁です。',
        } as Record<SerumThalliumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'タリウム原子量（Tl ≈ 204.38 g/mol）に基づく換算口径',
            desc: `タリウム原子量 ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 4.89 nmol/L）、1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L = ${SERUM_THALLIUM_UG_DL_PER_NMOL} µg/dL です。`,
          },
          {
            title: '通常は極めて低値・劇毒元素の中毒リスク',
            desc: '血清タリウムは非曝露者では極めて低値です。タリウムは劇毒重金属であり、誤飲や中毒で消化器症状・末梢神経障害・脱毛などの重篤な障害を引き起こします。',
          },
          {
            title: '職業曝露（電子・光学ガラス・合金）',
            desc: '電子部品・半導体材料、赤外光学ガラス製造、特殊低融点合金や精錬工程などで職業曝露が生じ得ます。',
          },
          {
            title: '直ちに受診・曝露歴の併用評価・自己排泄厳禁',
            desc: '高値時は直ちに受診して中毒や職業曝露を確認し、曝露歴を踏まえて医師の評価を受けてください。自己判断の排泄処置は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清タリウム単位換算レポート',
        reportResultPrefix: '換算結果（血清タリウム Tl）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Tl = ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L（厳密値 1000/${TL_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清タリウムは通常極めて低値であり、タリウムは劇毒元素のため電子・光学ガラス・合金等の職業曝露や誤飲・中毒で上昇します。上昇時は直ちに受診し、曝露歴を添えて中毒/職業曝露を確認し、自己排泄は絶対に行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清タリウム単位です。',
          empty_value: '血清タリウムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L（${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL、${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L）です。`,
        } as Record<SerumThalliumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须立即就医并排查中毒/职业暴露 · 切勿自行排铊',
      disclaimerBody:
        '参考区间因实验室与人群而异。血清铊（Tl）一般极低，铊为剧毒元素，职业接触（电子、光学玻璃、合金等）或误服/中毒均可使血铊升高。若血清铊升高须立即就医并排查中毒/职业暴露、结合暴露史由专业医生评估处置，切勿自行购买或服用排铊/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_2ug_l: '0.2 µg/L（一般常见）',
        boundary_1ug_l: '1 µg/L（4.89 nmol/L）',
        watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
        occ_10ug_l: '10 µg/L（暴露关注区）',
        high_97_86nmol: '97.86 nmol/L（20 µg/L）',
        high_100ug_l: '100 µg/L（显著升高）',
      } as Record<SerumThalliumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铊三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清铊输入单位',
      inputLabel: '血清铊（Tl）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L · 1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_THALLIUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_THALLIUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清铊参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清铊明显 / 显著升高警戒 — 请立即就医并排查中毒/职业暴露 · 切勿自行排铊',
      criticalWarningBody:
        '血清铊达到 ≥ 5 µg/L（尤其 ≥ 20 µg/L 或 ≥ 97.86 nmol/L）须高度警惕，请立即就医并紧急排查误服/中毒及职业暴露源（如电子器件、光学玻璃、特种合金冶炼等），并结合完整暴露史与临床表现进行专业评估与规范救治。严禁自行购买或使用排铊/螯合药物。',
      clinicalNoteTitle:
        '血清铊一般极低 · 铊为剧毒元素 · 须结合暴露史与临床综合评估',
      clinicalNoteBody:
        '无暴露一般人群的血清铊通常极低。铊（Tl）属高毒重金属且易迅速向组织分布，判读血铊/血清铊时须结合完整暴露史、临床表现（必要时同步评估尿铊）。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（1–4.99 µg/L）',
        exposure_watch: '暴露 / 中毒关注区（5–19.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 20 µg/L）',
      } as Record<SerumThalliumBand, string>,
      refSectionTitle:
        '血清铊常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '无职业接触的一般人群血清铊一般极低（多数实验室常见参考上限约 0.5–1 µg/L 以内）。铊为剧毒元素，职业接触（电子、光学玻璃、合金）或误服/中毒均可使血铊升高。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清铊（Tl）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与毒理提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        exposure_watch: '暴露/中毒关注区',
        high_alert: '显著升高警戒区',
      } as Record<SerumThalliumBand, string>,
      rowNotes: {
        general_typical:
          '无职业接触一般人群常见背景范围（血清铊一般极低，多低于约 1 µg/L，随检测方法与人群波动）。',
        mild_watch:
          '略高于一般背景上限（1–4.99 µg/L）。建议排查环境或低水平职业接触以及采样污染，结合暴露史复核；若有可疑接触史请及时就医。',
        exposure_watch:
          '进入暴露/中毒重点关注区间（5–19.99 µg/L）。须立即就医并排查电子、光学玻璃、合金等职业暴露或误服/中毒风险，结合暴露史专业评估。',
        high_alert:
          '显著升高高警戒区（≥ 20 µg/L）。高度警惕铊中毒或重度职业暴露（急性铊中毒血铊常超过 50–100 µg/L），须立即就医规范救治，结合暴露史排查毒源，切勿自行排铊。',
      } as Record<SerumThalliumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铊原子量（Tl ≈ 204.38 g/mol）的换算口径',
          desc: `按铊原子量 ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 4.89 nmol/L），1 µg/dL = ${SERUM_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_THALLIUM_UG_L_PER_NMOL} µg/L = ${SERUM_THALLIUM_UG_DL_PER_NMOL} µg/dL。`,
        },
        {
          title: '血清铊一般极低与剧毒风险',
          desc: '无暴露人群血清铊一般极低；铊为剧毒重金属，误服或中毒可导致消化道症状、周围神经痛及脱发等严重损害，升高须高度警惕。',
        },
        {
          title: '职业接触来源（电子、光学玻璃、合金）',
          desc: '电子元器件、红外光学玻璃制造、特种低熔点合金及冶炼岗位可能存在铊职业接触风险，须做好防护并定期开展生物监测。',
        },
        {
          title: '升高须立即就医 · 结合暴露史评估 · 切勿自行排铊',
          desc: '发现血清铊升高须立即就医并排查中毒或职业暴露，结合暴露史由专业医生评估处置，切勿自行排铊或擅自使用螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清铊单位换算报告',
      reportResultPrefix: '血清铊换算结果（Tl）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铊原子量 Tl ≈ ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L（精确值 1000/${TL_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清铊一般极低，铊为剧毒元素，职业接触（电子、光学玻璃、合金）或误服/中毒均可使血铊升高；升高须立即就医并排查中毒/职业暴露、结合暴露史评估、切勿自行排铊。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铊单位。',
        empty_value: '请输入血清铊数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铊数值必须大于 0。',
        value_out_of_range: `请输入有效血清铊范围：${MIN_SERUM_THALLIUM_UG_L}–${MAX_SERUM_THALLIUM_UG_L} µg/L（${MIN_SERUM_THALLIUM_UG_DL}–${MAX_SERUM_THALLIUM_UG_DL} µg/dL，${MIN_SERUM_THALLIUM_NMOL_L}–${MAX_SERUM_THALLIUM_NMOL_L} nmol/L）。`,
      } as Record<SerumThalliumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumThalliumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumThallium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumThalliumPreset) => {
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
                {SERUM_THALLIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-thallium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-thallium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_THALLIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                {data.isExposureWatchOrAbove && (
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
                  {SERUM_THALLIUM_REFERENCE_RANGES.map(row => {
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
