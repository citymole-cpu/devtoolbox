import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CM_PER_INCH,
  FEMALE_VC_AGE_SLOPE,
  FEMALE_VC_INTERCEPT,
  KG_PER_LB,
  LUNG_CAPACITY_GRADE_TABLE,
  LUNG_CAPACITY_PRESETS,
  MALE_VC_AGE_SLOPE,
  MALE_VC_INTERCEPT,
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_MEASURED_VC_ML,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_MEASURED_VC_ML,
  MIN_WEIGHT_KG,
  VC_WEIGHT_THRESHOLDS,
  convertCmToHeightUnit,
  convertHeightToCm,
  convertKgToWeightUnit,
  convertMlToVolumeUnit,
  convertVolumeToMl,
  convertWeightToKg,
  parseAndCalculateLungCapacity,
  type BiologicalSex,
  type HeightUnit,
  type LungCapacityErrorCode,
  type LungCapacityGrade,
  type LungCapacityPreset,
  type LungVolumeUnit,
  type VcWeightGrade,
  type WeightUnit,
} from '../../lib/lungCapacityCalculator'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Gauge,
  Info,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Wind,
} from 'lucide-react'

interface GradeStyle {
  badge: string
  text: string
  barColor: string
}

const GRADE_STYLES: Record<LungCapacityGrade, GradeStyle> = {
  markedly_low: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    text: 'text-rose-600 dark:text-rose-400',
    barColor: 'bg-rose-500',
  },
  below_normal: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    text: 'text-amber-600 dark:text-amber-400',
    barColor: 'bg-amber-400',
  },
  normal: {
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    text: 'text-sky-600 dark:text-sky-400',
    barColor: 'bg-sky-500',
  },
  good: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    text: 'text-emerald-600 dark:text-emerald-400',
    barColor: 'bg-emerald-500',
  },
  excellent: {
    badge:
      'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    text: 'text-violet-600 dark:text-violet-400',
    barColor: 'bg-violet-500',
  },
}

const VC_WEIGHT_BADGE_STYLES: Record<VcWeightGrade, string> = {
  low: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  normal:
    'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  good: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  excellent:
    'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
}

// Spectrum maps 0% -> 150% across 5 segments:
// [0-60: 40%], [60-80: 13.33%], [80-100: 13.33%], [100-120: 13.33%], [120-150: 20%]
const SPECTRUM_MAX_PCT = 150
const SPECTRUM_SEGMENTS = [
  { grade: 'markedly_low' as const, pct: 40, label: '< 60%' },
  { grade: 'below_normal' as const, pct: 13.33, label: '60% – < 80%' },
  { grade: 'normal' as const, pct: 13.33, label: '80% – < 100%' },
  { grade: 'good' as const, pct: 13.34, label: '100% – < 120%' },
  { grade: 'excellent' as const, pct: 20, label: '≥ 120%' },
] as const

const SPECTRUM_TICKS = [
  { pct: 0, label: '0%' },
  { pct: 40, label: '60%' },
  { pct: 53.33, label: '80%' },
  { pct: 66.67, label: '100%' },
  { pct: 80, label: '120%' },
  { pct: 100, label: '150%+' },
] as const

