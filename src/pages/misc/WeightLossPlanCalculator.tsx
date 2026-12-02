import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ACTIVITY_LEVELS,
  FALLBACK_WEEKLY_LOSS_KG,
  KCAL_PER_KG_FAT,
  MAX_AGE,
  MAX_DAILY_DEFICIT_KCAL,
  MAX_HEIGHT_CM,
  MAX_WEEKLY_LOSS_KG,
  MAX_WEIGHT_KG,
  MIN_AGE,
  MIN_DAILY_DEFICIT_KCAL,
  MIN_HEIGHT_CM,
  MIN_WEEKLY_LOSS_KG,
  MIN_WEIGHT_KG,
  SAFE_MIN_CALORIES,
  UNDERWEIGHT_BMI_THRESHOLD,
  parseAndCalculateWeightLossPlan,
  type ActivityLevelId,
  type BiologicalGender,
  type WeeklyWeightPoint,
  type WeightLossErrorCode,
  type WeightLossPlanMode,
} from '../../lib/weightLossPlanCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarCheck,
  Clock,
  Flame,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Target,
  TrendingDown,
  User,
} from 'lucide-react'

interface PlanPreset {
  id: 'standard_male' | 'gentle_female' | 'intensive_male'
  gender: BiologicalGender
  age: number
  heightCm: number
  currentWeightKg: number
  targetWeightKg: number
  activityLevel: ActivityLevelId
  planMode: WeightLossPlanMode
  dailyDeficitKcal: number
  weeklyLossKg: number
}

const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    id: 'standard_male',
    gender: 'male',
    age: 30,
    heightCm: 175,
    currentWeightKg: 80,
    targetWeightKg: 70,
    activityLevel: 'light',
    planMode: 'deficit',
    dailyDeficitKcal: 500,
    weeklyLossKg: 0.45,
  },
  {
    id: 'gentle_female',
    gender: 'female',
    age: 28,
    heightCm: 163,
    currentWeightKg: 62,
    targetWeightKg: 55,
    activityLevel: 'moderate',
    planMode: 'pace',
    dailyDeficitKcal: 550,
    weeklyLossKg: 0.5,
  },
  {
    id: 'intensive_male',
    gender: 'male',
    age: 32,
    heightCm: 178,
    currentWeightKg: 90,
    targetWeightKg: 75,
    activityLevel: 'moderate',
    planMode: 'pace',
    dailyDeficitKcal: 825,
    weeklyLossKg: 0.75,
  },
] as const

const DEFAULT_PRESET = PLAN_PRESETS[0]
const DEFICIT_QUICK_VALUES = [275, 500, 550, 825, 1100] as const
const PACE_QUICK_VALUES = [0.25, 0.5, 0.75, 1.0] as const

