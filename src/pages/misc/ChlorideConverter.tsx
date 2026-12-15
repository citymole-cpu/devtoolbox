import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CHLORIDE_MEQ_PER_MMOL,
  CHLORIDE_MG_DL_PER_MMOL,
  CHLORIDE_MILD_HIGH_MAX_MMOL,
  CHLORIDE_MODERATE_HIGH_MAX_MMOL,
  CHLORIDE_MODERATE_LOW_MAX_MMOL,
  CHLORIDE_NORMAL_HIGH_MMOL,
  CHLORIDE_NORMAL_LOW_MMOL,
  CHLORIDE_REFERENCE_RANGES,
  CHLORIDE_SEVERE_LOW_MAX_MMOL,
  MAX_CHLORIDE_MEQ_L,
  MAX_CHLORIDE_MG_DL,
  MAX_CHLORIDE_MMOL_L,
  MIN_CHLORIDE_MEQ_L,
  MIN_CHLORIDE_MG_DL,
  MIN_CHLORIDE_MMOL_L,
  convertChloride,
  parseAndCalculateChloride,
  type ChlorideBand,
  type ChlorideErrorCode,
  type ChlorideUnit,
} from '../../lib/chlorideConverter'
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

interface ChloridePreset {
  id:
    | 'normal_102mmol'
    | 'low_88mmol'
    | 'mild_low_95mmol'
    | 'high_116mmol'
    | 'normal_354mg'
  unit: ChlorideUnit
  value: string
}

