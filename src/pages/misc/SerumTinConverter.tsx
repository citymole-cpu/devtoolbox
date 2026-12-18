import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SERUM_TIN_NMOL_L,
  MAX_SERUM_TIN_UG_DL,
  MAX_SERUM_TIN_UG_L,
  MIN_SERUM_TIN_NMOL_L,
  MIN_SERUM_TIN_UG_DL,
  MIN_SERUM_TIN_UG_L,
  SN_ATOMIC_WEIGHT,
  SERUM_TIN_EXPOSURE_WATCH_MIN_UG_L,
  SERUM_TIN_GENERAL_MAX_UG_L,
  SERUM_TIN_HIGH_MIN_UG_L,
  SERUM_TIN_NMOL_PER_UG_DL,
  SERUM_TIN_NMOL_PER_UG_L,
  SERUM_TIN_REFERENCE_RANGES,
  SERUM_TIN_UG_DL_PER_NMOL,
  SERUM_TIN_UG_DL_PER_UG_L,
  SERUM_TIN_UG_L_PER_NMOL,
  SERUM_TIN_UG_L_PER_UG_DL,
  convertSerumTin,
  parseAndCalculateSerumTin,
  type SerumTinBand,
  type SerumTinErrorCode,
  type SerumTinUnit,
} from '../../lib/serumTinConverter'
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

interface SerumTinPreset {
  id:
    | 'typical_0_8ug_l'
    | 'boundary_2ug_l'
    | 'watch_1ug_dl'
    | 'occ_25ug_l'
    | 'high_421_19nmol'
    | 'high_120ug_l'
  unit: SerumTinUnit
  value: string
}

