import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  convertWeight,
  detectMacroPreset,
  GOAL_RECOMMENDATIONS,
  MACRO_KCAL_PER_GRAM,
  MACRO_PRESETS,
  MAX_CALORIES,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_CALORIES,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  parseAndCalculateMacros,
  type MacroErrorCode,
  type MacroGoalId,
  type MacroNutrientKey,
  type MacroPresetId,
  type MacroWeightUnit,
  type ProteinRangeStatus,
} from '../../lib/macroCalculator'
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Info,
  PieChart,
  RotateCcw,
  Scale,
  Sliders,
  Target,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react'

interface QuickScenarioPreset {
  id: 'cut_1600' | 'maintain_2000' | 'bulk_2600' | 'keto_1800'
  calories: number
  goal: MacroGoalId
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
  weightKg: number
}

const QUICK_SCENARIOS: readonly QuickScenarioPreset[] = [
  {
    id: 'cut_1600',
    calories: 1600,
    goal: 'cut',
    proteinPercent: 40,
    carbsPercent: 30,
    fatPercent: 30,
    weightKg: 68,
  },
  {
    id: 'maintain_2000',
    calories: 2000,
    goal: 'maintain',
    proteinPercent: 30,
    carbsPercent: 40,
    fatPercent: 30,
    weightKg: 70,
  },
  {
    id: 'bulk_2600',
    calories: 2600,
    goal: 'bulk',
    proteinPercent: 30,
    carbsPercent: 45,
    fatPercent: 25,
    weightKg: 75,
  },
  {
    id: 'keto_1800',
    calories: 1800,
    goal: 'cut',
    proteinPercent: 20,
    carbsPercent: 5,
    fatPercent: 75,
    weightKg: 72,
  },
] as const

const DEFAULT_SCENARIO = QUICK_SCENARIOS[1]
const SLIDER_MIN_CALORIES = 800
const SLIDER_MAX_CALORIES = 5000

