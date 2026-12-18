import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_URINE_THALLIUM_NMOL_L,
  MAX_URINE_THALLIUM_UG_DL,
  MAX_URINE_THALLIUM_UG_L,
  MIN_URINE_THALLIUM_NMOL_L,
  MIN_URINE_THALLIUM_UG_DL,
  MIN_URINE_THALLIUM_UG_L,
  TL_ATOMIC_WEIGHT,
  URINE_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
  URINE_THALLIUM_GENERAL_MAX_UG_L,
  URINE_THALLIUM_HIGH_MIN_UG_L,
  URINE_THALLIUM_NMOL_PER_UG_DL,
  URINE_THALLIUM_NMOL_PER_UG_L,
  URINE_THALLIUM_REFERENCE_RANGES,
  URINE_THALLIUM_UG_DL_PER_NMOL,
  URINE_THALLIUM_UG_DL_PER_UG_L,
  URINE_THALLIUM_UG_L_PER_NMOL,
  URINE_THALLIUM_UG_L_PER_UG_DL,
  convertUrineThallium,
  parseAndCalculateUrineThallium,
  type UrineThalliumBand,
  type UrineThalliumErrorCode,
  type UrineThalliumUnit,
} from '../../lib/urineThalliumConverter'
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

interface UrineThalliumPreset {
  id:
    | 'typical_0_3ug_l'
    | 'boundary_1ug_l'
    | 'watch_0_5ug_dl'
    | 'occ_20ug_l'
    | 'high_244_65nmol'
    | 'high_200ug_l'
  unit: UrineThalliumUnit
  value: string
}

