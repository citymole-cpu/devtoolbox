import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ALBUMIN_CORRECTION_SLOPE,
  ALBUMIN_REFERENCE_G_DL,
  CALCIUM_MEQ_PER_MG_DL,
  CALCIUM_MEQ_PER_MMOL,
  CALCIUM_MILD_HIGH_MAX_MG_DL,
  CALCIUM_MMOL_PER_MG_DL,
  CALCIUM_MODERATE_HIGH_MAX_MG_DL,
  CALCIUM_NORMAL_HIGH_MG_DL,
  CALCIUM_NORMAL_LOW_MG_DL,
  CALCIUM_REFERENCE_RANGES,
  CALCIUM_SEVERE_LOW_MAX_MG_DL,
  MAX_ALBUMIN_G_DL,
  MAX_ALBUMIN_G_L,
  MAX_CALCIUM_MEQ_L,
  MAX_CALCIUM_MG_DL,
  MAX_CALCIUM_MMOL_L,
  MIN_ALBUMIN_G_DL,
  MIN_ALBUMIN_G_L,
  MIN_CALCIUM_MEQ_L,
  MIN_CALCIUM_MG_DL,
  MIN_CALCIUM_MMOL_L,
  convertAlbumin,
  convertCalcium,
  parseAndCalculateCalcium,
  type AlbuminUnit,
  type CalciumBand,
  type CalciumErrorCode,
  type CalciumUnit,
} from '../../lib/calciumConverter'
import {
  Activity,
  AlertCircle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react'

interface CalciumPreset {
  id: 'normal_94mg' | 'hypoalb_masked' | 'mild_28mmol' | 'crisis_145mg'
  unit: CalciumUnit
  value: string
  albuminUnit: AlbuminUnit
  albumin: string
}

const PRESETS: readonly CalciumPreset[] = [
  { id: 'normal_94mg', unit: 'mg_dl', value: '9.4', albuminUnit: 'g_dl', albumin: '' },
  { id: 'hypoalb_masked', unit: 'mg_dl', value: '8.0', albuminUnit: 'g_dl', albumin: '2.5' },
  { id: 'mild_28mmol', unit: 'mmol_l', value: '2.80', albuminUnit: 'g_l', albumin: '' },
  { id: 'crisis_145mg', unit: 'mg_dl', value: '14.5', albuminUnit: 'g_dl', albumin: '' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<CalciumBand, string> = {
  severe_low:
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800',
  low: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_high:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  moderate_high:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  severe_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: CalciumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 18

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_CALCIUM_MG_DL,
    max: CALCIUM_SEVERE_LOW_MAX_MG_DL,
    startPct: 0,
    widthPct: 14,
    color: 'bg-indigo-500',
    title: '< 7.0',
  },
  {
    band: 'low',
    min: CALCIUM_SEVERE_LOW_MAX_MG_DL,
    max: CALCIUM_NORMAL_LOW_MG_DL,
    startPct: 14,
    widthPct: 16,
    color: 'bg-sky-400',
    title: '7.0 – 8.4',
  },
  {
    band: 'normal',
    min: CALCIUM_NORMAL_LOW_MG_DL,
    max: CALCIUM_NORMAL_HIGH_MG_DL,
    startPct: 30,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '8.5 – 10.5',
  },
  {
    band: 'mild_high',
    min: CALCIUM_NORMAL_HIGH_MG_DL,
    max: CALCIUM_MILD_HIGH_MAX_MG_DL,
    startPct: 56,
    widthPct: 15,
    color: 'bg-amber-400',
    title: '10.6 – 11.9',
  },
  {
    band: 'moderate_high',
    min: CALCIUM_MILD_HIGH_MAX_MG_DL,
    max: CALCIUM_MODERATE_HIGH_MAX_MG_DL,
    startPct: 71,
    widthPct: 15,
    color: 'bg-orange-400',
    title: '12.0 – 13.9',
  },
  {
    band: 'severe_high',
    min: CALCIUM_MODERATE_HIGH_MAX_MG_DL,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 86,
    widthPct: 14,
    color: 'bg-rose-600',
    title: '≥ 14.0',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '2.0' },
  { pct: 14, label: '7.0' },
  { pct: 30, label: '8.5' },
  { pct: 56, label: '10.5' },
  { pct: 71, label: '12.0' },
  { pct: 86, label: '14.0' },
  { pct: 100, label: '18+' },
]

function computeGaugePct(mgDl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mgDl <= seg.max + 1e-9 || seg.band === 'severe_high') {
      const span = seg.max - seg.min
      const ratio = span > 0 ? Math.max(0, Math.min(1, (mgDl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const CALCIUM_UNIT_OPTIONS: readonly { id: CalciumUnit; label: string }[] = [
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'mmol_l', label: 'mmol/L' },
  { id: 'meq_l', label: 'mEq/L' },
]

const ALBUMIN_UNIT_OPTIONS: readonly { id: AlbuminUnit; label: string }[] = [
  { id: 'g_dl', label: 'g/dL' },
  { id: 'g_l', label: 'g/L' },
]

export default function CalciumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<CalciumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)
  const [albuminUnit, setAlbuminUnit] = useState<AlbuminUnit>(DEFAULT_PRESET.albuminUnit)
  const [albumin, setAlbumin] = useState<string>(DEFAULT_PRESET.albumin)

  const result = useMemo(
    () => parseAndCalculateCalcium({ value, unit, albumin, albuminUnit }),
    [value, unit, albumin, albuminUnit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Ranges Vary',
        disclaimerBody:
          'Adult serum total calcium reference intervals vary across laboratories and assay methods (commonly 8.5–10.5 mg/dL or 2.12–2.62 mmol/L; some labs use 8.6–10.2 mg/dL or 2.15–2.55 mmol/L). Because ~40% of total calcium binds to albumin, Payne albumin correction can assist when albumin is low (< 4.0 g/dL), but ionized calcium is preferred in acid-base disturbances, critical illness, or suspected dysproteinemia.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_94mg: '9.4 mg/dL (Normal)',
          hypoalb_masked: '8.0 mg/dL + Alb 2.5 g/dL',
          mild_28mmol: '2.80 mmol/L (Mild High)',
          crisis_145mg: '14.5 mg/dL (Severe High)',
        } as Record<CalciumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Total Calcium Converter (mg/dL ↔ mmol/L ↔ mEq/L)',
        unitLabel: 'Calcium Input Unit',
        inputLabel: 'Serum Total Calcium Value',
        inputHint:
          unit === 'mg_dl'
            ? `Valid range: ${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL · 1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L = ${CALCIUM_MEQ_PER_MG_DL} mEq/L`
            : unit === 'mmol_l'
              ? `Valid range: ${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L · 1 mmol/L = ${CALCIUM_MEQ_PER_MMOL} mEq/L`
              : `Valid range: ${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L`,
        albuminSectionLabel: 'Serum Albumin (Optional · for Corrected Calcium)',
        albuminClear: 'Clear',
        albuminPlaceholder: albuminUnit === 'g_dl' ? 'e.g. 3.5 (optional)' : 'e.g. 35 (optional)',
        albuminHint:
          albuminUnit === 'g_dl'
            ? `Optional (${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL): Corrected Ca = Measured Ca + 0.8 × (4.0 − Albumin)`
            : `Optional (${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L): 1 g/dL = 10 g/L · Corrected Ca = Measured Ca + 0.8 × (4.0 − Albumin g/dL)`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mg_dl: `mmol/L ÷ ${CALCIUM_MMOL_PER_MG_DL}`,
          mmol_l: `1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L`,
          meq_l: `mmol/L × ${CALCIUM_MEQ_PER_MMOL} (Ca²⁺)`,
        },
        spectrumTitle: 'Measured Reference Scale (mg/dL, piecewise)',
        correctedTitle: 'Albumin-Corrected Total Calcium (Payne Formula)',
        correctedFormulaLabel: 'Adjustment',
        correctedHyperAlbNote:
          'Albumin > 4.0 g/dL: Payne correction is primarily validated for hypoalbuminemia (< 4.0 g/dL); interpret downward adjustment cautiously with a clinician.',
        bands: {
          severe_low: 'Severe Hypocalcemia Range (< 7.0 mg/dL)',
          low: 'Mild–Moderate Low Range (7.0–8.4 mg/dL)',
          normal: 'Within Typical Adult Reference (8.5–10.5 mg/dL)',
          mild_high: 'Mild Elevation Range (10.6–11.9 mg/dL)',
          moderate_high: 'Moderate Elevation Range (12.0–13.9 mg/dL)',
          severe_high: 'Severe Elevation Range (≥ 14.0 mg/dL)',
        } as Record<CalciumBand, string>,
        refSectionTitle: 'Common Adult Serum Total Calcium Reference Intervals & Tiers',
        refSectionSubtitle:
          'Reference intervals vary across laboratories and populations (e.g., 8.5–10.5 mg/dL, 8.6–10.2 mg/dL, or 2.11–2.52 mmol/L). Always compare with your laboratory report and consult a physician.',
        tableTitle: 'Adult Serum Total Calcium Reference & Tier Table',
        colCategory: 'Tier / Category',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          severe_low: 'Severe Low Range',
          low: 'Mild–Moderate Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild Elevation Range',
          moderate_high: 'Moderate Elevation Range',
          severe_high: 'Severe Elevation Range',
        } as Record<CalciumBand, string>,
        rowNotes: {
          severe_low: 'Markedly below normal; high risk of neuromuscular irritability/tetany or arrhythmia—urgent medical evaluation needed.',
          low: 'Mild to moderate hypocalcemia range; check albumin-corrected calcium, ionized calcium, Mg, PTH, and vitamin D.',
          normal: 'Typical adult total calcium interval (note: some labs define normal as 8.6–10.2 mg/dL or 2.11–2.52 mmol/L).',
          mild_high: 'Mild hypercalcemia range; often asymptomatic or mild symptoms—evaluate PTH, vitamin D, medications, and hydration.',
          moderate_high: 'Moderately elevated serum calcium; prompt physician workup recommended.',
          severe_high: 'Severe hypercalcemia / potential hypercalcemic crisis range; seek urgent medical care.',
        } as Record<CalciumBand, string>,
        formulaSectionTitle: 'Conversion Factors & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Clinical Conversion Basis',
            desc: `Calcium atomic weight is ~40.08 g/mol with valence +2 (Ca²⁺). Therefore 1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L = ${CALCIUM_MEQ_PER_MMOL * CALCIUM_MMOL_PER_MG_DL} mEq/L, and 1 mmol/L = 2 mEq/L ≈ 4.008 mg/dL.`,
          },
          {
            title: 'Payne Albumin-Corrected Calcium',
            desc: `Corrected Ca (mg/dL) = Measured Ca (mg/dL) + ${ALBUMIN_CORRECTION_SLOPE} × (${ALBUMIN_REFERENCE_G_DL.toFixed(1)} − Albumin [g/dL]). Useful when albumin is low (< 4.0 g/dL), as low albumin lowers total calcium without necessarily lowering biologically active ionized calcium.`,
          },
          {
            title: 'Total vs. Ionized Calcium',
            desc: 'Total calcium includes protein-bound (~40%), complexed (~10%), and free ionized (~50%) fractions. Acid-base shifts alter protein binding; in ICU/critical care, renal failure, or abnormal proteins, direct ionized calcium measurement is more reliable.',
          },
          {
            title: 'Lab Reference Intervals Vary',
            desc: 'Hospital laboratories use slightly different reference limits depending on analyzer and population (e.g., 8.5–10.5 mg/dL, 8.6–10.2 mg/dL, or 2.11–2.52 mmol/L). Pediatric and neonatal intervals differ from adult values.',
          },
        ],
        reportTitle: 'DevToolBox Serum Total Calcium Conversion Report',
        reportMeasuredPrefix: 'Measured Total Calcium',
        reportBandPrefix: 'Measured Tier',
        reportAlbuminPrefix: 'Serum Albumin',
        reportCorrectedPrefix: 'Albumin-Corrected Calcium',
        reportCorrectedBandPrefix: 'Corrected Tier',
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by laboratory. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported calcium unit.',
          empty_value: 'Please enter a serum total calcium value.',
          invalid_value: 'Please enter a valid numeric calcium value.',
          non_positive_value: 'Calcium value must be greater than 0.',
          value_out_of_range: `Calcium must be between ${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL (${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L / ${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L).`,
          invalid_albumin_unit: 'Unsupported albumin unit.',
          invalid_albumin: 'Please enter a valid numeric albumin value.',
          non_positive_albumin: 'Albumin value must be greater than 0.',
          albumin_out_of_range: `Albumin must be between ${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL (${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L).`,
        } as Record<CalciumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の血清総カルシウム基準範囲は検査機関や測定法により異なります（一般的に 8.5–10.5 mg/dL または 2.12–2.62 mmol/L、施設により 8.8–10.1 mg/dL など）。総カルシウムの約40%はアルブミンと結合しているため、低アルブミン血症（< 4.0 g/dL）では Payne 補正式が参考にされますが、酸塩基平衡異常や重症例ではイオン化カルシウム測定が推奨されます。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_94mg: '9.4 mg/dL（正常例）',
          hypoalb_masked: '8.0 mg/dL + Alb 2.5 g/dL',
          mild_28mmol: '2.80 mmol/L（軽度高値）',
          crisis_145mg: '14.5 mg/dL（高度高値）',
        } as Record<CalciumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清総カルシウム 単位換算（mg/dL ↔ mmol/L ↔ mEq/L）',
        unitLabel: 'カルシウム入力単位',
        inputLabel: '血清総カルシウム実測値',
        inputHint:
          unit === 'mg_dl'
            ? `有効範囲: ${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL · 1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L = ${CALCIUM_MEQ_PER_MG_DL} mEq/L`
            : unit === 'mmol_l'
              ? `有効範囲: ${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L · 1 mmol/L = ${CALCIUM_MEQ_PER_MMOL} mEq/L`
              : `有効範囲: ${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L`,
        albuminSectionLabel: '血清アルブミン（任意・補正カルシウム計算用）',
        albuminClear: 'クリア',
        albuminPlaceholder: albuminUnit === 'g_dl' ? '例: 3.5（任意）' : '例: 35（任意）',
        albuminHint:
          albuminUnit === 'g_dl'
            ? `任意入力 (${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL): 補正Ca = 実測Ca + 0.8 × (4.0 − Alb g/dL)`
            : `任意入力 (${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L): 1 g/dL = 10 g/L · 補正Ca = 実測Ca + 0.8 × (4.0 − Alb g/dL)`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mg_dl: `mmol/L ÷ ${CALCIUM_MMOL_PER_MG_DL}`,
          mmol_l: `1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L`,
          meq_l: `mmol/L × ${CALCIUM_MEQ_PER_MMOL} (Ca²⁺)`,
        },
        spectrumTitle: '実測値 参考スケール (mg/dL・区間分割)',
        correctedTitle: 'アルブミン補正カルシウム（Payne 式）',
        correctedFormulaLabel: '補正量',
        correctedHyperAlbNote:
          'Alb > 4.0 g/dL: Payne 補正式は主に低アルブミン血症（< 4.0 g/dL）向けに設計されています。下方補正は慎重に医師と評価してください。',
        bands: {
          severe_low: '重度低カルシウム域（< 7.0 mg/dL）',
          low: '軽〜中等度低値域（7.0–8.4 mg/dL）',
          normal: '一般的な成人参考範囲内（8.5–10.5 mg/dL）',
          mild_high: '軽度高カルシウム域（10.6–11.9 mg/dL）',
          moderate_high: '中等度高カルシウム域（12.0–13.9 mg/dL）',
          severe_high: '高度高カルシウム域（≥ 14.0 mg/dL）',
        } as Record<CalciumBand, string>,
        refSectionTitle: '成人 血清総カルシウムの一般的な参考範囲と区分',
        refSectionSubtitle:
          '施設や試薬により基準範囲は異なります（例: 8.5–10.5 mg/dL、8.8–10.1 mg/dL、2.12–2.62 mmol/L 等）。必ず検査表の基準値をご確認の上、医師にご相談ください。',
        tableTitle: '成人 血清総カルシウム 参考範囲・区分対照表',
        colCategory: '参考区分',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_low: '重度低値域',
          low: '軽〜中等度低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽度高値域',
          moderate_high: '中等度高値域',
          severe_high: '重度高値域',
        } as Record<CalciumBand, string>,
        rowNotes: {
          severe_low: '著明な低値です。テタニーや不整脈のリスクがあり速やかな医師の評価が必要です。',
          low: '軽度〜中等度の低値域です。アルブミン補正Ca、イオン化Ca、Mg、PTH、ビタミンD等の確認が検討されます。',
          normal: '一般的な成人参考範囲の目安です（検査機関により上限・下限は前後します）。',
          mild_high: '軽度高値域です。PTH、ビタミンD、服用薬剤、脱水などの評価が検討されます。',
          moderate_high: '中等度の上昇です。早めの医療機関受診・精査が推奨されます。',
          severe_high: '著明な高値（高カルシウム血症クリーゼ域）です。速やかな受診が必要です。',
        } as Record<CalciumBand, string>,
        formulaSectionTitle: '換算係数と臨床上の注意点',
        caveats: [
          {
            title: '標準換算係数（Ca²⁺ 口径）',
            desc: `カルシウム原子量は約 40.08 g/mol、価数 +2（Ca²⁺）のため、1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L = ${CALCIUM_MEQ_PER_MG_DL} mEq/L、1 mmol/L = 2 mEq/L ≈ 4.008 mg/dL となります。`,
          },
          {
            title: 'Payne アルブミン補正カルシウム式',
            desc: `補正Ca (mg/dL) = 実測Ca (mg/dL) + ${ALBUMIN_CORRECTION_SLOPE} × (${ALBUMIN_REFERENCE_G_DL.toFixed(1)} − アルブミン [g/dL])。低アルブミン血症で見かけ上低くなった総カルシウムを補正する目安として用いられます。`,
          },
          {
            title: '総カルシウムとイオン化カルシウム',
            desc: '血中総カルシウムは蛋白結合型（約40%）・複合体型（約10%）・遊離イオン化Ca（約50%）で構成されます。酸塩基異常、重症病態、腎不全などではイオン化Caの直接測定がより正確です。',
          },
          {
            title: '検査機関差・小児との違い',
            desc: '基準範囲は検査機関により異なります（例: 8.5–10.5 mg/dL、8.8–10.1 mg/dL 等）。小児・新生児には成人と異なる年齢別基準が用いられます。',
          },
        ],
        reportTitle: 'DevToolBox 血清総カルシウム単位換算レポート',
        reportMeasuredPrefix: '実測総カルシウム',
        reportBandPrefix: '実測参考区分',
        reportAlbuminPrefix: '血清アルブミン',
        reportCorrectedPrefix: 'アルブミン補正カルシウム',
        reportCorrectedBandPrefix: '補正後参考区分',
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のカルシウム単位です。',
          empty_value: '血清総カルシウム値を入力してください。',
          invalid_value: '有効なカルシウム数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL（${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L / ${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L）です。`,
          invalid_albumin_unit: '未対応のアルブミン単位です。',
          invalid_albumin: '有効なアルブミン数値を入力してください。',
          non_positive_albumin: 'アルブミン値は 0 より大きい数値を入力してください。',
          albumin_out_of_range: `アルブミンの有効範囲は ${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL（${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L）です。`,
        } as Record<CalciumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人血清总钙参考区间因医院实验室与检测方法而异（常见为 8.5–10.5 mg/dL 或 2.12–2.62 mmol/L，部分实验室如 WS/T 404.6 为 2.11–2.52 mmol/L）。由于约 40% 血钙与白蛋白结合，低白蛋白血症（< 4.0 g/dL）时可参考 Payne 校正钙公式估算；但在酸碱失衡、危重症或异常蛋白血症时，应以游离（离子）钙检测与医生判断为准。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_94mg: '9.4 mg/dL（常见正常）',
        hypoalb_masked: '8.0 mg/dL + 白蛋白 2.5 g/dL',
        mild_28mmol: '2.80 mmol/L（轻度偏高）',
        crisis_145mg: '14.5 mg/dL（重度偏高）',
      } as Record<CalciumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清总钙单位三向换算（mg/dL ↔ mmol/L ↔ mEq/L）',
      unitLabel: '血钙输入单位',
      inputLabel: '血清总钙实测值',
      inputHint:
        unit === 'mg_dl'
          ? `有效范围：${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL · 1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L = ${CALCIUM_MEQ_PER_MG_DL} mEq/L`
          : unit === 'mmol_l'
            ? `有效范围：${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L · 1 mmol/L = ${CALCIUM_MEQ_PER_MMOL} mEq/L`
            : `有效范围：${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L`,
      albuminSectionLabel: '血清白蛋白（可选 · 用于计算校正钙）',
      albuminClear: '清空',
      albuminPlaceholder: albuminUnit === 'g_dl' ? '如 3.5（可留空）' : '如 35（可留空）',
      albuminHint:
        albuminUnit === 'g_dl'
          ? `选填（${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL）：校正钙 = 实测钙 + 0.8 × (4.0 − 白蛋白 g/dL)`
          : `选填（${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L）：1 g/dL = 10 g/L · 校正钙 = 实测钙 + 0.8 × (4.0 − 白蛋白 g/dL)`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mg_dl: `mmol/L ÷ ${CALCIUM_MMOL_PER_MG_DL}`,
        mmol_l: `1 mg/dL = ${CALCIUM_MMOL_PER_MG_DL} mmol/L`,
        meq_l: `mmol/L × ${CALCIUM_MEQ_PER_MMOL} (二价 Ca²⁺)`,
      },
      spectrumTitle: '实测值参考刻度 (mg/dL·分段刻度)',
      correctedTitle: '白蛋白校正钙估算（Payne 公式）',
      correctedFormulaLabel: '校正差值',
      correctedHyperAlbNote:
        '白蛋白 > 4.0 g/dL：Payne 校正公式主要适用于低白蛋白血症（< 4.0 g/dL），白蛋白偏高时的下调结果仅供参考，请由医生结合临床评估。',
      bands: {
        severe_low: '重度偏低参考区间（< 7.0 mg/dL）',
        low: '轻中度偏低参考区间（7.0–8.4 mg/dL）',
        normal: '成人常见正常参考区间（8.5–10.5 mg/dL）',
        mild_high: '轻度偏高参考区间（10.6–11.9 mg/dL）',
        moderate_high: '中度偏高参考区间（12.0–13.9 mg/dL）',
        severe_high: '重度偏高参考区间（≥ 14.0 mg/dL）',
      } as Record<CalciumBand, string>,
      refSectionTitle: '成人血清总钙常见参考区间分级与对照表',
      refSectionSubtitle:
        '参考区间因实验室仪器与人群标准而异（常见如 8.5–10.5 mg/dL、8.6–10.2 mg/dL 或中国 WS/T 404.6 的 2.11–2.52 mmol/L）。请以化验单所附区间为准，并由医生综合判断。',
      tableTitle: '成人血清总钙常见参考分级对照表',
      colCategory: '参考分级',
      colMgDl: 'mg/dL',
      colMmol: 'mmol/L',
      colMeq: 'mEq/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        severe_low: '重度偏低区间',
        low: '轻中度偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻度偏高区间',
        moderate_high: '中度偏高区间',
        severe_high: '重度偏高区间',
      } as Record<CalciumBand, string>,
      rowNotes: {
        severe_low: '显著低于常规下限，可能伴手足搐搦或心律风险，需尽快就医评估。',
        low: '轻中度偏低，须结合白蛋白校正钙、离子钙、血镁、PTH 与维生素D综合评估。',
        normal: '成人常见参考区间范围（部分实验室上限为 10.2 mg/dL 或 2.52 mmol/L）。',
        mild_high: '轻度升高，建议医生排查甲状旁腺功能、维生素D、用药及脱水等因素。',
        moderate_high: '中度升高，建议及时就医完善进一步检查。',
        severe_high: '显著升高（高钙危象风险区间），须立即就医处理。',
      } as Record<CalciumBand, string>,
      formulaSectionTitle: '换算口径与临床注意事项',
      caveats: [
        {
          title: '精确换算口径（Ca²⁺）',
          desc: `钙原子量约 40.08 g/mol、价态 +2（Ca²⁺），标准临床换算取 1 mg/dL ≈ ${CALCIUM_MMOL_PER_MG_DL} mmol/L ≈ ${CALCIUM_MEQ_PER_MG_DL} mEq/L；且 1 mmol/L = 2 mEq/L ≈ 4.008 mg/dL。`,
        },
        {
          title: '白蛋白校正钙公式（Payne）',
          desc: `校正钙 (mg/dL) = 实测钙 (mg/dL) + ${ALBUMIN_CORRECTION_SLOPE} × (${ALBUMIN_REFERENCE_G_DL.toFixed(1)} − 白蛋白 [g/dL])。当白蛋白偏低（< 4.0 g/dL）时，结合钙减少会使总钙假性偏低，校正钙可作初步参考。`,
        },
        {
          title: '总钙与游离（离子）钙的区别',
          desc: '血清总钙由蛋白结合钙（约 40%）、小分子络合钙（约 10%）与具有生理活性的游离离子钙（约 50%）组成。酸碱紊乱、危重症或肾衰时，直接测离子钙（常规约 1.12–1.32 mmol/L）更准确。',
        },
        {
          title: '参考区间因实验室与年龄而异',
          desc: '不同医院与试剂盒的参考上下限略有差别，儿童与青少年生长期参考区间亦与成人不同。本工具仅供参考，不能替代医生诊断。',
        },
      ],
      reportTitle: 'DevToolBox 血清总钙单位换算报告',
      reportMeasuredPrefix: '实测总钙',
      reportBandPrefix: '实测参考定位',
      reportAlbuminPrefix: '血清白蛋白',
      reportCorrectedPrefix: '白蛋白校正钙',
      reportCorrectedBandPrefix: '校正参考定位',
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血钙单位。',
        empty_value: '请输入血清总钙数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血钙数值必须大于 0。',
        value_out_of_range: `请输入有效血钙范围：${MIN_CALCIUM_MG_DL}–${MAX_CALCIUM_MG_DL} mg/dL（${MIN_CALCIUM_MMOL_L}–${MAX_CALCIUM_MMOL_L} mmol/L / ${MIN_CALCIUM_MEQ_L}–${MAX_CALCIUM_MEQ_L} mEq/L）。`,
        invalid_albumin_unit: '不支持的白蛋白单位。',
        invalid_albumin: '请输入有效的白蛋白数值。',
        non_positive_albumin: '白蛋白数值必须大于 0。',
        albumin_out_of_range: `白蛋白有效范围：${MIN_ALBUMIN_G_DL}–${MAX_ALBUMIN_G_DL} g/dL（${MIN_ALBUMIN_G_L}–${MAX_ALBUMIN_G_L} g/L）。`,
      } as Record<CalciumErrorCode, string>,
    }
  }, [language, unit, albuminUnit])

  const handleUnitSwitch = (nextUnit: CalciumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertCalcium(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const handleAlbuminUnitSwitch = (nextUnit: AlbuminUnit) => {
    if (nextUnit === albuminUnit) return
    const trimmed = albumin.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertAlbumin(parsed, albuminUnit, nextUnit)
      setAlbumin(nextUnit === 'g_dl' ? converted.toFixed(2) : converted.toFixed(1))
    }
    setAlbuminUnit(nextUnit)
  }

  const applyPreset = (preset: CalciumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
    setAlbuminUnit(preset.albuminUnit)
    setAlbumin(preset.albumin)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawMgDl)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportMeasuredPrefix}:`,
      `  mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `  mmol/L: ${data.mmolL.toFixed(2)} mmol/L`,
      `  mEq/L:  ${data.meqL.toFixed(2)} mEq/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
    ]
    if (data.corrected) {
      lines.push(
        '------------------------------',
        `${ui.reportAlbuminPrefix}: ${data.corrected.albuminGDl.toFixed(2)} g/dL (${data.corrected.albuminGL.toFixed(1)} g/L)`,
        `${ui.reportCorrectedPrefix}:`,
        `  mg/dL:  ${data.corrected.mgDl.toFixed(2)} mg/dL`,
        `  mmol/L: ${data.corrected.mmolL.toFixed(2)} mmol/L`,
        `  mEq/L:  ${data.corrected.meqL.toFixed(2)} mEq/L`,
        `${ui.reportCorrectedBandPrefix}: ${ui.bands[data.corrected.band]}`
      )
    }
    lines.push('------------------------------', ui.reportDisclaimer)
    return lines.join('\n')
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

            {/* Calcium Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CALCIUM_UNIT_OPTIONS.map(opt => (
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

            {/* Calcium Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="calcium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="calcium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {CALCIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {/* Optional Albumin Input */}
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="calcium-albumin-input"
                  className="text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  {ui.albuminSectionLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {ALBUMIN_UNIT_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleAlbuminUnitSwitch(opt.id)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium transition-colors ${
                        albuminUnit === opt.id
                          ? 'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                          : 'bg-white dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    id="calcium-albumin-input"
                    type="number"
                    inputMode="decimal"
                    step={albuminUnit === 'g_dl' ? '0.1' : '1'}
                    placeholder={ui.albuminPlaceholder}
                    value={albumin}
                    onChange={e => setAlbumin(e.target.value)}
                    className="input-field pr-16 font-mono text-base"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                    {ALBUMIN_UNIT_OPTIONS.find(u => u.id === albuminUnit)?.label}
                  </span>
                </div>
                {albumin.trim() && (
                  <button
                    type="button"
                    onClick={() => setAlbumin('')}
                    aria-label={ui.albuminClear}
                    title={ui.albuminClear}
                    className="btn-ghost btn-sm inline-flex items-center gap-1 px-2.5 py-2"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{ui.albuminClear}</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-400">{ui.albuminHint}</p>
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
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mmol_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'meq_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mEq/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.meqL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.meq_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.mgDl.toFixed(2)} mg/dL ({data.mmolL.toFixed(2)} mmol/L)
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

                {/* Albumin-Corrected Calcium Panel */}
                {data.corrected && (
                  <div className="rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/40 dark:bg-brand-950/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.correctedTitle}
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[data.corrected.band]}`}
                      >
                        {ui.bands[data.corrected.band]}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-2.5">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">mg/dL</div>
                        <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                          {data.corrected.mgDl.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-2.5">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">mmol/L</div>
                        <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                          {data.corrected.mmolL.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-gray-200/80 dark:border-gray-700/80 bg-white dark:bg-gray-900/70 p-2.5">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">mEq/L</div>
                        <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                          {data.corrected.meqL.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs font-mono text-gray-600 dark:text-gray-400">
                      {ui.correctedFormulaLabel}:{' '}
                      {data.corrected.deltaMgDl >= 0 ? '+' : ''}
                      {data.corrected.deltaMgDl.toFixed(2)} mg/dL (0.8 × (4.0 −{' '}
                      {data.corrected.albuminGDl.toFixed(2)}))
                    </div>

                    {data.corrected.isHyperalbuminemia && (
                      <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                        {ui.correctedHyperAlbNote}
                      </p>
                    )}
                  </div>
                )}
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
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMmol}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMeq}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {CALCIUM_REFERENCE_RANGES.map(row => {
                    const activeBand = data?.corrected?.band ?? data?.band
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
                          {row.mgDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mmolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.meqLRange}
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
