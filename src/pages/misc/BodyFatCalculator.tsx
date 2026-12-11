import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BODY_FAT_THRESHOLDS,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_HIP_CM,
  MAX_HIP_IN,
  MAX_NECK_CM,
  MAX_NECK_IN,
  MAX_WAIST_CM,
  MAX_WAIST_IN,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_HIP_CM,
  MIN_HIP_IN,
  MIN_NECK_CM,
  MIN_NECK_IN,
  MIN_WAIST_CM,
  MIN_WAIST_IN,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  convertCircumferenceValue,
  convertHeightValue,
  convertWeightValue,
  parseAndCalculateBodyFat,
  type BmiComparisonInsight,
  type BodyFatCategory,
  type BodyFatErrorCode,
  type BodyFatGender,
  type BodyFatUnitSystem,
} from '../../lib/bodyFatCalculator'
import type { BmiCategory } from '../../lib/bmiCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Info,
  RotateCcw,
  Ruler,
  Scale,
  Target,
} from 'lucide-react'

interface BodyFatPreset {
  id: 'male_standard' | 'male_athlete' | 'female_standard' | 'imperial_male'
  unit: BodyFatUnitSystem
  gender: BodyFatGender
  height: number
  weight: number
  neck: number
  waist: number
  hip: number
}

