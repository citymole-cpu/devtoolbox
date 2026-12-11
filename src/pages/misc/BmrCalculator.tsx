import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BMR_ACTIVITY_LEVELS,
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
  convertHeightValue,
  convertWeightValue,
  parseAndCalculateBmr,
  type BmrActivityLevelId,
  type BmrErrorCode,
  type BmrFormulaId,
  type BmrGender,
  type BmrGoalId,
  type BmrUnitSystem,
} from '../../lib/bmrCalculator'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calculator,
  Flame,
  HeartPulse,
  Info,
  RotateCcw,
  Scale,
  TrendingDown,
  TrendingUp,
  User,
} from 'lucide-react'

interface BmrPreset {
  id: 'adult_male' | 'adult_female' | 'athlete' | 'imperial_sample'
  unit: BmrUnitSystem
  gender: BmrGender
  age: number
  height: number
  weight: number
  activityLevel: BmrActivityLevelId
}

const BMR_PRESETS: readonly BmrPreset[] = [
  {
    id: 'adult_male',
    unit: 'metric',
    gender: 'male',
    age: 28,
    height: 175,
    weight: 70,
    activityLevel: 'light',
  },
  {
    id: 'adult_female',
    unit: 'metric',
    gender: 'female',
    age: 26,
    height: 163,
    weight: 54,
    activityLevel: 'sedentary',
  },
  {
    id: 'athlete',
    unit: 'metric',
    gender: 'male',
    age: 30,
    height: 178,
    weight: 75,
    activityLevel: 'active',
  },
  {
    id: 'imperial_sample',
    unit: 'imperial',
    gender: 'female',
    age: 32,
    height: 65,
    weight: 132,
    activityLevel: 'moderate',
  },
] as const

const DEFAULT_PRESET = BMR_PRESETS[0]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function formatFeetInches(inches: number): string {
  const totalRounded = Math.round(inches * 10) / 10
  const feet = Math.floor(totalRounded / 12)
  const remInches = (totalRounded - feet * 12).toFixed(1)
  return `${feet}'${remInches}"`
}

