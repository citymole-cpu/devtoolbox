import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAGNESIUM_ATOMIC_WEIGHT,
  MAGNESIUM_MEQ_PER_MG_DL,
  MAGNESIUM_MEQ_PER_MMOL,
  MAGNESIUM_MG_DL_PER_MMOL,
  MAGNESIUM_MILD_HIGH_MAX_MMOL,
  MAGNESIUM_MMOL_PER_MG_DL,
  MAGNESIUM_MODERATE_HIGH_MAX_MMOL,
  MAGNESIUM_NORMAL_HIGH_MMOL,
  MAGNESIUM_NORMAL_LOW_MMOL,
  MAGNESIUM_REFERENCE_RANGES,
  MAGNESIUM_SEVERE_LOW_MAX_MMOL,
  MAX_MAGNESIUM_MEQ_L,
  MAX_MAGNESIUM_MG_DL,
  MAX_MAGNESIUM_MMOL_L,
  MIN_MAGNESIUM_MEQ_L,
  MIN_MAGNESIUM_MG_DL,
  MIN_MAGNESIUM_MMOL_L,
  convertMagnesium,
  parseAndCalculateMagnesium,
  type MagnesiumBand,
  type MagnesiumErrorCode,
  type MagnesiumUnit,
} from '../../lib/magnesiumConverter'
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

interface MagnesiumPreset {
  id:
    | 'normal_085mmol'
    | 'low_058mmol'
    | 'severe_low_042mmol'
    | 'mild_high_120mmol'
    | 'normal_200mg'
  unit: MagnesiumUnit
  value: string
}