const PRESETS: readonly BodyFatPreset[] = [
  {
    id: 'male_standard',
    unit: 'metric',
    gender: 'male',
    height: 175,
    weight: 72,
    neck: 38,
    waist: 84,
    hip: 96,
  },
  {
    id: 'male_athlete',
    unit: 'metric',
    gender: 'male',
    height: 178,
    weight: 75,
    neck: 39,
    waist: 76,
    hip: 95,
  },
  {
    id: 'female_standard',
    unit: 'metric',
    gender: 'female',
    height: 164,
    weight: 56,
    neck: 32,
    waist: 69,
    hip: 94,
  },
  {
    id: 'imperial_male',
    unit: 'imperial',
    gender: 'male',
    height: 69,
    weight: 165,
    neck: 15,
    waist: 33,
    hip: 38,
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const GAUGE_MIN_BF = 2
const GAUGE_MAX_BF = 45

const CATEGORY_STYLE: Record<
  BodyFatCategory,
  {
    text: string
    bg: string
    border: string
    bar: string
    hex: string
  }
> = {
  essential: {
    text: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    hex: '#0ea5e9',
  },
  athletes: {
    text: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    border: 'border-teal-200 dark:border-teal-800',
    bar: 'bg-teal-500',
    hex: '#14b8a6',
  },
  fitness: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  acceptable: {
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

const ORDERED_CATEGORIES: readonly BodyFatCategory[] = [
  'essential',
  'athletes',
  'fitness',
  'acceptable',
  'obese',
]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function bfToPercent(bf: number): number {
  const clamped = clamp(bf, GAUGE_MIN_BF, GAUGE_MAX_BF)
  return ((clamped - GAUGE_MIN_BF) / (GAUGE_MAX_BF - GAUGE_MIN_BF)) * 100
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
  startBf: number,
  endBf: number
): string {
  const startPct = bfToPercent(startBf) / 100
  const endPct = bfToPercent(endBf) / 100
  const startAngle = 180 - startPct * 180
  const endAngle = 180 - endPct * 180
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArcFlag = startAngle - endAngle > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

interface MeasurementFieldConfig {
  id: string
  label: string
  unitLabel: string
  min: number
  max: number
  step: number
  value: string
  onChange: (val: string) => void
  hasError: boolean
  hint?: string
}

export default function BodyFatCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BodyFatUnitSystem>(DEFAULT_PRESET.unit)
  const [gender, setGender] = useState<BodyFatGender>(DEFAULT_PRESET.gender)
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.height))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PRESET.weight))
  const [neckInput, setNeckInput] = useState<string>(String(DEFAULT_PRESET.neck))
  const [waistInput, setWaistInput] = useState<string>(String(DEFAULT_PRESET.waist))
  const [hipInput, setHipInput] = useState<string>(String(DEFAULT_PRESET.hip))

  const result = useMemo(
    () =>
      parseAndCalculateBodyFat({
        unit,
        gender,
        height: heightInput,
        weight: weightInput,
        neck: neckInput,
        waist: waistInput,
        hip: hipInput,
      }),
    [unit, gender, heightInput, weightInput, neckInput, waistInput, hipInput]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          male_standard: 'Male 175 cm / 72 kg',
          male_athlete: 'Male Athlete (75 kg)',
          female_standard: 'Female 164 cm / 56 kg',
          imperial_male: 'Imperial (69 in / 165 lb)',
        } as Record<BodyFatPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Summary',
        inputTitle: 'Body Measurements',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        genderLabel: 'Gender (Required for Formula & Thresholds)',
        maleBtn: 'Male',
        femaleBtn: 'Female',
        heightLabel: 'Height',
        weightLabel: 'Weight',
        neckLabel: 'Neck Circumference',
        waistLabel: 'Waist Circumference',
        hipLabel: 'Hip Circumference (Female)',
        lengthUnitMetric: 'cm',
        weightUnitMetric: 'kg',
        lengthUnitImperial: 'in',
        weightUnitImperial: 'lb',
        measureGuideTitle: 'Measurement Tips',
        measureGuideText:
          gender === 'male'
            ? 'Neck: measure just below the larynx (Adam’s apple). Waist: measure horizontally at navel level while relaxed (do not suck in).'
            : 'Neck: measure below the larynx. Waist: measure at the narrowest point above the navel. Hip: measure horizontally at the widest part of the buttocks.',
        scoreTitle: 'US Navy Body Fat Percentage',
        formulaLabel: 'Formula (US Navy)',
        formulaMaleText: 'Male: uses Height & (Waist − Neck)',
        formulaFemaleText: 'Female: uses Height & (Waist + Hip − Neck)',
        belowEssentialWarn:
          'Warning: Estimated body fat is below the essential minimum (2% men / 10% women). Extremely low body fat can disrupt hormone and organ function.',
        categories: {
          essential: 'Essential Fat',
          athletes: 'Athletes',
          fitness: 'Fitness',
          acceptable: 'Acceptable',
          obese: 'Obese',
        } as Record<BodyFatCategory, string>,
        compositionTitle: 'Body Composition & BMI Comparison',
        leanMassLabel: 'Lean Body Mass',
        fatMassLabel: 'Body Fat Mass',
        leanShareLabel: 'Lean Mass Share',
        fatShareLabel: 'Fat Mass Share',
        bmiCardLabel: 'BMI Reference (China / WHO)',
        whtrLabel: 'Waist-to-Height Ratio',
        whtrHealthy: '< 0.50 (Healthy)',
        whtrElevated: '≥ 0.50 (Elevated central fat)',
        bmiCategories: {
          underweight: 'Underweight',
          normal: 'Normal',
          overweight: 'Overweight',
          obese: 'Obese',
        } as Record<BmiCategory, string>,
        bmiInsights: {
          muscular_high_bmi:
            'Your BMI is elevated while your body fat is in a lean/fit range — a classic sign of higher muscle mass where BMI alone can overestimate fatness.',
          hidden_fat_normal_bmi:
            'Your BMI appears normal/low, yet your body fat percentage is in the obese range ("skinny fat"). Strength training and higher protein intake can improve body composition.',
          both_elevated:
            'Both BMI and body fat indicate excess fat stores. A moderate calorie deficit paired with resistance + aerobic training is recommended.',
          both_low:
            'Both BMI and body fat are very low. Ensure adequate caloric and nutrient intake to protect lean tissue and metabolic health.',
          aligned_healthy:
            'Your body fat percentage and BMI tell a consistent story within a moderate/healthy range.',
        } as Record<BmiComparisonInsight, string>,
        fitnessTargetLabel: 'Target Weight for Fitness Body Fat',
        fitnessTargetSub: (minPct: number, maxPct: number) =>
          `Assuming current lean mass preserved (${minPct}–${maxPct}% body fat)`,
        classificationTitle: 'ACE Body Fat Categories & Advice',
        tableHeaders: {
          tier: 'Category',
          range: 'Body Fat Range',
          status: 'Status',
        },
        currentBadge: 'Current',
        adviceTitle: 'Health Advice',
        adviceByCategory: {
          essential:
            'Body fat is in the essential fat zone. Maintain adequate energy intake and avoid prolonged severe calorie deficits to protect hormonal and immune health.',
          athletes:
            'Athletic body fat level with strong muscle definition. Focus on recovery, sleep, and sufficient protein/carbohydrates to sustain performance.',
          fitness:
            'Ideal fitness range balancing cardiovascular health, energy, and lean definition. Maintain regular resistance + cardio training and balanced nutrition.',
          acceptable:
            'Acceptable general-population range. If aiming for leaner composition, combine 2–3 weekly strength sessions, daily steps, and mild calorie awareness.',
          obese:
            'Body fat is in the obese range, increasing metabolic and cardiovascular risk. Prioritize sustainable nutrition (300–500 kcal/day modest deficit), higher protein/fiber, and steady activity.',
        } as Record<BodyFatCategory, string>,
        relatedToolsLabel: 'Related Health Tools',
        bmiToolLink: 'BMI Calculator →',
        calorieToolLink: 'Daily Calorie & TDEE →',
        weightLossToolLink: 'Weight Loss Plan →',
        disclaimerText:
          'Disclaimer: The US Navy circumference method estimates body fat within roughly ±3–4% compared to DEXA scans. For clinical body composition assessment, consult a healthcare professional.',
        errors: {
          invalid_unit: 'Invalid unit system.',
          invalid_gender: 'Invalid gender.',
          invalid_height:
            unit === 'metric'
              ? `Height must be between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Height must be between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
          invalid_weight:
            unit === 'metric'
              ? `Weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Weight must be between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
          invalid_neck:
            unit === 'metric'
              ? `Neck circumference must be between ${MIN_NECK_CM} and ${MAX_NECK_CM} cm.`
              : `Neck circumference must be between ${MIN_NECK_IN} and ${MAX_NECK_IN} in.`,
          invalid_waist:
            unit === 'metric'
              ? `Waist circumference must be between ${MIN_WAIST_CM} and ${MAX_WAIST_CM} cm.`
              : `Waist circumference must be between ${MIN_WAIST_IN} and ${MAX_WAIST_IN} in.`,
          invalid_hip:
            unit === 'metric'
              ? `Hip circumference must be between ${MIN_HIP_CM} and ${MAX_HIP_CM} cm.`
              : `Hip circumference must be between ${MIN_HIP_IN} and ${MAX_HIP_IN} in.`,
          waist_must_exceed_neck: 'Waist circumference must be greater than neck circumference.',
          waist_hip_must_exceed_neck:
            'Sum of waist and hip circumferences must exceed neck circumference.',
          out_of_formula_range:
            'Circumference difference is outside the valid range of the US Navy formula. Please verify measurements.',
        } as Record<BodyFatErrorCode, string>,
        reportHeader: 'US Navy Body Fat Calculation Summary',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック入力',
        presetNames: {
          male_standard: '男性 175 cm / 72 kg',
          male_athlete: '男性アスリート (75 kg)',
          female_standard: '女性 164 cm / 56 kg',
          imperial_male: 'ヤード・ポンド (69 in / 165 lb)',
        } as Record<BodyFatPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        inputTitle: '身体計測データ',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤード・ポンド法 (in / lb)',
        genderLabel: '性別（計算式・判定基準に必須）',
        maleBtn: '男性',
        femaleBtn: '女性',
        heightLabel: '身長',
        weightLabel: '体重',
        neckLabel: '首回り',
        waistLabel: 'ウエスト（腹囲）',
        hipLabel: 'ヒップ（女性のみ）',
        lengthUnitMetric: 'cm',
        weightUnitMetric: 'kg',
        lengthUnitImperial: 'in',
        weightUnitImperial: 'lb',
        measureGuideTitle: '正しい計測のコツ',
        measureGuideText:
          gender === 'male'
            ? '首回り：喉仏のすぐ下を水平に計測。ウエスト：おへその高さで息を吐いた自然な状態で計測（お腹を引っ込めない）。'
            : '首回り：喉仏の下を計測。ウエスト：最も細い部分を計測。ヒップ：お尻の最も張り出した部分を水平に計測。',
        scoreTitle: '米海軍式 体脂肪率',
        formulaLabel: '計算式（US Navy）',
        formulaMaleText: '男性：身長と（ウエスト − 首回り）を使用',
        formulaFemaleText: '女性：身長と（ウエスト + ヒップ − 首回り）を使用',
        belowEssentialWarn:
          '注意：推定体脂肪率が必須脂肪の下限（男性 2% / 女性 10%）を下回っています。極端な低体脂肪はホルモンや健康に影響する恐れがあります。',
        categories: {
          essential: '必須脂肪',
          athletes: 'アスリート',
          fitness: 'フィットネス',
          acceptable: '標準（許容範囲）',
          obese: '肥満',
        } as Record<BodyFatCategory, string>,
        compositionTitle: '体組成（除脂肪体重）と BMI 比較',
        leanMassLabel: '除脂肪体重（LBM）',
        fatMassLabel: '体脂肪量',
        leanShareLabel: '除脂肪割合',
        fatShareLabel: '脂肪割合',
        bmiCardLabel: 'BMI 参考値（中国 / WHO）',
        whtrLabel: 'ウエスト身長比 (WHtR)',
        whtrHealthy: '< 0.50（適正範囲）',
        whtrElevated: '≥ 0.50（内臓脂肪に注意）',
        bmiCategories: {
          underweight: '低体重',
          normal: '普通体重',
          overweight: '過体重',
          obese: '肥満',
        } as Record<BmiCategory, string>,
        bmiInsights: {
          muscular_high_bmi:
            'BMI は高めですが体脂肪率は低く、筋肉量が多いアスリート体型です。BMI だけでは過大評価されやすい典型例です。',
          hidden_fat_normal_bmi:
            'BMI は標準〜低めですが体脂肪率が高い「隠れ肥満」傾向です。筋トレと十分なたんぱく質摂取で体組成改善を目指しましょう。',
          both_elevated:
            'BMI と体脂肪率の双方が高めです。緩やかなカロリー管理と筋トレ・有酸素運動の継続がおすすめです。',
          both_low:
            'BMI と体脂肪率の双方が非常に低い状態です。十分な栄養とエネルギー摂取を心がけましょう。',
          aligned_healthy:
            '体脂肪率と BMI の判定が概ね一致しており、バランスの取れた状態です。',
        } as Record<BmiComparisonInsight, string>,
        fitnessTargetLabel: 'フィットネス体脂肪率での目標体重',
        fitnessTargetSub: (minPct: number, maxPct: number) =>
          `現在の除脂肪体重を維持した場合（体脂肪率 ${minPct}〜${maxPct}%）`,
        classificationTitle: 'ACE 体脂肪率判定表と健康アドバイス',
        tableHeaders: {
          tier: '区分',
          range: '体脂肪率目安',
          status: '判定',
        },
        currentBadge: '現在',
        adviceTitle: '健康アドバイス',
        adviceByCategory: {
          essential:
            '必須脂肪レベルの非常に低い体脂肪率です。過度な食事制限を避け、ホルモンバランスと体調維持のため十分な栄養を確保してください。',
          athletes:
            'アスリート水準の引き締まった体組成です。パフォーマンス維持のため十分な睡眠・休養とたんぱく質・糖質補給を心がけましょう。',
          fitness:
            '健康と見た目のバランスに優れた理想的なフィットネス水準です。現在の運動と食習慣を維持しましょう。',
          acceptable:
            '一般的な健康許容範囲内です。より引き締めたい場合は週2〜3回の筋トレと日々の歩数・食事バランスの見直しが効果的です。',
          obese:
            '体脂肪率が肥満域にあり、生活習慣病リスクが高まりやすい状態です。1日 300〜500 kcal 程度の無理のない減量と運動習慣をおすすめします。',
        } as Record<BodyFatCategory, string>,
        relatedToolsLabel: '関連する健康計算ツール',
        bmiToolLink: 'BMI 計算機 →',
        calorieToolLink: '1日の必要カロリー計算機 →',
        weightLossToolLink: '減量計画計算機 →',
        disclaimerText:
          '免責事項：米海軍式は周囲径を用いた推定法であり、DEXA 法等と ±3〜4% 程度の誤差が生じる場合があります。医療判断は医師にご相談ください。',
        errors: {
          invalid_unit: '無効な単位系が選択されています。',
          invalid_gender: '無効な性別が選択されています。',
          invalid_height:
            unit === 'metric'
              ? `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
          invalid_weight:
            unit === 'metric'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
          invalid_neck:
            unit === 'metric'
              ? `首回りは ${MIN_NECK_CM}〜${MAX_NECK_CM} cm の範囲で入力してください。`
              : `首回りは ${MIN_NECK_IN}〜${MAX_NECK_IN} in の範囲で入力してください。`,
          invalid_waist:
            unit === 'metric'
              ? `ウエストは ${MIN_WAIST_CM}〜${MAX_WAIST_CM} cm の範囲で入力してください。`
              : `ウエストは ${MIN_WAIST_IN}〜${MAX_WAIST_IN} in の範囲で入力してください。`,
          invalid_hip:
            unit === 'metric'
              ? `ヒップは ${MIN_HIP_CM}〜${MAX_HIP_CM} cm の範囲で入力してください。`
              : `ヒップは ${MIN_HIP_IN}〜${MAX_HIP_IN} in の範囲で入力してください。`,
          waist_must_exceed_neck: 'ウエストは首回りより大きい値を入力してください。',
          waist_hip_must_exceed_neck:
            'ウエストとヒップの合計は首回りより大きい必要があります。',
          out_of_formula_range:
            '周囲径の差が米海軍式の有効範囲外です。入力値をご確認ください。',
        } as Record<BodyFatErrorCode, string>,
        reportHeader: '米海軍式 体脂肪率計算結果',
      }
    }

    return {
      presetsLabel: '快捷示例',
      presetNames: {
        male_standard: '男性 175 cm / 72 kg',
        male_athlete: '男性运动员 (75 kg)',
        female_standard: '女性 164 cm / 56 kg',
        imperial_male: '英制示例 (69 in / 165 lb)',
      } as Record<BodyFatPreset['id'], string>,
      resetBtn: '恢复默认',
      copySummary: '复制结果摘要',
      inputTitle: '身体围度参数',
      unitLabel: '单位制',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      genderLabel: '性别（影响公式与体脂分级标准）',
      maleBtn: '男性',
      femaleBtn: '女性',
      heightLabel: '身高',
      weightLabel: '体重',
      neckLabel: '颈围',
      waistLabel: '腰围',
      hipLabel: '臀围（仅女性显示）',
      lengthUnitMetric: 'cm',
      weightUnitMetric: 'kg',
      lengthUnitImperial: 'in',
      weightUnitImperial: 'lb',
      measureGuideTitle: '测量要点提示',
      measureGuideText:
        gender === 'male'
          ? '颈围：喉结下方最细处水平绕测；腰围：肚脐水平位置自然呼吸放松测量（勿刻意收腹）。'
          : '颈围：喉结下方水平绕测；腰围：肚脐上方腰部最细处；臀围：站立时臀部最丰满处水平绕测。',
      scoreTitle: '美国海军体脂率 (US Navy)',
      formulaLabel: '计算公式',
      formulaMaleText: '男性公式：基于身高与（腰围 − 颈围）',
      formulaFemaleText: '女性公式：基于身高与（腰围 + 臀围 − 颈围）',
      belowEssentialWarn:
        '注意：测算体脂率低于人体必需脂肪下限（男性 2% / 女性 10%），过低体脂可能影响内分泌与免疫功能，请核对测量或关注营养摄入。',
      categories: {
        essential: '必需脂肪',
        athletes: '运动员',
        fitness: '健身',
        acceptable: '可接受',
        obese: '肥胖',
      } as Record<BodyFatCategory, string>,
      compositionTitle: '体成分拆解与 BMI 对照',
      leanMassLabel: '去脂体重（瘦体重）',
      fatMassLabel: '体脂肪重量',
      leanShareLabel: '瘦体重占比',
      fatShareLabel: '脂肪占比',
      bmiCardLabel: 'BMI 对照参考（中国 / WHO）',
      whtrLabel: '腰高比 (腰围 ÷ 身高)',
      whtrHealthy: '< 0.50（正常范围）',
      whtrElevated: '≥ 0.50（提示腹型肥胖风险）',
      bmiCategories: {
        underweight: '偏瘦',
        normal: '正常',
        overweight: '超重',
        obese: '肥胖',
      } as Record<BmiCategory, string>,
      bmiInsights: {
        muscular_high_bmi:
          '对照提示：您的 BMI 偏高但体脂率处于精瘦/健身区间，说明肌肉量较高，单看 BMI 容易误判为超重。',
        hidden_fat_normal_bmi:
          '对照提示：您的 BMI 正常或偏低，但体脂率偏高（常见于「隐性肥胖 / 泡芙人」），建议加强抗阻力量训练并提高优质蛋白摄入。',
        both_elevated:
          '对照提示：BMI 与体脂率均提示脂肪含量偏高，建议采用温和热量缺口（每日 300–500 kcal）结合力量与有氧运动稳步减脂。',
        both_low:
          '对照提示：BMI 与体脂率均处于极低水平，请注意保证充足热量与营养，避免肌肉流失或代谢下降。',
        aligned_healthy:
          '对照提示：您的体脂率与 BMI 评估结果方向一致，身体成分整体处于合理或健康区间。',
      } as Record<BmiComparisonInsight, string>,
      fitnessTargetLabel: '达到「健身」体脂区间的参考体重',
      fitnessTargetSub: (minPct: number, maxPct: number) =>
        `按当前去脂体重不变估算（目标体脂 ${minPct}–${maxPct}%）`,
      classificationTitle: 'ACE 体脂率分级标准与健康建议',
      tableHeaders: {
        tier: '分级区间',
        range: '体脂率范围',
        status: '当前状态',
      },
      currentBadge: '当前',
      adviceTitle: '健康提示',
      adviceByCategory: {
        essential:
          '当前处于必需脂肪区间（仅维持基础生理功能所需），不建议继续减脂。请保证充足热量、必需脂肪酸与蛋白质摄入。',
        athletes:
          '当前处于运动员体脂区间，肌肉线条清晰。建议注重训练后恢复、充足睡眠与碳水/蛋白补给，维持竞技状态与免疫力。',
        fitness:
          '当前处于理想健身区间，兼顾心血管健康、精力与体型美感。继续保持规律抗阻训练、有氧运动与均衡膳食即可。',
        acceptable:
          '当前处于普通人群可接受区间。如希望进一步塑形减脂，可每周安排 2–3 次力量训练并保持每日步数与适度热量管理。',
        obese:
          '当前体脂率已进入肥胖区间，内脏脂肪与代谢负担相对较高。建议避免极端节食，在保证蛋白质与膳食纤维的同时循序渐进减脂。',
      } as Record<BodyFatCategory, string>,
      relatedToolsLabel: '关联健康工具',
      bmiToolLink: '前往「BMI 计算器」 →',
      calorieToolLink: '前往「每日热量需求计算器」 →',
      weightLossToolLink: '前往「减重计划计算器」 →',
      disclaimerText:
        '参考声明：美国海军围度法估算体脂率与 DEXA 专业体成分仪相比通常存在约 ±3%–4% 的个体误差，结果仅供健身与健康趋势追踪参考，不能替代医疗诊断。',
      errors: {
        invalid_unit: '无效的单位制参数。',
        invalid_gender: '无效的性别选项。',
        invalid_height:
          unit === 'metric'
            ? `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`
            : `请输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效身高。`,
        invalid_weight:
          unit === 'metric'
            ? `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重。`
            : `请输入 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间的有效体重。`,
        invalid_neck:
          unit === 'metric'
            ? `请输入 ${MIN_NECK_CM}–${MAX_NECK_CM} cm 之间的有效颈围。`
            : `请输入 ${MIN_NECK_IN}–${MAX_NECK_IN} in 之间的有效颈围。`,
        invalid_waist:
          unit === 'metric'
            ? `请输入 ${MIN_WAIST_CM}–${MAX_WAIST_CM} cm 之间的有效腰围。`
            : `请输入 ${MIN_WAIST_IN}–${MAX_WAIST_IN} in 之间的有效腰围。`,
        invalid_hip:
          unit === 'metric'
            ? `请输入 ${MIN_HIP_CM}–${MAX_HIP_CM} cm 之间的有效臀围。`
            : `请输入 ${MIN_HIP_IN}–${MAX_HIP_IN} in 之间的有效臀围。`,
        waist_must_exceed_neck: '腰围必须大于颈围（公式要求腰围 − 颈围 > 0）。',
        waist_hip_must_exceed_neck: '女性公式要求腰围与臀围之和必须大于颈围。',
        out_of_formula_range:
          '当前围度差值超出美国海军公式的有效适用范围，请核对颈围/腰围/臀围数值。',
      } as Record<BodyFatErrorCode, string>,
      reportHeader: '美国海军公式体脂率计算摘要',
    }
  }, [language, unit, gender])

  const lengthUnit = unit === 'metric' ? ui.lengthUnitMetric : ui.lengthUnitImperial
  const weightUnit = unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial

  const handleUnitSwitch = (nextUnit: BodyFatUnitSystem) => {
    if (nextUnit === unit) return
    const parseOrFallback = (raw: string, fn: (v: number, f: BodyFatUnitSystem, t: BodyFatUnitSystem) => number, fallbackMetric: number, fallbackImp: number) => {
      const n = Number(raw.trim())
      if (Number.isFinite(n) && n > 0) return fn(n, unit, nextUnit)
      return nextUnit === 'metric' ? fallbackMetric : fallbackImp
    }

    const nextH = clamp(
      parseOrFallback(heightInput, convertHeightValue, 175, 68.9),
      nextUnit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN,
      nextUnit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
    )
    const nextW = clamp(
      parseOrFallback(weightInput, convertWeightValue, 72, 158.7),
      nextUnit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB,
      nextUnit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
    )
    const nextN = clamp(
      parseOrFallback(neckInput, convertCircumferenceValue, 38, 15),
      nextUnit === 'metric' ? MIN_NECK_CM : MIN_NECK_IN,
      nextUnit === 'metric' ? MAX_NECK_CM : MAX_NECK_IN
    )
    const nextWaist = clamp(
      parseOrFallback(waistInput, convertCircumferenceValue, 84, 33.1),
      nextUnit === 'metric' ? MIN_WAIST_CM : MIN_WAIST_IN,
      nextUnit === 'metric' ? MAX_WAIST_CM : MAX_WAIST_IN
    )
    const nextHip = clamp(
      parseOrFallback(hipInput, convertCircumferenceValue, 94, 37),
      nextUnit === 'metric' ? MIN_HIP_CM : MIN_HIP_IN,
      nextUnit === 'metric' ? MAX_HIP_CM : MAX_HIP_IN
    )

    setUnit(nextUnit)
    setHeightInput(String(nextH))
    setWeightInput(String(nextW))
    setNeckInput(String(nextN))
    setWaistInput(String(nextWaist))
    setHipInput(String(nextHip))
  }

  const applyPreset = (preset: BodyFatPreset) => {
    setUnit(preset.unit)
    setGender(preset.gender)
    setHeightInput(String(preset.height))
    setWeightInput(String(preset.weight))
    setNeckInput(String(preset.neck))
    setWaistInput(String(preset.waist))
    setHipInput(String(preset.hip))
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const data = 'data' in result ? result.data : null
  const error = 'error' in result ? result.error : null

  const fields: MeasurementFieldConfig[] = [
    {
      id: 'bf-height',
      label: ui.heightLabel,
      unitLabel: lengthUnit,
      min: unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN,
      max: unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN,
      step: 0.5,
      value: heightInput,
      onChange: setHeightInput,
      hasError: error === 'invalid_height',
      hint: data
        ? unit === 'metric'
          ? `≈ ${data.heightIn} in`
          : `≈ ${data.heightCm} cm`
        : undefined,
    },
    {
      id: 'bf-weight',
      label: ui.weightLabel,
      unitLabel: weightUnit,
      min: unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB,
      max: unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB,
      step: 0.5,
      value: weightInput,
      onChange: setWeightInput,
      hasError: error === 'invalid_weight',
      hint: data
        ? unit === 'metric'
          ? `≈ ${data.weightLb} lb`
          : `≈ ${data.weightKg} kg`
        : undefined,
    },
    {
      id: 'bf-neck',
      label: ui.neckLabel,
      unitLabel: lengthUnit,
      min: unit === 'metric' ? MIN_NECK_CM : MIN_NECK_IN,
      max: unit === 'metric' ? MAX_NECK_CM : MAX_NECK_IN,
      step: 0.5,
      value: neckInput,
      onChange: setNeckInput,
      hasError: error === 'invalid_neck' || error === 'waist_must_exceed_neck',
      hint: data
        ? unit === 'metric'
          ? `≈ ${data.neckIn} in`
          : `≈ ${data.neckCm} cm`
        : undefined,
    },
    {
      id: 'bf-waist',
      label: ui.waistLabel,
      unitLabel: lengthUnit,
      min: unit === 'metric' ? MIN_WAIST_CM : MIN_WAIST_IN,
      max: unit === 'metric' ? MAX_WAIST_CM : MAX_WAIST_IN,
      step: 0.5,
      value: waistInput,
      onChange: setWaistInput,
      hasError:
        error === 'invalid_waist' ||
        error === 'waist_must_exceed_neck' ||
        error === 'waist_hip_must_exceed_neck',
      hint: data
        ? unit === 'metric'
          ? `≈ ${data.waistIn} in`
          : `≈ ${data.waistCm} cm`
        : undefined,
    },
    ...(gender === 'female'
      ? [
          {
            id: 'bf-hip',
            label: ui.hipLabel,
            unitLabel: lengthUnit,
            min: unit === 'metric' ? MIN_HIP_CM : MIN_HIP_IN,
            max: unit === 'metric' ? MAX_HIP_CM : MAX_HIP_IN,
            step: 0.5,
            value: hipInput,
            onChange: setHipInput,
            hasError:
              error === 'invalid_hip' || error === 'waist_hip_must_exceed_neck',
            hint:
              data && data.hipIn !== null && data.hipCm !== null
                ? unit === 'metric'
                  ? `≈ ${data.hipIn} in`
                  : `≈ ${data.hipCm} cm`
                : undefined,
          },
        ]
      : []),
  ]

  const thresholds = BODY_FAT_THRESHOLDS[gender]
  const gaugeSegments = [
    {
      category: 'essential' as BodyFatCategory,
      from: GAUGE_MIN_BF,
      to: thresholds.athletesMin,
      rangeLabel: `< ${thresholds.athletesMin}%`,
    },
    {
      category: 'athletes' as BodyFatCategory,
      from: thresholds.athletesMin,
      to: thresholds.fitnessMin,
      rangeLabel: `${thresholds.athletesMin}–${thresholds.fitnessMin - 1}%`,
    },
    {
      category: 'fitness' as BodyFatCategory,
      from: thresholds.fitnessMin,
      to: thresholds.acceptableMin,
      rangeLabel: `${thresholds.fitnessMin}–${thresholds.acceptableMin - 1}%`,
    },
    {
      category: 'acceptable' as BodyFatCategory,
      from: thresholds.acceptableMin,
      to: thresholds.obeseMin,
      rangeLabel: `${thresholds.acceptableMin}–${thresholds.obeseMin - 1}%`,
    },
    {
      category: 'obese' as BodyFatCategory,
      from: thresholds.obeseMin,
      to: GAUGE_MAX_BF,
      rangeLabel: `≥ ${thresholds.obeseMin}%`,
    },
  ]

  const activeStyle = data ? CATEGORY_STYLE[data.category] : CATEGORY_STYLE.fitness
  const markerPct = data ? bfToPercent(data.rawBodyFatPct) : 0
  const needleAngleDeg = 180 - (markerPct / 100) * 180
  const needleTip = polarToCartesian(150, 140, 88, needleAngleDeg)

  const copySummaryText = useMemo(() => {
    if (!data) return ''
    const d = data
    const hipPart =
      d.gender === 'female' && d.hipCm !== null
        ? ` | ${ui.hipLabel}: ${d.hipCm} cm (${d.hipIn} in)`
        : ''
    return [
      ui.reportHeader,
      `${ui.genderLabel.split('（')[0].split(' (')[0]}: ${d.gender === 'male' ? ui.maleBtn : ui.femaleBtn}`,
      `${ui.heightLabel}: ${d.heightCm} cm (${d.heightIn} in) | ${ui.weightLabel}: ${d.weightKg} kg (${d.weightLb} lb)`,
      `${ui.neckLabel}: ${d.neckCm} cm (${d.neckIn} in) | ${ui.waistLabel}: ${d.waistCm} cm (${d.waistIn} in)${hipPart}`,
      `${ui.scoreTitle}: ${d.bodyFatPct.toFixed(1)}% (${ui.categories[d.category]})`,
      `${ui.leanMassLabel}: ${d.leanBodyMassKg} kg (${d.leanBodyMassLb} lb) | ${ui.fatMassLabel}: ${d.fatMassKg} kg (${d.fatMassLb} lb)`,
      `BMI: ${d.bmi.toFixed(1)} (${ui.bmiCategories[d.bmiChina.category]} / WHO ${ui.bmiCategories[d.bmiWho.category]})`,
    ].join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(preset => (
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
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            {/* Unit & Gender Toggles */}
            <div className="space-y-3">
              <div>
                <span className="label text-xs">{ui.unitLabel}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['metric', 'imperial'] as const).map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleUnitSwitch(opt)}
                      aria-pressed={unit === opt}
                      className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                        unit === opt
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {opt === 'metric' ? ui.metricBtn : ui.imperialBtn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="label text-xs">{ui.genderLabel}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setGender(opt)}
                      aria-pressed={gender === opt}
                      className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                        gender === opt
                          ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-gray-900 dark:border-gray-100 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {opt === 'male' ? ui.maleBtn : ui.femaleBtn}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Synced Number + Slider Rows */}
            <div className="space-y-4">
              {fields.map(field => {
                const parsed = Number(field.value)
                const sliderVal = clamp(
                  Number.isFinite(parsed) ? parsed : field.min,
                  field.min,
                  field.max
                )
                return (
                  <div key={field.id} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={field.id} className="label text-xs mb-0">
                        {field.label} ({field.unitLabel})
                      </label>
                      <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                        {field.min}–{field.max} {field.unitLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id={field.id}
                        type="number"
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={field.value}
                        onChange={e => field.onChange(e.target.value)}
                        className={`input-field font-mono w-28 flex-shrink-0 ${
                          field.hasError
                            ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                            : ''
                        }`}
                      />
                      <input
                        type="range"
                        aria-label={`${field.label} slider`}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        value={sliderVal}
                        onChange={e => field.onChange(e.target.value)}
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                    {field.hint && (
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                        {field.hint}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Measurement Guide */}
            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 space-y-1">
              <div className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.measureGuideTitle}</span>
              </div>
              <p className="leading-relaxed">{ui.measureGuideText}</p>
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

          {/* Right Column: Big Body Fat % + SVG Gauge + Color Bar */}
          <div className="lg:col-span-7 card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.scoreTitle}
                </h2>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium">
                {gender === 'male' ? ui.maleBtn : ui.femaleBtn}
              </span>
            </div>

            {data ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="space-y-2.5">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className={`text-5xl sm:text-6xl font-black font-mono tracking-tight ${activeStyle.text}`}
                      >
                        {data.bodyFatPct.toFixed(1)}%
                      </span>
                      <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                        ({data.bodyFatPct2.toFixed(2)}%)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${activeStyle.bg} ${activeStyle.text} ${activeStyle.border}`}
                      >
                        {ui.categories[data.category]}
                      </span>
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 pt-1 space-y-0.5">
                      <div>
                        <span className="font-medium">{ui.formulaLabel}:</span>{' '}
                        <span>
                          {gender === 'male'
                            ? ui.formulaMaleText
                            : ui.formulaFemaleText}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-gray-400 dark:text-gray-500">
                        {gender === 'male'
                          ? `${ui.waistLabel} − ${ui.neckLabel} = ${(data.waistCm - data.neckCm).toFixed(1)} cm`
                          : `${ui.waistLabel} + ${ui.hipLabel.split('（')[0].split(' (')[0]} − ${ui.neckLabel} = ${(data.waistCm + (data.hipCm ?? 0) - data.neckCm).toFixed(1)} cm`}
                      </div>
                    </div>
                  </div>

                  {/* SVG Semi-Circular Gauge */}
                  <div className="flex flex-col items-center">
                    <svg
                      viewBox="0 0 300 165"
                      className="w-full max-w-[280px] overflow-visible"
                      role="img"
                      aria-label={`Body fat gauge ${data.bodyFatPct.toFixed(1)}%`}
                    >
                      {gaugeSegments.map(seg => (
                        <path
                          key={seg.category}
                          d={describeArc(150, 140, 108, seg.from, seg.to)}
                          fill="none"
                          stroke={CATEGORY_STYLE[seg.category].hex}
                          strokeWidth="20"
                          strokeLinecap="butt"
                          opacity="0.9"
                        />
                      ))}

                      {/* Threshold Ticks */}
                      {[
                        thresholds.athletesMin,
                        thresholds.fitnessMin,
                        thresholds.acceptableMin,
                        thresholds.obeseMin,
                      ].map(val => {
                        const pct = bfToPercent(val) / 100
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
                              {val}%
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
                      <circle cx="150" cy="140" r="8" fill={activeStyle.hex} />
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
                        {GAUGE_MIN_BF}%
                      </text>
                      <text
                        x="262"
                        y="156"
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {GAUGE_MAX_BF}%+
                      </text>
                    </svg>
                  </div>
                </div>

                {data.isBelowEssential && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{ui.belowEssentialWarn}</span>
                  </div>
                )}

                {/* Horizontal Segmented Color Bar */}
                <div className="space-y-2 pt-2">
                  <div className="relative pt-5 pb-1">
                    <div
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
                      style={{ left: `${markerPct}%` }}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-sm ${activeStyle.bar}`}
                      >
                        {data.bodyFatPct.toFixed(1)}%
                      </span>
                      <span
                        className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                        style={{ borderTopColor: activeStyle.hex }}
                      />
                    </div>

                    <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                      {gaugeSegments.map(seg => {
                        const widthPct =
                          ((seg.to - seg.from) / (GAUGE_MAX_BF - GAUGE_MIN_BF)) * 100
                        return (
                          <div
                            key={seg.category}
                            style={{
                              width: `${widthPct}%`,
                              backgroundColor: CATEGORY_STYLE[seg.category].hex,
                            }}
                            title={`${ui.categories[seg.category]}: ${seg.rangeLabel}`}
                          />
                        )
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    {gaugeSegments.map(seg => (
                      <div
                        key={seg.category}
                        className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                          style={{ backgroundColor: CATEGORY_STYLE[seg.category].hex }}
                        />
                        <span className="truncate font-medium">
                          {ui.categories[seg.category]}
                        </span>
                        <span className="font-mono text-gray-400 dark:text-gray-500">
                          {seg.rangeLabel}
                        </span>
                      </div>
                    ))}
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

        {/* Bottom Two-Column Section */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Body Composition & BMI Comparison Card */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.compositionTitle}
                </h2>
              </div>

              {/* Lean Mass vs Fat Mass Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1">
                  <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {ui.leanMassLabel}
                  </div>
                  <div className="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-200">
                    {unit === 'metric'
                      ? `${data.leanBodyMassKg} kg`
                      : `${data.leanBodyMassLb} lb`}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-700/80 dark:text-emerald-300/80">
                    {unit === 'metric'
                      ? `${data.leanBodyMassLb} lb`
                      : `${data.leanBodyMassKg} kg`}{' '}
                    · {data.leanMassPct.toFixed(1)}%
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
                  <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    {ui.fatMassLabel}
                  </div>
                  <div className="text-2xl font-bold font-mono text-amber-800 dark:text-amber-200">
                    {unit === 'metric'
                      ? `${data.fatMassKg} kg`
                      : `${data.fatMassLb} lb`}
                  </div>
                  <div className="text-[11px] font-mono text-amber-700/80 dark:text-amber-300/80">
                    {unit === 'metric'
                      ? `${data.fatMassLb} lb`
                      : `${data.fatMassKg} kg`}{' '}
                    · {data.bodyFatPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Lean vs Fat Composition Ratio Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-medium text-gray-600 dark:text-gray-400">
                  <span>
                    {ui.leanShareLabel}: {data.leanMassPct.toFixed(1)}%
                  </span>
                  <span>
                    {ui.fatShareLabel}: {data.bodyFatPct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                  <div
                    className="bg-emerald-500 transition-all duration-200"
                    style={{ width: `${clamp(data.leanMassPct, 0, 100)}%` }}
                  />
                  <div
                    className="bg-amber-500 transition-all duration-200"
                    style={{ width: `${clamp(data.bodyFatPct, 0, 100)}%` }}
                  />
                </div>
              </div>

              {/* BMI & WHtR Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.bmiCardLabel}
                  </div>
                  <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {data.bmi.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-gray-600 dark:text-gray-400">
                    {ui.bmiCategories[data.bmiChina.category]} (CN) /{' '}
                    {ui.bmiCategories[data.bmiWho.category]} (WHO)
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.whtrLabel}
                  </div>
                  <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {data.waistToHeightRatio.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-gray-600 dark:text-gray-400">
                    {data.waistToHeightRatio < 0.5 ? ui.whtrHealthy : ui.whtrElevated}
                  </div>
                </div>
              </div>

              {/* BMI vs Body Fat Insight */}
              <div className="p-3.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800/70 text-xs leading-relaxed text-brand-900 dark:text-brand-200">
                {ui.bmiInsights[data.bmiComparisonInsight]}
              </div>

              {/* Fitness Target Weight */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.fitnessTargetLabel}
                </div>
                <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                  {unit === 'metric'
                    ? `${data.fitnessTargetWeightMinKg} – ${data.fitnessTargetWeightMaxKg} kg`
                    : `${data.fitnessTargetWeightMinLb} – ${data.fitnessTargetWeightMaxLb} lb`}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.fitnessTargetSub(
                    data.thresholds.fitnessMin,
                    data.thresholds.acceptableMin - 1
                  )}
                </div>
              </div>
            </div>

            {/* ACE Classification Table & Health Advice Card */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.classificationTitle}
                </h2>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300">
                    <tr>
                      <th className="py-2.5 px-3 text-left font-semibold">
                        {ui.tableHeaders.tier}
                      </th>
                      <th className="py-2.5 px-3 text-left font-semibold">
                        {ui.tableHeaders.range}
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold">
                        {ui.tableHeaders.status}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {ORDERED_CATEGORIES.map(cat => {
                      const isCurrent = data.category === cat
                      const seg = gaugeSegments.find(s => s.category === cat)
                      const style = CATEGORY_STYLE[cat]
                      const rangeText =
                        cat === 'essential'
                          ? `${thresholds.essentialMin}–${thresholds.athletesMin - 1}%`
                          : seg?.rangeLabel ?? ''
                      return (
                        <tr
                          key={cat}
                          className={
                            isCurrent
                              ? `${style.bg} font-semibold`
                              : 'bg-white dark:bg-gray-900'
                          }
                        >
                          <td className="py-2.5 px-3 flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                              style={{ backgroundColor: style.hex }}
                            />
                            <span className={isCurrent ? style.text : 'text-gray-700 dark:text-gray-300'}>
                              {ui.categories[cat]}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-gray-600 dark:text-gray-400">
                            {rangeText}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {isCurrent && (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${style.bg} ${style.text} ${style.border}`}
                              >
                                {ui.currentBadge}
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Health Advice */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-1.5">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ui.adviceTitle}
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {ui.adviceByCategory[data.category]}
                </p>
              </div>

              {/* Related Tools & Disclaimer */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                    {ui.relatedToolsLabel}:
                  </span>
                  <Link
                    to="/misc/bmi-calculator"
                    className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                  >
                    {ui.bmiToolLink}
                  </Link>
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
