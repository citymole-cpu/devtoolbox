import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ACTIVITY_LEVEL_CONFIGS,
  BASE_ML_PER_KG_MAX,
  BASE_ML_PER_KG_MIN,
  CLIMATE_EXTRA_ML,
  CUP_VOLUME_ML,
  MAX_EXERCISE_MINUTES,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_EXERCISE_MINUTES,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  SPECIAL_CONDITION_EXTRA_ML,
  calculateWaterIntake,
  convertWeightValue,
  type ActivityLevel,
  type ClimateCondition,
  type ScheduleSlotId,
  type SpecialCondition,
  type WaterIntakeErrorCode,
  type WeightUnit,
} from '../../lib/waterIntakeCalculator'
import {
  Activity,
  AlertCircle,
  Clock,
  Droplets,
  Flame,
  Info,
  RotateCcw,
  Scale,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react'

interface QuickPreset {
  id: 'office_adult' | 'active_runner' | 'hot_outdoor' | 'imperial_gym'
  unit: WeightUnit
  weight: string
  activityLevel: ActivityLevel
  exerciseMinutes: string
  climate: ClimateCondition
  specialCondition: SpecialCondition
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'office_adult',
    unit: 'metric',
    weight: '65',
    activityLevel: 'sedentary',
    exerciseMinutes: '0',
    climate: 'temperate',
    specialCondition: 'none',
  },
  {
    id: 'active_runner',
    unit: 'metric',
    weight: '70',
    activityLevel: 'moderate',
    exerciseMinutes: '45',
    climate: 'temperate',
    specialCondition: 'none',
  },
  {
    id: 'hot_outdoor',
    unit: 'metric',
    weight: '60',
    activityLevel: 'light',
    exerciseMinutes: '30',
    climate: 'hot_dry',
    specialCondition: 'none',
  },
  {
    id: 'imperial_gym',
    unit: 'imperial',
    weight: '165',
    activityLevel: 'intense',
    exerciseMinutes: '60',
    climate: 'temperate',
    specialCondition: 'none',
  },
] as const

const DEFAULT_PRESET = QUICK_PRESETS[1]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function CupVisualIcon({ fillRatio }: { fillRatio: number }) {
  const clamped = clamp(fillRatio, 0, 1)
  const waterHeight = clamped * 20
  const waterY = 25 - waterHeight
  return (
    <svg
      viewBox="0 0 28 32"
      className="w-7 h-8 flex-shrink-0"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="cup-clip-shape">
          <path d="M4 5 L24 5 L21.5 26 C21.3 27.4 20.1 28.5 18.7 28.5 L9.3 28.5 C7.9 28.5 6.7 27.4 6.5 26 Z" />
        </clipPath>
      </defs>
      <path
        d="M4 5 L24 5 L21.5 26 C21.3 27.4 20.1 28.5 18.7 28.5 L9.3 28.5 C7.9 28.5 6.7 27.4 6.5 26 Z"
        className="fill-sky-50 dark:fill-sky-950/30 stroke-sky-300 dark:stroke-sky-700"
        strokeWidth="1.5"
      />
      {clamped > 0 && (
        <rect
          x="3"
          y={waterY}
          width="22"
          height={waterHeight + 5}
          clipPath="url(#cup-clip-shape)"
          className="fill-sky-500/85 dark:fill-sky-400/85"
        />
      )}
    </svg>
  )
}