const DEFAULT_PRESET = LUNG_CAPACITY_PRESETS[0]

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export default function LungCapacityCalculator() {
  const { language } = useI18n()

  const [sex, setSex] = useState<BiologicalSex>(DEFAULT_PRESET.sex)
  const [ageInput, setAgeInput] = useState<string>(DEFAULT_PRESET.age)
  const [heightInput, setHeightInput] = useState<string>(DEFAULT_PRESET.height)
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(
    DEFAULT_PRESET.heightUnit
  )
  const [measuredVcInput, setMeasuredVcInput] = useState<string>(
    DEFAULT_PRESET.measuredVc
  )
  const [volumeUnit, setVolumeUnit] = useState<LungVolumeUnit>(
    DEFAULT_PRESET.volumeUnit
  )
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_PRESET.weight)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    DEFAULT_PRESET.weightUnit
  )

  const result = useMemo(
    () =>
      parseAndCalculateLungCapacity({
        sex,
        age: ageInput,
        height: heightInput,
        heightUnit,
        measuredVc: measuredVcInput,
        volumeUnit,
        weight: weightInput,
        weightUnit,
      }),
    [
      sex,
      ageInput,
      heightInput,
      heightUnit,
      measuredVcInput,
      volumeUnit,
      weightInput,
      weightUnit,
    ]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    const minHeightIn = (MIN_HEIGHT_CM / CM_PER_INCH).toFixed(1)
    const maxHeightIn = (MAX_HEIGHT_CM / CM_PER_INCH).toFixed(1)
    const minWeightLb = (MIN_WEIGHT_KG / KG_PER_LB).toFixed(0)
    const maxWeightLb = (MAX_WEIGHT_KG / KG_PER_LB).toFixed(0)

    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'Rough Empirical Estimate Only · Cannot Replace Pulmonary Function Testing or Medical Judgment',
        disclaimerBody:
          'Predicted vital capacity is estimated using the classic empirical Baldwin formula based only on sex, age, and height. Actual clinical spirometry depends on ethnicity, testing effort, posture, and standardized reference sets (such as GLI-2012). Results are for fitness and educational reference only and cannot diagnose respiratory conditions or replace a physician.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          adult_male: 'Adult Male (28y · 175cm · 4400mL)',
          adult_female: 'Adult Female (26y · 162cm · 3200mL)',
          endurance_athlete: 'Endurance Runner (32M · 5400mL)',
          below_predicted: 'Low VC Example (55F · 1950mL)',
        } as Record<LungCapacityPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        inputsTitle: 'Measurement Inputs',
        sexLabel: 'Sex',
        male: 'Male',
        female: 'Female',
        ageLabel: 'Age',
        yearsUnit: 'yrs',
        ageHint: `Adult reference range: ${MIN_AGE}–${MAX_AGE} years`,
        heightLabel: 'Height',
        heightHint:
          heightUnit === 'cm'
            ? `Valid range: ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm`
            : `Valid range: ${minHeightIn}–${maxHeightIn} in`,
        measuredVcLabel: 'Measured Vital Capacity (VC)',
        measuredVcHint:
          volumeUnit === 'ml'
            ? `Valid range: ${MIN_MEASURED_VC_ML}–${MAX_MEASURED_VC_ML} mL`
            : `Valid range: ${MIN_MEASURED_VC_ML / 1000}–${MAX_MEASURED_VC_ML / 1000} L`,
        weightLabel: 'Body Weight (Optional, for VC/Weight Index)',
        weightPlaceholder: 'Leave blank to skip index',
        clearWeight: 'Clear',
        weightHint:
          weightUnit === 'kg'
            ? `Optional · ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`
            : `Optional · ${minWeightLb}–${maxWeightLb} lb`,
        primaryTitle: 'Lung Capacity Assessment',
        pctPredictedLabel: 'Measured / Predicted Ratio',
        measuredCardLabel: 'Measured VC',
        predictedCardLabel: 'Estimated Predicted VC',
        diffCardLabel: 'Difference vs Predicted',
        abovePredicted: 'Above predicted',
        belowPredicted: 'Below predicted',
        atPredicted: 'Matches predicted',
        spectrumTitle: 'Measured / Predicted % Scale',
        vcWeightTitle: 'Vital Capacity / Weight Index',
        vcWeightUnit: 'mL/kg',
        vcWeightEmptyHint:
          'Enter optional body weight on the left to calculate the Vital Capacity / Weight Index (mL/kg).',
        vcWeightFormulaLabel: 'Measured VC (mL) ÷ Weight (kg)',
        vcWeightRefNote: (s: BiologicalSex) => {
          const t = VC_WEIGHT_THRESHOLDS[s]
          const who = s === 'male' ? 'Adult male' : 'Adult female'
          return `${who} rough fitness benchmarks: < ${t.lowMax} Low · ${t.lowMax}–${t.normalMax - 1} Normal · ${t.normalMax}–${t.goodMax - 1} Good · ≥ ${t.goodMax} Excellent (affected by body fat/BMI).`
        },
        vcWeightGrades: {
          low: 'Below Typical',
          normal: 'Normal',
          good: 'Good',
          excellent: 'Excellent',
        } as Record<VcWeightGrade, string>,
        gradeLabels: {
          markedly_low: 'Markedly Below Predicted (< 60%)',
          below_normal: 'Below Reference Range (60% – < 80%)',
          normal: 'Within Reference Range (80% – < 100%)',
          good: 'Good / Above Predicted (100% – < 120%)',
          excellent: 'High / Athletic Range (≥ 120%)',
        } as Record<LungCapacityGrade, string>,
        gradeShortLabels: {
          markedly_low: 'Markedly Low',
          below_normal: 'Below Normal',
          normal: 'Normal',
          good: 'Good',
          excellent: 'High / Excellent',
        } as Record<LungCapacityGrade, string>,
        gradeNotes: {
          markedly_low:
            'Notably below rough predicted value; if persistent or accompanied by shortness of breath, seek formal spirometry.',
          below_normal:
            'Below the common 80% rough threshold; could reflect measurement technique or reduced lung volume — verify clinically if concerned.',
          normal:
            'Falls within the common 80%–100% rough reference band for age, sex, and height.',
          good: 'Meets or exceeds the rough predicted value for your profile.',
          excellent:
            'Significantly exceeds the rough predicted value (often seen in taller builds or endurance/wind-sport training).',
        } as Record<LungCapacityGrade, string>,
        gradeTableTitle: 'Rough Evaluation Grade Reference',
        colGrade: 'Tier',
        colPctRange: '% of Predicted',
        colNote: 'Reference Context',
        ageTrendTitle: (s: BiologicalSex, cm: number) =>
          `Estimated Predicted VC Across Ages (${s === 'male' ? 'Male' : 'Female'}, ${cm} cm)`,
        colAge: 'Age',
        colPredictedVc: 'Predicted VC',
        colMeasuredPct: 'Your VC %',
        currentAgeTag: 'Current',
        relatedTitle: 'Related Cardiorespiratory & Body Tools',
        vo2LinkTitle: 'VO2 Max Estimator',
        vo2LinkDesc:
          'Estimate maximal oxygen uptake and cardiorespiratory fitness tier from HR or running tests.',
        bmiLinkTitle: 'BMI Calculator',
        bmiLinkDesc:
          'Check BMI and healthy body weight range to contextualize your VC/weight index.',
        formulaTitle: 'Formulas & Important Caveats',
        formulaItems: [
          {
            title: 'Rough Predicted Vital Capacity (Baldwin Formula)',
            desc: `Male: (${MALE_VC_INTERCEPT} − ${MALE_VC_AGE_SLOPE} × Age) × Height_cm (mL) · Female: (${FEMALE_VC_INTERCEPT} − ${FEMALE_VC_AGE_SLOPE} × Age) × Height_cm (mL).`,
          },
          {
            title: 'Measured / Predicted % & VC Weight Index',
            desc: 'Measured / Predicted % = (Measured VC ÷ Predicted VC) × 100%. VC Weight Index = Measured VC (mL) ÷ Weight (kg).',
          },
          {
            title: 'Clinical Limitations',
            desc: 'Handheld spirometers and single-breath vital capacity readings cannot measure FEV1/FVC ratio, obstruction vs. restriction, or diffusion capacity. Consult a pulmonologist for formal pulmonary function testing (PFT) if you have respiratory symptoms.',
          },
        ],
        errors: {
          invalid_sex: 'Please select a valid sex.',
          invalid_height_unit: 'Unsupported height unit.',
          invalid_volume_unit: 'Unsupported volume unit.',
          invalid_weight_unit: 'Unsupported weight unit.',
          empty_age: 'Please enter age.',
          invalid_age: 'Please enter a valid numeric age.',
          age_out_of_range: `Age must be between ${MIN_AGE} and ${MAX_AGE} years.`,
          empty_height: 'Please enter height.',
          invalid_height: 'Please enter a valid numeric height.',
          height_out_of_range: `Height must equal ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm.`,
          empty_measured_vc: 'Please enter measured vital capacity.',
          invalid_measured_vc: 'Please enter a valid numeric vital capacity.',
          measured_vc_out_of_range: `Measured vital capacity must equal ${MIN_MEASURED_VC_ML}–${MAX_MEASURED_VC_ML} mL.`,
          invalid_weight: 'Please enter a valid numeric weight (or leave blank).',
          weight_out_of_range: `Weight must equal ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg.`,
        } as Record<LungCapacityErrorCode, string>,
        reportTitle: 'DevToolBox Lung Capacity Assessment Report',
        reportProfile: 'Profile',
        reportMeasured: 'Measured VC',
        reportPredicted: 'Predicted VC (Rough)',
        reportRatio: 'Measured / Predicted',
        reportGrade: 'Rough Tier',
        reportVcWeight: 'VC / Weight Index',
        reportDisclaimer:
          'Disclaimer: Predicted VC uses a rough empirical formula for reference only and cannot replace formal pulmonary function testing or physician judgment.',
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '簡易推定式による参考値 · 呼吸機能検査・医師の診断に代わるものではありません',
        disclaimerBody:
          '予測肺活量は性別・年齢・身長のみを用いる古典的な簡易推定式（Baldwin 式）で算出しています。実際の肺機能検査（スパイロメトリー）は人種差、測定時の努力量、姿勢、標準予測式（GLI-2012 や日本呼吸器学会基準など）により異なります。健康管理・学習の参考用であり、診断や医師の判断に代えることはできません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          adult_male: '成人男性 (28歳 · 175cm · 4400mL)',
          adult_female: '成人女性 (26歳 · 162cm · 3200mL)',
          endurance_athlete: '持久系ランナー (32歳男 · 5400mL)',
          below_predicted: '低め参考例 (55歳女 · 1950mL)',
        } as Record<LungCapacityPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        inputsTitle: '測定値・基本情報',
        sexLabel: '性別',
        male: '男性',
        female: '女性',
        ageLabel: '年齢',
        yearsUnit: '歳',
        ageHint: `成人対象範囲: ${MIN_AGE}〜${MAX_AGE} 歳`,
        heightLabel: '身長',
        heightHint:
          heightUnit === 'cm'
            ? `有効範囲: ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm`
            : `有効範囲: ${minHeightIn}〜${maxHeightIn} in`,
        measuredVcLabel: '実測肺活量 (VC)',
        measuredVcHint:
          volumeUnit === 'ml'
            ? `有効範囲: ${MIN_MEASURED_VC_ML}〜${MAX_MEASURED_VC_ML} mL`
            : `有効範囲: ${MIN_MEASURED_VC_ML / 1000}〜${MAX_MEASURED_VC_ML / 1000} L`,
        weightLabel: '体重（任意・肺活量体重指数を算出）',
        weightPlaceholder: '未入力の場合は指数を省略',
        clearWeight: 'クリア',
        weightHint:
          weightUnit === 'kg'
            ? `任意 · ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg`
            : `任意 · ${minWeightLb}〜${maxWeightLb} lb`,
        primaryTitle: '肺活量評価結果',
        pctPredictedLabel: '実測 / 予測 比率',
        measuredCardLabel: '実測肺活量',
        predictedCardLabel: '簡易予測肺活量',
        diffCardLabel: '予測値との差',
        abovePredicted: '予測値以上',
        belowPredicted: '予測値未満',
        atPredicted: '予測値と一致',
        spectrumTitle: '%予測肺活量スケール',
        vcWeightTitle: '肺活量体重指数',
        vcWeightUnit: 'mL/kg',
        vcWeightEmptyHint:
          '左側の体重（任意）を入力すると、肺活量体重指数（mL/kg）を算出します。',
        vcWeightFormulaLabel: '実測肺活量 (mL) ÷ 体重 (kg)',
        vcWeightRefNote: (s: BiologicalSex) => {
          const t = VC_WEIGHT_THRESHOLDS[s]
          const who = s === 'male' ? '成人男性' : '成人女性'
          return `${who}の一般的な体力目安: < ${t.lowMax} 低め · ${t.lowMax}〜${t.normalMax - 1} 標準 · ${t.normalMax}〜${t.goodMax - 1} 良好 · ≥ ${t.goodMax} 優秀（体脂肪・BMI の影響を受けます）。`
        },
        vcWeightGrades: {
          low: 'やや低め',
          normal: '標準',
          good: '良好',
          excellent: '優秀',
        } as Record<VcWeightGrade, string>,
        gradeLabels: {
          markedly_low: '予測値を大きく下回る (< 60%)',
          below_normal: '参考下限未満 (60% – < 80%)',
          normal: '標準参考範囲内 (80% – < 100%)',
          good: '良好・予測値以上 (100% – < 120%)',
          excellent: '高水準・持久系相当 (≥ 120%)',
        } as Record<LungCapacityGrade, string>,
        gradeShortLabels: {
          markedly_low: '大幅に低め',
          below_normal: 'やや低め',
          normal: '標準範囲',
          good: '良好',
          excellent: '非常に高い',
        } as Record<LungCapacityGrade, string>,
        gradeNotes: {
          markedly_low:
            '簡易予測値を大きく下回っています。息切れ等の症状がある場合は医療機関で正式な呼吸機能検査をご相談ください。',
          below_normal:
            '一般的な目安 80% 未満です。測定手技の影響や換気量の低下の可能性があり、気になる場合は受診をご検討ください。',
          normal:
            '性別・年齢・身長に対する一般的な参考範囲（80%〜100%）内です。',
          good: '簡易予測値を満たす、または上回る良好な水準です。',
          excellent:
            '簡易予測値を大きく上回っています（高身長や有酸素・管楽器等のトレーニングで多く見られます）。',
        } as Record<LungCapacityGrade, string>,
        gradeTableTitle: '簡易評価ランク基準表',
        colGrade: 'ランク',
        colPctRange: '対予測値比',
        colNote: '参考説明',
        ageTrendTitle: (s: BiologicalSex, cm: number) =>
          `年齢別の簡易予測肺活量目安（${s === 'male' ? '男性' : '女性'} · 身長 ${cm} cm）`,
        colAge: '年齢',
        colPredictedVc: '予測肺活量',
        colMeasuredPct: '現在実測比',
        currentAgeTag: '現在',
        relatedTitle: '関連する心肺・体格ツール',
        vo2LinkTitle: 'VO2 Max 最大酸素摂取量推定ツール',
        vo2LinkDesc:
          '心拍数やランニングテストから最大酸素摂取量と体力ランクを推定します。',
        bmiLinkTitle: 'BMI 計算機',
        bmiLinkDesc:
          'BMI と適正体重範囲を確認し、肺活量体重指数の解釈に役立てます。',
        formulaTitle: '算出式とご注意',
        formulaItems: [
          {
            title: '簡易予測肺活量式（Baldwin 推定式）',
            desc: `男性: (${MALE_VC_INTERCEPT} − ${MALE_VC_AGE_SLOPE} × 年齢) × 身長_cm (mL) · 女性: (${FEMALE_VC_INTERCEPT} − ${FEMALE_VC_AGE_SLOPE} × 年齢) × 身長_cm (mL)。`,
          },
          {
            title: '実測/予測比と肺活量体重指数',
            desc: '実測/予測比 = (実測肺活量 ÷ 予測肺活量) × 100%。肺活量体重指数 = 実測肺活量 (mL) ÷ 体重 (kg)。',
          },
          {
            title: '医学的限界について',
            desc: '簡易式や単回肺活量のみでは 1 秒率（FEV1/FVC）や閉塞性・拘束性障害の鑑別はできません。症状がある場合は呼吸器内科での精密検査を受けてください。',
          },
        ],
        errors: {
          invalid_sex: '性別を正しく選択してください。',
          invalid_height_unit: '身長の単位が不正です。',
          invalid_volume_unit: '肺活量の単位が不正です。',
          invalid_weight_unit: '体重の単位が不正です。',
          empty_age: '年齢を入力してください。',
          invalid_age: '有効な数値で年齢を入力してください。',
          age_out_of_range: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
          empty_height: '身長を入力してください。',
          invalid_height: '有効な数値で身長を入力してください。',
          height_out_of_range: `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm 相当で入力してください。`,
          empty_measured_vc: '実測肺活量を入力してください。',
          invalid_measured_vc: '有効な数値で肺活量を入力してください。',
          measured_vc_out_of_range: `実測肺活量は ${MIN_MEASURED_VC_ML}〜${MAX_MEASURED_VC_ML} mL 相当で入力してください。`,
          invalid_weight: '有効な体重を入力してください（不要な場合は空欄）。',
          weight_out_of_range: `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg 相当で入力してください。`,
        } as Record<LungCapacityErrorCode, string>,
        reportTitle: 'DevToolBox 肺活量評価レポート',
        reportProfile: '基本情報',
        reportMeasured: '実測肺活量',
        reportPredicted: '簡易予測肺活量',
        reportRatio: '実測 / 予測比率',
        reportGrade: '簡易ランク',
        reportVcWeight: '肺活量体重指数',
        reportDisclaimer:
          '免責事項: 予測肺活量は簡易式による概算であり参考用です。呼吸機能検査や医師の判断に代わるものではありません。',
      }
    }

    return {
      disclaimerTitle:
        '预计值公式为粗略估算 · 仅供参考 · 不能替代肺功能检查与医生判断',
      disclaimerBody:
        '本工具采用经典的成人肺活量经验预计值公式（Baldwin 公式），仅基于性别、年龄与身高做粗略估算。临床肺功能检查（PFT）还会受种族/地区常模（如 GLI-2012 或国内肺功能指南）、呼气配合度、体位及一秒率（FEV1/FVC）等指标影响。本结果仅供健康科普与日常参考，不能用于疾病诊断或替代专业医生评估。',
      presetsLabel: '快捷预设',
      presetNames: {
        adult_male: '成年男性 (28岁 · 175cm · 4400mL)',
        adult_female: '成年女性 (26岁 · 162cm · 3200mL)',
        endurance_athlete: '耐力运动者 (32男 · 5400mL)',
        below_predicted: '偏低示例 (55女 · 1950mL)',
      } as Record<LungCapacityPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      inputsTitle: '基础参数与实测肺活量',
      sexLabel: '性别',
      male: '男性',
      female: '女性',
      ageLabel: '年龄',
      yearsUnit: '岁',
      ageHint: `成人参考范围：${MIN_AGE}–${MAX_AGE} 岁`,
      heightLabel: '身高',
      heightHint:
        heightUnit === 'cm'
          ? `有效范围：${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm`
          : `有效范围：${minHeightIn}–${maxHeightIn} in`,
      measuredVcLabel: '实测肺活量 (VC)',
      measuredVcHint:
        volumeUnit === 'ml'
          ? `有效范围：${MIN_MEASURED_VC_ML}–${MAX_MEASURED_VC_ML} mL`
          : `有效范围：${MIN_MEASURED_VC_ML / 1000}–${MAX_MEASURED_VC_ML / 1000} L`,
      weightLabel: '体重（可选，用于计算肺活量体重指数）',
      weightPlaceholder: '留空则不计算体重指数',
      clearWeight: '清空',
      weightHint:
        weightUnit === 'kg'
          ? `选填 · ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`
          : `选填 · ${minWeightLb}–${maxWeightLb} lb`,
      primaryTitle: '肺活量粗略评估结果',
      pctPredictedLabel: '实测 / 预计百分比',
      measuredCardLabel: '实测肺活量',
      predictedCardLabel: '公式估算预计值',
      diffCardLabel: '与预计值差值',
      abovePredicted: '高于预计值',
      belowPredicted: '低于预计值',
      atPredicted: '与预计值持平',
      spectrumTitle: '实测 / 预计百分比参考刻度',
      vcWeightTitle: '肺活量体重指数',
      vcWeightUnit: 'mL/kg',
      vcWeightEmptyHint:
        '在左侧填写可选体重后，将自动计算肺活量体重指数（mL/kg）与粗略参考等级。',
      vcWeightFormulaLabel: '实测肺活量 (mL) ÷ 体重 (kg)',
      vcWeightRefNote: (s: BiologicalSex) => {
        const t = VC_WEIGHT_THRESHOLDS[s]
        const who = s === 'male' ? '成年男性' : '成年女性'
        return `${who}体测常见粗略参考：< ${t.lowMax} 偏低 · ${t.lowMax}–${t.normalMax - 1} 正常 · ${t.normalMax}–${t.goodMax - 1} 良好 · ≥ ${t.goodMax} 优秀（受胖瘦/BMI 影响较大，仅供参考）。`
      },
      vcWeightGrades: {
        low: '偏低',
        normal: '正常',
        good: '良好',
        excellent: '优秀',
      } as Record<VcWeightGrade, string>,
      gradeLabels: {
        markedly_low: '明显低于预计值 (< 60%)',
        below_normal: '低于常规参考下限 (60% – < 80%)',
        normal: '正常参考范围 (80% – < 100%)',
        good: '良好 · 达到/高于预计值 (100% – < 120%)',
        excellent: '优秀 · 显著高于预计值 (≥ 120%)',
      } as Record<LungCapacityGrade, string>,
      gradeShortLabels: {
        markedly_low: '明显偏低',
        below_normal: '偏低',
        normal: '正常',
        good: '良好',
        excellent: '优秀 / 偏高',
      } as Record<LungCapacityGrade, string>,
      gradeNotes: {
        markedly_low:
          '明显低于粗略预计值；若多次复测仍偏低或伴随气短、胸闷等不适，建议前往医院行正规肺功能检查。',
        below_normal:
          '低于常见的 80% 参考线；可能与吹气姿势/用力配合有关，也可能提示通气储备偏低，如有不适请咨询医生。',
        normal:
          '处于同性别、年龄、身高人群常见的 80%–100% 粗略参考区间内。',
        good: '达到或超过当前条件下的粗略预计肺活量水平。',
        excellent:
          '明显高于粗略预计值，常见于体型较高大或长期进行耐力、游泳、管乐吹奏等心肺训练人群。',
      } as Record<LungCapacityGrade, string>,
      gradeTableTitle: '粗略等级划分对照表（仅供参考）',
      colGrade: '粗略等级',
      colPctRange: '实测 / 预计百分比',
      colNote: '参考解读',
      ageTrendTitle: (s: BiologicalSex, cm: number) =>
        `同身高随年龄预计肺活量趋势（${s === 'male' ? '男性' : '女性'} · ${cm} cm）`,
      colAge: '年龄',
      colPredictedVc: '预计肺活量',
      colMeasuredPct: '当前实测占比',
      currentAgeTag: '当前年龄',
      relatedTitle: '关联心肺与体格评估工具',
      vo2LinkTitle: 'VO2 Max 最大摄氧量估算器',
      vo2LinkDesc: '结合心率或跑步场地测试估算最大摄氧量与心肺体能等级。',
      bmiLinkTitle: 'BMI 身体质量指数计算器',
      bmiLinkDesc: '核对 BMI 与健康体重区间，辅助理解肺活量体重指数结果。',
      formulaTitle: '计算公式与局限说明',
      formulaItems: [
        {
          title: '预计肺活量经验公式（Baldwin 粗略估算）',
          desc: `男性：(${MALE_VC_INTERCEPT} − ${MALE_VC_AGE_SLOPE} × 年龄) × 身高(cm)（单位 mL）；女性：(${FEMALE_VC_INTERCEPT} − ${FEMALE_VC_AGE_SLOPE} × 年龄) × 身高(cm)（单位 mL）。`,
        },
        {
          title: '实测/预计百分比 与 肺活量体重指数',
          desc: '实测/预计百分比 = (实测肺活量 ÷ 预计肺活量) × 100%；肺活量体重指数 = 实测肺活量 (mL) ÷ 体重 (kg)。',
        },
        {
          title: '为什么不能替代肺功能检查',
          desc: '单次肺活量仅反映最大吸气后能呼出的气量，无法评估 FEV1、一秒率（FEV1/FVC）、气道阻力及弥散功能；且不同人群常模存在差异。请勿仅凭本页数值自行判断心肺疾病。',
        },
      ],
      errors: {
        invalid_sex: '请选择有效的性别。',
        invalid_height_unit: '不支持的身高单位。',
        invalid_volume_unit: '不支持的肺活量单位。',
        invalid_weight_unit: '不支持的体重单位。',
        empty_age: '请输入年龄。',
        invalid_age: '请输入有效的数字年龄。',
        age_out_of_range: `年龄需在 ${MIN_AGE}–${MAX_AGE} 岁之间。`,
        empty_height: '请输入身高。',
        invalid_height: '请输入有效的数字身高。',
        height_out_of_range: `身高需相当于 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm。`,
        empty_measured_vc: '请输入实测肺活量。',
        invalid_measured_vc: '请输入有效的数字肺活量。',
        measured_vc_out_of_range: `实测肺活量需相当于 ${MIN_MEASURED_VC_ML}–${MAX_MEASURED_VC_ML} mL。`,
        invalid_weight: '请输入有效的数字体重（不计算体重指数可留空）。',
        weight_out_of_range: `体重需相当于 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg。`,
      } as Record<LungCapacityErrorCode, string>,
      reportTitle: 'DevToolBox 肺活量评估报告',
      reportProfile: '基础信息',
      reportMeasured: '实测肺活量',
      reportPredicted: '公式预计肺活量（粗略）',
      reportRatio: '实测 / 预计百分比',
      reportGrade: '粗略等级',
      reportVcWeight: '肺活量体重指数',
      reportDisclaimer:
        '免责声明：预计值公式为粗略估算，结果仅供参考，不能替代正规肺功能检查与医生判断。',
    }
  }, [language, heightUnit, volumeUnit, weightUnit])

  const handleHeightUnitSwitch = (nextUnit: HeightUnit) => {
    if (nextUnit === heightUnit) return
    const parsed = Number(heightInput.trim())
    if (heightInput.trim() && Number.isFinite(parsed) && parsed > 0) {
      const cm = convertHeightToCm(parsed, heightUnit)
      const converted = convertCmToHeightUnit(cm, nextUnit)
      setHeightInput(String(Number(converted.toFixed(1))))
    }
    setHeightUnit(nextUnit)
  }

  const handleVolumeUnitSwitch = (nextUnit: LungVolumeUnit) => {
    if (nextUnit === volumeUnit) return
    const parsed = Number(measuredVcInput.trim())
    if (measuredVcInput.trim() && Number.isFinite(parsed) && parsed > 0) {
      const ml = convertVolumeToMl(parsed, volumeUnit)
      const converted = convertMlToVolumeUnit(ml, nextUnit)
      setMeasuredVcInput(
        nextUnit === 'ml'
          ? String(Math.round(converted))
          : String(Number(converted.toFixed(2)))
      )
    }
    setVolumeUnit(nextUnit)
  }

  const handleWeightUnitSwitch = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) return
    const parsed = Number(weightInput.trim())
    if (weightInput.trim() && Number.isFinite(parsed) && parsed > 0) {
      const kg = convertWeightToKg(parsed, weightUnit)
      const converted = convertKgToWeightUnit(kg, nextUnit)
      setWeightInput(String(Number(converted.toFixed(1))))
    }
    setWeightUnit(nextUnit)
  }

  const applyPreset = (preset: LungCapacityPreset) => {
    setSex(preset.sex)
    setAgeInput(preset.age)
    setHeightUnit(preset.heightUnit)
    setHeightInput(preset.height)
    setVolumeUnit(preset.volumeUnit)
    setMeasuredVcInput(preset.measuredVc)
    setWeightUnit(preset.weightUnit)
    setWeightInput(preset.weight)
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return clamp((data.percentOfPredicted / SPECTRUM_MAX_PCT) * 100, 1.5, 98.5)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    const sexText = data.sex === 'male' ? ui.male : ui.female
    const lines = [
      ui.reportTitle,
      '--------------------------------',
      `${ui.reportProfile}: ${sexText}, ${data.age} ${ui.yearsUnit}, ${data.heightCm} cm (${data.heightIn} in)${data.weightKg !== null ? `, ${data.weightKg} kg` : ''}`,
      `${ui.reportMeasured}: ${data.measuredVcMl} mL (${data.measuredVcL.toFixed(2)} L)`,
      `${ui.reportPredicted}: ${data.predictedVcMl} mL (${data.predictedVcL.toFixed(2)} L)`,
      `${ui.reportRatio}: ${data.percentOfPredicted.toFixed(1)}% (${data.deltaMl >= 0 ? '+' : ''}${data.deltaMl} mL)`,
      `${ui.reportGrade}: ${ui.gradeLabels[data.grade]}`,
    ]
    if (data.vcWeightIndex !== null && data.vcWeightGrade !== null) {
      lines.push(
        `${ui.reportVcWeight}: ${data.vcWeightIndex.toFixed(1)} ${ui.vcWeightUnit} (${ui.vcWeightGrades[data.vcWeightGrade]})`
      )
    }
    lines.push('--------------------------------', ui.reportDisclaimer)
    return lines.join('\n')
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

        {/* Presets + Reset + Copy Toolbar */}
        <section className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {LUNG_CAPACITY_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="btn-secondary btn-sm"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <section className="card p-5 space-y-5">
              <div className="flex items-center gap-2">
                <Wind className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold">{ui.inputsTitle}</h2>
              </div>

              {/* Sex */}
              <div>
                <span className="label">{ui.sexLabel}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map(opt => {
                    const active = sex === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSex(opt)}
                        aria-pressed={active}
                        className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        {opt === 'male' ? ui.male : ui.female}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Age & Height */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lung-age" className="label">
                    {ui.ageLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="lung-age"
                      type="number"
                      min={MIN_AGE}
                      max={MAX_AGE}
                      step="1"
                      value={ageInput}
                      onChange={e => setAgeInput(e.target.value)}
                      className="input-field pr-12 font-mono"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.yearsUnit}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.ageHint}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="lung-height" className="label mb-0">
                      {ui.heightLabel}
                    </label>
                    <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                      {(['cm', 'in'] as const).map(u => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => handleHeightUnitSwitch(u)}
                          className={`px-2 py-0.5 font-mono transition-colors ${
                            heightUnit === u
                              ? 'bg-brand-500 text-white'
                              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      id="lung-height"
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      value={heightInput}
                      onChange={e => setHeightInput(e.target.value)}
                      className="input-field pr-12 font-mono"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                      {heightUnit}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.heightHint}
                  </p>
                </div>
              </div>

              {/* Measured Vital Capacity */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="lung-measured-vc" className="label mb-0">
                    {ui.measuredVcLabel}
                  </label>
                  <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                    {(['ml', 'l'] as const).map(u => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => handleVolumeUnitSwitch(u)}
                        className={`px-2 py-0.5 font-mono transition-colors ${
                          volumeUnit === u
                            ? 'bg-brand-500 text-white'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {u === 'ml' ? 'mL' : 'L'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="lung-measured-vc"
                    type="number"
                    inputMode="decimal"
                    step={volumeUnit === 'ml' ? '50' : '0.05'}
                    value={measuredVcInput}
                    onChange={e => setMeasuredVcInput(e.target.value)}
                    className="input-field pr-14 font-mono text-lg"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                    {volumeUnit === 'ml' ? 'mL' : 'L'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.measuredVcHint}
                </p>
              </div>

              {/* Optional Body Weight */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="lung-weight" className="label mb-0">
                    {ui.weightLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {weightInput && (
                      <button
                        type="button"
                        onClick={() => setWeightInput('')}
                        className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                      >
                        {ui.clearWeight}
                      </button>
                    )}
                    <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                      {(['kg', 'lb'] as const).map(u => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => handleWeightUnitSwitch(u)}
                          className={`px-2 py-0.5 font-mono transition-colors ${
                            weightUnit === u
                              ? 'bg-brand-500 text-white'
                              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="lung-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={weightInput}
                    onChange={e => setWeightInput(e.target.value)}
                    placeholder={ui.weightPlaceholder}
                    className="input-field pr-12 font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                    {weightUnit}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.weightHint}
                </p>
              </div>
            </section>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7 space-y-6">
            {error ? (
              <div className="card p-5 border-red-200 dark:border-red-800 bg-red-50/80 dark:bg-red-950/30 flex items-center gap-3 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{ui.errors[error]}</span>
              </div>
            ) : data ? (
              <>
                {/* Main Assessment Card */}
                <section className="card p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Gauge className="w-5 h-5 text-brand-500" />
                      <h2 className="text-base font-semibold">
                        {ui.primaryTitle}
                      </h2>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${GRADE_STYLES[data.grade].badge}`}
                    >
                      {ui.gradeLabels[data.grade]}
                    </span>
                  </div>

                  {/* Hero Percentage + 3 Key Metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/60 dark:bg-brand-950/25 p-4">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {ui.pctPredictedLabel}
                      </div>
                      <div
                        className={`mt-1.5 text-3xl font-bold font-mono ${GRADE_STYLES[data.grade].text}`}
                      >
                        {data.percentOfPredicted.toFixed(1)}%
                      </div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {data.deltaMl > 0
                          ? `${ui.abovePredicted} (+${data.deltaMl} mL)`
                          : data.deltaMl < 0
                            ? `${ui.belowPredicted} (${data.deltaMl} mL)`
                            : ui.atPredicted}
                      </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {ui.measuredCardLabel}
                      </div>
                      <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {data.measuredVcMl.toLocaleString()} mL
                      </div>
                      <div className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                        {data.measuredVcL.toFixed(2)} L
                      </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                      <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        {ui.predictedCardLabel}
                      </div>
                      <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {data.predictedVcMl.toLocaleString()} mL
                      </div>
                      <div className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                        {data.predictedVcL.toFixed(2)} L
                      </div>
                    </div>
                  </div>

                  {/* Visual Scale Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{ui.spectrumTitle}</span>
                      <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                        {data.percentOfPredicted.toFixed(1)}%
                      </span>
                    </div>
                    <div className="relative pt-2.5 pb-4">
                      <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                        {SPECTRUM_SEGMENTS.map(seg => (
                          <div
                            key={seg.grade}
                            style={{ width: `${seg.pct}%` }}
                            className={GRADE_STYLES[seg.grade].barColor}
                            title={seg.label}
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

                  <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3.5 py-2.5 border border-gray-200/80 dark:border-gray-700/60">
                    {ui.gradeNotes[data.grade]}
                  </p>
                </section>

                {/* Vital Capacity / Weight Index Card */}
                <section className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Scale className="w-5 h-5 text-brand-500" />
                      <h2 className="text-base font-semibold">
                        {ui.vcWeightTitle}
                      </h2>
                    </div>
                    {data.vcWeightGrade && (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${VC_WEIGHT_BADGE_STYLES[data.vcWeightGrade]}`}
                      >
                        {ui.vcWeightGrades[data.vcWeightGrade]}
                      </span>
                    )}
                  </div>

                  {data.vcWeightIndex !== null && data.weightKg !== null ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-4 py-3">
                        <div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.vcWeightFormulaLabel} ({data.measuredVcMl} ÷{' '}
                            {data.weightKg})
                          </div>
                          <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                            {data.vcWeightIndex.toFixed(1)}{' '}
                            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                              {ui.vcWeightUnit}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                          {data.weightKg} kg ({data.weightLb} lb)
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        {ui.vcWeightRefNote(data.sex)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.vcWeightEmptyHint}
                    </p>
                  )}
                </section>

                {/* Age Trend Table */}
                <section className="card p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-brand-500" />
                    <h2 className="text-base font-semibold">
                      {ui.ageTrendTitle(data.sex, data.heightCm)}
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 text-left font-medium">
                            {ui.colAge}
                          </th>
                          <th className="py-2 px-3 text-right font-medium">
                            {ui.colPredictedVc}
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            {ui.colMeasuredPct}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {data.ageTrend.map(pt => {
                          const isNear = Math.abs(pt.age - data.age) < 5
                          return (
                            <tr
                              key={pt.age}
                              className={
                                isNear
                                  ? 'bg-brand-50/50 dark:bg-brand-950/20 font-medium'
                                  : ''
                              }
                            >
                              <td className="py-2 pr-3 font-mono text-gray-800 dark:text-gray-200">
                                {pt.age} {ui.yearsUnit}
                                {isNear && (
                                  <span className="ml-2 text-[11px] font-sans px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                    {ui.currentAgeTag}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                                {pt.predictedVcMl.toLocaleString()} mL (
                                {pt.predictedVcL.toFixed(2)} L)
                              </td>
                              <td className="py-2 pl-3 text-right font-mono text-gray-700 dark:text-gray-300">
                                {pt.percentWithMeasured.toFixed(1)}%
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            ) : null}

            {/* Grade Reference Table */}
            <section className="card p-5 space-y-3">
              <h2 className="text-base font-semibold">{ui.gradeTableTitle}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">
                        {ui.colGrade}
                      </th>
                      <th className="py-2 px-3 text-left font-medium">
                        {ui.colPctRange}
                      </th>
                      <th className="py-2 pl-3 text-left font-medium">
                        {ui.colNote}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {LUNG_CAPACITY_GRADE_TABLE.map(row => {
                      const active = data?.grade === row.grade
                      return (
                        <tr
                          key={row.grade}
                          className={
                            active
                              ? 'bg-brand-50/50 dark:bg-brand-950/20'
                              : ''
                          }
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${GRADE_STYLES[row.grade].badge}`}
                            >
                              {ui.gradeShortLabels[row.grade]}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            {row.rangeLabel}
                          </td>
                          <td className="py-2.5 pl-3 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                            {ui.gradeNotes[row.grade]}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Related Tools */}
            <section className="card p-5 space-y-3">
              <h2 className="text-base font-semibold">{ui.relatedTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  to="/misc/vo2-max-calculator"
                  className="group rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 hover:border-brand-400 transition-colors flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {ui.vo2LinkTitle}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.vo2LinkDesc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 flex-shrink-0 mt-0.5" />
                </Link>
                <Link
                  to="/misc/bmi-calculator"
                  className="group rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 hover:border-brand-400 transition-colors flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {ui.bmiLinkTitle}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.bmiLinkDesc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 flex-shrink-0 mt-0.5" />
                </Link>
              </div>
            </section>

            {/* Formula & Caveats */}
            <section className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold">{ui.formulaTitle}</h2>
              </div>
              <div className="space-y-2.5">
                {ui.formulaItems.map(item => (
                  <div
                    key={item.title}
                    className="rounded-lg bg-gray-50 dark:bg-gray-800/40 border border-gray-200/70 dark:border-gray-800 p-3"
                  >
                    <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