export default function BmrCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BmrUnitSystem>(DEFAULT_PRESET.unit)
  const [formula, setFormula] = useState<BmrFormulaId>('mifflin')
  const [gender, setGender] = useState<BmrGender>(DEFAULT_PRESET.gender)
  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_PRESET.age))
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.height))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PRESET.weight))
  const [activityLevel, setActivityLevel] = useState<BmrActivityLevelId>(
    DEFAULT_PRESET.activityLevel
  )

  const result = useMemo(
    () =>
      parseAndCalculateBmr({
        unit,
        formula,
        gender,
        age: ageInput,
        height: heightInput,
        weight: weightInput,
        activityLevel,
      }),
    [unit, formula, gender, ageInput, heightInput, weightInput, activityLevel]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          adult_male: 'Male (175cm / 70kg)',
          adult_female: 'Female (163cm / 54kg)',
          athlete: 'Active (178cm / 75kg)',
          imperial_sample: 'Imperial (65in / 132lb)',
        } as Record<BmrPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        inputTitle: 'Body Metrics, Formula & Activity',
        genderLabel: 'Biological Sex',
        male: 'Male',
        female: 'Female',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        formulaLabel: 'BMR Formula',
        formulaNames: {
          mifflin: 'Mifflin-St Jeor (Default)',
          harris_benedict: 'Revised Harris-Benedict',
        } as Record<BmrFormulaId, string>,
        formulaShortNames: {
          mifflin: 'Mifflin-St Jeor (1990)',
          harris_benedict: 'Revised Harris-Benedict (1984)',
        } as Record<BmrFormulaId, string>,
        formulaDescs: {
          mifflin: 'Recommended for modern adults; generally higher clinical accuracy.',
          harris_benedict: 'Roza & Shizgal 1984 revision; widely used classic baseline.',
        } as Record<BmrFormulaId, string>,
        ageLabel: 'Age',
        ageUnit: 'yrs',
        heightLabel: 'Height',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightLabel: 'Weight',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        activityLabel: 'Activity Level (TDEE Multiplier)',
        activityNames: {
          sedentary: 'Sedentary (×1.2)',
          light: 'Lightly Active (×1.375)',
          moderate: 'Moderately Active (×1.55)',
          active: 'Very Active (×1.725)',
          very_active: 'Extra Active (×1.9)',
        } as Record<BmrActivityLevelId, string>,
        activityDescs: {
          sedentary: 'Desk job, little or no exercise',
          light: 'Light exercise 1–3 days/week',
          moderate: 'Moderate exercise 3–5 days/week',
          active: 'Hard exercise 6–7 days/week',
          very_active: 'Intense training or physical labor',
        } as Record<BmrActivityLevelId, string>,
        kcalPerDay: 'kcal/day',
        kcalPerHour: (h: number) => `≈ ${h} kcal/hour at rest`,
        bmrCardTitle: 'Basal Metabolic Rate (BMR)',
        bmrCardSub: 'Minimum daily energy needed at complete rest',
        tdeeCardTitle: 'Total Daily Energy (TDEE)',
        tdeeCardSub: (factor: number) => `BMR × ${factor} activity factor`,
        activityBurnTitle: 'Daily Activity Burn',
        activityBurnSub: (pct: number) => `${pct}% of total daily expenditure`,
        goalsTitle: 'Daily Calorie Intake Recommendations',
        goalsSubtitle: 'Percentage-based targets derived from your TDEE',
        goalMeta: {
          lose: {
            title: 'Fat Loss (Cut)',
            badge: 'TDEE − 15%',
            desc: 'Sustainable 15% calorie deficit for steady fat loss',
          },
          maintain: {
            title: 'Weight Maintenance',
            badge: 'TDEE',
            desc: 'Match daily expenditure to keep current weight',
          },
          gain: {
            title: 'Muscle Gain (Bulk)',
            badge: 'TDEE + 10%',
            desc: 'Controlled 10% surplus to support lean muscle growth',
          },
        } as Record<BmrGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          'This cut target is below your BMR or 1,200 kcal/day; avoid overly aggressive deficits.',
        formulaCompareTitle: 'Formula Comparison & Calculation Breakdown',
        formulaCompareSub: 'Mifflin-St Jeor vs. Revised Harris-Benedict',
        activeBadge: 'Active',
        formulaDiffLabel: (diff: number) =>
          `Difference between formulas: ${diff} kcal/day`,
        bmrBarLabel: 'BMR (Basal)',
        tdeeBarLabel: 'TDEE (Total)',
        activitySliceLabel: 'Activity Burn',
        equationUsedLabel: 'Applied Equation',
        equationMifflinMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        equationMifflinFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        equationHbMale: (w: number, h: number, a: number) =>
          `88.362 + 13.397 × ${w} + 4.799 × ${h} − 5.677 × ${a}`,
        equationHbFemale: (w: number, h: number, a: number) =>
          `447.593 + 9.247 × ${w} + 3.098 × ${h} − 4.330 × ${a}`,
        activityTableTitle: 'TDEE Across All 5 Activity Levels',
        activityTableSub: 'Click any row to switch active level',
        colActivity: 'Activity Level',
        colTdee: 'TDEE',
        colCut: 'Cut (−15%)',
        colBulk: 'Bulk (+10%)',
        comparisonTitle: 'Difference vs. Daily Calorie Calculator',
        comparisonBody1:
          'This BMR Calculator focuses on basal metabolism accuracy: it supports both Mifflin-St Jeor and Revised Harris-Benedict formulas, metric (cm/kg) and imperial (in/lb) units with sliders, and percentage-based calorie targets (TDEE −15% for fat loss, TDEE +10% for muscle gain).',
        comparisonBody2:
          'The companion Daily Calorie Calculator uses Mifflin-St Jeor (metric) with fixed ±500 kcal targets and breaks down 50%/25%/25% carbohydrate, protein, and fat grams.',
        relatedToolsLabel: 'Related Health Calculators',
        linkDailyCalorie: 'Daily Calorie & Macro Calculator',
        linkWeightLoss: 'Weight Loss Plan Calculator',
        linkExercise: 'Exercise Calorie Burn Calculator',
        linkBmi: 'BMI Calculator',
        disclaimerText:
          'Reference Disclaimer: BMR equations estimate average resting expenditure for healthy adults and do not account for muscle mass differences, thyroid/metabolic conditions, or pregnancy. Results are for reference only and cannot replace medical or nutritional advice.',
        errors: {
          invalid_unit: 'Invalid unit system selected.',
          invalid_formula: 'Invalid BMR formula selected.',
          invalid_gender: 'Please select Male or Female.',
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE} years (cannot be 0, negative, or empty).`,
          invalid_height:
            unit === 'metric'
              ? `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Please enter a valid height between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
          invalid_weight:
            unit === 'metric'
              ? `Please enter a valid weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Please enter a valid weight between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
          invalid_activity: 'Please select a valid activity level.',
        } as Record<BmrErrorCode, string>,
        reportHeader: 'BMR & TDEE Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック入力',
        presetNames: {
          adult_male: '男性（175cm / 70kg）',
          adult_female: '女性（163cm / 54kg）',
          athlete: '運動習慣（178cm / 75kg）',
          imperial_sample: 'ヤードポンド（65in / 132lb）',
        } as Record<BmrPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        inputTitle: '身体データ・計算式・活動レベル',
        genderLabel: '性別',
        male: '男性',
        female: '女性',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤードポンド法 (in / lb)',
        formulaLabel: 'BMR 計算式',
        formulaNames: {
          mifflin: 'Mifflin-St Jeor 式（標準）',
          harris_benedict: '改訂 Harris-Benedict 式',
        } as Record<BmrFormulaId, string>,
        formulaShortNames: {
          mifflin: 'Mifflin-St Jeor 式 (1990)',
          harris_benedict: '改訂 Harris-Benedict 式 (1984)',
        } as Record<BmrFormulaId, string>,
        formulaDescs: {
          mifflin: '現代成人に最も推奨される標準式で、臨床精度が高いとされます。',
          harris_benedict: 'Roza & Shizgal 1984 改訂版。定番の比較用基準式です。',
        } as Record<BmrFormulaId, string>,
        ageLabel: '年齢',
        ageUnit: '歳',
        heightLabel: '身長',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightLabel: '体重',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        activityLabel: '活動レベル（TDEE 係数）',
        activityNames: {
          sedentary: 'ほぼ運動しない（×1.2）',
          light: '軽い運動（×1.375）',
          moderate: '中程度の運動（×1.55）',
          active: '激しい運動（×1.725）',
          very_active: '非常に激しい運動（×1.9）',
        } as Record<BmrActivityLevelId, string>,
        activityDescs: {
          sedentary: 'デスクワーク中心・運動習慣なし',
          light: '週 1〜3 日の軽い運動',
          moderate: '週 3〜5 日の中程度の運動',
          active: '週 6〜7 日のハードな運動',
          very_active: '毎日の高強度トレ・肉体労働',
        } as Record<BmrActivityLevelId, string>,
        kcalPerDay: 'kcal/日',
        kcalPerHour: (h: number) => `安静時 約 ${h} kcal/時間`,
        bmrCardTitle: '基礎代謝量 (BMR)',
        bmrCardSub: '完全安静状態で生命維持に必要な最小エネルギー',
        tdeeCardTitle: '1日の総消費カロリー (TDEE)',
        tdeeCardSub: (factor: number) => `BMR × 活動係数 ${factor}`,
        activityBurnTitle: '活動消費カロリー',
        activityBurnSub: (pct: number) => `総消費カロリーの ${pct}%`,
        goalsTitle: '目的別 1日摂取カロリー目安',
        goalsSubtitle: 'TDEE に対する比率（−15% / 維持 / +10%）で算出',
        goalMeta: {
          lose: {
            title: '減量・体脂肪減少',
            badge: 'TDEE − 15%',
            desc: '無理のない −15% カロリー赤字で脂肪を落とす目安',
          },
          maintain: {
            title: '体重維持',
            badge: 'TDEE',
            desc: '消費カロリーと釣り合わせて現状体重をキープ',
          },
          gain: {
            title: '増量・筋肥大',
            badge: 'TDEE + 10%',
            desc: '脂肪増加を抑えつつ筋肉をつける +10% 目安',
          },
        } as Record<BmrGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          '減量目安が BMR または 1,200 kcal/日を下回っています。過度な食事制限は避けてください。',
        formulaCompareTitle: '計算式比較とエネルギー内訳',
        formulaCompareSub: 'Mifflin-St Jeor vs. 改訂 Harris-Benedict',
        activeBadge: '選択中',
        formulaDiffLabel: (diff: number) => `2式の差: ${diff} kcal/日`,
        bmrBarLabel: 'BMR（基礎代謝）',
        tdeeBarLabel: 'TDEE（総消費）',
        activitySliceLabel: '活動消費',
        equationUsedLabel: '適用計算式',
        equationMifflinMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        equationMifflinFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        equationHbMale: (w: number, h: number, a: number) =>
          `88.362 + 13.397 × ${w} + 4.799 × ${h} − 5.677 × ${a}`,
        equationHbFemale: (w: number, h: number, a: number) =>
          `447.593 + 9.247 × ${w} + 3.098 × ${h} − 4.330 × ${a}`,
        activityTableTitle: '5段階の活動レベル別 TDEE 一覧',
        activityTableSub: '行をクリックして活動レベルを切り替えできます',
        colActivity: '活動レベル',
        colTdee: 'TDEE',
        colCut: '減量 (−15%)',
        colBulk: '増量 (+10%)',
        comparisonTitle: '「1日の必要カロリー計算機」との違い',
        comparisonBody1:
          '本ツール（BMR 計算機）は基礎代謝の算出と比較に特化しており、Mifflin-St Jeor 式と改訂 Harris-Benedict 式の切替、メートル法（cm/kg）・ヤードポンド法（in/lb）対応、比率ベース（TDEE −15% / +10%）の摂取目安を提供します。',
        comparisonBody2:
          '姉妹ツールの「1日の必要カロリー計算機」では Mifflin-St Jeor 式（メートル法）をもとに固定 ±500 kcal 目安と三大栄養素（50%/25%/25%）のグラム数配分を確認できます。',
        relatedToolsLabel: '関連する健康計算ツール',
        linkDailyCalorie: '1日の必要カロリー計算機',
        linkWeightLoss: '減量計画計算機',
        linkExercise: '運動消費カロリー計算機',
        linkBmi: 'BMI 計算機',
        disclaimerText:
          '参考注記：BMR の計算式は健康な成人の平均値を推定するものであり、筋肉量の個人差、体組成、ホルモン・代謝状態、妊娠・授乳などは考慮されません。医療・栄養指導の代替にはなりません。',
        errors: {
          invalid_unit: '無効な単位系が指定されています。',
          invalid_formula: '無効な計算式が指定されています。',
          invalid_gender: '性別（男性または女性）を選択してください。',
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の有効な数値を入力してください（0・負数・空欄不可）。`,
          invalid_height:
            unit === 'metric'
              ? `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
          invalid_weight:
            unit === 'metric'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
          invalid_activity: '有効な活動レベルを選択してください。',
        } as Record<BmrErrorCode, string>,
        reportHeader: 'BMR（基礎代謝量）・TDEE 計算レポート',
      }
    }

    return {
      presetsLabel: '快速预设',
      presetNames: {
        adult_male: '成年男性 (175cm / 70kg)',
        adult_female: '成年女性 (163cm / 54kg)',
        athlete: '健身男 (178cm / 75kg)',
        imperial_sample: '英制示例 (65in / 132lb)',
      } as Record<BmrPreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制报告',
      inputTitle: '身体参数、计算公式与活动水平',
      genderLabel: '生理性别',
      male: '男性',
      female: '女性',
      unitLabel: '单位制',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      formulaLabel: 'BMR 计算公式',
      formulaNames: {
        mifflin: 'Mifflin-St Jeor（默认推荐）',
        harris_benedict: 'Harris-Benedict 修订版',
      } as Record<BmrFormulaId, string>,
      formulaShortNames: {
        mifflin: 'Mifflin-St Jeor 公式 (1990)',
        harris_benedict: 'Harris-Benedict 修订版 (1984)',
      } as Record<BmrFormulaId, string>,
      formulaDescs: {
        mifflin: '现代成人临床精度更高，营养学与健身领域首选默认公式。',
        harris_benedict: 'Roza & Shizgal 1984 修订方程，经典对照参考公式。',
      } as Record<BmrFormulaId, string>,
      ageLabel: '年龄',
      ageUnit: '岁',
      heightLabel: '身高',
      heightUnitMetric: 'cm',
      heightUnitImperial: 'in',
      weightLabel: '体重',
      weightUnitMetric: 'kg',
      weightUnitImperial: 'lb',
      activityLabel: '日常活动水平（TDEE 活动系数）',
      activityNames: {
        sedentary: '久坐不动 (×1.2)',
        light: '轻度活动 (×1.375)',
        moderate: '中度活动 (×1.55)',
        active: '高度活跃 (×1.725)',
        very_active: '非常活跃 (×1.9)',
      } as Record<BmrActivityLevelId, string>,
      activityDescs: {
        sedentary: '办公室久坐，几乎不运动',
        light: '每周轻度运动 1–3 天',
        moderate: '每周中等强度运动 3–5 天',
        active: '每周高强度训练 6–7 天',
        very_active: '每日高强训练或重体力劳动',
      } as Record<BmrActivityLevelId, string>,
      kcalPerDay: 'kcal/天',
      kcalPerHour: (h: number) => `静息约 ${h} kcal/小时`,
      bmrCardTitle: '基础代谢率 (BMR)',
      bmrCardSub: '完全静息状态下维持生命体征的最低日消耗',
      tdeeCardTitle: '每日总消耗 (TDEE)',
      tdeeCardSub: (factor: number) => `BMR × ${factor} 活动系数`,
      activityBurnTitle: '日常活动消耗',
      activityBurnSub: (pct: number) => `占每日总消耗的 ${pct}%`,
      goalsTitle: '三档每日热量摄入建议',
      goalsSubtitle: '基于 TDEE 按比例计算（减脂 −15% / 维持 / 增肌 +10%）',
      goalMeta: {
        lose: {
          title: '温和减脂',
          badge: 'TDEE − 15%',
          desc: '制造约 15% 温和热量缺口，兼顾掉秤与保留肌肉',
        },
        maintain: {
          title: '体重维持',
          badge: 'TDEE',
          desc: '摄入与每日总消耗平衡，维持当前体重与代谢',
        },
        gain: {
          title: '干净增肌',
          badge: 'TDEE + 10%',
          desc: '制造约 10% 温和热量盈余，支持肌肉合成同时控制体脂',
        },
      } as Record<BmrGoalId, { title: string; badge: string; desc: string }>,
      lowCalorieWarning:
        '减脂建议热量低于当前 BMR 或 1,200 kcal/天，不建议长期过低热量节食。',
      formulaCompareTitle: '双公式对比与能量构成',
      formulaCompareSub: 'Mifflin-St Jeor vs. Harris-Benedict 修订版',
      activeBadge: '当前使用',
      formulaDiffLabel: (diff: number) => `两公式结果差值：${diff} kcal/天`,
      bmrBarLabel: 'BMR（基础代谢）',
      tdeeBarLabel: 'TDEE（每日总消耗）',
      activitySliceLabel: '活动消耗',
      equationUsedLabel: '当前代入公式',
      equationMifflinMale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
      equationMifflinFemale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
      equationHbMale: (w: number, h: number, a: number) =>
        `88.362 + 13.397 × ${w} + 4.799 × ${h} − 5.677 × ${a}`,
      equationHbFemale: (w: number, h: number, a: number) =>
        `447.593 + 9.247 × ${w} + 3.098 × ${h} − 4.330 × ${a}`,
      activityTableTitle: '5 档活动水平 TDEE 全览表',
      activityTableSub: '点击任意行可一键切换活动水平',
      colActivity: '活动水平',
      colTdee: 'TDEE',
      colCut: '减脂 (−15%)',
      colBulk: '增肌 (+10%)',
      comparisonTitle: '与「每日热量需求计算器」的对照说明',
      comparisonBody1:
        '本「基础代谢率 BMR 计算器」侧重 BMR 精准测算与公式对照：同时支持 Mifflin-St Jeor 与 Harris-Benedict 修订版双公式、公制（cm/kg）与英制（in/lb）滑块联动切换，并按百分比给出减脂（TDEE − 15%）、维持、增肌（TDEE + 10%）三档建议。',
      comparisonBody2:
        '配套的「每日热量需求计算器」则默认采用 Mifflin-St Jeor 公制公式，提供固定 ±500 kcal 热量目标与碳水/蛋白质/脂肪（50%/25%/25%）三大营养素克数拆分；可先在此确定 BMR 与活动系数，再联动制定宏量营养素或减脂周期计划。',
      relatedToolsLabel: '成套健康计算工具',
      linkDailyCalorie: '每日热量需求计算器',
      linkWeightLoss: '减重计划计算器',
      linkExercise: '运动卡路里消耗计算器',
      linkBmi: 'BMI 身体质量指数计算器',
      disclaimerText:
        '参考声明：BMR 公式基于健康成人群体统计回归得出，实际基础代谢受肌肉含量、激素水平、遗传与健康状况影响；本结果仅供健康管理参考，不能替代医生或注册营养师的专业评估。',
      errors: {
        invalid_unit: '无效的单位制参数。',
        invalid_formula: '无效的 BMR 计算公式。',
        invalid_gender: '请选择有效的生理性别（男性或女性）。',
        invalid_age: `请输入 ${MIN_AGE}–${MAX_AGE} 岁之间的有效年龄（不可为 0、负数或空值）。`,
        invalid_height:
          unit === 'metric'
            ? `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高（不可为 0、负数或空值）。`
            : `请输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效身高（不可为 0、负数或空值）。`,
        invalid_weight:
          unit === 'metric'
            ? `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重（不可为 0、负数或空值）。`
            : `请输入 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间的有效体重（不可为 0、负数或空值）。`,
        invalid_activity: '请选择有效的日常活动水平。',
      } as Record<BmrErrorCode, string>,
      reportHeader: 'BMR 基础代谢率与 TDEE 计算摘要',
    }
  }, [language, unit])

  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
  const heightStep = 0.5
  const heightUnitLabel =
    unit === 'metric' ? ui.heightUnitMetric : ui.heightUnitImperial

  const weightMin = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const weightMax = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightStep = 0.5
  const weightUnitLabel =
    unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial

  const handleUnitSwitch = (nextUnit: BmrUnitSystem) => {
    if (nextUnit === unit) return
    const parsedH = Number(heightInput.trim())
    const parsedW = Number(weightInput.trim())

    const convertedH =
      Number.isFinite(parsedH) && parsedH > 0
        ? convertHeightValue(parsedH, unit, nextUnit)
        : nextUnit === 'metric'
          ? 175
          : 68.9
    const convertedW =
      Number.isFinite(parsedW) && parsedW > 0
        ? convertWeightValue(parsedW, unit, nextUnit)
        : nextUnit === 'metric'
          ? 70
          : 154.3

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

  const applyPreset = (preset: BmrPreset) => {
    setUnit(preset.unit)
    setGender(preset.gender)
    setAgeInput(String(preset.age))
    setHeightInput(String(preset.height))
    setWeightInput(String(preset.weight))
    setActivityLevel(preset.activityLevel)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
    setFormula('mifflin')
  }

  const data = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const sliderAgeVal = clamp(
    Number.isFinite(Number(ageInput)) && ageInput.trim() !== ''
      ? Number(ageInput)
      : MIN_AGE,
    MIN_AGE,
    MAX_AGE
  )
  const sliderHeightVal = clamp(
    Number.isFinite(Number(heightInput)) && heightInput.trim() !== ''
      ? Number(heightInput)
      : heightMin,
    heightMin,
    heightMax
  )
  const sliderWeightVal = clamp(
    Number.isFinite(Number(weightInput)) && weightInput.trim() !== ''
      ? Number(weightInput)
      : weightMin,
    weightMin,
    weightMax
  )

  const copyReportText = useMemo(() => {
    if (!data) return ''
    const genderLabel = data.gender === 'male' ? ui.male : ui.female
    const lines = [
      ui.reportHeader,
      `${ui.formulaLabel}: ${ui.formulaShortNames[data.formula]}`,
      `${ui.genderLabel}: ${genderLabel} | ${ui.ageLabel}: ${data.age} ${ui.ageUnit}`,
      `${ui.heightLabel}: ${data.heightCm} cm (${data.heightIn} in) | ${ui.weightLabel}: ${data.weightKg} kg (${data.weightLb} lb)`,
      `${ui.activityLabel}: ${ui.activityNames[data.activityLevel]}`,
      `BMR: ${data.bmr} ${ui.kcalPerDay} (${ui.kcalPerHour(data.hourlyBmr)})`,
      `TDEE: ${data.tdee} ${ui.kcalPerDay}`,
      `${ui.goalMeta.lose.title} (${ui.goalMeta.lose.badge}): ${data.goals.lose.calories} ${ui.kcalPerDay}`,
      `${ui.goalMeta.maintain.title} (${ui.goalMeta.maintain.badge}): ${data.goals.maintain.calories} ${ui.kcalPerDay}`,
      `${ui.goalMeta.gain.title} (${ui.goalMeta.gain.badge}): ${data.goals.gain.calories} ${ui.kcalPerDay}`,
    ]
    return lines.join('\n')
  }, [data, ui])

  const goalCardStyles: Record<
    BmrGoalId,
    {
      icon: typeof TrendingDown
      card: string
      badge: string
      valueText: string
    }
  > = {
    lose: {
      icon: TrendingDown,
      card: 'border-sky-200 dark:border-sky-800/80 bg-sky-50/50 dark:bg-sky-950/20',
      badge:
        'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      valueText: 'text-sky-600 dark:text-sky-400',
    },
    maintain: {
      icon: Scale,
      card: 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/20',
      badge:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      valueText: 'text-emerald-600 dark:text-emerald-400',
    },
    gain: {
      icon: TrendingUp,
      card: 'border-amber-200 dark:border-amber-800/80 bg-amber-50/50 dark:bg-amber-950/20',
      badge:
        'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      valueText: 'text-amber-600 dark:text-amber-400',
    },
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar: Presets + Reset + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {BMR_PRESETS.map(preset => (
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
              text={copyReportText}
              label={ui.copySummary}
              className="border border-gray-200 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </h2>
          </div>

          {/* Row 1: Gender, Unit System, Formula */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Gender */}
            <div>
              <span className="label text-xs">{ui.genderLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  aria-pressed={gender === 'male'}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                    gender === 'male'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.male}
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  aria-pressed={gender === 'female'}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                    gender === 'female'
                      ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.female}
                </button>
              </div>
            </div>

            {/* Unit System */}
            <div>
              <span className="label text-xs">{ui.unitLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  aria-pressed={unit === 'metric'}
                  className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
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
                  className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    unit === 'imperial'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.imperialBtn}
                </button>
              </div>
            </div>

            {/* Formula Switch */}
            <div>
              <span className="label text-xs">{ui.formulaLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                {(['mifflin', 'harris_benedict'] as const).map(fId => (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => setFormula(fId)}
                    aria-pressed={formula === fId}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors truncate ${
                      formula === fId
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                    title={ui.formulaNames[fId]}
                  >
                    {ui.formulaNames[fId]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Age, Height, Weight (Number + Slider Sync) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Age */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="bmr-age" className="label text-xs mb-0">
                  {ui.ageLabel} ({ui.ageUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {MIN_AGE}–{MAX_AGE} {ui.ageUnit}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="bmr-age"
                  type="number"
                  min={MIN_AGE}
                  max={MAX_AGE}
                  step={1}
                  value={ageInput}
                  onChange={e => setAgeInput(e.target.value)}
                  className={`input-field font-mono w-24 flex-shrink-0 ${
                    calcError === 'invalid_age'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.ageLabel} slider`}
                  min={MIN_AGE}
                  max={MAX_AGE}
                  step={1}
                  value={sliderAgeVal}
                  onChange={e => setAgeInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Height */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="bmr-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({heightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {heightMin}–{heightMax} {heightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="bmr-height"
                  type="number"
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className={`input-field font-mono w-24 flex-shrink-0 ${
                    calcError === 'invalid_height'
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

            {/* Weight */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="bmr-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({weightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {weightMin}–{weightMax} {weightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="bmr-weight"
                  type="number"
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  className={`input-field font-mono w-24 flex-shrink-0 ${
                    calcError === 'invalid_weight'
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
          </div>

          {/* Row 3: 5 Activity Levels */}
          <div className="space-y-2">
            <label className="label text-xs">{ui.activityLabel}</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {BMR_ACTIVITY_LEVELS.map(level => {
                const isSelected = activityLevel === level.id
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setActivityLevel(level.id)}
                    aria-pressed={isSelected}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/35 ring-2 ring-brand-500/20'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        isSelected
                          ? 'text-brand-700 dark:text-brand-300'
                          : 'text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      {ui.activityNames[level.id]}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                      {ui.activityDescs[level.id]}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {calcError && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{ui.errors[calcError]}</span>
          </div>
        )}

        {/* Main Results */}
        {data && (
          <>
            {/* Top KPI Cards: Large BMR & TDEE + Activity Burn */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* BMR */}
              <div className="card p-5 sm:p-6 space-y-2 border-brand-200/80 dark:border-brand-800/70 bg-brand-50/30 dark:bg-brand-950/15">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {ui.bmrCardTitle}
                  </span>
                  <HeartPulse className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold font-mono text-brand-600 dark:text-brand-400 tracking-tight">
                  {data.bmr.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.bmrCardSub} · {ui.kcalPerHour(data.hourlyBmr)}
                </p>
              </div>

              {/* TDEE */}
              <div className="card p-5 sm:p-6 space-y-2 border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/15">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {ui.tdeeCardTitle}
                  </span>
                  <Flame className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {data.tdee.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.tdeeCardSub(data.activityFactor)}
                </p>
              </div>

              {/* Activity Burn */}
              <div className="card p-5 sm:p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {ui.activityBurnTitle}
                  </span>
                  <Activity className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tracking-tight">
                  +{data.activityBurn.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.activityBurnSub(data.activitySharePercent)}
                </p>
              </div>
            </div>

            {/* 3 Goal Calorie Recommendation Cards */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.goalsTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.goalsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.goalList.map(goal => {
                  const meta = ui.goalMeta[goal.id]
                  const style = goalCardStyles[goal.id]
                  const Icon = style.icon
                  const showLowWarning =
                    goal.id === 'lose' &&
                    (goal.calories < data.bmr || goal.calories < 1200)

                  return (
                    <div
                      key={goal.id}
                      className={`rounded-xl border p-4 sm:p-5 space-y-2.5 ${style.card}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                          <Icon className="w-4 h-4" />
                          {meta.title}
                        </span>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${style.badge}`}
                        >
                          {meta.badge}
                        </span>
                      </div>

                      <div className={`text-3xl font-extrabold font-mono ${style.valueText}`}>
                        {goal.calories.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                          {ui.kcalPerDay}
                        </span>
                      </div>

                      <div className="text-xs font-mono text-gray-600 dark:text-gray-400">
                        {goal.deltaKcal === 0
                          ? '±0 kcal'
                          : `${goal.deltaKcal > 0 ? '+' : ''}${goal.deltaKcal} kcal`}
                      </div>

                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {meta.desc}
                      </p>

                      {showLowWarning && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/50 rounded-lg px-2.5 py-1.5 leading-snug">
                          {ui.lowCalorieWarning}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Formula Comparison + 5-Tier Activity Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Formula Comparison & Energy Breakdown */}
              <div className="card p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.formulaCompareTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.formulaCompareSub}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['mifflin', 'harris_benedict'] as const).map(fId => {
                    const isActive = data.formula === fId
                    const val =
                      fId === 'mifflin' ? data.mifflinBmr : data.harrisBenedictBmr
                    return (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => setFormula(fId)}
                        className={`text-left p-3.5 rounded-xl border transition-all space-y-1.5 ${
                          isActive
                            ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                            {ui.formulaShortNames[fId]}
                          </span>
                          {isActive && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-brand-600 text-white">
                              {ui.activeBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                          {val.toLocaleString()}{' '}
                          <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                            {ui.kcalPerDay}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                          {ui.formulaDescs[fId]}
                        </p>
                      </button>
                    )
                  })}
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.formulaDiffLabel(data.formulaDiffKcal)}
                </p>

                {/* Stacked Bar: BMR vs Activity */}
                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {ui.tdeeBarLabel}: {data.tdee.toLocaleString()} kcal
                    </span>
                    <span className="font-mono text-gray-500 dark:text-gray-400">
                      {data.bmrSharePercent}% / {data.activitySharePercent}%
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                    <div
                      className="h-full bg-brand-500 transition-all duration-300"
                      style={{ width: `${data.bmrSharePercent}%` }}
                      title={`${ui.bmrBarLabel}: ${data.bmr} kcal`}
                    />
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${data.activitySharePercent}%` }}
                      title={`${ui.activitySliceLabel}: ${data.activityBurn} kcal`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                      {ui.bmrBarLabel}: {data.bmr} kcal
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      {ui.activitySliceLabel}: {data.activityBurn} kcal
                    </span>
                  </div>
                </div>

                {/* Substituted Formula Expression */}
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 font-mono break-all">
                  {ui.equationUsedLabel}:{' '}
                  {data.formula === 'mifflin'
                    ? data.gender === 'male'
                      ? ui.equationMifflinMale(data.weightKg, data.heightCm, data.age)
                      : ui.equationMifflinFemale(data.weightKg, data.heightCm, data.age)
                    : data.gender === 'male'
                      ? ui.equationHbMale(data.weightKg, data.heightCm, data.age)
                      : ui.equationHbFemale(data.weightKg, data.heightCm, data.age)}{' '}
                  = {data.rawBmr.toFixed(1)} kcal
                </div>
              </div>

              {/* 5-Tier Activity Level TDEE Table */}
              <div className="card p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.activityTableTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.activityTableSub}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 text-left">
                        <th className="py-2 pr-3 font-medium">{ui.colActivity}</th>
                        <th className="py-2 px-2 font-medium text-right">{ui.colTdee}</th>
                        <th className="py-2 px-2 font-medium text-right">{ui.colCut}</th>
                        <th className="py-2 pl-2 font-medium text-right">{ui.colBulk}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {data.activityComparisons.map(row => (
                        <tr
                          key={row.id}
                          onClick={() => setActivityLevel(row.id)}
                          className={`cursor-pointer transition-colors ${
                            row.isSelected
                              ? 'bg-brand-50/70 dark:bg-brand-950/35 font-semibold text-brand-700 dark:text-brand-300'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-800/40 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          <td className="py-2.5 pr-3">{ui.activityNames[row.id]}</td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            {row.tdee.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-sky-600 dark:text-sky-400">
                            {row.loseCalories.toLocaleString()}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-amber-600 dark:text-amber-400">
                            {row.gainCalories.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Comparison Note with Daily Calorie Calculator & Related Tools */}
        <div className="card p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-brand-500" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.comparisonTitle}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {ui.comparisonBody1}
          </p>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {ui.comparisonBody2}
          </p>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {ui.relatedToolsLabel}:
            </span>
            <Link
              to="/misc/daily-calorie-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition-colors"
            >
              <span>{ui.linkDailyCalorie}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/weight-loss-plan-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkWeightLoss}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/exercise-calorie-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkExercise}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/bmi-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkBmi}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Reference Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/50 px-4 py-3 flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <span>{ui.disclaimerText}</span>
        </div>
      </div>
    </ToolPage>
  )
}