export default function MacroCalculator() {
  const { language } = useI18n()

  const [caloriesInput, setCaloriesInput] = useState<string>(
    String(DEFAULT_SCENARIO.calories)
  )
  const [goal, setGoal] = useState<MacroGoalId>(DEFAULT_SCENARIO.goal)
  const [proteinInput, setProteinInput] = useState<string>(
    String(DEFAULT_SCENARIO.proteinPercent)
  )
  const [carbsInput, setCarbsInput] = useState<string>(
    String(DEFAULT_SCENARIO.carbsPercent)
  )
  const [fatInput, setFatInput] = useState<string>(
    String(DEFAULT_SCENARIO.fatPercent)
  )
  const [weightUnit, setWeightUnit] = useState<MacroWeightUnit>('kg')
  const [weightInput, setWeightInput] = useState<string>(
    String(DEFAULT_SCENARIO.weightKg)
  )

  const parsedSum = useMemo(() => {
    const p = Number(proteinInput.trim())
    const c = Number(carbsInput.trim())
    const f = Number(fatInput.trim())
    if (!Number.isFinite(p) || !Number.isFinite(c) || !Number.isFinite(f)) {
      return null
    }
    return Math.round((p + c + f) * 100) / 100
  }, [proteinInput, carbsInput, fatInput])

  const activePreset = useMemo<MacroPresetId>(() => {
    const p = Number(proteinInput.trim())
    const c = Number(carbsInput.trim())
    const f = Number(fatInput.trim())
    if (!Number.isFinite(p) || !Number.isFinite(c) || !Number.isFinite(f)) {
      return 'custom'
    }
    return detectMacroPreset(p, c, f)
  }, [proteinInput, carbsInput, fatInput])

  const result = useMemo(
    () =>
      parseAndCalculateMacros({
        calories: caloriesInput,
        goal,
        proteinPercent: proteinInput,
        carbsPercent: carbsInput,
        fatPercent: fatInput,
        weight: weightInput,
        weightUnit,
      }),
    [caloriesInput, goal, proteinInput, carbsInput, fatInput, weightInput, weightUnit]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        scenarioNames: {
          cut_1600: 'Fat Loss (1,600 kcal · 40/30/30)',
          maintain_2000: 'Balanced (2,000 kcal · 30/40/30)',
          bulk_2600: 'Muscle Gain (2,600 kcal · 30/45/25)',
          keto_1800: 'Keto (1,800 kcal · 20/5/75)',
        } as Record<QuickScenarioPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        inputTitle: 'Daily Calorie Target & Macro Split',
        goalLabel: 'Fitness Goal',
        goalMeta: {
          cut: { title: 'Fat Loss', desc: 'Preserve lean mass (1.6–2.4 g/kg protein)' },
          maintain: { title: 'Maintain', desc: 'Balanced daily energy (1.2–1.8 g/kg protein)' },
          bulk: { title: 'Muscle Gain', desc: 'Fuel hypertrophy (1.6–2.2 g/kg protein)' },
        } as Record<MacroGoalId, { title: string; desc: string }>,
        caloriesLabel: 'Daily Target Calories',
        caloriesUnit: 'kcal/day',
        caloriesHint: `${MIN_CALORIES.toLocaleString()}–${MAX_CALORIES.toLocaleString()} kcal`,
        ratioPresetsLabel: 'Macro Ratio Presets (Protein / Carbs / Fat)',
        presetLabels: {
          balanced: 'Balanced',
          high_protein: 'High Protein',
          low_carb: 'Low Carb',
          keto: 'Ketogenic',
          muscle_gain: 'Muscle Gain',
          custom: 'Custom',
        } as Record<MacroPresetId, string>,
        customSplitLabel: 'Custom Macro Percentages (%)',
        sumLabel: 'Total',
        sumOk: 'Total = 100%',
        sumMismatch: (sum: number) => `Total is ${sum}% (must equal 100%)`,
        sumInvalid: 'Enter valid percentages totaling 100%',
        normalizeBtn: 'Auto-balance to 100%',
        weightLabel: 'Body Weight (Optional, for g/kg protein)',
        weightPlaceholder: 'Optional',
        weightHint: (unit: MacroWeightUnit) =>
          unit === 'kg'
            ? `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`
            : `${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb`,
        macroNames: {
          protein: 'Protein',
          carbs: 'Carbohydrates',
          fat: 'Fat',
        } as Record<MacroNutrientKey, string>,
        macroUnitG: 'g',
        kcalPerGramText: (k: number) => `${k} kcal/g`,
        perDay: '/ day',
        chartTitle: 'Calorie Share & Energy Breakdown',
        chartSubtitle: (kcal: number, recon: number) =>
          `Target ${kcal.toLocaleString()} kcal · Rounded macros ≈ ${recon.toLocaleString()} kcal`,
        proteinPerKgTitle: 'Protein Intake per kg Body Weight',
        proteinPerKgEmpty: 'Enter optional body weight above to view protein & macro intake per kg.',
        proteinStatusLabels: {
          low: 'Below target range',
          optimal: 'Within target range',
          high: 'Above target range',
        } as Record<ProteinRangeStatus, string>,
        proteinTargetHint: (min: number, max: number, goalTitle: string) =>
          `Recommended for ${goalTitle}: ${min}–${max} g/kg body weight`,
        mealSplitTitle: 'Per-Meal Macro Distribution Reference',
        mealSplitSubtitle: 'Even split across 3, 4, or 5 meals per day',
        mealsUnit: (n: number) => `${n} Meals / Day`,
        formulaTitle: 'Calculation Standard & Notes',
        formulaText:
          'Energy conversion factors: Protein = 4 kcal/g, Carbohydrates = 4 kcal/g, Fat = 9 kcal/g. Gram values are rounded to whole grams for daily meal tracking; exact 1-decimal values are used for per-kg calculations. Results are for dietary planning reference only and do not replace professional medical or dietetic advice.',
        errors: {
          invalid_goal: 'Please select a valid fitness goal.',
          invalid_calories: 'Please enter a valid numeric calorie target.',
          non_positive_calories: 'Daily target calories must be greater than 0.',
          calories_out_of_range: `Please enter daily calories between ${MIN_CALORIES} and ${MAX_CALORIES} kcal.`,
          invalid_percent: 'Please enter valid numeric percentages for Protein, Carbs, and Fat.',
          percent_out_of_range: 'Each macro percentage must be between 0% and 100%.',
          percent_sum_not_100: 'Protein + Carbs + Fat percentages must add up to exactly 100%.',
          invalid_weight: 'Please enter a valid positive body weight, or leave it blank.',
          weight_out_of_range:
            weightUnit === 'kg'
              ? `Body weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Body weight must be between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
          invalid_weight_unit: 'Invalid weight unit.',
        } as Record<MacroErrorCode, string>,
        reportHeader: 'Macronutrient Split Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック入力',
        scenarioNames: {
          cut_1600: '減量（1,600 kcal · 40/30/30）',
          maintain_2000: '維持（2,000 kcal · 30/40/30）',
          bulk_2600: '増量（2,600 kcal · 30/45/25）',
          keto_1800: 'ケト（1,800 kcal · 20/5/75）',
        } as Record<QuickScenarioPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        inputTitle: '1日の目標カロリーと PFC バランス設定',
        goalLabel: '目的タイプ',
        goalMeta: {
          cut: { title: '減量', desc: '筋肉維持を重視（1.6–2.4 g/kg 目安）' },
          maintain: { title: '体重維持', desc: 'バランス重視（1.2–1.8 g/kg 目安）' },
          bulk: { title: '増量・筋肥大', desc: 'トレーニング負荷対応（1.6–2.2 g/kg 目安）' },
        } as Record<MacroGoalId, { title: string; desc: string }>,
        caloriesLabel: '1日の目標摂取カロリー',
        caloriesUnit: 'kcal/日',
        caloriesHint: `${MIN_CALORIES.toLocaleString()}〜${MAX_CALORIES.toLocaleString()} kcal`,
        ratioPresetsLabel: 'PFC 配分プリセット（タンパク質 / 炭水化物 / 脂質）',
        presetLabels: {
          balanced: 'バランス',
          high_protein: '高タンパク',
          low_carb: '低糖質',
          keto: 'ケトジェニック',
          muscle_gain: '増量向け',
          custom: 'カスタム',
        } as Record<MacroPresetId, string>,
        customSplitLabel: 'カスタム PFC 比率（%）',
        sumLabel: '合計',
        sumOk: '合計 100%（OK）',
        sumMismatch: (sum: number) => `現在の合計は ${sum}% です（100% にしてください）`,
        sumInvalid: '合計が 100% になる数値を入力してください',
        normalizeBtn: '100% に自動調整',
        weightLabel: '体重（任意：体重 1kg あたりのタンパク質量を算出）',
        weightPlaceholder: '任意入力',
        weightHint: (unit: MacroWeightUnit) =>
          unit === 'kg'
            ? `${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg`
            : `${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb`,
        macroNames: {
          protein: 'タンパク質 (P)',
          carbs: '炭水化物 (C)',
          fat: '脂質 (F)',
        } as Record<MacroNutrientKey, string>,
        macroUnitG: 'g',
        kcalPerGramText: (k: number) => `${k} kcal/g`,
        perDay: '/日',
        chartTitle: 'エネルギー構成比グラフ',
        chartSubtitle: (kcal: number, recon: number) =>
          `目標 ${kcal.toLocaleString()} kcal · 四捨五入後の概算 ${recon.toLocaleString()} kcal`,
        proteinPerKgTitle: '体重 1kg あたりの栄養素摂取量',
        proteinPerKgEmpty: '上の欄に体重を入力すると、体重 1kg あたりのタンパク質摂取量を確認できます。',
        proteinStatusLabels: {
          low: '推奨目安より少なめ',
          optimal: '推奨目安の範囲内',
          high: '推奨目安より多め',
        } as Record<ProteinRangeStatus, string>,
        proteinTargetHint: (min: number, max: number, goalTitle: string) =>
          `${goalTitle}の推奨タンパク質目安：体重 1kg あたり ${min}〜${max} g`,
        mealSplitTitle: '1日の食事回数別 目安量（均等配分）',
        mealSplitSubtitle: '3食・4食・5食に分けた場合の 1食あたり目安',
        mealsUnit: (n: number) => `1日 ${n} 食`,
        formulaTitle: '換算基準とご注意事項',
        formulaText:
          '熱量換算係数：タンパク質 4 kcal/g、炭水化物 4 kcal/g、脂質 9 kcal/g。日々の記録用にグラム数は四捨五入し、体重あたり換算には小数点値を使用しています。本結果は食事計画の参考値であり、専門的な医療・栄養指導に代わるものではありません。',
        errors: {
          invalid_goal: '有効な目的タイプを選択してください。',
          invalid_calories: '目標カロリーに有効な数値を入力してください。',
          non_positive_calories: '目標カロリーは 0 より大きい値を入力してください。',
          calories_out_of_range: `目標カロリーは ${MIN_CALORIES}〜${MAX_CALORIES} kcal の範囲で入力してください。`,
          invalid_percent: 'タンパク質・炭水化物・脂質の比率に有効な数値を入力してください。',
          percent_out_of_range: '各栄養素の比率は 0〜100% の範囲で入力してください。',
          percent_sum_not_100: '3つの栄養素の合計比率は 100% である必要があります。',
          invalid_weight: '体重には正の数値を入力するか、空欄のままにしてください。',
          weight_out_of_range:
            weightUnit === 'kg'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
          invalid_weight_unit: '体重の単位が正しくありません。',
        } as Record<MacroErrorCode, string>,
        reportHeader: 'マクロ栄養素（PFCバランス）計算レポート',
      }
    }

    return {
      presetsLabel: '快捷预设',
      scenarioNames: {
        cut_1600: '减脂控卡（1,600 kcal · 40/30/30）',
        maintain_2000: '均衡维持（2,000 kcal · 30/40/30）',
        bulk_2600: '增肌高碳（2,600 kcal · 30/45/25）',
        keto_1800: '生酮饮食（1,800 kcal · 20/5/75）',
      } as Record<QuickScenarioPreset['id'], string>,
      resetBtn: '恢复默认',
      copySummary: '复制报告',
      inputTitle: '每日目标热量与三大营养素配比',
      goalLabel: '目标类型',
      goalMeta: {
        cut: { title: '减脂', desc: '高蛋白保肌（建议 1.6–2.4 g/kg）' },
        maintain: { title: '维持', desc: '均衡供能（建议 1.2–1.8 g/kg）' },
        bulk: { title: '增肌', desc: '充沛碳水供能（建议 1.6–2.2 g/kg）' },
      } as Record<MacroGoalId, { title: string; desc: string }>,
      caloriesLabel: '每日目标热量',
      caloriesUnit: 'kcal/天',
      caloriesHint: `${MIN_CALORIES.toLocaleString()}–${MAX_CALORIES.toLocaleString()} kcal`,
      ratioPresetsLabel: '配比预设（蛋白质 / 碳水 / 脂肪）',
      presetLabels: {
        balanced: '均衡',
        high_protein: '高蛋白',
        low_carb: '低碳',
        keto: '生酮',
        muscle_gain: '增肌高碳',
        custom: '自定义',
      } as Record<MacroPresetId, string>,
      customSplitLabel: '自定义营养素百分比（%）',
      sumLabel: '当前合计',
      sumOk: '合计 100%（有效）',
      sumMismatch: (sum: number) => `当前合计 ${sum}%（必须等于 100%）`,
      sumInvalid: '请输入有效的百分比数值，且三项之和为 100%',
      normalizeBtn: '按比例归一化为 100%',
      weightLabel: '体重（选填，用于计算每公斤体重蛋白质克数）',
      weightPlaceholder: '选填',
      weightHint: (unit: MacroWeightUnit) =>
        unit === 'kg'
          ? `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`
          : `${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb`,
      macroNames: {
        protein: '蛋白质',
        carbs: '碳水化合物',
        fat: '脂肪',
      } as Record<MacroNutrientKey, string>,
      macroUnitG: 'g',
      kcalPerGramText: (k: number) => `${k} kcal/g`,
      perDay: '/天',
      chartTitle: '热量占比分布与能量校验',
      chartSubtitle: (kcal: number, recon: number) =>
        `目标 ${kcal.toLocaleString()} kcal · 取整后约 ${recon.toLocaleString()} kcal`,
      proteinPerKgTitle: '每公斤体重营养素摄入提示',
      proteinPerKgEmpty: '在上方选填体重后，将自动计算每公斤体重蛋白质（g/kg）及是否符合当前目标区间。',
      proteinStatusLabels: {
        low: '低于目标建议区间',
        optimal: '处于目标推荐区间',
        high: '高于目标建议区间',
      } as Record<ProteinRangeStatus, string>,
      proteinTargetHint: (min: number, max: number, goalTitle: string) =>
        `${goalTitle}目标建议蛋白质摄入：${min}–${max} g/kg 体重`,
      mealSplitTitle: '每日分餐克数参考（按餐次均分）',
      mealSplitSubtitle: '方便按 3 餐、4 餐或 5 餐分配每日三大营养素',
      mealsUnit: (n: number) => `每日 ${n} 餐`,
      formulaTitle: '换算公式与参考说明',
      formulaText:
        '换算标准：蛋白质按 4 kcal/g、碳水化合物按 4 kcal/g、脂肪按 9 kcal/g 计算。克数结果四舍五入便于日常饮食记录，每公斤体重换算保留精确小数。结果仅供健身饮食规划参考，不能替代专业营养师或医生建议。',
      errors: {
        invalid_goal: '请选择有效的目标类型（减脂 / 维持 / 增肌）。',
        invalid_calories: '请输入有效的每日目标热量数值。',
        non_positive_calories: '每日目标热量必须大于 0。',
        calories_out_of_range: `每日目标热量需在 ${MIN_CALORIES}–${MAX_CALORIES} kcal 之间。`,
        invalid_percent: '请为蛋白质、碳水化合物和脂肪输入有效的百分比数值。',
        percent_out_of_range: '单项营养素百分比必须在 0% 到 100% 之间。',
        percent_sum_not_100: '蛋白质、碳水化合物与脂肪百分比之和必须等于 100%。',
        invalid_weight: '请输入大于 0 的有效体重，或留空不填。',
        weight_out_of_range:
          weightUnit === 'kg'
            ? `体重需在 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间。`
            : `体重需在 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间。`,
        invalid_weight_unit: '无效的体重单位。',
      } as Record<MacroErrorCode, string>,
      reportHeader: '宏量营养素配比计算报告',
    }
  }, [language, weightUnit])

  const applyScenario = (scenario: QuickScenarioPreset) => {
    setCaloriesInput(String(scenario.calories))
    setGoal(scenario.goal)
    setProteinInput(String(scenario.proteinPercent))
    setCarbsInput(String(scenario.carbsPercent))
    setFatInput(String(scenario.fatPercent))
    const converted = convertWeight(scenario.weightKg, 'kg', weightUnit)
    setWeightInput(String(converted))
  }

  const handleGoalSelect = (nextGoal: MacroGoalId) => {
    setGoal(nextGoal)
    if (activePreset !== 'custom') {
      const recPresetId = GOAL_RECOMMENDATIONS[nextGoal].defaultPreset
      const preset = MACRO_PRESETS.find(p => p.id === recPresetId)
      if (preset) {
        setProteinInput(String(preset.proteinPercent))
        setCarbsInput(String(preset.carbsPercent))
        setFatInput(String(preset.fatPercent))
      }
    }
  }

  const applyRatioPreset = (presetId: Exclude<MacroPresetId, 'custom'>) => {
    const preset = MACRO_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    setProteinInput(String(preset.proteinPercent))
    setCarbsInput(String(preset.carbsPercent))
    setFatInput(String(preset.fatPercent))
  }

  const handleWeightUnitChange = (nextUnit: MacroWeightUnit) => {
    if (nextUnit === weightUnit) return
    const trimmed = weightInput.trim()
    if (trimmed !== '') {
      const num = Number(trimmed)
      if (Number.isFinite(num) && num > 0) {
        setWeightInput(String(convertWeight(num, weightUnit, nextUnit)))
      }
    }
    setWeightUnit(nextUnit)
  }

  const handleNormalizePercents = () => {
    const p = Math.max(0, Number(proteinInput.trim()) || 0)
    const c = Math.max(0, Number(carbsInput.trim()) || 0)
    const f = Math.max(0, Number(fatInput.trim()) || 0)
    const total = p + c + f
    if (total <= 0) {
      applyRatioPreset('balanced')
      return
    }
    const normP = Math.round((p / total) * 100)
    const normC = Math.round((c / total) * 100)
    const normF = 100 - normP - normC
    setProteinInput(String(normP))
    setCarbsInput(String(normC))
    setFatInput(String(normF))
  }

  const handleReset = () => {
    setWeightUnit('kg')
    setCaloriesInput(String(DEFAULT_SCENARIO.calories))
    setGoal(DEFAULT_SCENARIO.goal)
    setProteinInput(String(DEFAULT_SCENARIO.proteinPercent))
    setCarbsInput(String(DEFAULT_SCENARIO.carbsPercent))
    setFatInput(String(DEFAULT_SCENARIO.fatPercent))
    setWeightInput(String(DEFAULT_SCENARIO.weightKg))
  }

  const sliderValue = useMemo(() => {
    const num = Number(caloriesInput.trim())
    if (!Number.isFinite(num)) return DEFAULT_SCENARIO.calories
    return Math.min(SLIDER_MAX_CALORIES, Math.max(SLIDER_MIN_CALORIES, Math.round(num)))
  }, [caloriesInput])

  const calcError = 'error' in result ? result.error : null
  const calcData = 'data' in result ? result.data : null

  const copyReportText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const lines = [
      ui.reportHeader,
      `${ui.goalLabel}: ${ui.goalMeta[d.goal].title} | ${ui.caloriesLabel}: ${d.calories} ${ui.caloriesUnit}`,
      `${ui.presetLabels[d.preset]}: ${d.proteinPercent}% / ${d.carbsPercent}% / ${d.fatPercent}%`,
      ...d.items.map(
        item =>
          `- ${ui.macroNames[item.key]}: ${item.grams}${ui.macroUnitG} (${item.percent}%, ${item.calories} kcal @ ${item.kcalPerGram} kcal/g)`
      ),
    ]
    if (d.weightKg !== null && d.proteinPerKg !== null) {
      lines.push(
        `${ui.proteinPerKgTitle}: ${d.proteinPerKg} g/kg (${d.weightKg} kg)`
      )
    }
    return lines.join('\n')
  }, [calcData, ui])

  const macroStyles: Record<
    MacroNutrientKey,
    {
      bar: string
      stroke: string
      dot: string
      text: string
      card: string
      badge: string
    }
  > = {
    protein: {
      bar: 'bg-emerald-500',
      stroke: '#10b981',
      dot: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      card: 'border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20',
      badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
    },
    carbs: {
      bar: 'bg-sky-500',
      stroke: '#0ea5e9',
      dot: 'bg-sky-500',
      text: 'text-sky-600 dark:text-sky-400',
      card: 'border-sky-200/80 dark:border-sky-800/70 bg-sky-50/50 dark:bg-sky-950/20',
      badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300',
    },
    fat: {
      bar: 'bg-amber-500',
      stroke: '#f59e0b',
      dot: 'bg-amber-500',
      text: 'text-amber-600 dark:text-amber-400',
      card: 'border-amber-200/80 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20',
      badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300',
    },
  }

  const goalIcons: Record<MacroGoalId, typeof Target> = {
    cut: TrendingDown,
    maintain: Scale,
    bulk: TrendingUp,
  }

  const isSumValid = parsedSum !== null && Math.abs(parsedSum - 100) <= 0.01

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar: Quick Scenarios + Reset + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {QUICK_SCENARIOS.map(scenario => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => applyScenario(scenario)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.scenarioNames[scenario.id]}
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
            <Sliders className="w-4 h-4 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </h2>
          </div>

          {/* Goal Type */}
          <div className="space-y-2">
            <label className="label text-xs flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-brand-500" />
              <span>{ui.goalLabel}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['cut', 'maintain', 'bulk'] as const).map(goalId => {
                const Icon = goalIcons[goalId]
                const active = goal === goalId
                return (
                  <button
                    key={goalId}
                    type="button"
                    onClick={() => handleGoalSelect(goalId)}
                    aria-pressed={active}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        active
                          ? 'text-brand-600 dark:text-brand-400'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    />
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-brand-700 dark:text-brand-300'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {ui.goalMeta[goalId].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.goalMeta[goalId].desc}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Calories Slider + Numeric Input + Optional Weight */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="macro-calories" className="label text-xs mb-0 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {ui.caloriesLabel} ({ui.caloriesUnit})
                  </span>
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.caloriesHint}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  type="range"
                  aria-label={ui.caloriesLabel}
                  min={SLIDER_MIN_CALORIES}
                  max={SLIDER_MAX_CALORIES}
                  step={50}
                  value={sliderValue}
                  onChange={e => setCaloriesInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-2 sm:w-40">
                  <input
                    id="macro-calories"
                    type="number"
                    min={MIN_CALORIES}
                    max={MAX_CALORIES}
                    step={50}
                    value={caloriesInput}
                    onChange={e => setCaloriesInput(e.target.value)}
                    className={`input-field font-mono text-right ${
                      calcError === 'invalid_calories' ||
                      calcError === 'non_positive_calories' ||
                      calcError === 'calories_out_of_range'
                        ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                        : ''
                    }`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                    kcal
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="macro-weight" className="label text-xs mb-0">
                  {ui.weightLabel}
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint(weightUnit)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="macro-weight"
                  type="number"
                  min={weightUnit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB}
                  max={weightUnit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB}
                  step={0.5}
                  placeholder={ui.weightPlaceholder}
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  className={`input-field font-mono flex-1 ${
                    calcError === 'invalid_weight' ||
                    calcError === 'weight_out_of_range'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <div className="inline-flex p-0.5 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                  {(['kg', 'lb'] as const).map(unit => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => handleWeightUnitChange(unit)}
                      aria-pressed={weightUnit === unit}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        weightUnit === unit
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Macro Ratio Presets */}
          <div className="space-y-2">
            <label className="label text-xs">{ui.ratioPresetsLabel}</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {MACRO_PRESETS.map(preset => {
                const active = activePreset === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyRatioPreset(preset.id)}
                    aria-pressed={active}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        active
                          ? 'text-brand-700 dark:text-brand-300'
                          : 'text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {ui.presetLabels[preset.id]}
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-1">
                      {preset.proteinPercent} / {preset.carbsPercent} / {preset.fatPercent}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Custom Percentage Inputs + Live Sum Indicator */}
          <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {ui.customSplitLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    isSumValid
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800'
                  }`}
                >
                  {isSumValid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{ui.sumOk}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>
                        {parsedSum !== null ? ui.sumMismatch(parsedSum) : ui.sumInvalid}
                      </span>
                    </>
                  )}
                </span>
                {!isSumValid && (
                  <button
                    type="button"
                    onClick={handleNormalizePercents}
                    className="px-2.5 py-1 text-xs rounded-lg border border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors"
                  >
                    {ui.normalizeBtn}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="macro-protein-pct"
                  className="label text-xs flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {ui.macroNames.protein} (%)
                  </span>
                  <span className="text-[11px] font-mono text-gray-400">
                    {MACRO_KCAL_PER_GRAM.protein} kcal/g
                  </span>
                </label>
                <input
                  id="macro-protein-pct"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={proteinInput}
                  onChange={e => setProteinInput(e.target.value)}
                  className={`input-field font-mono ${
                    calcError === 'invalid_percent' ||
                    calcError === 'percent_out_of_range' ||
                    calcError === 'percent_sum_not_100'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="macro-carbs-pct"
                  className="label text-xs flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    {ui.macroNames.carbs} (%)
                  </span>
                  <span className="text-[11px] font-mono text-gray-400">
                    {MACRO_KCAL_PER_GRAM.carbs} kcal/g
                  </span>
                </label>
                <input
                  id="macro-carbs-pct"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={carbsInput}
                  onChange={e => setCarbsInput(e.target.value)}
                  className={`input-field font-mono ${
                    calcError === 'invalid_percent' ||
                    calcError === 'percent_out_of_range' ||
                    calcError === 'percent_sum_not_100'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="macro-fat-pct"
                  className="label text-xs flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    {ui.macroNames.fat} (%)
                  </span>
                  <span className="text-[11px] font-mono text-gray-400">
                    {MACRO_KCAL_PER_GRAM.fat} kcal/g
                  </span>
                </label>
                <input
                  id="macro-fat-pct"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={fatInput}
                  onChange={e => setFatInput(e.target.value)}
                  className={`input-field font-mono ${
                    calcError === 'invalid_percent' ||
                    calcError === 'percent_out_of_range' ||
                    calcError === 'percent_sum_not_100'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert or Results */}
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
            {/* Big Nutrient Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {calcData.items.map(item => {
                const s = macroStyles[item.key]
                return (
                  <div
                    key={item.key}
                    className={`card p-5 border ${s.card} flex flex-col gap-2.5`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                        <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                        {ui.macroNames[item.key]}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-mono font-semibold ${s.badge}`}
                      >
                        {item.percent}%
                      </span>
                    </div>

                    <div className={`text-4xl font-extrabold font-mono ${s.text}`}>
                      {item.grams}
                      <span className="text-base font-medium ml-1">
                        {ui.macroUnitG}
                      </span>
                      <span className="text-xs font-normal text-gray-500 dark:text-gray-400 ml-1">
                        {ui.perDay}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-white/90 dark:bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.bar} transition-all duration-300`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono text-gray-600 dark:text-gray-400 pt-1">
                      <span>{item.calories.toLocaleString()} kcal</span>
                      <span>{ui.kcalPerGramText(item.kcalPerGram)}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Stacked Bar + Donut Chart + Per-kg Weight Hint */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="card p-5 sm:p-6 lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <PieChart className="w-4 h-4 text-brand-500" />
                      <span>{ui.chartTitle}</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.chartSubtitle(
                        calcData.calories,
                        calcData.reconstructedCalories
                      )}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                    {ui.presetLabels[calcData.preset]}
                  </span>
                </div>

                {/* Stacked Proportion Bar */}
                <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                  {calcData.items.map(item => (
                    <div
                      key={item.key}
                      className={`${macroStyles[item.key].bar} h-full transition-all duration-300`}
                      style={{ width: `${item.percent}%` }}
                      title={`${ui.macroNames[item.key]}: ${item.percent}% (${item.grams}${ui.macroUnitG})`}
                    />
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6 pt-1">
                  {/* Donut Chart */}
                  <div className="relative w-40 h-40 flex-shrink-0">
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
                        return calcData.items.map(item => {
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
                        {calcData.calories.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.caloriesUnit}
                      </span>
                    </div>
                  </div>

                  {/* Legend Table */}
                  <div className="flex-1 w-full space-y-2.5">
                    {calcData.items.map(item => {
                      const s = macroStyles[item.key]
                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 text-xs"
                        >
                          <span className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                            <span className={`w-2.5 h-2.5 rounded-full ${s.dot}`} />
                            {ui.macroNames[item.key]}
                          </span>
                          <span className="font-mono text-gray-600 dark:text-gray-300">
                            <strong className={s.text}>
                              {item.grams}
                              {ui.macroUnitG}
                            </strong>{' '}
                            · {item.calories} kcal ({item.percent}%)
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Per-kg Protein Card */}
              <div className="card p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <Scale className="w-4 h-4 text-emerald-500" />
                      <span>{ui.proteinPerKgTitle}</span>
                    </h3>
                    {calcData.weightKg !== null && (
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {calcData.weightKg} kg / {calcData.weightLb} lb
                      </span>
                    )}
                  </div>

                  {calcData.proteinPerKg !== null && calcData.proteinRangeStatus ? (
                    <div className="space-y-3">
                      <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/25 flex items-baseline justify-between">
                        <div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            {ui.macroNames.protein} / kg
                          </div>
                          <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                            {calcData.proteinPerKg}{' '}
                            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                              g/kg
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                            calcData.proteinRangeStatus === 'optimal'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                              : calcData.proteinRangeStatus === 'low'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
                                : 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                          }`}
                        >
                          {ui.proteinStatusLabels[calcData.proteinRangeStatus]}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                          <div className="text-gray-500 dark:text-gray-400">
                            {ui.macroNames.carbs} / kg
                          </div>
                          <div className="font-mono font-semibold text-sky-600 dark:text-sky-400 text-sm mt-0.5">
                            {calcData.carbsPerKg} g/kg
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                          <div className="text-gray-500 dark:text-gray-400">
                            {ui.macroNames.fat} / kg
                          </div>
                          <div className="font-mono font-semibold text-amber-600 dark:text-amber-400 text-sm mt-0.5">
                            {calcData.fatPerKg} g/kg
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {ui.proteinPerKgEmpty}
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
                  {ui.proteinTargetHint(
                    calcData.recommendedProteinRange.minPerKg,
                    calcData.recommendedProteinRange.maxPerKg,
                    ui.goalMeta[calcData.goal].title
                  )}
                </p>
              </div>
            </div>

            {/* Per-Meal Split Reference */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-brand-500" />
                  <span>{ui.mealSplitTitle}</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.mealSplitSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {calcData.mealSplits.map(meal => (
                  <div
                    key={meal.mealsPerDay}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.mealsUnit(meal.mealsPerDay)}
                      </span>
                      <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400">
                        {meal.caloriesPerMeal.toLocaleString()} kcal
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-gray-200/70 dark:border-gray-800">
                      <div>
                        <div className="text-[11px] text-gray-400">
                          {ui.macroNames.protein}
                        </div>
                        <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {meal.proteinGrams}g
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-400">
                          {ui.macroNames.carbs}
                        </div>
                        <div className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                          {meal.carbsGrams}g
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-gray-400">
                          {ui.macroNames.fat}
                        </div>
                        <div className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                          {meal.fatGrams}g
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Formula & Reference Note */}
            <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/60 flex items-start gap-3">
              <Info className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.formulaTitle}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {ui.formulaText}
                </p>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </ToolPage>
  )
}
