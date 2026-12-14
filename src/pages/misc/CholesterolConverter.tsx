import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CHOLESTEROL_MMOL_PER_MG_DL,
  HDL_REFERENCE_RANGES,
  LDL_REFERENCE_RANGES,
  MAX_CHOLESTEROL_MG_DL,
  MAX_LIPID_MMOL_L,
  MAX_TG_MG_DL,
  MIN_CHOLESTEROL_MG_DL,
  MIN_LIPID_MMOL_L,
  MIN_TG_MG_DL,
  TC_REFERENCE_RANGES,
  TG_REFERENCE_RANGES,
  TRIGLYCERIDE_MMOL_PER_MG_DL,
  convertLipid,
  parseAndCalculateLipid,
  parseAndCalculateLipidPanel,
  type CholesterolErrorCode,
  type LipidBand,
  type LipidPanelRawInput,
  type LipidReferenceRow,
  type LipidType,
  type LipidUnit,
} from '../../lib/cholesterolConverter'
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  Calculator,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface CholesterolPreset {
  id: 'ideal_panel' | 'borderline_tc' | 'high_tg_panel' | 'us_mg_dl'
  singleType: LipidType
  singleUnit: LipidUnit
  singleValue: string
  panel: LipidPanelRawInput
}

const PRESETS: readonly CholesterolPreset[] = [
  {
    id: 'ideal_panel',
    singleType: 'tc',
    singleUnit: 'mg_dl',
    singleValue: '200',
    panel: {
      tc: { value: '185', unit: 'mg_dl' },
      ldl: { value: '95', unit: 'mg_dl' },
      hdl: { value: '58', unit: 'mg_dl' },
      tg: { value: '110', unit: 'mg_dl' },
    },
  },
  {
    id: 'borderline_tc',
    singleType: 'ldl',
    singleUnit: 'mmol_l',
    singleValue: '3.6',
    panel: {
      tc: { value: '5.6', unit: 'mmol_l' },
      ldl: { value: '3.6', unit: 'mmol_l' },
      hdl: { value: '1.1', unit: 'mmol_l' },
      tg: { value: '1.9', unit: 'mmol_l' },
    },
  },
  {
    id: 'high_tg_panel',
    singleType: 'tg',
    singleUnit: 'mg_dl',
    singleValue: '150',
    panel: {
      tc: { value: '245', unit: 'mg_dl' },
      ldl: { value: '152', unit: 'mg_dl' },
      hdl: { value: '36', unit: 'mg_dl' },
      tg: { value: '260', unit: 'mg_dl' },
    },
  },
  {
    id: 'us_mg_dl',
    singleType: 'hdl',
    singleUnit: 'mg_dl',
    singleValue: '62',
    panel: {
      tc: { value: '200', unit: 'mg_dl' },
      ldl: { value: '118', unit: 'mg_dl' },
      hdl: { value: '62', unit: 'mg_dl' },
      tg: { value: '150', unit: 'mg_dl' },
    },
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<LipidBand, string> = {
  optimal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  desirable:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  near_optimal:
    'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-800',
  borderline_high:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  high: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  very_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  hdl_low:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  hdl_acceptable:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  hdl_high:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
}

const LIPID_ORDER: readonly LipidType[] = ['tc', 'ldl', 'hdl', 'tg']

interface SpectrumSpec {
  maxMmol: number
  segments: readonly { pct: number; color: string; title: string }[]
  ticks: readonly { pct: number; label: string }[]
}

const SPECTRUM_SPECS: Record<LipidType, SpectrumSpec> = {
  tc: {
    maxMmol: 9,
    segments: [
      { pct: 57.8, color: 'bg-emerald-500', title: '< 5.2' },
      { pct: 11.1, color: 'bg-amber-400', title: '5.2 – 6.2' },
      { pct: 31.1, color: 'bg-rose-500', title: '≥ 6.2' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 57.8, label: '5.2' },
      { pct: 68.9, label: '6.2' },
      { pct: 100, label: '9+' },
    ],
  },
  ldl: {
    maxMmol: 6.5,
    segments: [
      { pct: 40, color: 'bg-emerald-500', title: '< 2.6' },
      { pct: 12.3, color: 'bg-teal-400', title: '2.6 – 3.4' },
      { pct: 10.8, color: 'bg-amber-400', title: '3.4 – 4.1' },
      { pct: 12.3, color: 'bg-orange-400', title: '4.1 – 4.9' },
      { pct: 24.6, color: 'bg-rose-500', title: '≥ 4.9' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 40, label: '2.6' },
      { pct: 52.3, label: '3.4' },
      { pct: 63.1, label: '4.1' },
      { pct: 75.4, label: '4.9' },
      { pct: 100, label: '6.5+' },
    ],
  },
  hdl: {
    maxMmol: 2.5,
    segments: [
      { pct: 40, color: 'bg-amber-400', title: '< 1.0' },
      { pct: 24, color: 'bg-sky-400', title: '1.0 – 1.6' },
      { pct: 36, color: 'bg-emerald-500', title: '≥ 1.6' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 40, label: '1.0' },
      { pct: 64, label: '1.6' },
      { pct: 100, label: '2.5+' },
    ],
  },
  tg: {
    maxMmol: 7,
    segments: [
      { pct: 24.3, color: 'bg-emerald-500', title: '< 1.7' },
      { pct: 8.6, color: 'bg-amber-400', title: '1.7 – 2.3' },
      { pct: 47.1, color: 'bg-orange-400', title: '2.3 – 5.6' },
      { pct: 20, color: 'bg-rose-500', title: '≥ 5.6' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 24.3, label: '1.7' },
      { pct: 32.9, label: '2.3' },
      { pct: 80, label: '5.6' },
      { pct: 100, label: '7+' },
    ],
  },
}

export default function CholesterolConverter() {
  const { language } = useI18n()

  const [singleType, setSingleType] = useState<LipidType>(DEFAULT_PRESET.singleType)
  const [singleUnit, setSingleUnit] = useState<LipidUnit>(DEFAULT_PRESET.singleUnit)
  const [singleValue, setSingleValue] = useState<string>(DEFAULT_PRESET.singleValue)

  const [panelInput, setPanelInput] = useState<LipidPanelRawInput>(DEFAULT_PRESET.panel)

  const singleResult = useMemo(
    () =>
      parseAndCalculateLipid({
        value: singleValue,
        lipidType: singleType,
        unit: singleUnit,
      }),
    [singleValue, singleType, singleUnit]
  )

  const panelResult = useMemo(
    () => parseAndCalculateLipidPanel(panelInput),
    [panelInput]
  )

  const singleData =
    singleResult.ok && 'data' in singleResult ? singleResult.data : null
  const singleError =
    !singleResult.ok && 'error' in singleResult ? singleResult.error : null

  const ui = useMemo(() => {
    const isTg = singleType === 'tg'
    const minMg = isTg ? MIN_TG_MG_DL : MIN_CHOLESTEROL_MG_DL
    const maxMg = isTg ? MAX_TG_MG_DL : MAX_CHOLESTEROL_MG_DL
    const activeFactor = isTg
      ? TRIGLYCERIDE_MMOL_PER_MG_DL
      : CHOLESTEROL_MMOL_PER_MG_DL

    if (language === 'en-US') {
      return {
        disclaimerTitle: 'For Reference Only · Cannot Replace Medical Judgment',
        disclaimerBody:
          'Lipid reference ranges and treatment targets vary significantly across clinical guidelines (e.g., ACC/AHA, ESC/EAS, Chinese guidelines), laboratories, age, sex, and individual cardiovascular risk (such as diabetes, ASCVD history, or hypertension). Results are for unit conversion and educational reference only and cannot replace a physician diagnosis.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          ideal_panel: 'Healthy Lipid Panel (mg/dL)',
          borderline_tc: 'Borderline Panel (mmol/L)',
          high_tg_panel: 'Elevated Cholesterol & TG',
          us_mg_dl: 'TC 200 / TG 150 Verification',
        } as Record<CholesterolPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        singleCardTitle: 'Single Lipid Unit Converter (mg/dL ↔ mmol/L)',
        lipidTypeLabel: 'Lipid Marker',
        unitLabel: 'Input Unit',
        inputLabel: 'Measured Value',
        lipidNames: {
          tc: 'Total Cholesterol (TC)',
          ldl: 'LDL Cholesterol (LDL-C)',
          hdl: 'HDL Cholesterol (HDL-C)',
          tg: 'Triglycerides (TG)',
        } as Record<LipidType, string>,
        lipidShortNames: {
          tc: 'TC',
          ldl: 'LDL-C',
          hdl: 'HDL-C',
          tg: 'TG',
        } as Record<LipidType, string>,
        factorBadges: {
          cholesterol: `Cholesterol Factor: ×${CHOLESTEROL_MMOL_PER_MG_DL} (mg/dL → mmol/L)`,
          tg: `TG Specific Factor: ×${TRIGLYCERIDE_MMOL_PER_MG_DL} (differs from cholesterol!)`,
        },
        singleHint:
          singleUnit === 'mg_dl'
            ? `Valid range: ${minMg}–${maxMg} mg/dL · 1 mg/dL = ${activeFactor} mmol/L`
            : `Valid range: ${MIN_LIPID_MMOL_L}–${MAX_LIPID_MMOL_L} mmol/L · 1 mmol/L ≈ ${(1 / activeFactor).toFixed(2)} mg/dL`,
        mgDlUnit: 'mg/dL',
        mmolUnit: 'mmol/L',
        roundedIntLabel: 'Rounded Integer',
        spectrumTitle: 'Reference Scale (mmol/L)',
        bands: {
          optimal: 'Optimal Reference',
          desirable: 'Desirable Reference',
          near_optimal: 'Near / Above Optimal',
          normal: 'Normal Reference',
          borderline_high: 'Borderline High',
          high: 'High',
          very_high: 'Very High',
          hdl_low: 'Low HDL (Risk Factor)',
          hdl_acceptable: 'Acceptable HDL',
          hdl_high: 'Protective HDL Reference',
        } as Record<LipidBand, string>,
        panelCardTitle: 'Full 4-Item Lipid Panel Converter',
        panelSubtitle:
          'TC, LDL-C, and HDL-C automatically use ×0.02586; Triglycerides (TG) separately use ×0.01129.',
        setAllMgDl: 'All mg/dL',
        setAllMmolL: 'All mmol/L',
        clearPanel: 'Clear',
        optionalPlaceholder: 'Optional',
        nonHdlLabel: 'Non-HDL Cholesterol (TC − HDL)',
        tcHdlRatioLabel: 'TC / HDL Ratio',
        ldlHdlRatioLabel: 'LDL / HDL Ratio',
        tcLtHdlWarning:
          'Note: Total Cholesterol is lower than HDL-C, which is physiologically inconsistent — please verify inputs.',
        refSectionTitle: 'Common Adult Lipid Reference Intervals',
        refSectionSubtitle:
          'General primary-prevention reference thresholds (guidelines differ; patients with ASCVD, diabetes, or high risk often have stricter LDL-C targets such as <1.8 or <1.4 mmol/L). TG uses a separate conversion factor (×0.01129).',
        tableTitles: {
          tc: 'Total Cholesterol (TC · ×0.02586)',
          ldl: 'LDL Cholesterol (LDL-C · ×0.02586)',
          hdl: 'HDL Cholesterol (HDL-C · ×0.02586)',
          tg: 'Triglycerides (TG · ×0.01129)',
        } as Record<LipidType, string>,
        colCategory: 'Category',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        rowLabels: {
          tc_desirable: 'Desirable',
          tc_borderline: 'Borderline High',
          tc_high: 'High',
          ldl_optimal: 'Optimal (General)',
          ldl_near_optimal: 'Near / Above Optimal',
          ldl_borderline: 'Borderline High',
          ldl_high: 'High',
          ldl_very_high: 'Very High',
          hdl_low: 'Low (Men <1.0 / Women often <1.3)',
          hdl_acceptable: 'Acceptable',
          hdl_high: 'High (Protective)',
          tg_normal: 'Normal',
          tg_borderline: 'Borderline High',
          tg_high: 'High',
          tg_very_high: 'Very High',
        } as Record<string, string>,
        formulaSectionTitle: 'Conversion Factors & Clinical Caveats',
        caveats: [
          {
            title: 'Cholesterol Factor (×0.02586)',
            desc: 'TC, LDL-C, and HDL-C share the molecular weight of cholesterol (~386.65 g/mol), so 1 mg/dL = 0.02586 mmol/L (1 mmol/L ≈ 38.67 mg/dL). Example: 200 mg/dL ≈ 5.17 mmol/L.',
          },
          {
            title: 'Triglyceride Factor (×0.01129)',
            desc: 'Triglycerides have a much larger average molecular weight (~885.4 g/mol), so TG uses 1 mg/dL = 0.01129 mmol/L (1 mmol/L ≈ 88.57 mg/dL). Example: 150 mg/dL ≈ 1.69 mmol/L.',
          },
          {
            title: 'Guideline & Rounding Differences',
            desc: '200 mg/dL converts to 5.17 mmol/L, whereas Chinese/ESC guidelines round the desirable TC cutoff to 5.2 mmol/L. Individual LDL-C goals depend on age and cardiovascular risk stratification.',
          },
          {
            title: 'Non-HDL-C & Fasting Context',
            desc: 'Non-HDL-C (TC − HDL-C) captures all atherogenic lipoproteins. High triglycerides (especially ≥ 4.5 mmol/L / 400 mg/dL) can invalidate calculated Friedewald LDL-C.',
          },
        ],
        reportTitle: 'DevToolBox Lipid & Cholesterol Conversion Report',
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by guideline, age, and cardiovascular risk. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_lipid_type: 'Unsupported lipid type.',
          invalid_unit: 'Unsupported concentration unit.',
          empty_value: 'Please enter a lipid value.',
          invalid_value: 'Please enter a valid numeric value.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: `Value must be between ${MIN_LIPID_MMOL_L} and ${MAX_LIPID_MMOL_L} mmol/L (${minMg}–${maxMg} mg/dL for ${singleType.toUpperCase()}).`,
        } as Record<CholesterolErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle: '参考用ツール・医師の診断に代わるものではありません',
        disclaimerBody:
          '脂質の基準範囲・管理目標値はガイドライン（日本動脈硬化学会、ESC/EAS、ACC/AHA 等）、検査施設、年齢、性別、および心血管リスク（糖尿病、冠動脈疾患の既往など）により大きく異なります。換算結果は参考用であり、医師の診断・治療判断に代わるものではありません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          ideal_panel: '一般的な良好値（mg/dL）',
          borderline_tc: '境界域パネル（mmol/L）',
          high_tg_panel: '高コレステロール・高TG例',
          us_mg_dl: 'TC 200 / TG 150 検算例',
        } as Record<CholesterolPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        singleCardTitle: '単項目 脂質単位換算（mg/dL ↔ mmol/L）',
        lipidTypeLabel: '脂質項目',
        unitLabel: '入力単位',
        inputLabel: '測定値',
        lipidNames: {
          tc: '総コレステロール (TC)',
          ldl: 'LDL コレステロール (LDL-C)',
          hdl: 'HDL コレステロール (HDL-C)',
          tg: '中性脂肪 / トリグリセリド (TG)',
        } as Record<LipidType, string>,
        lipidShortNames: {
          tc: 'TC',
          ldl: 'LDL-C',
          hdl: 'HDL-C',
          tg: 'TG',
        } as Record<LipidType, string>,
        factorBadges: {
          cholesterol: `コレステロール係数: ×${CHOLESTEROL_MMOL_PER_MG_DL} (mg/dL → mmol/L)`,
          tg: `TG 専用係数: ×${TRIGLYCERIDE_MMOL_PER_MG_DL}（コレステロールと係数が異なります）`,
        },
        singleHint:
          singleUnit === 'mg_dl'
            ? `有効範囲: ${minMg}–${maxMg} mg/dL · 1 mg/dL = ${activeFactor} mmol/L`
            : `有効範囲: ${MIN_LIPID_MMOL_L}–${MAX_LIPID_MMOL_L} mmol/L · 1 mmol/L ≈ ${(1 / activeFactor).toFixed(2)} mg/dL`,
        mgDlUnit: 'mg/dL',
        mmolUnit: 'mmol/L',
        roundedIntLabel: '整数丸め',
        spectrumTitle: '参考スケール (mmol/L)',
        bands: {
          optimal: '至適参考範囲',
          desirable: '望ましい参考範囲',
          near_optimal: 'ほぼ至適 / やや高め',
          normal: '正常参考範囲',
          borderline_high: '境界高値',
          high: '高値',
          very_high: '著明高値',
          hdl_low: '低 HDL（リスク因子）',
          hdl_acceptable: '標準 HDL',
          hdl_high: '高 HDL（保護的参考）',
        } as Record<LipidBand, string>,
        panelCardTitle: '脂質4項目 一括単位換算パネル',
        panelSubtitle:
          'TC・LDL-C・HDL-C は ×0.02586、中性脂肪 (TG) は専用係数 ×0.01129 で自動換算します。',
        setAllMgDl: '全て mg/dL',
        setAllMmolL: '全て mmol/L',
        clearPanel: 'クリア',
        optionalPlaceholder: '任意入力',
        nonHdlLabel: 'Non-HDL コレステロール (TC − HDL)',
        tcHdlRatioLabel: 'TC / HDL 比',
        ldlHdlRatioLabel: 'LDL / HDL 比 (LH比)',
        tcLtHdlWarning:
          '注意: 総コレステロールが HDL-C より小さくなっています。入力値をご確認ください。',
        refSectionTitle: '成人の一般的な脂質基準参考表',
        refSectionSubtitle:
          '一次予防向けの一般的な参考区分です（糖尿病や心血管疾患既往等がある場合はより低い LDL-C 目標値が設定されます）。TG は専用係数 ×0.01129 を使用します。',
        tableTitles: {
          tc: '総コレステロール (TC · ×0.02586)',
          ldl: 'LDL コレステロール (LDL-C · ×0.02586)',
          hdl: 'HDL コレステロール (HDL-C · ×0.02586)',
          tg: '中性脂肪 / TG (TG · ×0.01129)',
        } as Record<LipidType, string>,
        colCategory: '区分',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        rowLabels: {
          tc_desirable: '望ましい範囲',
          tc_borderline: '境界高値',
          tc_high: '高値',
          ldl_optimal: '至適（一般）',
          ldl_near_optimal: 'ほぼ至適',
          ldl_borderline: '境界高値',
          ldl_high: '高値',
          ldl_very_high: '著明高値',
          hdl_low: '低値（男性 <1.0 / 女性 <1.3 目安）',
          hdl_acceptable: '標準範囲',
          hdl_high: '高値（保護的）',
          tg_normal: '正常範囲',
          tg_borderline: '境界高値',
          tg_high: '高値',
          tg_very_high: '著明高値',
        } as Record<string, string>,
        formulaSectionTitle: '換算係数と臨床上の注意点',
        caveats: [
          {
            title: 'コレステロール換算係数 (×0.02586)',
            desc: 'TC・LDL-C・HDL-C はコレステロール分子量（約 386.65 g/mol）に基づくため 1 mg/dL = 0.02586 mmol/L（1 mmol/L ≈ 38.67 mg/dL）となります。例：200 mg/dL ≈ 5.17 mmol/L。',
          },
          {
            title: '中性脂肪 (TG) 専用係数 (×0.01129)',
            desc: '中性脂肪は分子量が異なるため（平均約 885.4 g/mol）、1 mg/dL = 0.01129 mmol/L（1 mmol/L ≈ 88.57 mg/dL）を用います。例：150 mg/dL ≈ 1.69 mmol/L。',
          },
          {
            title: 'ガイドラインと端数処理の差',
            desc: '200 mg/dL は 5.17 mmol/L ですが、国際基準によっては 5.2 mmol/L に丸められます。LDL-C の目標値は年齢や既往歴により異なります。',
          },
          {
            title: 'Non-HDL-C と空腹時採血',
            desc: 'Non-HDL-C（TC − HDL-C）は動脈硬化惹起性リポ蛋白を総合評価します。TG が 400 mg/dL 以上では Friedewald 式による LDL 推算が不正確になります。',
          },
        ],
        reportTitle: 'DevToolBox 脂質・コレステロール単位換算レポート',
        reportDisclaimer:
          '注記：基準範囲はガイドライン・年齢・個人リスクにより異なります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_lipid_type: 'サポートされていない脂質項目です。',
          invalid_unit: 'サポートされていない単位です。',
          empty_value: '数値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_LIPID_MMOL_L}–${MAX_LIPID_MMOL_L} mmol/L（${singleType.toUpperCase()} は ${minMg}–${maxMg} mg/dL）です。`,
        } as Record<CholesterolErrorCode, string>,
      }
    }

    return {
      disclaimerTitle: '仅供参考 · 不能替代医生判断',
      disclaimerBody:
        '血脂参考区间与控制目标因临床指南（中国血脂管理指南、ESC/EAS、ACC/AHA 等）、检测方法、年龄、性别及个体心血管风险（如是否合并糖尿病、高血压、冠心病等）而异。本工具换算结果与参考区间仅供科普与核对参考，不能替代医生诊断或用药决策。',
      presetsLabel: '快捷预设',
      presetNames: {
        ideal_panel: '常见理想血脂（mg/dL）',
        borderline_tc: '边缘升高示例（mmol/L）',
        high_tg_panel: '胆固醇与甘油三酯偏高',
        us_mg_dl: 'TC 200 / TG 150 对照',
      } as Record<CholesterolPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      singleCardTitle: '单项血脂单位换算（mg/dL ↔ mmol/L）',
      lipidTypeLabel: '血脂指标',
      unitLabel: '输入单位',
      inputLabel: '测定数值',
      lipidNames: {
        tc: '总胆固醇 (TC)',
        ldl: '低密度脂蛋白 (LDL-C)',
        hdl: '高密度脂蛋白 (HDL-C)',
        tg: '甘油三酯 (TG)',
      } as Record<LipidType, string>,
      lipidShortNames: {
        tc: 'TC',
        ldl: 'LDL-C',
        hdl: 'HDL-C',
        tg: 'TG',
      } as Record<LipidType, string>,
      factorBadges: {
        cholesterol: `胆固醇换算系数：×${CHOLESTEROL_MMOL_PER_MG_DL}（mg/dL → mmol/L）`,
        tg: `甘油三酯专用系数：×${TRIGLYCERIDE_MMOL_PER_MG_DL}（与胆固醇不同，单独换算）`,
      },
      singleHint:
        singleUnit === 'mg_dl'
          ? `有效范围：${minMg}–${maxMg} mg/dL · 1 mg/dL = ${activeFactor} mmol/L`
          : `有效范围：${MIN_LIPID_MMOL_L}–${MAX_LIPID_MMOL_L} mmol/L · 1 mmol/L ≈ ${(1 / activeFactor).toFixed(2)} mg/dL`,
      mgDlUnit: 'mg/dL',
      mmolUnit: 'mmol/L',
      roundedIntLabel: '整数近似',
      spectrumTitle: '参考区间刻度 (mmol/L)',
      bands: {
        optimal: '理想参考水平',
        desirable: '合适参考水平',
        near_optimal: '接近理想 / 轻度偏高',
        normal: '正常参考水平',
        borderline_high: '边缘升高参考',
        high: '升高参考',
        very_high: '显著升高参考',
        hdl_low: 'HDL 偏低（不利因素）',
        hdl_acceptable: 'HDL 一般水平',
        hdl_high: 'HDL 较高（保护性参考）',
      } as Record<LipidBand, string>,
      panelCardTitle: '血脂四项联算面板 (TC / LDL / HDL / TG)',
      panelSubtitle:
        'TC、LDL-C、HDL-C 自动采用 ×0.02586；甘油三酯 (TG) 单独采用 ×0.01129。',
      setAllMgDl: '全部 mg/dL',
      setAllMmolL: '全部 mmol/L',
      clearPanel: '清空',
      optionalPlaceholder: '选填',
      nonHdlLabel: '非高密度脂蛋白胆固醇 (Non-HDL-C = TC − HDL)',
      tcHdlRatioLabel: 'TC / HDL 比值',
      ldlHdlRatioLabel: 'LDL / HDL 比值',
      tcLtHdlWarning:
        '提示：当前总胆固醇 (TC) 小于 HDL-C，生理上不符合常规关系，请核对输入单位或数值。',
      refSectionTitle: '常见成人血脂参考区间对照表',
      refSectionSubtitle:
        '以下为一般成人的常规筛查参考阈值（不同指南及高危/极高危人群目标值不同，例如冠心病或糖尿病患者 LDL-C 目标常需 <1.8 或 <1.4 mmol/L）。注意甘油三酯换算系数（×0.01129）与胆固醇（×0.02586）不同。',
      tableTitles: {
        tc: '总胆固醇 (TC · 系数 ×0.02586)',
        ldl: '低密度脂蛋白胆固醇 (LDL-C · 系数 ×0.02586)',
        hdl: '高密度脂蛋白胆固醇 (HDL-C · 系数 ×0.02586)',
        tg: '甘油三酯 (TG · 专用系数 ×0.01129)',
      } as Record<LipidType, string>,
      colCategory: '参考区间分类',
      colMmol: 'mmol/L',
      colMgDl: 'mg/dL',
      rowLabels: {
        tc_desirable: '合适水平',
        tc_borderline: '边缘升高',
        tc_high: '升高',
        ldl_optimal: '理想水平（一般人群）',
        ldl_near_optimal: '合适 / 接近理想',
        ldl_borderline: '边缘升高',
        ldl_high: '升高',
        ldl_very_high: '显著升高',
        hdl_low: '偏低（男性 <1.0 / 女性常 <1.3）',
        hdl_acceptable: '一般水平',
        hdl_high: '较高（保护性参考）',
        tg_normal: '正常水平',
        tg_borderline: '边缘升高',
        tg_high: '升高',
        tg_very_high: '显著升高',
      } as Record<string, string>,
      formulaSectionTitle: '换算公式与注意事项',
      caveats: [
        {
          title: '胆固醇换算系数（×0.02586）',
          desc: '总胆固醇 (TC)、LDL-C 与 HDL-C 均以胆固醇分子量（约 386.65 g/mol）计，因此 1 mg/dL = 0.02586 mmol/L（1 mmol/L ≈ 38.67 mg/dL）。例如 200 mg/dL ≈ 5.17 mmol/L。',
        },
        {
          title: '甘油三酯专用系数（×0.01129）',
          desc: '甘油三酯平均分子量较大（约 885.4 g/mol），换算系数为 1 mg/dL = 0.01129 mmol/L（1 mmol/L ≈ 88.57 mg/dL），切勿混用胆固醇系数。例如 150 mg/dL ≈ 1.69 mmol/L。',
        },
        {
          title: '指南阈值与四舍五入差异',
          desc: '200 mg/dL 换算约 5.17 mmol/L，而中国血脂指南将 TC 合适阈值取整为 < 5.2 mmol/L；此外动脉粥样硬化性心血管疾病（ASCVD）风险分层不同，LDL-C 控制目标亦不同。',
        },
        {
          title: 'Non-HDL-C 与空腹采血影响',
          desc: 'Non-HDL-C（TC − HDL-C）可反映所有致动脉粥样硬化脂蛋白；甘油三酯显著升高（≥ 4.5 mmol/L 或 400 mg/dL）时，传统 Friedewald 公式估算的 LDL-C 会偏离实际值。',
        },
      ],
      reportTitle: 'DevToolBox 胆固醇与血脂单位换算报告',
      reportDisclaimer:
        '提示：参考区间因指南、年龄与个体心血管风险而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_lipid_type: '不支持的血脂指标类型。',
        invalid_unit: '不支持的浓度单位。',
        empty_value: '请输入血脂测定数值。',
        invalid_value: '请输入有效的数字格式数值。',
        non_positive_value: '血脂数值必须大于 0。',
        value_out_of_range: `数值有效范围为 ${MIN_LIPID_MMOL_L}–${MAX_LIPID_MMOL_L} mmol/L（${singleType.toUpperCase()} 对应 ${minMg}–${maxMg} mg/dL）。`,
      } as Record<CholesterolErrorCode, string>,
    }
  }, [language, singleType, singleUnit])

  const handleSingleTypeSwitch = (nextType: LipidType) => {
    if (nextType === singleType) return
    setSingleType(nextType)
  }

  const handleSingleUnitSwitch = (nextUnit: LipidUnit) => {
    if (nextUnit === singleUnit) return
    const trimmed = singleValue.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertLipid(parsed, singleType, singleUnit, nextUnit)
      setSingleValue(
        nextUnit === 'mmol_l' ? converted.toFixed(2) : converted.toFixed(1)
      )
    }
    setSingleUnit(nextUnit)
  }

  const handlePanelFieldChange = (
    type: LipidType,
    patch: Partial<{ value: string; unit: LipidUnit }>
  ) => {
    setPanelInput(prev => {
      const current = prev[type]
      let nextValue = patch.value !== undefined ? patch.value : current.value
      const nextUnit = patch.unit !== undefined ? patch.unit : (current.unit as LipidUnit)

      if (patch.unit && patch.unit !== current.unit && patch.value === undefined) {
        const trimmed = current.value.trim()
        const parsed = Number(trimmed)
        if (trimmed && Number.isFinite(parsed) && parsed > 0) {
          const converted = convertLipid(
            parsed,
            type,
            current.unit as LipidUnit,
            patch.unit
          )
          nextValue =
            patch.unit === 'mmol_l' ? converted.toFixed(2) : converted.toFixed(1)
        }
      }

      return {
        ...prev,
        [type]: { value: nextValue, unit: nextUnit },
      }
    })
  }

  const handleSetAllPanelUnits = (targetUnit: LipidUnit) => {
    setPanelInput(prev => {
      const next = { ...prev }
      for (const type of LIPID_ORDER) {
        const cur = prev[type]
        if (cur.unit === targetUnit) continue
        const trimmed = cur.value.trim()
        const parsed = Number(trimmed)
        let convertedStr = cur.value
        if (trimmed && Number.isFinite(parsed) && parsed > 0) {
          const converted = convertLipid(
            parsed,
            type,
            cur.unit as LipidUnit,
            targetUnit
          )
          convertedStr =
            targetUnit === 'mmol_l' ? converted.toFixed(2) : converted.toFixed(1)
        }
        next[type] = { value: convertedStr, unit: targetUnit }
      }
      return next
    })
  }

  const handleClearPanel = () => {
    setPanelInput({
      tc: { value: '', unit: panelInput.tc.unit },
      ldl: { value: '', unit: panelInput.ldl.unit },
      hdl: { value: '', unit: panelInput.hdl.unit },
      tg: { value: '', unit: panelInput.tg.unit },
    })
  }

  const applyPreset = (preset: CholesterolPreset) => {
    setSingleType(preset.singleType)
    setSingleUnit(preset.singleUnit)
    setSingleValue(preset.singleValue)
    setPanelInput({
      tc: { ...preset.panel.tc },
      ldl: { ...preset.panel.ldl },
      hdl: { ...preset.panel.hdl },
      tg: { ...preset.panel.tg },
    })
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const spectrumSpec = SPECTRUM_SPECS[singleType]
  const gaugePct = useMemo(() => {
    if (!singleData) return 0
    return Math.max(
      1,
      Math.min(99, (singleData.mmolL / spectrumSpec.maxMmol) * 100)
    )
  }, [singleData, spectrumSpec.maxMmol])

  const reportText = useMemo(() => {
    const lines = [ui.reportTitle, '------------------------------']
    if (singleData) {
      lines.push(
        `[${ui.singleCardTitle}]`,
        `${ui.lipidNames[singleData.lipidType]}: ${singleData.mmolL.toFixed(2)} mmol/L = ${singleData.mgDl.toFixed(1)} mg/dL (~${singleData.mgDlRoundedInt} mg/dL) [×${singleData.factor}]`,
        `  -> ${ui.bands[singleData.band]}`
      )
    }
    const validPanelEntries = LIPID_ORDER.filter(t => panelResult.items[t]?.ok)
    if (validPanelEntries.length > 0) {
      lines.push('', `[${ui.panelCardTitle}]`)
      for (const t of validPanelEntries) {
        const res = panelResult.items[t]
        if (res && res.ok) {
          lines.push(
            `${ui.lipidShortNames[t]}: ${res.data.mmolL.toFixed(2)} mmol/L = ${res.data.mgDl.toFixed(1)} mg/dL (${ui.bands[res.data.band]})`
          )
        }
      }
      if (panelResult.derived && panelResult.derived.consistentTcAndHdl) {
        lines.push(
          `${ui.nonHdlLabel}: ${panelResult.derived.nonHdlMmolL.toFixed(2)} mmol/L (${panelResult.derived.nonHdlMgDl.toFixed(1)} mg/dL)`,
          `${ui.tcHdlRatioLabel}: ${panelResult.derived.tcHdlRatio.toFixed(2)}`
        )
      }
    }
    lines.push('------------------------------', ui.reportDisclaimer)
    return lines.join('\n')
  }, [singleData, panelResult, ui])

  const hasAnyValidResult = Boolean(
    singleData || LIPID_ORDER.some(t => panelResult.items[t]?.ok)
  )

  const renderRefTable = (
    title: string,
    rows: readonly LipidReferenceRow[]
  ) => (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
              <th className="py-2 pr-3 font-medium">{ui.colMmol}</th>
              <th className="py-2 font-medium">{ui.colMgDl}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
            {rows.map(row => (
              <tr key={row.id}>
                <td className="py-2 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                  >
                    {ui.rowLabels[row.id]}
                  </span>
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mmolRange}
                </td>
                <td className="py-2 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mgDlRange}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Disclaimer Banner */}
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
            <CopyButton
              text={hasAnyValidResult ? reportText : ''}
              label={ui.copyReport}
            />
          </div>
        </section>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Single Lipid Quick Converter */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.singleCardTitle}
                </h2>
              </div>
              {singleData && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[singleData.band]}`}
                >
                  {ui.bands[singleData.band]}
                </span>
              )}
            </div>

            {/* Lipid Type Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.lipidTypeLabel}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {LIPID_ORDER.map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSingleTypeSwitch(type)}
                    className={`px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                      singleType === type
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.lipidShortNames[type]}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-gray-500 dark:text-gray-400">
                  {ui.lipidNames[singleType]}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded font-mono text-[11px] font-medium ${
                    singleType === 'tg'
                      ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {singleType === 'tg'
                    ? ui.factorBadges.tg
                    : ui.factorBadges.cholesterol}
                </span>
              </div>
            </div>

            {/* Unit Switch & Input */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.unitLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['mg_dl', 'mmol_l'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleSingleUnitSwitch(u)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        singleUnit === u
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {u === 'mg_dl' ? ui.mgDlUnit : ui.mmolUnit}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cholesterol-single-input"
                  className="block text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  {ui.inputLabel}
                </label>
                <div className="relative">
                  <input
                    id="cholesterol-single-input"
                    type="number"
                    inputMode="decimal"
                    step={singleUnit === 'mmol_l' ? '0.01' : '1'}
                    value={singleValue}
                    onChange={e => setSingleValue(e.target.value)}
                    className="input-field pr-20 font-mono text-lg"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                    {singleUnit === 'mg_dl' ? ui.mgDlUnit : ui.mmolUnit}
                  </span>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-400 -mt-2">{ui.singleHint}</p>

            {singleError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[singleError]}</span>
              </div>
            )}

            {singleData && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-brand-200/80 dark:border-brand-800/70 bg-brand-50/60 dark:bg-brand-950/25 p-4">
                    <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                      {ui.mmolUnit}
                    </div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {singleData.mmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                      × {singleData.factor}
                    </div>
                  </div>
                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.mgDlUnit}
                    </div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {singleData.mgDl.toFixed(1)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.roundedIntLabel}:{' '}
                      <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                        {singleData.mgDlRoundedInt} mg/dL
                      </span>
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.lipidShortNames[singleType]} · {ui.spectrumTitle}
                    </span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {singleData.mmolL.toFixed(2)} mmol/L
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {spectrumSpec.segments.map(seg => (
                        <div
                          key={seg.title}
                          style={{ width: `${seg.pct}%` }}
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
                      {spectrumSpec.ticks.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === spectrumSpec.ticks.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < spectrumSpec.ticks.length - 1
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
              </div>
            )}
          </section>

          {/* Full 4-Item Lipid Panel Converter */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.panelCardTitle}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.panelSubtitle}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSetAllPanelUnits('mg_dl')}
                  className="px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-brand-400"
                >
                  {ui.setAllMgDl}
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllPanelUnits('mmol_l')}
                  className="px-2 py-1 rounded text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-brand-400"
                >
                  {ui.setAllMmolL}
                </button>
                <button
                  type="button"
                  onClick={handleClearPanel}
                  className="px-2 py-1 rounded text-xs font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  {ui.clearPanel}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {LIPID_ORDER.map(type => {
                const entry = panelInput[type]
                const res = panelResult.items[type]
                const unit = entry.unit as LipidUnit
                const factorLabel =
                  type === 'tg'
                    ? `×${TRIGLYCERIDE_MMOL_PER_MG_DL}`
                    : `×${CHOLESTEROL_MMOL_PER_MG_DL}`

                return (
                  <div
                    key={type}
                    className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`panel-input-${type}`}
                          className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-gray-100"
                        >
                          {ui.lipidNames[type]}
                        </label>
                        <span className="text-[11px] font-mono text-gray-400">
                          {factorLabel}
                        </span>
                      </div>
                      {res && res.ok && (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${BAND_BADGE_COLORS[res.data.band]}`}
                        >
                          {ui.bands[res.data.band]}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5 sm:col-span-5">
                        <input
                          id={`panel-input-${type}`}
                          type="number"
                          inputMode="decimal"
                          step={unit === 'mmol_l' ? '0.01' : '1'}
                          placeholder={ui.optionalPlaceholder}
                          value={entry.value}
                          onChange={e =>
                            handlePanelFieldChange(type, {
                              value: e.target.value,
                            })
                          }
                          className="input-field py-1.5 text-sm font-mono"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-3">
                        <select
                          aria-label={`${ui.lipidShortNames[type]} ${ui.unitLabel}`}
                          value={unit}
                          onChange={e =>
                            handlePanelFieldChange(type, {
                              unit: e.target.value as LipidUnit,
                            })
                          }
                          className="input-field py-1.5 text-xs sm:text-sm"
                        >
                          <option value="mg_dl">mg/dL</option>
                          <option value="mmol_l">mmol/L</option>
                        </select>
                      </div>
                      <div className="col-span-4 sm:col-span-4 text-right font-mono text-xs sm:text-sm text-gray-700 dark:text-gray-200">
                        {res ? (
                          res.ok && 'data' in res ? (
                            unit === 'mg_dl' ? (
                              <span>
                                <strong>{res.data.mmolL.toFixed(2)}</strong> mmol/L
                              </span>
                            ) : (
                              <span>
                                <strong>{res.data.mgDl.toFixed(1)}</strong> mg/dL
                              </span>
                            )
                          ) : !res.ok && 'error' in res ? (
                            <span className="text-red-600 dark:text-red-400 text-xs">
                              {ui.errors[res.error]}
                            </span>
                          ) : null
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {panelResult.derived && (
              <div className="space-y-2 pt-1">
                {!panelResult.derived.consistentTcAndHdl && (
                  <div className="flex items-center gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{ui.tcLtHdlWarning}</span>
                  </div>
                )}
                {panelResult.derived.consistentTcAndHdl && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.nonHdlLabel}
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                        {panelResult.derived.nonHdlMmolL.toFixed(2)} mmol/L
                      </div>
                      <div className="font-mono text-xs text-gray-500 dark:text-gray-400">
                        {panelResult.derived.nonHdlMgDl.toFixed(1)} mg/dL
                      </div>
                    </div>
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.tcHdlRatioLabel}
                      </div>
                      <div className="mt-1 font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
                        {panelResult.derived.tcHdlRatio.toFixed(2)}
                      </div>
                    </div>
                    {panelResult.derived.ldlHdlRatio !== null && (
                      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.ldlHdlRatioLabel}
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
                          {panelResult.derived.ldlHdlRatio.toFixed(2)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Reference Intervals Comparison Tables */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {renderRefTable(ui.tableTitles.tc, TC_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.ldl, LDL_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.hdl, HDL_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.tg, TG_REFERENCE_RANGES)}
          </div>
        </section>

        {/* Formulas & Caveats */}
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
