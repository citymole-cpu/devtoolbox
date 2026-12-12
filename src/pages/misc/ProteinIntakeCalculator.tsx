import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  PROTEIN_GOAL_TIERS,
  PROTEIN_KCAL_PER_GRAM,
  calculateProteinIntake,
  convertWeight,
  type FoodProteinId,
  type ProteinGoalId,
  type ProteinIntakeErrorCode,
  type ProteinWeightUnit,
} from '../../lib/proteinIntakeCalculator'
import {
  Activity,
  AlertCircle,
  Dumbbell,
  Flame,
  Info,
  RotateCcw,
  Scale,
  Sparkles,
  Target,
  Utensils,
} from 'lucide-react'

interface QuickPreset {
  id: 'sedentary_60' | 'fitness_70' | 'muscle_75' | 'cut_68' | 'endurance_155lb'
  unit: ProteinWeightUnit
  weight: string
  goal: ProteinGoalId
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'sedentary_60',
    unit: 'kg',
    weight: '60',
    goal: 'sedentary',
  },
  {
    id: 'fitness_70',
    unit: 'kg',
    weight: '70',
    goal: 'general_fitness',
  },
  {
    id: 'muscle_75',
    unit: 'kg',
    weight: '75',
    goal: 'muscle_gain',
  },
  {
    id: 'cut_68',
    unit: 'kg',
    weight: '68',
    goal: 'fat_loss',
  },
  {
    id: 'endurance_155lb',
    unit: 'lb',
    weight: '155',
    goal: 'endurance',
  },
] as const

const DEFAULT_PRESET = QUICK_PRESETS[1]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function formatRangeGrams(minG: number, maxG: number): string {
  return minG === maxG ? `${minG} g` : `${minG}–${maxG} g`
}

function formatPerKgRange(minPerKg: number, maxPerKg: number): string {
  return minPerKg === maxPerKg
    ? `${minPerKg} g/kg`
    : `${minPerKg}–${maxPerKg} g/kg`
}

