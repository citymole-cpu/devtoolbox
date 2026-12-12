import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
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
  TDEE_ACTIVITY_LEVELS,
  convertHeightValue,
  convertWeightValue,
  parseAndCalculateTdee,
  type TdeeActivityLevelId,
  type TdeeErrorCode,
  type TdeeGender,
  type TdeeGoalId,
  type TdeeUnitSystem,
} from '../../lib/tdeeCalculator'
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

interface TdeePreset {
  id: 'office_male' | 'light_female' | 'moderate_runner' | 'athlete_pro' | 'imperial_sample'
  unit: TdeeUnitSystem
  gender: TdeeGender
  age: number
  height: number
  weight: number
  activityLevel: TdeeActivityLevelId
}

const TDEE_PRESETS: readonly TdeePreset[] = [
  {
    id: 'office_male',
    unit: 'metric',
    gender: 'male',
    age: 28,
    height: 175,
    weight: 70,
    activityLevel: 'sedentary',
  },
  {
    id: 'light_female',
    unit: 'metric',
    gender: 'female',
    age: 26,
    height: 163,
    weight: 54,
    activityLevel: 'light',
  },
  {
    id: 'moderate_runner',
    unit: 'metric',
    gender: 'male',
    age: 32,
    height: 178,
    weight: 74,
    activityLevel: 'moderate',
  },
  {
    id: 'athlete_pro',
    unit: 'metric',
    gender: 'male',
    age: 24,
    height: 182,
    weight: 78,
    activityLevel: 'athlete',
  },
  {
    id: 'imperial_sample',
    unit: 'imperial',
    gender: 'female',
    age: 30,
    height: 65,
    weight: 132,
    activityLevel: 'active',
  },
] as const

const DEFAULT_PRESET = TDEE_PRESETS[2]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function formatFeetInches(inches: number): string {
  const totalRounded = Math.round(inches * 10) / 10
  const feet = Math.floor(totalRounded / 12)
  const remInches = (totalRounded - feet * 12).toFixed(1)
  return `${feet}'${remInches}"`
}

function formatSignedNumber(val: number, decimals = 2): string {
  const fixed = Math.abs(val).toFixed(decimals)
  if (val > 0) return `+${fixed}`
  if (val < 0) return `-${fixed}`
  return `0.${'0'.repeat(decimals)}`
}

