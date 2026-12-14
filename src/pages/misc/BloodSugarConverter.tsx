import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  EAG_INTERCEPT,
  EAG_SLOPE,
  FASTING_REFERENCE_RANGES,
  GLUCOSE_MG_DL_PER_MMOL_L,
  HBA1C_REFERENCE_RANGES,
  MAX_EAG_MG_DL,
  MAX_EAG_MMOL_L,
  MAX_GLUCOSE_MG_DL,
  MAX_GLUCOSE_MMOL_L,
  MAX_HBA1C_PCT,
  MIN_EAG_MG_DL,
  MIN_EAG_MMOL_L,
  MIN_GLUCOSE_MG_DL,
  MIN_GLUCOSE_MMOL_L,
  MIN_HBA1C_PCT,
  POSTPRANDIAL_REFERENCE_RANGES,
  convertGlucose,
  parseAndCalculateA1c,
  parseAndCalculateGlucose,
  type A1cBand,
  type A1cInputMode,
  type BloodSugarErrorCode,
  type GlucoseBand,
  type GlucoseContext,
  type GlucoseUnit,
} from '../../lib/bloodSugarConverter'
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface BloodSugarPreset {
  id: 'fasting_normal' | 'fasting_borderline' | 'postmeal_high' | 'a1c_target' | 'a1c_normal'
  glucoseValue: string
  glucoseUnit: GlucoseUnit
  glucoseContext: GlucoseContext
  a1cValue: string
  a1cMode: A1cInputMode
}

