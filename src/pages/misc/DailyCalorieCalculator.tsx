import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ACTIVITY_LEVELS,
  GOAL_CALORIE_DELTA,
  MAX_AGE,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  parseAndCalculateDailyCalories,
  type ActivityLevelId,
  type BiologicalGender,
  type CalorieGoalId,
  type DailyCalorieErrorCode,
} from '../../lib/dailyCalorieCalculator'
import {
  Activity,
  AlertCircle,
  Flame,
  HeartPulse,
  Info,
  RotateCcw,
  Scale,
  TrendingDown,
  TrendingUp,
  User,
  Utensils,
} from 'lucide-react'

interface ProfilePreset {
  id: 'office_male' | 'office_female' | 'fitness_enthusiast'
  gender: BiologicalGender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevelId
}

const PROFILE_PRESETS: readonly ProfilePreset[] = [
  {
    id: 'office_male',
    gender: 'male',
    age: 28,
    heightCm: 175,
    weightKg: 70,
    activityLevel: 'light',
  },
  {
    id: 'office_female',
    gender: 'female',
    age: 26,
    heightCm: 163,
    weightKg: 54,
    activityLevel: 'sedentary',
  },
  {
    id: 'fitness_enthusiast',
    gender: 'male',
    age: 30,
    heightCm: 178,
    weightKg: 75,
    activityLevel: 'active',
  },
] as const

const DEFAULT_PROFILE = PROFILE_PRESETS[0]

