import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  EAG_INTERCEPT_MG_DL,
  EAG_SLOPE_MG_DL,
  GLUCOSE_MG_DL_PER_MMOL_L,
  HBA1C_CONVERSION_CHART,
  HBA1C_DIABETES_THRESHOLD_PCT,
  HBA1C_IFCC_INTERCEPT,
  HBA1C_IFCC_SLOPE,
  HBA1C_NORMAL_MAX_EXCLUSIVE_PCT,
  HBA1C_REFERENCE_TIERS,
  MAX_HBA1C_IFCC_MMOL_MOL,
  MAX_HBA1C_NGSP_PCT,
  MIN_HBA1C_IFCC_MMOL_MOL,
  MIN_HBA1C_NGSP_PCT,
  convertHba1c,
  parseAndCalculateHba1c,
  type Hba1cBand,
  type Hba1cErrorCode,
  type Hba1cUnit,
} from '../../lib/hba1cConverter'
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

interface Hba1cPreset {
  id:
    | 'normal_5_4'
    | 'prediabetes_6_0'
    | 'threshold_6_5'
    | 'target_7_0'
    | 'ifcc_48'
  unit: Hba1cUnit
  value: string
}

const PRESETS: readonly Hba1cPreset[] = [
  { id: 'normal_5_4', unit: 'ngsp_pct', value: '5.4' },
  { id: 'prediabetes_6_0', unit: 'ngsp_pct', value: '6.0' },
  { id: 'threshold_6_5', unit: 'ngsp_pct', value: '6.5' },
  { id: 'target_7_0', unit: 'ngsp_pct', value: '7.0' },
  { id: 'ifcc_48', unit: 'ifcc_mmol_mol', value: '48' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<Hba1cBand, string> = {
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  prediabetes:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  diabetes_threshold:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: Hba1cBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MIN_DISPLAY = 4.0
const SPECTRUM_MAX_DISPLAY = 12.0

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'normal',
    min: SPECTRUM_MIN_DISPLAY,
    max: HBA1C_NORMAL_MAX_EXCLUSIVE_PCT,
    startPct: 0,
    widthPct: 35,
    color: 'bg-emerald-500',
    title: '< 5.7%',
  },
  {
    band: 'prediabetes',
    min: HBA1C_NORMAL_MAX_EXCLUSIVE_PCT,
    max: HBA1C_DIABETES_THRESHOLD_PCT,
    startPct: 35,
    widthPct: 25,
    color: 'bg-amber-400',
    title: '5.7% – 6.4%',
  },
  {
    band: 'diabetes_threshold',
    min: HBA1C_DIABETES_THRESHOLD_PCT,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 60,
    widthPct: 40,
    color: 'bg-rose-500',
    title: '≥ 6.5%',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '≤4.0%' },
  { pct: 35, label: '5.7%' },
  { pct: 60, label: '6.5%' },
  { pct: 100, label: '12.0%+' },
]

function computeGaugePct(ngspPct: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ngspPct <= seg.max + 1e-9 || seg.band === 'diabetes_threshold') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ngspPct - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const HBA1C_UNIT_OPTIONS: readonly {
  id: Hba1cUnit
  label: string
  shortUnit: string
}[] = [
  { id: 'ngsp_pct', label: 'NGSP (%)', shortUnit: '%' },
  { id: 'ifcc_mmol_mol', label: 'IFCC (mmol/mol)', shortUnit: 'mmol/mol' },
]

export default function Hba1cConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<Hba1cUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateHba1c({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Single Test Cannot Diagnose',
        disclaimerBody:
          'HbA1c reference intervals and assay methods vary across laboratories (NGSP vs. IFCC standardization). A single elevated HbA1c cannot diagnose diabetes—repeat confirmation testing and clinical correlation (fasting glucose, OGTT, symptoms) by a physician are required. Conditions affecting red blood cell turnover (anemia, hemoglobin variants, recent transfusion, kidney disease, pregnancy) can skew HbA1c.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_5_4: '5.4% (Normal)',
          prediabetes_6_0: '6.0% (Prediabetes)',
          threshold_6_5: '6.5% (Diagnostic Threshold)',
          target_7_0: '7.0% (Common Target)',
          ifcc_48: '48 mmol/mol (IFCC Input)',
        } as Record<Hba1cPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'HbA1c Converter (NGSP % ↔ IFCC mmol/mol & eAG)',
        unitLabel: 'Input Standard / Unit',
        inputLabel:
          unit === 'ngsp_pct' ? 'HbA1c Value (NGSP %)' : 'HbA1c Value (IFCC mmol/mol)',
        inputHint:
          unit === 'ngsp_pct'
            ? `Valid range: ${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}% · IFCC = ${HBA1C_IFCC_SLOPE} × NGSP − ${HBA1C_IFCC_INTERCEPT}`
            : `Valid range: ${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol · NGSP = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}`,
        resultsTitle: 'Converted Values & Reference Tier',
        cardNgspTitle: 'HbA1c (NGSP)',
        cardNgspSub: `(${MIN_HBA1C_NGSP_PCT}–${MAX_HBA1C_NGSP_PCT}%)`,
        cardIfccTitle: 'HbA1c (IFCC)',
        cardIfccSub: `(${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT})`,
        cardEagMgTitle: 'Estimated Avg Glucose (eAG)',
        cardEagMgSubPrefix: 'Rounded',
        cardEagMmolTitle: 'eAG (mmol/L)',
        cardEagMmolSub: `mg/dL ÷ ${GLUCOSE_MG_DL_PER_MMOL_L}`,
        spectrumTitle: 'Reference Scale (NGSP %, piecewise)',
        confirmationTitle:
          'Single HbA1c Result Cannot Diagnose · Repeat Testing & Clinical Correlation Required',
        confirmationBody:
          data?.band === 'diabetes_threshold'
            ? 'An HbA1c ≥ 6.5% (≥ 47.5 mmol/mol) meets one diagnostic threshold for diabetes in guidelines, but a single result is not sufficient for diagnosis unless unequivocal symptoms are present. Repeat testing and physician evaluation are required.'
            : 'An HbA1c of 5.7%–6.4% (38.8–46.5 mmol/mol) falls in the prediabetes / increased-risk reference range. Confirm with repeat testing and discuss lifestyle or clinical follow-up with a doctor.',
        bands: {
          normal: 'Normal Reference (< 5.7%)',
          prediabetes: 'Prediabetes Reference Range (5.7%–6.4%)',
          diabetes_threshold: 'Diabetes Diagnostic Threshold Met (≥ 6.5%)',
        } as Record<Hba1cBand, string>,
        refSectionTitle: 'HbA1c Reference Tiers & Conversion Lookup Table',
        refSectionSubtitle:
          'Reference intervals vary by laboratory and clinical guideline (e.g., ADA, WHO, national standards). A single HbA1c test cannot confirm a diagnosis; repeat testing and clinical assessment are required. Individual treatment targets (such as < 7.0%) must be set by your doctor.',
        tierTableTitle: 'Common Adult HbA1c Reference Tiers',
        chartTableTitle: 'HbA1c (NGSP %) ↔ IFCC (mmol/mol) ↔ eAG Reference Chart',
        colTier: 'Tier',
        colNgsp: 'NGSP (%)',
        colIfcc: 'IFCC (mmol/mol)',
        colEagMgDl: 'eAG (mg/dL)',
        colEagMmol: 'eAG (mmol/L)',
        colNote: 'Clinical Note (Reference Only)',
        rowLabels: {
          normal: 'Normal Reference',
          prediabetes: 'Prediabetes Range',
          diabetes_threshold: 'Diabetes Threshold',
        } as Record<Hba1cBand, string>,
        rowNotes: {
          normal:
            'Within typical non-diabetic reference (< 5.7%). Reference intervals vary slightly by lab; interpret alongside fasting glucose if needed.',
          prediabetes:
            'Prediabetes / increased-risk reference range (5.7%–6.4%). Single test cannot diagnose; repeat testing and clinical follow-up recommended.',
          diabetes_threshold:
            'Reaches one guideline diagnostic threshold (≥ 6.5%). Single result cannot diagnose diabetes—must be confirmed by repeat test and physician assessment.',
        } as Record<Hba1cBand, string>,
        formulaSectionTitle: 'Formulas & Clinical Caveats',
        caveats: [
          {
            title: 'NGSP (%) ↔ IFCC (mmol/mol)',
            desc: `Master equation used here: IFCC (mmol/mol) = ${HBA1C_IFCC_SLOPE} × NGSP (%) − ${HBA1C_IFCC_INTERCEPT}; inverse: NGSP (%) = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}.`,
          },
          {
            title: 'ADAG Estimated Average Glucose (eAG)',
            desc: `eAG (mg/dL) = ${EAG_SLOPE_MG_DL} × NGSP (%) − ${EAG_INTERCEPT_MG_DL}, converted to mmol/L via ÷ ${GLUCOSE_MG_DL_PER_MMOL_L}. Estimates ~2–3 month average blood glucose.`,
          },
          {
            title: 'Single Test Cannot Confirm Diagnosis',
            desc: 'Guidelines require confirmatory repeat testing (or another diagnostic test such as fasting plasma glucose or 2h OGTT) unless classic hyperglycemic symptoms are unequivocal.',
          },
          {
            title: 'Lab Variation & Interference Factors',
            desc: 'Reference intervals differ across laboratories. Iron-deficiency or hemolytic anemia, hemoglobinopathies, recent blood transfusion, pregnancy, and CKD can distort HbA1c results.',
          },
        ],
        reportTitle: 'DevToolBox HbA1c Conversion Report',
        reportTierPrefix: 'Reference Tier',
        reportFormulaLine: `Formulas: IFCC = ${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT}; eAG (mg/dL) = ${EAG_SLOPE_MG_DL}×NGSP − ${EAG_INTERCEPT_MG_DL}`,
        reportDisclaimer:
          'Disclaimer: Lab reference intervals vary. A single HbA1c result cannot diagnose diabetes; repeat confirmation and clinical correlation are required. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported HbA1c unit.',
          empty_value: 'Please enter an HbA1c value.',
          invalid_value: 'Please enter a valid numeric HbA1c value.',
          non_positive_value: 'HbA1c value must be greater than 0.',
          value_out_of_range: `HbA1c must be between ${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}% NGSP (${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol IFCC).`,
        } as Record<Hba1cErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・単回検査で確定診断不可',
        disclaimerBody:
          'HbA1c の基準範囲は検査機関・ガイドラインにより異なります。単回の HbA1c 値のみで糖尿病を確定診断することはできず、再検査および空腹時血糖・OGTT・臨床症状などを踏まえた医師の総合判断が必要です。貧血、異常ヘモグロビン、輸血後、妊娠、腎疾患などでは数値が影響を受けることがあります。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_5_4: '5.4%（正常域）',
          prediabetes_6_0: '6.0%（境界・前糖尿病域）',
          threshold_6_5: '6.5%（診断閾値）',
          target_7_0: '7.0%（一般的な管理目標）',
          ifcc_48: '48 mmol/mol（IFCC 入力例）',
        } as Record<Hba1cPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: 'HbA1c 単位換算（NGSP % ↔ IFCC mmol/mol・eAG 推定）',
        unitLabel: '入力規格・単位',
        inputLabel:
          unit === 'ngsp_pct' ? 'HbA1c 測定値 (NGSP %)' : 'HbA1c 測定値 (IFCC mmol/mol)',
        inputHint:
          unit === 'ngsp_pct'
            ? `有効範囲: ${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}% · IFCC = ${HBA1C_IFCC_SLOPE} × NGSP − ${HBA1C_IFCC_INTERCEPT}`
            : `有効範囲: ${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol · NGSP = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}`,
        resultsTitle: '換算結果と参考区分',
        cardNgspTitle: 'HbA1c (NGSP)',
        cardNgspSub: `(${MIN_HBA1C_NGSP_PCT}–${MAX_HBA1C_NGSP_PCT}%)`,
        cardIfccTitle: 'HbA1c (IFCC)',
        cardIfccSub: `(${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT})`,
        cardEagMgTitle: '推定平均血糖値 eAG',
        cardEagMgSubPrefix: '整数丸め',
        cardEagMmolTitle: 'eAG (mmol/L)',
        cardEagMmolSub: `mg/dL ÷ ${GLUCOSE_MG_DL_PER_MMOL_L}`,
        spectrumTitle: '参考スケール (NGSP %・区間分割)',
        confirmationTitle: '単回検査で確定診断はできません・再検査と臨床評価が必要です',
        confirmationBody:
          data?.band === 'diabetes_threshold'
            ? 'HbA1c ≥ 6.5%（≥ 47.5 mmol/mol）は糖尿病診断閾値の一つに達していますが、単回の結果のみで確定診断することはできません。再検査および血糖値・臨床所見をあわせた医師の評価が必要です。'
            : 'HbA1c 5.7%–6.4%（38.8–46.5 mmol/mol）は境界・前糖尿病の参考範囲です。再検査や生活習慣・精密評価について医師にご相談ください。',
        bands: {
          normal: '正常参考範囲（< 5.7%）',
          prediabetes: '境界・前糖尿病参考範囲（5.7%–6.4%）',
          diabetes_threshold: '糖尿病診断閾値到達（≥ 6.5%）',
        } as Record<Hba1cBand, string>,
        refSectionTitle: 'HbA1c 参考区分と早見対照表',
        refSectionSubtitle:
          '基準範囲は検査機関や学会基準により異なります。単回の HbA1c 結果のみで確定診断はできず、再検査と医師による総合評価が必須です。',
        tierTableTitle: '成人 HbA1c 一般参考区分対照表',
        chartTableTitle: 'HbA1c (NGSP %) ↔ IFCC (mmol/mol) ↔ eAG 換算早見表',
        colTier: '参考区分',
        colNgsp: 'NGSP (%)',
        colIfcc: 'IFCC (mmol/mol)',
        colEagMgDl: 'eAG (mg/dL)',
        colEagMmol: 'eAG (mmol/L)',
        colNote: '補足説明（参考用）',
        rowLabels: {
          normal: '正常参考域',
          prediabetes: '前糖尿病・境界域',
          diabetes_threshold: '糖尿病診断閾値域',
        } as Record<Hba1cBand, string>,
        rowNotes: {
          normal:
            '一般的な正常参考域（< 5.7%）。基準範囲は検査機関により若干異なるため検査表もご確認ください。',
          prediabetes:
            '境界・前糖尿病の参考範囲（5.7%–6.4%）。単回結果で診断不可、再検査と経過観察の相談が推奨されます。',
          diabetes_threshold:
            '糖尿病診断閾値の一つ（≥ 6.5%）。単回では確定診断できず、再検査と臨床所見の総合評価が必要です。',
        } as Record<Hba1cBand, string>,
        formulaSectionTitle: '換算式と臨床上の注意点',
        caveats: [
          {
            title: 'NGSP (%) ↔ IFCC (mmol/mol) 換算式',
            desc: `IFCC (mmol/mol) = ${HBA1C_IFCC_SLOPE} × NGSP (%) − ${HBA1C_IFCC_INTERCEPT}、逆算は NGSP (%) = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}。`,
          },
          {
            title: 'ADAG 推定平均血糖値 (eAG)',
            desc: `eAG (mg/dL) = ${EAG_SLOPE_MG_DL} × NGSP (%) − ${EAG_INTERCEPT_MG_DL}、1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL で mmol/L へ換算し過去約2〜3か月の平均血糖を推定します。`,
          },
          {
            title: '単回検査では確定診断不可',
            desc: 'ガイドライン上、典型的な高血糖症状が明確な場合を除き、単回の HbA1c 値のみで糖尿病を診断することはできず、再検査と血糖値確認が必要です。',
          },
          {
            title: '検査機関差と測定干渉要因',
            desc: '基準範囲は検査機関により異なります。鉄欠乏性・溶血性貧血、異常ヘモグロビン、輸血、妊娠、慢性腎臓病などは HbA1c 値に影響を与えることがあります。',
          },
        ],
        reportTitle: 'DevToolBox HbA1c 単位換算レポート',
        reportTierPrefix: '参考区分',
        reportFormulaLine: `換算式: IFCC = ${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT}; eAG (mg/dL) = ${EAG_SLOPE_MG_DL}×NGSP − ${EAG_INTERCEPT_MG_DL}`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。単回結果のみで確定診断はできません。再検査と臨床評価が必要です。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の HbA1c 単位です。',
          empty_value: 'HbA1c 値を入力してください。',
          invalid_value: '有効な数値の HbA1c 値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は NGSP ${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}%（IFCC ${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol）です。`,
        } as Record<Hba1cErrorCode, string>,
      }
    }

    // zh-CN default
    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 单次结果不能确诊，须复查并结合临床',
      disclaimerBody:
        '不同医院与实验室的检测方法、参考区间及个体控糖目标存在差异。糖化血红蛋白（HbA1c）单次升高不能直接确诊糖尿病，须按临床规范复查确认，并由执业医师结合空腹血糖、OGTT 餐后血糖及临床症状综合判断；贫血、血红蛋白变异体、近期输血、妊娠及慢性肾病等均可影响 HbA1c 准确性。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_5_4: '5.4%（正常参考）',
        prediabetes_6_0: '6.0%（糖尿病前期范围）',
        threshold_6_5: '6.5%（达到诊断阈值之一）',
        target_7_0: '7.0%（常见控糖目标）',
        ifcc_48: '48 mmol/mol（IFCC 示例）',
      } as Record<Hba1cPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '糖化血红蛋白 HbA1c 换算（NGSP % ↔ IFCC mmol/mol & eAG）',
      unitLabel: '输入单位制',
      inputLabel:
        unit === 'ngsp_pct'
          ? 'HbA1c 实测值（NGSP %）'
          : 'HbA1c 实测值（IFCC mmol/mol）',
      inputHint:
        unit === 'ngsp_pct'
          ? `有效范围：${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}% · IFCC = ${HBA1C_IFCC_SLOPE} × NGSP − ${HBA1C_IFCC_INTERCEPT}`
          : `有效范围：${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol · NGSP = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}`,
      resultsTitle: '换算结果与常见分级',
      cardNgspTitle: 'HbA1c（NGSP）',
      cardNgspSub: `有效 ${MIN_HBA1C_NGSP_PCT}–${MAX_HBA1C_NGSP_PCT}%`,
      cardIfccTitle: 'HbA1c（IFCC）',
      cardIfccSub: `${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT}`,
      cardEagMgTitle: '估算平均血糖 eAG（mg/dL）',
      cardEagMgSubPrefix: '整数约值',
      cardEagMmolTitle: '估算平均血糖 eAG（mmol/L）',
      cardEagMmolSub: `mg/dL ÷ ${GLUCOSE_MG_DL_PER_MMOL_L}`,
      spectrumTitle: '参考刻度（NGSP % · 分段刻度）',
      confirmationTitle: '提示：单次 HbA1c 结果不能确诊，须复查并结合临床',
      confirmationBody:
        data?.band === 'diabetes_threshold'
          ? 'HbA1c ≥ 6.5%（≥ 47.5 mmol/mol）已达到糖尿病诊断阈值之一，但单次检测结果不能确诊，须择期复查或配合空腹血糖/OGTT，并由医生结合临床症状综合评估。'
          : 'HbA1c 处于 5.7%–6.4%（38.8–46.5 mmol/mol）糖尿病前期参考范围，建议复查并与医生沟通糖耐量检查及生活方式干预。',
      bands: {
        normal: '正常参考区间（< 5.7%）',
        prediabetes: '糖尿病前期范围（5.7%–6.4%）',
        diabetes_threshold: '达到糖尿病诊断阈值之一（≥ 6.5%）',
      } as Record<Hba1cBand, string>,
      refSectionTitle: '常见分级标准与 NGSP / IFCC / eAG 对照表',
      refSectionSubtitle:
        '参考区间因实验室与指南而异（仅供参考，不能替代医生判断）。单次 HbA1c 结果不能确诊，须复查并结合临床表现与血糖检测综合判断；已确诊患者个体化控糖目标（如 < 7.0%）亦由医生制定。',
      tierTableTitle: 'HbA1c 常见分级对照表',
      chartTableTitle: '常用 HbA1c（NGSP %）↔ IFCC（mmol/mol）↔ eAG 换算速查表',
      colTier: '参考分级',
      colNgsp: 'NGSP (%)',
      colIfcc: 'IFCC (mmol/mol)',
      colEagMgDl: 'eAG (mg/dL)',
      colEagMmol: 'eAG (mmol/L)',
      colNote: '临床说明（仅供参考）',
      rowLabels: {
        normal: '正常参考范围',
        prediabetes: '糖尿病前期范围',
        diabetes_threshold: '达到诊断阈值之一',
      } as Record<Hba1cBand, string>,
      rowNotes: {
        normal:
          '低于 5.7% 属常见正常参考范围；参考区间因实验室而异，如有糖代谢疑虑仍建议结合空腹/餐后血糖评估。',
        prediabetes:
          '5.7%–6.4% 属糖尿病前期参考范围，提示血糖调节受损风险升高；单次结果不能确诊，须复查并结合临床评估。',
        diabetes_threshold:
          '≥ 6.5% 达到糖尿病诊断阈值之一；单次结果不能确诊，须在不同时间复查或联合空腹血糖/OGTT 并由医生结合临床确诊。',
      } as Record<Hba1cBand, string>,
      formulaSectionTitle: '换算公式与临床注意事项',
      caveats: [
        {
          title: 'NGSP % ↔ IFCC mmol/mol 双向换算',
          desc: `国际标准化主公式：IFCC (mmol/mol) = ${HBA1C_IFCC_SLOPE} × NGSP (%) − ${HBA1C_IFCC_INTERCEPT}；反算 NGSP (%) = (IFCC + ${HBA1C_IFCC_INTERCEPT}) / ${HBA1C_IFCC_SLOPE}。`,
        },
        {
          title: '估算平均血糖 eAG 公式（ADAG）',
          desc: `eAG (mg/dL) = ${EAG_SLOPE_MG_DL} × NGSP (%) − ${EAG_INTERCEPT_MG_DL}，并按 1 mmol/L = ${GLUCOSE_MG_DL_PER_MMOL_L} mg/dL 换算为 mmol/L，近似反映近 2–3 个月平均血糖。`,
        },
        {
          title: '单次结果不能确诊 · 须复查并结合临床',
          desc: '即使 HbA1c ≥ 6.5% 达到诊断阈值之一，单次化验亦不能直接确诊糖尿病（除非伴典型高血糖危象症状），须复查确认并结合临床与血糖检查。',
        },
        {
          title: '实验室差异与干扰因素',
          desc: '各实验室参考区间与检测方法存在差异；缺铁性/溶血性贫血、异常血红蛋白病、近期输血、妊娠及慢性肾病等均会影响 HbA1c 真实性。本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 糖化血红蛋白 HbA1c 换算报告',
      reportTierPrefix: '常见分级定位',
      reportFormulaLine: `换算公式：IFCC = ${HBA1C_IFCC_SLOPE}×NGSP − ${HBA1C_IFCC_INTERCEPT}；eAG (mg/dL) = ${EAG_SLOPE_MG_DL}×NGSP − ${EAG_INTERCEPT_MG_DL}`,
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，仅供参考，不能替代医生判断；单次 HbA1c 结果不能确诊，须复查并结合临床。',
      errors: {
        invalid_unit: '不支持的 HbA1c 单位。',
        empty_value: '请输入 HbA1c 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: 'HbA1c 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：NGSP ${MIN_HBA1C_NGSP_PCT}%–${MAX_HBA1C_NGSP_PCT}%（IFCC ${MIN_HBA1C_IFCC_MMOL_MOL}–${MAX_HBA1C_IFCC_MMOL_MOL} mmol/mol）。`,
      } as Record<Hba1cErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: Hba1cUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertHba1c(parsed, unit, nextUnit)
      setValue(nextUnit === 'ngsp_pct' ? converted.toFixed(2) : converted.toFixed(1))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: Hba1cPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawNgspPct)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `HbA1c (NGSP): ${data.ngspPct.toFixed(2)}%`,
      `HbA1c (IFCC): ${data.ifccMmolMol.toFixed(1)} mmol/mol`,
      `eAG (mg/dL):  ${data.eagMgDl.toFixed(1)} mg/dL (~${data.eagMgDlRoundedInt} mg/dL)`,
      `eAG (mmol/L): ${data.eagMmolL.toFixed(2)} mmol/L`,
      `${ui.reportTierPrefix}: ${ui.bands[data.band]}`,
      ui.reportFormulaLine,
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

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {HBA1C_UNIT_OPTIONS.map(opt => (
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
                htmlFor="hba1c-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="hba1c-value-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'ngsp_pct' ? '0.1' : '1'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-24 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {HBA1C_UNIT_OPTIONS.find(u => u.id === unit)?.shortUnit}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ngsp_pct'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.cardNgspTitle}
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ngspPct.toFixed(2)}%
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardNgspSub}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ifcc_mmol_mol'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.cardIfccTitle}
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ifccMmolMol.toFixed(1)}{' '}
                      <span className="text-sm font-medium text-gray-500">mmol/mol</span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardIfccSub}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.cardEagMgTitle}
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.eagMgDl.toFixed(1)}{' '}
                      <span className="text-sm font-medium text-gray-500">mg/dL</span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardEagMgSubPrefix}: ~{data.eagMgDlRoundedInt} mg/dL
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.cardEagMmolTitle}
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.eagMmolL.toFixed(2)}{' '}
                      <span className="text-sm font-medium text-gray-500">mmol/L</span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardEagMmolSub}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ngspPct.toFixed(2)}% ({data.ifccMmolMol.toFixed(1)} mmol/mol)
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

                {/* Contextual Non-Diagnostic & Confirmation Alert */}
                {data.needsClinicalConfirmation && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      data.band === 'diabetes_threshold'
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
                        : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        data.band === 'diabetes_threshold'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.confirmationTitle}</div>
                      <p className="leading-relaxed">{ui.confirmationBody}</p>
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

        {/* Reference Tiers & Lookup Chart */}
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

          {/* Tier Classification Table */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.tierTableTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colTier}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNgsp}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colIfcc}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colEagMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colEagMmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {HBA1C_REFERENCE_TIERS.map(row => (
                    <tr
                      key={row.id}
                      className={
                        data?.band === row.band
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
                        {row.ngspRange}
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.ifccRange}
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.eagMgDlRange}
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.eagMmolRange}
                      </td>
                      <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                        {ui.rowNotes[row.band]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step-by-Step Conversion Chart */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.chartTableTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colNgsp}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colIfcc}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colEagMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colEagMmol}</th>
                    <th className="py-2 font-medium">{ui.colTier}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {HBA1C_CONVERSION_CHART.map(row => (
                    <tr
                      key={row.ngspPct}
                      onClick={() => {
                        setUnit('ngsp_pct')
                        setValue(row.ngspPct.toFixed(1))
                      }}
                      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="py-2 pr-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {row.ngspPct.toFixed(1)}%
                      </td>
                      <td className="py-2 pr-3 font-mono text-gray-800 dark:text-gray-200">
                        {row.ifccMmolMol.toFixed(1)} mmol/mol
                      </td>
                      <td className="py-2 pr-3 font-mono text-gray-800 dark:text-gray-200">
                        {row.eagMgDl.toFixed(1)} mg/dL (~{row.eagMgDlRoundedInt})
                      </td>
                      <td className="py-2 pr-3 font-mono text-gray-800 dark:text-gray-200">
                        {row.eagMmolL.toFixed(2)} mmol/L
                      </td>
                      <td className="py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                        >
                          {ui.rowLabels[row.band]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Formulas & Clinical Caveats */}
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