const PRESETS: readonly BloodSugarPreset[] = [
  {
    id: 'fasting_normal',
    glucoseValue: '5.5',
    glucoseUnit: 'mmol_l',
    glucoseContext: 'fasting',
    a1cValue: '5.4',
    a1cMode: 'hba1c',
  },
  {
    id: 'fasting_borderline',
    glucoseValue: '115',
    glucoseUnit: 'mg_dl',
    glucoseContext: 'fasting',
    a1cValue: '6.1',
    a1cMode: 'hba1c',
  },
  {
    id: 'postmeal_high',
    glucoseValue: '9.2',
    glucoseUnit: 'mmol_l',
    glucoseContext: 'postprandial',
    a1cValue: '7.0',
    a1cMode: 'hba1c',
  },
  {
    id: 'a1c_target',
    glucoseValue: '154',
    glucoseUnit: 'mg_dl',
    glucoseContext: 'random',
    a1cValue: '7.0',
    a1cMode: 'hba1c',
  },
  {
    id: 'a1c_normal',
    glucoseValue: '5.0',
    glucoseUnit: 'mmol_l',
    glucoseContext: 'fasting',
    a1cValue: '108',
    a1cMode: 'eag_mg_dl',
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const GLUCOSE_BADGE_COLORS: Record<GlucoseBand, string> = {
  hypo: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800',
  normal: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  elevated: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  diabetes_threshold: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

const A1C_BADGE_COLORS: Record<A1cBand, string> = {
  normal: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  prediabetes: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  diabetes_threshold: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

export default function BloodSugarConverter() {
  const { language } = useI18n()

  const [glucoseUnit, setGlucoseUnit] = useState<GlucoseUnit>(DEFAULT_PRESET.glucoseUnit)
  const [glucoseValue, setGlucoseValue] = useState<string>(DEFAULT_PRESET.glucoseValue)
  const [glucoseContext, setGlucoseContext] = useState<GlucoseContext>(
    DEFAULT_PRESET.glucoseContext
  )

  const [a1cMode, setA1cMode] = useState<A1cInputMode>(DEFAULT_PRESET.a1cMode)
  const [a1cValue, setA1cValue] = useState<string>(DEFAULT_PRESET.a1cValue)

  const glucoseResult = useMemo(
    () =>
      parseAndCalculateGlucose({
        value: glucoseValue,
        unit: glucoseUnit,
        context: glucoseContext,
      }),
    [glucoseValue, glucoseUnit, glucoseContext]
  )

  const a1cResult = useMemo(
    () =>
      parseAndCalculateA1c({
        value: a1cValue,
        mode: a1cMode,
      }),
    [a1cValue, a1cMode]
  )

  const glucoseData =
    glucoseResult.ok && 'data' in glucoseResult ? glucoseResult.data : null
  const glucoseError =
    !glucoseResult.ok && 'error' in glucoseResult ? glucoseResult.error : null

  const a1cData = a1cResult.ok && 'data' in a1cResult ? a1cResult.data : null
  const a1cError =
    !a1cResult.ok && 'error' in a1cResult ? a1cResult.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle: 'For Reference Only · Cannot Replace Medical Judgment',
        disclaimerBody:
          'Reference ranges vary across clinical guidelines (e.g., ADA, WHO, national guidelines), laboratories, age, pregnancy status, and individualized care goals. Results are for educational conversion and reference only and cannot replace a physician diagnosis or treatment plan.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          fasting_normal: 'Fasting Normal · 5.5 mmol/L',
          fasting_borderline: 'Elevated Fasting · 115 mg/dL',
          postmeal_high: '2h Post-Meal · 9.2 mmol/L',
          a1c_target: 'HbA1c 7.0% (~154 mg/dL)',
          a1c_normal: 'eAG 108 mg/dL (~5.4%)',
        } as Record<BloodSugarPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        glucoseCardTitle: 'Blood Glucose Unit Converter (mmol/L ↔ mg/dL)',
        unitLabel: 'Input Unit',
        contextLabel: 'Measurement Context',
        contexts: {
          fasting: 'Fasting (≥8h)',
          postprandial: '2h Post-Meal / OGTT',
          random: 'Random / Any Time',
        } as Record<GlucoseContext, string>,
        glucoseInputLabel: 'Blood Glucose Reading',
        glucoseHint:
          glucoseUnit === 'mmol_l'
            ? `Valid range: ${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L (1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL)`
            : `Valid range: ${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL (${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL = 1 mmol/L)`,
        mmolUnit: 'mmol/L',
        mgDlUnit: 'mg/dL',
        roundedIntLabel: 'Rounded Integer',
        glucoseSpectrumTitle: 'Blood Glucose Scale (mmol/L)',
        glucoseBands: {
          hypo: 'Low Glucose Alert (< 3.9 mmol/L)',
          normal: 'Within General Normal Range',
          elevated: 'Elevated / Impaired Reference',
          diabetes_threshold: 'Above Diagnostic Reference Threshold',
        } as Record<GlucoseBand, string>,
        a1cCardTitle: 'HbA1c (%) ↔ Estimated Average Glucose (eAG)',
        a1cModeLabel: 'Input Type',
        a1cModes: {
          hba1c: 'HbA1c (%)',
          eag_mg_dl: 'eAG (mg/dL)',
          eag_mmol_l: 'eAG (mmol/L)',
        } as Record<A1cInputMode, string>,
        a1cInputLabel:
          a1cMode === 'hba1c'
            ? 'HbA1c (NGSP %)'
            : a1cMode === 'eag_mg_dl'
              ? 'Estimated Average Glucose (mg/dL)'
              : 'Estimated Average Glucose (mmol/L)',
        a1cHint:
          a1cMode === 'hba1c'
            ? `Valid range: ${MIN_HBA1C_PCT}–${MAX_HBA1C_PCT}% · Formula: eAG (mg/dL) = ${EAG_SLOPE} × A1c − ${EAG_INTERCEPT}`
            : a1cMode === 'eag_mg_dl'
              ? `Valid range: ${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL · Inverse: A1c = (eAG + ${EAG_INTERCEPT}) / ${EAG_SLOPE}`
              : `Valid range: ${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L · Converted via 1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL`,
        a1cResultLabel: 'HbA1c (NGSP)',
        ifccLabel: 'IFCC Equivalent',
        eagMgDlLabel: 'eAG (mg/dL)',
        eagMmolLabel: 'eAG (mmol/L)',
        a1cBands: {
          normal: 'Normal Reference (< 5.7%)',
          prediabetes: 'Prediabetes Reference (5.7%–6.4%)',
          diabetes_threshold: 'Diabetes Reference (≥ 6.5%)',
        } as Record<A1cBand, string>,
        refTableTitle: 'Fasting, Postprandial & HbA1c Reference Ranges',
        refTableSubtitle:
          'General non-pregnant adult reference thresholds (guidelines differ: e.g., ADA sets fasting impaired threshold at 5.6 mmol/L / 100 mg/dL, whereas WHO/CDS uses 6.1 mmol/L / 110 mg/dL). For reference only.',
        fastingTitle: 'Fasting Plasma Glucose (≥ 8h fast)',
        postTitle: '2-Hour Postprandial / OGTT Glucose',
        a1cTableTitle: 'HbA1c & eAG Reference Table',
        colCategory: 'Category',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        colA1c: 'HbA1c (%)',
        colEagMgDl: 'eAG (mg/dL)',
        colEagMmol: 'eAG (mmol/L)',
        rowLabels: {
          fasting_hypo: 'Hypoglycemia Alert',
          fasting_normal: 'Normal Fasting (WHO/CDS; ADA <5.6)',
          fasting_ifg: 'Impaired Fasting (IFG)',
          fasting_diabetes: 'Diabetes Diagnostic Threshold',
          post_hypo: 'Hypoglycemia Alert',
          post_normal: 'Normal 2h Glucose',
          post_igt: 'Impaired Glucose Tolerance (IGT)',
          post_diabetes: 'Diabetes Diagnostic Threshold',
          a1c_normal: 'Normal Reference',
          a1c_prediabetes: 'Prediabetes Reference',
          a1c_diabetes: 'Diabetes Diagnostic Threshold',
        } as Record<string, string>,
        formulaSectionTitle: 'Formulas & Clinical Caveats',
        caveats: [
          {
            title: 'Molar Conversion Factor',
            desc: 'Glucose molecular weight is 180.16 g/mol, so 1 mmol/L = 18.016 mg/dL (often approximated as 18 in mental math).',
          },
          {
            title: 'ADAG eAG Equation',
            desc: 'eAG (mg/dL) = 28.7 × HbA1c (%) − 46.7 reflects a ~2–3 month weighted average glucose; anemia, hemoglobin variants, pregnancy, or kidney disease can skew HbA1c.',
          },
          {
            title: 'Guideline & Target Differences',
            desc: 'ADA defines IFG starting at 5.6 mmol/L (100 mg/dL), while WHO/CDS uses 6.1 mmol/L (110 mg/dL). Individual HbA1c targets (often <7.0% or <6.5%/<8.0%) depend on age and comorbidities.',
          },
          {
            title: 'Not for Diagnosis or Dosing',
            desc: 'A single fingerstick or converted number cannot diagnose diabetes or guide insulin dosing. Always consult a qualified healthcare professional.',
          },
        ],
        reportTitle: 'DevToolBox Blood Sugar Conversion Report',
        reportDisclaimer:
          'Note: Reference ranges vary by guideline and individual. For reference only; cannot replace a physician diagnosis.',
        errors: {
          invalid_unit: 'Unsupported blood glucose unit.',
          invalid_context: 'Unsupported measurement context.',
          empty_glucose: 'Please enter a blood glucose value.',
          invalid_glucose: 'Please enter a valid numeric blood glucose value.',
          glucose_out_of_range: `Blood glucose must be between ${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L (${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL).`,
          invalid_a1c_mode: 'Unsupported HbA1c/eAG input mode.',
          empty_a1c_value: 'Please enter an HbA1c or eAG value.',
          invalid_a1c_value: 'Please enter a valid numeric HbA1c or eAG value.',
          hba1c_out_of_range: `HbA1c must be between ${MIN_HBA1C_PCT}% and ${MAX_HBA1C_PCT}%.`,
          eag_out_of_range: `eAG must correspond to ${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}% HbA1c (${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL / ${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L).`,
        } as Record<BloodSugarErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle: '参考用ツール・医師の診断に代わるものではありません',
        disclaimerBody:
          '基準範囲はガイドライン（日本糖尿病学会・WHO・ADA 等）、検査施設、年齢、妊娠の有無、個別の治療目標により異なります。本ツールの換算結果と参考区分は教育・参考用であり、医師の診断や治療判断を代替するものではありません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          fasting_normal: '正常空腹時 · 5.5 mmol/L',
          fasting_borderline: '空腹時やや高め · 115 mg/dL',
          postmeal_high: '食後2時間 · 9.2 mmol/L',
          a1c_target: 'HbA1c 7.0%（約 154 mg/dL）',
          a1c_normal: 'eAG 108 mg/dL（約 5.4%）',
        } as Record<BloodSugarPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        glucoseCardTitle: '血糖値単位換算（mmol/L ↔ mg/dL）',
        unitLabel: '入力単位',
        contextLabel: '測定条件',
        contexts: {
          fasting: '空腹時（8時間以上絶食）',
          postprandial: '食後2時間 / OGTT',
          random: '随時血糖',
        } as Record<GlucoseContext, string>,
        glucoseInputLabel: '血糖値',
        glucoseHint:
          glucoseUnit === 'mmol_l'
            ? `有効範囲: ${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L（1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL）`
            : `有効範囲: ${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL（${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL = 1 mmol/L）`,
        mmolUnit: 'mmol/L',
        mgDlUnit: 'mg/dL',
        roundedIntLabel: '整数丸め値',
        glucoseSpectrumTitle: '血糖値スケール（mmol/L）',
        glucoseBands: {
          hypo: '低血糖注意域（< 3.9 mmol/L）',
          normal: '一般的な正常参考範囲内',
          elevated: '境界型・やや高め参考域',
          diabetes_threshold: '糖尿病参考閾値以上',
        } as Record<GlucoseBand, string>,
        a1cCardTitle: 'HbA1c (%) ↔ 推定平均血糖値 (eAG)',
        a1cModeLabel: '入力項目',
        a1cModes: {
          hba1c: 'HbA1c (%)',
          eag_mg_dl: 'eAG (mg/dL)',
          eag_mmol_l: 'eAG (mmol/L)',
        } as Record<A1cInputMode, string>,
        a1cInputLabel:
          a1cMode === 'hba1c'
            ? 'HbA1c (NGSP %)'
            : a1cMode === 'eag_mg_dl'
              ? '推定平均血糖値 eAG (mg/dL)'
              : '推定平均血糖値 eAG (mmol/L)',
        a1cHint:
          a1cMode === 'hba1c'
            ? `有効範囲: ${MIN_HBA1C_PCT}–${MAX_HBA1C_PCT}% · 計算式: eAG (mg/dL) = ${EAG_SLOPE} × A1c − ${EAG_INTERCEPT}`
            : a1cMode === 'eag_mg_dl'
              ? `有効範囲: ${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL · 逆算: A1c = (eAG + ${EAG_INTERCEPT}) / ${EAG_SLOPE}`
              : `有効範囲: ${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L · 1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL で換算`,
        a1cResultLabel: 'HbA1c (NGSP)',
        ifccLabel: 'IFCC 換算',
        eagMgDlLabel: 'eAG (mg/dL)',
        eagMmolLabel: 'eAG (mmol/L)',
        a1cBands: {
          normal: '正常参考域（< 5.7%）',
          prediabetes: '境界・前糖尿病参考域（5.7%–6.4%）',
          diabetes_threshold: '糖尿病参考閾値（≥ 6.5%）',
        } as Record<A1cBand, string>,
        refTableTitle: '空腹時・食後・HbA1c 参考基準対照表',
        refTableSubtitle:
          '非妊娠成人の一般的な参考閾値です（空腹時境界の下限は WHO/日本基準 6.1 mmol/L・110 mg/dL に対し ADA は 5.6 mmol/L・100 mg/dL などガイドライン差があります）。参考用としてご覧ください。',
        fastingTitle: '空腹時血糖値（8時間以上絶食）',
        postTitle: '食後2時間 / 75g OGTT 2時間値',
        a1cTableTitle: 'HbA1c と eAG の対照参考表',
        colCategory: '区分',
        colMmol: 'mmol/L',
        colMgDl: 'mg/dL',
        colA1c: 'HbA1c (%)',
        colEagMgDl: 'eAG (mg/dL)',
        colEagMmol: 'eAG (mmol/L)',
        rowLabels: {
          fasting_hypo: '低血糖注意',
          fasting_normal: '正常空腹時（WHO 基準；ADA は <5.6）',
          fasting_ifg: '空腹時血糖異常（IFG）',
          fasting_diabetes: '糖尿病型参考閾値',
          post_hypo: '低血糖注意',
          post_normal: '正常食後2時間値',
          post_igt: '耐糖能異常（IGT）',
          post_diabetes: '糖尿病型参考閾値',
          a1c_normal: '正常参考域',
          a1c_prediabetes: '境界参考域',
          a1c_diabetes: '糖尿病参考閾値',
        } as Record<string, string>,
        formulaSectionTitle: '計算式と臨床上の注意点',
        caveats: [
          {
            title: 'モル濃度換算係数',
            desc: 'ブドウ糖の分子量 180.16 g/mol に基づき、1 mmol/L = 18.016 mg/dL（暗算では約 18 倍）で相互換算します。',
          },
          {
            title: 'ADAG 推定平均血糖（eAG）式',
            desc: 'eAG (mg/dL) = 28.7 × HbA1c (%) − 46.7 は過去約2〜3か月の平均血糖を推定しますが、貧血・異常ヘモグロビン・妊娠・腎疾患等では誤差が生じます。',
          },
          {
            title: 'ガイドラインと個別目標の差異',
            desc: '空腹時血糖や合併症予防目標（例：HbA1c <7.0% 等）は国・学会・年齢・低血糖リスクにより異なります。',
          },
          {
            title: '診断・投薬調整への使用不可',
            desc: '単回測定や換算値のみで診断やインスリン量の変更を行わず、必ず主治医へご相談ください。',
          },
        ],
        reportTitle: 'DevToolBox 血糖値・HbA1c 換算レポート',
        reportDisclaimer:
          '注：基準範囲はガイドラインや個人により異なります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '対応していない血糖値単位です。',
          invalid_context: '対応していない測定条件です。',
          empty_glucose: '血糖値を入力してください。',
          invalid_glucose: '有効な数値の血糖値を入力してください。',
          glucose_out_of_range: `血糖値は ${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L（${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL）の範囲で入力してください。`,
          invalid_a1c_mode: '対応していない HbA1c/eAG 入力モードです。',
          empty_a1c_value: 'HbA1c または eAG の値を入力してください。',
          invalid_a1c_value: '有効な数値の HbA1c または eAG を入力してください。',
          hba1c_out_of_range: `HbA1c は ${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}% の範囲で入力してください。`,
          eag_out_of_range: `eAG は HbA1c ${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}% 相当（${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL / ${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L）の範囲で入力してください。`,
        } as Record<BloodSugarErrorCode, string>,
      }
    }

    // zh-CN default
    return {
      disclaimerTitle: '参考区间因指南与个体而异 · 仅供参考，不能替代医生判断',
      disclaimerBody:
        '不同指南（如中国 2 型糖尿病防治指南 CDS、WHO、美国 ADA）、检测方法、年龄、妊娠状态及个体控糖目标对参考区间有不同界定。本工具仅用于单位换算与科普参考，不能替代执业医师的诊断或用药指导。',
      presetsLabel: '快捷预设',
      presetNames: {
        fasting_normal: '正常空腹 · 5.5 mmol/L',
        fasting_borderline: '空腹偏高 · 115 mg/dL',
        postmeal_high: '餐后偏高 · 9.2 mmol/L',
        a1c_target: 'A1c 7.0%（约 154 mg/dL）',
        a1c_normal: 'eAG 108 mg/dL（约 5.4%）',
      } as Record<BloodSugarPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      glucoseCardTitle: '血糖单位换算（mmol/L ↔ mg/dL）',
      unitLabel: '输入单位',
      contextLabel: '测量状态',
      contexts: {
        fasting: '空腹（禁食 ≥8 小时）',
        postprandial: '餐后 2 小时 / OGTT',
        random: '随机血糖',
      } as Record<GlucoseContext, string>,
      glucoseInputLabel: '血糖数值',
      glucoseHint:
        glucoseUnit === 'mmol_l'
          ? `有效范围：${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L（1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL）`
          : `有效范围：${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL（${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL = 1 mmol/L）`,
      mmolUnit: 'mmol/L',
      mgDlUnit: 'mg/dL',
      roundedIntLabel: '整数约值',
      glucoseSpectrumTitle: '血糖参考刻度（mmol/L）',
      glucoseBands: {
        hypo: '低血糖警示区间（< 3.9 mmol/L）',
        normal: '处于常见正常参考区间',
        elevated: '处于偏高 / 糖调节受损参考区间',
        diabetes_threshold: '高于常见糖尿病诊断参考阈值',
      } as Record<GlucoseBand, string>,
      a1cCardTitle: '糖化血红蛋白 HbA1c（%）↔ 估算平均血糖 eAG',
      a1cModeLabel: '输入项切换',
      a1cModes: {
        hba1c: 'HbA1c（%）',
        eag_mg_dl: 'eAG（mg/dL）',
        eag_mmol_l: 'eAG（mmol/L）',
      } as Record<A1cInputMode, string>,
      a1cInputLabel:
        a1cMode === 'hba1c'
          ? '糖化血红蛋白 HbA1c（NGSP %）'
          : a1cMode === 'eag_mg_dl'
            ? '估算平均血糖 eAG（mg/dL）'
            : '估算平均血糖 eAG（mmol/L）',
      a1cHint:
        a1cMode === 'hba1c'
          ? `有效范围：${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}% · 公式：eAG (mg/dL) = ${EAG_SLOPE} × A1c − ${EAG_INTERCEPT}`
          : a1cMode === 'eag_mg_dl'
            ? `有效范围：${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL · 反算：A1c = (eAG + ${EAG_INTERCEPT}) / ${EAG_SLOPE}`
            : `有效范围：${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L · 按 1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL 换算`,
      a1cResultLabel: 'HbA1c (NGSP)',
      ifccLabel: 'IFCC 国际单位',
      eagMgDlLabel: 'eAG (mg/dL)',
      eagMmolLabel: 'eAG (mmol/L)',
      a1cBands: {
        normal: '常见正常参考区间（< 5.7%）',
        prediabetes: '糖尿病前期参考区间（5.7%–6.4%）',
        diabetes_threshold: '糖尿病诊断参考阈值（≥ 6.5%）',
      } as Record<A1cBand, string>,
      refTableTitle: '空腹 / 餐后 / HbA1c 参考区间对照表',
      refTableSubtitle:
        '以下为一般非妊娠成人静脉血浆葡萄糖参考阈值（不同指南存在差异：例如 WHO/中国 CDS 将空腹血糖受损下限定为 6.1 mmol/L / 110 mg/dL，美国 ADA 定为 5.6 mmol/L / 100 mg/dL），仅供参考，不能替代医生判断。',
      fastingTitle: '空腹血糖参考区间（禁食 ≥8 小时）',
      postTitle: '餐后 2 小时 / OGTT 负荷后 2 小时血糖参考区间',
      a1cTableTitle: 'HbA1c 与 eAG 参考区间对照表',
      colCategory: '分类',
      colMmol: 'mmol/L',
      colMgDl: 'mg/dL',
      colA1c: 'HbA1c (%)',
      colEagMgDl: 'eAG (mg/dL)',
      colEagMmol: 'eAG (mmol/L)',
      rowLabels: {
        fasting_hypo: '低血糖警示',
        fasting_normal: '正常空腹（WHO/CDS；ADA 为 <5.6）',
        fasting_ifg: '空腹血糖受损（IFG）',
        fasting_diabetes: '糖尿病诊断参考阈值',
        post_hypo: '低血糖警示',
        post_normal: '正常餐后 2 小时',
        post_igt: '糖耐量减低（IGT）',
        post_diabetes: '糖尿病诊断参考阈值',
        a1c_normal: '正常参考',
        a1c_prediabetes: '糖尿病前期参考',
        a1c_diabetes: '糖尿病诊断参考阈值',
      } as Record<string, string>,
      formulaSectionTitle: '换算公式与注意事项',
      caveats: [
        {
          title: '血糖摩尔换算系数（×18.016）',
          desc: '葡萄糖分子量为 180.16 g/mol，故 1 mmol/L = 18.016 mg/dL（日常口算常近似乘以 18）。',
        },
        {
          title: 'HbA1c 与 eAG 换算公式（ADAG）',
          desc: 'eAG (mg/dL) = 28.7 × A1c (%) − 46.7，反映过去约 2–3 个月平均血糖水平；贫血、血红蛋白病、妊娠、慢性肾病等会影响 HbA1c 准确性。',
        },
        {
          title: '指南与个体化目标差异',
          desc: 'WHO/CDS 与 ADA 对空腹血糖受损界值不同；老年人、孕妇、合并心血管疾病等人群的血糖及 HbA1c 控制目标均由医生个体化制定。',
        },
        {
          title: '不作临床诊断与调药依据',
          desc: '单次指尖血糖或换算数值不能作为糖尿病诊断依据，也不可自行调整胰岛素或降糖药剂量，请遵医嘱。',
        },
      ],
      reportTitle: 'DevToolBox 血糖单位与 HbA1c 换算报告',
      reportDisclaimer:
        '提示：参考区间因指南与个体而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血糖单位。',
        invalid_context: '不支持的测量状态。',
        empty_glucose: '请输入血糖数值。',
        invalid_glucose: '请输入有效的数字格式血糖数值。',
        glucose_out_of_range: `血糖有效范围为 ${MIN_GLUCOSE_MMOL_L}–${MAX_GLUCOSE_MMOL_L} mmol/L（${MIN_GLUCOSE_MG_DL}–${MAX_GLUCOSE_MG_DL} mg/dL）。`,
        invalid_a1c_mode: '不支持的 HbA1c / eAG 输入类型。',
        empty_a1c_value: '请输入 HbA1c 或 eAG 数值。',
        invalid_a1c_value: '请输入有效的数字格式 HbA1c 或 eAG 数值。',
        hba1c_out_of_range: `HbA1c 有效范围为 ${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}%。`,
        eag_out_of_range: `eAG 需对应 ${MIN_HBA1C_PCT}%–${MAX_HBA1C_PCT}% HbA1c（${MIN_EAG_MG_DL}–${MAX_EAG_MG_DL} mg/dL 或 ${MIN_EAG_MMOL_L}–${MAX_EAG_MMOL_L} mmol/L）。`,
      } as Record<BloodSugarErrorCode, string>,
    }
  }, [language, glucoseUnit, a1cMode])

  const handleGlucoseUnitSwitch = (nextUnit: GlucoseUnit) => {
    if (nextUnit === glucoseUnit) return
    const parsed = Number(glucoseValue.trim())
    if (glucoseValue.trim() && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertGlucose(parsed, glucoseUnit, nextUnit)
      setGlucoseValue(
        nextUnit === 'mmol_l' ? converted.toFixed(2) : converted.toFixed(1)
      )
    }
    setGlucoseUnit(nextUnit)
  }

  const handleA1cModeSwitch = (nextMode: A1cInputMode) => {
    if (nextMode === a1cMode) return
    if (a1cData) {
      if (nextMode === 'hba1c') {
        setA1cValue(a1cData.hba1cPct.toFixed(2))
      } else if (nextMode === 'eag_mg_dl') {
        setA1cValue(a1cData.eagMgDl.toFixed(1))
      } else {
        setA1cValue(a1cData.eagMmolL.toFixed(2))
      }
    }
    setA1cMode(nextMode)
  }

  const applyPreset = (preset: BloodSugarPreset) => {
    setGlucoseUnit(preset.glucoseUnit)
    setGlucoseValue(preset.glucoseValue)
    setGlucoseContext(preset.glucoseContext)
    setA1cMode(preset.a1cMode)
    setA1cValue(preset.a1cValue)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const reportText = useMemo(() => {
    const lines = [ui.reportTitle, '------------------------------']
    if (glucoseData) {
      lines.push(
        `${ui.contextLabel}: ${ui.contexts[glucoseData.context]}`,
        `${ui.glucoseInputLabel}: ${glucoseData.mmolL.toFixed(2)} mmol/L = ${glucoseData.mgDl.toFixed(1)} mg/dL (~${glucoseData.mgDlRoundedInt} mg/dL)`,
        `  -> ${ui.glucoseBands[glucoseData.band]}`
      )
    }
    if (a1cData) {
      lines.push(
        `HbA1c (NGSP): ${a1cData.hba1cPct.toFixed(2)}% (IFCC ${a1cData.ifccMmolMol.toFixed(1)} mmol/mol)`,
        `eAG: ${a1cData.eagMgDl.toFixed(1)} mg/dL (~${a1cData.eagMgDlRoundedInt} mg/dL) = ${a1cData.eagMmolL.toFixed(2)} mmol/L`,
        `  -> ${ui.a1cBands[a1cData.band]}`
      )
    }
    lines.push('------------------------------', ui.reportDisclaimer)
    return lines.join('\n')
  }, [glucoseData, a1cData, ui])

  // Gauge scale 0..15 mmol/L
  const glucoseGaugePct = useMemo(() => {
    if (!glucoseData) return 0
    return Math.max(1, Math.min(99, (glucoseData.mmolL / 15) * 100))
  }, [glucoseData])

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
              text={glucoseData || a1cData ? reportText : ''}
              label={ui.copyReport}
            />
          </div>
        </section>

        {/* Two Main Converters Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Blood Glucose Unit Converter */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.glucoseCardTitle}
                </h2>
              </div>
              {glucoseData && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${GLUCOSE_BADGE_COLORS[glucoseData.band]}`}
                >
                  {ui.glucoseBands[glucoseData.band]}
                </span>
              )}
            </div>

            {/* Unit & Context Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.unitLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['mmol_l', 'mg_dl'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleGlucoseUnitSwitch(u)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        glucoseUnit === u
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {u === 'mmol_l' ? ui.mmolUnit : ui.mgDlUnit}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="glucose-context-select"
                  className="block text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  {ui.contextLabel}
                </label>
                <select
                  id="glucose-context-select"
                  value={glucoseContext}
                  onChange={e => setGlucoseContext(e.target.value as GlucoseContext)}
                  className="input-field text-sm"
                >
                  <option value="fasting">{ui.contexts.fasting}</option>
                  <option value="postprandial">{ui.contexts.postprandial}</option>
                  <option value="random">{ui.contexts.random}</option>
                </select>
              </div>
            </div>

            {/* Glucose Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="blood-sugar-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.glucoseInputLabel}
              </label>
              <div className="relative">
                <input
                  id="blood-sugar-input"
                  type="number"
                  inputMode="decimal"
                  step={glucoseUnit === 'mmol_l' ? '0.1' : '1'}
                  value={glucoseValue}
                  onChange={e => setGlucoseValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {glucoseUnit === 'mmol_l' ? ui.mmolUnit : ui.mgDlUnit}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.glucoseHint}</p>
            </div>

            {glucoseError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[glucoseError]}</span>
              </div>
            )}

            {glucoseData && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-brand-200/80 dark:border-brand-800/70 bg-brand-50/60 dark:bg-brand-950/25 p-4">
                    <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                      {ui.mmolUnit}
                    </div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {glucoseData.mmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      mmol/L
                    </div>
                  </div>
                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.mgDlUnit}
                    </div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {glucoseData.mgDl.toFixed(1)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.roundedIntLabel}:{' '}
                      <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                        {glucoseData.mgDlRoundedInt} mg/dL
                      </span>
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar (0..15 mmol/L) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.glucoseSpectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {glucoseData.mmolL.toFixed(2)} mmol/L
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {/* 0-3.9 (26%), 3.9-6.1 (14.6%), 6.1-7.0 (6%), 7.0-11.1 (27.4%), 11.1-15 (26%) */}
                      <div className="w-[26%] bg-blue-400" title="<3.9" />
                      <div className="w-[14.6%] bg-emerald-500" title="3.9-6.1" />
                      <div className="w-[6%] bg-amber-400" title="6.1-7.0" />
                      <div className="w-[27.4%] bg-orange-400" title="7.0-11.1" />
                      <div className="w-[26%] bg-rose-500" title=">=11.1" />
                    </div>
                    <div
                      className="absolute top-1 -translate-x-1/2 pointer-events-none"
                      style={{ left: `${glucoseGaugePct}%` }}
                    >
                      <div className="w-3 h-5 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                    </div>
                    <div className="relative mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      <span className="absolute left-0">0</span>
                      <span className="absolute left-[26%] -translate-x-1/2">3.9</span>
                      <span className="absolute left-[40.6%] -translate-x-1/2">6.1</span>
                      <span className="absolute left-[46.6%] -translate-x-1/2">7.0</span>
                      <span className="absolute left-[74%] -translate-x-1/2">11.1</span>
                      <span className="absolute right-0">15+</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* HbA1c <-> eAG Converter */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.a1cCardTitle}
                </h2>
              </div>
              {a1cData && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${A1C_BADGE_COLORS[a1cData.band]}`}
                >
                  {ui.a1cBands[a1cData.band]}
                </span>
              )}
            </div>

            {/* Mode Switch */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.a1cModeLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['hba1c', 'eag_mg_dl', 'eag_mmol_l'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleA1cModeSwitch(m)}
                    className={`px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                      a1cMode === m
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.a1cModes[m]}
                  </button>
                ))}
              </div>
            </div>

            {/* A1c / eAG Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="hba1c-eag-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.a1cInputLabel}
              </label>
              <div className="relative">
                <input
                  id="hba1c-eag-input"
                  type="number"
                  inputMode="decimal"
                  step={a1cMode === 'eag_mg_dl' ? '1' : '0.1'}
                  value={a1cValue}
                  onChange={e => setA1cValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {a1cMode === 'hba1c'
                    ? '%'
                    : a1cMode === 'eag_mg_dl'
                      ? 'mg/dL'
                      : 'mmol/L'}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.a1cHint}</p>
            </div>

            {a1cError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[a1cError]}</span>
              </div>
            )}

            {a1cData && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-brand-200/80 dark:border-brand-800/70 bg-brand-50/60 dark:bg-brand-950/25 p-4">
                  <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                    {ui.a1cResultLabel}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {a1cData.hba1cPct.toFixed(2)}%
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.ifccLabel}:{' '}
                    <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                      {a1cData.ifccMmolMol.toFixed(1)} mmol/mol
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.eagMgDlLabel}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {a1cData.eagMgDl.toFixed(1)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.roundedIntLabel}:{' '}
                    <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                      {a1cData.eagMgDlRoundedInt} mg/dL
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.eagMmolLabel}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {a1cData.eagMmolL.toFixed(2)}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    mmol/L
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Reference Intervals Comparison Table */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.refTableTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.refTableSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Fasting Table */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.fastingTitle}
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
                    {FASTING_REFERENCE_RANGES.map(row => (
                      <tr key={row.id}>
                        <td className="py-2 pr-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${GLUCOSE_BADGE_COLORS[row.band as GlucoseBand]}`}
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

            {/* Postprandial Table */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.postTitle}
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
                    {POSTPRANDIAL_REFERENCE_RANGES.map(row => (
                      <tr key={row.id}>
                        <td className="py-2 pr-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${GLUCOSE_BADGE_COLORS[row.band as GlucoseBand]}`}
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
          </div>

          {/* HbA1c Table */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-brand-500" />
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.a1cTableTitle}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colA1c}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colEagMgDl}</th>
                    <th className="py-2 font-medium">{ui.colEagMmol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {HBA1C_REFERENCE_RANGES.map(row => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${A1C_BADGE_COLORS[row.band]}`}
                        >
                          {ui.rowLabels[row.id]}
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.hba1cRange}
                      </td>
                      <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.eagMgDlRange}
                      </td>
                      <td className="py-2 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.eagMmolRange}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Formulas & Caveats */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-brand-500" />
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
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {item.title}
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