export default function WeightLossPlanCalculator() {
  const { language } = useI18n()

  const [gender, setGender] = useState<BiologicalGender>(DEFAULT_PRESET.gender)
  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_PRESET.age))
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.heightCm))
  const [currentWeightInput, setCurrentWeightInput] = useState<string>(
    String(DEFAULT_PRESET.currentWeightKg)
  )
  const [targetWeightInput, setTargetWeightInput] = useState<string>(
    String(DEFAULT_PRESET.targetWeightKg)
  )
  const [activityLevel, setActivityLevel] = useState<ActivityLevelId>(
    DEFAULT_PRESET.activityLevel
  )
  const [planMode, setPlanMode] = useState<WeightLossPlanMode>(DEFAULT_PRESET.planMode)
  const [dailyDeficitInput, setDailyDeficitInput] = useState<string>(
    String(DEFAULT_PRESET.dailyDeficitKcal)
  )
  const [weeklyLossInput, setWeeklyLossInput] = useState<string>(
    String(DEFAULT_PRESET.weeklyLossKg)
  )
  const [showAllWeeks, setShowAllWeeks] = useState(false)

  const result = useMemo(
    () =>
      parseAndCalculateWeightLossPlan({
        gender,
        age: ageInput,
        heightCm: heightInput,
        currentWeightKg: currentWeightInput,
        targetWeightKg: targetWeightInput,
        activityLevel,
        planMode,
        dailyDeficitKcal: dailyDeficitInput,
        weeklyLossKg: weeklyLossInput,
      }),
    [
      gender,
      ageInput,
      heightInput,
      currentWeightInput,
      targetWeightInput,
      activityLevel,
      planMode,
      dailyDeficitInput,
      weeklyLossInput,
    ]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Body Metrics & Weight Loss Goal',
        presetsLabel: 'Quick Presets',
        presetNames: {
          standard_male: '80→70 kg · 500 kcal/day',
          gentle_female: '62→55 kg · 0.5 kg/wk',
          intensive_male: '90→75 kg · 0.75 kg/wk',
        } as Record<PlanPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Plan',
        genderLabel: 'Biological Sex',
        male: 'Male',
        female: 'Female',
        ageLabel: 'Age',
        ageUnit: 'yrs',
        ageHint: `${MIN_AGE}–${MAX_AGE}`,
        heightLabel: 'Height',
        heightUnit: 'cm',
        heightHint: `${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM}`,
        currentWeightLabel: 'Current Weight',
        targetWeightLabel: 'Target Weight',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG}`,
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
          very_active: 'Intense training, physical job, or 2×/day workouts',
        } as Record<ActivityLevelId, string>,
        goalMethodLabel: 'Target Setting Mode',
        modeDeficit: 'Daily Calorie Deficit',
        modePace: 'Weekly Loss Pace',
        dailyDeficitLabel: 'Daily Calorie Deficit',
        dailyDeficitUnit: 'kcal/day',
        dailyDeficitHint: `${MIN_DAILY_DEFICIT_KCAL}–${MAX_DAILY_DEFICIT_KCAL} kcal/day (≤1 kg/wk)`,
        weeklyLossLabel: 'Expected Weekly Loss',
        weeklyLossUnit: 'kg/week',
        weeklyLossHint: `${MIN_WEEKLY_LOSS_KG}–${MAX_WEEKLY_LOSS_KG} kg/week`,
        kcalPerDay: 'kcal/day',
        daysUnit: 'days',
        weeksUnit: 'weeks',
        kgPerWeek: 'kg/week',
        targetDateTitle: 'Estimated Goal Date',
        targetDateSubtitle: (start: string, weeks: number) =>
          `Starting ${start} · ~${weeks} weeks`,
        totalDaysTitle: 'Total Days Needed',
        totalDaysSubtitle: (lossKg: number, totalKcal: number) =>
          `Lose ${lossKg} kg (${totalKcal.toLocaleString()} kcal total)`,
        dailyIntakeTitle: 'Recommended Daily Intake',
        dailyIntakeSubtitle: (tdee: number, floor: number) =>
          `TDEE ${tdee.toLocaleString()} kcal · Safe floor ${floor.toLocaleString()} kcal`,
        weeklyPaceTitle: 'Weekly Loss Pace',
        weeklyPaceSubtitle: (deficit: number) =>
          `Effective deficit ${deficit.toLocaleString()} kcal/day`,
        bmrLabel: 'BMR (Mifflin-St Jeor)',
        tdeeLabel: 'TDEE (Maintenance)',
        bmiLabel: 'BMI Trajectory',
        bmiFormat: (curr: number, target: number) => `${curr} → ${target}`,
        weightLossAmountLabel: 'Target Loss',
        safetyFloorTitle: 'Safety Floor Protection Triggered',
        safetyRecalculatedMsg: (
          reqIntake: number,
          floor: number,
          newIntake: number
        ) =>
          `Your requested deficit would lower daily intake to ${reqIntake.toLocaleString()} kcal/day, below the ${floor.toLocaleString()} kcal/day safe minimum. The plan has been recalculated at ${FALLBACK_WEEKLY_LOSS_KG} kg/week (${newIntake.toLocaleString()} kcal/day).`,
        safetyClampedMsg: (
          reqIntake: number,
          halfKgIntake: number,
          floor: number,
          effDeficit: number
        ) =>
          `Requested intake (${reqIntake.toLocaleString()} kcal/day) and the ${FALLBACK_WEEKLY_LOSS_KG} kg/week fallback (${halfKgIntake.toLocaleString()} kcal/day) both fall below the ${floor.toLocaleString()} kcal/day safety floor. Intake is kept at ${floor.toLocaleString()} kcal/day (deficit ${effDeficit.toLocaleString()} kcal/day); consider adding light exercise or consulting a specialist.`,
        safetyTdeeTooLowMsg: (tdee: number, floor: number) =>
          `Your current TDEE (${tdee.toLocaleString()} kcal/day) is already at or below the ${floor.toLocaleString()} kcal/day safety floor. Creating a diet-only calorie deficit is not safe—please maintain at least ${floor.toLocaleString()} kcal/day and consult a doctor or dietitian.`,
        fastLossTitle: 'Rapid Weight Loss Warning',
        fastLossMsg: (pace: number) =>
          `A pace of ${pace} kg/week is near the upper healthy limit (1.0 kg/week) and may increase risks of muscle loss, fatigue, nutrient deficiency, or weight rebound. For most adults, 0.25–0.75 kg/week is more sustainable.`,
        underweightTitle: 'Target BMI Below Normal Range',
        underweightMsg: (targetBmi: number) =>
          `Your target weight corresponds to a BMI of ${targetBmi} (< ${UNDERWEIGHT_BMI_THRESHOLD}). Being underweight carries health risks—please verify your goal with a clinician.`,
        healthTipsTitle: 'Health & Safety Guidelines',
        healthTipFloor: `Safe daily minimum intake: ${SAFE_MIN_CALORIES.female.toLocaleString()} kcal/day for women, ${SAFE_MIN_CALORIES.male.toLocaleString()} kcal/day for men (1 kg body fat ≈ ${KCAL_PER_KG_FAT.toLocaleString()} kcal).`,
        healthTipMedical:
          'This projection assumes consistent daily intake and activity. Individual metabolism, water shifts, and health conditions vary—please consult a doctor or registered dietitian before starting a weight loss plan.',
        chartTitle: 'Weekly Weight Loss Curve',
        chartSubtitle: (startW: number, endW: number) =>
          `Projected trajectory from ${startW} kg down to ${endW} kg`,
        chartLegendActual: 'Projected Weight (kg)',
        chartLegendTarget: 'Target Weight (kg)',
        chartWeekPrefix: 'W',
        tableTitle: 'Weekly Milestone Breakdown',
        tableToggleAll: (total: number) => `Show all ${total} weeks`,
        tableToggleMilestone: 'Show every 4 weeks',
        colWeek: 'Week',
        colDate: 'Date',
        colWeight: 'Projected Weight',
        colLost: 'Cumulative Loss',
        disclaimerTitle: 'Reference Disclaimer',
        disclaimerText:
          'Calculated locally in your browser using the Mifflin-St Jeor equation and the standard 7,700 kcal/kg fat-energy estimate. Actual weight change is non-linear due to water retention, metabolic adaptation, and lean mass changes.',
        linkToCalorieTool: 'Open Daily Calorie Calculator →',
        errors: {
          invalid_gender: 'Please select a valid biological sex (Male or Female).',
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE}.`,
          invalid_height: `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`,
          invalid_current_weight: `Please enter a valid current weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`,
          invalid_target_weight: `Please enter a valid target weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`,
          invalid_activity: 'Please select a valid activity level.',
          invalid_daily_deficit: `Daily calorie deficit must be between ${MIN_DAILY_DEFICIT_KCAL} and ${MAX_DAILY_DEFICIT_KCAL} kcal/day (up to 1 kg/week).`,
          invalid_weekly_loss: `Weekly weight loss pace must be between ${MIN_WEEKLY_LOSS_KG} and ${MAX_WEEKLY_LOSS_KG} kg/week.`,
          target_above_current:
            'Target weight is higher than current weight: weight gain plans are outside the scope of this weight loss calculator. You can use the Daily Calorie Calculator for surplus targets.',
          target_equals_current:
            'Target weight equals current weight: you are already at your goal weight and do not need a calorie deficit.',
        } as Record<WeightLossErrorCode, string>,
        reportHeader: 'Weight Loss Plan Report (Mifflin-St Jeor)',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '身体データと減量目標',
        presetsLabel: 'クイック入力',
        presetNames: {
          standard_male: '80→70 kg · 500 kcal欠損',
          gentle_female: '62→55 kg · 週 0.5 kg',
          intensive_male: '90→75 kg · 週 0.75 kg',
        } as Record<PlanPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '計画をコピー',
        genderLabel: '性別',
        male: '男性',
        female: '女性',
        ageLabel: '年齢',
        ageUnit: '歳',
        ageHint: `${MIN_AGE}〜${MAX_AGE}`,
        heightLabel: '身長',
        heightUnit: 'cm',
        heightHint: `${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM}`,
        currentWeightLabel: '現在の体重',
        targetWeightLabel: '目標体重',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG}`,
        activityLabel: '身体活動レベル',
        activityNames: {
          sedentary: '座り仕事中心（×1.2）',
          light: '軽い運動（×1.375）',
          moderate: '中程度の運動（×1.55）',
          active: '高い活動量（×1.725）',
          very_active: '非常に高い活動量（×1.9）',
        } as Record<ActivityLevelId, string>,
        activityDescs: {
          sedentary: 'デスクワーク中心で定期的な運動は少ない',
          light: '週 1〜3 日の軽い運動やウォーキング',
          moderate: '週 3〜5 日の中程度の運動やトレーニング',
          active: '週 6〜7 日のハードな運動やスポーツ',
          very_active: '毎日の激しいトレーニング・肉体労働',
        } as Record<ActivityLevelId, string>,
        goalMethodLabel: '目標設定方式',
        modeDeficit: '1日のカロリー欠損量',
        modePace: '週間減量ペース',
        dailyDeficitLabel: '1日の目標カロリー欠損',
        dailyDeficitUnit: 'kcal/日',
        dailyDeficitHint: `${MIN_DAILY_DEFICIT_KCAL}〜${MAX_DAILY_DEFICIT_KCAL} kcal/日（最大 1 kg/週）`,
        weeklyLossLabel: '目標減量ペース',
        weeklyLossUnit: 'kg/週',
        weeklyLossHint: `${MIN_WEEKLY_LOSS_KG}〜${MAX_WEEKLY_LOSS_KG} kg/週`,
        kcalPerDay: 'kcal/日',
        daysUnit: '日',
        weeksUnit: '週',
        kgPerWeek: 'kg/週',
        targetDateTitle: '目標達成予定日',
        targetDateSubtitle: (start: string, weeks: number) =>
          `開始 ${start} · 約 ${weeks} 週間`,
        totalDaysTitle: '必要日数',
        totalDaysSubtitle: (lossKg: number, totalKcal: number) =>
          `減量幅 ${lossKg} kg（総消費目安 ${totalKcal.toLocaleString()} kcal）`,
        dailyIntakeTitle: '推奨1日摂取カロリー',
        dailyIntakeSubtitle: (tdee: number, floor: number) =>
          `TDEE ${tdee.toLocaleString()} kcal · 安全下限 ${floor.toLocaleString()} kcal`,
        weeklyPaceTitle: '週間減量ペース',
        weeklyPaceSubtitle: (deficit: number) =>
          `実効カロリー欠損 ${deficit.toLocaleString()} kcal/日`,
        bmrLabel: '基礎代謝量 (BMR)',
        tdeeLabel: '1日の総消費 (TDEE)',
        bmiLabel: 'BMI 推移',
        bmiFormat: (curr: number, target: number) => `${curr} → ${target}`,
        weightLossAmountLabel: '減量幅',
        safetyFloorTitle: '安全下限による保護調整',
        safetyRecalculatedMsg: (
          reqIntake: number,
          floor: number,
          newIntake: number
        ) =>
          `指定の欠損量では摂取カロリーが ${reqIntake.toLocaleString()} kcal/日となり、安全下限（${floor.toLocaleString()} kcal/日）を下回ります。安全な ${FALLBACK_WEEKLY_LOSS_KG} kg/週ペース（推奨摂取 ${newIntake.toLocaleString()} kcal/日）で再計算しました。`,
        safetyClampedMsg: (
          reqIntake: number,
          halfKgIntake: number,
          floor: number,
          effDeficit: number
        ) =>
          `指定摂取量（${reqIntake.toLocaleString()} kcal/日）および ${FALLBACK_WEEKLY_LOSS_KG} kg/週（${halfKgIntake.toLocaleString()} kcal/日）がいずれも安全下限 ${floor.toLocaleString()} kcal/日未満となるため、推奨摂取量を ${floor.toLocaleString()} kcal/日（欠損 ${effDeficit.toLocaleString()} kcal/日）に調整しました。適度な運動の併用または専門家への相談をおすすめします。`,
        safetyTdeeTooLowMsg: (tdee: number, floor: number) =>
          `現在の TDEE（${tdee.toLocaleString()} kcal/日）が安全下限（${floor.toLocaleString()} kcal/日）以下のため、食事制限のみでの減量は推奨されません。最低 ${floor.toLocaleString()} kcal/日を維持し、医師・管理栄養士にご相談ください。`,
        fastLossTitle: '減量ペースの注意',
        fastLossMsg: (pace: number) =>
          `週間 ${pace} kg の減量は上限（1.0 kg/週）に近く、筋肉量の低下・疲労感・リバウンドのリスクが高まる可能性があります。通常は 0.25〜0.75 kg/週が持続しやすいペースです。`,
        underweightTitle: '目標 BMI が低体重域です',
        underweightMsg: (targetBmi: number) =>
          `目標体重の BMI は ${targetBmi}（${UNDERWEIGHT_BMI_THRESHOLD} 未満）です。過度な低体重は健康リスクを伴うため、目標設定について医師にご相談ください。`,
        healthTipsTitle: '健康・安全上のアドバイス',
        healthTipFloor: `1日の安全最低摂取量：女性 ${SAFE_MIN_CALORIES.female.toLocaleString()} kcal、男性 ${SAFE_MIN_CALORIES.male.toLocaleString()} kcal（体脂肪 1 kg ≒ ${KCAL_PER_KG_FAT.toLocaleString()} kcal）。`,
        healthTipMedical:
          '代謝量や体組成には個人差があります。極端なカロリー制限は避け、実施前には医師または管理栄養士へご相談ください。',
        chartTitle: '週間体重推移グラフ',
        chartSubtitle: (startW: number, endW: number) =>
          `${startW} kg から目標 ${endW} kg までの予測推移`,
        chartLegendActual: '予測体重 (kg)',
        chartLegendTarget: '目標体重 (kg)',
        chartWeekPrefix: 'W',
        tableTitle: '週間マイルストーン表',
        tableToggleAll: (total: number) => `全 ${total} 週を表示`,
        tableToggleMilestone: '4週ごとに表示',
        colWeek: '週数',
        colDate: '日付',
        colWeight: '予測体重',
        colLost: '累計減量',
        disclaimerTitle: '計算根拠とご注意事項',
        disclaimerText:
          'Mifflin-St Jeor 式と体脂肪 1 kg ≒ 7,700 kcal の目安でブラウザ内計算を行っています。水分変動や代謝適応により実際の推移は非線形となります。',
        linkToCalorieTool: '1日の必要カロリー計算機を開く →',
        errors: {
          invalid_gender: '性別（男性・女性）を正しく選択してください。',
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
          invalid_height: `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`,
          invalid_current_weight: `現在の体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`,
          invalid_target_weight: `目標体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`,
          invalid_activity: '有効な活動レベルを選択してください。',
          invalid_daily_deficit: `1日のカロリー欠損は ${MIN_DAILY_DEFICIT_KCAL}〜${MAX_DAILY_DEFICIT_KCAL} kcal/日（最大 1 kg/週）で入力してください。`,
          invalid_weekly_loss: `週間減量ペースは ${MIN_WEEKLY_LOSS_KG}〜${MAX_WEEKLY_LOSS_KG} kg/週の範囲で入力してください。`,
          target_above_current:
            '目標体重が現在の体重を上回っています：増量計画は本ツールの対象外です。増量カロリーの目安は「1日の必要カロリー計算機」をご利用ください。',
          target_equals_current:
            '目標体重と現在の体重が同じです：すでに目標体重に達しているため、カロリー欠損の設定は不要です。',
        } as Record<WeightLossErrorCode, string>,
        reportHeader: '減量計画試算レポート (Mifflin-St Jeor)',
      }
    }

    return {
      inputTitle: '身体参数与减重目标',
      presetsLabel: '快捷示例',
      presetNames: {
        standard_male: '80→70 kg · 缺口 500 kcal',
        gentle_female: '62→55 kg · 每周 0.5 kg',
        intensive_male: '90→75 kg · 每周 0.75 kg',
      } as Record<PlanPreset['id'], string>,
      resetBtn: '恢复默认',
      copySummary: '复制减重计划',
      genderLabel: '生理性别',
      male: '男',
      female: '女',
      ageLabel: '年龄',
      ageUnit: '岁',
      ageHint: `${MIN_AGE}–${MAX_AGE}`,
      heightLabel: '身高',
      heightUnit: 'cm',
      heightHint: `${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM}`,
      currentWeightLabel: '当前体重',
      targetWeightLabel: '目标体重',
      weightUnit: 'kg',
      weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG}`,
      activityLabel: '日常活动水平（决定 TDEE 系数）',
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
      goalMethodLabel: '减重强度设定方式',
      modeDeficit: '按每日热量缺口',
      modePace: '按每周减重速度',
      dailyDeficitLabel: '每日热量缺口目标',
      dailyDeficitUnit: 'kcal/天',
      dailyDeficitHint: `${MIN_DAILY_DEFICIT_KCAL}–${MAX_DAILY_DEFICIT_KCAL} kcal/天（上限 1 kg/周）`,
      weeklyLossLabel: '期望每周减重速度',
      weeklyLossUnit: 'kg/周',
      weeklyLossHint: `${MIN_WEEKLY_LOSS_KG}–${MAX_WEEKLY_LOSS_KG} kg/周`,
      kcalPerDay: 'kcal/天',
      daysUnit: '天',
      weeksUnit: '周',
      kgPerWeek: 'kg/周',
      targetDateTitle: '预计达成日期',
      targetDateSubtitle: (start: string, weeks: number) =>
        `自 ${start} 起 · 约 ${weeks} 周`,
      totalDaysTitle: '总需天数',
      totalDaysSubtitle: (lossKg: number, totalKcal: number) =>
        `需减重 ${lossKg} kg（累计缺口 ${totalKcal.toLocaleString()} kcal）`,
      dailyIntakeTitle: '每日摄入建议',
      dailyIntakeSubtitle: (tdee: number, floor: number) =>
        `TDEE ${tdee.toLocaleString()} kcal · 安全下限 ${floor.toLocaleString()} kcal`,
      weeklyPaceTitle: '每周减重速度',
      weeklyPaceSubtitle: (deficit: number) =>
        `实际每日热量缺口 ${deficit.toLocaleString()} kcal`,
      bmrLabel: '基础代谢 (BMR)',
      tdeeLabel: '每日总消耗 (TDEE)',
      bmiLabel: 'BMI 变化',
      bmiFormat: (curr: number, target: number) => `${curr} → ${target}`,
      weightLossAmountLabel: '计划减重',
      safetyFloorTitle: '触发每日摄入安全下限保护',
      safetyRecalculatedMsg: (
        reqIntake: number,
        floor: number,
        newIntake: number
      ) =>
        `按您设定的缺口，每日仅需摄入 ${reqIntake.toLocaleString()} kcal，已低于安全下限（${floor.toLocaleString()} kcal/天）。系统已自动按每周 ${FALLBACK_WEEKLY_LOSS_KG} kg 的安全速度重新推算（建议每日摄入 ${newIntake.toLocaleString()} kcal）。`,
      safetyClampedMsg: (
        reqIntake: number,
        halfKgIntake: number,
        floor: number,
        effDeficit: number
      ) =>
        `原设定摄入（${reqIntake.toLocaleString()} kcal/天）及每周 ${FALLBACK_WEEKLY_LOSS_KG} kg 方案（${halfKgIntake.toLocaleString()} kcal/天）均低于安全下限 ${floor.toLocaleString()} kcal/天。已将每日摄入维持在安全下限 ${floor.toLocaleString()} kcal/天（实际缺口 ${effDeficit.toLocaleString()} kcal/天），建议配合适度运动或咨询医生与营养师。`,
      safetyTdeeTooLowMsg: (tdee: number, floor: number) =>
        `您当前的 TDEE（${tdee.toLocaleString()} kcal/天）已接近或低于每日安全摄入下限（${floor.toLocaleString()} kcal/天），不宜仅靠饮食制造热量缺口。请保证至少 ${floor.toLocaleString()} kcal/天摄入，并咨询医生或营养师制定方案。`,
      fastLossTitle: '减重速度过快提醒',
      fastLossMsg: (pace: number) =>
        `当前减重速度为 ${pace} kg/周，已接近或达到每周 1 kg 的健康上限，过快减重更容易导致肌肉流失、疲乏、基础代谢下降与反弹。多数人建议控制在 0.25–0.75 kg/周。`,
      underweightTitle: '目标体重对应 BMI 偏低',
      underweightMsg: (targetBmi: number) =>
        `目标体重对应的 BMI 为 ${targetBmi}（低于 ${UNDERWEIGHT_BMI_THRESHOLD} 正常下限），体重过低存在健康风险，请先向专业医生或营养师确认目标是否合适。`,
      healthTipsTitle: '健康提示与安全说明',
      healthTipFloor: `每日安全摄入下限：女性不低于 ${SAFE_MIN_CALORIES.female.toLocaleString()} kcal/天，男性不低于 ${SAFE_MIN_CALORIES.male.toLocaleString()} kcal/天（按 1 kg 体脂约 ${KCAL_PER_KG_FAT.toLocaleString()} kcal 换算）。`,
      healthTipMedical:
        '体重下降并非绝对线性，受水分波动、代谢适应与肌肉比例影响。开始任何热量控制计划前，建议咨询医生或注册营养师。',
      chartTitle: '每周体重下降曲线图',
      chartSubtitle: (startW: number, endW: number) =>
        `从当前 ${startW} kg 逐步降至目标 ${endW} kg 的周度预估曲线`,
      chartLegendActual: '预估体重 (kg)',
      chartLegendTarget: '目标体重 (kg)',
      chartWeekPrefix: '第',
      tableTitle: '每周体重预估明细',
      tableToggleAll: (total: number) => `展开全部 ${total} 周`,
      tableToggleMilestone: '仅看每 4 周节点',
      colWeek: '周次',
      colDate: '日期',
      colWeight: '预估体重',
      colLost: '累计减重',
      disclaimerTitle: '结果参考声明',
      disclaimerText:
        '本工具纯前端本地计算，采用 Mifflin-St Jeor 公式测算 BMR/TDEE，并按 1 kg 体脂 ≈ 7,700 kcal 估算达成周期。实际减重受个体体质、激素与作息影响，结果仅供参考，不能替代医疗或营养师诊断。',
      linkToCalorieTool: '前往「每日热量需求计算器」 →',
      errors: {
        invalid_gender: '请选择有效的生理性别（男 / 女）。',
        invalid_age: `请输入 ${MIN_AGE}–${MAX_AGE} 岁之间的有效年龄。`,
        invalid_height: `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`,
        invalid_current_weight: `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效当前体重。`,
        invalid_target_weight: `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效目标体重。`,
        invalid_activity: '请选择有效的活动水平档位。',
        invalid_daily_deficit: `每日热量缺口需在 ${MIN_DAILY_DEFICIT_KCAL}–${MAX_DAILY_DEFICIT_KCAL} kcal/天之间（对应不超过每周 1 kg 减重上限）。`,
        invalid_weekly_loss: `期望每周减重速度需在 ${MIN_WEEKLY_LOSS_KG}–${MAX_WEEKLY_LOSS_KG} kg/周之间。`,
        target_above_current:
          '目标体重高于当前体重：增重计划不在本减重计算器范围内，请前往「每日热量需求计算器」查看增重热量建议。',
        target_equals_current:
          '目标体重等于当前体重：您已处于目标体重，无需设置热量缺口，按 TDEE 维持即可。',
      } as Record<WeightLossErrorCode, string>,
      reportHeader: '减重计划推算报告 (Mifflin-St Jeor)',
    }
  }, [language])

  const applyPreset = (preset: PlanPreset) => {
    setGender(preset.gender)
    setAgeInput(String(preset.age))
    setHeightInput(String(preset.heightCm))
    setCurrentWeightInput(String(preset.currentWeightKg))
    setTargetWeightInput(String(preset.targetWeightKg))
    setActivityLevel(preset.activityLevel)
    setPlanMode(preset.planMode)
    setDailyDeficitInput(String(preset.dailyDeficitKcal))
    setWeeklyLossInput(String(preset.weeklyLossKg))
    setShowAllWeeks(false)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const handleModeChange = (nextMode: WeightLossPlanMode) => {
    setPlanMode(nextMode)
    if (nextMode === 'pace') {
      const num = Number(dailyDeficitInput)
      if (Number.isFinite(num) && num >= MIN_DAILY_DEFICIT_KCAL) {
        const clampedPace = Math.min(
          MAX_WEEKLY_LOSS_KG,
          Math.max(
            MIN_WEEKLY_LOSS_KG,
            Number(((num * 7) / KCAL_PER_KG_FAT).toFixed(2))
          )
        )
        setWeeklyLossInput(String(clampedPace))
      }
    } else {
      const pace = Number(weeklyLossInput)
      if (Number.isFinite(pace) && pace >= MIN_WEEKLY_LOSS_KG) {
        const syncedDeficit = Math.min(
          MAX_DAILY_DEFICIT_KCAL,
          Math.max(
            MIN_DAILY_DEFICIT_KCAL,
            Math.round((pace * KCAL_PER_KG_FAT) / 7)
          )
        )
        setDailyDeficitInput(String(syncedDeficit))
      }
    }
  }

  const calcError = 'error' in result ? result.error : null
  const calcData = 'data' in result ? result.data : null

  const copyReportText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const sexLabel = d.gender === 'male' ? ui.male : ui.female
    const lines = [
      ui.reportHeader,
      `${ui.genderLabel}: ${sexLabel} | ${ui.ageLabel}: ${d.age} ${ui.ageUnit} | ${ui.heightLabel}: ${d.heightCm} ${ui.heightUnit}`,
      `${ui.currentWeightLabel}: ${d.currentWeightKg} ${ui.weightUnit} -> ${ui.targetWeightLabel}: ${d.targetWeightKg} ${ui.weightUnit} (-${d.weightToLoseKg} ${ui.weightUnit})`,
      `${ui.bmrLabel}: ${d.bmr} ${ui.kcalPerDay} | ${ui.tdeeLabel}: ${d.tdee} ${ui.kcalPerDay}`,
      `${ui.dailyIntakeTitle}: ${d.recommendedDailyCalories} ${ui.kcalPerDay} (${ui.weeklyPaceSubtitle(d.effectiveDailyDeficit)})`,
      `${ui.weeklyPaceTitle}: ${d.effectiveWeeklyLossKg} ${ui.kgPerWeek}`,
      d.estimatedDays !== null && d.estimatedTargetDate
        ? `${ui.targetDateTitle}: ${d.estimatedTargetDate} (${d.estimatedDays} ${ui.daysUnit} / ${d.estimatedWeeks} ${ui.weeksUnit})`
        : ui.safetyTdeeTooLowMsg(d.tdee, d.minSafeCalories),
    ]
    return lines.join('\n')
  }, [calcData, ui])

  const displayedWeeks = useMemo(() => {
    if (!calcData || calcData.weeklyCurve.length === 0) return []
    const curve = calcData.weeklyCurve
    if (showAllWeeks || curve.length <= 16) return curve
    const lastIdx = curve.length - 1
    return curve.filter((pt, idx) => idx === 0 || idx === lastIdx || pt.week % 4 === 0)
  }, [calcData, showAllWeeks])

  const isOutOfScopeError =
    calcError === 'target_above_current' || calcError === 'target_equals_current'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar: Presets + Reset + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {PLAN_PRESETS.map(preset => (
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
                <label htmlFor="wlp-age" className="label text-xs mb-0">
                  {ui.ageLabel} ({ui.ageUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.ageHint}
                </span>
              </div>
              <input
                id="wlp-age"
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
                <label htmlFor="wlp-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({ui.heightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.heightHint}
                </span>
              </div>
              <input
                id="wlp-height"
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

            {/* Current Weight */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="wlp-current-weight" className="label text-xs mb-0">
                  {ui.currentWeightLabel} ({ui.weightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint}
                </span>
              </div>
              <input
                id="wlp-current-weight"
                type="number"
                min={MIN_WEIGHT_KG}
                max={MAX_WEIGHT_KG}
                step={0.5}
                value={currentWeightInput}
                onChange={e => setCurrentWeightInput(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_current_weight'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>

            {/* Target Weight */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="wlp-target-weight" className="label text-xs mb-0">
                  {ui.targetWeightLabel} ({ui.weightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint}
                </span>
              </div>
              <input
                id="wlp-target-weight"
                type="number"
                min={MIN_WEIGHT_KG}
                max={MAX_WEIGHT_KG}
                step={0.5}
                value={targetWeightInput}
                onChange={e => setTargetWeightInput(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_target_weight' ||
                  calcError === 'target_above_current' ||
                  calcError === 'target_equals_current'
                    ? 'border-amber-500 focus:ring-amber-500/30 focus:border-amber-500'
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

          {/* Plan Mode & Deficit / Weekly Pace */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-2">
              <label className="label text-xs flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.goalMethodLabel}</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleModeChange('deficit')}
                  aria-pressed={planMode === 'deficit'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    planMode === 'deficit'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.modeDeficit}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('pace')}
                  aria-pressed={planMode === 'pace'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    planMode === 'pace'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.modePace}
                </button>
              </div>
            </div>

            {planMode === 'deficit' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="wlp-deficit" className="label text-xs mb-0">
                    {ui.dailyDeficitLabel} ({ui.dailyDeficitUnit})
                  </label>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {ui.dailyDeficitHint}
                  </span>
                </div>
                <input
                  id="wlp-deficit"
                  type="number"
                  min={MIN_DAILY_DEFICIT_KCAL}
                  max={MAX_DAILY_DEFICIT_KCAL}
                  step={25}
                  value={dailyDeficitInput}
                  onChange={e => setDailyDeficitInput(e.target.value)}
                  className={`input-field font-mono ${
                    calcError === 'invalid_daily_deficit'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <div className="flex flex-wrap gap-1.5">
                  {DEFICIT_QUICK_VALUES.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDailyDeficitInput(String(v))}
                      className={`px-2 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                        Number(dailyDeficitInput) === v
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {v} kcal
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="wlp-pace" className="label text-xs mb-0">
                    {ui.weeklyLossLabel} ({ui.weeklyLossUnit})
                  </label>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {ui.weeklyLossHint}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="wlp-pace"
                    type="number"
                    min={MIN_WEEKLY_LOSS_KG}
                    max={MAX_WEEKLY_LOSS_KG}
                    step={0.05}
                    value={weeklyLossInput}
                    onChange={e => setWeeklyLossInput(e.target.value)}
                    className={`input-field font-mono w-32 ${
                      calcError === 'invalid_weekly_loss'
                        ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                        : ''
                    }`}
                  />
                  <input
                    type="range"
                    min={MIN_WEEKLY_LOSS_KG}
                    max={MAX_WEEKLY_LOSS_KG}
                    step={0.05}
                    value={
                      Number.isFinite(Number(weeklyLossInput))
                        ? Math.min(
                            MAX_WEEKLY_LOSS_KG,
                            Math.max(MIN_WEEKLY_LOSS_KG, Number(weeklyLossInput))
                          )
                        : 0.5
                    }
                    onChange={e => setWeeklyLossInput(e.target.value)}
                    aria-label={ui.weeklyLossLabel}
                    className="flex-1 accent-brand-600"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PACE_QUICK_VALUES.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setWeeklyLossInput(String(v))}
                      className={`px-2 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                        Number(weeklyLossInput) === v
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {v} {ui.kgPerWeek}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Validation / Scope Error State */}
        {calcError ? (
          <div
            role="alert"
            className={`card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isOutOfScopeError
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200'
                : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3">
              {isOutOfScopeError ? (
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 sm:mt-0" />
              )}
              <span className="text-sm font-medium">{ui.errors[calcError]}</span>
            </div>
            {isOutOfScopeError && (
              <Link
                to="/misc/daily-calorie-calculator"
                className="text-xs font-semibold whitespace-nowrap underline underline-offset-4 hover:opacity-80"
              >
                {ui.linkToCalorieTool}
              </Link>
            )}
          </div>
        ) : calcData ? (
          <>
            {/* Safety Floor & Fast Loss Alerts */}
            {calcData.hitSafetyFloor && (
              <div
                role="status"
                className="card p-4 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3 text-amber-900 dark:text-amber-200"
              >
                <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <div className="font-semibold">{ui.safetyFloorTitle}</div>
                  <p className="text-xs leading-relaxed">
                    {calcData.safetyAdjustment === 'recalculated_half_kg'
                      ? ui.safetyRecalculatedMsg(
                          calcData.requestedDailyCalories,
                          calcData.minSafeCalories,
                          calcData.recommendedDailyCalories
                        )
                      : calcData.safetyAdjustment === 'clamped_to_floor'
                      ? ui.safetyClampedMsg(
                          calcData.requestedDailyCalories,
                          calcData.halfKgFallbackIntake,
                          calcData.minSafeCalories,
                          calcData.effectiveDailyDeficit
                        )
                      : ui.safetyTdeeTooLowMsg(
                          calcData.tdee,
                          calcData.minSafeCalories
                        )}
                  </p>
                </div>
              </div>
            )}

            {calcData.isFastLoss && (
              <div
                role="status"
                className="card p-4 border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30 flex items-start gap-3 text-orange-900 dark:text-orange-200"
              >
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-orange-600 dark:text-orange-400 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <div className="font-semibold">{ui.fastLossTitle}</div>
                  <p className="text-xs leading-relaxed">
                    {ui.fastLossMsg(calcData.effectiveWeeklyLossKg)}
                  </p>
                </div>
              </div>
            )}

            {calcData.isTargetBmiUnderweight && (
              <div
                role="status"
                className="card p-4 border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/30 flex items-start gap-3 text-sky-900 dark:text-sky-200"
              >
                <Info className="w-5 h-5 flex-shrink-0 text-sky-600 dark:text-sky-400 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <div className="font-semibold">{ui.underweightTitle}</div>
                  <p className="text-xs leading-relaxed">
                    {ui.underweightMsg(calcData.targetBmi)}
                  </p>
                </div>
              </div>
            )}

            {/* 4 Primary Output Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.targetDateTitle}
                  </span>
                  <CalendarCheck className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.estimatedTargetDate ?? '—'}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {calcData.estimatedWeeks !== null
                    ? ui.targetDateSubtitle(
                        calcData.startDate,
                        calcData.estimatedWeeks
                      )
                    : '—'}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.totalDaysTitle}
                  </span>
                  <Clock className="w-4 h-4 text-sky-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-sky-600 dark:text-sky-400">
                  {calcData.estimatedDays !== null
                    ? `${calcData.estimatedDays} `
                    : '—'}
                  {calcData.estimatedDays !== null && (
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                      {ui.daysUnit}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.totalDaysSubtitle(
                    calcData.weightToLoseKg,
                    calcData.totalDeficitKcal
                  )}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.dailyIntakeTitle}
                  </span>
                  <Flame className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {calcData.recommendedDailyCalories.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalPerDay}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.dailyIntakeSubtitle(
                    calcData.tdee,
                    calcData.minSafeCalories
                  )}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.weeklyPaceTitle}
                  </span>
                  <TrendingDown className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  {calcData.effectiveWeeklyLossKg}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kgPerWeek}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.weeklyPaceSubtitle(calcData.effectiveDailyDeficit)}
                </p>
              </div>
            </div>

            {/* BMR / TDEE / BMI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="card px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-brand-500" />
                  {ui.bmrLabel}
                </span>
                <span className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                  {calcData.bmr.toLocaleString()} kcal
                </span>
              </div>
              <div className="card px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-emerald-500" />
                  {ui.tdeeLabel}
                </span>
                <span className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                  {calcData.tdee.toLocaleString()} kcal
                </span>
              </div>
              <div className="card px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.bmiLabel}
                </span>
                <span className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                  {ui.bmiFormat(calcData.currentBmi, calcData.targetBmi)}
                </span>
              </div>
              <div className="card px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.weightLossAmountLabel}
                </span>
                <span className="font-mono text-sm font-bold text-brand-600 dark:text-brand-400">
                  −{calcData.weightToLoseKg} {ui.weightUnit}
                </span>
              </div>
            </div>

            {/* Weekly Weight Loss Curve Chart */}
            {calcData.weeklyCurve.length > 1 && (
              <div className="card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                      {ui.chartTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.chartSubtitle(
                        calcData.currentWeightKg,
                        calcData.targetWeightKg
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-brand-500 rounded-full" />
                      {ui.chartLegendActual}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-500" />
                      {ui.chartLegendTarget}
                    </span>
                  </div>
                </div>

                <WeightCurveChart
                  series={calcData.weeklyCurve}
                  currentWeight={calcData.currentWeightKg}
                  targetWeight={calcData.targetWeightKg}
                  weekTick={w =>
                    language === 'zh-CN' ? `第${w}周` : `${ui.chartWeekPrefix}${w}`
                  }
                  ariaLabel={ui.chartTitle}
                />
              </div>
            )}

            {/* Weekly Milestone Table */}
            {displayedWeeks.length > 0 && (
              <div className="card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tableTitle}
                  </h3>
                  {calcData.weeklyCurve.length > 16 && (
                    <button
                      type="button"
                      onClick={() => setShowAllWeeks(v => !v)}
                      className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      {showAllWeeks
                        ? ui.tableToggleMilestone
                        : ui.tableToggleAll(calcData.weeklyCurve.length - 1)}
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-4 font-medium">{ui.colWeek}</th>
                        <th className="py-2 px-4 font-medium">{ui.colDate}</th>
                        <th className="py-2 px-4 font-medium text-right">
                          {ui.colWeight}
                        </th>
                        <th className="py-2 pl-4 font-medium text-right">
                          {ui.colLost}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono text-xs">
                      {displayedWeeks.map(row => (
                        <tr
                          key={row.week}
                          className={
                            row.week === calcData.weeklyCurve.length - 1
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 font-semibold'
                              : ''
                          }
                        >
                          <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">
                            {language === 'zh-CN'
                              ? `第 ${row.week} 周`
                              : `${ui.chartWeekPrefix}${row.week}`}
                          </td>
                          <td className="py-2 px-4 text-gray-500 dark:text-gray-400">
                            {row.date}
                          </td>
                          <td className="py-2 px-4 text-right text-gray-900 dark:text-gray-100">
                            {row.weightKg.toFixed(2)} {ui.weightUnit}
                          </td>
                          <td className="py-2 pl-4 text-right text-emerald-600 dark:text-emerald-400">
                            −{row.lostKg.toFixed(2)} {ui.weightUnit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Health Tips Card */}
            <div className="card p-4 sm:p-5 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <Stethoscope className="w-4 h-4" />
                <span>{ui.healthTipsTitle}</span>
              </div>
              <ul className="text-xs text-emerald-900/80 dark:text-emerald-200/80 space-y-1 list-disc list-inside leading-relaxed">
                <li>{ui.healthTipFloor}</li>
                <li>{ui.healthTipMedical}</li>
              </ul>
            </div>
          </>
        ) : null}

        {/* Reference Disclaimer */}
        <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/40 flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              {ui.disclaimerTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.disclaimerText}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

interface WeightCurveChartProps {
  series: WeeklyWeightPoint[]
  currentWeight: number
  targetWeight: number
  weekTick: (week: number) => string
  ariaLabel: string
}

function WeightCurveChart({
  series,
  currentWeight,
  targetWeight,
  weekTick,
  ariaLabel,
}: WeightCurveChartProps) {
  const width = 680
  const height = 250
  const padLeft = 52
  const padRight = 20
  const padTop = 18
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const diff = Math.max(1, currentWeight - targetWeight)
  const yMin = Math.max(0, Math.floor((targetWeight - diff * 0.12) * 2) / 2)
  const yMax = Math.ceil((currentWeight + diff * 0.12) * 2) / 2
  const span = Math.max(1, yMax - yMin)

  const maxWeek = series[series.length - 1]?.week ?? 1
  const toY = (w: number) => padTop + ((yMax - w) / span) * innerH
  const toX = (week: number) =>
    maxWeek <= 0 ? padLeft : padLeft + (week / maxWeek) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    r => Math.round((yMin + r * span) * 10) / 10
  )

  const points = series
    .map(p => `${toX(p.week).toFixed(1)},${toY(p.weightKg).toFixed(1)}`)
    .join(' ')

  const areaPath =
    series.length > 0
      ? `M ${toX(series[0].week).toFixed(1)},${(padTop + innerH).toFixed(1)} ` +
        series
          .map(p => `L ${toX(p.week).toFixed(1)},${toY(p.weightKg).toFixed(1)}`)
          .join(' ') +
        ` L ${toX(series[series.length - 1].week).toFixed(1)},${(padTop + innerH).toFixed(1)} Z`
      : ''

  const xTickIndices = useMemo(() => {
    const count = series.length
    if (count <= 8) return series.map((_, i) => i)
    const step = Math.ceil((count - 1) / 6)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [series])

  const targetY = toY(targetWeight)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={ariaLabel}
      >
        {yTicks.map((val, idx) => {
          const y = toY(val)
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {val.toFixed(1)}
              </text>
            </g>
          )
        })}

        {/* Target weight reference line */}
        <line
          x1={padLeft}
          y1={targetY}
          x2={width - padRight}
          y2={targetY}
          stroke="#10b981"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />

        {/* X axis labels */}
        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(series[idx].week)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {weekTick(series[idx].week)}
          </text>
        ))}

        {/* Shaded area under curve */}
        {areaPath && <path d={areaPath} fill="#6366f1" fillOpacity="0.1" />}

        {/* Curve polyline */}
        <polyline
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />

        {/* Data points */}
        {series.map((p, idx) => {
          const isEndpoint = idx === 0 || idx === series.length - 1
          if (series.length > 30 && !isEndpoint && idx % 4 !== 0) return null
          return (
            <circle
              key={p.week}
              cx={toX(p.week)}
              cy={toY(p.weightKg)}
              r={isEndpoint ? 4 : 2.8}
              fill={idx === series.length - 1 ? '#10b981' : '#6366f1'}
            >
              <title>{`${weekTick(p.week)} (${p.date}): ${p.weightKg} kg`}</title>
            </circle>
          )
        })}
      </svg>
    </div>
  )
}
