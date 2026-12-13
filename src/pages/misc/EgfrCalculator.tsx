import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CKD_STAGES,
  CREATININE_UMOL_PER_MG_DL,
  MAX_CREATININE_MG_DL,
  MAX_CREATININE_UMOL_L,
  MAX_EGFR_AGE,
  MIN_CREATININE_MG_DL,
  MIN_CREATININE_UMOL_L,
  MIN_EGFR_AGE,
  convertCreatinine,
  parseAndCalculateEgfr,
  type CkdStage,
  type CreatinineUnit,
  type EgfrErrorCode,
  type EgfrSex,
} from '../../lib/egfrCalculator'
import {
  Activity,
  AlertCircle,
  Calculator,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface EgfrPreset {
  id: 'healthy_male' | 'adult_female_umol' | 'elderly_g3' | 'severe_g5_umol'
  sex: EgfrSex
  unit: CreatinineUnit
  creatinine: string
  ageYears: string
}

const PRESETS: readonly EgfrPreset[] = [
  {
    id: 'healthy_male',
    sex: 'male',
    unit: 'mg_dl',
    creatinine: '0.9',
    ageYears: '35',
  },
  {
    id: 'adult_female_umol',
    sex: 'female',
    unit: 'umol_l',
    creatinine: '75',
    ageYears: '50',
  },
  {
    id: 'elderly_g3',
    sex: 'male',
    unit: 'mg_dl',
    creatinine: '1.5',
    ageYears: '68',
  },
  {
    id: 'severe_g5_umol',
    sex: 'female',
    unit: 'umol_l',
    creatinine: '320',
    ageYears: '72',
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const STAGE_BADGE_COLORS: Record<CkdStage, string> = {
  G1: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  G2: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-800',
  G3a: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  G3b: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  G4: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  G5: 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
}

const STAGE_ROW_HIGHLIGHT: Record<CkdStage, string> = {
  G1: 'bg-emerald-50/80 dark:bg-emerald-950/30',
  G2: 'bg-teal-50/80 dark:bg-teal-950/30',
  G3a: 'bg-amber-50/80 dark:bg-amber-950/30',
  G3b: 'bg-orange-50/80 dark:bg-orange-950/30',
  G4: 'bg-rose-50/80 dark:bg-rose-950/30',
  G5: 'bg-red-50/80 dark:bg-red-950/30',
}

export default function EgfrCalculator() {
  const { language } = useI18n()

  const [sex, setSex] = useState<EgfrSex>(DEFAULT_PRESET.sex)
  const [unit, setUnit] = useState<CreatinineUnit>(DEFAULT_PRESET.unit)
  const [creatinine, setCreatinine] = useState<string>(DEFAULT_PRESET.creatinine)
  const [ageYears, setAgeYears] = useState<string>(DEFAULT_PRESET.ageYears)

  const result = useMemo(
    () =>
      parseAndCalculateEgfr({
        sex,
        unit,
        creatinine,
        ageYears,
      }),
    [sex, unit, creatinine, ageYears]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const errorCode = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle: 'For Reference Only · Not a Medical Diagnosis',
        disclaimerBody:
          'This calculator estimates eGFR using the 2021 CKD-EPI Creatinine (race-free) equation for adults (≥18 years). Results are for educational reference only and cannot replace a physician diagnosis. Not applicable to acute kidney injury (AKI), rapidly fluctuating creatinine, pregnancy, amputees, extreme muscle mass/malnutrition, or pediatric patients. Diagnosing CKD also requires urine albumin-to-creatinine ratio (uACR) and persistent abnormalities (≥3 months).',
        inputTitle: 'Patient Parameters',
        presetsLabel: 'Quick Presets',
        presetNames: {
          healthy_male: 'Male 35y · 0.9 mg/dL',
          adult_female_umol: 'Female 50y · 75 µmol/L',
          elderly_g3: 'Male 68y · 1.5 mg/dL',
          severe_g5_umol: 'Female 72y · 320 µmol/L',
        } as Record<EgfrPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        sexLabel: 'Sex',
        male: 'Male',
        female: 'Female',
        unitLabel: 'Creatinine Unit',
        unitMgDl: 'mg/dL',
        unitUmolL: 'µmol/L',
        creatinineLabel: 'Serum Creatinine (Scr)',
        creatinineHint:
          unit === 'mg_dl'
            ? `Valid range: ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL (1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L)`
            : `Valid range: ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L (88.4 µmol/L = 1 mg/dL)`,
        equivalentLabel: 'Converted Equivalent',
        ageLabel: 'Age (Years)',
        ageHint: `Adult equation applies to ages ${MIN_EGFR_AGE}–${MAX_EGFR_AGE} years`,
        resultTitle: 'Estimated Glomerular Filtration Rate (eGFR)',
        egfrUnit: 'mL/min/1.73m²',
        roundedIntLabel: 'Rounded Integer',
        stageLabel: 'CKD GFR Category',
        convertedCreatinineLabel: 'Creatinine (Dual Units)',
        formulaUsedLabel: 'Equation',
        formulaUsedValue: '2021 CKD-EPI Creatinine (Race-Free)',
        gaugeTitle: 'eGFR Spectrum (G5 → G1)',
        stageTableTitle: 'KDIGO CKD GFR Staging Reference (G1–G5)',
        colStage: 'Stage',
        colRange: 'eGFR (mL/min/1.73m²)',
        colDesc: 'Kidney Function Description',
        colNote: 'General Reference Note',
        currentTag: 'Current',
        stages: {
          G1: {
            label: 'G1 · Normal or High',
            desc: 'Normal or high GFR (≥ 90)',
            note: 'In the absence of kidney damage markers (e.g., albuminuria, structural abnormality), eGFR ≥ 90 alone does not indicate CKD.',
          },
          G2: {
            label: 'G2 · Mildly Decreased',
            desc: 'Mildly decreased GFR (60–89)',
            note: 'Mild reduction relative to young adults; CKD is only diagnosed if accompanied by persistent kidney damage markers (≥ 3 months).',
          },
          G3a: {
            label: 'G3a · Mildly to Moderately Decreased',
            desc: 'Mildly to moderately decreased (45–59)',
            note: 'Consult a clinician to check uACR, blood pressure, blood glucose, and evaluate whether medication dosing needs adjustment.',
          },
          G3b: {
            label: 'G3b · Moderately to Severely Decreased',
            desc: 'Moderately to severely decreased (30–44)',
            note: 'Recommended to follow up with nephrology for renal protection, cardiovascular risk management, and drug dose review.',
          },
          G4: {
            label: 'G4 · Severely Decreased',
            desc: 'Severely decreased GFR (15–29)',
            note: 'Requires close nephrology management for complications (anemia, mineral/bone, acidosis) and renal replacement planning.',
          },
          G5: {
            label: 'G5 · Kidney Failure',
            desc: 'Kidney failure (< 15)',
            note: 'Urgent specialist care is required; clinical evaluation for dialysis or kidney transplantation may be needed.',
          },
        } as Record<CkdStage, { label: string; desc: string; note: string }>,
        formulaSectionTitle: '2021 CKD-EPI Parameters & Age Sensitivity',
        paramKappa: 'κ (Kappa)',
        paramAlpha: 'α (Alpha)',
        paramSexFactor: 'Sex Factor',
        paramAgeFactor: '0.9938^Age',
        paramRatio: 'Scr / κ',
        agePreviewTitle: 'Same Creatinine Across Ages',
        ageCol: 'Age',
        egfrCol: 'eGFR',
        stageCol: 'Stage',
        limitationsTitle: 'Important Limitations & When Not to Use',
        limitations: [
          {
            title: 'Acute Kidney Injury (AKI)',
            desc: 'Serum creatinine lags behind rapid GFR changes. Never use CKD-EPI equations during AKI or unstable inpatient states.',
          },
          {
            title: 'Muscle Mass & Diet Extremes',
            desc: 'Very high muscle mass, bodybuilding, creatine supplements, cooked meat intake, amputation, or severe sarcopenia can skew creatinine independently of true GFR.',
          },
          {
            title: 'Pregnancy & Pediatrics (<18 yrs)',
            desc: 'Pregnancy elevates GFR and alters creatinine; children/adolescents require pediatric equations (e.g., Bedside Schwartz).',
          },
          {
            title: 'Confirmation Testing',
            desc: 'For borderline G2–G3a values or atypical muscle mass, clinicians may combine cystatin C (2021 CKD-EPIcr-cys) and urine ACR.',
          },
        ],
        errors: {
          invalid_sex: 'Please select Male or Female.',
          invalid_unit: 'Unsupported creatinine unit.',
          empty_creatinine: 'Please enter serum creatinine.',
          invalid_creatinine: 'Serum creatinine must be a valid finite number.',
          creatinine_out_of_range:
            unit === 'mg_dl'
              ? `Serum creatinine must be between ${MIN_CREATININE_MG_DL} and ${MAX_CREATININE_MG_DL} mg/dL.`
              : `Serum creatinine must be between ${MIN_CREATININE_UMOL_L} and ${MAX_CREATININE_UMOL_L} µmol/L.`,
          empty_age: 'Please enter age in years.',
          invalid_age: 'Age must be a valid finite number.',
          age_out_of_range: `Age must be between ${MIN_EGFR_AGE} and ${MAX_EGFR_AGE} years (2021 CKD-EPI is for adults).`,
        } as Record<EgfrErrorCode, string>,
        reportTitle: 'eGFR Calculation Report (2021 CKD-EPI Race-Free)',
        reportDisclaimer:
          'Note: For reference only; cannot replace physician diagnosis. Not valid for AKI, pregnancy, or ages < 18.',
        yearsSuffix: 'yrs',
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle: '参考目安専用 · 医師の診断に代わるものではありません',
        disclaimerBody:
          '本ツールは成人（18歳以上）を対象とした 2021 CKD-EPI クレアチニン推算式（人種係数なし）で eGFR を算出します。結果は参考目安であり、医師の診断に代わるものではありません。急性腎障害（AKI）、血清クレアチニンが急変している状態、妊娠中、四肢切断、極端な筋肉量・低栄養、18歳未満の小児には適用できません。CKD の診断には尿アルブミン・クレアチニン比（uACR）や3か月以上の持続確認が必要です。',
        inputTitle: '検査値・基本情報',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          healthy_male: '男性 35歳 · 0.9 mg/dL',
          adult_female_umol: '女性 50歳 · 75 µmol/L',
          elderly_g3: '男性 68歳 · 1.5 mg/dL',
          severe_g5_umol: '女性 72歳 · 320 µmol/L',
        } as Record<EgfrPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        sexLabel: '性別',
        male: '男性',
        female: '女性',
        unitLabel: 'クレアチニン単位',
        unitMgDl: 'mg/dL',
        unitUmolL: 'µmol/L',
        creatinineLabel: '血清クレアチニン (Scr)',
        creatinineHint:
          unit === 'mg_dl'
            ? `有効範囲: ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL（1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L）`
            : `有効範囲: ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L（88.4 µmol/L = 1 mg/dL）`,
        equivalentLabel: '換算値',
        ageLabel: '年齢（歳）',
        ageHint: `成人向け推算式の対象年齢: ${MIN_EGFR_AGE}–${MAX_EGFR_AGE} 歳`,
        resultTitle: '推算糸球体濾過量（eGFR）',
        egfrUnit: 'mL/min/1.73m²',
        roundedIntLabel: '整数丸め',
        stageLabel: 'CKD ステージ（G分類）',
        convertedCreatinineLabel: 'クレアチニン（両単位）',
        formulaUsedLabel: '推算式',
        formulaUsedValue: '2021 CKD-EPI Cr（人種係数なし）',
        gaugeTitle: 'eGFR ステージ分布バー（G5 → G1）',
        stageTableTitle: 'KDIGO CKD ステージ（G1–G5）参考一覧',
        colStage: 'ステージ',
        colRange: 'eGFR (mL/min/1.73m²)',
        colDesc: '腎機能の評価区分',
        colNote: '参考メモ',
        currentTag: '該当',
        stages: {
          G1: {
            label: 'G1 · 正常または高値',
            desc: '正常または高値（≥ 90）',
            note: '蛋白尿などの腎障害所見がなければ、eGFR ≥ 90 のみで CKD とは診断されません。',
          },
          G2: {
            label: 'G2 · 正常または軽度低下',
            desc: '軽度低下（60–89）',
            note: '若年成人と比べた軽度低下です。腎障害所見が3か月以上持続する場合に CKD が検討されます。',
          },
          G3a: {
            label: 'G3a · 軽度〜中等度低下',
            desc: '軽度〜中等度低下（45–59）',
            note: '尿アルブミン・血圧・血糖の確認や腎排泄性薬剤の用量調整について医師へご相談ください。',
          },
          G3b: {
            label: 'G3b · 中等度〜高度低下',
            desc: '中等度〜高度低下（30–44）',
            note: '腎臓専門医による定期フォロー、腎保護管理、服用薬の見直しが推奨されます。',
          },
          G4: {
            label: 'G4 · 高度低下',
            desc: '高度低下（15–29）',
            note: '腎不全合併症の管理や将来の腎代替療法に向けた専門的な準備が必要です。',
          },
          G5: {
            label: 'G5 · 末期腎不全',
            desc: '腎不全（< 15）',
            note: '速やかな腎臓内科専門医の受診・治療評価（透析や移植の検討を含む）が必要です。',
          },
        } as Record<CkdStage, { label: string; desc: string; note: string }>,
        formulaSectionTitle: '2021 CKD-EPI 計算パラメータと年齢別推移',
        paramKappa: 'κ（カッパ）',
        paramAlpha: 'α（アルファ）',
        paramSexFactor: '性別係数',
        paramAgeFactor: '0.9938^年齢',
        paramRatio: 'Scr / κ',
        agePreviewTitle: '同一クレアチニンでの年齢別試算',
        ageCol: '年齢',
        egfrCol: 'eGFR',
        stageCol: '区分',
        limitationsTitle: '適用外・注意が必要なケース',
        limitations: [
          {
            title: '急性腎障害（AKI）',
            desc: '腎機能が急激に変化している最中はクレアチニンが定常状態になく、CKD-EPI 式は使用できません。',
          },
          {
            title: '筋肉量・食事の極端な偏り',
            desc: '著しい筋肉増強、クレアチン摂取、肉食直後、四肢切断、重度フレイルでは真の GFR と乖離します。',
          },
          {
            title: '妊娠中・18歳未満',
            desc: '妊娠中は生理的に GFR が上昇します。小児には小児用推算式が用いられます。',
          },
          {
            title: '境界域の確認検査',
            desc: 'G2〜G3a の境界域や体格差が大きい場合、シスタチン C を併用した式や尿検査が参考にされます。',
          },
        ],
        errors: {
          invalid_sex: '性別を選択してください。',
          invalid_unit: '未対応のクレアチニン単位です。',
          empty_creatinine: '血清クレアチニン値を入力してください。',
          invalid_creatinine: '血清クレアチニンは有効な数値で入力してください。',
          creatinine_out_of_range:
            unit === 'mg_dl'
              ? `血清クレアチニンは ${MIN_CREATININE_MG_DL}〜${MAX_CREATININE_MG_DL} mg/dL の範囲で入力してください。`
              : `血清クレアチニンは ${MIN_CREATININE_UMOL_L}〜${MAX_CREATININE_UMOL_L} µmol/L の範囲で入力してください。`,
          empty_age: '年齢を入力してください。',
          invalid_age: '年齢は有効な数値で入力してください。',
          age_out_of_range: `年齢は ${MIN_EGFR_AGE}〜${MAX_EGFR_AGE} 歳の範囲で入力してください（2021 CKD-EPI は成人向けです）。`,
        } as Record<EgfrErrorCode, string>,
        reportTitle: 'eGFR 計算レポート（2021 CKD-EPI 人種係数なし）',
        reportDisclaimer:
          '注記：参考目安であり医師の診断に代わるものではありません（AKI・妊娠・18歳未満は適用外）。',
        yearsSuffix: '歳',
      }
    }

    return {
      disclaimerTitle: '仅供参考 · 不能替代医生诊断 · 急性肾损伤等情形不适用',
      disclaimerBody:
        '本工具采用 2021 CKD-EPI 无种族肌酐公式估算成人（≥18 岁）肾小球滤过率（eGFR）。结果仅作健康科普参考，不能替代医生临床诊断。不适用于急性肾损伤（AKI）、肌酐短期剧烈波动、妊娠期、截肢/极度消瘦或肌肉量极高、以及 18 岁以下儿童青少年；慢性肾脏病（CKD）诊断还需结合尿白蛋白/肌酐比值（uACR）、影像学及持续 ≥3 个月复查结果。',
      inputTitle: '检验指标与基本信息',
      presetsLabel: '快捷预设',
      presetNames: {
        healthy_male: '健康青年男性 · 0.9 mg/dL',
        adult_female_umol: '中年女性 · 75 µmol/L',
        elderly_g3: '老年男性 · 1.5 mg/dL',
        severe_g5_umol: '重度下降 · 320 µmol/L',
      } as Record<EgfrPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      sexLabel: '性别',
      male: '男性',
      female: '女性',
      unitLabel: '肌酐单位',
      unitMgDl: 'mg/dL',
      unitUmolL: 'µmol/L',
      creatinineLabel: '血清肌酐（Scr）',
      creatinineHint:
        unit === 'mg_dl'
          ? `有效范围：${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL（1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L）`
          : `有效范围：${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L（88.4 µmol/L = 1 mg/dL）`,
      equivalentLabel: '等效换算',
      ageLabel: '年龄（岁）',
      ageHint: `成人公式适用范围：${MIN_EGFR_AGE}–${MAX_EGFR_AGE} 岁`,
      resultTitle: '估算肾小球滤过率（eGFR）',
      egfrUnit: 'mL/min/1.73m²',
      roundedIntLabel: '整数参考值',
      stageLabel: 'CKD 分期（G1–G5）',
      convertedCreatinineLabel: '血清肌酐双单位',
      formulaUsedLabel: '计算公式',
      formulaUsedValue: '2021 CKD-EPI 无种族肌酐公式',
      gaugeTitle: 'eGFR 分期刻度条（G5 → G1）',
      stageTableTitle: 'KDIGO 慢性肾脏病（CKD）GFR 分期参考表（G1–G5）',
      colStage: '分期',
      colRange: 'eGFR 区间 (mL/min/1.73m²)',
      colDesc: '肾功能描述',
      colNote: '常规参考说明',
      currentTag: '当前',
      stages: {
        G1: {
          label: 'G1 · 正常或高',
          desc: '肾小球滤过率正常或偏高（≥ 90）',
          note: '若无蛋白尿、血尿或肾脏结构异常等肾损伤标志，单纯 eGFR ≥ 90 属于正常范围，不构成 CKD。',
        },
        G2: {
          label: 'G2 · 轻度下降',
          desc: '轻度下降（60–89）',
          note: '相对青年参考值轻度下降；仅当合并持续 ≥3 个月的肾损伤标志（如尿白蛋白升高）时才考虑 CKD 2 期。',
        },
        G3a: {
          label: 'G3a · 轻中度下降',
          desc: '轻度至中度下降（45–59）',
          note: '建议就医复查血清肌酐、尿白蛋白/肌酐比值（uACR）、血压血糖，并在医师/药师指导下评估肾排泄药物剂量。',
        },
        G3b: {
          label: 'G3b · 中重度下降',
          desc: '中度至重度下降（30–44）',
          note: '建议肾内科规律随访，系统管理血压、血糖及心血管风险，并严格避开肾毒性药物。',
        },
        G4: {
          label: 'G4 · 重度下降',
          desc: '重度下降（15–29）',
          note: '需由肾内科专科密切随访管理贫血、钙磷代谢、酸中毒等并发症，并开始评估后续肾脏替代治疗规划。',
        },
        G5: {
          label: 'G5 · 肾衰竭',
          desc: '肾衰竭期（< 15）',
          note: '提示肾功能严重减退，请尽快至肾内科就诊，由专科医生评估透析或肾移植等治疗指征。',
        },
      } as Record<CkdStage, { label: string; desc: string; note: string }>,
      formulaSectionTitle: '2021 CKD-EPI 公式参数与同肌酐年龄对照',
      paramKappa: 'κ 参数',
      paramAlpha: 'α 指数',
      paramSexFactor: '性别系数',
      paramAgeFactor: '0.9938^年龄',
      paramRatio: 'Scr / κ',
      agePreviewTitle: '相同肌酐下不同年龄参考 eGFR',
      ageCol: '年龄',
      egfrCol: 'eGFR',
      stageCol: '分期',
      limitationsTitle: '不适用情形与重要局限说明',
      limitations: [
        {
          title: '急性肾损伤（AKI）与急症期',
          desc: '血肌酐上升或恢复滞后于真实肾功能变化，急性肾损伤或肌酐快速波动时严禁使用 CKD-EPI 稳态公式评估。',
        },
        {
          title: '肌肉量极端或饮食影响',
          desc: '健美高肌肉量、服用肌酸补剂、大量肉食后、截肢、严重肌少症或营养不良会改变肌酐生成，导致结果高估或低估。',
        },
        {
          title: '妊娠期与 18 岁以下未成年人',
          desc: '孕期肾血流量生理性增加会改变肌酐水平；儿童及青少年需使用儿童专用公式（如 Bedside Schwartz）。',
        },
        {
          title: '临界区间联合验证',
          desc: '当结果处于 G2/G3a 临界或肌肉量异常时，临床常结合胱抑素 C（Cystatin C）与尿蛋白检查进一步核实。',
        },
      ],
      errors: {
        invalid_sex: '请选择性别（男性或女性）。',
        invalid_unit: '不支持的肌酐单位。',
        empty_creatinine: '请输入血清肌酐数值。',
        invalid_creatinine: '血清肌酐必须为有效数字。',
        creatinine_out_of_range:
          unit === 'mg_dl'
            ? `血清肌酐需在 ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL 范围内。`
            : `血清肌酐需在 ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L 范围内。`,
        empty_age: '请输入年龄。',
        invalid_age: '年龄必须为有效数字。',
        age_out_of_range: `年龄需在 ${MIN_EGFR_AGE}–${MAX_EGFR_AGE} 岁范围内（2021 CKD-EPI 适用于成年人）。`,
      } as Record<EgfrErrorCode, string>,
      reportTitle: 'eGFR 计算报告（2021 CKD-EPI 无种族公式）',
      reportDisclaimer:
        '免责提示：仅供参考，不能替代医生诊断；不适用于急性肾损伤（AKI）、妊娠期或 18 岁以下人群。',
      yearsSuffix: '岁',
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: CreatinineUnit) => {
    if (nextUnit === unit) return
    const num = Number(creatinine.trim())
    if (creatinine.trim() !== '' && Number.isFinite(num) && num > 0) {
      const converted = convertCreatinine(num, unit, nextUnit)
      const decimals = nextUnit === 'umol_l' ? 1 : 2
      const rounded = Number(converted.toFixed(decimals))
      setCreatinine(String(rounded))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: EgfrPreset) => {
    setSex(preset.sex)
    setUnit(preset.unit)
    setCreatinine(preset.creatinine)
    setAgeYears(preset.ageYears)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const equivalentPreview = useMemo(() => {
    const num = Number(creatinine.trim())
    if (!creatinine.trim() || !Number.isFinite(num) || num <= 0) return null
    if (unit === 'mg_dl') {
      const umol = convertCreatinine(num, 'mg_dl', 'umol_l')
      return `≈ ${umol.toFixed(1)} µmol/L`
    }
    const mgdl = convertCreatinine(num, 'umol_l', 'mg_dl')
    return `≈ ${mgdl.toFixed(2)} mg/dL`
  }, [creatinine, unit])

  const reportText = useMemo(() => {
    if (!data) return ''
    const stageMeta = ui.stages[data.stage]
    return [
      ui.reportTitle,
      `------------------------------`,
      `${ui.sexLabel}: ${data.sex === 'male' ? ui.male : ui.female}`,
      `${ui.ageLabel}: ${data.ageYears} ${ui.yearsSuffix}`,
      `${ui.creatinineLabel}: ${data.creatinineMgDl.toFixed(2)} mg/dL (${data.creatinineUmolL.toFixed(1)} µmol/L)`,
      `eGFR: ${data.egfr.toFixed(1)} ${ui.egfrUnit} (~${data.egfrRoundedInt})`,
      `${ui.stageLabel}: ${stageMeta.label} (${data.stageInfo.rangeLabel} ${ui.egfrUnit})`,
      `${stageMeta.note}`,
      `------------------------------`,
      ui.reportDisclaimer,
    ].join('\n')
  }, [data, ui])

  // Gauge scale 0..120 mL/min/1.73m²
  const gaugeMarkerPct = useMemo(() => {
    if (!data) return 0
    return Math.max(1, Math.min(99, (data.egfr / 120) * 100))
  }, [data])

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

        {/* Input Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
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
          </div>

          {/* Quick Presets */}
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

          {/* Sex & Unit Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.sexLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      sex === s
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {s === 'male' ? ui.male : ui.female}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['mg_dl', 'umol_l'] as const).map(u => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitSwitch(u)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      unit === u
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {u === 'mg_dl' ? ui.unitMgDl : ui.unitUmolL}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Serum Creatinine & Age Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="egfr-creatinine-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.creatinineLabel}
                </label>
                {equivalentPreview && (
                  <span className="text-xs font-mono text-brand-600 dark:text-brand-400">
                    {ui.equivalentLabel}: {equivalentPreview}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="egfr-creatinine-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'mg_dl' ? '0.01' : '1'}
                  value={creatinine}
                  onChange={e => setCreatinine(e.target.value)}
                  className="input-field pr-16 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {unit === 'mg_dl' ? ui.unitMgDl : ui.unitUmolL}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.creatinineHint}</p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="egfr-age-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.ageLabel}
              </label>
              <div className="relative">
                <input
                  id="egfr-age-input"
                  type="number"
                  inputMode="decimal"
                  step="1"
                  value={ageYears}
                  onChange={e => setAgeYears(e.target.value)}
                  className="input-field pr-12 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {ui.yearsSuffix}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.ageHint}</p>
            </div>
          </div>

          {/* Error Banner */}
          {errorCode && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors[errorCode]}</span>
            </div>
          )}
        </section>

        {/* Results */}
        {data && (
          <>
            {/* Primary Result Card */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.resultTitle}
                </h2>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${STAGE_BADGE_COLORS[data.stage]}`}
                >
                  {ui.stages[data.stage].label}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Main eGFR Metric */}
                <div className="rounded-xl border border-brand-200/80 dark:border-brand-800/70 bg-brand-50/60 dark:bg-brand-950/25 p-4 flex flex-col justify-between">
                  <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                    {ui.formulaUsedValue}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight font-mono text-gray-900 dark:text-gray-100">
                      {data.egfr.toFixed(1)}
                    </span>
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {ui.egfrUnit}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    {ui.roundedIntLabel}:{' '}
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {data.egfrRoundedInt} {ui.egfrUnit}
                    </span>
                  </div>
                </div>

                {/* Stage Summary */}
                <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 p-4 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.stageLabel}</div>
                      <div className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                        {data.stage} ({data.stageInfo.rangeLabel})
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">
                        {ui.convertedCreatinineLabel}
                      </div>
                      <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {data.creatinineMgDl.toFixed(2)} mg/dL · {data.creatinineUmolL.toFixed(1)}{' '}
                        µmol/L
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.sexLabel}</div>
                      <div className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                        {data.sex === 'male' ? ui.male : ui.female}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.ageLabel}</div>
                      <div className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {data.ageYears} {ui.yearsSuffix}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-700 pt-2.5">
                    {ui.stages[data.stage].note}
                  </p>
                </div>
              </div>

              {/* eGFR Visual Gauge */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.gaugeTitle}</span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                    {data.egfr.toFixed(1)} {ui.egfrUnit}
                  </span>
                </div>
                <div className="relative pt-3 pb-5">
                  <div className="h-3.5 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                    {/* 0-15 (12.5%), 15-30 (12.5%), 30-45 (12.5%), 45-60 (12.5%), 60-90 (25%), 90-120 (25%) */}
                    <div className="w-[12.5%] bg-red-500" title="G5 (<15)" />
                    <div className="w-[12.5%] bg-rose-400" title="G4 (15-29)" />
                    <div className="w-[12.5%] bg-orange-400" title="G3b (30-44)" />
                    <div className="w-[12.5%] bg-amber-400" title="G3a (45-59)" />
                    <div className="w-[25%] bg-teal-400" title="G2 (60-89)" />
                    <div className="w-[25%] bg-emerald-500" title="G1 (≥90)" />
                  </div>
                  {/* Marker */}
                  <div
                    className="absolute top-1.5 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                    style={{ left: `${gaugeMarkerPct}%` }}
                  >
                    <div className="w-3 h-6 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                  </div>
                  {/* Ticks */}
                  <div className="relative mt-1.5 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                    <span className="absolute left-0">0</span>
                    <span className="absolute left-[12.5%] -translate-x-1/2">15</span>
                    <span className="absolute left-[25%] -translate-x-1/2">30</span>
                    <span className="absolute left-[37.5%] -translate-x-1/2">45</span>
                    <span className="absolute left-[50%] -translate-x-1/2">60</span>
                    <span className="absolute left-[75%] -translate-x-1/2">90</span>
                    <span className="absolute right-0">120+</span>
                  </div>
                </div>
              </div>
            </section>

            {/* CKD Stage Reference Table */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.stageTableTitle}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-4 font-medium">{ui.colStage}</th>
                      <th className="py-2.5 pr-4 font-medium">{ui.colRange}</th>
                      <th className="py-2.5 pr-4 font-medium">{ui.colDesc}</th>
                      <th className="py-2.5 font-medium">{ui.colNote}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {CKD_STAGES.map(item => {
                      const active = item.stage === data.stage
                      const meta = ui.stages[item.stage]
                      return (
                        <tr
                          key={item.stage}
                          className={
                            active
                              ? `${STAGE_ROW_HIGHLIGHT[item.stage]} font-medium`
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                          }
                        >
                          <td className="py-2.5 pr-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${STAGE_BADGE_COLORS[item.stage]}`}
                            >
                              {item.stage}
                            </span>
                            {active && (
                              <span className="ml-2 text-xs font-semibold text-brand-600 dark:text-brand-400">
                                ● {ui.currentTag}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                            {item.rangeLabel}
                          </td>
                          <td className="py-2.5 pr-4 text-gray-800 dark:text-gray-200">
                            {meta.desc}
                          </td>
                          <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                            {meta.note}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Formula Details & Age Sensitivity */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.formulaSectionTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.paramKappa}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {data.formula.kappa}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.paramAlpha}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {data.formula.alpha}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.paramSexFactor}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {data.formula.sexFactor}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.paramAgeFactor}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {data.formula.ageFactor}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.paramRatio}</div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {data.formula.scrOverKappa}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.agePreviewTitle} ({data.creatinineMgDl.toFixed(2)} mg/dL ·{' '}
                  {data.sex === 'male' ? ui.male : ui.female})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {data.ageSensitivity.map(point => (
                    <div
                      key={point.ageYears}
                      className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {point.ageYears} {ui.yearsSuffix}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] font-semibold border ${STAGE_BADGE_COLORS[point.stage]}`}
                        >
                          {point.stage}
                        </span>
                      </div>
                      <div className="text-base font-mono font-bold text-gray-900 dark:text-gray-100">
                        {point.egfr.toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Limitations Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.limitationsTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ui.limitations.map(item => (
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