export default function TdeeCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<TdeeUnitSystem>(DEFAULT_PRESET.unit)
  const [gender, setGender] = useState<TdeeGender>(DEFAULT_PRESET.gender)
  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_PRESET.age))
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.height))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PRESET.weight))
  const [activityLevel, setActivityLevel] = useState<TdeeActivityLevelId>(
    DEFAULT_PRESET.activityLevel
  )

  const result = useMemo(
    () =>
      parseAndCalculateTdee({
        unit,
        gender,
        age: ageInput,
        height: heightInput,
        weight: weightInput,
        activityLevel,
      }),
    [unit, gender, ageInput, heightInput, weightInput, activityLevel]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Presets',
        presetNames: {
          office_male: 'Sedentary Male (175cm / 70kg)',
          light_female: 'Light Active Female (163cm / 54kg)',
          moderate_runner: 'Moderate Fitness (178cm / 74kg)',
          athlete_pro: 'Athlete (182cm / 78kg)',
          imperial_sample: 'Imperial (65in / 132lb)',
        } as Record<TdeePreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        inputTitle: 'Body Metrics & Daily Activity Level',
        genderLabel: 'Biological Sex',
        male: 'Male',
        female: 'Female',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        formulaBadgeLabel: 'Mifflin-St Jeor Equation',
        ageLabel: 'Age',
        ageUnit: 'yrs',
        heightLabel: 'Height',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightLabel: 'Weight',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        activityLabel: 'Activity Level & TDEE Multiplier',
        activityNames: {
          sedentary: 'Sedentary (×1.2)',
          light: 'Lightly Active (×1.375)',
          moderate: 'Moderately Active (×1.55)',
          active: 'Highly Active (×1.725)',
          athlete: 'Athlete (×1.9)',
        } as Record<TdeeActivityLevelId, string>,
        activityDescs: {
          sedentary: 'Desk job, little or no structured exercise',
          light: 'Light exercise or sports 1–3 days/week',
          moderate: 'Moderate exercise 3–5 days/week',
          active: 'Hard exercise or training 6–7 days/week',
          athlete: 'Twice-daily training or heavy physical work',
        } as Record<TdeeActivityLevelId, string>,
        kcalPerDay: 'kcal/day',
        kcalPerWeek: 'kcal/week',
        kcalPerHour: (h: number) => `≈ ${h} kcal/hr`,
        tdeeCardTitle: 'Total Daily Energy Expenditure (TDEE)',
        tdeeCardSub: (factor: number, weekly: number) =>
          `BMR × ${factor} · ${weekly.toLocaleString()} kcal/week`,
        bmrCardTitle: 'Basal Metabolic Rate (BMR)',
        bmrCardSub: (pct: number) => `Mifflin-St Jeor · ${pct}% of TDEE`,
        activityBurnTitle: 'Daily Activity Expenditure',
        activityBurnSub: (pct: number) => `NEAT + Exercise · ${pct}% of TDEE`,
        goalsTitle: 'Daily Calorie Targets & Weekly Weight Change Estimate',
        goalsSubtitle:
          'Calculated from TDEE using ~7,700 kcal/kg (~3,500 kcal/lb) body mass equivalence',
        weeklyChangeLabel: 'Est. Weekly Change',
        fourWeekLabel: '4-Week Est.',
        weeklyDeltaLabel: 'Weekly Balance',
        goalMeta: {
          mild_loss: {
            title: 'Mild Weight Loss',
            badge: 'TDEE − 500 kcal',
            desc: 'Steady calorie deficit for gradual, sustainable fat loss',
          },
          maintain: {
            title: 'Weight Maintenance',
            badge: 'TDEE ± 0 kcal',
            desc: 'Matches your total daily energy burn to hold current weight',
          },
          mild_gain: {
            title: 'Mild Weight Gain',
            badge: 'TDEE + 300 kcal',
            desc: 'Controlled surplus to support lean mass gain with minimal fat',
          },
        } as Record<TdeeGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          'This target is below your BMR or 1,200 kcal/day; overly aggressive deficits may cause fatigue or lean mass loss.',
        breakdownTitle: 'Energy Breakdown & Equation',
        breakdownSub: 'How resting metabolism and daily movement add up to TDEE',
        bmrBarLabel: 'Basal (BMR)',
        tdeeBarLabel: 'Total (TDEE)',
        activitySliceLabel: 'Activity Burn',
        bmrEquationLabel: 'BMR (Mifflin-St Jeor)',
        tdeeEquationLabel: 'TDEE Formula',
        equationMifflinMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        equationMifflinFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        activityTableTitle: 'TDEE Across All 5 Activity Levels',
        activityTableSub: 'Click any row to switch your current activity level',
        colActivity: 'Activity Level',
        colTdee: 'Maintain (TDEE)',
        colLoss: 'Mild Loss (−500)',
        colGain: 'Mild Gain (+300)',
        complementTitle: 'How This Complements Existing Tools',
        complementBody:
          'This TDEE Calculator focuses on your total daily energy expenditure across 5 tiers (from Sedentary ×1.2 to Athlete ×1.9) with metric/imperial switching and weekly weight change estimates for −500 kcal loss and +300 kcal gain. Pair it with the BMR Calculator for formula comparison, or the Macro Calculator for protein/carb/fat gram planning.',
        relatedToolsLabel: 'Related Tools',
        linkBmr: 'BMR Calculator',
        linkMacro: 'Macro Calculator',
        linkDailyCalorie: 'Daily Calorie Calculator',
        linkWeightLoss: 'Weight Loss Plan',
        disclaimerText:
          'Disclaimer: Results are mathematical estimates based on the Mifflin-St Jeor equation and average activity multipliers. Individual metabolism varies with body composition, hormones, and health status. For reference only — does not constitute medical or nutritional advice.',
        reportHeader: 'DevToolBox TDEE Expenditure Report',
        errors: {
          invalid_unit: 'Invalid unit system selected.',
          invalid_gender: 'Please select a valid biological sex.',
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE}.`,
          invalid_height:
            unit === 'metric'
              ? `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Please enter a valid height between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
          invalid_weight:
            unit === 'metric'
              ? `Please enter a valid weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Please enter a valid weight between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
          invalid_activity: 'Please select a valid activity level.',
        } as Record<TdeeErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'プリセット',
        presetNames: {
          office_male: '座位男性 (175cm / 70kg)',
          light_female: '軽度運動女性 (163cm / 54kg)',
          moderate_runner: '中度運動 (178cm / 74kg)',
          athlete_pro: 'アスリート (182cm / 78kg)',
          imperial_sample: 'ヤード・ポンド法 (65in / 132lb)',
        } as Record<TdeePreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: 'レポートをコピー',
        inputTitle: '身体データと活動レベル',
        genderLabel: '性別',
        male: '男性',
        female: '女性',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤード・ポンド法 (in / lb)',
        formulaBadgeLabel: 'Mifflin-St Jeor 式',
        ageLabel: '年齢',
        ageUnit: '歳',
        heightLabel: '身長',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightLabel: '体重',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        activityLabel: '活動レベル・TDEE 係数',
        activityNames: {
          sedentary: '座位中心 (×1.2)',
          light: '軽度 (×1.375)',
          moderate: '中度 (×1.55)',
          active: '高度 (×1.725)',
          athlete: 'アスリート (×1.9)',
        } as Record<TdeeActivityLevelId, string>,
        activityDescs: {
          sedentary: 'デスクワーク中心、ほとんど運動しない',
          light: '週 1〜3 日の軽い運動やウォーキング',
          moderate: '週 3〜5 日の中程度の運動・筋トレ',
          active: '週 6〜7 日のハードな運動・トレーニング',
          athlete: '1日2回の高強度練習または肉体労働',
        } as Record<TdeeActivityLevelId, string>,
        kcalPerDay: 'kcal/日',
        kcalPerWeek: 'kcal/週',
        kcalPerHour: (h: number) => `約 ${h} kcal/時間`,
        tdeeCardTitle: '1日の総消費カロリー (TDEE)',
        tdeeCardSub: (factor: number, weekly: number) =>
          `BMR × ${factor} · 週間 ${weekly.toLocaleString()} kcal`,
        bmrCardTitle: '基礎代謝量 (BMR)',
        bmrCardSub: (pct: number) => `Mifflin-St Jeor 式 · TDEE の ${pct}%`,
        activityBurnTitle: '日々の活動消費カロリー',
        activityBurnSub: (pct: number) => `生活活動＋運動 · TDEE の ${pct}%`,
        goalsTitle: '目的別1日摂取カロリー目安と週間体重変化試算',
        goalsSubtitle:
          '体脂肪約 7,700 kcal/kg（約 3,500 kcal/lb）換算に基づく参考目安',
        weeklyChangeLabel: '週間体重変化目安',
        fourWeekLabel: '4週間目安',
        weeklyDeltaLabel: '週間収支',
        goalMeta: {
          mild_loss: {
            title: '緩やかな減量',
            badge: 'TDEE − 500 kcal',
            desc: '無理のない赤字で着実に脂肪を減らす目安カロリー',
          },
          maintain: {
            title: '体重維持',
            badge: 'TDEE ± 0 kcal',
            desc: '総消費量と釣り合い、現在の体重を保つ目安',
          },
          mild_gain: {
            title: '緩やかな増量',
            badge: 'TDEE + 300 kcal',
            desc: '余分な脂肪を抑えながら筋量アップを狙う目安',
          },
        } as Record<TdeeGoalId, { title: string; badge: string; desc: string }>,
        lowCalorieWarning:
          'BMR または 1,200 kcal/日を下回っています。過度なカロリー制限は体調不良や筋量低下を招く恐れがあります。',
        breakdownTitle: '消費カロリーの内訳と計算式',
        breakdownSub: '基礎代謝と活動消費が TDEE を構成する割合',
        bmrBarLabel: '基礎代謝 (BMR)',
        tdeeBarLabel: '総消費 (TDEE)',
        activitySliceLabel: '活動消費',
        bmrEquationLabel: 'BMR 式 (Mifflin-St Jeor)',
        tdeeEquationLabel: 'TDEE 式',
        equationMifflinMale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
        equationMifflinFemale: (w: number, h: number, a: number) =>
          `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
        activityTableTitle: '5段階の活動レベル別 TDEE 一覧',
        activityTableSub: '行をクリックすると活動レベルを切り替えられます',
        colActivity: '活動レベル',
        colTdee: '維持 (TDEE)',
        colLoss: '緩やか減量 (−500)',
        colGain: '緩やか増量 (+300)',
        complementTitle: '関連ツールとの使い分け',
        complementBody:
          '本ツールは 5 段階の活動係数（座位 ×1.2〜アスリート ×1.9）による TDEE 算出と −500 / +300 kcal 調整時の週間体重変化試算に特化しています。計算式比較は BMR 計算機、PFC バランス設計はマクロ栄養素計算機もご活用ください。',
        relatedToolsLabel: '関連ツール',
        linkBmr: 'BMR 基礎代謝計算機',
        linkMacro: 'マクロ栄養素計算機',
        linkDailyCalorie: '1日の必要カロリー計算機',
        linkWeightLoss: '減量計画計算機',
        disclaimerText:
          '免責事項：表示値は Mifflin-St Jeor 式と平均的な活動係数に基づく概算であり、筋量や体質・健康状態によって個人差があります。あくまで参考値であり、医療・栄養指導に代わるものではありません。',
        reportHeader: 'DevToolBox TDEE 消費カロリー試算レポート',
        errors: {
          invalid_unit: '単位系の指定が正しくありません。',
          invalid_gender: '性別を選択してください。',
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
          invalid_height:
            unit === 'metric'
              ? `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
          invalid_weight:
            unit === 'metric'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
          invalid_activity: '活動レベルを選択してください。',
        } as Record<TdeeErrorCode, string>,
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        office_male: '久坐男性 (175cm / 70kg)',
        light_female: '轻度活动女性 (163cm / 54kg)',
        moderate_runner: '中度健身男性 (178cm / 74kg)',
        athlete_pro: '运动员样本 (182cm / 78kg)',
        imperial_sample: '英制样本 (65in / 132lb)',
      } as Record<TdeePreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制报告',
      inputTitle: '身体参数与日常活动水平',
      genderLabel: '生理性别',
      male: '男性',
      female: '女性',
      unitLabel: '单位制切换',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      formulaBadgeLabel: 'Mifflin-St Jeor 公式',
      ageLabel: '年龄',
      ageUnit: '岁',
      heightLabel: '身高',
      heightUnitMetric: 'cm',
      heightUnitImperial: 'in',
      weightLabel: '体重',
      weightUnitMetric: 'kg',
      weightUnitImperial: 'lb',
      activityLabel: '活动水平与活动系数（5 档）',
      activityNames: {
        sedentary: '久坐 (×1.2)',
        light: '轻度活动 (×1.375)',
        moderate: '中度活动 (×1.55)',
        active: '高度活动 (×1.725)',
        athlete: '运动员 (×1.9)',
      } as Record<TdeeActivityLevelId, string>,
      activityDescs: {
        sedentary: '办公室久坐，日常几乎无规律运动',
        light: '每周轻度运动或步行锻炼 1–3 天',
        moderate: '每周中等强度运动或力量训练 3–5 天',
        active: '每周高强度训练或运动 6–7 天',
        athlete: '每日双练、专业竞技或重体力劳动',
      } as Record<TdeeActivityLevelId, string>,
      kcalPerDay: 'kcal/天',
      kcalPerWeek: 'kcal/周',
      kcalPerHour: (h: number) => `约 ${h} kcal/小时`,
      tdeeCardTitle: '每日总能量消耗（TDEE）',
      tdeeCardSub: (factor: number, weekly: number) =>
        `BMR × ${factor} · 每周约 ${weekly.toLocaleString()} kcal`,
      bmrCardTitle: '基础代谢率（BMR）',
      bmrCardSub: (pct: number) => `Mifflin-St Jeor 公式 · 占 TDEE ${pct}%`,
      activityBurnTitle: '日常活动与运动消耗',
      activityBurnSub: (pct: number) => `日常活动 + 锻炼 · 占 TDEE ${pct}%`,
      goalsTitle: '每日热量参考与每周体重变化估算',
      goalsSubtitle:
        '按 1 kg 体重变化约对应 7,700 kcal（约 3,500 kcal/lb）热量差值估算',
      weeklyChangeLabel: '每周体重变化估算',
      fourWeekLabel: '4 周累计估算',
      weeklyDeltaLabel: '每周热量差',
      goalMeta: {
        mild_loss: {
          title: '温和减重',
          badge: 'TDEE − 500 kcal',
          desc: '保持每日 500 kcal 温和热量缺口，稳步减脂并减少肌肉流失',
        },
        maintain: {
          title: '维持体重',
          badge: 'TDEE ± 0 kcal',
          desc: '每日摄入与总消耗持平，用于稳定当前体重与代谢水平',
        },
        mild_gain: {
          title: '温和增重',
          badge: 'TDEE + 300 kcal',
          desc: '保持每日 300 kcal 适度热量盈余，配合抗阻训练增肌少囤脂',
        },
      } as Record<TdeeGoalId, { title: string; badge: string; desc: string }>,
      lowCalorieWarning:
        '该减重热量已低于基础代谢（BMR）或 1,200 kcal/天，长期过低摄入可能导致代谢适应、乏力或肌肉流失。',
      breakdownTitle: '能量构成与公式明细',
      breakdownSub: '静息基础代谢与日常活动消耗的占比拆解',
      bmrBarLabel: '基础代谢 (BMR)',
      tdeeBarLabel: '总消耗 (TDEE)',
      activitySliceLabel: '活动消耗',
      bmrEquationLabel: 'BMR 计算式 (Mifflin-St Jeor)',
      tdeeEquationLabel: 'TDEE 计算式',
      equationMifflinMale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} + 5`,
      equationMifflinFemale: (w: number, h: number, a: number) =>
        `10 × ${w} + 6.25 × ${h} − 5 × ${a} − 161`,
      activityTableTitle: '5 档活动水平 TDEE 全景对比',
      activityTableSub: '点击任意一行可快速切换当前活动水平',
      colActivity: '活动水平',
      colTdee: '维持 (TDEE)',
      colLoss: '温和减重 (−500)',
      colGain: '温和增重 (+300)',
      complementTitle: '与站内相关工具的定位区分',
      complementBody:
        '本工具专注于每日总能量消耗（TDEE）测算：支持公/英制切换、久坐至运动员 5 档系数对比，以及维持体重、温和减重（−500 kcal）、温和增重（+300 kcal）的每日热量与每周体重变化估算；若需对比双公式基础代谢可前往「BMR 计算器」，若需拆分蛋白/碳水/脂肪克数可配合「宏量营养素计算器」使用。',
      relatedToolsLabel: '相关健康工具',
      linkBmr: '基础代谢率 BMR 计算器',
      linkMacro: '宏量营养素计算器',
      linkDailyCalorie: '每日热量需求计算器',
      linkWeightLoss: '减重计划计算器',
      disclaimerText:
        '免责声明：本工具基于 Mifflin-St Jeor 公式与常规活动系数进行数学估算，未计入肌肉量差异、甲状腺/代谢疾病或孕期等个体情况。页面数据仅为估算参考，不构成医疗诊断或专业营养建议。',
      reportHeader: 'DevToolBox TDEE 每日总消耗计算报告',
      errors: {
        invalid_unit: '单位制参数无效，请选择公制或英制。',
        invalid_gender: '请选择有效的生理性别。',
        invalid_age: `请输入 ${MIN_AGE}–${MAX_AGE} 岁之间的有效年龄。`,
        invalid_height:
          unit === 'metric'
            ? `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`
            : `请输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效身高。`,
        invalid_weight:
          unit === 'metric'
            ? `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重。`
            : `请输入 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间的有效体重。`,
        invalid_activity: '请选择有效的活动水平档位。',
      } as Record<TdeeErrorCode, string>,
    }
  }, [language, unit])

  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
  const heightStep = unit === 'metric' ? 1 : 0.5
  const heightUnitLabel = unit === 'metric' ? ui.heightUnitMetric : ui.heightUnitImperial

  const weightMin = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const weightMax = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightStep = unit === 'metric' ? 0.5 : 1
  const weightUnitLabel = unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial

  const handleUnitSwitch = (nextUnit: TdeeUnitSystem) => {
    if (nextUnit === unit) return
    const parsedH = Number(heightInput)
    const parsedW = Number(weightInput)

    const nextHeightMin = nextUnit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
    const nextHeightMax = nextUnit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
    const nextWeightMin = nextUnit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
    const nextWeightMax = nextUnit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB

    const convertedH =
      Number.isFinite(parsedH) && heightInput.trim() !== ''
        ? convertHeightValue(parsedH, unit, nextUnit)
        : nextUnit === 'metric'
          ? 175
          : 69
    const convertedW =
      Number.isFinite(parsedW) && weightInput.trim() !== ''
        ? convertWeightValue(parsedW, unit, nextUnit)
        : nextUnit === 'metric'
          ? 70
          : 154

    setUnit(nextUnit)
    setHeightInput(String(clamp(convertedH, nextHeightMin, nextHeightMax)))
    setWeightInput(String(clamp(convertedW, nextWeightMin, nextWeightMax)))
  }

  const applyPreset = (preset: TdeePreset) => {
    setUnit(preset.unit)
    setGender(preset.gender)
    setAgeInput(String(preset.age))
    setHeightInput(String(preset.height))
    setWeightInput(String(preset.weight))
    setActivityLevel(preset.activityLevel)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const data = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const sliderAgeVal = clamp(
    Number.isFinite(Number(ageInput)) && ageInput.trim() !== '' ? Number(ageInput) : MIN_AGE,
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
      `${ui.genderLabel}: ${genderLabel} | ${ui.ageLabel}: ${data.age} ${ui.ageUnit}`,
      `${ui.heightLabel}: ${data.heightCm} cm (${data.heightIn} in) | ${ui.weightLabel}: ${data.weightKg} kg (${data.weightLb} lb)`,
      `${ui.activityLabel}: ${ui.activityNames[data.activityLevel]}`,
      `BMR (Mifflin-St Jeor): ${data.bmr} ${ui.kcalPerDay}`,
      `TDEE: ${data.tdee} ${ui.kcalPerDay} (${data.weeklyTdee.toLocaleString()} ${ui.kcalPerWeek})`,
      `${ui.goalMeta.mild_loss.title} (${ui.goalMeta.mild_loss.badge}): ${data.goals.mildLoss.calories} ${ui.kcalPerDay} (${formatSignedNumber(data.goals.mildLoss.weeklyWeightChangeKg)} kg / ${formatSignedNumber(data.goals.mildLoss.weeklyWeightChangeLb)} lb / week)`,
      `${ui.goalMeta.maintain.title} (${ui.goalMeta.maintain.badge}): ${data.goals.maintain.calories} ${ui.kcalPerDay} (0.00 kg / week)`,
      `${ui.goalMeta.mild_gain.title} (${ui.goalMeta.mild_gain.badge}): ${data.goals.mildGain.calories} ${ui.kcalPerDay} (${formatSignedNumber(data.goals.mildGain.weeklyWeightChangeKg)} kg / ${formatSignedNumber(data.goals.mildGain.weeklyWeightChangeLb)} lb / week)`,
    ]
    return lines.join('\n')
  }, [data, ui])

  const goalCardStyles: Record<
    TdeeGoalId,
    {
      icon: typeof TrendingDown
      card: string
      badge: string
      valueText: string
    }
  > = {
    mild_loss: {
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
    mild_gain: {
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
            {TDEE_PRESETS.map(preset => (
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {ui.formulaBadgeLabel}
            </span>
          </div>

          {/* Row 1: Gender & Unit System */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          </div>

          {/* Row 2: Age, Height, Weight (Number + Slider Sync) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Age */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="tdee-age" className="label text-xs mb-0">
                  {ui.ageLabel} ({ui.ageUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {MIN_AGE}–{MAX_AGE} {ui.ageUnit}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="tdee-age"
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
                <label htmlFor="tdee-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({heightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {heightMin}–{heightMax} {heightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="tdee-height"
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
                <label htmlFor="tdee-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({weightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {weightMin}–{weightMax} {weightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="tdee-weight"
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
              {TDEE_ACTIVITY_LEVELS.map(level => {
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
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{ui.errors[calcError]}</span>
          </div>
        )}

        {/* Main Results */}
        {data && (
          <>
            {/* Top KPI Cards: TDEE (Primary), BMR, Activity Burn */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                  {ui.tdeeCardSub(data.activityFactor, data.weeklyTdee)} ·{' '}
                  {ui.kcalPerHour(data.hourlyTdee)}
                </p>
              </div>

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
                  {ui.bmrCardSub(data.bmrSharePercent)}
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

            {/* 3 Goal Calorie & Weekly Weight Change Cards */}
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
                    goal.id === 'mild_loss' && (goal.belowBmr || goal.belowSafeFloor)

                  return (
                    <div
                      key={goal.id}
                      className={`rounded-xl border p-4 sm:p-5 space-y-3 ${style.card}`}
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

                      <div className="rounded-lg bg-white/70 dark:bg-gray-900/60 border border-gray-200/70 dark:border-gray-800 p-2.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-500 dark:text-gray-400">
                            {ui.weeklyChangeLabel}
                          </span>
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {formatSignedNumber(goal.weeklyWeightChangeKg)} kg /{' '}
                            {formatSignedNumber(goal.weeklyWeightChangeLb)} lb
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                          <span>{ui.fourWeekLabel}</span>
                          <span className="font-mono">
                            {formatSignedNumber(goal.fourWeekChangeKg)} kg (
                            {formatSignedNumber(goal.fourWeekChangeLb)} lb)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                          <span>{ui.weeklyDeltaLabel}</span>
                          <span className="font-mono">
                            {goal.weeklyDeltaKcal > 0
                              ? `+${goal.weeklyDeltaKcal.toLocaleString()}`
                              : goal.weeklyDeltaKcal.toLocaleString()}{' '}
                            kcal
                          </span>
                        </div>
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

            {/* Energy Breakdown + 5-Tier Activity Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Energy Breakdown & Formula */}
              <div className="card p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.breakdownTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.breakdownSub}
                  </p>
                </div>

                {/* Stacked Bar: BMR vs Activity */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {ui.tdeeBarLabel}: {data.tdee.toLocaleString()} kcal
                    </span>
                    <span className="font-mono text-gray-500 dark:text-gray-400">
                      {data.bmrSharePercent}% / {data.activitySharePercent}%
                    </span>
                  </div>
                  <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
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
                      {ui.bmrBarLabel}: {data.bmr.toLocaleString()} kcal
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      {ui.activitySliceLabel}: {data.activityBurn.toLocaleString()} kcal
                    </span>
                  </div>
                </div>

                {/* Substituted Formula Expression */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2 text-xs text-gray-600 dark:text-gray-400 font-mono">
                  <div className="break-all">
                    <span className="font-sans font-medium text-gray-700 dark:text-gray-300">
                      {ui.bmrEquationLabel}:{' '}
                    </span>
                    {data.gender === 'male'
                      ? ui.equationMifflinMale(data.weightKg, data.heightCm, data.age)
                      : ui.equationMifflinFemale(data.weightKg, data.heightCm, data.age)}{' '}
                    = {data.rawBmr.toFixed(1)} kcal
                  </div>
                  <div className="break-all">
                    <span className="font-sans font-medium text-gray-700 dark:text-gray-300">
                      {ui.tdeeEquationLabel}:{' '}
                    </span>
                    {data.rawBmr.toFixed(1)} × {data.activityFactor} = {data.rawTdee.toFixed(1)}{' '}
                    kcal ({data.tdee.toLocaleString()} kcal)
                  </div>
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
                        <th className="py-2 px-2 font-medium text-right">{ui.colLoss}</th>
                        <th className="py-2 pl-2 font-medium text-right">{ui.colGain}</th>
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
                            {row.mildLossCalories.toLocaleString()}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-amber-600 dark:text-amber-400">
                            {row.mildGainCalories.toLocaleString()}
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

        {/* Complementary Tools Info */}
        <div className="card p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-brand-500" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.complementTitle}
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {ui.complementBody}
          </p>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {ui.relatedToolsLabel}:
            </span>
            <Link
              to="/misc/bmr-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition-colors"
            >
              <span>{ui.linkBmr}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/macro-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkMacro}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/daily-calorie-calculator"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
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