const PRESETS: readonly UrineThalliumPreset[] = [
  { id: 'typical_0_3ug_l', unit: 'ug_l', value: '0.3' },
  { id: 'boundary_1ug_l', unit: 'ug_l', value: '1' },
  { id: 'watch_0_5ug_dl', unit: 'ug_dl', value: '0.5' },
  { id: 'occ_20ug_l', unit: 'ug_l', value: '20' },
  { id: 'high_244_65nmol', unit: 'nmol_l', value: '244.65' },
  { id: 'high_200ug_l', unit: 'ug_l', value: '200' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineThalliumBand, string> = {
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
  band: UrineThalliumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 200

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_URINE_THALLIUM_UG_L,
    max: URINE_THALLIUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: URINE_THALLIUM_GENERAL_MAX_UG_L,
    max: URINE_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'exposure_watch',
    min: URINE_THALLIUM_EXPOSURE_WATCH_MIN_UG_L,
    max: URINE_THALLIUM_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '5.00 – 49.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_THALLIUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 50.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.01' },
  { pct: 26, label: '1' },
  { pct: 50, label: '5' },
  { pct: 76, label: '50' },
  { pct: 100, label: '200+' },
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

const URINE_THALLIUM_UNIT_OPTIONS: readonly {
  id: UrineThalliumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: UrineThalliumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineThalliumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineThalliumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineThallium({ value, unit }),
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
          'Reference intervals vary by laboratory and population. Thallium (Tl) is a highly toxic heavy metal: both occupational exposure (electronics, optical glass, specialty alloys) and accidental ingestion or poisoning can sharply elevate urinary thallium, making urine Tl a key biomarker for thallium toxicity monitoring. Evaluate spot urine results alongside urine creatinine correction (µg/g Cr) and exposure history. If elevated, seek immediate medical attention to investigate poisoning or occupational exposure—NEVER attempt self-chelation or unsupervised thallium removal.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_3ug_l: '0.3 µg/L (General Ref)',
          boundary_1ug_l: '1 µg/L (4.89 nmol/L)',
          watch_0_5ug_dl: '0.5 µg/dL (5 µg/L)',
          occ_20ug_l: '20 µg/L (Exposure Watch)',
          high_244_65nmol: '244.65 nmol/L (50 µg/L)',
          high_200ug_l: '200 µg/L (High Alert)',
        } as Record<UrineThalliumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Thallium (Tl) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Urinary Thallium Input Unit',
        inputLabel: 'Urinary Thallium (Tl) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L · 1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_THALLIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_THALLIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Thallium Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Thallium Alert — Seek Immediate Medical Attention & Investigate Poisoning / Occupational Exposure',
        criticalWarningBody:
          'Urinary thallium ≥ 5 µg/L (and especially ≥ 50 µg/L / ≥ 244.64 nmol/L) requires urgent medical evaluation to investigate accidental ingestion, poisoning, or occupational exposure (electronics, optical glass, alloys). Interpret together with urine creatinine correction (µg/g Cr) and exposure history. NEVER attempt unsupervised chelation or self-administered thallium removal.',
        clinicalNoteTitle:
          'Highly Toxic Element · Key Biomarker for Poisoning Monitoring · Creatinine Correction Required',
        clinicalNoteBody:
          'Thallium is highly toxic and excreted primarily in urine and feces, making urinary thallium an essential indicator for monitoring poisoning and occupational exposure (electronics, optical glass, alloys). Because spot urine µg/L varies with hydration, interpret alongside urine creatinine correction (µg/g Cr) and exposure history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (1–4.99 µg/L)',
          exposure_watch: 'Exposure / Toxicity Watch (5–49.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 50 µg/L)',
        } as Record<UrineThalliumBand, string>,
        refSectionTitle:
          'Urinary Thallium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, urinary thallium is typically very low (commonly < 0.5–1 µg/L). Occupational exposure (electronics, optical glass, alloys) or accidental ingestion/poisoning can elevate urinary thallium sharply. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Urinary Thallium (Tl) Reference Tier Table',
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
        } as Record<UrineThalliumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed individuals (< ~1 µg/L; varies by lab assay and hydration).',
          mild_watch:
            'Slightly above typical unexposed background (1–4.99 µg/L). Review environmental or low-level occupational contact and confirm with urine creatinine correction (µg/g Cr) and repeat testing.',
          exposure_watch:
            'Elevated exposure watch range (5–49.99 µg/L). Promptly seek medical evaluation and check occupational exposure (electronics, optical glass, alloys) or accidental exposure alongside creatinine correction and exposure history.',
          high_alert:
            'Markedly elevated / high toxicity alert (≥ 50 µg/L). Seek immediate medical care and urgently investigate thallium poisoning or severe occupational exposure (acute poisoning often exceeds 100–200 µg/L). Pair with creatinine correction & exposure history; never self-chelate.',
        } as Record<UrineThalliumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Tl ≈ 204.38 g/mol)',
            desc: `Calculated from thallium atomic weight (${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 4.89 nmol/L); 1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L = ${URINE_THALLIUM_UG_DL_PER_NMOL} µg/dL.`,
          },
          {
            title:
              'Highly Toxic Element & Poisoning Monitoring (Urine Tl)',
            desc: 'Thallium is a highly toxic heavy metal. Accidental ingestion or poisoning can cause severe gastrointestinal, neurological, and dermatologic (alopecia) injury, and urinary thallium is a primary biomarker for diagnosis and treatment monitoring.',
          },
          {
            title:
              'Occupational Exposure (Electronics, Optical Glass, Alloys)',
            desc: 'Occupational thallium exposure may occur in electronics/semiconductor components, infrared optical glass manufacturing, low-temperature specialty alloys, and smelting/refining.',
          },
          {
            title:
              'Seek Immediate Care, Creatinine Correction & Never Self-Treat',
            desc: 'If urinary thallium is elevated, seek immediate medical attention to rule out poisoning or occupational exposure, evaluate alongside urine creatinine correction (µg/g Cr) and exposure history, and NEVER attempt self-chelation. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Thallium Conversion Report',
        reportResultPrefix: 'Converted Urinary Thallium (Tl)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Tl = ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L (exact 1000/${TL_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Thallium is highly toxic; occupational exposure (electronics, optical glass, alloys) or accidental ingestion/poisoning can sharply elevate urinary thallium. If elevated, seek immediate medical care to investigate poisoning/occupational exposure with urine creatinine correction and exposure history—do NOT self-treat or self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary thallium unit.',
          empty_value: 'Please enter a urinary thallium value.',
          invalid_value: 'Please enter a valid numeric urinary thallium value.',
          non_positive_value: 'Urinary thallium value must be greater than 0.',
          value_out_of_range: `Urinary thallium must be between ${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L (${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL, ${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L).`,
        } as Record<UrineThalliumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・上昇時は直ちに受診を・自己排泄厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。タリウム（Tl）は劇毒元素であり、職業曝露（電子部品、光学ガラス、合金など）や誤飲・中毒により尿中タリウムが著明に上昇するため、タリウム中毒モニタリングの重要指標です。随時尿は尿中クレアチニン補正（µg/g Cr）と曝露歴を併せて評価し、上昇時は直ちに受診して中毒・職業曝露を確認してください。自己判断の排泄・キレート処置は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_3ug_l: '0.3 µg/L（一般目安）',
          boundary_1ug_l: '1 µg/L（4.89 nmol/L）',
          watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
          occ_20ug_l: '20 µg/L（曝露確認域）',
          high_244_65nmol: '244.65 nmol/L（50 µg/L）',
          high_200ug_l: '200 µg/L（著明高値）',
        } as Record<UrineThalliumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '尿中タリウム（Tl）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '尿中タリウム 入力単位',
        inputLabel: '尿中タリウム（Tl）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L · 1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_THALLIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_THALLIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中タリウム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中タリウム上昇警戒 — 直ちに受診し中毒・職業曝露を確認（自己排泄・自己キレート厳禁）',
        criticalWarningBody:
          '尿中タリウムが 5 µg/L 以上（特に 50 µg/L 以上 / 244.64 nmol/L 以上）の場合は、誤飲・中毒または電子部品・光学ガラス・合金などの職業曝露を早急に確認するため直ちに受診し、尿中クレアチニン補正（µg/g Cr）と曝露歴を添えて専門評価を受けてください。自己判断の排泄薬・キレート剤使用は厳禁です。',
        clinicalNoteTitle:
          '劇毒元素・中毒モニタリングの重要指標 · クレアチニン補正と曝露歴の併用評価',
        clinicalNoteBody:
          'タリウムは強い毒性を有し、職業曝露（電子、光学ガラス、合金）や誤飲・中毒により尿中タリウムが大きく上昇します。随時尿 µg/L は尿濃縮の影響を受けるため、尿中クレアチニン補正（µg/g Cr）および曝露歴と併せて評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1 µg/L）',
          mild_watch: '軽度上昇・経過確認域（1–4.99 µg/L）',
          exposure_watch: '曝露・中毒確認域（5–49.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 50 µg/L）',
        } as Record<UrineThalliumBand, string>,
        refSectionTitle:
          '尿中タリウムの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では尿中タリウムは通常極めて低値（多くは < 0.5–1 µg/L 前後）です。電子・光学ガラス・合金などの職業曝露や誤飲・中毒で著明に上昇します。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '尿中タリウム（Tl）参考区分対照表',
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
        } as Record<UrineThalliumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般集団でよくみられる背景水準（約 1 µg/L 未満、検査法・尿濃縮により変動）。',
          mild_watch:
            '一般上限目安をやや上回る区分（1–4.99 µg/L）。環境・軽微な職業曝露や尿濃縮を確認し、尿中クレアチニン補正（µg/g Cr）と再検で評価してください。',
          exposure_watch:
            '曝露・中毒の精密確認を要する水準（5–49.99 µg/L）。速やかに受診し、電子・光学ガラス・合金などの職業曝露や誤飲の可能性をクレアチニン補正・曝露歴と併せて確認してください。',
          high_alert:
            '著明高値・中毒警戒域（≥ 50 µg/L）。直ちに医療機関を受診し、タリウム中毒や重度職業曝露を緊急確認してください（急性中毒では 100–200 µg/L 超となることも多い）。自己排泄・自己キレートは厳禁です。',
        } as Record<UrineThalliumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'タリウム原子量（Tl ≈ 204.38 g/mol）に基づく換算口径',
            desc: `タリウム原子量 ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 4.89 nmol/L）、1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L = ${URINE_THALLIUM_UG_DL_PER_NMOL} µg/dL です。`,
          },
          {
            title: '劇毒元素・タリウム中毒モニタリングの重要指標',
            desc: 'タリウムは極めて毒性の高い重金属であり、誤飲や中毒で消化器症状・末梢神経障害・脱毛などを引き起こします。尿中タリウムは診断および治療経過観察の重要指標です。',
          },
          {
            title: '職業曝露（電子・光学ガラス・合金）',
            desc: '電子部品・半導体材料、赤外光学ガラス製造、特殊低融点合金や精錬工程などで職業曝露が生じ得ます。',
          },
          {
            title: '直ちに受診・クレアチニン補正併用・自己排泄厳禁',
            desc: '高値時は直ちに受診して中毒や職業曝露を確認し、尿中クレアチニン補正（µg/g Cr）と曝露歴を踏まえて評価を受けてください。自己判断の排泄処置は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中タリウム単位換算レポート',
        reportResultPrefix: '換算結果（尿中タリウム Tl）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Tl = ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L（厳密値 1000/${TL_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。タリウムは劇毒元素であり、電子・光学ガラス・合金等の職業曝露や誤飲・中毒で尿中タリウムが著明に上昇します。上昇時は直ちに受診し、クレアチニン補正と曝露歴を添えて中毒/職業曝露を確認し、自己排泄は絶対に行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中タリウム単位です。',
          empty_value: '尿中タリウムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L（${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL、${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L）です。`,
        } as Record<UrineThalliumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须立即就医并排查中毒/职业暴露 · 切勿自行排铊',
      disclaimerBody:
        '参考区间因实验室与人群而异。铊（Tl）为剧毒元素，职业接触（电子、光学玻璃、合金等）或误服/中毒均可使尿铊显著升高，尿铊是铊中毒监测的重要指标。单次随机尿建议结合尿肌酐校正（µg/g Cr）与暴露史综合评估；若尿铊升高须立即就医并排查中毒/职业暴露，切勿自行购买或服用排铊/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_3ug_l: '0.3 µg/L（一般常见）',
        boundary_1ug_l: '1 µg/L（4.89 nmol/L）',
        watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
        occ_20ug_l: '20 µg/L（暴露关注区）',
        high_244_65nmol: '244.65 nmol/L（50 µg/L）',
        high_200ug_l: '200 µg/L（显著升高）',
      } as Record<UrineThalliumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿铊三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '尿铊输入单位',
      inputLabel: '尿铊（Tl）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L · 1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_THALLIUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${URINE_THALLIUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿铊参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿铊明显 / 显著升高警戒 — 请立即就医并排查中毒/职业暴露 · 切勿自行排铊',
      criticalWarningBody:
        '尿铊达到 ≥ 5 µg/L（尤其 ≥ 50 µg/L 或 ≥ 244.64 nmol/L）须高度警惕，请立即就医并紧急排查误服/中毒及职业暴露源（如电子器件、光学玻璃、特种合金冶炼等），并结合同期尿肌酐校正（µg/g Cr）及完整暴露史进行专业评估与规范救治。严禁自行购买或使用排铊/螯合药物。',
      clinicalNoteTitle:
        '铊为剧毒元素 · 尿铊是铊中毒监测重要指标 · 须结合尿肌酐校正与暴露史评估',
      clinicalNoteBody:
        '铊（Tl）属高毒重金属，职业接触（电子、光学玻璃、合金）或误服/中毒均可导致尿铊显著升高；随机尿 µg/L 亦受尿液浓缩影响，判读时须结合尿肌酐校正（µg/g Cr）及暴露史。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（1–4.99 µg/L）',
        exposure_watch: '暴露 / 中毒关注区（5–49.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 50 µg/L）',
      } as Record<UrineThalliumBand, string>,
      refSectionTitle:
        '尿铊常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '无职业接触的一般人群尿铊通常极低（多数实验室常见参考上限约 0.5–1 µg/L 以内）。铊为剧毒元素，职业接触（电子、光学玻璃、合金）或误服/中毒均可使尿铊显著升高，尿铊是铊中毒监测的重要指标。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '尿铊（Tl）常见参考分层对照表',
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
      } as Record<UrineThalliumBand, string>,
      rowNotes: {
        general_typical:
          '无职业接触一般人群常见背景范围（多低于约 1 µg/L，随检测方法与尿液浓缩度波动）。',
        mild_watch:
          '略高于一般背景上限（1–4.99 µg/L）。建议排查环境或低水平职业接触，并结合尿肌酐校正（µg/g Cr）复核；若有可疑接触史请及时就医。',
        exposure_watch:
          '进入暴露/中毒重点关注区间（5–49.99 µg/L）。须立即就医并排查电子、光学玻璃、合金等职业暴露或误服/中毒风险，结合尿肌酐校正与暴露史专业评估。',
        high_alert:
          '显著升高高警戒区（≥ 50 µg/L）。高度警惕铊中毒或重度职业暴露（急性铊中毒常超过 100–200 µg/L），须立即就医规范救治，结合尿肌酐校正与暴露史排查毒源，切勿自行排铊。',
      } as Record<UrineThalliumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铊原子量（Tl ≈ 204.38 g/mol）的换算口径',
          desc: `按铊原子量 ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${URINE_THALLIUM_UG_DL_PER_UG_L} µg/dL = 1000/${TL_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_THALLIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 4.89 nmol/L），1 µg/dL = ${URINE_THALLIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_THALLIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${URINE_THALLIUM_UG_L_PER_NMOL} µg/L = ${URINE_THALLIUM_UG_DL_PER_NMOL} µg/dL。`,
        },
        {
          title: '剧毒元素与铊中毒监测重要指标',
          desc: '铊为剧毒重金属，误服或中毒可导致消化道症状、周围神经痛及脱发等严重损害；尿铊是诊断铊中毒与监测驱铊疗效的核心指标之一。',
        },
        {
          title: '职业接触来源（电子、光学玻璃、合金）',
          desc: '电子元器件、红外光学玻璃制造、特种低熔点合金及冶炼岗位可能存在铊职业接触风险，须做好防护并定期监测尿铊。',
        },
        {
          title: '升高须立即就医 · 结合尿肌酐校正与暴露史 · 切勿自行排铊',
          desc: '发现尿铊升高须立即就医并排查中毒或职业暴露，结合尿肌酐校正（µg/g Cr）与暴露史由专业医生评估处置，切勿自行排铊或擅自使用螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿铊单位换算报告',
      reportResultPrefix: '尿铊换算结果（Tl）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铊原子量 Tl ≈ ${TL_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L（精确值 1000/${TL_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。铊为剧毒元素，职业接触（电子、光学玻璃、合金）或误服/中毒均可使尿铊显著升高；升高须立即就医并排查中毒/职业暴露、结合尿肌酐校正与暴露史评估、切勿自行排铊。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿铊单位。',
        empty_value: '请输入尿铊数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿铊数值必须大于 0。',
        value_out_of_range: `请输入有效尿铊范围：${MIN_URINE_THALLIUM_UG_L}–${MAX_URINE_THALLIUM_UG_L} µg/L（${MIN_URINE_THALLIUM_UG_DL}–${MAX_URINE_THALLIUM_UG_DL} µg/dL，${MIN_URINE_THALLIUM_NMOL_L}–${MAX_URINE_THALLIUM_NMOL_L} nmol/L）。`,
      } as Record<UrineThalliumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineThalliumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineThallium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineThalliumPreset) => {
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
                {URINE_THALLIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-thallium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-thallium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_THALLIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {URINE_THALLIUM_REFERENCE_RANGES.map(row => {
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