const PRESETS: readonly ChloridePreset[] = [
  { id: 'normal_102mmol', unit: 'mmol_l', value: '102' },
  { id: 'low_88mmol', unit: 'mmol_l', value: '88' },
  { id: 'mild_low_95mmol', unit: 'mmol_l', value: '95' },
  { id: 'high_116mmol', unit: 'mmol_l', value: '116' },
  { id: 'normal_354mg', unit: 'mg_dl', value: '354.5' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<ChlorideBand, string> = {
  severe_low:
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800',
  moderate_low:
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800',
  mild_low:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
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
  band: ChlorideBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 145

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_CHLORIDE_MMOL_L,
    max: CHLORIDE_SEVERE_LOW_MAX_MMOL,
    startPct: 0,
    widthPct: 12,
    color: 'bg-indigo-500',
    title: '< 80',
  },
  {
    band: 'moderate_low',
    min: CHLORIDE_SEVERE_LOW_MAX_MMOL,
    max: CHLORIDE_MODERATE_LOW_MAX_MMOL,
    startPct: 12,
    widthPct: 12,
    color: 'bg-blue-500',
    title: '80 – 89',
  },
  {
    band: 'mild_low',
    min: CHLORIDE_MODERATE_LOW_MAX_MMOL,
    max: CHLORIDE_NORMAL_LOW_MMOL,
    startPct: 24,
    widthPct: 12,
    color: 'bg-sky-400',
    title: '90 – 97',
  },
  {
    band: 'normal',
    min: CHLORIDE_NORMAL_LOW_MMOL,
    max: CHLORIDE_NORMAL_HIGH_MMOL,
    startPct: 36,
    widthPct: 28,
    color: 'bg-emerald-500',
    title: '98 – 107',
  },
  {
    band: 'mild_high',
    min: CHLORIDE_NORMAL_HIGH_MMOL,
    max: CHLORIDE_MILD_HIGH_MAX_MMOL,
    startPct: 64,
    widthPct: 12,
    color: 'bg-amber-400',
    title: '108 – 114',
  },
  {
    band: 'moderate_high',
    min: CHLORIDE_MILD_HIGH_MAX_MMOL,
    max: CHLORIDE_MODERATE_HIGH_MAX_MMOL,
    startPct: 76,
    widthPct: 12,
    color: 'bg-orange-500',
    title: '115 – 124',
  },
  {
    band: 'severe_high',
    min: CHLORIDE_MODERATE_HIGH_MAX_MMOL,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 88,
    widthPct: 12,
    color: 'bg-rose-600',
    title: '≥ 125',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '40' },
  { pct: 12, label: '80' },
  { pct: 24, label: '90' },
  { pct: 36, label: '98' },
  { pct: 64, label: '107' },
  { pct: 76, label: '115' },
  { pct: 88, label: '125' },
  { pct: 100, label: '145+' },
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

const CHLORIDE_UNIT_OPTIONS: readonly { id: ChlorideUnit; label: string }[] = [
  { id: 'mmol_l', label: 'mmol/L' },
  { id: 'meq_l', label: 'mEq/L' },
  { id: 'mg_dl', label: 'mg/dL' },
]

export default function ChlorideConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<ChlorideUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateChloride({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Acid-Base & Electrolyte Notice',
        disclaimerBody:
          'Adult serum chloride reference intervals vary across laboratories (typically 98–107 mmol/L; some labs use 96–106, 98–106, or 99–110 mmol/L). Chloride reflects fluid status and acid-base balance alongside sodium, bicarbonate (HCO₃⁻), and the anion gap—interpret results with your physician rather than acting on a single number.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_102mmol: '102 mmol/L (Normal)',
          low_88mmol: '88 mmol/L (Moderate Low)',
          mild_low_95mmol: '95 mmol/L (Mild Low)',
          high_116mmol: '116 mmol/L (Moderate High)',
          normal_354mg: '354.5 mg/dL (mg/dL Input)',
        } as Record<ChloridePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Chloride Converter (mmol/L ↔ mEq/L ↔ mg/dL)',
        unitLabel: 'Chloride Input Unit',
        inputLabel: 'Serum Chloride Value',
        inputHint:
          unit === 'mmol_l'
            ? `Valid range: ${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L · 1 mmol/L = ${CHLORIDE_MEQ_PER_MMOL} mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
            : unit === 'meq_l'
              ? `Valid range: ${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
              : `Valid range: ${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL · 1 mg/dL ≈ 0.2821 mmol/L (÷ ${CHLORIDE_MG_DL_PER_MMOL})`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mmol_l: `1 mmol/L = 1 mEq/L (Cl⁻)`,
          meq_l: `mmol/L × ${CHLORIDE_MEQ_PER_MMOL} (monovalent)`,
          mg_dl: `mmol/L × ${CHLORIDE_MG_DL_PER_MMOL}`,
        },
        spectrumTitle: 'Reference Scale (mmol/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Chloride · Prompt Clinical Evaluation Recommended',
        criticalWarningBody:
          'Moderate or severe hypochloremia (< 90 mmol/L) or hyperchloremia (≥ 115 mmol/L) often signals significant electrolyte, hydration, renal, or acid-base disturbances. Seek timely medical assessment alongside sodium, potassium, and bicarbonate.',
        abnormalWarningTitle: 'Interpret Alongside Sodium, Bicarbonate & Acid-Base Status',
        abnormalWarningBody:
          'Mild chloride shifts can occur with hydration changes, diuretics, GI losses, or 0.9% saline infusion. Do not self-adjust fluids or electrolytes without medical guidance.',
        bands: {
          severe_low: 'Severe Low Range (< 80 mmol/L)',
          moderate_low: 'Moderate Low Range (80–89 mmol/L)',
          mild_low: 'Mild Low Range (90–97 mmol/L)',
          normal: 'Within Typical Adult Reference (98–107 mmol/L)',
          mild_high: 'Mild Elevation Range (108–114 mmol/L)',
          moderate_high: 'Moderate Elevation Range (115–124 mmol/L)',
          severe_high: 'Severe / Critical High Range (≥ 125 mmol/L)',
        } as Record<ChlorideBand, string>,
        refSectionTitle: 'Common Adult Serum Chloride Reference Intervals & Tiers',
        refSectionSubtitle:
          'Reference intervals vary across laboratories and assay methods (commonly 98–107 mmol/L, or 96–106 / 99–110 mmol/L in some labs). Always compare against your lab report and consult a physician.',
        tableTitle: 'Adult Serum Chloride Reference & Tier Table',
        colCategory: 'Tier / Category',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colMgDl: 'mg/dL',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          severe_low: 'Severe Low Range',
          moderate_low: 'Moderate Low Range',
          mild_low: 'Mild Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild Elevation Range',
          moderate_high: 'Moderate Elevation Range',
          severe_high: 'Severe High Range',
        } as Record<ChlorideBand, string>,
        rowNotes: {
          severe_low:
            'Markedly below normal; often linked to severe metabolic alkalosis, protracted vomiting, or marked hyponatremia—prompt medical evaluation required.',
          moderate_low:
            'Moderately low serum chloride; evaluate volume status, GI losses, diuretics, and acid-base balance with a physician.',
          mild_low:
            'Mildly below 98 mmol/L; may reflect hydration shifts, mild metabolic alkalosis, or lab interval variation (some labs start at 96 mmol/L).',
          normal:
            'Typical adult serum chloride reference interval (some labs use 96–106, 98–106, or 99–110 mmol/L).',
          mild_high:
            'Mildly above 107 mmol/L; may relate to dehydration, high saline intake, or lab interval variation (some labs go up to 110 mmol/L).',
          moderate_high:
            'Moderately elevated chloride; assess for hypernatremia, hyperchloremic metabolic acidosis, renal dysfunction, or diarrhea.',
          severe_high:
            'Markedly elevated / critical risk range; prompt medical evaluation of electrolytes, renal function, and acid-base status required.',
        } as Record<ChlorideBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Monovalent Anion & Conversion Factor',
            desc: `Chloride (Cl⁻) has an atomic weight of ~35.453 g/mol and valence −1. Therefore 1 mmol/L = 1 mEq/L, and 1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL (1 mg/dL ≈ 0.2821 mmol/L).`,
          },
          {
            title: 'Acid-Base Balance & Anion Gap Role',
            desc: 'As the major extracellular anion, chloride moves inversely with bicarbonate (HCO₃⁻) in non-anion-gap acid-base disorders and is essential for calculating the serum anion gap [Na⁺ − (Cl⁻ + HCO₃⁻)].',
          },
          {
            title: 'Hypochloremia & Hyperchloremia Causes',
            desc: 'Low chloride can arise from vomiting, gastric drainage, diuretics, or water excess; high chloride can stem from dehydration, 0.9% saline infusion, diarrhea, or renal tubular acidosis.',
          },
          {
            title: 'Lab Intervals & Assay Interference',
            desc: 'Laboratory reference intervals differ (e.g., 98–107, 96–106, or 99–110 mmol/L). High serum bromide or iodide levels can also cause falsely elevated chloride readings on some ion-selective electrodes.',
          },
        ],
        reportTitle: 'DevToolBox Serum Chloride Conversion Report',
        reportResultPrefix: 'Converted Serum Chloride',
        reportBandPrefix: 'Reference Tier',
        reportFactorLine: `Conversion basis: Cl⁻ monovalent, 1 mmol/L = 1 mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`,
        reportDisclaimer:
          'Disclaimer: Lab reference intervals vary. Chloride must be interpreted with sodium, bicarbonate, and clinical status. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported chloride unit.',
          empty_value: 'Please enter a serum chloride value.',
          invalid_value: 'Please enter a valid numeric chloride value.',
          non_positive_value: 'Chloride value must be greater than 0.',
          value_out_of_range: `Chloride must be between ${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L (${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L / ${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL).`,
        } as Record<ChlorideErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・酸塩基平衡と電解質バランスの注意',
        disclaimerBody:
          '成人の血清クロール（塩化物イオン）基準範囲は検査機関により異なります（一般的に 98–107 mmol/L、施設により 96–106・98–106・99–110 mmol/L など）。クロールはナトリウム・重炭酸イオン（HCO₃⁻）・アニオンギャップとともに評価され、単独の数値での自己判断はできません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_102mmol: '102 mmol/L（正常例）',
          low_88mmol: '88 mmol/L（中等度低値）',
          mild_low_95mmol: '95 mmol/L（軽度低値）',
          high_116mmol: '116 mmol/L（中等度高値）',
          normal_354mg: '354.5 mg/dL（mg/dL 入力例）',
        } as Record<ChloridePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清クロール（Cl⁻）単位換算（mmol/L ↔ mEq/L ↔ mg/dL）',
        unitLabel: 'クロール入力単位',
        inputLabel: '血清クロール測定値',
        inputHint:
          unit === 'mmol_l'
            ? `有効範囲: ${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L · 1 mmol/L = ${CHLORIDE_MEQ_PER_MMOL} mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
            : unit === 'meq_l'
              ? `有効範囲: ${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
              : `有効範囲: ${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL · 1 mg/dL ≈ 0.2821 mmol/L (÷ ${CHLORIDE_MG_DL_PER_MMOL})`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mmol_l: `1 mmol/L = 1 mEq/L (Cl⁻)`,
          meq_l: `mmol/L × ${CHLORIDE_MEQ_PER_MMOL}（1価イオン）`,
          mg_dl: `mmol/L × ${CHLORIDE_MG_DL_PER_MMOL}`,
        },
        spectrumTitle: '参考スケール (mmol/L・区間分割)',
        criticalWarningTitle: '著明なクロール異常・速やかな医療機関での評価を推奨',
        criticalWarningBody:
          '中等度〜重度の低クロール（< 90 mmol/L）または高クロール（≥ 115 mmol/L）は、脱水・腎機能・電解質異常や酸塩基平衡障害を伴うことがあります。Na・K・HCO₃⁻ とあわせて速やかに医師にご相談ください。',
        abnormalWarningTitle: 'ナトリウム・重炭酸・酸塩基平衡とあわせて評価してください',
        abnormalWarningBody:
          '軽度の変動は水分出納、利尿薬、消化管喪失、生理食塩水点滴などで生じることがあります。自己判断での水分・塩分調整は避け、医師の指示に従ってください。',
        bands: {
          severe_low: '重度低値域（< 80 mmol/L）',
          moderate_low: '中等度低値域（80–89 mmol/L）',
          mild_low: '軽度低値域（90–97 mmol/L）',
          normal: '一般的な成人参考範囲内（98–107 mmol/L）',
          mild_high: '軽度高値域（108–114 mmol/L）',
          moderate_high: '中等度高値域（115–124 mmol/L）',
          severe_high: '重度・パニック値域（≥ 125 mmol/L）',
        } as Record<ChlorideBand, string>,
        refSectionTitle: '成人 血清クロールの一般的な参考範囲と区分',
        refSectionSubtitle:
          '基準範囲は検査機関や測定法により異なります（一般的に 98–107 mmol/L、施設により 96–106 や 99–110 mmol/L の場合もあります）。必ず検査表の基準値をご確認の上、医師にご相談ください。',
        tableTitle: '成人 血清クロール 参考範囲・区分対照表',
        colCategory: '参考区分',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colMgDl: 'mg/dL',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_low: '重度低値域',
          moderate_low: '中等度低値域',
          mild_low: '軽度低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽度高値域',
          moderate_high: '中等度高値域',
          severe_high: '重度高値域',
        } as Record<ChlorideBand, string>,
        rowNotes: {
          severe_low:
            '著明な低値です。重度の代謝性アルカローシス、持続的嘔吐、著明な低ナトリウム血症などとの関連評価が必要です。',
          moderate_low:
            '中等度の低値です。体液量、消化管喪失、利尿薬、酸塩基平衡の医師による評価が推奨されます。',
          mild_low:
            '一般的な 98 mmol/L をやや下回ります（施設により下限 96 mmol/L の場合もあります）。',
          normal:
            '一般的な成人参考範囲の目安です（施設により 96–106 や 99–110 mmol/L の場合もあります）。',
          mild_high:
            '軽度の上昇です。脱水や生食輸液、施設基準差（上限 110 mmol/L の施設もあります）などが考えられます。',
          moderate_high:
            '中等度の上昇です。高クロール性代謝性アシドーシス、高 Na 血症、腎機能などの確認が必要です。',
          severe_high:
            '著明な高値域です。電解質・腎機能・酸塩基平衡の速やかな医療機関受診が推奨されます。',
        } as Record<ChlorideBand, string>,
        formulaSectionTitle: '換算口径と臨床上の注意点',
        caveats: [
          {
            title: '1価陰イオン・標準換算係数',
            desc: `塩素（Cl⁻）の原子量は約 35.453 g/mol、価数 −1 のため 1 mmol/L = 1 mEq/L となり、1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL（1 mg/dL ≈ 0.2821 mmol/L）で換算されます。`,
          },
          {
            title: '酸塩基平衡・アニオンギャップとの関係',
            desc: '細胞外液の主要な陰イオンであり、非アニオンギャップ性アシドーシス等では HCO₃⁻ と逆方向に変動し、アニオンギャップ [Na⁺ − (Cl⁻ + HCO₃⁻)] の算出に不可欠です。',
          },
          {
            title: '低クロール・高クロールの主な背景',
            desc: '低値は嘔吐・胃液吸引・利尿薬・水分過剰などで、高値は脱水・0.9% 食塩水負荷・下痢・尿細管性アシドーシスなどで見られます。',
          },
          {
            title: '検査機関差と偽高値干渉',
            desc: '検査施設により基準範囲は異なります（例: 98–107、96–106、99–110 mmol/L）。また臭化物（ブロミド）やヨウ化物が高値の場合、イオン選択性電極法で偽高値となることがあります。',
          },
        ],
        reportTitle: 'DevToolBox 血清クロール単位換算レポート',
        reportResultPrefix: '換算結果（血清クロール）',
        reportBandPrefix: '参考区分',
        reportFactorLine: `換算口径: Cl⁻ 1価イオン, 1 mmol/L = 1 mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。クロールは Na や HCO₃⁻・臨床状態とあわせて評価が必要です。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のクロール単位です。',
          empty_value: '血清クロール値を入力してください。',
          invalid_value: '有効なクロール数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L（${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L / ${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL）です。`,
        } as Record<ChlorideErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 需结合血钠与酸碱平衡综合评估',
      disclaimerBody:
        '成人血清氯常见参考区间约为 98–107 mmol/L（不同医院实验室与方法学可能存在差异，如 96–106、98–106 或 WS/T 404.3 的 99–110 mmol/L）。血氯与血钠、碳酸氢根（HCO₃⁻）及阴离子间隙密切相关，不能仅凭单一血氯数值自行补液、限盐或用药。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_102mmol: '102 mmol/L（常见正常）',
        low_88mmol: '88 mmol/L（中度偏低）',
        mild_low_95mmol: '95 mmol/L（轻度偏低）',
        high_116mmol: '116 mmol/L（中度偏高）',
        normal_354mg: '354.5 mg/dL（mg/dL 示例）',
      } as Record<ChloridePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清氯单位三向换算（mmol/L ↔ mEq/L ↔ mg/dL）',
      unitLabel: '血氯输入单位',
      inputLabel: '血清氯实测值',
      inputHint:
        unit === 'mmol_l'
          ? `有效范围：${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L · 1 mmol/L = ${CHLORIDE_MEQ_PER_MMOL} mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
          : unit === 'meq_l'
            ? `有效范围：${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`
            : `有效范围：${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL · 1 mg/dL ≈ 0.2821 mmol/L（÷ ${CHLORIDE_MG_DL_PER_MMOL}）`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mmol_l: `1 mmol/L = 1 mEq/L（一价 Cl⁻）`,
        meq_l: `mmol/L × ${CHLORIDE_MEQ_PER_MMOL}（一价离子）`,
        mg_dl: `mmol/L × ${CHLORIDE_MG_DL_PER_MMOL}`,
      },
      spectrumTitle: '实测值参考刻度 (mmol/L·分段刻度)',
      criticalWarningTitle: '血氯明显异常 · 建议及时结合电解质与酸碱指标就医评估',
      criticalWarningBody:
        '中重度低氯（< 90 mmol/L）或高氯（≥ 115 mmol/L）常提示明显的水电解质、肾脏或酸碱平衡紊乱，建议尽快就医并结合血钠、血钾、碳酸氢根（HCO₃⁻）与血气分析综合判断。',
      abnormalWarningTitle: '提示：血氯须结合血钠、碳酸氢根及体液状态综合解读',
      abnormalWarningBody:
        '轻度血氯波动可能受脱水、饮水/输液（如生理盐水）、利尿剂、呕吐或腹泻影响。切勿仅凭换算数值自行调整补液或用药。',
      bands: {
        severe_low: '重度偏低参考区间（< 80 mmol/L）',
        moderate_low: '中度偏低参考区间（80–89 mmol/L）',
        mild_low: '轻度偏低参考区间（90–97 mmol/L）',
        normal: '成人常见正常参考区间（98–107 mmol/L）',
        mild_high: '轻度偏高参考区间（108–114 mmol/L）',
        moderate_high: '中度偏高参考区间（115–124 mmol/L）',
        severe_high: '重度偏高 / 危急值风险区间（≥ 125 mmol/L）',
      } as Record<ChlorideBand, string>,
      refSectionTitle: '成人血清氯常见参考区间分级与对照表',
      refSectionSubtitle:
        '参考区间因实验室仪器与方法学而异（常见 98–107 mmol/L，部分医院使用 96–106 mmol/L 或中国 WS/T 404.3 的 99–110 mmol/L）。请以化验单所附区间为准，并由医生综合判断。',
      tableTitle: '成人血清氯常见参考分级对照表',
      colCategory: '参考分级',
      colMmol: 'mmol/L',
      colMeq: 'mEq/L',
      colMgDl: 'mg/dL',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        severe_low: '重度偏低区间',
        moderate_low: '中度偏低区间',
        mild_low: '轻度偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻度偏高区间',
        moderate_high: '中度偏高区间',
        severe_high: '重度偏高区间',
      } as Record<ChlorideBand, string>,
      rowNotes: {
        severe_low: '显著低于常规下限，常见于严重代谢性碱中毒、剧烈呕吐或重度低钠等，须及时就医。',
        moderate_low: '中度偏低，建议医生结合血钠、碳酸氢根、呕吐/胃液丢失及利尿剂用药排查原因。',
        mild_low: '轻度低于 98 mmol/L（部分实验室下限为 96 mmol/L），注意结合补液与消化道丢失评估。',
        normal: '成人常见血清氯参考范围（部分实验室采用 96–106、98–106 或 99–110 mmol/L）。',
        mild_high: '轻度升高（部分实验室上限为 110 mmol/L），可能与轻度脱水、生理盐水输注等有关。',
        moderate_high: '中度升高，须排查高氯性代谢性酸中毒、高钠脱水、腹泻或肾小管功能异常。',
        severe_high: '重度高氯危急风险区间，常伴明显电解质或酸碱失衡，建议立即就医评估。',
      } as Record<ChlorideBand, string>,
      formulaSectionTitle: '换算口径与临床注意事项',
      caveats: [
        {
          title: '一价阴离子精确换算口径（Cl⁻）',
          desc: `氯原子量约 35.453 g/mol、价态 −1（Cl⁻），故 1 mmol/L = 1 mEq/L；标准临床换算取 1 mmol/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL（即 1 mg/dL ≈ 0.2821 mmol/L）。`,
        },
        {
          title: '酸碱平衡与阴离子间隙的关键指标',
          desc: '氯离子是细胞外液最主要的阴离子，在非阴离子间隙酸碱失衡中常与碳酸氢根（HCO₃⁻）呈反向变化，并用于计算血清阴离子间隙 [Na⁺ − (Cl⁻ + HCO₃⁻)]。',
        },
        {
          title: '低氯与高氯常见诱因',
          desc: '低氯常见于频繁呕吐、胃肠减压、袢/噻嗪类利尿剂及水中毒；高氯常见于脱水、大量输注 0.9% 氯化钠、严重腹泻及肾小管酸中毒。',
        },
        {
          title: '参考区间差异与测定干扰',
          desc: '各实验室参考区间略有差异（如 98–107、96–106 或 99–110 mmol/L）；此外体内溴化物或碘化物升高可能在部分离子选择性电极法中引起假性高氯。本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清氯单位换算报告',
      reportResultPrefix: '血清氯换算结果',
      reportBandPrefix: '参考区间定位',
      reportFactorLine: `换算口径：氯为一价离子，1 mmol/L = 1 mEq/L ≈ ${CHLORIDE_MG_DL_PER_MMOL} mg/dL`,
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，仅供参考，不能替代医生判断；血氯须结合血钠、碳酸氢根及临床情况综合评估。',
      errors: {
        invalid_unit: '不支持的血氯单位。',
        empty_value: '请输入血清氯数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血氯数值必须大于 0。',
        value_out_of_range: `请输入有效血氯范围：${MIN_CHLORIDE_MMOL_L}–${MAX_CHLORIDE_MMOL_L} mmol/L（${MIN_CHLORIDE_MEQ_L}–${MAX_CHLORIDE_MEQ_L} mEq/L / ${MIN_CHLORIDE_MG_DL}–${MAX_CHLORIDE_MG_DL} mg/dL）。`,
      } as Record<ChlorideErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: ChlorideUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertChloride(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: ChloridePreset) => {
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
      `  mEq/L:  ${data.meqL.toFixed(2)} mEq/L`,
      `  mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      ui.reportFactorLine,
      '------------------------------',
      ui.reportDisclaimer,
    ].join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Medical Disclaimer Banner */}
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

            {/* Chloride Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CHLORIDE_UNIT_OPTIONS.map(opt => (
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

            {/* Chloride Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="chloride-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="chloride-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {CHLORIDE_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      <div className="font-semibold">{ui.abnormalWarningTitle}</div>
                      <p className="leading-relaxed">{ui.abnormalWarningBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colMeq}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {CHLORIDE_REFERENCE_RANGES.map(row => {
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
                          {row.meqLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mgDlRange}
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
