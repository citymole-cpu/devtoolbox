import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CHINA_BMI_THRESHOLDS,
  HEALTHY_BMI_MAX_CHINA,
  HEALTHY_BMI_MAX_WHO,
  HEALTHY_BMI_MIN,
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  REFERENCE_IDEAL_BMI,
  WHO_BMI_THRESHOLDS,
  convertHeightValue,
  convertWeightValue,
  parseAndCalculateBmi,
  type BmiCategory,
  type BmiErrorCode,
  type BmiReferenceGender,
  type BmiStandardId,
  type BmiUnitSystem,
  type BmiWhoSubClass,
} from '../../lib/bmiCalculator'
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Info,
  RotateCcw,
  Ruler,
  Scale,
  Target,
  User,
} from 'lucide-react'

interface BmiPreset {
  id: 'standard' | 'lean' | 'overweight' | 'imperial_sample'
  unit: BmiUnitSystem
  height: number
  weight: number
}

const BMI_PRESETS: readonly BmiPreset[] = [
  { id: 'standard', unit: 'metric', height: 175, weight: 68 },
  { id: 'lean', unit: 'metric', height: 165, weight: 48 },
  { id: 'overweight', unit: 'metric', height: 172, weight: 78 },
  { id: 'imperial_sample', unit: 'imperial', height: 69, weight: 160 },
] as const

const DEFAULT_PRESET = BMI_PRESETS[0]

const GAUGE_MIN_BMI = 12
const GAUGE_MAX_BMI = 40

const CATEGORY_STYLE: Record<
  BmiCategory,
  {
    text: string
    bg: string
    border: string
    bar: string
    hex: string
  }