const PRESETS: readonly SerumTinPreset[] = [
  { id: 'typical_0_8ug_l', unit: 'ug_l', value: '0.8' },
  { id: 'boundary_2ug_l', unit: 'ug_l', value: '2' },
  { id: 'watch_1ug_dl', unit: 'ug_dl', value: '1' },
  { id: 'occ_25ug_l', unit: 'ug_l', value: '25' },
  { id: 'high_421_19nmol', unit: 'nmol_l', value: '421.19' },
  { id: 'high_120ug_l', unit: 'ug_l', value: '120' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumTinBand, string> = {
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
  band: SerumTinBand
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
    min: MIN_SERUM_TIN_UG_L,
    max: SERUM_TIN_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 2.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_TIN_GENERAL_MAX_UG_L,
    max: SERUM_TIN_EXPOSURE_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '2.00 – 9.99 µg/L',
  },
  {
    band: 'exposure_watch',
    min: SERUM_TIN_EXPOSURE_WATCH_MIN_UG_L,
    max: SERUM_TIN_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '10.00 – 49.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_TIN_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 50.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.01' },
  { pct: 26, label: '2' },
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

const SERUM_TIN_UNIT_OPTIONS: readonly {
  id: SerumTinUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumTinUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumTinConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumTinUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumTin({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Investigate Exposure If Elevated · Never Self-Detox',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum tin is normally very low; both occupational tin exposure (soldering, tin plating, alloys) and canned food intake can elevate blood/serum tin. Organotin compounds are significantly more toxic than inorganic tin, and total serum tin does not distinguish chemical species. If elevated, investigate occupational/dietary sources and seek medical evaluation alongside exposure history—NEVER attempt self-chelation or unsupervised tin removal.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L (General Ref)',
          boundary_2ug_l: '2 µg/L (16.85 nmol/L)',
          watch_1ug_dl: '1 µg/dL (10 µg/L)',
          occ_25ug_l: '25 µg/L (Exposure Watch)',
          high_421_19nmol: '421.19 nmol/L (50 µg/L)',
          high_120ug_l: '120 µg/L (High Alert)',
        } as Record<SerumTinPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Tin (Sn) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Tin Input Unit',
        inputLabel: 'Serum Tin (Sn) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L · 1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL · 1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_TIN_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_TIN_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Tin Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Tin Alert — Investigate Occupational/Dietary Exposure & Seek Medical Evaluation',
        criticalWarningBody:
          'Serum tin ≥ 10 µg/L (and especially ≥ 50 µg/L / ≥ 421.19 nmol/L) warrants investigating occupational exposure (soldering, tin plating, alloys, PVC stabilizers/organotins) and canned food intake. Because organotin compounds are significantly more toxic than inorganic tin and total serum tin cannot distinguish chemical forms, seek medical evaluation with exposure history—NEVER attempt unsupervised tin removal or chelation.',
        clinicalNoteTitle:
          'Serum Tin Is Normally Very Low · Organotins Far More Toxic Than Inorganic Tin · Total Tin Does Not Speciate',
        clinicalNoteBody:
          'Both occupational exposure (soldering, tin plating, alloys) and canned food intake can elevate blood/serum tin. Organotin compounds carry much higher neurotoxicity and systemic toxicity than inorganic tin, yet total serum tin measures all forms combined. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 2 µg/L)',
          mild_watch: 'Mild Elevation / Dietary Watch (2–9.99 µg/L)',
          exposure_watch: 'Exposure Watch Tier (10–49.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 50 µg/L)',
        } as Record<SerumTinBand, string>,
        refSectionTitle:
          'Serum Tin Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, serum tin is typically very low (commonly < 2 µg/L). Occupational tin exposure (soldering, tin plating, alloys) and canned food intake can both elevate blood/serum tin. Organotin compounds are significantly more toxic than inorganic tin, and total serum tin does not distinguish chemical species. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Tin (Sn) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Toxicology Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Dietary Watch',
          exposure_watch: 'Exposure Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<SerumTinBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed individuals (serum tin is normally very low, commonly < 2 µg/L; varies by lab assay and population).',
          mild_watch:
            'Mildly above typical unexposed background (2–9.99 µg/L). May reflect frequent canned food intake, specimen contamination, or low-level occupational contact; review exposure history and confirm with repeat trace-metal-free testing.',
          exposure_watch:
            'Elevated exposure watch range (10–49.99 µg/L). Investigate occupational exposure (soldering, tin plating, alloys) or heavy canned food intake, and seek medical evaluation alongside exposure history.',
          high_alert:
            'Markedly elevated / high alert tier (≥ 50 µg/L). Promptly seek medical evaluation to investigate occupational/dietary sources and rule out organotin exposure (organotins are far more toxic than inorganic tin; total tin does not distinguish species). Evaluate with exposure history; never self-detox.',
        } as Record<SerumTinBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Sn ≈ 118.71 g/mol)',
            desc: `Calculated from tin atomic weight (${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL = 1000/${SN_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 8.42 nmol/L); 1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L = ${SERUM_TIN_UG_DL_PER_NMOL} µg/dL.`,
          },
          {
            title:
              'Occupational Exposure (Soldering, Tin Plating, Alloys) & Canned Food',
            desc: 'Serum tin is normally very low. Occupational contact during soldering, tin plating/tinplate manufacturing, bronze/pewter alloy processing, as well as frequent consumption of unlacquered or acidic canned foods, can elevate blood/serum tin.',
          },
          {
            title:
              'Organotin Toxicity Exceeds Inorganic Tin; Total Tin Does Not Speciate',
            desc: 'Organotin compounds (such as trimethyltin, triethyltin, tributyltin) are significantly more neurotoxic and systemically toxic than inorganic tin. Routine total serum tin measures combined tin and cannot distinguish chemical species.',
          },
          {
            title:
              'Investigate Exposure, Evaluate With History & Never Self-Detox',
            desc: 'If serum tin is elevated, investigate occupational and dietary exposure sources and seek medical evaluation alongside full exposure history. NEVER attempt self-chelation or unsupervised tin removal. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Tin Conversion Report',
        reportResultPrefix: 'Converted Serum Tin (Sn)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Sn = ${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L (exact 1000/${SN_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum tin is normally very low; occupational exposure (soldering, tin plating, alloys) and canned food intake can elevate blood/serum tin. Organotin compounds are significantly more toxic than inorganic tin and total serum tin does not distinguish species. If elevated, investigate occupational/dietary exposure and seek medical evaluation with exposure history—do NOT self-detox or self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum tin unit.',
          empty_value: 'Please enter a serum tin value.',
          invalid_value: 'Please enter a valid numeric serum tin value.',
          non_positive_value: 'Serum tin value must be greater than 0.',
          value_out_of_range: `Serum tin must be between ${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L (${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL, ${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L).`,
        } as Record<SerumTinErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・上昇時は曝露確認と受診を・自己排泄厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清スズは通常ごく低値ですが、はんだ付け・スズめっき・合金などの職業曝露や缶詰食品の摂取により血中スズが上昇することがあります。有機スズ化合物は無機スズより毒性が著しく高く、総スズ測定では化学形態を区別できません。上昇時は職業・食事曝露を確認のうえ、曝露歴を添えて受診してください。自己判断の排スズ・キレート処置は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L（一般目安）',
          boundary_2ug_l: '2 µg/L（16.85 nmol/L）',
          watch_1ug_dl: '1 µg/dL（10 µg/L）',
          occ_25ug_l: '25 µg/L（曝露確認域）',
          high_421_19nmol: '421.19 nmol/L（50 µg/L）',
          high_120ug_l: '120 µg/L（著明高値）',
        } as Record<SerumTinPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清スズ（Sn）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清スズ 入力単位',
        inputLabel: '血清スズ（Sn）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L · 1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL · 1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_TIN_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_TIN_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清スズ 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清スズ上昇警戒 — 職業/食事曝露を確認し受診評価を（自己排スズ厳禁）',
        criticalWarningBody:
          '血清スズが 10 µg/L 以上（特に 50 µg/L 以上 / 421.19 nmol/L 以上）の場合は、はんだ付け・スズめっき・合金・有機スズ化合物などの職業曝露や缶詰食品摂取を確認し、曝露歴を添えて受診評価を受けてください。有機スズは無機スズより毒性が著しく高く、総スズでは形態を区別できません。自己判断の排スズ・キレート処置は厳禁です。',
        clinicalNoteTitle:
          '血清スズは通常ごく低値 · 有機スズは無機スズより高毒性 · 総スズは形態非区別',
        clinicalNoteBody:
          'はんだ付け・スズめっき・合金などの職業曝露と缶詰食品摂取はいずれも血中・血清スズを上昇させます。有機スズ化合物は無機スズより毒性が著しく高い一方、総スズ検査では化学形態を区別できません。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 2 µg/L）',
          mild_watch: '軽度上昇・食事/経過確認域（2–9.99 µg/L）',
          exposure_watch: '職業/食事曝露確認域（10–49.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 50 µg/L）',
        } as Record<SerumTinBand, string>,
        refSectionTitle:
          '血清スズの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では血清スズは通常ごく低値（多くは < 2 µg/L 前後）です。はんだ付け・スズめっき・合金などの職業曝露や缶詰食品摂取で血中スズが上昇し得ます。有機スズ化合物は無機スズより毒性が著しく高く、総スズでは形態を区別できません。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清スズ（Sn）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・中毒学上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          exposure_watch: '曝露確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumTinBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般集団でよくみられる背景水準（血清スズは通常ごく低値、約 2 µg/L 未満。検査法・集団により変動）。',
          mild_watch:
            '一般上限目安をやや上回る区分（2–9.99 µg/L）。缶詰食品の頻繁な摂取、採血時の微量汚染、または軽微な職業曝露を確認し、曝露歴と再検で評価してください。',
          exposure_watch:
            '曝露源の精査を要する水準（10–49.99 µg/L）。はんだ付け・スズめっき・合金などの職業曝露や缶詰食品摂取を確認し、曝露歴を添えて受診評価を受けてください。',
          high_alert:
            '著明高値警戒域（≥ 50 µg/L）。速やかに受診し、職業・食事曝露および有機スズ曝露の有無を確認してください（有機スズは無機スズより毒性が著しく高く、総スズでは形態を区別できません）。自己排スズは厳禁です。',
        } as Record<SerumTinBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'スズ原子量（Sn ≈ 118.71 g/mol）に基づく換算口径',
            desc: `スズ原子量 ${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL = 1000/${SN_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 8.42 nmol/L）、1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L = ${SERUM_TIN_UG_DL_PER_NMOL} µg/dL です。`,
          },
          {
            title: '職業曝露（はんだ・めっき・合金）と缶詰食品摂取',
            desc: '血清スズは通常ごく低値です。はんだ付け、スズめっき・ブリキ製造、青銅・合金加工などの職業曝露や、酸性・無塗装缶詰食品の頻繁な摂取により血中・血清スズが上昇することがあります。',
          },
          {
            title: '有機スズは無機スズより著しく高毒性・総スズは形態非区別',
            desc: '有機スズ化合物（トリメチルスズ・トリエチルスズ・トリブチルスズ等）は無機スズより神経毒性・全身毒性が著しく高い一方、通常の総スズ測定では無機スズと有機スズを区別できません。',
          },
          {
            title: '曝露源確認・曝露歴を添えた受診・自己排スズ厳禁',
            desc: '高値時は職業・食事曝露を確認し、曝露歴を添えて医師の評価を受けてください。自己判断の排スズ・キレート処置は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清スズ単位換算レポート',
        reportResultPrefix: '換算結果（血清スズ Sn）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Sn = ${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L（厳密値 1000/${SN_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清スズは通常ごく低値ですが、はんだ・めっき・合金などの職業曝露や缶詰食品摂取により血中スズが上昇します。有機スズ化合物は無機スズより毒性が著しく高く、総スズでは形態を区別できません。上昇時は職業/食事曝露を確認のうえ曝露歴を添えて受診し、自己排スズは行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清スズ単位です。',
          empty_value: '血清スズの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L（${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL、${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L）です。`,
        } as Record<SerumTinErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须排查职业/饮食暴露并就医评估 · 切勿自行排锡',
      disclaimerBody:
        '参考区间因实验室与人群而异。血清锡一般很低，锡职业接触（焊锡、镀锡、合金等）与罐头食品摄入均可使血锡升高；有机锡化合物毒性显著高于无机锡，而常规血清总锡检测不区分化学形态。升高时须排查职业/饮食暴露并结合暴露史就医评估，切勿自行购买或服用排锡/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_8ug_l: '0.8 µg/L（一般常见）',
        boundary_2ug_l: '2 µg/L（16.85 nmol/L）',
        watch_1ug_dl: '1 µg/dL（10 µg/L）',
        occ_25ug_l: '25 µg/L（暴露关注区）',
        high_421_19nmol: '421.19 nmol/L（50 µg/L）',
        high_120ug_l: '120 µg/L（显著升高）',
      } as Record<SerumTinPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清锡三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清锡输入单位',
      inputLabel: '血清锡（Sn）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L · 1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL · 1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_TIN_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_TIN_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清锡参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清锡明显 / 显著升高提示 — 请排查职业/饮食暴露并结合暴露史就医评估 · 切勿自行排锡',
      criticalWarningBody:
        '血清锡达到 ≥ 10 µg/L（尤其 ≥ 50 µg/L 或 ≥ 421.19 nmol/L）须重点排查焊锡、镀锡、合金加工或塑料稳定剂等职业暴露及高频罐头食品摄入。有机锡化合物毒性显著高于无机锡，而血清总锡不区分化学形态，请携带完整暴露史及时就医评估，严禁自行排锡或擅自使用螯合药物。',
      clinicalNoteTitle:
        '血清锡一般很低 · 有机锡毒性显著高于无机锡 · 总锡不区分化学形态',
      clinicalNoteBody:
        '焊锡、镀锡、合金等职业接触与罐头食品摄入均可使血锡升高；有机锡化合物的神经与全身毒性显著高于无机锡，常规总锡检测无法区分形态。判读时须结合完整暴露史与临床表现；参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 2 µg/L）',
        mild_watch: '轻度升高 / 饮食关注区（2–9.99 µg/L）',
        exposure_watch: '职业/饮食暴露关注区（10–49.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 50 µg/L）',
      } as Record<SerumTinBand, string>,
      refSectionTitle: '血清锡常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '无职业接触的一般人群血清锡通常很低（多数实验室常见参考上限约 2 µg/L 以内）。锡职业接触（焊锡、镀锡、合金）与罐头食品摄入均可使血锡升高；需特别注意有机锡化合物毒性显著高于无机锡，且总锡不区分化学形态。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清锡（Sn）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与毒理提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        exposure_watch: '暴露关注区',
        high_alert: '显著升高警戒区',
      } as Record<SerumTinBand, string>,
      rowNotes: {
        general_typical:
          '无职业接触一般人群常见背景范围（血清锡一般很低，多低于约 2 µg/L，随检测方法与人群波动）。',
        mild_watch:
          '略高于一般背景上限（2–9.99 µg/L）。常见于近期较多罐头食品摄入、采血微量污染或低水平职业/环境接触，建议结合暴露史并规范复查。',
        exposure_watch:
          '进入职业/饮食暴露重点关注区间（10–49.99 µg/L）。须排查焊锡、镀锡、合金等职业接触或高频罐头饮食摄入，并结合暴露史就医评估。',
        high_alert:
          '显著升高高警戒区（≥ 50 µg/L）。须尽快就医排查显著职业或饮食暴露，重点鉴别是否存在有机锡暴露（有机锡毒性显著高于无机锡、总锡不区分形态）；结合暴露史评估，切勿自行排锡。',
      } as Record<SerumTinBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于锡原子量（Sn ≈ 118.71 g/mol）的换算口径',
          desc: `按锡原子量 ${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_TIN_UG_DL_PER_UG_L} µg/dL = 1000/${SN_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_TIN_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 8.42 nmol/L），1 µg/dL = ${SERUM_TIN_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_TIN_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_TIN_UG_L_PER_NMOL} µg/L = ${SERUM_TIN_UG_DL_PER_NMOL} µg/dL。`,
        },
        {
          title: '血清锡一般很低 · 职业接触（焊锡、镀锡、合金）与罐头食品',
          desc: '无暴露人群血清锡通常很低；焊锡作业、镀锡/马口铁生产、青铜及锡合金冶炼加工等职业接触，以及较多食用未覆膜或酸性罐头食品，均可使血锡升高。',
        },
        {
          title: '有机锡毒性显著高于无机锡 · 总锡不区分化学形态',
          desc: '有机锡化合物（如三甲基锡、三乙基锡、三丁基锡等）的神经毒性与全身毒性显著高于无机锡，而常规血清总锡检测无法区分无机锡与有机锡，判读时务必结合暴露物质类型。',
        },
        {
          title: '排查职业/饮食暴露 · 结合暴露史就医评估 · 切勿自行排锡',
          desc: '发现血清锡升高须排查职业与饮食来源，结合完整暴露史就医评估，切勿自行排锡或擅自使用螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清锡单位换算报告',
      reportResultPrefix: '血清锡换算结果（Sn）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：锡原子量 Sn ≈ ${SN_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L（精确值 1000/${SN_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清锡一般很低，锡职业接触（焊锡、镀锡、合金）与罐头食品摄入均可使血锡升高；有机锡化合物毒性显著高于无机锡，且总锡不区分化学形态。升高须排查职业/饮食暴露并结合暴露史就医评估，切勿自行排锡。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清锡单位。',
        empty_value: '请输入血清锡数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清锡数值必须大于 0。',
        value_out_of_range: `请输入有效血清锡范围：${MIN_SERUM_TIN_UG_L}–${MAX_SERUM_TIN_UG_L} µg/L（${MIN_SERUM_TIN_UG_DL}–${MAX_SERUM_TIN_UG_DL} µg/dL，${MIN_SERUM_TIN_NMOL_L}–${MAX_SERUM_TIN_NMOL_L} nmol/L）。`,
      } as Record<SerumTinErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumTinUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumTin(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumTinPreset) => {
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
                {SERUM_TIN_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-tin-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-tin-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_TIN_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {SERUM_TIN_REFERENCE_RANGES.map(row => {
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
