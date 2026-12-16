import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  IODINE_ATOMIC_WEIGHT,
  MAX_URINE_IODINE_UG_DL,
  MAX_URINE_IODINE_UG_L,
  MAX_URINE_IODINE_UMOL_L,
  MIN_URINE_IODINE_UG_DL,
  MIN_URINE_IODINE_UG_L,
  MIN_URINE_IODINE_UMOL_L,
  URINE_IODINE_ABOVE_REQ_MAX_UG_L,
  URINE_IODINE_ADEQUATE_MAX_UG_L,
  URINE_IODINE_MILD_MAX_UG_L,
  URINE_IODINE_MODERATE_MAX_UG_L,
  URINE_IODINE_REFERENCE_RANGES,
  URINE_IODINE_SEVERE_MAX_UG_L,
  URINE_IODINE_UG_L_PER_UG_DL,
  URINE_IODINE_UG_L_PER_UMOL,
  URINE_IODINE_UMOL_PER_UG_DL,
  URINE_IODINE_UMOL_PER_UG_L,
  convertUrineIodine,
  parseAndCalculateUrineIodine,
  type UrineIodineBand,
  type UrineIodineErrorCode,
  type UrineIodineUnit,
} from '../../lib/urineIodineConverter'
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

interface UrineIodinePreset {
  id:
    | 'severe_15ugl'
    | 'moderate_35ugl'
    | 'mild_75ugl'
    | 'adequate_150ugl'
    | 'above_25ugdl'
    | 'excessive_3umol'
  unit: UrineIodineUnit
  value: string
}

const PRESETS: readonly UrineIodinePreset[] = [
  { id: 'severe_15ugl', unit: 'ug_l', value: '15' },
  { id: 'moderate_35ugl', unit: 'ug_l', value: '35' },
  { id: 'mild_75ugl', unit: 'ug_l', value: '75' },
  { id: 'adequate_150ugl', unit: 'ug_l', value: '150' },
  { id: 'above_25ugdl', unit: 'ug_dl', value: '25' },
  { id: 'excessive_3umol', unit: 'umol_l', value: '3' },
] as const

const DEFAULT_PRESET = PRESETS[3]

const BAND_BADGE_COLORS: Record<UrineIodineBand, string> = {
  severe_deficiency:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  moderate_deficiency:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  mild_deficiency:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  adequate:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  above_requirements:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  excessive:
    'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800',
}

interface SpectrumSegment {
  band: UrineIodineBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 500

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_deficiency',
    min: MIN_URINE_IODINE_UG_L,
    max: URINE_IODINE_SEVERE_MAX_UG_L,
    startPct: 0,
    widthPct: 12,
    color: 'bg-rose-500',
    title: '< 20 µg/L',
  },
  {
    band: 'moderate_deficiency',
    min: URINE_IODINE_SEVERE_MAX_UG_L,
    max: URINE_IODINE_MODERATE_MAX_UG_L,
    startPct: 12,
    widthPct: 14,
    color: 'bg-orange-500',
    title: '20 – 49 µg/L',
  },
  {
    band: 'mild_deficiency',
    min: URINE_IODINE_MODERATE_MAX_UG_L,
    max: URINE_IODINE_MILD_MAX_UG_L,
    startPct: 26,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '50 – 99 µg/L',
  },
  {
    band: 'adequate',
    min: URINE_IODINE_MILD_MAX_UG_L,
    max: URINE_IODINE_ADEQUATE_MAX_UG_L,
    startPct: 42,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '100 – 199 µg/L',
  },
  {
    band: 'above_requirements',
    min: URINE_IODINE_ADEQUATE_MAX_UG_L,
    max: URINE_IODINE_ABOVE_REQ_MAX_UG_L,
    startPct: 66,
    widthPct: 16,
    color: 'bg-sky-500',
    title: '200 – 299 µg/L',
  },
  {
    band: 'excessive',
    min: URINE_IODINE_ABOVE_REQ_MAX_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 82,
    widthPct: 18,
    color: 'bg-purple-500',
    title: '≥ 300 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '1' },
  { pct: 12, label: '20' },
  { pct: 26, label: '50' },
  { pct: 42, label: '100' },
  { pct: 66, label: '200' },
  { pct: 82, label: '300' },
  { pct: 100, label: '500+' },
]