export default function DailyCalorieCalculator() {
  const { language } = useI18n()

  const [gender, setGender] = useState<BiologicalGender>(DEFAULT_PROFILE.gender)
  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_PROFILE.age))
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PROFILE.heightCm))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PROFILE.weightKg))
  const [activityLevel, setActivityLevel] = useState<ActivityLevelId>(
    DEFAULT_PROFILE.activityLevel
  )
  const [selectedGoal, setSelectedGoal] = useState<CalorieGoalId>('maintain')

  const result = useMemo(
    () =>
      parseAndCalculateDailyCalories({
        gender,
        age: ageInput,
        heightCm: heightInput,
        weightKg: weightInput,
        activityLevel,
      }),
    [gender, ageInput, heightInput, weightInput, activityLevel]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Body Metrics & Activity Level',
        presetsLabel: 'Quick Presets',
        presetNames: {
          office_male: 'Adult Male (175cm / 70kg)',
          office_female: 'Adult Female (163cm / 54kg)',
          fitness_enthusiast: 'Active Athlete (178cm / 75kg)',
        } as Record<ProfilePreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        genderLabel: 'Biological Sex',
        male: 'Male',
        female: 'Female',
        ageLabel: 'Age',
        ageUnit: 'yrs',
        ageHint: `${MIN_AGE}–${MAX_AGE} yrs`,
        heightLabel: 'Height',
        heightUnit: 'cm',
        heightHint: `${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm`,
        weightLabel: 'Weight',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`,
        activityLabel: 'Daily Activity Level',
        activityNames: {
          sedentary: 'Sedentary (×1.2)',
          light: 'Lightly Active (×1.375)',
          moderate: 'Moderately Active (×1.55)',
          active: 'Very Active (×1.725)',
          very_active: 'Extra Active (×1.9)',
        } as Record<ActivityLevelId, string>,
        activityDescs: {
          sedentary: 'Desk job, little or no structured exercise',
          light: 'Light exercise or sports 1–3 days/week',
          moderate: 'Moderate exercise or sports 3–5 days/week',
          active: 'Hard exercise or sports 6–7 days/week',
          very_active: 'Very intense training, physical job, or 2×/day workouts',
        } as Record<ActivityLevelId, string>,
        kcalPerDay: 'kcal/day',
        bmrTitle: 'Basal Metabolic Rate (BMR)',
        bmrSubtitle: 'Resting energy needed to sustain vital functions',
        tdeeTitle: 'Total Daily Energy Expenditure (TDEE)',
        tdeeSubtitle: (factor: number) => `BMR × ${factor} activity multiplier`,
        activityBurnTitle: 'Activity Expenditure',
        activityBurnSubtitle: 'Extra calories burned beyond BMR',
        comparisonTitle: 'BMR vs. TDEE Comparison',
        comparisonSubtitle: 'Mifflin-St Jeor equation breakdown',
        bmrBarLabel: 'BMR (Basal Metabolism)',
        tdeeBarLabel: 'TDEE (Total Daily Burn)',
        activitySliceLabel: 'Daily Activity Burn',
        formulaLabel: 'Formula',
        formulaMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        formulaFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        activityScaleTitle: 'TDEE Across All 5 Activity Levels',
        goalsTitle: 'Daily Calorie Targets',
        goalsSubtitle: 'Click any goal card to inspect its macronutrient split below',
        goalMeta: {
          lose: {
            title: 'Weight Loss',
            badge: `TDEE − ${GOAL_CALORIE_DELTA}`,
            desc: 'Mild-to-moderate deficit (~0.45 kg/week)',
          },
          maintain: {
            title: 'Maintain Weight',
            badge: 'TDEE',
            desc: 'Balanced intake to keep current weight',
          },
          gain: {
            title: 'Weight Gain',
            badge: `TDEE + ${GOAL_CALORIE_DELTA}`,
            desc: 'Controlled surplus for lean mass gain',
          },
        } as Record<CalorieGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          'This target falls below your BMR or 1,200 kcal/day; avoid aggressive deficits without medical guidance.',
        macrosTitle: 'Macronutrient Ratio & Grams (50% / 25% / 25%)',
        macrosSubtitle: (goalTitle: string, kcal: number) =>
          `${goalTitle} · ${kcal.toLocaleString()} kcal/day`,
        macroNames: {
          carbs: 'Carbohydrates',
          protein: 'Protein',
          fat: 'Fat',
        } as Record<'carbs' | 'protein' | 'fat', string>,
        macroUnitG: 'g',
        macroPerGram: (k: number) => `${k} kcal/g`,
        macroNote:
          'Standard balanced split: 50% Carbohydrates (4 kcal/g), 25% Protein (4 kcal/g), 25% Fat (9 kcal/g).',
        disclaimerTitle: 'Reference Disclaimer',
        disclaimerText:
          'Calculated using the Mifflin-St Jeor formula. Individual metabolism, body composition, and health status vary—results are for reference only and cannot replace professional nutritional or medical advice.',
        errors: {
          invalid_gender: 'Please select a valid biological sex (Male or Female).',
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE} years.`,
          invalid_height: `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`,
          invalid_weight: `Please enter a valid weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`,
          invalid_activity: 'Please select a valid activity level.',
        } as Record<DailyCalorieErrorCode, string>,
        reportHeader: 'Daily Calorie & Macro Report (Mifflin-St Jeor)',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '身体データと活動レベル',
        presetsLabel: 'クイック入力',
        presetNames: {
          office_male: '成人男性（175cm / 70kg）',
          office_female: '成人女性（163cm / 54kg）',
          fitness_enthusiast: '高活動アスリート（178cm / 75kg）',
        } as Record<ProfilePreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        genderLabel: '性別',
        male: '男性',
        female: '女性',
        ageLabel: '年齢',
        ageUnit: '歳',
        ageHint: `${MIN_AGE}〜${MAX_AGE} 歳`,
        heightLabel: '身長',
        heightUnit: 'cm',
        heightHint: `${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm`,
        weightLabel: '体重',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg`,
        activityLabel: '身体活動レベル',
        activityNames: {
          sedentary: '座り仕事中心（×1.2）',
          light: '軽い運動（×1.375）',
          moderate: '中程度の運動（×1.55）',
          active: '高い活動量（×1.725）',
          very_active: '非常に高い活動量（×1.9）',
        } as Record<ActivityLevelId, string>,
        activityDescs: {
          sedentary: 'デスクワーク中心で、定期的な運動はほとんどしない',
          light: '週 1〜3 日の軽い運動やスポーツ',
          moderate: '週 3〜5 日の中程度の運動やトレーニング',
          active: '週 6〜7 日のハードな運動やスポーツ',
          very_active: '毎日の激しいトレーニング・肉体労働・1日2回の運動',
        } as Record<ActivityLevelId, string>,
        kcalPerDay: 'kcal/日',
        bmrTitle: '基礎代謝量 (BMR)',
        bmrSubtitle: '安静時に生命維持のために消費される最小エネルギー',
        tdeeTitle: '1日の総消費カロリー (TDEE)',
        tdeeSubtitle: (factor: number) => `BMR × 活動係数 ${factor}`,
        activityBurnTitle: '活動消費カロリー',
        activityBurnSubtitle: '基礎代謝に加えて活動で消費する熱量',
        comparisonTitle: 'BMR と TDEE の比較バー',
        comparisonSubtitle: 'Mifflin-St Jeor 式によるエネルギー内訳',
        bmrBarLabel: 'BMR（基礎代謝量）',
        tdeeBarLabel: 'TDEE（総消費カロリー）',
        activitySliceLabel: '日常活動による消費',
        formulaLabel: '計算式',
        formulaMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        formulaFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        activityScaleTitle: '5段階の活動レベル別 TDEE 比較',
        goalsTitle: '目的別の目標摂取カロリー',
        goalsSubtitle: 'カードをクリックすると下の三大栄養素内訳が切り替わります',
        goalMeta: {
          lose: {
            title: '減量目標',
            badge: `TDEE − ${GOAL_CALORIE_DELTA}`,
            desc: '緩やかな減量ペース（約 0.45 kg/週の目安）',
          },
          maintain: {
            title: '体重維持',
            badge: 'TDEE',
            desc: '現在の体重をキープする標準摂取量',
          },
          gain: {
            title: '増量目標',
            badge: `TDEE + ${GOAL_CALORIE_DELTA}`,
            desc: '筋力アップ・増量向けのエネルギー余剰',
          },
        } as Record<CalorieGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          '目標値が BMR または 1,200 kcal/日を下回っています。極端なカロリー制限は避け、専門家にご相談ください。',
        macrosTitle: '三大栄養素の比率・グラム数（50% / 25% / 25%）',
        macrosSubtitle: (goalTitle: string, kcal: number) =>
          `${goalTitle} · ${kcal.toLocaleString()} kcal/日`,
        macroNames: {
          carbs: '炭水化物',
          protein: 'タンパク質',
          fat: '脂質',
        } as Record<'carbs' | 'protein' | 'fat', string>,
        macroUnitG: 'g',
        macroPerGram: (k: number) => `${k} kcal/g`,
        macroNote:
          'バランス配分（PFC = 50% / 25% / 25%）：炭水化物・タンパク質は 4 kcal/g、脂質は 9 kcal/g で換算。',
        disclaimerTitle: 'ご注意事項',
        disclaimerText:
          '本ツールは Mifflin-St Jeor 式に基づく参考値を算出します。体組成や健康状態により個人差があるため、結果は参考情報としてご活用ください。専門的な栄養・医療指導の代替にはなりません。',
        errors: {
          invalid_gender: '性別（男性・女性）を正しく選択してください。',
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で有効な数値を入力してください。`,
          invalid_height: `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で有効な数値を入力してください。`,
          invalid_weight: `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で有効な数値を入力してください。`,
          invalid_activity: '有効な活動レベルを選択してください。',
        } as Record<DailyCalorieErrorCode, string>,
        reportHeader: '1日の必要カロリー・PFCバランス計算結果 (Mifflin-St Jeor)',
      }
    }

    return {
      inputTitle: '身体参数与日常活动水平',
      presetsLabel: '快捷示例',
      presetNames: {
        office_male: '成年男性（175cm / 70kg）',
        office_female: '成年女性（163cm / 54kg）',
        fitness_enthusiast: '高频健身（178cm / 75kg）',
      } as Record<ProfilePreset['id'], string>,
      resetBtn: '恢复默认',
      copySummary: '复制结果报告',
      genderLabel: '生理性别',
      male: '男',
      female: '女',
      ageLabel: '年龄',
      ageUnit: '岁',
      ageHint: `${MIN_AGE}–${MAX_AGE} 岁`,
      heightLabel: '身高',
      heightUnit: 'cm',
      heightHint: `${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm`,
      weightLabel: '体重',
      weightUnit: 'kg',
      weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`,
      activityLabel: '活动水平（决定 TDEE 系数）',
      activityNames: {
        sedentary: '久坐（×1.2）',
        light: '轻度活动（×1.375）',
        moderate: '中度活动（×1.55）',
        active: '高度活动（×1.725）',
        very_active: '极高活动（×1.9）',
      } as Record<ActivityLevelId, string>,
      activityDescs: {
        sedentary: '办公室久坐，几乎不进行规律运动',
        light: '每周轻度运动或步行锻炼 1–3 天',
        moderate: '每周中等强度运动或健身 3–5 天',
        active: '每周高强度训练或体育运动 6–7 天',
        very_active: '高强度体力劳动、专业训练或每日两次运动',
      } as Record<ActivityLevelId, string>,
      kcalPerDay: 'kcal/天',
      bmrTitle: '基础代谢率 (BMR)',
      bmrSubtitle: '静息状态下维持呼吸心跳等基本生命活动所需最低热量',
      tdeeTitle: '每日总热量消耗 (TDEE)',
      tdeeSubtitle: (factor: number) => `BMR × ${factor} 活动系数`,
      activityBurnTitle: '日常活动额外消耗',
      activityBurnSubtitle: 'TDEE 与 BMR 的差值',
      comparisonTitle: 'BMR 与 TDEE 对比条形图',
      comparisonSubtitle: '基于 Mifflin-St Jeor 公式测算',
      bmrBarLabel: 'BMR（基础代谢率）',
      tdeeBarLabel: 'TDEE（每日总消耗）',
      activitySliceLabel: '活动消耗部分',
      formulaLabel: '计算公式',
      formulaMale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
      formulaFemale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
      activityScaleTitle: '5 档活动水平 TDEE 对比',
      goalsTitle: '三档目标每日热量卡片',
      goalsSubtitle: '点击任意目标卡片，可在下方切换查看对应三大营养素克数',
      goalMeta: {
        lose: {
          title: '减重目标',
          badge: `TDEE − ${GOAL_CALORIE_DELTA}`,
          desc: '温和热量缺口（约每周减重 0.45 kg）',
        },
        maintain: {
          title: '维持体重',
          badge: 'TDEE',
          desc: '收支平衡，保持当前体重水平',
        },
        gain: {
          title: '增重目标',
          badge: `TDEE + ${GOAL_CALORIE_DELTA}`,
          desc: '适度热量盈余，支持增肌与增重',
        },
      } as Record<CalorieGoalId, { title: string; badge: string; desc: string }>,
      lowCalorieWarning:
        '该减重热量低于您的 BMR 或 1,200 kcal/天，不建议长期采用过低热量饮食，请先咨询专业营养师或医生。',
      macrosTitle: '三大营养素占比与克数（50% / 25% / 25%）',
      macrosSubtitle: (goalTitle: string, kcal: number) =>
        `${goalTitle} · ${kcal.toLocaleString()} kcal/天`,
      macroNames: {
        carbs: '碳水化合物',
        protein: '蛋白质',
        fat: '脂肪',
      } as Record<'carbs' | 'protein' | 'fat', string>,
      macroUnitG: 'g',
      macroPerGram: (k: number) => `${k} kcal/g`,
      macroNote:
        '按常见均衡供能比 50% / 25% / 25% 拆分：碳水化合物与蛋白质按 4 kcal/g 换算，脂肪按 9 kcal/g 换算。',
      disclaimerTitle: '结果参考声明',
      disclaimerText:
        '本工具按 Mifflin-St Jeor 公式测算基础代谢率与每日消耗。个体肌肉量、代谢差异与健康状况各不相同，结果仅供参考，不能替代专业营养建议或医疗诊断。',
      errors: {
        invalid_gender: '请选择有效的生理性别（男 / 女）。',
        invalid_age: `请输入 ${MIN_AGE}–${MAX_AGE} 岁之间的有效年龄。`,
        invalid_height: `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`,
        invalid_weight: `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重。`,
        invalid_activity: '请选择有效的活动水平档位。',
      } as Record<DailyCalorieErrorCode, string>,
      reportHeader: '每日热量需求与营养素拆分报告 (Mifflin-St Jeor)',
    }
  }, [language])

  const applyPreset = (preset: ProfilePreset) => {
    setGender(preset.gender)
    setAgeInput(String(preset.age))
    setHeightInput(String(preset.heightCm))
    setWeightInput(String(preset.weightKg))
    setActivityLevel(preset.activityLevel)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PROFILE)
    setSelectedGoal('maintain')
  }

  const calcError = 'error' in result ? result.error : null
  const calcData = 'data' in result ? result.data : null

  const activeGoalPlan = useMemo(() => {
    if (!calcData) return null
    return calcData.goals[selectedGoal]
  }, [calcData, selectedGoal])

  const copyReportText = useMemo(() => {
    if (!calcData || !activeGoalPlan) return ''
    const d = calcData
    const sexLabel = d.gender === 'male' ? ui.male : ui.female
    const lines = [
      ui.reportHeader,
      `${ui.genderLabel}: ${sexLabel} | ${ui.ageLabel}: ${d.age} ${ui.ageUnit} | ${ui.heightLabel}: ${d.heightCm} ${ui.heightUnit} | ${ui.weightLabel}: ${d.weightKg} ${ui.weightUnit}`,
      `${ui.activityLabel}: ${ui.activityNames[d.activityLevel]}`,
      `${ui.bmrTitle}: ${d.bmr} ${ui.kcalPerDay}`,
      `${ui.tdeeTitle}: ${d.tdee} ${ui.kcalPerDay}`,
      ...d.goalList.map(g => {
        const meta = ui.goalMeta[g.id]
        return `- ${meta.title} (${meta.badge}): ${g.calories} ${ui.kcalPerDay} [C ${g.macros.carbs.grams}g / P ${g.macros.protein.grams}g / F ${g.macros.fat.grams}g]`
      }),
    ]
    return lines.join('\n')
  }, [calcData, activeGoalPlan, ui])

  const macroStyles = {
    carbs: {
      bar: 'bg-sky-500',
      stroke: '#0ea5e9',
      dot: 'bg-sky-500',
      badge: 'text-sky-600 dark:text-sky-400',
      card: 'border-sky-200/80 dark:border-sky-800/70 bg-sky-50/50 dark:bg-sky-950/20',
    },
    protein: {
      bar: 'bg-emerald-500',
      stroke: '#10b981',
      dot: 'bg-emerald-500',
      badge: 'text-emerald-600 dark:text-emerald-400',
      card: 'border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20',
    },
    fat: {
      bar: 'bg-amber-500',
      stroke: '#f59e0b',
      dot: 'bg-amber-500',
      badge: 'text-amber-600 dark:text-amber-400',
      card: 'border-amber-200/80 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20',
    },
  } as const

  const goalCardStyles: Record<
    CalorieGoalId,
    {
      icon: typeof TrendingDown
      activeBorder: string
      badge: string
      valueText: string
    }
  > = {
    lose: {
      icon: TrendingDown,
      activeBorder:
        'border-sky-500 ring-2 ring-sky-500/20 bg-sky-50/60 dark:bg-sky-950/25',
      badge:
        'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      valueText: 'text-sky-600 dark:text-sky-400',
    },
    maintain: {
      icon: Scale,
      activeBorder:
        'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/60 dark:bg-emerald-950/25',
      badge:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      valueText: 'text-emerald-600 dark:text-emerald-400',
    },
    gain: {
      icon: TrendingUp,
      activeBorder:
        'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/60 dark:bg-amber-950/25',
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
            {PROFILE_PRESETS.map(preset => (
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Gender */}
            <div>
              <label className="label text-xs">{ui.genderLabel}</label>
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

            {/* Age */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="dcc-age" className="label text-xs mb-0">
                  {ui.ageLabel} ({ui.ageUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.ageHint}
                </span>
              </div>
              <input
                id="dcc-age"
                type="number"
                min={MIN_AGE}
                max={MAX_AGE}
                step={1}
                value={ageInput}
                onChange={e => setAgeInput(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_age'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>

            {/* Height */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="dcc-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({ui.heightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.heightHint}
                </span>
              </div>
              <input
                id="dcc-height"
                type="number"
                min={MIN_HEIGHT_CM}
                max={MAX_HEIGHT_CM}
                step={0.5}
                value={heightInput}
                onChange={e => setHeightInput(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_height'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>

            {/* Weight */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="dcc-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({ui.weightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint}
                </span>
              </div>
              <input
                id="dcc-weight"
                type="number"
                min={MIN_WEIGHT_KG}
                max={MAX_WEIGHT_KG}
                step={0.5}
                value={weightInput}
                onChange={e => setWeightInput(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_weight'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>
          </div>

          {/* Activity Level Selector */}
          <div className="space-y-2">
            <label className="label text-xs flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              <span>{ui.activityLabel}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {ACTIVITY_LEVELS.map(level => {
                const active = activityLevel === level.id
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => setActivityLevel(level.id)}
                    aria-pressed={active}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1 ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        active
                          ? 'text-brand-700 dark:text-brand-300'
                          : 'text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {ui.activityNames[level.id]}
                    </span>
                    <span className="text-[11px] leading-snug text-gray-500 dark:text-gray-400">
                      {ui.activityDescs[level.id]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Validation Error State */}
        {calcError ? (
          <div
            role="alert"
            className="card p-4 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-center gap-3 text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">{ui.errors[calcError]}</span>
          </div>
        ) : calcData ? (
          <>
            {/* Top Summary Metrics: BMR, TDEE, Activity Burn */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.bmrTitle}
                  </span>
                  <HeartPulse className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.bmr.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.bmrSubtitle}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.tdeeTitle}
                  </span>
                  <Flame className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {calcData.tdee.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.tdeeSubtitle(calcData.activityFactor)}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.activityBurnTitle}
                  </span>
                  <Activity className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  +{calcData.activityBurn.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.activityBurnSubtitle} ({calcData.activitySharePercent}%)
                </p>
              </div>
            </div>

            {/* BMR vs TDEE Bar Chart + 5-Tier Activity Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* BMR vs TDEE Comparison Chart */}
              <div className="card p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.comparisonTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.comparisonSubtitle}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* BMR Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {ui.bmrBarLabel}
                      </span>
                      <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                        {calcData.bmr.toLocaleString()} kcal ({calcData.bmrSharePercent}%)
                      </span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500 transition-all duration-300"
                        style={{ width: `${calcData.bmrSharePercent}%` }}
                      />
                    </div>
                  </div>

                  {/* TDEE Stacked Bar (BMR + Activity Burn) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {ui.tdeeBarLabel}
                      </span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {calcData.tdee.toLocaleString()} kcal (100%)
                      </span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                      <div
                        className="h-full bg-brand-500 transition-all duration-300"
                        style={{ width: `${calcData.bmrSharePercent}%` }}
                        title={`${ui.bmrBarLabel}: ${calcData.bmr} kcal`}
                      />
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${calcData.activitySharePercent}%` }}
                        title={`${ui.activitySliceLabel}: ${calcData.activityBurn} kcal`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                        {ui.bmrBarLabel}: {calcData.bmr} kcal
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        {ui.activitySliceLabel}: {calcData.activityBurn} kcal
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.formulaLabel}:{' '}
                  {calcData.gender === 'male'
                    ? ui.formulaMale(
                        calcData.weightKg,
                        calcData.heightCm,
                        calcData.age
                      )
                    : ui.formulaFemale(
                        calcData.weightKg,
                        calcData.heightCm,
                        calcData.age
                      )}{' '}
                  = {calcData.rawBmr.toFixed(1)} kcal
                </div>
              </div>

              {/* 5 Activity Levels Comparison */}
              <div className="card p-5 sm:p-6 space-y-4">
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.activityScaleTitle}
                </h3>
                <div className="space-y-3">
                  {calcData.activityComparisons.map(item => {
                    const maxTdee =
                      calcData.activityComparisons[
                        calcData.activityComparisons.length - 1
                      ].tdee
                    const widthPct = maxTdee > 0 ? (item.tdee / maxTdee) * 100 : 0
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={
                              item.isSelected
                                ? 'font-semibold text-brand-600 dark:text-brand-400'
                                : 'text-gray-600 dark:text-gray-400'
                            }
                          >
                            {ui.activityNames[item.id]}
                          </span>
                          <span
                            className={`font-mono ${
                              item.isSelected
                                ? 'font-bold text-brand-600 dark:text-brand-400'
                                : 'text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {item.tdee.toLocaleString()} kcal
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              item.isSelected
                                ? 'bg-brand-500'
                                : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Goal Calorie Cards */}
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
                {calcData.goalList.map(goal => {
                  const meta = ui.goalMeta[goal.id]
                  const style = goalCardStyles[goal.id]
                  const Icon = style.icon
                  const isSelected = selectedGoal === goal.id
                  const isTooLow =
                    goal.id === 'lose' &&
                    (goal.calories < calcData.bmr || goal.calories < 1200)

                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => setSelectedGoal(goal.id)}
                      aria-pressed={isSelected}
                      className={`p-4 rounded-xl border text-left transition-all flex flex-col gap-3 ${
                        isSelected
                          ? style.activeBorder
                          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${style.valueText}`} />
                          <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                            {meta.title}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-mono border ${style.badge}`}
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

                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {meta.desc}
                      </p>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-200/70 dark:border-gray-800 text-xs">
                        <div>
                          <div className="text-[11px] text-gray-400 dark:text-gray-500">
                            {ui.macroNames.carbs}
                          </div>
                          <div className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                            {goal.macros.carbs.grams}
                            {ui.macroUnitG}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-gray-400 dark:text-gray-500">
                            {ui.macroNames.protein}
                          </div>
                          <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            {goal.macros.protein.grams}
                            {ui.macroUnitG}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-gray-400 dark:text-gray-500">
                            {ui.macroNames.fat}
                          </div>
                          <div className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                            {goal.macros.fat.grams}
                            {ui.macroUnitG}
                          </div>
                        </div>
                      </div>

                      {isTooLow && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-2.5 py-1.5 leading-snug">
                          {ui.lowCalorieWarning}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Macronutrient Breakdown Chart */}
            {activeGoalPlan && (
              <div className="card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <Utensils className="w-4 h-4 text-brand-500" />
                      <span>{ui.macrosTitle}</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.macrosSubtitle(
                        ui.goalMeta[activeGoalPlan.id].title,
                        activeGoalPlan.calories
                      )}
                    </p>
                  </div>

                  {/* Goal Switch Tabs */}
                  <div className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/80">
                    {calcData.goalList.map(goal => (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => setSelectedGoal(goal.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          selectedGoal === goal.id
                            ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                      >
                        {ui.goalMeta[goal.id].title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stacked Proportion Bar */}
                <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                  {activeGoalPlan.macros.items.map(item => (
                    <div
                      key={item.key}
                      className={`${macroStyles[item.key].bar} h-full transition-all duration-300`}
                      style={{ width: `${item.percent}%` }}
                      title={`${ui.macroNames[item.key]}: ${item.percent}% (${item.grams}${ui.macroUnitG})`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  {/* Donut Chart */}
                  <div className="lg:col-span-4 flex items-center justify-center">
                    <div className="relative w-44 h-44">
                      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                        <circle
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="16"
                          className="text-gray-100 dark:text-gray-800"
                        />
                        {(() => {
                          const circumference = 2 * Math.PI * 46
                          let offset = 0
                          return activeGoalPlan.macros.items.map(item => {
                            const segmentLength = circumference * item.ratio
                            const dashArray = `${segmentLength} ${circumference - segmentLength}`
                            const dashOffset = -offset
                            offset += segmentLength
                            return (
                              <circle
                                key={item.key}
                                cx="60"
                                cy="60"
                                r="46"
                                fill="none"
                                stroke={macroStyles[item.key].stroke}
                                strokeWidth="16"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                              />
                            )
                          })
                        })()}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                          {activeGoalPlan.calories.toLocaleString()}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.kcalPerDay}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Nutrient Cards */}
                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {activeGoalPlan.macros.items.map(item => {
                      const s = macroStyles[item.key]
                      return (
                        <div
                          key={item.key}
                          className={`p-4 rounded-xl border ${s.card} flex flex-col gap-2`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
                              <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                              {ui.macroNames[item.key]}
                            </span>
                            <span className={`text-xs font-mono font-semibold ${s.badge}`}>
                              {item.percent}%
                            </span>
                          </div>

                          <div className={`text-3xl font-extrabold font-mono ${s.badge}`}>
                            {item.grams}
                            <span className="text-sm font-normal ml-0.5">
                              {ui.macroUnitG}
                            </span>
                          </div>

                          <div className="h-2 w-full rounded-full bg-white/80 dark:bg-gray-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${s.bar}`}
                              style={{ width: `${item.percent}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400">
                            <span>{item.calories.toLocaleString()} kcal</span>
                            <span>{ui.macroPerGram(item.kcalPerGram)}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
                  {ui.macroNote}
                </p>
              </div>
            )}

            {/* Disclaimer */}
            <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/60 flex items-start gap-3">
              <Info className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.disclaimerTitle}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {ui.disclaimerText}
                </p>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </ToolPage>
  )
}