export default function ProteinIntakeCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<ProteinWeightUnit>(DEFAULT_PRESET.unit)
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_PRESET.weight)
  const [goal, setGoal] = useState<ProteinGoalId>(DEFAULT_PRESET.goal)

  const result = useMemo(
    () =>
      calculateProteinIntake({
        unit,
        weight: weightInput,
        goal,
      }),
    [unit, weightInput, goal]
  )

  const minWeight = unit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const maxWeight = unit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const sliderMin = unit === 'kg' ? 35 : 80
  const sliderMax = unit === 'kg' ? 150 : 330

  const weightSliderValue = useMemo(() => {
    const n = Number(weightInput)
    return Number.isFinite(n)
      ? clamp(Math.round(n), sliderMin, sliderMax)
      : unit === 'kg'
        ? 70
        : 154
  }, [weightInput, sliderMin, sliderMax, unit])

  const handleUnitChange = (nextUnit: ProteinWeightUnit) => {
    if (nextUnit === unit) return
    const parsed = Number(weightInput.trim())
    if (weightInput.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertWeight(parsed, unit, nextUnit, 1)
      setWeightInput(String(converted))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: QuickPreset) => {
    setUnit(preset.unit)
    setWeightInput(preset.weight)
    setGoal(preset.goal)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Body Weight & Activity / Goal',
        presetsLabel: 'Quick Presets',
        presetNames: {
          sedentary_60: '60 kg · Sedentary',
          fitness_70: '70 kg · General Fitness',
          muscle_75: '75 kg · Muscle Gain',
          cut_68: '68 kg · Fat Loss',
          endurance_155lb: '155 lb · Endurance',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        unitLabel: 'Weight Unit',
        metricLabel: 'Metric (kg)',
        imperialLabel: 'Imperial (lb)',
        weightLabel: 'Body Weight',
        weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
        convertedWeight: (val: number, u: string) => `≈ ${val} ${u}`,
        sliderHint: (min: number, max: number, u: string) =>
          `${min}–${max} ${u} slider`,
        goalLabel: 'Activity & Fitness Goal (General Reference Ranges)',
        goalOptions: {
          sedentary: {
            title: 'Sedentary Maintenance',
            desc: 'Baseline RDA for low daily physical activity',
          },
          general_fitness: {
            title: 'General Fitness',
            desc: 'Regular light-to-moderate exercise & health maintenance',
          },
          endurance: {
            title: 'Endurance Sports',
            desc: 'Running, cycling, swimming & sustained aerobic training',
          },
          muscle_gain: {
            title: 'Muscle Gain / Strength',
            desc: 'Resistance training & hypertrophy support',
          },
          fat_loss: {
            title: 'Fat Loss / Muscle Retention',
            desc: 'Calorie deficit phase to help preserve lean mass',
          },
        } as Record<ProteinGoalId, { title: string; desc: string }>,
        heroTitle: 'Daily Recommended Protein Intake',
        heroMidLabel: 'Midpoint Target',
        heroRangeLabel: 'Recommended Range',
        heroCaloriesLabel: 'Protein Energy',
        heroFactorLabel: 'Intake Coefficient',
        perDayUnit: 'g / day',
        perKgUnit: 'g/kg',
        perLbUnit: 'g/lb',
        kcalUnit: 'kcal',
        breakdownTitle: 'Goal Tier Comparison (Current Weight)',
        breakdownSub: 'Compare daily protein targets across all activity tiers',
        tierColGoal: 'Goal Tier',
        tierColFactor: 'g / kg',
        tierColRange: 'Daily Range',
        tierColMid: 'Midpoint',
        activeBadge: 'Selected',
        mealTitle: 'Per-Meal Protein Distribution (3 / 4 / 5 Meals)',
        mealSubtitle:
          'Evenly dividing daily intake helps support steady amino acid availability across meals.',
        mealCountLabel: (n: number) => `${n} Meals / Day`,
        mealMidCol: 'Midpoint / Meal',
        mealRangeCol: 'Range / Meal',
        foodTitle: 'Common Food Protein Equivalent Reference (Approx.)',
        foodSubtitle:
          'Values are approximate nutritional averages for quick estimation; combine varied protein sources in daily meals.',
        foodColName: 'Food Item',
        foodColServing: 'Reference Serving',
        foodColPer100: 'Per 100 g/ml (Approx.)',
        foodColPerServing: 'Protein / Serving (Approx.)',
        foodColEquivalent: 'Sole-Source Daily Midpoint Equiv.',
        foods: {
          egg: {
            name: 'Whole Egg',
            serving: '1 large egg (~50 g)',
            note: 'Boiled / poached edible portion',
          },
          chicken_breast: {
            name: 'Chicken Breast (Raw)',
            serving: '100 g raw',
            note: 'Skinless raw (~31 g when cooked)',
          },
          milk: {
            name: 'Whole / Skim Milk',
            serving: '1 cup (~250 ml)',
            note: 'Standard cow milk',
          },
          firm_tofu: {
            name: 'Firm Tofu',
            serving: '150 g serving',
            note: 'Protein varies by water content',
          },
          greek_yogurt: {
            name: 'Plain Greek Yogurt',
            serving: '150 g cup',
            note: 'Unsweetened strained yogurt',
          },
          whey_scoop: {
            name: 'Whey Protein Powder',
            serving: '1 scoop (~30 g)',
            note: 'Typical ~80% protein isolate/concentrate',
          },
        } as Record<FoodProteinId, { name: string; serving: string; note: string }>,
        servingsUnit: (s: number, amt: number, u: string) =>
          `≈ ${s} servings (${amt} ${u})`,
        disclaimerTitle: 'General Reference Notice',
        disclaimerText:
          'All tiers represent general nutrition reference ranges for healthy adults rather than individualized medical prescriptions. For individuals with higher body fat, estimating lean body mass or target weight can avoid overestimation. Consult a physician or registered dietitian if you have kidney disease or specific metabolic conditions.',
        errors: {
          invalid_unit: 'Unsupported weight unit.',
          invalid_goal: 'Invalid activity / goal tier.',
          empty_weight: 'Please enter your body weight to calculate protein intake.',
          invalid_weight: 'Please enter a valid numeric body weight.',
          non_positive_weight: 'Body weight must be greater than 0.',
          weight_out_of_range: `Body weight must be between ${minWeight} and ${maxWeight} ${unit}.`,
        } as Record<ProteinIntakeErrorCode, string>,
        reportTitle: 'Daily Protein Intake Report',
        reportWeight: 'Body Weight',
        reportGoal: 'Goal Tier',
        reportFactor: 'Reference Factor',
        reportRange: 'Daily Range',
        reportMid: 'Daily Midpoint',
        reportMeals: 'Meal Distribution',
        reportFoods: 'Approx. Food Equivalents (Midpoint)',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '体重と活動・目的設定',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          sedentary_60: '60 kg・デスクワーク',
          fitness_70: '70 kg・一般フィットネス',
          muscle_75: '75 kg・筋肥大 / 増量',
          cut_68: '68 kg・減量 / 筋量維持',
          endurance_155lb: '155 lb・持久系スポーツ',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        unitLabel: '体重単位',
        metricLabel: 'メートル法 (kg)',
        imperialLabel: 'ヤードポンド法 (lb)',
        weightLabel: '体重',
        weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
        convertedWeight: (val: number, u: string) => `≈ ${val} ${u}`,
        sliderHint: (min: number, max: number, u: string) =>
          `${min}–${max} ${u} スライダー`,
        goalLabel: '活動レベル・目的区分（一般的な参考範囲）',
        goalOptions: {
          sedentary: {
            title: '座り中心・維持',
            desc: '運動習慣が少ない成人の基礎推奨量（RDA 基準）',
          },
          general_fitness: {
            title: '一般フィットネス',
            desc: '週数回の軽〜中強度の運動・健康維持向け',
          },
          endurance: {
            title: '持久系スポーツ',
            desc: 'ランニング・サイクリング・水泳などの有酸素運動向け',
          },
          muscle_gain: {
            title: '筋肥大・増量',
            desc: 'レジスタンス運動・筋トレによる筋肉増加向け',
          },
          fat_loss: {
            title: '減量・筋肉維持',
            desc: 'カロリー制限期における除脂肪体重の維持向け',
          },
        } as Record<ProteinGoalId, { title: string; desc: string }>,
        heroTitle: '1日の推奨タンパク質摂取量',
        heroMidLabel: '中央値目安',
        heroRangeLabel: '推奨範囲',
        heroCaloriesLabel: 'タンパク質由来カロリー',
        heroFactorLabel: '体重あたり係数',
        perDayUnit: 'g / 日',
        perKgUnit: 'g/kg',
        perLbUnit: 'g/lb',
        kcalUnit: 'kcal',
        breakdownTitle: '目的別比較（現在の体重）',
        breakdownSub: '5つの活動・目的区分の摂取目安を一覧比較',
        tierColGoal: '目的区分',
        tierColFactor: 'g / kg',
        tierColRange: '1日の範囲',
        tierColMid: '中央値',
        activeBadge: '選択中',
        mealTitle: '食事回数別 1食あたり配分（3 / 4 / 5食）',
        mealSubtitle:
          '1日の摂取量を均等に分けることで、食事ごとの合成刺激を保ちやすくなります。',
        mealCountLabel: (n: number) => `1日 ${n} 食`,
        mealMidCol: '1食中央値',
        mealRangeCol: '1食範囲',
        foodTitle: '身近な食品のタンパク質換算目安（概算）',
        foodSubtitle:
          '数値は一般的な食品成分の平均的な概算値です。日常では複数の食材を組み合わせて摂取してください。',
        foodColName: '食品名',
        foodColServing: '1回分の目安量',
        foodColPer100: '100 g/ml あたり（約）',
        foodColPerServing: '1回分あたり（約）',
        foodColEquivalent: '中央値全量換算（参考）',
        foods: {
          egg: {
            name: '鶏卵（全卵）',
            serving: 'M〜Lサイズ 1個（約50 g）',
            note: '可食部ベースの概算',
          },
          chicken_breast: {
            name: '鶏むね肉（生）',
            serving: '生 100 g',
            note: '皮なし生（加熱後100gは約31g）',
          },
          milk: {
            name: '牛乳',
            serving: 'コップ1杯（約250 ml）',
            note: '普通牛乳ベース',
          },
          firm_tofu: {
            name: '木綿豆腐',
            serving: '150 g（約半丁）',
            note: '水分量により変動あり',
          },
          greek_yogurt: {
            name: 'ギリシャヨーグルト（無糖）',
            serving: '150 g カップ',
            note: '水切りプレーンタイプ',
          },
          whey_scoop: {
            name: 'ホエイプロテイン粉末',
            serving: '1スクープ（約30 g）',
            note: 'タンパク質含有率約80%製品想定',
          },
        } as Record<FoodProteinId, { name: string; serving: string; note: string }>,
        servingsUnit: (s: number, amt: number, u: string) =>
          `約 ${s} 回分（${amt} ${u}）`,
        disclaimerTitle: '一般的な参考値に関するご注意',
        disclaimerText:
          '本ツールの各区分は健康な成人向けの一般的な参考範囲であり、医療上の診断・処方ではありません。体脂肪率が高い場合は除脂肪体重や目標体重を基準にすると過大推計を避けられます。腎疾患などの持病がある方は医師・管理栄養士にご相談ください。',
        errors: {
          invalid_unit: '未対応の体重単位です。',
          invalid_goal: '無効な活動・目的区分です。',
          empty_weight: 'タンパク質摂取量を計算するには体重を入力してください。',
          invalid_weight: '有効な数値の体重を入力してください。',
          non_positive_weight: '体重は 0 より大きい値を入力してください。',
          weight_out_of_range: `体重は ${minWeight}〜${maxWeight} ${unit} の範囲で入力してください。`,
        } as Record<ProteinIntakeErrorCode, string>,
        reportTitle: '1日のタンパク質摂取量レポート',
        reportWeight: '体重',
        reportGoal: '目的区分',
        reportFactor: '参考係数',
        reportRange: '1日推奨範囲',
        reportMid: '1日中央値',
        reportMeals: '食事回数別配分',
        reportFoods: '食品換算目安（中央値）',
      }
    }

    return {
      inputTitle: '体重与活动目标设置',
      presetsLabel: '快捷预设',
      presetNames: {
        sedentary_60: '60 kg · 久坐维持',
        fitness_70: '70 kg · 一般健身',
        muscle_75: '75 kg · 增肌训练',
        cut_68: '68 kg · 减脂保肌',
        endurance_155lb: '155 lb · 耐力运动',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      unitLabel: '体重单位',
      metricLabel: '公制 (kg)',
      imperialLabel: '英制 (lb)',
      weightLabel: '当前体重',
      weightHint: (min: number, max: number, u: string) => `${min}–${max} ${u}`,
      convertedWeight: (val: number, u: string) => `≈ ${val} ${u}`,
      sliderHint: (min: number, max: number, u: string) =>
        `${min}–${max} ${u} 滑块调节`,
      goalLabel: '活动与训练目标档位（以下均为一般参考区间）',
      goalOptions: {
        sedentary: {
          title: '久坐维持',
          desc: '日常低活动量成人基础膳食推荐量（RDA 基准）',
        },
        general_fitness: {
          title: '一般健身',
          desc: '每周规律轻中度锻炼与日常健康体能维持',
        },
        endurance: {
          title: '耐力运动',
          desc: '跑步、骑行、游泳等中长距离有氧耐力训练',
        },
        muscle_gain: {
          title: '增肌训练',
          desc: '抗阻力量训练与肌肉合成增长阶段',
        },
        fat_loss: {
          title: '减脂保肌',
          desc: '热量缺口减脂期，提高蛋白占比减少肌肉流失',
        },
      } as Record<ProteinGoalId, { title: string; desc: string }>,
      heroTitle: '每日推荐蛋白质摄入量',
      heroMidLabel: '区间中位值',
      heroRangeLabel: '每日推荐区间',
      heroCaloriesLabel: '对应蛋白质热量',
      heroFactorLabel: '单位体重系数',
      perDayUnit: 'g / 天',
      perKgUnit: 'g/kg',
      perLbUnit: 'g/lb',
      kcalUnit: 'kcal',
      breakdownTitle: '各目标档位横向对比（按当前体重）',
      breakdownSub: '快速对比五种常见活动与训练目标的每日推荐蛋白量',
      tierColGoal: '目标档位',
      tierColFactor: '系数 (g/kg)',
      tierColRange: '每日推荐区间',
      tierColMid: '中位值',
      activeBadge: '当前',
      mealTitle: '分餐分配表（3 / 4 / 5 餐）',
      mealSubtitle:
        '将全天蛋白质均匀拆分到各餐，有助于提升吸收利用率并保持饱腹感。',
      mealCountLabel: (n: number) => `每日 ${n} 餐`,
      mealMidCol: '每餐中位值',
      mealRangeCol: '每餐区间',
      foodTitle: '常见食物蛋白质含量换算参考（均为约数）',
      foodSubtitle:
        '下表为常见食材营养约数，仅作直观换算参考；日常建议蛋奶肉豆多种来源搭配。',
      foodColName: '常见食物',
      foodColServing: '参考单份规格',
      foodColPer100: '每 100 g/ml 约含',
      foodColPerServing: '每份约含蛋白',
      foodColEquivalent: '若单一来源折合全天中位值',
      foods: {
        egg: {
          name: '鸡蛋（全蛋）',
          serving: '1 个大号鸡蛋（约 50 g）',
          note: '去壳可食部约数',
        },
        chicken_breast: {
          name: '鸡胸肉（生重）',
          serving: '生肉 100 g',
          note: '去皮生重（熟鸡胸肉 100 g 约 31 g）',
        },
        milk: {
          name: '纯牛奶',
          serving: '1 杯（约 250 ml）',
          note: '常见全脂/脱脂牛奶约数',
        },
        firm_tofu: {
          name: '北豆腐 / 老豆腐',
          serving: '1 份（约 150 g）',
          note: '因含水量不同略有差异',
        },
        greek_yogurt: {
          name: '无糖希腊酸奶',
          serving: '1 杯（约 150 g）',
          note: '滤乳清高蛋白酸奶约数',
        },
        whey_scoop: {
          name: '乳清蛋白粉',
          serving: '1 勺（约 30 g）',
          note: '按常见约 80% 蛋白含量估算',
        },
      } as Record<FoodProteinId, { name: string; serving: string; note: string }>,
      servingsUnit: (s: number, amt: number, u: string) =>
        `约 ${s} 份（${amt} ${u}）`,
      disclaimerTitle: '一般参考区间与健康提示',
      disclaimerText:
        '页面所有系数与推荐区间均为针对一般健康成人的营养学参考值，不可替代临床营养师或医生建议。若体脂率较高，建议改用去脂体重或目标体重估算，以免高估需求；肾功能异常或有特殊代谢疾病者请遵医嘱控制蛋白质摄入。',
      errors: {
        invalid_unit: '不支持的体重单位。',
        invalid_goal: '无效的活动或目标档位。',
        empty_weight: '请输入体重以计算每日蛋白质推荐摄入量。',
        invalid_weight: '请输入有效的数字体重。',
        non_positive_weight: '体重必须大于 0。',
        weight_out_of_range: `体重需在 ${minWeight}–${maxWeight} ${unit} 之间。`,
      } as Record<ProteinIntakeErrorCode, string>,
      reportTitle: '每日蛋白质摄入量计算报告',
      reportWeight: '体重',
      reportGoal: '目标档位',
      reportFactor: '参考系数',
      reportRange: '每日推荐区间',
      reportMid: '每日中位值',
      reportMeals: '分餐分配参考',
      reportFoods: '常见食物换算参考（约数，按中位值）',
    }
  }, [language, minWeight, maxWeight, unit])

  const summaryText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const lines = [
      ui.reportTitle,
      `${ui.reportWeight}: ${d.weightKg} kg (${d.weightLb} lb)`,
      `${ui.reportGoal}: ${ui.goalOptions[d.goal].title}`,
      `${ui.reportFactor}: ${formatPerKgRange(d.minPerKg, d.maxPerKg)}`,
      `${ui.reportRange}: ${formatRangeGrams(d.minGrams, d.maxGrams)}`,
      `${ui.reportMid}: ${d.midGrams} g (${d.midCalories} ${ui.kcalUnit})`,
      '',
      `${ui.reportMeals}:`,
      ...d.mealSplits.map(
        split =>
          `- ${ui.mealCountLabel(split.mealsPerDay)}: ${split.midGramsPerMeal} g (${formatRangeGrams(split.minGramsPerMeal, split.maxGramsPerMeal)})`
      ),
      '',
      `${ui.reportFoods}:`,
      ...d.foodEquivalents.map(
        food =>
          `- ${ui.foods[food.id].name} (~${food.proteinPerServing} g / ${ui.foods[food.id].serving}): ${ui.servingsUnit(food.servingsForDailyMid, food.amountForDailyMid, food.servingUnit)}`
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

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <section className="card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-emerald-500" />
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
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-full text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Weight & Unit Input */}
          <div className="space-y-3 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="protein-weight-input"
                className="label text-xs mb-0 inline-flex items-center gap-1.5"
              >
                <Scale className="w-3.5 h-3.5 text-emerald-500" />
                {ui.weightLabel}
              </label>
              <div
                role="group"
                aria-label={ui.unitLabel}
                className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleUnitChange('kg')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    unit === 'kg'
                      ? 'bg-emerald-500 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  {ui.metricLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('lb')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    unit === 'lb'
                      ? 'bg-emerald-500 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  {ui.imperialLabel}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-4 relative">
                <input
                  id="protein-weight-input"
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
                  {unit}
                </span>
              </div>

              <div className="md:col-span-8 space-y-1.5">
                <input
                  aria-label={`${ui.weightLabel} slider`}
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={1}
                  value={weightSliderValue}
                  onChange={e => setWeightInput(e.target.value)}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  <span>{ui.sliderHint(sliderMin, sliderMax, unit)}</span>
                  <span>{ui.weightHint(minWeight, maxWeight, unit)}</span>
                  {result.ok && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {unit === 'kg'
                        ? ui.convertedWeight(result.data.weightLb, 'lb')
                        : ui.convertedWeight(result.data.weightKg, 'kg')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Activity & Goal Tier Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 inline-flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-emerald-500" />
              {ui.goalLabel}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PROTEIN_GOAL_TIERS.map(tier => {
                const selected = goal === tier.id
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setGoal(tier.id)}
                    className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-emerald-400 dark:hover:border-emerald-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {ui.goalOptions[tier.id].title}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                            selected
                              ? 'bg-emerald-500'
                              : 'bg-gray-300 dark:bg-gray-700'
                          }`}
                        />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                        {ui.goalOptions[tier.id].desc}
                      </p>
                    </div>
                    <div className="mt-2.5 pt-2 border-t border-gray-200/70 dark:border-gray-800/70 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                      {formatPerKgRange(tier.minPerKg, tier.maxPerKg)}
                    </div>
                  </button>
                )
              })}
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
            {/* Hero Result + Tier Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Hero Intake Card */}
              <section className="card lg:col-span-5 flex flex-col justify-between bg-gradient-to-br from-emerald-50/90 to-teal-50/60 dark:from-emerald-950/40 dark:to-teal-950/20 border-emerald-200 dark:border-emerald-900/70">
                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    {ui.heroTitle}
                  </div>
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-emerald-600 dark:text-emerald-400">
                      {result.data.minGrams === result.data.maxGrams
                        ? result.data.minGrams
                        : `${result.data.minGrams}–${result.data.maxGrams}`}
                    </span>
                    <span className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                      {ui.perDayUnit}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/85 dark:bg-gray-900/70 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                    <span>{ui.heroMidLabel}:</span>
                    <span>{result.data.midGrams} g</span>
                    <span className="text-gray-400">·</span>
                    <span>{result.data.midCalories} {ui.kcalUnit}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-5 mt-5 border-t border-emerald-200/70 dark:border-emerald-800/60">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.heroFactorLabel}
                    </div>
                    <div className="text-sm font-semibold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                      {formatPerKgRange(result.data.minPerKg, result.data.maxPerKg)}
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {result.data.minPerLb === result.data.maxPerLb
                        ? `${result.data.minPerLb} ${ui.perLbUnit}`
                        : `${result.data.minPerLb}–${result.data.maxPerLb} ${ui.perLbUnit}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-amber-500" />
                      {ui.heroCaloriesLabel}
                    </div>
                    <div className="text-sm font-semibold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                      {result.data.minCalories === result.data.maxCalories
                        ? `${result.data.minCalories} ${ui.kcalUnit}`
                        : `${result.data.minCalories}–${result.data.maxCalories} ${ui.kcalUnit}`}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {PROTEIN_KCAL_PER_GRAM} kcal / g
                    </div>
                  </div>
                </div>
              </section>

              {/* Tier Comparison Card */}
              <section className="card lg:col-span-7 space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-500" />
                    {ui.breakdownTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.breakdownSub} ({result.data.weightKg} kg / {result.data.weightLb} lb)
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.tierColGoal}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.tierColFactor}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.tierColRange}</th>
                        <th className="py-2 pl-3 font-medium text-right">{ui.tierColMid}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {result.data.tierComparisons.map(item => {
                        const isActive = item.id === result.data.goal
                        return (
                          <tr
                            key={item.id}
                            onClick={() => setGoal(item.id)}
                            className={`cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                                : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                            }`}
                          >
                            <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                              <span>{ui.goalOptions[item.id].title}</span>
                              {isActive && (
                                <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500 text-white">
                                  {ui.activeBadge}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-600 dark:text-gray-400 whitespace-nowrap">
                              {item.minPerKg === item.maxPerKg
                                ? `${item.minPerKg}`
                                : `${item.minPerKg}–${item.maxPerKg}`}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-right text-gray-800 dark:text-gray-200 whitespace-nowrap">
                              {formatRangeGrams(item.minGrams, item.maxGrams)}
                            </td>
                            <td className="py-2.5 pl-3 font-mono font-semibold text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                              {item.midGrams} g
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            {/* Meal Distribution Table (3 / 4 / 5 meals) */}
            <section className="card space-y-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-emerald-500" />
                  {ui.mealTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.mealSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {result.data.mealSplits.map(split => (
                  <div
                    key={split.mealsPerDay}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.mealCountLabel(split.mealsPerDay)}
                      </span>
                      <span className="text-xs font-mono text-gray-400">
                        ÷ {split.mealsPerDay}
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {split.midGramsPerMeal} g
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-200/70 dark:border-gray-800/70">
                      <span>{ui.mealRangeCol}</span>
                      <span className="font-mono font-medium text-gray-700 dark:text-gray-300">
                        {split.minGramsPerMeal === split.maxGramsPerMeal
                          ? `${split.minGramsPerMeal} g`
                          : `${split.minGramsPerMeal}–${split.maxGramsPerMeal} g`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Common Food Protein Equivalent Reference Table */}
            <section className="card space-y-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-amber-500" />
                  {ui.foodTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.foodSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium">{ui.foodColName}</th>
                      <th className="py-2.5 px-3 font-medium">{ui.foodColServing}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.foodColPer100}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.foodColPerServing}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{ui.foodColEquivalent}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.data.foodEquivalents.map(food => {
                      const foodText = ui.foods[food.id]
                      return (
                        <tr
                          key={food.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                        >
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {foodText.name}
                            </div>
                            <div className="text-[11px] text-gray-400 dark:text-gray-500">
                              {foodText.note}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {foodText.serving}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            ~{food.proteinPer100} g
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-right text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            ~{food.proteinPerServing} g
                          </td>
                          <td className="py-2.5 pl-3 font-mono text-xs text-right text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {ui.servingsUnit(
                              food.servingsForDailyMid,
                              food.amountForDailyMid,
                              food.servingUnit
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* Health / Reference Disclaimer */}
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