function computeGaugePct(ugL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (
      (seg.band !== 'excessive' && ugL < seg.max - 1e-9) ||
      seg.band === 'excessive'
    ) {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const URINE_IODINE_UNIT_OPTIONS: readonly {
  id: UrineIodineUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: UrineIodineUnit): string {
  if (unit === 'umol_l') return Number(val.toFixed(4)).toString()
  if (unit === 'ug_dl') return Number(val.toFixed(2)).toString()
  return Number(val.toFixed(1)).toString()
}

export default function UrineIodineConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineIodineUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineIodine({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Reference Ranges Vary',
        disclaimerBody:
          'WHO urinary iodine tiers (< 20, 20–49, 50–99, 100–199, 200–299, ≥ 300 µg/L) are designed for population median surveys (school-age children / general population), NOT individual diagnosis. A single random spot urine iodine fluctuates widely with hydration and recent diet and cannot assess personal iodine status alone. Different criteria apply to pregnant/lactating women. Reference intervals vary by laboratory—never self-supplement without medical advice.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          severe_15ugl: '15 µg/L (Severe <20)',
          moderate_35ugl: '35 µg/L (Moderate 20–49)',
          mild_75ugl: '75 µg/L (Mild 50–99)',
          adequate_150ugl: '150 µg/L (Adequate)',
          above_25ugdl: '25 µg/dL (Above Req.)',
          excessive_3umol: '3 µmol/L (Excessive)',
        } as Record<UrineIodinePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Iodine Unit Converter (µg/L ↔ µg/dL ↔ µmol/L)',
        unitLabel: 'Urinary Iodine Input Unit',
        inputLabel: 'Urinary Iodine Measured Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL · 1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `Valid range: ${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L · 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
        resultsTitle: 'Converted Values & WHO Population Median Tier',
        factorLabels: {
          ug_l: `1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
          ug_dl: `1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
          umol_l: `1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
        },
        spectrumTitle: 'WHO Population Median Scale (µg/L, piecewise)',
        deficientAlertTitle:
          data?.band === 'severe_deficiency'
            ? 'WHO Population Median Tier: Severe Deficiency (< 20 µg/L)'
            : data?.band === 'moderate_deficiency'
              ? 'WHO Population Median Tier: Moderate Deficiency (20–49 µg/L)'
              : 'WHO Population Median Tier: Mild Deficiency (50–99 µg/L)',
        deficientAlertBody:
          'This tier reflects WHO population-level median benchmarks, not a standalone personal diagnosis. Single spot urine iodine fluctuates greatly with water intake and recent meals. Consult a physician before taking iodine supplements.',
        excessiveAlertTitle:
          data?.band === 'excessive'
            ? 'WHO Population Median Tier: Excessive (≥ 300 µg/L)'
            : 'WHO Population Median Tier: Above Requirements (200–299 µg/L)',
        excessiveAlertBody:
          data?.band === 'excessive'
            ? 'Values ≥ 300 µg/L fall in the WHO population excessive bracket (in pregnancy, excessive is ≥ 500 µg/L). Recent high-iodine food (kelp/seaweed), supplements, or iodinated contrast can cause transient spikes. Discuss with a physician rather than altering diet or medication abruptly.'
            : 'Values 200–299 µg/L exceed general population requirements (note: 150–249 µg/L is the adequate median range for pregnant women). Single spot values fluctuate—interpret with clinical context.',
        populationNoticeTitle:
          'Population Median Benchmark · Single Spot Fluctuates Widely · Special Populations Differ',
        populationNoticeBody:
          'WHO thresholds apply to population median urinary iodine and cannot diagnose an individual from one random sample. Pregnant women have higher adequate thresholds (median 150–249 µg/L). Reference ranges vary by lab; always follow a physician’s advice before supplementing.',
        bands: {
          severe_deficiency: 'Severe Deficiency (< 20 µg/L)',
          moderate_deficiency: 'Moderate Deficiency (20–49 µg/L)',
          mild_deficiency: 'Mild Deficiency (50–99 µg/L)',
          adequate: 'Adequate (100–199 µg/L)',
          above_requirements: 'Above Requirements (200–299 µg/L)',
          excessive: 'Excessive (≥ 300 µg/L)',
        } as Record<UrineIodineBand, string>,
        refSectionTitle:
          'WHO Population Median Urinary Iodine Reference Criteria',
        refSectionSubtitle:
          'WHO epidemiological criteria for assessing iodine nutrition from median urinary iodine concentration in school-age children / general population (reference intervals vary by laboratory; pregnant women use 150–249 µg/L as adequate median).',
        tableTitle: 'WHO Population Median Urinary Iodine Reference Table',
        colCategory: 'WHO Median Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmolL: 'µmol/L',
        colNote: 'Interpretation & Caveats (Reference Only)',
        rowLabels: {
          severe_deficiency: 'Severe Deficiency',
          moderate_deficiency: 'Moderate Deficiency',
          mild_deficiency: 'Mild Deficiency',
          adequate: 'Adequate',
          above_requirements: 'Above Requirements',
          excessive: 'Excessive',
        } as Record<UrineIodineBand, string>,
        rowNotes: {
          severe_deficiency:
            '< 20 µg/L population median indicates severe iodine deficiency; single spot sample cannot diagnose an individual alone.',
          moderate_deficiency:
            '20–49 µg/L population median indicates moderate iodine deficiency; interpret individual spot tests cautiously with dilution/diet context.',
          mild_deficiency:
            '50–99 µg/L population median indicates mild deficiency in general population (< 150 µg/L is insufficient in pregnancy).',
          adequate:
            '100–199 µg/L population median reflects optimal iodine nutrition for general population (school-age children / non-pregnant adults).',
          above_requirements:
            '200–299 µg/L may carry slight risk in susceptible groups; for pregnant women, 150–249 µg/L is adequate and 250–499 µg/L is above requirements.',
          excessive:
            '≥ 300 µg/L population median (≥ 500 µg/L in pregnancy) associated with higher risk of iodine-induced thyroid dysfunction; rule out recent kelp/contrast exposure.',
        } as Record<UrineIodineBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title:
              'Conversion Factor Basis (I = 126.90 g/mol · 1 µg/L ≈ 0.00788 µmol/L)',
            desc: `Calculated from iodine standard atomic weight ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol: 1 µg/L = 1/${IODINE_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L; 1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L; inversely 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L = 12.69 µg/dL.`,
          },
          {
            title: 'Population Median vs. Single Spot Urine Variability',
            desc: 'Over 90% of dietary iodine is excreted in urine within 24–48 hours. Because hydration status and day-to-day intake vary markedly, a single spot urine iodine value cannot diagnose individual iodine deficiency or excess.',
          },
          {
            title: 'Special Populations (Pregnancy & Lactation)',
            desc: 'WHO defines different median thresholds for pregnant women (< 150 µg/L insufficient, 150–249 µg/L adequate, 250–499 µg/L above requirements, ≥ 500 µg/L excessive) and lactating women / children < 2 years (< 100 µg/L insufficient).',
          },
          {
            title: 'Lab Variance & Medical Guidance for Supplementation',
            desc: 'Assay methods and reference intervals vary across laboratories. Never start or increase iodine supplements based solely on a single test; always consult a physician, especially if you have thyroid disease or are pregnant.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Iodine Unit Conversion Report',
        reportResultPrefix: 'Converted Urinary Iodine',
        reportBandPrefix: 'WHO Population Median Tier (Reference)',
        reportBasisLine: `Conversion Basis: I Atomic Weight = ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L · 1 µg/dL = 10 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
        reportDisclaimer:
          'Disclaimer: WHO tiers are for population median assessment; single random urine iodine fluctuates widely and cannot diagnose individual status alone. Pregnancy and special populations have different thresholds. Reference intervals vary by lab; supplementation must follow medical advice. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary iodine unit.',
          empty_value: 'Please enter a urinary iodine value.',
          invalid_value: 'Please enter a valid numeric urinary iodine value.',
          non_positive_value: 'Urinary iodine value must be greater than 0.',
          value_out_of_range: `Urinary iodine must be between ${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L (${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL, ${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L).`,
        } as Record<UrineIodineErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          'WHO の尿中ヨウ素区分（<20, 20–49, 50–99, 100–199, 200–299, ≥300 µg/L）は集団中央値による評価基準であり、単回の随時尿検査は水分摂取や直近の食事で大きく変動するため、単独で個人のヨウ素栄養状態を診断できません。妊娠中などは別基準が適用されます。基準範囲は検査機関により異なり、補充は必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          severe_15ugl: '15 µg/L（重度欠乏域 <20）',
          moderate_35ugl: '35 µg/L（中等度欠乏域）',
          mild_75ugl: '75 µg/L（軽度欠乏域）',
          adequate_150ugl: '150 µg/L（適正域）',
          above_25ugdl: '25 µg/dL（やや過剰域）',
          excessive_3umol: '3 µmol/L（過剰域）',
        } as Record<UrineIodinePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '尿中ヨウ素単位換算（µg/L ↔ µg/dL ↔ µmol/L）',
        unitLabel: '尿中ヨウ素 入力単位',
        inputLabel: '尿中ヨウ素 実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL · 1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `有効範囲: ${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L · 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
        resultsTitle: '換算結果と WHO 集団中央値参考区分',
        factorLabels: {
          ug_l: `1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
          ug_dl: `1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
          umol_l: `1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
        },
        spectrumTitle: 'WHO 集団中央値参考スケール (µg/L・区間分割)',
        deficientAlertTitle:
          data?.band === 'severe_deficiency'
            ? 'WHO 集団中央値区分: 重度不足域（< 20 µg/L）'
            : data?.band === 'moderate_deficiency'
              ? 'WHO 集団中央値区分: 中等度不足域（20–49 µg/L）'
              : 'WHO 集団中央値区分: 軽度不足域（50–99 µg/L）',
        deficientAlertBody:
          'この区分は集団中央値の疫学基準であり、個人の診断基準ではありません。随時尿のヨウ素濃度は水分量や前日・当日の食事で大きく変動するため、単独の結果で自己補充を行わず医師にご相談ください。',
        excessiveAlertTitle:
          data?.band === 'excessive'
            ? 'WHO 集団中央値区分: 過剰域（≥ 300 µg/L）'
            : 'WHO 集団中央値区分: 所要量超過域（200–299 µg/L）',
        excessiveAlertBody:
          data?.band === 'excessive'
            ? '300 µg/L 以上は WHO 一般集団中央値の過剰区分に該当します（妊娠中は ≥ 500 µg/L が過剰）。昆布・海藻類の直近摂取やヨード造影剤などで一時的に高値になることがあり、医師の指導に従って評価してください。'
            : '200–299 µg/L は一般集団中央値では所要量超過区分ですが、妊娠中の適正中央値は 150–249 µg/L と異なるため、対象者や臨床背景を踏まえて解釈してください。',
        populationNoticeTitle:
          '集団中央値基準・単回随時尿は変動大・妊娠中など特殊集団は別基準（補充は医師指導必須）',
        populationNoticeBody:
          'WHO 基準は集団中央値向けであり、単回の随時尿で個人のヨウ素状態を診断することはできません。妊娠中（適正中央値 150–249 µg/L）などでは基準が異なります。基準範囲は検査機関により異なり、本ツールは医師の判断に代わるものではありません。',
        bands: {
          severe_deficiency: '重度不足（< 20 µg/L）',
          moderate_deficiency: '中等度不足（20–49 µg/L）',
          mild_deficiency: '軽度不足（50–99 µg/L）',
          adequate: '適正（100–199 µg/L）',
          above_requirements: '所要量超過（200–299 µg/L）',
          excessive: '過剰（≥ 300 µg/L）',
        } as Record<UrineIodineBand, string>,
        refSectionTitle: 'WHO 集団尿中ヨウ素中央値の参考区分と対照表',
        refSectionSubtitle:
          'WHO による学齢児・一般集団の尿中ヨウ素中央値に基づく疫学評価基準です（妊娠中は 150–249 µg/L が適正中央値）。検査機関により基準範囲が異なる場合があります。',
        tableTitle: 'WHO 集団尿中ヨウ素中央値 参考区分対照表',
        colCategory: 'WHO 中央値区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmolL: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_deficiency: '重度不足',
          moderate_deficiency: '中等度不足',
          mild_deficiency: '軽度不足',
          adequate: '適正',
          above_requirements: '所要量超過',
          excessive: '過剰',
        } as Record<UrineIodineBand, string>,
        rowNotes: {
          severe_deficiency:
            '< 20 µg/L（集団中央値で重度ヨウ素欠乏を示唆。個人の単回結果だけで診断はできません）。',
          moderate_deficiency:
            '20–49 µg/L（集団中央値で中等度欠乏。個人の随時尿は飲水量・食事影響を考慮してください）。',
          mild_deficiency:
            '50–99 µg/L（一般集団中央値で軽度欠乏。妊娠中は < 150 µg/L が不足目安です）。',
          adequate:
            '100–199 µg/L（学齢児・一般成人の集団中央値における適正範囲）。',
          above_requirements:
            '200–299 µg/L（一般集団では所要量超過。妊娠中は 150–249 µg/L 適正、250–499 µg/L 超過目安）。',
          excessive:
            '≥ 300 µg/L（一般集団中央値で過剰。妊娠中は ≥ 500 µg/L。海藻摂取・造影剤などの影響に注意）。',
        } as Record<UrineIodineBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title:
              '換算係数口径（ヨウ素原子量 126.90 g/mol · 1 µg/L ≈ 0.00788 µmol/L）',
            desc: `ヨウ素原子量 ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol に基づき、1 µg/L = 1/${IODINE_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L、1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L、逆換算 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L = 12.69 µg/dL を採用しています。`,
          },
          {
            title: '集団中央値基準と単回随時尿の大きな個人内変動',
            desc: '摂取したヨウ素の大部分は 24–48 時間以内に尿中へ排泄されるため、直前の食事や尿量・水分摂取で大きく変動します。単回の随時尿値のみで個人のヨウ素過不足を診断することはできません。',
          },
          {
            title: '妊娠中・授乳中など特殊集団は別基準',
            desc: 'WHO では妊婦の尿中ヨウ素中央値として < 150 µg/L を不足、150–249 µg/L を適正、250–499 µg/L を所要量超過、≥ 500 µg/L を過剰と定めており、授乳婦・2 歳未満児も一般成人と基準が異なります。',
          },
          {
            title: '検査機関差とサプリ補充の医師指導必須',
            desc: '測定法や基準範囲は検査機関により異なります。甲状腺疾患の既往や妊娠中の方は特に、自己判断でヨウ素を補充・制限せず必ず医師の指示に従ってください。',
          },
        ],
        reportTitle: 'DevToolBox 尿中ヨウ素単位換算レポート',
        reportResultPrefix: '換算結果（尿中ヨウ素）',
        reportBandPrefix: 'WHO 集団中央値区分（参考）',
        reportBasisLine: `換算係数口径: I 原子量 = ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L · 1 µg/dL = 10 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
        reportDisclaimer:
          '免責事項: WHO 区分は集団中央値向けであり、単回随時尿の個人変動が大きいため単独で個人のヨウ素栄養状態を診断できません。妊娠中など特殊集団は基準が異なります。基準範囲は検査機関により異なり、補充は医師の指示に従ってください。医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中ヨウ素単位です。',
          empty_value: '尿中ヨウ素の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L（${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL、${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L）です。`,
        } as Record<UrineIodineErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        'WHO 尿碘分级（<20、20–49、50–99、100–199、200–299、≥300 µg/L）针对的是人群尿碘中位数评价，单次随机尿碘受饮水稀释与近期高碘饮食（如海带、紫菜）影响个体波动极大，不能单独用于诊断个人碘营养状态；孕期、哺乳期及婴幼儿等特殊人群参考标准不同；参考区间因实验室而异，碘剂补充须遵医嘱，本工具仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        severe_15ugl: '15 µg/L（重度缺乏 <20）',
        moderate_35ugl: '35 µg/L（中度缺乏 20–49）',
        mild_75ugl: '75 µg/L（轻度缺乏 50–99）',
        adequate_150ugl: '150 µg/L（适宜 100–199）',
        above_25ugdl: '25 µg/dL（超适宜 200–299）',
        excessive_3umol: '3 µmol/L（过量 ≥300）',
      } as Record<UrineIodinePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿碘三单位双向换算（µg/L ↔ µg/dL ↔ µmol/L）',
      unitLabel: '尿碘输入单位',
      inputLabel: '尿碘实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL · 1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
            : `有效范围：${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L · 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
      resultsTitle: '换算结果与 WHO 人群中位数分级定位',
      factorLabels: {
        ug_l: `1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
        ug_dl: `1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
        umol_l: `1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L`,
      },
      spectrumTitle: 'WHO 人群中位数刻度 (µg/L·分段刻度)',
      deficientAlertTitle:
        data?.band === 'severe_deficiency'
          ? '对应 WHO 人群中位数分级：重度缺乏（< 20 µg/L）'
          : data?.band === 'moderate_deficiency'
            ? '对应 WHO 人群中位数分级：中度缺乏（20–49 µg/L）'
            : '对应 WHO 人群中位数分级：轻度缺乏（50–99 µg/L）',
      deficientAlertBody:
        '该分级为 WHO 人群调查中位数参考标准，并非个人临床诊断阈值。单次随机尿碘受大量饮水稀释或短期膳食变动影响很大，不能单凭一次结果判定个人缺碘或自行盲目补碘，请结合多次检测与甲状腺功能由医生评估。',
      excessiveAlertTitle:
        data?.band === 'excessive'
          ? '对应 WHO 人群中位数分级：过量（≥ 300 µg/L）'
          : '对应 WHO 人群中位数分级：超适宜（200–299 µg/L）',
      excessiveAlertBody:
        data?.band === 'excessive'
          ? '≥ 300 µg/L 处于一般人群中位数“过量”参考档（孕期人群过量阈值为 ≥ 500 µg/L）。近期食用海带/紫菜、含碘营养剂或含碘造影剂可导致单次尿碘明显冲高，切勿自行剧烈限碘，应由医生复核评估。'
          : '200–299 µg/L 在一般人群中位数分级中属于“超适宜”（注：孕期妇女适宜中位数为 150–249 µg/L）。单次随机尿碘波动大，请结合人群类别与临床背景解读。',
      populationNoticeTitle:
        '针对人群中位数 · 单次随机尿碘波动大不能单独诊断个人状态 · 孕期标准不同 · 补充须遵医嘱',
      populationNoticeBody:
        'WHO 分级适用于人群中位数统计（学龄儿童/一般人群），不能仅凭单次随机尿碘直接诊断个人碘营养状况；孕妇（适宜中位数 150–249 µg/L）等特殊人群标准不同。各实验室检测方法与参考区间有差异，碘补充或调整须遵医嘱，本结果仅供参考，不能替代医生判断。',
      bands: {
        severe_deficiency: '重度缺乏（< 20 µg/L）',
        moderate_deficiency: '中度缺乏（20–49 µg/L）',
        mild_deficiency: '轻度缺乏（50–99 µg/L）',
        adequate: '适宜（100–199 µg/L）',
        above_requirements: '超适宜（200–299 µg/L）',
        excessive: '过量（≥ 300 µg/L）',
      } as Record<UrineIodineBand, string>,
      refSectionTitle: 'WHO 人群尿碘中位数分级参考与对照表',
      refSectionSubtitle:
        '以下为 WHO 学龄儿童及一般人群尿碘中位数（MUI）流行病学评价分级对照；孕妇、乳母等特殊人群标准不同（孕妇适宜中位数为 150–249 µg/L）。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      tableTitle: 'WHO 人群尿碘中位数分级对照表',
      colCategory: 'WHO 人群中位数分级',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colUmolL: 'µmol/L',
      colNote: '适用说明与注意事项（仅供参考）',
      rowLabels: {
        severe_deficiency: '重度缺乏',
        moderate_deficiency: '中度缺乏',
        mild_deficiency: '轻度缺乏',
        adequate: '适宜',
        above_requirements: '超适宜',
        excessive: '过量',
      } as Record<UrineIodineBand, string>,
      rowNotes: {
        severe_deficiency:
          '< 20 µg/L，人群中位数处于该区间提示人群重度碘缺乏；单次随机尿碘受尿液稀释影响大，不能单独确诊个人重度缺碘。',
        moderate_deficiency:
          '20–49 µg/L，人群中位数处于该区间提示人群中度碘缺乏；个人检测需排除饮水过多与近期低碘饮食波动。',
        mild_deficiency:
          '50–99 µg/L，一般人群中位数提示轻度碘缺乏；注意孕妇人群 < 150 µg/L 即属碘摄入不足。',
        adequate:
          '100–199 µg/L，一般人群（学龄儿童及非孕期成人）人群中位数碘营养适宜参考区间。',
        above_requirements:
          '200–299 µg/L，一般人群中位数超适宜；孕妇人群 150–249 µg/L 为适宜、250–499 µg/L 为超适宜，标准不同。',
        excessive:
          '≥ 300 µg/L，一般人群中位数过量（孕妇 ≥ 500 µg/L 为过量），可能增加易感人群甲状腺功能异常风险；注意排查海藻饮食或含碘造影剂干扰。',
      } as Record<UrineIodineBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title:
            '换算系数口径（碘原子量 126.90 g/mol · 1 µg/L ≈ 0.00788 µmol/L）',
          desc: `按碘（I）原子量 ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = 1/${IODINE_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L（约 0.00788 µmol/L）；1 µg/dL = ${URINE_IODINE_UG_L_PER_UG_DL} µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L（约 0.0788 µmol/L）；反向 1 µmol/L = ${URINE_IODINE_UG_L_PER_UMOL.toFixed(2)} µg/L = 12.69 µg/dL。`,
        },
        {
          title: '针对人群中位数 · 单次随机尿碘波动大',
          desc: '膳食摄入的碘约 90% 以上在 24–48 小时内经尿排出，因此单次随机尿碘受当日饮水量、出汗及海产品/碘盐摄入波动极大。WHO 分级专门用于评价人群中位数，不能单独诊断个人碘营养状态。',
        },
        {
          title: '孕期等特殊人群标准不同',
          desc: '妊娠期需满足母体及胎儿甲状腺激素需求，WHO 对孕妇人群的尿碘中位数评价标准为：< 150 µg/L 不足、150–249 µg/L 适宜、250–499 µg/L 超适宜、≥ 500 µg/L 过量；哺乳期及 2 岁以下婴幼儿标准亦与普通成人不同。',
        },
        {
          title: '实验室参考区间差异 · 补充须遵医嘱',
          desc: '不同实验室测定方法（如砷铈催化分光光度法、ICP-MS）与参考区间存在差异。盲目大剂量补碘或过度忌碘均可能诱发或加重甲状腺功能异常，补充须遵医嘱，本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿碘单位换算报告',
      reportResultPrefix: '尿碘换算结果',
      reportBandPrefix: 'WHO 人群中位数分级定位（仅供参考）',
      reportBasisLine: `换算系数口径：碘原子量 = ${IODINE_ATOMIC_WEIGHT.toFixed(2)} g/mol · 1 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_L.toFixed(5)} µmol/L · 1 µg/dL = 10 µg/L ≈ ${URINE_IODINE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
      reportDisclaimer:
        '免责声明：WHO 尿碘分级针对人群中位数，单次随机尿碘个体波动大，不能单独诊断个人碘营养状态；孕期等特殊人群标准不同，补充须遵医嘱。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿碘单位。',
        empty_value: '请输入尿碘数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿碘数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_URINE_IODINE_UG_L}–${MAX_URINE_IODINE_UG_L} µg/L（${MIN_URINE_IODINE_UG_DL}–${MAX_URINE_IODINE_UG_DL} µg/dL，${MIN_URINE_IODINE_UMOL_L}–${MAX_URINE_IODINE_UMOL_L} µmol/L）。`,
      } as Record<UrineIodineErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: UrineIodineUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineIodine(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineIodinePreset) => {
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
      `  µg/L:   ${data.ugL.toFixed(1)} µg/L`,
      `  µg/dL:  ${data.ugDl.toFixed(2)} µg/dL`,
      `  µmol/L: ${data.umolL.toFixed(4)} µmol/L`,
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
                {URINE_IODINE_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-iodine-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-iodine-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_IODINE_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      {data.ugL.toFixed(1)}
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
                      {data.ugDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(4)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.umol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugL.toFixed(1)} µg/L ({data.ugDl.toFixed(2)} µg/dL ·{' '}
                      {data.umolL.toFixed(4)} µmol/L)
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
                {data.isDeficientRange && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      data.band === 'severe_deficiency'
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
                        : data.band === 'moderate_deficiency'
                          ? 'border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/35 text-orange-800 dark:text-orange-200'
                          : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        data.band === 'severe_deficiency'
                          ? 'text-rose-600 dark:text-rose-400'
                          : data.band === 'moderate_deficiency'
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.deficientAlertTitle}
                      </div>
                      <p className="leading-relaxed">{ui.deficientAlertBody}</p>
                    </div>
                  </div>
                )}

                {data.isExcessiveRange && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      data.band === 'excessive'
                        ? 'border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/35 text-purple-800 dark:text-purple-200'
                        : 'border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/35 text-sky-800 dark:text-sky-200'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        data.band === 'excessive'
                          ? 'text-purple-600 dark:text-purple-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.excessiveAlertTitle}
                      </div>
                      <p className="leading-relaxed">{ui.excessiveAlertBody}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {ui.populationNoticeTitle}
                    </div>
                    <p className="leading-relaxed">
                      {ui.populationNoticeBody}
                    </p>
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

        {/* WHO Reference Intervals Table */}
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
                    <th className="py-2 pr-3 font-medium">{ui.colUmolL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {URINE_IODINE_REFERENCE_RANGES.map(row => {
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
                          {row.umolLRange}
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
