import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BI_ATOMIC_WEIGHT,
  MAX_SERUM_BISMUTH_NMOL_L,
  MAX_SERUM_BISMUTH_UG_DL,
  MAX_SERUM_BISMUTH_UG_L,
  MIN_SERUM_BISMUTH_NMOL_L,
  MIN_SERUM_BISMUTH_UG_DL,
  MIN_SERUM_BISMUTH_UG_L,
  SERUM_BISMUTH_EXPOSURE_WATCH_MIN_UG_L,
  SERUM_BISMUTH_GENERAL_MAX_UG_L,
  SERUM_BISMUTH_HIGH_MIN_UG_L,
  SERUM_BISMUTH_NMOL_PER_UG_DL,
  SERUM_BISMUTH_NMOL_PER_UG_L,
  SERUM_BISMUTH_REFERENCE_RANGES,
  SERUM_BISMUTH_UG_DL_PER_NMOL,
  SERUM_BISMUTH_UG_DL_PER_UG_L,
  SERUM_BISMUTH_UG_L_PER_NMOL,
  SERUM_BISMUTH_UG_L_PER_UG_DL,
  convertSerumBismuth,
  parseAndCalculateSerumBismuth,
  type SerumBismuthBand,
  type SerumBismuthErrorCode,
  type SerumBismuthUnit,
} from '../../lib/serumBismuthConverter'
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

interface SerumBismuthPreset {
  id:
    | 'typical_0_2ug_l'
    | 'boundary_1ug_l'
    | 'watch_0_5ug_dl'
    | 'occ_10ug_l'
    | 'high_239_26nmol'
    | 'high_100ug_l'
  unit: SerumBismuthUnit
  value: string
}