const PRESETS: readonly MagnesiumPreset[] = [
  { id: 'normal_085mmol', unit: 'mmol_l', value: '0.85' },
  { id: 'low_058mmol', unit: 'mmol_l', value: '0.58' },
  { id: 'severe_low_042mmol', unit: 'mmol_l', value: '0.42' },
  { id: 'mild_high_120mmol', unit: 'mmol_l', value: '1.20' },
  { id: 'normal_200mg', unit: 'mg_dl', value: '2.00' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<MagnesiumBand, string> = {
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
  band: MagnesiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 3.5

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_MAGNESIUM_MMOL_L,
    max: MAGNESIUM_SEVERE_LOW_MAX_MMOL,
    startPct: 0,
    widthPct: 14,
    color: 'bg-indigo-500',
    title: '< 0.50',
  },
  {
    band: 'low',
    min: MAGNESIUM_SEVERE_LOW_MAX_MMOL,
    max: MAGNESIUM_NORMAL_LOW_MMOL,
    startPct: 14,
    widthPct: 16,
    color: 'bg-sky-400',
    title: '0.50 – 0.69',
  },
  {
    band: 'normal',
    min: MAGNESIUM_NORMAL_LOW_MMOL,
    max: MAGNESIUM_NORMAL_HIGH_MMOL,
    startPct: 30,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '0.70 – 1.00',
  },
  {
    band: 'mild_high',
    min: MAGNESIUM_NORMAL_HIGH_MMOL,
    max: MAGNESIUM_MILD_HIGH_MAX_MMOL,
    startPct: 56,
    widthPct: 15,
    color: 'bg-amber-400',
    title: '1.01 – 1.49',
  },
  {
    band: 'moderate_high',
    min: MAGNESIUM_MILD_HIGH_MAX_MMOL,
    max: MAGNESIUM_MODERATE_HIGH_MAX_MMOL,
    startPct: 71,
    widthPct: 15,
    color: 'bg-orange-500',
    title: '1.50 – 2.49',
  },
  {
    band: 'severe_high',
    min: MAGNESIUM_MODERATE_HIGH_MAX_MMOL,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 86,
    widthPct: 14,
    color: 'bg-rose-600',
    title: '≥ 2.50',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.10' },
  { pct: 14, label: '0.50' },
  { pct: 30, label: '0.70' },
  { pct: 56, label: '1.00' },
  { pct: 71, label: '1.50' },
  { pct: 86, label: '2.50' },
  { pct: 100, label: '3.50+' },
]

function computeGaugePct(mmolL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mmolL <= seg.max + 1e-9 || seg.band === 'severe_high') {
      const span = seg.max - seg.min
      const ratio = span > 0 ? Math.max(0, Math.min(1, (mmolL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const MAGNESIUM_UNIT_OPTIONS: readonly { id: MagnesiumUnit; label: string }[] = [
  { id: 'mmol_l', label: 'mmol/L' },
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'meq_l', label: 'mEq/L' },
]

export default function MagnesiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<MagnesiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateMagnesium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Ranges Vary',
        disclaimerBody:
          'Adult serum magnesium reference intervals vary across laboratories and assay methods (commonly 0.70–1.00 mmol/L or 1.70–2.43 mg/dL; some labs report 0.66–1.07 mmol/L or 1.6–2.6 mg/dL). Less than 1% of total body magnesium circulates in serum, so normal serum magnesium does not rule out intracellular depletion. Do not self-supplement high-dose magnesium or alter therapy without a physician, especially in kidney disease.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_085mmol: '0.85 mmol/L (Normal)',
          low_058mmol: '0.58 mmol/L (Low)',
          severe_low_042mmol: '0.42 mmol/L (Severe Low)',
          mild_high_120mmol: '1.20 mmol/L (Mild High)',
          normal_200mg: '2.00 mg/dL (Normal)',
        } as Record<MagnesiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Magnesium Converter (mg/dL ↔ mmol/L ↔ mEq/L)',
        unitLabel: 'Magnesium Input Unit',
        inputLabel: 'Serum Magnesium Value',
        inputHint:
          unit === 'mg_dl'
            ? `Valid range: ${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`
            : unit === 'mmol_l'
              ? `Valid range: ${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L · 1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L`
              : `Valid range: ${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L ≈ 1.215 mg/dL`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mg_dl: `mmol/L × ${MAGNESIUM_MG_DL_PER_MMOL}`,
          mmol_l: `1 mg/dL ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L`,
          meq_l: `mmol/L × ${MAGNESIUM_MEQ_PER_MMOL} (Mg²⁺)`,
        },
        spectrumTitle: 'Reference Scale (mmol/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Magnesium Alert',
        criticalWarningBody:
          'Severe hypomagnesemia (< 0.50 mmol/L) or moderate-to-severe hypermagnesemia (≥ 1.50 mmol/L) carries significant neuromuscular, respiratory, or cardiac arrhythmia risks. Seek prompt medical evaluation.',
        abnormalNoteTitle: 'Clinical Context Reminder',
        abnormalNoteBody:
          'Reference intervals vary by laboratory. Abnormal serum magnesium should be interpreted by a physician alongside renal function, potassium, calcium, medications (e.g., diuretics, PPIs, magnesium-containing antacids/laxatives), and symptoms.',
        bands: {
          severe_low: 'Severe Hypomagnesemia Range (< 0.50 mmol/L)',
          low: 'Mild–Moderate Low Range (0.50–0.69 mmol/L)',
          normal: 'Within Typical Adult Reference (0.70–1.00 mmol/L)',
          mild_high: 'Mild Elevation Range (1.01–1.49 mmol/L)',
          moderate_high: 'Moderate Elevation Range (1.50–2.49 mmol/L)',
          severe_high: 'Severe Elevation Range (≥ 2.50 mmol/L)',
        } as Record<MagnesiumBand, string>,
        refSectionTitle: 'Common Adult Serum Magnesium Reference Intervals & Tiers',
        refSectionSubtitle:
          'Reference intervals vary across laboratories and populations (e.g., 0.70–1.00 mmol/L, 0.66–1.07 mmol/L, or 1.7–2.4 mg/dL). Always compare with your lab report and consult a physician.',
        tableTitle: 'Adult Serum Magnesium Reference & Tier Table',
        colCategory: 'Tier / Category',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        colMeq: 'mEq/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          severe_low: 'Severe Low Range',
          low: 'Mild–Moderate Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild Elevation Range',
          moderate_high: 'Moderate Elevation Range',
          severe_high: 'Severe Elevation Range',
        } as Record<MagnesiumBand, string>,
        rowNotes: {
          severe_low:
            'Markedly below normal; associated with tetany, seizures, refractory hypokalemia/hypocalcemia, and ventricular arrhythmias (e.g., torsades de pointes). Urgent evaluation needed.',
          low:
            'Mild to moderate hypomagnesemia range; check GI or renal losses, diuretics/PPIs, alcohol intake, and coexisting potassium/calcium abnormalities.',
          normal:
            'Typical adult serum magnesium interval (~0.70–1.00 mmol/L; some labs use 0.66–1.07 mmol/L or 1.7–2.4 mg/dL).',
          mild_high:
            'Mildly elevated; often asymptomatic, frequently linked to reduced eGFR or magnesium-containing antacids/laxatives/supplements.',
          moderate_high:
            'Moderately elevated; may cause nausea, flushing, lethargy, and diminished deep tendon reflexes—prompt medical assessment advised.',
          severe_high:
            'Severe hypermagnesemia range; risk of areflexia, hypotension, respiratory depression, heart block, or cardiac arrest—seek urgent care.',
        } as Record<MagnesiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Atomic-Weight Conversion Basis (Mg²⁺)',
            desc: `Magnesium atomic weight is ${MAGNESIUM_ATOMIC_WEIGHT} g/mol with valence +2 (Mg²⁺). Thus 1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L, and 1 mg/dL = 10/${MAGNESIUM_ATOMIC_WEIGHT} ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L ≈ ${MAGNESIUM_MEQ_PER_MG_DL.toFixed(3)} mEq/L.`,
          },
          {
            title: 'Why 1 mmol/L = 2 mEq/L',
            desc: 'Unlike monovalent Na⁺ and K⁺ (where 1 mmol/L = 1 mEq/L), magnesium is a divalent cation (Mg²⁺), so each millimole carries 2 milliequivalents of charge.',
          },
          {
            title: 'Serum vs. Total Body Magnesium',
            desc: 'Over 99% of body magnesium resides in bone and intracellular compartments, and less than 1% is in serum. Normal serum levels may still coexist with depleted tissue stores.',
          },
          {
            title: 'Lab Reference Intervals & Renal Safety',
            desc: 'Reference limits vary slightly by hospital and analyzer (e.g., 0.70–1.00 vs. 0.66–1.07 mmol/L). Impaired kidney function sharply increases hypermagnesemia risk from supplements or laxatives.',
          },
        ],
        reportTitle: 'DevToolBox Serum Magnesium Conversion Report',
        reportResultPrefix: 'Converted Serum Magnesium',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Mg = ${MAGNESIUM_ATOMIC_WEIGHT} g/mol (Mg²⁺), 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by laboratory. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported magnesium unit.',
          empty_value: 'Please enter a serum magnesium value.',
          invalid_value: 'Please enter a valid numeric magnesium value.',
          non_positive_value: 'Magnesium value must be greater than 0.',
          value_out_of_range: `Magnesium must be between ${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L (${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL / ${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L).`,
        } as Record<MagnesiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の血清マグネシウム基準範囲は検査機関や試薬により異なります（一般的に 0.70–1.00 mmol/L または 1.70–2.43 mg/dL、施設により 1.8–2.6 mg/dL 等）。体内のマグネシウムの99%以上は骨や細胞内に存在し血清中は1%未満のため、血清値が正常でも欠乏を否定できません。特に腎機能低下時は自己判断での高用量摂取を避け、必ず医師にご相談ください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_085mmol: '0.85 mmol/L（正常例）',
          low_058mmol: '0.58 mmol/L（低値域）',
          severe_low_042mmol: '0.42 mmol/L（高度低値）',
          mild_high_120mmol: '1.20 mmol/L（軽度高値）',
          normal_200mg: '2.00 mg/dL（正常例）',
        } as Record<MagnesiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清マグネシウム 単位換算（mg/dL ↔ mmol/L ↔ mEq/L）',
        unitLabel: 'マグネシウム入力単位',
        inputLabel: '血清マグネシウム値',
        inputHint:
          unit === 'mg_dl'
            ? `有効範囲: ${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`
            : unit === 'mmol_l'
              ? `有効範囲: ${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L · 1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L`
              : `有効範囲: ${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L ≈ 1.215 mg/dL`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mg_dl: `mmol/L × ${MAGNESIUM_MG_DL_PER_MMOL}`,
          mmol_l: `1 mg/dL ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L`,
          meq_l: `mmol/L × ${MAGNESIUM_MEQ_PER_MMOL} (Mg²⁺)`,
        },
        spectrumTitle: '参考スケール (mmol/L・区間分割)',
        criticalWarningTitle: '著明な異常値に関する注意',
        criticalWarningBody:
          '重度の低マグネシウム域（< 0.50 mmol/L）または中等〜高度の高マグネシウム域（≥ 1.50 mmol/L）では、不整脈、テタニー、呼吸抑制などのリスクがあります。速やかに医師の評価を受けてください。',
        abnormalNoteTitle: '評価上の注意点',
        abnormalNoteBody:
          '基準範囲は検査機関により異なります。腎機能、血清カリウム・カルシウム、服用薬（利尿薬、PPI、酸化マグネシウム製剤など）とあわせて医師が総合的に判断します。',
        bands: {
          severe_low: '重度低マグネシウム域（< 0.50 mmol/L）',
          low: '軽〜中等度低値域（0.50–0.69 mmol/L）',
          normal: '一般的な成人参考範囲内（0.70–1.00 mmol/L）',
          mild_high: '軽度高マグネシウム域（1.01–1.49 mmol/L）',
          moderate_high: '中等度高マグネシウム域（1.50–2.49 mmol/L）',
          severe_high: '高度高マグネシウム域（≥ 2.50 mmol/L）',
        } as Record<MagnesiumBand, string>,
        refSectionTitle: '成人 血清マグネシウムの一般的な参考範囲と区分',
        refSectionSubtitle:
          '基準範囲は検査機関や測定法により異なります（例: 0.70–1.00 mmol/L、0.66–1.07 mmol/L、1.8–2.6 mg/dL 等）。必ず検査報告書の基準値をご確認の上、医師にご相談ください。',
        tableTitle: '成人 血清マグネシウム 参考範囲・区分対照表',
        colCategory: '参考区分',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        colMeq: 'mEq/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_low: '重度低値域',
          low: '軽〜中等度低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽度高値域',
          moderate_high: '中等度高値域',
          severe_high: '重度高値域',
        } as Record<MagnesiumBand, string>,
        rowNotes: {
          severe_low:
            '著明な低値です。テタニー、けいれん、難治性の低K・低Ca血症、不整脈リスクがあり速やかな受診が必要です。',
          low:
            '軽〜中等度の低値域です。消化管・腎喪失、利尿薬やPPI、飲酒歴、K・Ca値などの確認が検討されます。',
          normal:
            '一般的な成人参考範囲の目安（約 0.70–1.00 mmol/L、検査機関により上下限は前後します）。',
          mild_high:
            '軽度高値域です。無症状のことも多く、腎機能低下やマグネシウム含有緩下剤・制酸薬の影響などが確認されます。',
          moderate_high:
            '中等度の上昇です。悪心、顔面紅潮、傾眠、腱反射低下などがみられることがあり早期の受診が推奨されます。',
          severe_high:
            '重度高マグネシウム域です。深部腱反射消失、低血圧、呼吸抑制、心ブロック等のリスクがあり緊急の受診が必要です。',
        } as Record<MagnesiumBand, string>,
        formulaSectionTitle: '換算係数と臨床上の注意点',
        caveats: [
          {
            title: '原子量ベースの標準換算係数（Mg²⁺）',
            desc: `マグネシウム原子量は ${MAGNESIUM_ATOMIC_WEIGHT} g/mol、価数は +2（Mg²⁺）のため、1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L、1 mg/dL = 10/${MAGNESIUM_ATOMIC_WEIGHT} ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L ≈ ${MAGNESIUM_MEQ_PER_MG_DL.toFixed(3)} mEq/L となります。`,
          },
          {
            title: '1 mmol/L = 2 mEq/L となる理由',
            desc: '1価の Na⁺・K⁺（1 mmol/L = 1 mEq/L）と異なり、Mg²⁺ は2価イオンのため 1 mmol あたり 2 mEq となります。',
          },
          {
            title: '血清値と体内総マグネシウム量',
            desc: '体内のMgの99%以上は骨や細胞内に存在し、血清中は1%未満です。血清値が基準範囲内でも細胞内欠乏が隠れている場合があります。',
          },
          {
            title: '検査機関差と腎機能による注意点',
            desc: '基準範囲は施設により多少異なります。また腎機能低下があると、酸化マグネシウム等の緩下剤やサプリでも高マグネシウム血症を起こしやすくなります。',
          },
        ],
        reportTitle: 'DevToolBox 血清マグネシウム単位換算レポート',
        reportResultPrefix: '換算結果（血清マグネシウム）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: Mg = ${MAGNESIUM_ATOMIC_WEIGHT} g/mol (Mg²⁺)、1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のマグネシウム単位です。',
          empty_value: '血清マグネシウム値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L（${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL / ${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L）です。`,
        } as Record<MagnesiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人血清镁参考区间因医院实验室与检测方法而异（常见约为 0.70–1.00 mmol/L 或 1.70–2.43 mg/dL，部分实验室采用 0.66–1.07 mmol/L 或 0.75–1.02 mmol/L 等）。血清镁仅占体内总镁量的不到 1%（99% 以上分布于骨骼与细胞内），血清值正常不完全排除细胞内缺镁；切勿据此自行大剂量补镁或调整药物，肾功能不全者更须遵医嘱。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_085mmol: '0.85 mmol/L（常见正常）',
        low_058mmol: '0.58 mmol/L（轻中度偏低）',
        severe_low_042mmol: '0.42 mmol/L（重度偏低）',
        mild_high_120mmol: '1.20 mmol/L（轻度偏高）',
        normal_200mg: '2.00 mg/dL（常见正常）',
      } as Record<MagnesiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清镁单位三向换算（mg/dL ↔ mmol/L ↔ mEq/L）',
      unitLabel: '血镁输入单位',
      inputLabel: '血清镁实测值',
      inputHint:
        unit === 'mg_dl'
          ? `有效范围：${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`
          : unit === 'mmol_l'
            ? `有效范围：${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L · 1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L`
            : `有效范围：${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L · 1 mEq/L = 0.5 mmol/L ≈ 1.215 mg/dL`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mg_dl: `mmol/L × ${MAGNESIUM_MG_DL_PER_MMOL}`,
        mmol_l: `1 mg/dL ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L`,
        meq_l: `mmol/L × ${MAGNESIUM_MEQ_PER_MMOL} (二价 Mg²⁺)`,
      },
      spectrumTitle: '参考刻度 (mmol/L·分段刻度)',
      criticalWarningTitle: '显著异常血镁风险提示',
      criticalWarningBody:
        '重度低镁血症（< 0.50 mmol/L）或中重度高镁血症（≥ 1.50 mmol/L）可能伴发严重神经肌肉症状、呼吸抑制或心律失常风险，请尽快就医由医生评估处理。',
      abnormalNoteTitle: '临床解读提示',
      abnormalNoteBody:
        '不同实验室参考区间存在差异。血镁异常须由医生结合肾功能、血钾/血钙、用药史（利尿剂、质子泵抑制剂 PPI、含镁抗酸药或泻剂等）及症状综合判断。',
      bands: {
        severe_low: '重度偏低参考区间（< 0.50 mmol/L）',
        low: '轻中度偏低参考区间（0.50–0.69 mmol/L）',
        normal: '成人常见正常参考区间（0.70–1.00 mmol/L）',
        mild_high: '轻度偏高参考区间（1.01–1.49 mmol/L）',
        moderate_high: '中度偏高参考区间（1.50–2.49 mmol/L）',
        severe_high: '重度偏高参考区间（≥ 2.50 mmol/L）',
      } as Record<MagnesiumBand, string>,
      refSectionTitle: '成人血清镁常见参考区间分级与对照表',
      refSectionSubtitle:
        '参考区间因实验室仪器与试剂而异（常见约为 0.70–1.00 mmol/L，部分实验室使用 0.66–1.07 mmol/L 或 0.75–1.02 mmol/L）。请以化验单所附区间为准，并由医生综合判断。',
      tableTitle: '成人血清镁常见参考分级对照表',
      colCategory: '参考分级',
      colMmol: 'mmol/L',
      colMgDl: 'mg/dL',
      colMeq: 'mEq/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        severe_low: '重度偏低区间',
        low: '轻中度偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻度偏高区间',
        moderate_high: '中度偏高区间',
        severe_high: '重度偏高区间',
      } as Record<MagnesiumBand, string>,
      rowNotes: {
        severe_low:
          '显著低于常规下限，可能伴发手足搐搦、惊厥、难治性低钾/低钙及尖端扭转型室速等心律失常风险，须尽快就医。',
        low:
          '轻中度偏低，常见于胃肠道丢失、肾脏排镁增加、长期使用利尿剂/PPI 或饮酒等，常与低钾、低钙伴发。',
        normal:
          '成人常见参考区间（约 0.70–1.00 mmol/L；不同医院实验室上下限略有差异）。',
        mild_high:
          '轻度升高，多数可无明显症状，常见于肾功能减退或摄入含镁抗酸剂/泻药/补剂后。',
        moderate_high:
          '中度升高，可能出现恶心、面红、嗜睡、腱反射减弱等表现，建议及时就医检查肾功能与电解质。',
        severe_high:
          '显著升高区间，存在腱反射消失、低血压、呼吸抑制与心脏传导阻滞风险，须立即就医急诊评估。',
      } as Record<MagnesiumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '原子量精确换算口径（Mg²⁺）',
          desc: `镁原子量取 ${MAGNESIUM_ATOMIC_WEIGHT} g/mol、价态 +2（Mg²⁺）：1 mmol/L = ${MAGNESIUM_MG_DL_PER_MMOL} mg/dL = ${MAGNESIUM_MEQ_PER_MMOL} mEq/L；反向 1 mg/dL = 10/${MAGNESIUM_ATOMIC_WEIGHT} ≈ ${MAGNESIUM_MMOL_PER_MG_DL.toFixed(3)} mmol/L ≈ ${MAGNESIUM_MEQ_PER_MG_DL.toFixed(3)} mEq/L。`,
        },
        {
          title: '为何 1 mmol/L = 2 mEq/L',
          desc: '钠（Na⁺）与钾（K⁺）为一价离子（1 mmol/L = 1 mEq/L），而镁（Mg²⁺）为二价阳离子，故 1 mmol/L 等于 2 mEq/L。',
        },
        {
          title: '血清镁与体内总镁储量',
          desc: '人体超过 99% 的镁存在于骨骼与细胞内，血清镁仅占不到 1%。因此血清镁处于正常区间时仍可能存在潜在细胞内缺镁。',
        },
        {
          title: '实验室差异与肾功能提示',
          desc: '不同医院试剂盒参考区间（如 0.70–1.00 与 0.66–1.07 mmol/L）略有不同；肾功能不全患者排镁受限，切勿自行服用含镁补剂、抗酸药或泻剂。',
        },
      ],
      reportTitle: 'DevToolBox 血清镁单位换算报告',
      reportResultPrefix: '血清镁换算结果',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：Mg = ${MAGNESIUM_ATOMIC_WEIGHT} g/mol (Mg²⁺)，1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L`,
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血镁单位。',
        empty_value: '请输入血清镁数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血镁数值必须大于 0。',
        value_out_of_range: `请输入有效血镁范围：${MIN_MAGNESIUM_MMOL_L}–${MAX_MAGNESIUM_MMOL_L} mmol/L（${MIN_MAGNESIUM_MG_DL}–${MAX_MAGNESIUM_MG_DL.toFixed(2)} mg/dL / ${MIN_MAGNESIUM_MEQ_L}–${MAX_MAGNESIUM_MEQ_L} mEq/L）。`,
      } as Record<MagnesiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: MagnesiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertMagnesium(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: MagnesiumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawMmolL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  mmol/L: ${data.mmolL.toFixed(2)} mmol/L`,
      `  mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `  mEq/L:  ${data.meqL.toFixed(2)} mEq/L`,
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

            {/* Magnesium Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {MAGNESIUM_UNIT_OPTIONS.map(opt => (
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

            {/* Magnesium Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="magnesium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="magnesium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {MAGNESIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      {data.mmolL.toFixed(2)} mmol/L ({data.mgDl.toFixed(2)} mg/dL)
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
                {data.isCriticalRisk && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.criticalWarningTitle}</div>
                      <p className="leading-relaxed">{ui.criticalWarningBody}</p>
                    </div>
                  </div>
                )}

                {data.isAbnormal && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.abnormalNoteTitle}</div>
                      <p className="leading-relaxed">{ui.abnormalNoteBody}</p>
                    </div>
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
                    <th className="py-2 pr-3 font-medium">{ui.colMmol}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMeq}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {MAGNESIUM_REFERENCE_RANGES.map(row => {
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
                          {row.mmolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mgDlRange}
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