> = {
  underweight: {
    text: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    hex: '#0ea5e9',
  },
  normal: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  overweight: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  obese: {
    text: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    hex: '#f43f5e',
  },
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function bmiToPercent(bmi: number): number {
  const clamped = clamp(bmi, GAUGE_MIN_BMI, GAUGE_MAX_BMI)
  return ((clamped - GAUGE_MIN_BMI) / (GAUGE_MAX_BMI - GAUGE_MIN_BMI)) * 100
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  }
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startBmi: number,
  endBmi: number
): string {
  const startPct = bmiToPercent(startBmi) / 100
  const endPct = bmiToPercent(endBmi) / 100
  // Map 0..1 to 180deg (left) .. 0deg (right)
  const startAngle = 180 - startPct * 180
  const endAngle = 180 - endPct * 180
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArcFlag = startAngle - endAngle > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

function formatFeetInches(inches: number): string {
  const totalRounded = Math.round(inches * 10) / 10
  const feet = Math.floor(totalRounded / 12)
  const remInches = (totalRounded - feet * 12).toFixed(1)
  return `${feet}'${remInches}"`
}

export default function BmiCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BmiUnitSystem>(DEFAULT_PRESET.unit)
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.height))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PRESET.weight))
  const [ageInput, setAgeInput] = useState<string>('')
  const [gender, setGender] = useState<BmiReferenceGender>('unspecified')
  const [gaugeStandard, setGaugeStandard] = useState<BmiStandardId>('china')

  const result = useMemo(
    () =>
      parseAndCalculateBmi({
        unit,
        height: heightInput,
        weight: weightInput,
        age: ageInput,
        gender,
      }),
    [unit, heightInput, weightInput, ageInput, gender]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          standard: '175 cm / 68 kg',
          lean: '165 cm / 48 kg',
          overweight: '172 cm / 78 kg',
          imperial_sample: '69 in / 160 lb',
        } as Record<BmiPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Summary',
        inputTitle: 'Body Measurements',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        heightLabel: 'Height',
        weightLabel: 'Weight',
        heightUnitMetric: 'cm',
        weightUnitMetric: 'kg',
        heightUnitImperial: 'in',
        weightUnitImperial: 'lb',
        refSectionTitle: 'Optional Reference Info',
        refBadge: 'Display only · Does not affect BMI',
        ageLabel: 'Age (optional)',
        agePlaceholder: 'e.g. 28',
        ageUnit: 'yrs',
        genderLabel: 'Gender (optional)',
        genderOptions: {
          unspecified: 'Not set',
          male: 'Male',
          female: 'Female',
        } as Record<BmiReferenceGender, string>,
        minorNote:
          'WHO and China adult BMI cutoffs apply to adults aged 18+. For children and teens under 18, please use age-and-sex percentile growth charts.',
        minorLink: 'Open Child Growth Assessment →',
        bmiScoreTitle: 'Body Mass Index (BMI)',
        gaugeStandardLabel: 'Gauge Standard',
        chinaShort: 'China (WS/T 428)',
        whoShort: 'WHO',
        formulaLabel: 'Formula',
        formulaTextMetric: 'BMI = Weight (kg) ÷ Height (m)²',
        formulaTextImperial: 'BMI = Weight (kg) ÷ Height (m)² (≈ 703 × lb ÷ in²)',
        categories: {
          underweight: 'Underweight',
          normal: 'Normal',
          overweight: 'Overweight',
          obese: 'Obese',
        } as Record<BmiCategory, string>,
        whoSubClasses: {
          none: '',
          obese_class_1: 'Class I (30.0–34.9)',
          obese_class_2: 'Class II (35.0–39.9)',
          obese_class_3: 'Class III (≥ 40.0)',
        } as Record<BmiWhoSubClass, string>,
        dualStandardTitle: 'Dual Standard Classification & Thresholds',
        chinaStandardTitle: 'China Adult Standard (WS/T 428-2013)',
        whoStandardTitle: 'WHO International Standard',
        chinaThresholdNote:
          'China uses tighter cutoffs (24.0 / 28.0) because Asian populations tend to have higher body fat percentage and metabolic risk at the same BMI.',
        whoThresholdNote:
          'WHO global adult standard uses 18.5 / 25.0 / 30.0 as international cutoffs (with Obesity Class I/II/III at 30 / 35 / 40).',
        healthyRangeTitle: 'Healthy Weight Range & Gap Analysis',
        healthyChinaLabel: `Healthy Weight Range (BMI ${HEALTHY_BMI_MIN}–${HEALTHY_BMI_MAX_CHINA})`,
        healthyWhoLabel: `WHO Reference Range (BMI ${HEALTHY_BMI_MIN}–${HEALTHY_BMI_MAX_WHO})`,
        idealWeightLabel: `Midpoint Reference (BMI ${REFERENCE_IDEAL_BMI})`,
        deltaStatusTitle: 'Distance to Healthy Range',
        deltaWithin: 'Within healthy weight range (BMI 18.5–24.0)',
        deltaBelow: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
          curUnit === 'metric'
            ? `Gain at least +${kg} kg (+${lb} lb) to reach BMI 18.5`
            : `Gain at least +${lb} lb (+${kg} kg) to reach BMI 18.5`,
        deltaAbove: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
          curUnit === 'metric'
            ? `Lose at least ${kg} kg (${lb} lb) to return below BMI 24.0`
            : `Lose at least ${lb} lb (${kg} kg) to return below BMI 24.0`,
        adviceTitle: 'Health Advice',
        adviceByCategory: {
          underweight:
            'Your BMI is below 18.5. Consider balanced nutrition with adequate protein, healthy fats, and resistance training to build lean mass. Consult a clinician if weight loss was unintended.',
          normal:
            'Your BMI falls in the healthy normal range. Maintain a balanced diet, regular aerobic + strength exercise (150+ min/week), and consistent sleep.',
          overweight:
            'Your BMI is in the overweight range. Moderate calorie control (e.g., 300–500 kcal/day deficit), higher protein/fiber intake, and regular exercise can help steadily reduce body fat.',
          obese:
            'Your BMI is in the obese range, which is associated with higher cardiometabolic risk. Consider structured nutrition and exercise habits and consult a healthcare provider for personalized guidance.',
        } as Record<BmiCategory, string>,
        relatedToolsLabel: 'Related Health Tools',
        calorieToolLink: 'Daily Calorie & TDEE Calculator →',
        weightLossToolLink: 'Weight Loss Plan Calculator →',
        disclaimerText:
          'Note: BMI does not distinguish between muscle mass and body fat (athletes may have higher BMI with low body fat), nor does it reflect waist fat distribution. For medical assessment, consult a physician.',
        errors: {
          invalid_unit: 'Invalid unit system selected.',
          invalid_height:
            unit === 'metric'
              ? `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Please enter a valid height between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
          invalid_weight:
            unit === 'metric'
              ? `Please enter a valid weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Please enter a valid weight between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
          invalid_age: `Please leave age blank or enter a value between ${MIN_AGE} and ${MAX_AGE}.`,
          invalid_gender: 'Invalid reference gender selection.',
        } as Record<BmiErrorCode, string>,
        reportHeader: 'BMI Calculation Summary',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック入力',
        presetNames: {
          standard: '175 cm / 68 kg',
          lean: '165 cm / 48 kg',
          overweight: '172 cm / 78 kg',
          imperial_sample: '69 in / 160 lb',
        } as Record<BmiPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        inputTitle: '身長・体重の入力',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤード・ポンド法 (in / lb)',
        heightLabel: '身長',
        weightLabel: '体重',
        heightUnitMetric: 'cm',
        weightUnitMetric: 'kg',
        heightUnitImperial: 'in',
        weightUnitImperial: 'lb',
        refSectionTitle: '参考情報（任意）',
        refBadge: '表示参考用 · BMI 判定には影響しません',
        ageLabel: '年齢（任意）',
        agePlaceholder: '例: 28',
        ageUnit: '歳',
        genderLabel: '性別（任意）',
        genderOptions: {
          unspecified: '未設定',
          male: '男性',
          female: '女性',
        } as Record<BmiReferenceGender, string>,
        minorNote:
          'WHO および中国成人 BMI 基準は 18 歳以上を対象としています。18 歳未満のお子様は年齢・性別別のパーセンタイル評価をご利用ください。',
        minorLink: '小児発育評価ツールを開く →',
        bmiScoreTitle: 'BMI 指数（体格指数）',
        gaugeStandardLabel: 'メーター基準',
        chinaShort: '中国基準 (WS/T 428)',
        whoShort: 'WHO 基準',
        formulaLabel: '計算式',
        formulaTextMetric: 'BMI = 体重 (kg) ÷ 身長 (m)²',
        formulaTextImperial: 'BMI = 体重 (kg) ÷ 身長 (m)²（≒ 703 × lb ÷ in²）',
        categories: {
          underweight: '低体重（やせ）',
          normal: '普通体重（正常）',
          overweight: '過体重（肥満予備軍）',
          obese: '肥満',
        } as Record<BmiCategory, string>,
        whoSubClasses: {
          none: '',
          obese_class_1: '肥満1度 (30.0–34.9)',
          obese_class_2: '肥満2度 (35.0–39.9)',
          obese_class_3: '肥満3度 (≥ 40.0)',
        } as Record<BmiWhoSubClass, string>,
        dualStandardTitle: 'WHO・中国基準の判定比較と境界値',
        chinaStandardTitle: '中国成人基準 (WS/T 428-2013)',
        whoStandardTitle: 'WHO 国際基準',
        chinaThresholdNote:
          '中国基準はアジア人の体脂肪率と代謝リスク特性を踏まえ、24.0（過体重）・28.0（肥満）と厳格な境界値を採用しています。',
        whoThresholdNote:
          'WHO 国際基準は 18.5 / 25.0 / 30.0 を境界値とし、30 以上を肥満（1度 30–34.9 / 2度 35–39.9 / 3度 ≥40）に分類します。',
        healthyRangeTitle: '適正体重範囲と目標との差',
        healthyChinaLabel: `適正体重範囲（BMI ${HEALTHY_BMI_MIN}〜${HEALTHY_BMI_MAX_CHINA}）`,
        healthyWhoLabel: `WHO 参考範囲（BMI ${HEALTHY_BMI_MIN}〜${HEALTHY_BMI_MAX_WHO}）`,
        idealWeightLabel: `中央参考値（BMI ${REFERENCE_IDEAL_BMI}）`,
        deltaStatusTitle: '適正範囲までの差',
        deltaWithin: '適正体重範囲内（BMI 18.5〜24.0）に収まっています',
        deltaBelow: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
          curUnit === 'metric'
            ? `BMI 18.5 に達するにはあと +${kg} kg（+${lb} lb）の増量が必要です`
            : `BMI 18.5 に達するにはあと +${lb} lb（+${kg} kg）の増量が必要です`,
        deltaAbove: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
          curUnit === 'metric'
            ? `BMI 24.0 未満に戻すには ${kg} kg（${lb} lb）の減量が目安です`
            : `BMI 24.0 未満に戻すには ${lb} lb（${kg} kg）の減量が目安です`,
        adviceTitle: '健康アドバイス',
        adviceByCategory: {
          underweight:
            'BMI が 18.5 未満の低体重域です。十分なたんぱく質と良質な脂質・糖質を摂り、筋力トレーニングを組み合わせた健康的な増量をおすすめします。意図しない体重減少がある場合は医療機関へご相談ください。',
          normal:
            'BMI は適正な範囲内です。バランスの良い食事、有酸素運動と筋トレの継続（週150分以上）、十分な睡眠で健康的な体型を維持しましょう。',
          overweight:
            'BMI が過体重域に入っています。極端な食事制限は避け、1日 300〜500 kcal 程度の緩やかなカロリー管理と有酸素運動・筋トレの習慣化をおすすめします。',
          obese:
            'BMI が肥満域にあり、生活習慣病リスクが高まりやすい状態です。段階的な食事改善と運動習慣の導入に加え、医師や管理栄養士への相談もご検討ください。',
        } as Record<BmiCategory, string>,
        relatedToolsLabel: '関連する健康計算ツール',
        calorieToolLink: '1日の必要カロリー計算機 →',
        weightLossToolLink: '減量計画計算機 →',
        disclaimerText:
          'ご注意：BMI は筋肉量と体脂肪を区別しないため、筋肉質な方では高めに出る場合があります。また内臓脂肪やウエスト周囲径も重要な指標です。医療判断は医師にご相談ください。',
        errors: {
          invalid_unit: '無効な単位系が選択されています。',
          invalid_height:
            unit === 'metric'
              ? `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
          invalid_weight:
            unit === 'metric'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
          invalid_age: `年齢は空欄にするか ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
          invalid_gender: '無効な性別が選択されています。',
        } as Record<BmiErrorCode, string>,
        reportHeader: 'BMI 身体質量指数計算結果',
      }
    }

    return {
      presetsLabel: '快捷示例',
      presetNames: {
        standard: '175 cm / 68 kg',
        lean: '165 cm / 48 kg',
        overweight: '172 cm / 78 kg',
        imperial_sample: '69 in / 160 lb',
      } as Record<BmiPreset['id'], string>,
      resetBtn: '恢复默认',
      copySummary: '复制结果摘要',
      inputTitle: '身高体重参数',
      unitLabel: '单位制',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      heightLabel: '身高',
      weightLabel: '体重',
      heightUnitMetric: 'cm',
      weightUnitMetric: 'kg',
      heightUnitImperial: 'in',
      weightUnitImperial: 'lb',
      refSectionTitle: '参考信息（选填）',
      refBadge: '仅作展示参考 · 不影响 BMI 分级',
      ageLabel: '年龄（选填）',
      agePlaceholder: '例如 28',
      ageUnit: '岁',
      genderLabel: '性别（选填）',
      genderOptions: {
        unspecified: '不限',
        male: '男',
        female: '女',
      } as Record<BmiReferenceGender, string>,
      minorNote:
        '提示：WHO 与中国成人 BMI 标准适用于 18 岁及以上成年人；未满 18 岁儿童青少年建议参考同龄同性别生长百分位曲线。',
      minorLink: '前往「孩子身高体重生长发育测评」 →',
      bmiScoreTitle: 'BMI 身体质量指数',
      gaugeStandardLabel: '仪表盘标尺',
      chinaShort: '中国标准 (WS/T 428)',
      whoShort: 'WHO 标准',
      formulaLabel: '计算公式',
      formulaTextMetric: 'BMI = 体重 (kg) ÷ 身高 (m)²',
      formulaTextImperial: 'BMI = 体重 (kg) ÷ 身高 (m)²（≈ 703 × 磅 lb ÷ 英寸 in²）',
      categories: {
        underweight: '偏瘦',
        normal: '正常',
        overweight: '超重',
        obese: '肥胖',
      } as Record<BmiCategory, string>,
      whoSubClasses: {
        none: '',
        obese_class_1: '肥胖 I 级 (30.0–34.9)',
        obese_class_2: '肥胖 II 级 (35.0–39.9)',
        obese_class_3: '肥胖 III 级 (≥ 40.0)',
      } as Record<BmiWhoSubClass, string>,
      dualStandardTitle: 'WHO 与中国标准双分级及临界值说明',
      chinaStandardTitle: '中国成人标准 (WS/T 428-2013)',
      whoStandardTitle: 'WHO 国际标准',
      chinaThresholdNote:
        '中国标准以 24.0（超重）和 28.0（肥胖）为临界值，更符合亚洲人群在相同 BMI 下体脂率相对偏高、代谢风险更早升高的特点。',
      whoThresholdNote:
        'WHO 国际标准以 18.5 / 25.0 / 30.0 为分界，BMI ≥ 30.0 为肥胖（含 I 级 30–34.9、II 级 35–39.9、III 级 ≥40）。',
      healthyRangeTitle: '健康体重范围与目标差值',
      healthyChinaLabel: `健康体重区间（BMI ${HEALTHY_BMI_MIN}–${HEALTHY_BMI_MAX_CHINA}）`,
      healthyWhoLabel: `WHO 参考区间（BMI ${HEALTHY_BMI_MIN}–${HEALTHY_BMI_MAX_WHO}）`,
      idealWeightLabel: `中间参考体重（BMI ${REFERENCE_IDEAL_BMI}）`,
      deltaStatusTitle: '距健康体重区间差值',
      deltaWithin: '当前体重已在健康体重区间（BMI 18.5–24.0）内',
      deltaBelow: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
        curUnit === 'metric'
          ? `距离健康体重下限（BMI 18.5）还需增重 +${kg} kg（+${lb} lb）`
          : `距离健康体重下限（BMI 18.5）还需增重 +${lb} lb（+${kg} kg）`,
      deltaAbove: (kg: number, lb: number, curUnit: BmiUnitSystem) =>
        curUnit === 'metric'
          ? `距离健康体重上限（BMI 24.0）需减重 ${kg} kg（${lb} lb）`
          : `距离健康体重上限（BMI 24.0）需减重 ${lb} lb（${kg} kg）`,
      adviceTitle: '健康建议',
      adviceByCategory: {
        underweight:
          '当前 BMI 低于 18.5，属于偏瘦区间。建议保证充足优质蛋白与复合碳水摄入，配合适量力量训练增加肌肉量；若近期体重不明原因明显下降，建议及时就医排查。',
        normal:
          '当前 BMI 处于正常健康区间。建议继续保持均衡饮食、每周 150 分钟以上中等强度有氧及抗阻训练，并维持规律作息。',
        overweight:
          '当前 BMI 处于超重区间。建议通过温和热量控制（如每日 300–500 kcal 缺口）、提高膳食纤维与蛋白质比例，并结合有氧与力量训练稳步减脂。',
        obese:
          '当前 BMI 已达肥胖标准，心血管与代谢负担相对更高。建议避免极端节食，在医生或营养师指导下制定循序渐进的饮食与运动计划。',
      } as Record<BmiCategory, string>,
      relatedToolsLabel: '关联健康工具',
      calorieToolLink: '前往「每日热量需求计算器」 →',
      weightLossToolLink: '前往「减重计划计算器」 →',
      disclaimerText:
        '参考声明：BMI 仅反映体重与身高的比例，无法区分肌肉与体脂（高肌肉量人群可能偏高），也不体现腰围和内脏脂肪分布，结果仅供健康参考，不能替代医疗诊断。',
      errors: {
        invalid_unit: '无效的单位制参数。',
        invalid_height:
          unit === 'metric'
            ? `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`
            : `请输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效身高。`,
        invalid_weight:
          unit === 'metric'
            ? `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重。`
            : `请输入 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间的有效体重。`,
        invalid_age: `年龄请留空或输入 ${MIN_AGE}–${MAX_AGE} 岁之间的有效整数。`,
        invalid_gender: '无效的参考性别选项。',
      } as Record<BmiErrorCode, string>,
      reportHeader: 'BMI 身体质量指数计算摘要',
    }
  }, [language, unit])

  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
  const heightStep = unit === 'metric' ? 0.5 : 0.5
  const heightUnitLabel =
    unit === 'metric' ? ui.heightUnitMetric : ui.heightUnitImperial

  const weightMin = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const weightMax = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightStep = unit === 'metric' ? 0.5 : 0.5
  const weightUnitLabel =
    unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial

  const handleUnitSwitch = (nextUnit: BmiUnitSystem) => {
    if (nextUnit === unit) return
    const parsedH = Number(heightInput.trim())
    const parsedW = Number(weightInput.trim())

    const convertedH = Number.isFinite(parsedH) && parsedH > 0
      ? convertHeightValue(parsedH, unit, nextUnit)
      : nextUnit === 'metric'
        ? 175
        : 68.9
    const convertedW = Number.isFinite(parsedW) && parsedW > 0
      ? convertWeightValue(parsedW, unit, nextUnit)
      : nextUnit === 'metric'
        ? 68
        : 149.9

    const clampedH = clamp(
      convertedH,
      nextUnit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN,
      nextUnit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
    )
    const clampedW = clamp(
      convertedW,
      nextUnit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB,
      nextUnit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
    )

    setUnit(nextUnit)
    setHeightInput(String(clampedH))
    setWeightInput(String(clampedW))
  }

  const applyPreset = (preset: BmiPreset) => {
    setUnit(preset.unit)
    setHeightInput(String(preset.height))
    setWeightInput(String(preset.weight))
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
    setAgeInput('')
    setGender('unspecified')
    setGaugeStandard('china')
  }

  const data = 'data' in result ? result.data : null
  const error = 'error' in result ? result.error : null

  const sliderHeightVal = clamp(
    Number.isFinite(Number(heightInput)) ? Number(heightInput) : heightMin,
    heightMin,
    heightMax
  )
  const sliderWeightVal = clamp(
    Number.isFinite(Number(weightInput)) ? Number(weightInput) : weightMin,
    weightMin,
    weightMax
  )

  const copySummaryText = useMemo(() => {
    if (!data) return ''
    const d = data
    const chinaCat = ui.categories[d.china.category]
    const whoCat = ui.categories[d.who.category]
    const whoSub =
      d.who.whoSubClass !== 'none' ? ` (${ui.whoSubClasses[d.who.whoSubClass]})` : ''
    const deltaText =
      d.deltaToChinaHealthy.status === 'within'
        ? ui.deltaWithin
        : d.deltaToChinaHealthy.status === 'below'
          ? ui.deltaBelow(
              d.deltaToChinaHealthy.diffKg,
              d.deltaToChinaHealthy.diffLb,
              d.unit
            )
          : ui.deltaAbove(
              d.deltaToChinaHealthy.diffKg,
              d.deltaToChinaHealthy.diffLb,
              d.unit
            )

    const lines = [
      ui.reportHeader,
      `${ui.heightLabel}: ${d.heightCm} cm (${d.heightIn} in) | ${ui.weightLabel}: ${d.weightKg} kg (${d.weightLb} lb)`,
      `BMI: ${d.bmi.toFixed(1)} (${d.bmi2.toFixed(2)})`,
      `${ui.chinaStandardTitle}: ${chinaCat}`,
      `${ui.whoStandardTitle}: ${whoCat}${whoSub}`,
      `${ui.healthyChinaLabel}: ${d.healthyRangeChina.minKg}–${d.healthyRangeChina.maxKg} kg (${d.healthyRangeChina.minLb}–${d.healthyRangeChina.maxLb} lb)`,
      deltaText,
    ]
    if (d.age !== null || d.gender !== 'unspecified') {
      const refParts: string[] = []
      if (d.gender !== 'unspecified') {
        refParts.push(`${ui.genderLabel}: ${ui.genderOptions[d.gender]}`)
      }
      if (d.age !== null) {
        refParts.push(`${ui.ageLabel}: ${d.age} ${ui.ageUnit}`)
      }
      lines.push(`${ui.refSectionTitle}: ${refParts.join(' | ')}`)
    }
    return lines.join('\n')
  }, [data, ui])

  // Active gauge classification & segments
  const activeClassification = data
    ? gaugeStandard === 'china'
      ? data.china
      : data.who
    : null
  const activeStyle = activeClassification
    ? CATEGORY_STYLE[activeClassification.category]
    : CATEGORY_STYLE.normal

  const activeOverweightMin =
    gaugeStandard === 'china'
      ? CHINA_BMI_THRESHOLDS.overweightMin
      : WHO_BMI_THRESHOLDS.overweightMin
  const activeObeseMin =
    gaugeStandard === 'china'
      ? CHINA_BMI_THRESHOLDS.obeseMin
      : WHO_BMI_THRESHOLDS.obeseMin

  const gaugeSegments = [
    { from: GAUGE_MIN_BMI, to: 18.5, color: '#0ea5e9', label: ui.categories.underweight },
    { from: 18.5, to: activeOverweightMin, color: '#10b981', label: ui.categories.normal },
    {
      from: activeOverweightMin,
      to: activeObeseMin,
      color: '#f59e0b',
      label: ui.categories.overweight,
    },
    { from: activeObeseMin, to: GAUGE_MAX_BMI, color: '#f43f5e', label: ui.categories.obese },
  ]

  const markerPct = data ? bmiToPercent(data.rawBmi) : 0
  const needleAngleDeg = 180 - (markerPct / 100) * 180
  const needleTip = polarToCartesian(150, 140, 88, needleAngleDeg)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {BMI_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
            <CopyButton
              text={copySummaryText}
              label={ui.copySummary}
              className="border border-gray-200 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.inputTitle}
                </h2>
              </div>
            </div>

            {/* Unit Toggle */}
            <div>
              <span className="label text-xs">{ui.unitLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  aria-pressed={unit === 'metric'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    unit === 'metric'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.metricBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('imperial')}
                  aria-pressed={unit === 'imperial'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    unit === 'imperial'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.imperialBtn}
                </button>
              </div>
            </div>

            {/* Height: Number + Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="bmi-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({heightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {heightMin}–{heightMax} {heightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="bmi-height"
                  type="number"
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_height'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.heightLabel} slider`}
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={sliderHeightVal}
                  onChange={e => setHeightInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric'
                    ? `≈ ${data.heightIn} in (${formatFeetInches(data.heightIn)})`
                    : `≈ ${data.heightCm} cm (${formatFeetInches(data.heightIn)})`}
                </p>
              )}
            </div>

            {/* Weight: Number + Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="bmi-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({weightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {weightMin}–{weightMax} {weightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="bmi-weight"
                  type="number"
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_weight'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.weightLabel} slider`}
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  value={sliderWeightVal}
                  onChange={e => setWeightInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric'
                    ? `≈ ${data.weightLb} lb`
                    : `≈ ${data.weightKg} kg`}
                </p>
              )}
            </div>

            {/* Optional Reference-Only Age & Gender */}
            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.refSectionTitle}
                  </span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                  {ui.refBadge}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bmi-age" className="label text-xs">
                    {ui.ageLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="bmi-age"
                      type="number"
                      min={MIN_AGE}
                      max={MAX_AGE}
                      step={1}
                      placeholder={ui.agePlaceholder}
                      value={ageInput}
                      onChange={e => setAgeInput(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        error === 'invalid_age'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.ageUnit}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="label text-xs">{ui.genderLabel}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['unspecified', 'male', 'female'] as const).map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setGender(opt)}
                        aria-pressed={gender === opt}
                        className={`py-2 px-2 rounded-lg text-xs font-medium border transition-colors ${
                          gender === opt
                            ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-gray-900 dark:border-gray-100'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {ui.genderOptions[opt]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {data?.isMinorReference && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  <p>{ui.minorNote}</p>
                  <Link
                    to="/misc/child-growth-assessment-calculator"
                    className="inline-block font-medium text-amber-700 dark:text-amber-200 underline hover:no-underline"
                  >
                    {ui.minorLink}
                  </Link>
                </div>
              )}
            </div>

            {/* Validation Error */}
            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-2 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </div>

          {/* Right Column: Large BMI + Gauge + Color Bar */}
          <div className="lg:col-span-7 card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.bmiScoreTitle}
                </h2>
              </div>

              {/* Gauge Standard Switch */}
              <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                <span className="text-[11px] text-gray-500 dark:text-gray-400 px-1.5 hidden sm:inline">
                  {ui.gaugeStandardLabel}:
                </span>
                <button
                  type="button"
                  onClick={() => setGaugeStandard('china')}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                    gaugeStandard === 'china'
                      ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.chinaShort}
                </button>
                <button
                  type="button"
                  onClick={() => setGaugeStandard('who')}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                    gaugeStandard === 'who'
                      ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.whoShort}
                </button>
              </div>
            </div>

            {data && activeClassification ? (
              <>
                {/* Large Score + Semi-Circular Gauge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="space-y-2.5">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`text-5xl sm:text-6xl font-black font-mono tracking-tight ${activeStyle.text}`}
                      >
                        {data.bmi.toFixed(1)}
                      </span>
                      <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                        ({data.bmi2.toFixed(2)})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${activeStyle.bg} ${activeStyle.text} ${activeStyle.border}`}
                      >
                        {ui.categories[activeClassification.category]}
                      </span>
                      {gaugeStandard === 'who' &&
                        data.who.whoSubClass !== 'none' && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.whoSubClasses[data.who.whoSubClass]}
                          </span>
                        )}
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 pt-1 space-y-0.5">
                      <div>
                        <span className="font-medium">{ui.formulaLabel}:</span>{' '}
                        <span className="font-mono">
                          {unit === 'metric'
                            ? ui.formulaTextMetric
                            : ui.formulaTextImperial}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-gray-400 dark:text-gray-500">
                        = {data.weightKg} ÷ ({data.heightM.toFixed(2)}²) ={' '}
                        {data.bmi2.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* SVG Semi-Circular Gauge */}
                  <div className="flex flex-col items-center">
                    <svg
                      viewBox="0 0 300 165"
                      className="w-full max-w-[280px] overflow-visible"
                      role="img"
                      aria-label={`BMI gauge ${data.bmi.toFixed(1)}`}
                    >
                      {gaugeSegments.map(seg => (
                        <path
                          key={seg.label}
                          d={describeArc(150, 140, 108, seg.from, seg.to)}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="20"
                          strokeLinecap="butt"
                          opacity="0.9"
                        />
                      ))}

                      {/* Threshold Ticks */}
                      {[18.5, activeOverweightMin, activeObeseMin].map(val => {
                        const pct = bmiToPercent(val) / 100
                        const ang = 180 - pct * 180
                        const inner = polarToCartesian(150, 140, 93, ang)
                        const outer = polarToCartesian(150, 140, 123, ang)
                        const labelPos = polarToCartesian(150, 140, 136, ang)
                        return (
                          <g key={val}>
                            <line
                              x1={inner.x}
                              y1={inner.y}
                              x2={outer.x}
                              y2={outer.y}
                              stroke="currentColor"
                              strokeWidth="2"
                              className="text-white dark:text-gray-900"
                            />
                            <text
                              x={labelPos.x}
                              y={labelPos.y}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono font-semibold"
                            >
                              {val}
                            </text>
                          </g>
                        )
                      })}

                      {/* Needle */}
                      <line
                        x1="150"
                        y1="140"
                        x2={needleTip.x}
                        y2={needleTip.y}
                        stroke={activeStyle.hex}
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="150"
                        cy="140"
                        r="8"
                        fill={activeStyle.hex}
                      />
                      <circle
                        cx="150"
                        cy="140"
                        r="3.5"
                        className="fill-white dark:fill-gray-900"
                      />

                      <text
                        x="38"
                        y="156"
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {GAUGE_MIN_BMI}
                      </text>
                      <text
                        x="262"
                        y="156"
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {GAUGE_MAX_BMI}+
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Horizontal Segmented Color Bar */}
                <div className="space-y-2 pt-2">
                  <div className="relative pt-5 pb-1">
                    {/* Floating Pointer */}
                    <div
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
                      style={{ left: `${markerPct}%` }}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-sm ${activeStyle.bar}`}
                      >
                        {data.bmi.toFixed(1)}
                      </span>
                      <span
                        className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                        style={{ borderTopColor: activeStyle.hex }}
                      />
                    </div>

                    {/* Multi-segment bar */}
                    <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                      {gaugeSegments.map(seg => {
                        const widthPct =
                          ((seg.to - seg.from) / (GAUGE_MAX_BMI - GAUGE_MIN_BMI)) * 100
                        return (
                          <div
                            key={seg.label}
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: seg.color,
                            }}
                            title={`${seg.label}: ${seg.from}–${seg.to}`}
                          />
                        )
                      })}
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {gaugeSegments.map((seg, idx) => {
                      const rangeText =
                        idx === 0
                          ? `< ${seg.to}`
                          : idx === gaugeSegments.length - 1
                            ? `≥ ${seg.from}`
                            : `${seg.from}–${seg.to}`
                      return (
                        <div
                          key={seg.label}
                          className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate font-medium">{seg.label}</span>
                          <span className="font-mono text-gray-400 dark:text-gray-500">
                            {rangeText}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                {error ? ui.errors[error] : ''}
              </div>
            )}
          </div>
        </div>

        {/* Dual Standard Classification & Healthy Range Row */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Dual Standard Card */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.dualStandardTitle}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* China Standard */}
                <div
                  className={`p-4 rounded-xl border space-y-2.5 ${CATEGORY_STYLE[data.china.category].bg} ${CATEGORY_STYLE[data.china.category].border}`}
                >
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.chinaStandardTitle}
                  </div>
                  <div
                    className={`text-xl font-bold ${CATEGORY_STYLE[data.china.category].text}`}
                  >
                    {ui.categories[data.china.category]}
                  </div>
                  <div className="text-[11px] font-mono text-gray-600 dark:text-gray-400 space-y-0.5 pt-1 border-t border-black/5 dark:border-white/10">
                    <div>
                      • {ui.categories.underweight}: &lt; {CHINA_BMI_THRESHOLDS.normalMin}
                    </div>
                    <div>
                      • {ui.categories.normal}: {CHINA_BMI_THRESHOLDS.normalMin} –{' '}
                      23.9
                    </div>
                    <div>
                      • {ui.categories.overweight}: {CHINA_BMI_THRESHOLDS.overweightMin.toFixed(1)} –{' '}
                      27.9
                    </div>
                    <div>
                      • {ui.categories.obese}: ≥ {CHINA_BMI_THRESHOLDS.obeseMin.toFixed(1)}
                    </div>
                  </div>
                </div>

                {/* WHO Standard */}
                <div
                  className={`p-4 rounded-xl border space-y-2.5 ${CATEGORY_STYLE[data.who.category].bg} ${CATEGORY_STYLE[data.who.category].border}`}
                >
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.whoStandardTitle}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span
                      className={`text-xl font-bold ${CATEGORY_STYLE[data.who.category].text}`}
                    >
                      {ui.categories[data.who.category]}
                    </span>
                    {data.who.whoSubClass !== 'none' && (
                      <span className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                        {ui.whoSubClasses[data.who.whoSubClass]}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-gray-600 dark:text-gray-400 space-y-0.5 pt-1 border-t border-black/5 dark:border-white/10">
                    <div>
                      • {ui.categories.underweight}: &lt; {WHO_BMI_THRESHOLDS.normalMin}
                    </div>
                    <div>
                      • {ui.categories.normal}: {WHO_BMI_THRESHOLDS.normalMin} –{' '}
                      24.9
                    </div>
                    <div>
                      • {ui.categories.overweight}: {WHO_BMI_THRESHOLDS.overweightMin.toFixed(1)} –{' '}
                      29.9
                    </div>
                    <div>
                      • {ui.categories.obese}: ≥ {WHO_BMI_THRESHOLDS.obeseMin.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-600 dark:text-gray-400 space-y-1">
                <p>{ui.chinaThresholdNote}</p>
                <p>{ui.whoThresholdNote}</p>
              </div>
            </div>

            {/* Healthy Weight Range & Recommendations */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.healthyRangeTitle}
                </h2>
              </div>

              {/* Range Summary Boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
                  <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {ui.healthyChinaLabel}
                  </div>
                  <div className="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-200">
                    {unit === 'metric'
                      ? `${data.healthyRangeChina.minKg} – ${data.healthyRangeChina.maxKg} kg`
                      : `${data.healthyRangeChina.minLb} – ${data.healthyRangeChina.maxLb} lb`}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700/80 dark:text-emerald-300/80">
                    {unit === 'metric'
                      ? `${data.healthyRangeChina.minLb} – ${data.healthyRangeChina.maxLb} lb`
                      : `${data.healthyRangeChina.minKg} – ${data.healthyRangeChina.maxKg} kg`}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1.5">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.idealWeightLabel}
                  </div>
                  <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {unit === 'metric'
                      ? `${data.idealWeightKg} kg`
                      : `${data.idealWeightLb} lb`}
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                    {ui.healthyWhoLabel}:{' '}
                    {unit === 'metric'
                      ? `${data.healthyRangeWho.minKg}–${data.healthyRangeWho.maxKg} kg`
                      : `${data.healthyRangeWho.minLb}–${data.healthyRangeWho.maxLb} lb`}
                  </div>
                </div>
              </div>

              {/* Delta Banner */}
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-sm ${
                  data.deltaToChinaHealthy.status === 'within'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                {data.deltaToChinaHealthy.status === 'within' ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                )}
                <div>
                  <div className="text-xs font-semibold opacity-80">
                    {ui.deltaStatusTitle}
                  </div>
                  <div className="font-medium mt-0.5">
                    {data.deltaToChinaHealthy.status === 'within'
                      ? ui.deltaWithin
                      : data.deltaToChinaHealthy.status === 'below'
                        ? ui.deltaBelow(
                            data.deltaToChinaHealthy.diffKg,
                            data.deltaToChinaHealthy.diffLb,
                            unit
                          )
                        : ui.deltaAbove(
                            data.deltaToChinaHealthy.diffKg,
                            data.deltaToChinaHealthy.diffLb,
                            unit
                          )}
                  </div>
                </div>
              </div>

              {/* Health Advice */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1.5">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ui.adviceTitle}
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {ui.adviceByCategory[data.china.category]}
                </p>
              </div>

              {/* Related Tools & Disclaimer */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                    {ui.relatedToolsLabel}:
                  </span>
                  <Link
                    to="/misc/daily-calorie-calculator"
                    className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                  >
                    {ui.calorieToolLink}
                  </Link>
                  <Link
                    to="/misc/weight-loss-plan-calculator"
                    className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                  >
                    {ui.weightLossToolLink}
                  </Link>
                </div>
                <p className="text-[11px] leading-relaxed text-gray-400 dark:text-gray-500">
                  {ui.disclaimerText}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