const PRESETS: readonly SerumBismuthPreset[] = [
  { id: 'typical_0_2ug_l', unit: 'ug_l', value: '0.2' },
  { id: 'boundary_1ug_l', unit: 'ug_l', value: '1' },
  { id: 'watch_0_5ug_dl', unit: 'ug_dl', value: '0.5' },
  { id: 'occ_10ug_l', unit: 'ug_l', value: '10' },
  { id: 'high_239_26nmol', unit: 'nmol_l', value: '239.26' },
  { id: 'high_100ug_l', unit: 'ug_l', value: '100' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumBismuthBand, string> = {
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
  band: SerumBismuthBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 150

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_BISMUTH_UG_L,
    max: SERUM_BISMUTH_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_BISMUTH_GENERAL_MAX_UG_L,
    max: SERUM_BISMUTH_EXPOSURE_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '1.00 – 9.99 µg/L',
  },
  {
    band: 'exposure_watch',
    min: SERUM_BISMUTH_EXPOSURE_WATCH_MIN_UG_L,
    max: SERUM_BISMUTH_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '10.00 – 49.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_BISMUTH_HIGH_MIN_UG_L,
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
  { pct: 50, label: '10' },
  { pct: 76, label: '50' },
  { pct: 100, label: '150+' },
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

const SERUM_BISMUTH_UNIT_OPTIONS: readonly {
  id: SerumBismuthUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumBismuthUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumBismuthConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumBismuthUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumBismuth({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational & Medication Exposure · Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum bismuth is normally very low; both occupational bismuth exposure and bismuth-containing medications (such as bismuth potassium citrate and bismuth subsalicylate, where prolonged high-dose use can cause bismuth encephalopathy) can elevate blood bismuth. If elevated, investigate occupational and medication exposure and seek medical evaluation with your exposure history—do NOT attempt unsupervised chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_2ug_l: '0.2 µg/L (General Ref)',
          boundary_1ug_l: '1 µg/L (4.79 nmol/L)',
          watch_0_5ug_dl: '0.5 µg/dL (5 µg/L)',
          occ_10ug_l: '10 µg/L (Exposure Watch)',
          high_239_26nmol: '239.26 nmol/L (50 µg/L)',
          high_100ug_l: '100 µg/L (Encephalopathy Risk)',
        } as Record<SerumBismuthPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Bismuth (Bi) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Bismuth Input Unit',
        inputLabel: 'Serum Bismuth (Bi) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L · 1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL · 1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_BISMUTH_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_BISMUTH_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Bismuth Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Bismuth Alert — Check Occupational & Medication Exposure, Watch for Bismuth Encephalopathy Risk, See a Doctor',
        criticalWarningBody:
          'Serum bismuth ≥ 10 µg/L (and especially ≥ 50 µg/L / ≥ 239.26 nmol/L, with neurotoxicity / bismuth encephalopathy risk rising markedly at ≥ 100 µg/L) warrants prompt review of occupational bismuth exposure (alloys, cosmetics/pigments, pharmaceutical intermediates) and bismuth-containing medications (bismuth potassium citrate, bismuth subsalicylate, colloidal bismuth). Seek medical evaluation with exposure history and renal/neurological review—do NOT attempt unsupervised chelation.',
        clinicalNoteTitle:
          'Normally Very Low · Prolonged High-Dose Bismuth Drugs Can Cause Encephalopathy',
        clinicalNoteBody:
          'In unexposed individuals, serum bismuth is normally very low. Both occupational contact and bismuth-containing medications (such as bismuth potassium citrate and bismuth subsalicylate) can raise serum bismuth; prolonged high-dose intake or impaired renal clearance can lead to bismuth encephalopathy (confusion, myoclonus, ataxia, dysarthria). Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (1–9.99 µg/L)',
          exposure_watch: 'Occupational / Drug Exposure Watch (10–49.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 50 µg/L)',
        } as Record<SerumBismuthBand, string>,
        refSectionTitle:
          'Serum Bismuth Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'Serum bismuth is generally very low in unexposed individuals not taking bismuth medications (commonly < 0.5–1 µg/L). Occupational bismuth exposure and bismuth-containing drugs (such as bismuth potassium citrate or bismuth subsalicylate, where prolonged high-dose use can cause bismuth encephalopathy) can elevate blood bismuth. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Bismuth (Bi) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          exposure_watch: 'Exposure Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<SerumBismuthBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed individuals not taking bismuth drugs (normally very low, < ~1 µg/L; varies with laboratory assay).',
          mild_watch:
            'Above typical unexposed upper reference limit (1–9.99 µg/L). Review recent OTC bismuth remedies, cosmetics, low-level occupational contact, or trace-element collection contamination.',
          exposure_watch:
            'Occupational or medication exposure watch range (10–49.99 µg/L). Check occupational bismuth contact and oral bismuth drugs (e.g., bismuth potassium citrate, bismuth subsalicylate); review dosage, treatment duration, renal function, and exposure history with a clinician.',
          high_alert:
            'Markedly elevated alarm tier (≥ 50 µg/L; bismuth encephalopathy risk rises substantially at ≥ 100 µg/L). Promptly investigate occupational and prolonged/high-dose medication exposure and seek medical evaluation with exposure history—never self-chelate.',
        } as Record<SerumBismuthBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Bi ≈ 208.98 g/mol)',
            desc: `Calculated from bismuth atomic weight (${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL = 1000/${BI_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 4.79 nmol/L); 1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L = ${SERUM_BISMUTH_UG_DL_PER_NMOL} µg/dL.`,
          },
          {
            title: 'Occupational Exposure & Specimen Integrity',
            desc: 'Occupational bismuth contact occurs in low-melting alloys, solder/metallurgy, cosmetics/pearlescent pigments, and pharmaceutical intermediates. Confirm elevated serum results with trace-element-free collection tubes.',
          },
          {
            title:
              'Bismuth Drugs & Bismuth Encephalopathy Risk',
            desc: 'Bismuth-containing medications (such as bismuth potassium citrate and bismuth subsalicylate) can elevate blood bismuth; prolonged high-dose use or reduced kidney function may trigger bismuth encephalopathy (confusion, myoclonus, ataxia).',
          },
          {
            title: 'Check Exposure History & See a Doctor · Never Self-Chelate',
            desc: 'If serum bismuth is elevated, check occupational and medication exposure and consult a physician with your exposure history—never attempt unsupervised chelation. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Bismuth Conversion Report',
        reportResultPrefix: 'Converted Serum Bismuth (Bi)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Bi = ${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L (exact 1000/${BI_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum bismuth is normally very low; occupational exposure and bismuth-containing drugs (such as bismuth potassium citrate and bismuth subsalicylate, where prolonged high-dose use can cause bismuth encephalopathy) can elevate blood bismuth. If elevated, check occupational/medication exposure and consult a physician with exposure history—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum bismuth unit.',
          empty_value: 'Please enter a serum bismuth value.',
          invalid_value: 'Please enter a valid numeric serum bismuth value.',
          non_positive_value: 'Serum bismuth value must be greater than 0.',
          value_out_of_range: `Serum bismuth must be between ${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L (${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL, ${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L).`,
        } as Record<SerumBismuthErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業/薬剤曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清ビスマスは通常極めて低値ですが、ビスマス職業曝露および含ビスマス薬剤（クエン酸ビスマスカリウム、次サリチル酸ビスマスなど。長期・高用量使用ではビスマス脳症を起こすおそれがあります）のいずれも血中ビスマスを上昇させます。上昇時は職業・薬剤曝露を確認し、曝露歴を添えて受診してください。自己判断の排泄・キレート処置は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_2ug_l: '0.2 µg/L（一般目安）',
          boundary_1ug_l: '1 µg/L（4.79 nmol/L）',
          watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
          occ_10ug_l: '10 µg/L（曝露確認域）',
          high_239_26nmol: '239.26 nmol/L（50 µg/L）',
          high_100ug_l: '100 µg/L（脳症警戒域）',
        } as Record<SerumBismuthPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清ビスマス（Bi）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清ビスマス 入力単位',
        inputLabel: '血清ビスマス（Bi）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L · 1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL · 1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_BISMUTH_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_BISMUTH_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清ビスマス 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清ビスマス上昇への注意 — 職業/薬剤曝露確認・ビスマス脳症リスクに留意し曝露歴を添えて受診を（自己キレート厳禁）',
        criticalWarningBody:
          '血清ビスマスが 10 µg/L 以上（特に 50 µg/L 以上 / 239.26 nmol/L 以上、さらに 100 µg/L 以上ではビスマス脳症リスクが著明に上昇）の場合は、合金・化粧品・医薬中間体などの職業曝露やクエン酸ビスマスカリウム・次サリチル酸ビスマス等の含ビスマス薬剤使用歴を速やかに確認し、曝露歴を添えて受診してください。自己判断のキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '通常は極めて低値 · 長期・高用量の含ビスマス薬剤はビスマス脳症に注意',
        clinicalNoteBody:
          '非曝露者の血清ビスマスは通常極めて低値です。職業曝露や胃腸薬（クエン酸ビスマスカリウム、次サリチル酸ビスマスなど）により血中ビスマスが上昇し、長期・高用量服用や腎機能低下がある場合はビスマス脳症（錯乱、ミオクローヌス、運動失調など）を引き起こすことがあります。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1 µg/L）',
          mild_watch: '軽度上昇・経過確認域（1–9.99 µg/L）',
          exposure_watch: '職業・薬剤曝露確認域（10–49.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 50 µg/L）',
        } as Record<SerumBismuthBand, string>,
        refSectionTitle:
          '血清ビスマスの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '含ビスマス薬剤を使用していない非曝露の一般集団では血清ビスマスは通常極めて低値（多くは < 0.5–1 µg/L 前後）です。ビスマス職業曝露や含ビスマス薬剤（クエン酸ビスマスカリウム、次サリチル酸ビスマスなど。長期・高用量でビスマス脳症のおそれ）により上昇します。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清ビスマス（Bi）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          exposure_watch: '職業・薬剤確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumBismuthBand, string>,
        rowNotes: {
          general_typical:
            '含ビスマス薬剤非使用・非曝露の一般集団でよくみられる背景水準（通常極めて低値、約 1 µg/L 未満。検査法により変動）。',
          mild_watch:
            '一般上限目安をやや上回る区分（1–9.99 µg/L）。市販胃腸薬・化粧品使用、軽微な職業接触、採血管の微量元素汚染を確認してください。',
          exposure_watch:
            '職業または薬剤曝露の確認を要する水準（10–49.99 µg/L）。職業曝露やクエン酸ビスマスカリウム・次サリチル酸ビスマス等の服用量・期間・腎機能を確認し、曝露歴を添えて受診してください。',
          high_alert:
            '著明高値警戒域（≥ 50 µg/L。特に ≥ 100 µg/L ではビスマス脳症リスクが高い）。早急に職業曝露源と長期・高用量薬剤使用歴を確認し、曝露歴を添えて受診してください。自己キレート排泄は厳禁です。',
        } as Record<SerumBismuthBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'ビスマス原子量（Bi ≈ 208.98 g/mol）に基づく換算口径',
            desc: `ビスマス原子量 ${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL = 1000/${BI_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 4.79 nmol/L）、1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L = ${SERUM_BISMUTH_UG_DL_PER_NMOL} µg/dL です。`,
          },
          {
            title: '職業曝露と採血コンタミ確認',
            desc: '低融点ビスマス合金、はんだ、化粧品顔料、医薬中間体製造などで職業曝露が生じ得ます。高値再検時は微量元素専用採血管での確認が推奨されます。',
          },
          {
            title: '含ビスマス薬剤とビスマス脳症リスク',
            desc: 'クエン酸ビスマスカリウムや次サリチル酸ビスマスなどの内服薬は血中ビスマスを上昇させ、長期・高用量使用や腎機能障害時にはビスマス脳症（錯乱、ミオクローヌス、失調）を引き起こすことがあります。',
          },
          {
            title: '曝露歴を踏まえた受診評価・自己キレート厳禁',
            desc: '高値時は職業曝露と服用薬を確認し、曝露歴を添えて受診してください。自己判断のキレート排泄は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清ビスマス単位換算レポート',
        reportResultPrefix: '換算結果（血清ビスマス Bi）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Bi = ${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L（厳密値 1000/${BI_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清ビスマスは通常極めて低値ですが、職業曝露や含ビスマス薬剤（クエン酸ビスマスカリウム、次サリチル酸ビスマス等、長期・高用量でビスマス脳症のおそれ）で上昇し得ます。上昇時は職業/薬剤曝露を確認し曝露歴を添えて受診し、自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清ビスマス単位です。',
          empty_value: '血清ビスマスの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L（${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL、${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L）です。`,
        } as Record<SerumBismuthErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业与用药暴露并就医 · 切勿自行排铋',
      disclaimerBody:
        '参考区间因实验室与人群而异。血清铋在一般人群中通常很低，铋职业接触与含铋药物（如枸橼酸铋钾、次水杨酸铋等，长期大剂量可致铋性脑病）均可使血铋明显升高。若升高须核查职业与用药暴露并结合暴露史及时就医评估，切勿自行购买或服用排铋/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_2ug_l: '0.2 µg/L（一般常见）',
        boundary_1ug_l: '1 µg/L（4.79 nmol/L）',
        watch_0_5ug_dl: '0.5 µg/dL（5 µg/L）',
        occ_10ug_l: '10 µg/L（暴露关注区）',
        high_239_26nmol: '239.26 nmol/L（50 µg/L）',
        high_100ug_l: '100 µg/L（脑病高危警戒）',
      } as Record<SerumBismuthPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铋三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清铋输入单位',
      inputLabel: '血清铋（Bi）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L · 1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL · 1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_BISMUTH_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_BISMUTH_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清铋参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清铋明显 / 显著升高提示 — 请排查职业与用药暴露、警惕铋性脑病并结合暴露史就医 · 切勿自行排铋',
      criticalWarningBody:
        '血清铋达到 ≥ 10 µg/L（尤其 ≥ 50 µg/L 或 ≥ 239.26 nmol/L，当 ≥ 100 µg/L 时铋性脑病风险显著上升）须高度重视，请尽快排查铋职业接触源（如低熔点合金、化妆品/珠光颜料、医药中间体等）以及含铋药物（如枸橼酸铋钾、次水杨酸铋、胶体果胶铋等，警惕长期大剂量用药或肾功能不全蓄积），并结合暴露史及时就医评估。严禁自行购买或使用螯合排铋药物。',
      clinicalNoteTitle:
        '血清铋一般很低 · 长期大剂量含铋药物可致铋性脑病',
      clinicalNoteBody:
        '无暴露的一般人群血清铋通常很低；铋职业接触与含铋药物（如枸橼酸铋钾、次水杨酸铋等）均可使血铋升高，长期大剂量服用或在肾功能不全时蓄积可诱发铋性脑病（表现为意识模糊、肌阵挛、共济失调、构音障碍等）。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（1–9.99 µg/L）',
        exposure_watch: '职业 / 用药暴露关注区（10–49.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 50 µg/L）',
      } as Record<SerumBismuthBand, string>,
      refSectionTitle:
        '血清铋常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '未服用含铋药物且无职业接触的一般人群血清铋通常很低（多数实验室参考上限约 0.5–1 µg/L 以内）。铋职业接触与含铋药物（如枸橼酸铋钾、次水杨酸铋，长期大剂量可致铋性脑病）均可使血铋升高。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清铋（Bi）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        exposure_watch: '职业/用药关注区',
        high_alert: '显著升高警戒区',
      } as Record<SerumBismuthBand, string>,
      rowNotes: {
        general_typical:
          '未服含铋药物且无职业接触的一般人群常见背景范围（血清铋一般很低，多低于约 1 µg/L，随检测方法略有差异）。',
        mild_watch:
          '高于一般参考上限（1–9.99 µg/L）。常见于近期非处方含铋胃药、化妆品接触、低水平职业暴露或采血管微量元素污染，建议核查用药/职业史并复核。',
        exposure_watch:
          '进入职业或用药暴露重点关注区间（10–49.99 µg/L）。须核查铋职业接触及枸橼酸铋钾、次水杨酸铋等含铋药物的剂量、疗程与肾功能情况，结合暴露史就医评估。',
        high_alert:
          '显著升高警戒区（≥ 50 µg/L，尤其 ≥ 100 µg/L 时铋性脑病风险显著增加）。须尽快排查职业接触源与长期/大剂量含铋药物暴露，结合暴露史及时就医评估，切勿自行排铋。',
      } as Record<SerumBismuthBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铋原子量（Bi ≈ 208.98 g/mol）的换算口径',
          desc: `按铋原子量 ${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_BISMUTH_UG_DL_PER_UG_L} µg/dL = 1000/${BI_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_BISMUTH_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 4.79 nmol/L），1 µg/dL = ${SERUM_BISMUTH_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_BISMUTH_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_BISMUTH_UG_L_PER_NMOL} µg/L = ${SERUM_BISMUTH_UG_DL_PER_NMOL} µg/dL。`,
        },
        {
          title: '职业接触排查与采样防污染',
          desc: '铋职业接触见于低熔点合金、无铅焊料、化妆品珠光颜料及医药中间体合成等岗位；复查血铋时建议使用专用微量元素无污染采血管。',
        },
        {
          title: '含铋药物与铋性脑病风险警示',
          desc: '枸橼酸铋钾、次水杨酸铋等含铋药物可使血铋升高；长期大剂量服用或合并肾功能减退时易在体内蓄积，可能引起铋性脑病（意识障碍、肌阵挛、共济失调等）。',
        },
        {
          title: '结合暴露史就医评估 · 切勿自行排铋',
          desc: '发现血清铋升高应排查职业与用药暴露，并结合暴露史就医评估，切勿自行服用排铋或螯合药物。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清铋单位换算报告',
      reportResultPrefix: '血清铋换算结果（Bi）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铋原子量 Bi ≈ ${BI_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L（精确值 1000/${BI_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清铋一般很低，铋职业接触与含铋药物（如枸橼酸铋钾、次水杨酸铋，长期大剂量可致铋性脑病）均可使血铋升高；升高须查职业/用药暴露并结合暴露史就医评估、切勿自行排铋。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铋单位。',
        empty_value: '请输入血清铋数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铋数值必须大于 0。',
        value_out_of_range: `请输入有效血清铋范围：${MIN_SERUM_BISMUTH_UG_L}–${MAX_SERUM_BISMUTH_UG_L} µg/L（${MIN_SERUM_BISMUTH_UG_DL}–${MAX_SERUM_BISMUTH_UG_DL} µg/dL，${MIN_SERUM_BISMUTH_NMOL_L}–${MAX_SERUM_BISMUTH_NMOL_L} nmol/L）。`,
      } as Record<SerumBismuthErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumBismuthUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumBismuth(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumBismuthPreset) => {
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
                {SERUM_BISMUTH_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-bismuth-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-bismuth-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_BISMUTH_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {SERUM_BISMUTH_REFERENCE_RANGES.map(row => {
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