export default function WaterIntakeCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<WeightUnit>(DEFAULT_PRESET.unit)
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_PRESET.weight)
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(DEFAULT_PRESET.activityLevel)
  const [exerciseMinutesInput, setExerciseMinutesInput] = useState<string>(
    DEFAULT_PRESET.exerciseMinutes
  )
  const [climate, setClimate] = useState<ClimateCondition>(DEFAULT_PRESET.climate)
  const [specialCondition, setSpecialCondition] = useState<SpecialCondition>(
    DEFAULT_PRESET.specialCondition
  )

  const result = useMemo(
    () =>
      calculateWaterIntake({
        unit,
        weight: weightInput,
        activityLevel,
        exerciseMinutes: exerciseMinutesInput,
        climate,
        specialCondition,
      }),
    [unit, weightInput, activityLevel, exerciseMinutesInput, climate, specialCondition]
  )

  const minWeight = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const maxWeight = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightSliderMin = unit === 'metric' ? 30 : 66
  const weightSliderMax = unit === 'metric' ? 160 : 350

  const weightSliderValue = useMemo(() => {
    const n = Number(weightInput)
    return Number.isFinite(n)
      ? clamp(Math.round(n), weightSliderMin, weightSliderMax)
      : unit === 'metric'
        ? 65
        : 145
  }, [weightInput, unit, weightSliderMin, weightSliderMax])

  const exerciseSliderValue = useMemo(() => {
    const n = Number(exerciseMinutesInput)
    return Number.isFinite(n) ? clamp(Math.round(n), 0, 180) : 0
  }, [exerciseMinutesInput])

  const handleUnitChange = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return
    const parsed = Number(weightInput.trim())
    if (weightInput.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertWeightValue(parsed, unit, nextUnit, 1)
      setWeightInput(String(converted))
    }
    setUnit(nextUnit)
  }

  const handleActivityChange = (nextLevel: ActivityLevel) => {
    const prevDefault = ACTIVITY_LEVEL_CONFIGS[activityLevel].defaultMinutes
    const currentNum = Number(exerciseMinutesInput.trim())
    if (
      exerciseMinutesInput.trim() === '' ||
      (Number.isFinite(currentNum) && currentNum === prevDefault)
    ) {
      setExerciseMinutesInput(String(ACTIVITY_LEVEL_CONFIGS[nextLevel].defaultMinutes))
    }
    setActivityLevel(nextLevel)
  }

  const applyPreset = (preset: QuickPreset) => {
    setUnit(preset.unit)
    setWeightInput(preset.weight)
    setActivityLevel(preset.activityLevel)
    setExerciseMinutesInput(preset.exerciseMinutes)
    setClimate(preset.climate)
    setSpecialCondition(preset.specialCondition)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Body Weight & Daily Factors',
        presetsLabel: 'Quick Presets',
        presetNames: {
          office_adult: '65 kg · Desk Job',
          active_runner: '70 kg · Moderate Exercise (45m)',
          hot_outdoor: '60 kg · Hot & Dry Climate',
          imperial_gym: '165 lb · Intense Workout (60m)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        unitLabel: 'Weight Unit',
        metricLabel: 'Metric (kg)',
        imperialLabel: 'Imperial (lb)',
        weightLabel: 'Body Weight',
        weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
        convertedWeight: (val: number, u: string) => `≈ ${val} ${u}`,
        activityLabel: 'Activity Level',
        activityOptions: {
          sedentary: {
            title: 'Sedentary',
            desc: 'Desk work, minimal movement (+0 ml base)',
          },
          light: {
            title: 'Light Activity',
            desc: `Casual walking / light chores (+${ACTIVITY_LEVEL_CONFIGS.light.baseExtraMl} ml base)`,
          },
          moderate: {
            title: 'Moderate Exercise',
            desc: `Jogging, cycling, gym (+${ACTIVITY_LEVEL_CONFIGS.moderate.baseExtraMl} ml base)`,
          },
          intense: {
            title: 'Intense Training',
            desc: `HIIT, heavy cardio, long sports (+${ACTIVITY_LEVEL_CONFIGS.intense.baseExtraMl} ml base)`,
          },
        } as Record<ActivityLevel, { title: string; desc: string }>,
        exerciseMinutesLabel: 'Daily Exercise Duration',
        exerciseMinutesUnit: 'min/day',
        exerciseMinutesHint: `${MIN_EXERCISE_MINUTES}–${MAX_EXERCISE_MINUTES} min`,
        exerciseRateHint: (rate: number, extra: number) =>
          `+${rate} ml/min → +${extra} ml`,
        climateLabel: 'Climate & Environment',
        climateOptions: {
          temperate: {
            title: 'Temperate / Indoor',
            desc: 'Normal temperature & humidity (+0 ml)',
          },
          hot_dry: {
            title: 'Hot / Dry Climate',
            desc: `High heat, dry air, or outdoor sun (+${CLIMATE_EXTRA_ML.hot_dry} ml)`,
          },
        } as Record<ClimateCondition, { title: string; desc: string }>,
        specialLabel: 'Special Physiological State (General Reference)',
        specialOptions: {
          none: {
            title: 'None / General Adult',
            desc: '+0 ml',
          },
          pregnant: {
            title: 'Pregnancy',
            desc: `+${SPECIAL_CONDITION_EXTRA_ML.pregnant} ml/day (general reference)`,
          },
          lactating: {
            title: 'Lactation / Breastfeeding',
            desc: `+${SPECIAL_CONDITION_EXTRA_ML.lactating} ml/day (general reference)`,
          },
        } as Record<SpecialCondition, { title: string; desc: string }>,
        specialNote:
          'Pregnancy and lactation additions are general reference values only; follow prenatal/pediatric medical guidance.',
        heroTitle: 'Recommended Daily Water Intake',
        rangeLabel: 'Recommended Range',
        cupsLabel: `250 ml Cups`,
        cupsValue: (exact: number, rounded: number) => `${exact} cups (≈ ${rounded} full)`,
        cupsRange: (minC: number, maxC: number) => `${minC}–${maxC} cups/day`,
        breakdownTitle: 'Intake Breakdown',
        baseLabel: `Base (${BASE_ML_PER_KG_MIN}–${BASE_ML_PER_KG_MAX} ml/kg)`,
        activityExtraLabel: 'Activity & Exercise Bonus',
        climateExtraLabel: 'Climate Adjustment',
        specialExtraLabel: 'Special State Reference',
        totalLabel: 'Daily Target Total',
        cupsCardTitle: 'Cup Visualization (250 ml / cup)',
        cupsCardSub: (exact: number) =>
          `Equivalent to ${exact} standard 250 ml glasses throughout the day`,
        scheduleTitle: 'Suggested Time-of-Day Hydration Schedule',
        scheduleSubtitle:
          'Spread intake evenly across the day to support absorption and avoid overloading before sleep',
        colSlot: 'Period',
        colTime: 'Suggested Time',
        colShare: 'Share',
        colAmount: 'Volume',
        colCups: '250 ml Cups',
        colTip: 'Hydration Tip',
        totalRowLabel: 'Daily Total',
        slots: {
          wake_up: {
            name: 'After Waking Up',
            tip: 'Rehydrate after overnight sleep and support morning metabolism',
          },
          morning: {
            name: 'Morning',
            tip: 'Sip steadily during morning focus or work blocks',
          },
          lunch: {
            name: 'Around Lunch',
            tip: 'Drink ~30 min before or after lunch; avoid gulping large amounts with meals',
          },
          afternoon: {
            name: 'Afternoon',
            tip: 'Peak hydration window (especially around workouts or dry office air)',
          },
          dinner: {
            name: 'Around Dinner',
            tip: 'Replenish late-day fluids without straining digestion',
          },
          bedtime: {
            name: 'Before Bed (1–2h prior)',
            tip: 'Small sips 1–2 hours before sleep to minimize nighttime awakenings',
          },
        } as Record<ScheduleSlotId, { name: string; tip: string }>,
        disclaimerTitle: 'Health & Hydration Reference Note',
        disclaimerText:
          'Thirst sensation and urine color (pale straw yellow indicates good hydration) are also important indicators. About 20% of daily fluid may come from soups, fruits, and food. Individuals with kidney disease, heart failure, or fluid-restricted conditions must follow their doctor’s advice.',
        errors: {
          invalid_unit: 'Unsupported weight unit selected.',
          empty_weight: 'Please enter your body weight to calculate daily water intake.',
          invalid_weight: 'Please enter a valid numeric weight.',
          non_positive_weight: 'Body weight must be greater than 0.',
          weight_out_of_range: `Please enter a weight between ${minWeight} and ${maxWeight} ${unit === 'metric' ? 'kg' : 'lb'}.`,
          invalid_exercise_minutes: 'Please enter a valid number of exercise minutes.',
          exercise_minutes_out_of_range: `Exercise duration must be between ${MIN_EXERCISE_MINUTES} and ${MAX_EXERCISE_MINUTES} minutes/day.`,
          invalid_activity_level: 'Invalid activity level selected.',
          invalid_climate: 'Invalid climate option selected.',
          invalid_special_condition: 'Invalid physiological state option selected.',
        } as Record<WaterIntakeErrorCode, string>,
        reportTitle: 'Daily Water Intake Report',
        reportWeight: 'Body Weight',
        reportActivity: 'Activity',
        reportClimate: 'Climate',
        reportSpecial: 'Special State',
        reportRecommended: 'Recommended Daily Intake',
        reportRange: 'Base-Adjusted Range',
        reportSchedule: 'Suggested Schedule',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '体重と生活条件の設定',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          office_adult: '65 kg · デスクワーク',
          active_runner: '70 kg · 中強度の運動 (45分)',
          hot_outdoor: '60 kg · 高温・乾燥環境',
          imperial_gym: '165 lb · 高強度トレーニング (60分)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        unitLabel: '体重の単位',
        metricLabel: 'メートル法 (kg)',
        imperialLabel: 'ヤード・ポンド法 (lb)',
        weightLabel: '体重',
        weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
        convertedWeight: (val: number, u: string) => `換算 ≈ ${val} ${u}`,
        activityLabel: '活動レベル',
        activityOptions: {
          sedentary: {
            title: '座り仕事中心',
            desc: 'デスクワーク中心・運動少なめ (+0 ml)',
          },
          light: {
            title: '軽度の活動',
            desc: `通勤歩行・軽い家事など (+${ACTIVITY_LEVEL_CONFIGS.light.baseExtraMl} ml)`,
          },
          moderate: {
            title: '中強度の運動',
            desc: `ジョギング・自転車・ジム等 (+${ACTIVITY_LEVEL_CONFIGS.moderate.baseExtraMl} ml)`,
          },
          intense: {
            title: '高強度の運動',
            desc: `HIIT・持久系スポーツ・重労働 (+${ACTIVITY_LEVEL_CONFIGS.intense.baseExtraMl} ml)`,
          },
        } as Record<ActivityLevel, { title: string; desc: string }>,
        exerciseMinutesLabel: '1日の運動時間',
        exerciseMinutesUnit: '分/日',
        exerciseMinutesHint: `${MIN_EXERCISE_MINUTES}–${MAX_EXERCISE_MINUTES} 分`,
        exerciseRateHint: (rate: number, extra: number) =>
          `+${rate} ml/分 → +${extra} ml`,
        climateLabel: '気候・環境',
        climateOptions: {
          temperate: {
            title: '温暖・通常環境',
            desc: '一般的な気温・湿度 (+0 ml)',
          },
          hot_dry: {
            title: '高温・乾燥環境',
            desc: `猛暑・乾燥・屋外活動など (+${CLIMATE_EXTRA_ML.hot_dry} ml)`,
          },
        } as Record<ClimateCondition, { title: string; desc: string }>,
        specialLabel: '特別な状態（一般的な目安）',
        specialOptions: {
          none: {
            title: '該当なし',
            desc: '+0 ml',
          },
          pregnant: {
            title: '妊娠中',
            desc: `+${SPECIAL_CONDITION_EXTRA_ML.pregnant} ml/日（一般目安）`,
          },
          lactating: {
            title: '授乳中',
            desc: `+${SPECIAL_CONDITION_EXTRA_ML.lactating} ml/日（一般目安）`,
          },
        } as Record<SpecialCondition, { title: string; desc: string }>,
        specialNote:
          '妊娠中・授乳中の追加量は一般的な参考値です。実際の摂取量は産婦人科・小児科医の指導に従ってください。',
        heroTitle: '1日の推奨水分摂取量',
        rangeLabel: '推奨レンジ',
        cupsLabel: 'コップ換算 (250 ml)',
        cupsValue: (exact: number, rounded: number) => `${exact} 杯 (約 ${rounded} 杯)`,
        cupsRange: (minC: number, maxC: number) => `${minC}–${maxC} 杯/日`,
        breakdownTitle: '算出内訳',
        baseLabel: `基礎必要量 (${BASE_ML_PER_KG_MIN}–${BASE_ML_PER_KG_MAX} ml/kg)`,
        activityExtraLabel: '活動・運動による追加',
        climateExtraLabel: '気候・環境による追加',
        specialExtraLabel: '特別な状態（参考追加）',
        totalLabel: '1日の合計目標',
        cupsCardTitle: 'コップ視覚化（1杯 = 250 ml）',
        cupsCardSub: (exact: number) =>
          `1日あたり 250 ml のコップ約 ${exact} 杯分に相当します`,
        scheduleTitle: '時間帯別おすすめ飲水スケジュール',
        scheduleSubtitle:
          '一度に大量に飲まず、起床から就寝前までこまめに分けて補給するのが効果的です',
        colSlot: '時間帯',
        colTime: '目安時刻',
        colShare: '割合',
        colAmount: '飲水量',
        colCups: '250 ml 換算',
        colTip: 'ポイント',
        totalRowLabel: '1日合計',
        slots: {
          wake_up: {
            name: '起床後',
            tip: '睡眠中の発汗を補い、朝の巡りを整えます',
          },
          morning: {
            name: '午前中',
            tip: '仕事や学習の合間に少しずつこまめに補給',
          },
          lunch: {
            name: '昼食前後',
            tip: '食事の30分前後にコップ1杯程度（食事中の大量摂取は控えめに）',
          },
          afternoon: {
            name: '午後',
            tip: '活動量や空調による乾燥に合わせてしっかり補給するメイン時間帯',
          },
          dinner: {
            name: '夕食前後',
            tip: '日中の不足分を補い、消化を妨げない量にとどめます',
          },
          bedtime: {
            name: '就寝前（1〜2時間前）',
            tip: '夜間覚醒を防ぐため、寝る1〜2時間前に少量をゆっくり飲みます',
          },
        } as Record<ScheduleSlotId, { name: string; tip: string }>,
        disclaimerTitle: '健康・水分補給に関するご注意',
        disclaimerText:
          '喉の渇きや尿の色（薄い淡黄色が適切な水分状態の目安）も重要なサインです。なお、腎臓病・心不全など水分制限が必要な疾患がある方は、必ずかかりつけ医の指示に従ってください。',
        errors: {
          invalid_unit: '未対応の体重単位です。',
          empty_weight: '体重を入力してください。',
          invalid_weight: '有効な数値を入力してください。',
          non_positive_weight: '体重は 0 より大きい値を入力してください。',
          weight_out_of_range: `体重は ${minWeight}〜${maxWeight} ${unit === 'metric' ? 'kg' : 'lb'} の範囲で入力してください。`,
          invalid_exercise_minutes: '有効な運動時間を入力してください。',
          exercise_minutes_out_of_range: `運動時間は ${MIN_EXERCISE_MINUTES}〜${MAX_EXERCISE_MINUTES} 分の範囲で入力してください。`,
          invalid_activity_level: '無効な活動レベルが選択されています。',
          invalid_climate: '無効な気候オプションが選択されています。',
          invalid_special_condition: '無効な状態オプションが選択されています。',
        } as Record<WaterIntakeErrorCode, string>,
        reportTitle: '1日の推奨水分摂取量レポート',
        reportWeight: '体重',
        reportActivity: '活動レベル',
        reportClimate: '気候',
        reportSpecial: '特別な状態',
        reportRecommended: '1日の推奨摂取量',
        reportRange: '推奨レンジ',
        reportSchedule: '時間帯別配分',
      }
    }

    return {
      inputTitle: '体重与日常条件设置',
      presetsLabel: '快捷预设',
      presetNames: {
        office_adult: '65 kg · 久坐办公',
        active_runner: '70 kg · 中度运动 (45分钟)',
        hot_outdoor: '60 kg · 炎热干燥环境',
        imperial_gym: '165 lb · 高强度训练 (60分钟)',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      unitLabel: '体重单位',
      metricLabel: '公制 (kg)',
      imperialLabel: '英制 (lb)',
      weightLabel: '当前体重',
      weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
      convertedWeight: (val: number, u: string) => `约合 ${val} ${u}`,
      activityLabel: '活动水平',
      activityOptions: {
        sedentary: {
          title: '久坐少动',
          desc: '室内办公为主、日常走动较少 (+0 ml)',
        },
        light: {
          title: '轻度活动',
          desc: `日常步行、家务或轻松拉伸 (+${ACTIVITY_LEVEL_CONFIGS.light.baseExtraMl} ml)`,
        },
        moderate: {
          title: '中度运动',
          desc: `慢跑、骑行、健身房训练等 (+${ACTIVITY_LEVEL_CONFIGS.moderate.baseExtraMl} ml)`,
        },
        intense: {
          title: '高强度运动',
          desc: `HIIT、长跑耐力、高汗量体力活动 (+${ACTIVITY_LEVEL_CONFIGS.intense.baseExtraMl} ml)`,
        },
      } as Record<ActivityLevel, { title: string; desc: string }>,
      exerciseMinutesLabel: '每日运动时长',
      exerciseMinutesUnit: '分钟/天',
      exerciseMinutesHint: `${MIN_EXERCISE_MINUTES}–${MAX_EXERCISE_MINUTES} 分钟`,
      exerciseRateHint: (rate: number, extra: number) =>
        `按 ${rate} ml/分钟 → 追加 +${extra} ml`,
      climateLabel: '气候与环境',
      climateOptions: {
        temperate: {
          title: '温和环境',
          desc: '常温室内或温湿度适宜环境 (+0 ml)',
        },
        hot_dry: {
          title: '炎热 / 干燥',
          desc: `高温闷热、干燥暖气/空调或户外日晒 (+${CLIMATE_EXTRA_ML.hot_dry} ml)`,
        },
      } as Record<ClimateCondition, { title: string; desc: string }>,
      specialLabel: '特殊生理状态（一般性参考）',
      specialOptions: {
        none: {
          title: '无特殊状态',
          desc: '+0 ml',
        },
        pregnant: {
          title: '孕期',
          desc: `+${SPECIAL_CONDITION_EXTRA_ML.pregnant} ml/天（一般性参考）`,
        },
        lactating: {
          title: '哺乳期',
          desc: `+${SPECIAL_CONDITION_EXTRA_ML.lactating} ml/天（一般性参考）`,
        },
      } as Record<SpecialCondition, { title: string; desc: string }>,
      specialNote: '孕期与哺乳期追加量仅为一般性参考，具体饮水及营养需求请以产科或儿科医嘱为准。',
      heroTitle: '每日推荐饮水量',
      rangeLabel: '建议区间',
      cupsLabel: '折合 250 ml 水杯',
      cupsValue: (exact: number, rounded: number) => `${exact} 杯（约 ${rounded} 满杯）`,
      cupsRange: (minC: number, maxC: number) => `${minC}–${maxC} 杯/天`,
      breakdownTitle: '饮水量构成明细',
      baseLabel: `基础量 (${BASE_ML_PER_KG_MIN}–${BASE_ML_PER_KG_MAX} ml/kg)`,
      activityExtraLabel: '活动与运动追加',
      climateExtraLabel: '气候环境追加',
      specialExtraLabel: '特殊状态参考追加',
      totalLabel: '每日推荐总量',
      cupsCardTitle: '水杯可视化（每杯 250 ml）',
      cupsCardSub: (exact: number) => `全天约需饮用 ${exact} 杯 250 ml 标准水杯`,
      scheduleTitle: '建议分时段饮水表',
      scheduleSubtitle: '建议少量多次、均匀分配至全天，避免一次性猛灌或睡前大量饮水',
      colSlot: '时段',
      colTime: '建议时间',
      colShare: '占比',
      colAmount: '建议饮水量',
      colCups: '250 ml 杯数',
      colTip: '饮水建议',
      totalRowLabel: '全天合计',
      slots: {
        wake_up: {
          name: '起床后',
          tip: '补充夜间隐性失水，唤醒身体代谢与循环',
        },
        morning: {
          name: '上午',
          tip: '工作或学习间隙少量多次补水，保持专注状态',
        },
        lunch: {
          name: '午餐前后',
          tip: '餐前约 30 分钟或餐后适量饮水，避免边吃边大量喝水',
        },
        afternoon: {
          name: '下午',
          tip: '全天主要补水时段，适合结合运动或干燥办公环境补水',
        },
        dinner: {
          name: '晚餐前后',
          tip: '补充下午消耗的水分，避免临近睡前一次喝太多',
        },
        bedtime: {
          name: '睡前（1–2 小时）',
          tip: '睡前 1–2 小时小口抿饮即可，减少起夜影响睡眠',
        },
      } as Record<ScheduleSlotId, { name: string; tip: string }>,
      disclaimerTitle: '健康参考与注意事项',
      disclaimerText:
        '口渴感、尿液颜色（清亮淡黄色通常说明水分充足）也是重要参考；日常汤水、蔬果与食物本身也可提供部分水分。肾脏疾病、心脏疾病或需限制液体摄入的患者请严格遵医嘱。',
      errors: {
        invalid_unit: '不支持的体重单位。',
        empty_weight: '请输入体重以计算每日推荐饮水量。',
        invalid_weight: '请输入有效的数字体重。',
        non_positive_weight: '体重必须大于 0。',
        weight_out_of_range: `体重需在 ${minWeight}–${maxWeight} ${unit === 'metric' ? 'kg' : 'lb'} 之间。`,
        invalid_exercise_minutes: '请输入有效的运动时长。',
        exercise_minutes_out_of_range: `每日运动时长需在 ${MIN_EXERCISE_MINUTES}–${MAX_EXERCISE_MINUTES} 分钟之间。`,
        invalid_activity_level: '无效的活动水平选项。',
        invalid_climate: '无效的气候选项。',
        invalid_special_condition: '无效的特殊状态选项。',
      } as Record<WaterIntakeErrorCode, string>,
      reportTitle: '每日饮水量计算报告',
      reportWeight: '体重',
      reportActivity: '活动水平',
      reportClimate: '气候环境',
      reportSpecial: '特殊状态',
      reportRecommended: '每日推荐总量',
      reportRange: '建议区间',
      reportSchedule: '分时段饮水建议',
    }
  }, [language, minWeight, maxWeight, unit])

  const summaryText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const lines = [
      ui.reportTitle,
      `${ui.reportWeight}: ${d.weightKg} kg (${d.weightLb} lb)`,
      `${ui.reportActivity}: ${ui.activityOptions[d.activityLevel].title} (${d.exerciseMinutes} ${ui.exerciseMinutesUnit})`,
      `${ui.reportClimate}: ${ui.climateOptions[d.climate].title}`,
      `${ui.reportSpecial}: ${ui.specialOptions[d.specialCondition].title}`,
      `${ui.reportRecommended}: ${d.totalRecommendedMl} ml (${d.totalRecommendedLiters} L / ${d.cupsExact} × 250ml)`,
      `${ui.reportRange}: ${d.totalMinMl}–${d.totalMaxMl} ml (${d.totalMinLiters}–${d.totalMaxLiters} L)`,
      '',
      `${ui.reportSchedule}:`,
      ...d.schedule.map(
        item =>
          `- ${ui.slots[item.id].name} (${item.timeWindow}): ${item.ml} ml (${item.percentage}% / ${item.cups} × 250ml)`
      ),
    ]
    return lines.join('\n')
  }, [result, ui])

  const calcError = 'error' in result ? result.error : null
  const isWeightError =
    calcError === 'empty_weight' ||
    calcError === 'invalid_weight' ||
    calcError === 'non_positive_weight' ||
    calcError === 'weight_out_of_range'
  const isExerciseError =
    calcError === 'invalid_exercise_minutes' || calcError === 'exercise_minutes_out_of_range'

  const cupIcons = useMemo(() => {
    if (!result.ok) return []
    const exact = result.data.cupsExact
    const totalCount = Math.min(24, Math.max(1, Math.ceil(exact)))
    return Array.from({ length: totalCount }, (_, i) => {
      const remaining = exact - i
      return clamp(remaining, 0, 1)
    })
  }, [result])

  const activityCfg = ACTIVITY_LEVEL_CONFIGS[activityLevel]
  const currentExerciseNum = Number.isFinite(Number(exerciseMinutesInput))
    ? Math.max(0, Number(exerciseMinutesInput))
    : 0
  const previewExerciseExtra = Math.round(currentExerciseNum * activityCfg.mlPerMinute)

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <section className="card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-sky-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {result.ok && (
                <CopyButton
                  text={summaryText}
                  label={ui.copyReport}
                  className="border border-gray-200 dark:border-gray-700"
                />
              )}
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-full text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Weight & Unit + Exercise Duration */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Weight + Unit */}
            <div className="lg:col-span-6 space-y-3 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="water-weight"
                  className="label text-xs mb-0 inline-flex items-center gap-1.5"
                >
                  <Scale className="w-3.5 h-3.5 text-sky-500" />
                  {ui.weightLabel}
                </label>
                <div
                  role="group"
                  aria-label={ui.unitLabel}
                  className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => handleUnitChange('metric')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      unit === 'metric'
                        ? 'bg-sky-500 text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {ui.metricLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitChange('imperial')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      unit === 'imperial'
                        ? 'bg-sky-500 text-white'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {ui.imperialLabel}
                  </button>
                </div>
              </div>

              <div className="relative">
                <input
                  id="water-weight"
                  type="number"
                  min={minWeight}
                  max={maxWeight}
                  step="0.5"
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  className={`input-field font-mono pr-12 ${
                    isWeightError
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                  {unit === 'metric' ? 'kg' : 'lb'}
                </span>
              </div>

              <input
                aria-label={`${ui.weightLabel} slider`}
                type="range"
                min={weightSliderMin}
                max={weightSliderMax}
                step={1}
                value={weightSliderValue}
                onChange={e => setWeightInput(e.target.value)}
                className="w-full accent-sky-500 cursor-pointer"
              />

              <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                <span>{ui.weightHint(minWeight, maxWeight, unit === 'metric' ? 'kg' : 'lb')}</span>
                {result.ok && (
                  <span>
                    {unit === 'metric'
                      ? ui.convertedWeight(result.data.weightLb, 'lb')
                      : ui.convertedWeight(result.data.weightKg, 'kg')}
                  </span>
                )}
              </div>
            </div>

            {/* Exercise Duration */}
            <div className="lg:col-span-6 space-y-3 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="water-exercise-min"
                  className="label text-xs mb-0 inline-flex items-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  {ui.exerciseMinutesLabel}
                </label>
                <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                  {ui.exerciseMinutesHint}
                </span>
              </div>

              <div className="relative">
                <input
                  id="water-exercise-min"
                  type="number"
                  min={MIN_EXERCISE_MINUTES}
                  max={MAX_EXERCISE_MINUTES}
                  step={5}
                  value={exerciseMinutesInput}
                  onChange={e => setExerciseMinutesInput(e.target.value)}
                  className={`input-field font-mono pr-16 ${
                    isExerciseError
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.exerciseMinutesUnit}
                </span>
              </div>

              <input
                aria-label={`${ui.exerciseMinutesLabel} slider`}
                type="range"
                min={0}
                max={180}
                step={5}
                value={exerciseSliderValue}
                onChange={e => setExerciseMinutesInput(e.target.value)}
                className="w-full accent-sky-500 cursor-pointer"
              />

              <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500">
                <span>0–180 min slider</span>
                <span className="font-mono text-sky-600 dark:text-sky-400">
                  {ui.exerciseRateHint(activityCfg.mlPerMinute, previewExerciseExtra)}
                </span>
              </div>
            </div>
          </div>

          {/* Activity Level */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              {ui.activityLabel}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(['sedentary', 'light', 'moderate', 'intense'] as const).map(level => {
                const selected = activityLevel === level
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleActivityChange(level)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-sky-400 dark:hover:border-sky-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.activityOptions[level].title}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          selected ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-700'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {ui.activityOptions[level].desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Climate & Special Physiological Condition */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Climate */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400 inline-flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                {ui.climateLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['temperate', 'hot_dry'] as const).map(item => {
                  const selected = climate === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setClimate(item)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-sky-400 dark:hover:border-sky-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {ui.climateOptions[item].title}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            selected ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-700'
                          }`}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {ui.climateOptions[item].desc}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Special State */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-600 dark:text-gray-400 inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-violet-500" />
                {ui.specialLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['none', 'pregnant', 'lactating'] as const).map(item => {
                  const selected = specialCondition === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSpecialCondition(item)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-sky-400 dark:hover:border-sky-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {ui.specialOptions[item].title}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            selected ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-700'
                          }`}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {ui.specialOptions[item].desc}
                      </p>
                    </button>
                  )
                })}
              </div>
              {specialCondition !== 'none' && (
                <p className="text-xs text-violet-600 dark:text-violet-400">
                  {ui.specialNote}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Error Alert */}
        {calcError && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-medium">{ui.errors[calcError]}</div>
          </div>
        )}

        {/* Results */}
        {result.ok && (
          <>
            {/* Hero Result + Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Hero Intake Card */}
              <section className="card lg:col-span-5 flex flex-col justify-between bg-gradient-to-br from-sky-50/90 to-cyan-50/60 dark:from-sky-950/40 dark:to-cyan-950/20 border-sky-200 dark:border-sky-900/70">
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    {ui.heroTitle}
                  </div>
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-sky-600 dark:text-sky-400">
                      {result.data.totalRecommendedMl.toLocaleString()}
                    </span>
                    <span className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      ml
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-sm font-mono font-semibold bg-white/80 dark:bg-gray-900/70 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300">
                      {result.data.totalRecommendedLiters} L
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-5 mt-5 border-t border-sky-200/70 dark:border-sky-800/60">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.rangeLabel}
                    </div>
                    <div className="text-sm font-semibold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                      {result.data.totalMinMl.toLocaleString()}–
                      {result.data.totalMaxMl.toLocaleString()} ml
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {result.data.totalMinLiters}–{result.data.totalMaxLiters} L
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.cupsLabel}
                    </div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                      {ui.cupsValue(result.data.cupsExact, result.data.cupsRounded)}
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {ui.cupsRange(result.data.cupsMin, result.data.cupsMax)}
                    </div>
                  </div>
                </div>
              </section>

              {/* Breakdown Card */}
              <section className="card lg:col-span-7 space-y-4">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.breakdownTitle}
                </h2>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                    <div>
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {ui.baseLabel}
                      </span>
                      <span className="ml-2 text-xs font-mono text-gray-400">
                        ({result.data.weightKg} kg)
                      </span>
                    </div>
                    <div className="text-right font-mono">
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {result.data.baseRecommendedMl.toLocaleString()} ml
                      </span>
                      <span className="block text-[11px] text-gray-400">
                        {result.data.baseMinMl.toLocaleString()}–
                        {result.data.baseMaxMl.toLocaleString()} ml
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                    <div>
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {ui.activityExtraLabel}
                      </span>
                      <span className="ml-2 text-xs text-gray-400">
                        ({ui.activityOptions[result.data.activityLevel].title} ·{' '}
                        {result.data.exerciseMinutes} min)
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      +{result.data.activityExtraMl.toLocaleString()} ml
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                    <div>
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {ui.climateExtraLabel}
                      </span>
                      <span className="ml-2 text-xs text-gray-400">
                        ({ui.climateOptions[result.data.climate].title})
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                      +{result.data.climateExtraMl.toLocaleString()} ml
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                    <div>
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {ui.specialExtraLabel}
                      </span>
                      <span className="ml-2 text-xs text-gray-400">
                        ({ui.specialOptions[result.data.specialCondition].title})
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                      +{result.data.specialConditionExtraMl.toLocaleString()} ml
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {ui.totalLabel}
                    </span>
                    <span className="font-mono text-base font-bold text-sky-600 dark:text-sky-400">
                      {result.data.totalRecommendedMl.toLocaleString()} ml (
                      {result.data.totalRecommendedLiters} L)
                    </span>
                  </div>
                </div>
              </section>
            </div>

            {/* Cup Visualization */}
            <section className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.cupsCardTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.cupsCardSub(result.data.cupsExact)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                  {result.data.cupsExact} × {CUP_VOLUME_ML} ml
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {cupIcons.map((fillRatio, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center gap-1"
                    title={`#${index + 1}: ${Math.round(fillRatio * CUP_VOLUME_ML)} ml`}
                  >
                    <CupVisualIcon fillRatio={fillRatio} />
                    <span className="text-[10px] font-mono text-gray-400">
                      {index + 1}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Time-of-Day Hydration Schedule Table */}
            <section className="card space-y-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-500" />
                  {ui.scheduleTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.scheduleSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium">{ui.colSlot}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.colTime}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colShare}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colAmount}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colCups}</th>
                      <th className="py-2.5 pl-3 font-medium">{ui.colTip}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.data.schedule.map(slot => (
                      <tr
                        key={slot.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {ui.slots[slot.id].name}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {slot.timeWindow}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-600 dark:text-gray-400">
                          {slot.percentage}%
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-right text-sky-600 dark:text-sky-400 whitespace-nowrap">
                          {slot.ml} ml
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {slot.cups}
                        </td>
                        <td className="py-2.5 pl-3 text-xs text-gray-500 dark:text-gray-400 min-w-[220px]">
                          {ui.slots[slot.id].tip}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 font-semibold">
                      <td className="py-2.5 pr-3 text-gray-900 dark:text-gray-100">
                        {ui.totalRowLabel}
                      </td>
                      <td className="py-2.5 px-3" />
                      <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-700 dark:text-gray-300">
                        100%
                      </td>
                      <td className="py-2.5 px-3 font-mono text-right text-sky-600 dark:text-sky-400 whitespace-nowrap">
                        {result.data.totalRecommendedMl.toLocaleString()} ml
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {result.data.cupsExact}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-gray-500 dark:text-gray-400 font-normal">
                        {result.data.totalRecommendedLiters} L
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </>
        )}

        {/* Health Disclaimer */}
        <section className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 text-amber-900 dark:text-amber-200">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1 text-xs leading-relaxed">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-amber-800 dark:text-amber-300/90">{ui.disclaimerText}</p>
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
