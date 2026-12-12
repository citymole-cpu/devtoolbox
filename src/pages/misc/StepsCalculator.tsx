import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateStepsFromRaw,
  convertDistance,
  convertHeight,
  convertWeight,
  DEFAULT_WEIGHT_KG,
  MAX_CALORIES_KCAL,
  MAX_DISTANCE_KM,
  MAX_DISTANCE_MI,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_STEPS,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_CALORIES_KCAL,
  MIN_DISTANCE_KM,
  MIN_DISTANCE_MI,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_STEPS,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  PACE_TIERS,
  STRIDE_FACTOR,
  type DistanceUnit,
  type HeightUnit,
  type PaceTierId,
  type StepsCalculationMode,
  type StepsErrorCode,
  type WeightUnit,
} from '../../lib/stepsCalculator'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Footprints,
  Info,
  RotateCcw,
  Route,
  Ruler,
  Scale,
  Sparkles,
  Target,
} from 'lucide-react'

interface QuickPreset {
  id: 'daily_10k' | 'commute_8k' | 'run_5k' | 'burn_300'
  mode: StepsCalculationMode
  paceTier: PaceTierId
  heightUnit: HeightUnit
  height: string
  weightUnit: WeightUnit
  weight: string
  steps: string
  distanceUnit: DistanceUnit
  targetDistance: string
  targetCalories: string
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'daily_10k',
    mode: 'steps_to_metrics',
    paceTier: 'normal',
    heightUnit: 'cm',
    height: '170',
    weightUnit: 'kg',
    weight: '65',
    steps: '10000',
    distanceUnit: 'km',
    targetDistance: '5',
    targetCalories: '300',
  },
  {
    id: 'commute_8k',
    mode: 'steps_to_metrics',
    paceTier: 'brisk',
    heightUnit: 'cm',
    height: '165',
    weightUnit: 'kg',
    weight: '58',
    steps: '8000',
    distanceUnit: 'km',
    targetDistance: '5',
    targetCalories: '300',
  },
  {
    id: 'run_5k',
    mode: 'target_distance',
    paceTier: 'running',
    heightUnit: 'cm',
    height: '175',
    weightUnit: 'kg',
    weight: '70',
    steps: '10000',
    distanceUnit: 'km',
    targetDistance: '5',
    targetCalories: '300',
  },
  {
    id: 'burn_300',
    mode: 'target_calories',
    paceTier: 'brisk',
    heightUnit: 'cm',
    height: '170',
    weightUnit: 'kg',
    weight: '65',
    steps: '10000',
    distanceUnit: 'km',
    targetDistance: '5',
    targetCalories: '300',
  },
] as const

const DEFAULT_PRESET = QUICK_PRESETS[0]
const STEP_SHORTCUTS = [3000, 5000, 8000, 10000, 15000, 20000] as const
const SLIDER_MAX_STEPS = 30_000

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

export default function StepsCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<StepsCalculationMode>(DEFAULT_PRESET.mode)
  const [paceTier, setPaceTier] = useState<PaceTierId>(DEFAULT_PRESET.paceTier)
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(
    DEFAULT_PRESET.heightUnit
  )
  const [heightInput, setHeightInput] = useState<string>(DEFAULT_PRESET.height)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    DEFAULT_PRESET.weightUnit
  )
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_PRESET.weight)
  const [stepsInput, setStepsInput] = useState<string>(DEFAULT_PRESET.steps)
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(
    DEFAULT_PRESET.distanceUnit
  )
  const [targetDistanceInput, setTargetDistanceInput] = useState<string>(
    DEFAULT_PRESET.targetDistance
  )
  const [targetCaloriesInput, setTargetCaloriesInput] = useState<string>(
    DEFAULT_PRESET.targetCalories
  )
  const [activePresetId, setActivePresetId] = useState<
    QuickPreset['id'] | null
  >(DEFAULT_PRESET.id)

  const result = useMemo(
    () =>
      calculateStepsFromRaw({
        mode,
        paceTier,
        height: heightInput,
        heightUnit,
        weight: weightInput,
        weightUnit,
        steps: stepsInput,
        targetDistance: targetDistanceInput,
        distanceUnit,
        targetCalories: targetCaloriesInput,
      }),
    [
      mode,
      paceTier,
      heightInput,
      heightUnit,
      weightInput,
      weightUnit,
      stepsInput,
      targetDistanceInput,
      distanceUnit,
      targetCaloriesInput,
    ]
  )

  const ui = useMemo(() => {
    const hMin = heightUnit === 'cm' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
    const hMax = heightUnit === 'cm' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
    const wMin = weightUnit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
    const wMax = weightUnit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
    const dMin = distanceUnit === 'km' ? MIN_DISTANCE_KM : MIN_DISTANCE_MI
    const dMax = distanceUnit === 'km' ? MAX_DISTANCE_KM : MAX_DISTANCE_MI

    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          daily_10k: '10,000 Steps · Normal Walk',
          commute_8k: '8,000 Steps · Brisk Walk',
          run_5k: '5 km Target · Running',
          burn_300: '300 kcal Target · Brisk Walk',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        inputTitle: 'Steps, Body & Pace Settings',
        modeLabel: 'Calculation Mode',
        modes: {
          steps_to_metrics: 'Steps → Distance, Time & Calories',
          target_distance: 'Target Distance → Required Steps',
          target_calories: 'Target Calories → Required Steps',
        } as Record<StepsCalculationMode, string>,
        stepsLabel: 'Step Count',
        stepsUnit: 'steps',
        stepsHint: `0–${MAX_STEPS.toLocaleString()} steps (slider 0–30k)`,
        targetDistanceLabel: 'Target Distance',
        targetCaloriesLabel: 'Target Calories (kcal)',
        caloriesHint: `${MIN_CALORIES_KCAL}–${MAX_CALORIES_KCAL.toLocaleString()} kcal`,
        heightLabel: 'Height',
        heightHint: `${hMin}–${hMax} ${heightUnit}`,
        weightLabel: 'Weight (Optional)',
        weightPlaceholder: `Optional (default ${DEFAULT_WEIGHT_KG} kg)`,
        weightHint: `${wMin}–${wMax} ${weightUnit} · blank = ${DEFAULT_WEIGHT_KG} kg`,
        paceLabel: 'Pace Tier',
        tierNames: {
          slow: 'Slow Walk',
          normal: 'Normal Walk',
          brisk: 'Brisk Walk',
          running: 'Running',
        } as Record<PaceTierId, string>,
        tierDesc: (speed: number, met: number) => `${speed} km/h · ${met} MET`,
        cardStepsTitle: 'Estimated Required Steps',
        cardStepsSub: (exact: number) =>
          `Exact ≈ ${exact.toLocaleString()} steps`,
        cardDistanceTitle: 'Estimated Distance',
        cardDistanceSub: (mi: number, km: number) =>
          `${mi.toFixed(2)} mi · ${km.toFixed(2)} km`,
        cardCaloriesTitle: 'Estimated Calories',
        cardCaloriesDefaultNote: `Using default ${DEFAULT_WEIGHT_KG} kg weight`,
        cardCaloriesWeightNote: (kg: number, lb: number) =>
          `At ${kg} kg (${lb} lb)`,
        cardDurationTitle: 'Estimated Duration',
        cardDurationSub: (mins: number, cadence: number) =>
          `${mins} min · ~${cadence} steps/min`,
        strideTitle: 'Estimated Step Length',
        strideValue: (cm: number, inches: number) =>
          `${cm} cm (${inches} in)`,
        strideNote: `Estimated as Height × ${STRIDE_FACTOR}. Actual stride varies by leg length, terrain, and cadence.`,
        goalsTitle: 'Daily Step Goal Progress (8,000 & 10,000 Steps)',
        goalsSubtitle:
          'Compare current or target steps against common daily activity benchmarks.',
        goalTitle: (target: number) => `${target.toLocaleString()} Steps Goal`,
        goalAchieved: (extra: number) =>
          extra > 0
            ? `Goal reached (+${extra.toLocaleString()} extra)`
            : 'Goal reached!',
        goalRemaining: (rem: number) =>
          `${rem.toLocaleString()} steps remaining`,
        goalMeta: (km: number, mi: number, mins: number, kcal: number) =>
          `≈ ${km} km (${mi} mi) · ${mins} min · ${kcal} kcal`,
        comparisonTitle: 'Pace Tier Comparison',
        comparisonSubtitle:
          'Compare duration, calories, and cadence across all 4 pace tiers (click any row to switch).',
        colTier: 'Pace Tier',
        colSpeed: 'Speed',
        colSteps: 'Steps',
        colDuration: 'Duration',
        colCalories: 'Calories',
        colCadence: 'Cadence',
        cadenceUnit: 'spm',
        relatedTitle: 'Related Calculators',
        linkRunningPace: 'Running Pace Calculator (Pace ↔ Speed ↔ Splits)',
        linkDailyCalorie: 'Daily Calorie Needs Calculator (BMR & TDEE)',
        linkExerciseCalorie: 'Exercise Calorie Burn Calculator (12 Activities)',
        disclaimerTitle: 'Estimation & Individual Variance Notice',
        disclaimerText: `Step length is approximated as Height × ${STRIDE_FACTOR} and calorie burn uses standard MET × weight (kg) × duration (h). Individual stride length, terrain elevation, age, sex, and running economy can lead to significant differences.`,
        errors: {
          invalid_mode: 'Unsupported calculation mode.',
          invalid_pace_tier: 'Unsupported pace tier.',
          invalid_height_unit: 'Unsupported height unit.',
          invalid_weight_unit: 'Unsupported weight unit.',
          invalid_distance_unit: 'Unsupported distance unit.',
          invalid_steps: 'Please enter a valid non-negative integer for steps.',
          steps_out_of_range: `Step count must be between ${MIN_STEPS} and ${MAX_STEPS.toLocaleString()}.`,
          invalid_height: 'Please enter a valid positive number for height.',
          height_out_of_range: `Height must be between ${hMin} and ${hMax} ${heightUnit}.`,
          invalid_weight:
            'Please enter a valid positive weight or leave it blank.',
          weight_out_of_range: `Weight must be between ${wMin} and ${wMax} ${weightUnit}.`,
          invalid_distance:
            'Please enter a valid positive number for target distance.',
          distance_out_of_range: `Target distance must be between ${dMin} and ${dMax} ${distanceUnit}.`,
          invalid_calories:
            'Please enter a valid positive number for target calories.',
          calories_out_of_range: `Target calories must be between ${MIN_CALORIES_KCAL} and ${MAX_CALORIES_KCAL.toLocaleString()} kcal.`,
        } as Record<StepsErrorCode, string>,
        reportTitle: 'Steps Conversion Report',
        reportMode: 'Mode',
        reportHeight: 'Height',
        reportStride: 'Est. Stride Length',
        reportWeight: 'Weight',
        reportPace: 'Pace Tier',
        reportSteps: 'Steps',
        reportDistance: 'Distance',
        reportDuration: 'Duration',
        reportCalories: 'Est. Calories',
        reportGoals: 'Goal Progress',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック例',
        presetNames: {
          daily_10k: '10,000歩 · 普通の歩行',
          commute_8k: '8,000歩 · 早歩き',
          run_5k: '目標 5 km · ランニング',
          burn_300: '目標 300 kcal · 早歩き',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        inputTitle: '歩数・体格・ペース設定',
        modeLabel: '計算モード',
        modes: {
          steps_to_metrics: '歩数 → 距離・時間・消費カロリー',
          target_distance: '目標距離 → 必要歩数',
          target_calories: '目標消費カロリー → 必要歩数',
        } as Record<StepsCalculationMode, string>,
        stepsLabel: '歩数',
        stepsUnit: '歩',
        stepsHint: `0–${MAX_STEPS.toLocaleString()} 歩（スライダー 0–30,000）`,
        targetDistanceLabel: '目標距離',
        targetCaloriesLabel: '目標消費カロリー (kcal)',
        caloriesHint: `${MIN_CALORIES_KCAL}–${MAX_CALORIES_KCAL.toLocaleString()} kcal`,
        heightLabel: '身長',
        heightHint: `${hMin}–${hMax} ${heightUnit}`,
        weightLabel: '体重（任意）',
        weightPlaceholder: `任意（空欄時は ${DEFAULT_WEIGHT_KG} kg）`,
        weightHint: `${wMin}–${wMax} ${weightUnit} · 空欄=${DEFAULT_WEIGHT_KG} kg`,
        paceLabel: '歩行・走行ペース区分',
        tierNames: {
          slow: 'ゆっくり歩き',
          normal: '普通の歩行',
          brisk: '早歩き',
          running: 'ランニング',
        } as Record<PaceTierId, string>,
        tierDesc: (speed: number, met: number) => `${speed} km/h · ${met} MET`,
        cardStepsTitle: '推定必要歩数',
        cardStepsSub: (exact: number) =>
          `詳細 ≈ ${exact.toLocaleString()} 歩`,
        cardDistanceTitle: '推定距離',
        cardDistanceSub: (mi: number, km: number) =>
          `${mi.toFixed(2)} mi · ${km.toFixed(2)} km`,
        cardCaloriesTitle: '推定消費カロリー',
        cardCaloriesDefaultNote: `体重未入力のため参考値 ${DEFAULT_WEIGHT_KG} kg で試算`,
        cardCaloriesWeightNote: (kg: number, lb: number) =>
          `体重 ${kg} kg (${lb} lb) 基準`,
        cardDurationTitle: '推定所要時間',
        cardDurationSub: (mins: number, cadence: number) =>
          `約 ${mins} 分 · 毎分約 ${cadence} 歩`,
        strideTitle: '推定歩幅',
        strideValue: (cm: number, inches: number) =>
          `${cm} cm (${inches} in)`,
        strideNote: `身長 × ${STRIDE_FACTOR} による概算です。実際の歩幅には脚の長さや歩行姿勢などの個人差があります。`,
        goalsTitle: '1日の目標歩数達成度（8,000歩 / 10,000歩）',
        goalsSubtitle: '一般的な1日の歩数目標に対する達成状況の目安です。',
        goalTitle: (target: number) => `${target.toLocaleString()} 歩目標`,
        goalAchieved: (extra: number) =>
          extra > 0
            ? `目標達成（+${extra.toLocaleString()} 歩）`
            : '目標達成！',
        goalRemaining: (rem: number) =>
          `あと ${rem.toLocaleString()} 歩`,
        goalMeta: (km: number, mi: number, mins: number, kcal: number) =>
          `約 ${km} km (${mi} mi) · ${mins} 分 · ${kcal} kcal`,
        comparisonTitle: 'ペース区分別の比較',
        comparisonSubtitle:
          '4つのペース区分での所要時間・消費カロリー・ピッチ比較（行クリックで切替）',
        colTier: 'ペース区分',
        colSpeed: '時速',
        colSteps: '歩数',
        colDuration: '所要時間',
        colCalories: '消費カロリー',
        colCadence: 'ピッチ',
        cadenceUnit: '歩/分',
        relatedTitle: '関連ツール',
        linkRunningPace: 'ランニングペース計算機（ペース ↔ 時速 ↔ ラップ）',
        linkDailyCalorie: '1日の必要カロリー計算機（BMR・TDEE）',
        linkExerciseCalorie: '運動消費カロリー計算機（12種目対応）',
        disclaimerTitle: '概算値・個人差に関するご注意',
        disclaimerText: `歩幅は「身長 × ${STRIDE_FACTOR}」、消費カロリーは「MET × 体重(kg) × 時間(h)」で概算しています。体格・勾配・路面状況・年齢や歩行フォームにより実際の値は大きく異なります。`,
        errors: {
          invalid_mode: '未対応の計算モードです。',
          invalid_pace_tier: '未対応のペース区分です。',
          invalid_height_unit: '未対応の身長単位です。',
          invalid_weight_unit: '未対応の体重単位です。',
          invalid_distance_unit: '未対応の距離単位です。',
          invalid_steps: '歩数は 0 以上の整数を入力してください。',
          steps_out_of_range: `歩数は ${MIN_STEPS}〜${MAX_STEPS.toLocaleString()} の範囲で入力してください。`,
          invalid_height: '有効な正の数の身長を入力してください。',
          height_out_of_range: `身長は ${hMin}〜${hMax} ${heightUnit} の範囲で入力してください。`,
          invalid_weight:
            '有効な正の数の体重を入力するか、空欄にしてください。',
          weight_out_of_range: `体重は ${wMin}〜${wMax} ${weightUnit} の範囲で入力してください。`,
          invalid_distance: '有効な正の数の目標距離を入力してください。',
          distance_out_of_range: `目標距離は ${dMin}〜${dMax} ${distanceUnit} の範囲で入力してください。`,
          invalid_calories: '有効な正の数の目標カロリーを入力してください。',
          calories_out_of_range: `目標カロリーは ${MIN_CALORIES_KCAL}〜${MAX_CALORIES_KCAL.toLocaleString()} kcal の範囲で入力してください。`,
        } as Record<StepsErrorCode, string>,
        reportTitle: '歩数換算レポート',
        reportMode: '計算モード',
        reportHeight: '身長',
        reportStride: '推定歩幅',
        reportWeight: '体重',
        reportPace: 'ペース区分',
        reportSteps: '歩数',
        reportDistance: '距離',
        reportDuration: '所要時間',
        reportCalories: '推定消費カロリー',
        reportGoals: '目標達成率',
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        daily_10k: '每日 10,000 步 · 正常步行',
        commute_8k: '8,000 步 · 快走通勤',
        run_5k: '目标 5 公里 · 跑步',
        burn_300: '目标消耗 300 kcal · 快走',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      inputTitle: '步数、身高体格与步速设置',
      modeLabel: '换算模式',
      modes: {
        steps_to_metrics: '已知步数 → 距离、用时与热量',
        target_distance: '目标距离 → 反推所需步数',
        target_calories: '目标热量 → 反推所需步数',
      } as Record<StepsCalculationMode, string>,
      stepsLabel: '步数',
      stepsUnit: '步',
      stepsHint: `0–${MAX_STEPS.toLocaleString()} 步（滑块 0–3 万步）`,
      targetDistanceLabel: '目标距离',
      targetCaloriesLabel: '目标热量消耗 (kcal)',
      caloriesHint: `${MIN_CALORIES_KCAL}–${MAX_CALORIES_KCAL.toLocaleString()} kcal`,
      heightLabel: '身高',
      heightHint: `${hMin}–${hMax} ${heightUnit}`,
      weightLabel: '体重（可选）',
      weightPlaceholder: `留空按参考体重 ${DEFAULT_WEIGHT_KG} kg 估算`,
      weightHint: `${wMin}–${wMax} ${weightUnit} · 留空=${DEFAULT_WEIGHT_KG} kg`,
      paceLabel: '步速档位',
      tierNames: {
        slow: '慢走',
        normal: '正常',
        brisk: '快走',
        running: '跑步',
      } as Record<PaceTierId, string>,
      tierDesc: (speed: number, met: number) => `${speed} km/h · ${met} MET`,
      cardStepsTitle: '预计所需步数',
      cardStepsSub: (exact: number) =>
        `精确换算约 ${exact.toLocaleString()} 步`,
      cardDistanceTitle: '换算距离',
      cardDistanceSub: (mi: number, km: number) =>
        `${km.toFixed(2)} km · ${mi.toFixed(2)} mi`,
      cardCaloriesTitle: '估算热量消耗',
      cardCaloriesDefaultNote: `未填体重，按参考体重 ${DEFAULT_WEIGHT_KG} kg 估算`,
      cardCaloriesWeightNote: (kg: number, lb: number) =>
        `按体重 ${kg} kg (${lb} lb) 估算`,
      cardDurationTitle: '预计用时',
      cardDurationSub: (mins: number, cadence: number) =>
        `约 ${mins} 分钟 · 步频约 ${cadence} 步/分`,
      strideTitle: '估算单步步长',
      strideValue: (cm: number, inches: number) =>
        `${cm} cm (${inches} in)`,
      strideNote: `按「身高 × ${STRIDE_FACTOR}」估算（仅供参考，存在腿长、步态、坡度等个体差异）。`,
      goalsTitle: '每日常用目标对比（8,000 步 / 10,000 步）',
      goalsSubtitle: '对照每日 8,000 步与 10,000 步健康参考目标的完成进度。',
      goalTitle: (target: number) => `每日 ${target.toLocaleString()} 步目标`,
      goalAchieved: (extra: number) =>
        extra > 0
          ? `已达标（超出 ${extra.toLocaleString()} 步）`
          : '已达标！',
      goalRemaining: (rem: number) =>
        `还差 ${rem.toLocaleString()} 步`,
      goalMeta: (km: number, mi: number, mins: number, kcal: number) =>
        `约 ${km} km (${mi} mi) · ${mins} 分钟 · ${kcal} kcal`,
      comparisonTitle: '各步速档位耗时与热量对比',
      comparisonSubtitle:
        '同一目标下 4 档步速的用时、热量与步频对比（点击任意行可切换档位）',
      colTier: '步速档位',
      colSpeed: '参考速度',
      colSteps: '步数',
      colDuration: '预计用时',
      colCalories: '热量消耗',
      colCadence: '参考步频',
      cadenceUnit: '步/分',
      relatedTitle: '联动健康计算器',
      linkRunningPace: '跑步配速计算器（配速 ↔ 时速 ↔ 分段用时）',
      linkDailyCalorie: '每日热量需求计算器（BMR 与 TDEE）',
      linkExerciseCalorie: '运动卡路里消耗计算器（12 种运动对比）',
      disclaimerTitle: '估算与个体差异说明',
      disclaimerText: `步长按约「身高 × ${STRIDE_FACTOR}」经验公式估算，热量消耗按 MET × 体重(kg) × 时长(小时) 估算。实际距离与能量消耗会受性别、腿长比例、步幅习惯、路面坡度与心肺体能等个体差异影响，仅供参考。`,
      errors: {
        invalid_mode: '不支持的计算模式。',
        invalid_pace_tier: '不支持的步速档位。',
        invalid_height_unit: '不支持的身高单位。',
        invalid_weight_unit: '不支持的体重单位。',
        invalid_distance_unit: '不支持的距离单位。',
        invalid_steps: '请输入有效的大于等于 0 的整数步数。',
        steps_out_of_range: `步数需在 ${MIN_STEPS}–${MAX_STEPS.toLocaleString()} 之间。`,
        invalid_height: '请输入有效的正数身高。',
        height_out_of_range: `身高需在 ${hMin}–${hMax} ${heightUnit} 之间。`,
        invalid_weight: '请输入有效的正数体重，或留空按参考体重估算。',
        weight_out_of_range: `体重需在 ${wMin}–${wMax} ${weightUnit} 之间。`,
        invalid_distance: '请输入有效的正数目标距离。',
        distance_out_of_range: `目标距离需在 ${dMin}–${dMax} ${distanceUnit} 之间。`,
        invalid_calories: '请输入有效的正数目标热量。',
        calories_out_of_range: `目标热量需在 ${MIN_CALORIES_KCAL}–${MAX_CALORIES_KCAL.toLocaleString()} kcal 之间。`,
      } as Record<StepsErrorCode, string>,
      reportTitle: '步数换算计算报告',
      reportMode: '换算模式',
      reportHeight: '身高',
      reportStride: '估算步长',
      reportWeight: '体重',
      reportPace: '步速档位',
      reportSteps: '步数',
      reportDistance: '换算距离',
      reportDuration: '预计用时',
      reportCalories: '估算热量',
      reportGoals: '目标进度',
    }
  }, [language, heightUnit, weightUnit, distanceUnit])

  const applyPreset = (preset: QuickPreset) => {
    setMode(preset.mode)
    setPaceTier(preset.paceTier)
    setHeightUnit(preset.heightUnit)
    setHeightInput(preset.height)
    setWeightUnit(preset.weightUnit)
    setWeightInput(preset.weight)
    setStepsInput(preset.steps)
    setDistanceUnit(preset.distanceUnit)
    setTargetDistanceInput(preset.targetDistance)
    setTargetCaloriesInput(preset.targetCalories)
    setActivePresetId(preset.id)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const handleSwitchHeightUnit = (nextUnit: HeightUnit) => {
    if (nextUnit === heightUnit) return
    const current = parseStrictNumber(heightInput)
    if (Number.isFinite(current) && current > 0) {
      setHeightInput(String(convertHeight(current, heightUnit, nextUnit)))
    } else {
      setHeightInput(nextUnit === 'cm' ? '170' : '66.9')
    }
    setHeightUnit(nextUnit)
    setActivePresetId(null)
  }

  const handleSwitchWeightUnit = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) return
    const trimmed = weightInput.trim()
    if (trimmed !== '') {
      const current = parseStrictNumber(weightInput)
      if (Number.isFinite(current) && current > 0) {
        setWeightInput(String(convertWeight(current, weightUnit, nextUnit)))
      }
    }
    setWeightUnit(nextUnit)
    setActivePresetId(null)
  }

  const handleSwitchDistanceUnit = (nextUnit: DistanceUnit) => {
    if (nextUnit === distanceUnit) return
    const current = parseStrictNumber(targetDistanceInput)
    if (Number.isFinite(current) && current > 0) {
      setTargetDistanceInput(
        String(convertDistance(current, distanceUnit, nextUnit))
      )
    } else {
      setTargetDistanceInput(nextUnit === 'km' ? '5' : '3.11')
    }
    setDistanceUnit(nextUnit)
    setActivePresetId(null)
  }

  const calcData = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const sliderStepsValue = useMemo(() => {
    const parsed = parseStrictNumber(stepsInput)
    if (!Number.isFinite(parsed) || parsed < 0) return 0
    return Math.min(SLIDER_MAX_STEPS, Math.round(parsed))
  }, [stepsInput])

  const reportText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const weightLine = d.weightUsedDefault
      ? `${d.effectiveWeightKg} kg (${ui.cardCaloriesDefaultNote})`
      : `${d.effectiveWeightKg} kg (${d.effectiveWeightLb} lb)`
    const goalLine = d.goalProgress
      .map(g => `${g.targetSteps.toLocaleString()}: ${g.percent}%`)
      .join(' | ')
    return [
      ui.reportTitle,
      `${ui.reportMode}: ${ui.modes[d.mode]}`,
      `${ui.reportHeight}: ${d.heightCm} cm (${d.heightIn} in)`,
      `${ui.reportStride}: ${d.stepLengthCm} cm (${d.stepLengthIn} in)`,
      `${ui.reportWeight}: ${weightLine}`,
      `${ui.reportPace}: ${ui.tierNames[d.paceTier]} (${d.speedKmh} km/h)`,
      `${ui.reportSteps}: ${d.steps.toLocaleString()}`,
      `${ui.reportDistance}: ${d.distanceKm} km (${d.distanceMi} mi)`,
      `${ui.reportDuration}: ${d.formattedDuration} (${d.durationMinutes} min)`,
      `${ui.reportCalories}: ${d.caloriesKcal} kcal`,
      `${ui.reportGoals}: ${goalLine}`,
    ].join('\n')
  }, [calcData, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Presets & Actions Bar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => {
              const active = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-400 dark:border-brand-600 text-brand-700 dark:text-brand-300'
                      : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  {ui.presetNames[preset.id]}
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
            {calcData && <CopyButton text={reportText} label={ui.copyReport} />}
          </div>
        </div>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-5">
            <div className="card p-5 space-y-5">
              <h2 className="text-base font-semibold flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <Footprints className="w-4 h-4 text-brand-500" />
                <span>{ui.inputTitle}</span>
              </h2>

              {/* Mode Selector */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.modeLabel}
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      'steps_to_metrics',
                      'target_distance',
                      'target_calories',
                    ] as StepsCalculationMode[]
                  ).map(m => {
                    const active = mode === m
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMode(m)
                          setActivePresetId(null)
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border text-left transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-700'
                        }`}
                      >
                        {ui.modes[m]}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Primary Target Input by Mode */}
              {mode === 'steps_to_metrics' && (
                <div className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="steps-input"
                      className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                    >
                      <Footprints className="w-3.5 h-3.5 text-brand-500" />
                      <span>{ui.stepsLabel}</span>
                    </label>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                      {ui.stepsHint}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="steps-input"
                      type="number"
                      min={MIN_STEPS}
                      max={MAX_STEPS}
                      step={100}
                      value={stepsInput}
                      onChange={e => {
                        setStepsInput(e.target.value)
                        setActivePresetId(null)
                      }}
                      className={`input-field font-mono pr-14 ${
                        calcError === 'invalid_steps' ||
                        calcError === 'steps_out_of_range'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.stepsUnit}
                    </span>
                  </div>
                  <input
                    aria-label={ui.stepsLabel}
                    type="range"
                    min={0}
                    max={SLIDER_MAX_STEPS}
                    step={500}
                    value={sliderStepsValue}
                    onChange={e => {
                      setStepsInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {STEP_SHORTCUTS.map(val => {
                      const active = Number(stepsInput.trim()) === val
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setStepsInput(String(val))
                            setActivePresetId(null)
                          }}
                          className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                            active
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                          }`}
                        >
                          {val.toLocaleString()}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {mode === 'target_distance' && (
                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="target-distance-input"
                      className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                    >
                      <Route className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{ui.targetDistanceLabel}</span>
                    </label>
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                      {(['km', 'mi'] as const).map(unit => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => handleSwitchDistanceUnit(unit)}
                          className={`px-2.5 py-0.5 text-xs font-mono font-medium transition-colors ${
                            distanceUnit === unit
                              ? 'bg-brand-500 text-white'
                              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      id="target-distance-input"
                      type="number"
                      min={distanceUnit === 'km' ? MIN_DISTANCE_KM : MIN_DISTANCE_MI}
                      max={distanceUnit === 'km' ? MAX_DISTANCE_KM : MAX_DISTANCE_MI}
                      step="any"
                      value={targetDistanceInput}
                      onChange={e => {
                        setTargetDistanceInput(e.target.value)
                        setActivePresetId(null)
                      }}
                      className={`input-field font-mono pr-12 ${
                        calcError === 'invalid_distance' ||
                        calcError === 'distance_out_of_range'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                      {distanceUnit}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(distanceUnit === 'km'
                      ? ['1', '3', '5', '10', '21.1']
                      : ['1', '2', '3.1', '5', '10']
                    ).map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setTargetDistanceInput(val)
                          setActivePresetId(null)
                        }}
                        className="px-2 py-1 rounded-md text-[11px] font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-brand-300"
                      >
                        {val} {distanceUnit}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'target_calories' && (
                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="target-calories-input"
                      className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-500" />
                      <span>{ui.targetCaloriesLabel}</span>
                    </label>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                      {ui.caloriesHint}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="target-calories-input"
                      type="number"
                      min={MIN_CALORIES_KCAL}
                      max={MAX_CALORIES_KCAL}
                      step="10"
                      value={targetCaloriesInput}
                      onChange={e => {
                        setTargetCaloriesInput(e.target.value)
                        setActivePresetId(null)
                      }}
                      className={`input-field font-mono pr-14 ${
                        calcError === 'invalid_calories' ||
                        calcError === 'calories_out_of_range'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                      kcal
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['150', '250', '300', '500', '800'].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          setTargetCaloriesInput(val)
                          setActivePresetId(null)
                        }}
                        className="px-2 py-1 rounded-md text-[11px] font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-brand-300"
                      >
                        {val} kcal
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Height (cm / in) */}
              <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="steps-height-input"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                  >
                    <Ruler className="w-3.5 h-3.5 text-sky-500" />
                    <span>{ui.heightLabel}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                      {ui.heightHint}
                    </span>
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                      {(['cm', 'in'] as const).map(unit => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => handleSwitchHeightUnit(unit)}
                          className={`px-2 py-0.5 text-xs font-mono font-medium transition-colors ${
                            heightUnit === unit
                              ? 'bg-brand-500 text-white'
                              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="steps-height-input"
                    type="number"
                    min={heightUnit === 'cm' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN}
                    max={heightUnit === 'cm' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN}
                    step="0.1"
                    value={heightInput}
                    onChange={e => {
                      setHeightInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className={`input-field font-mono pr-10 ${
                      calcError === 'invalid_height' ||
                      calcError === 'height_out_of_range'
                        ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                        : ''
                    }`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                    {heightUnit}
                  </span>
                </div>
              </div>

              {/* Optional Weight (kg / lb) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="steps-weight-input"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                  >
                    <Scale className="w-3.5 h-3.5 text-violet-500" />
                    <span>{ui.weightLabel}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                      {ui.weightHint}
                    </span>
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                      {(['kg', 'lb'] as const).map(unit => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => handleSwitchWeightUnit(unit)}
                          className={`px-2 py-0.5 text-xs font-mono font-medium transition-colors ${
                            weightUnit === unit
                              ? 'bg-brand-500 text-white'
                              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="steps-weight-input"
                    type="number"
                    min={weightUnit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB}
                    max={weightUnit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB}
                    step="0.1"
                    placeholder={ui.weightPlaceholder}
                    value={weightInput}
                    onChange={e => {
                      setWeightInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className={`input-field font-mono pr-10 ${
                      calcError === 'invalid_weight' ||
                      calcError === 'weight_out_of_range'
                        ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                        : ''
                    }`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                    {weightUnit}
                  </span>
                </div>
              </div>

              {/* Pace Tier */}
              <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.paceLabel}</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PACE_TIERS.map(tier => {
                    const active = paceTier === tier.id
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          setPaceTier(tier.id)
                          setActivePresetId(null)
                        }}
                        className={`px-3 py-2 rounded-xl border text-left transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-700'
                        }`}
                      >
                        <div className="text-xs font-semibold">
                          {ui.tierNames[tier.id]}
                        </div>
                        <div className="text-[11px] font-mono opacity-80">
                          {ui.tierDesc(tier.speedKmh, tier.met)}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Results & Analysis */}
          <div className="lg:col-span-7 space-y-5">
            {calcError && (
              <div
                role="alert"
                className="card p-4 border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">
                  {ui.errors[calcError]}
                </p>
              </div>
            )}

            {calcData && (
              <>
                {/* Hero Result Banner (when in reverse mode, highlight steps prominently) */}
                {calcData.mode !== 'steps_to_metrics' && (
                  <div className="card p-5 bg-gradient-to-br from-brand-50/80 to-white dark:from-brand-950/30 dark:to-gray-900 border-brand-200 dark:border-brand-800">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-brand-700 dark:text-brand-300 flex items-center gap-1.5">
                          <Footprints className="w-4 h-4" />
                          <span>{ui.cardStepsTitle}</span>
                        </div>
                        <div className="mt-1 text-4xl font-bold font-mono tracking-tight text-gray-900 dark:text-gray-100">
                          {calcData.steps.toLocaleString()}{' '}
                          <span className="text-base font-normal text-gray-500 dark:text-gray-400">
                            {ui.stepsUnit}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                          {ui.cardStepsSub(calcData.exactSteps)}
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-500 dark:text-gray-400 space-y-1">
                        <div className="font-medium text-gray-700 dark:text-gray-200">
                          {ui.strideTitle}:{' '}
                          <span className="font-mono">
                            {ui.strideValue(
                              calcData.stepLengthCm,
                              calcData.stepLengthIn
                            )}
                          </span>
                        </div>
                        <div>
                          {ui.tierNames[calcData.paceTier]} ·{' '}
                          <span className="font-mono">
                            {calcData.speedKmh} km/h
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Big Metric Cards: Distance / Calories / Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Distance Card */}
                  <div className="card p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <Route className="w-4 h-4 text-emerald-500" />
                      <span>{ui.cardDistanceTitle}</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {calcData.distanceKm.toFixed(2)}{' '}
                      <span className="text-sm font-normal text-gray-500">
                        km
                      </span>
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardDistanceSub(
                        calcData.distanceMi,
                        calcData.distanceKm
                      )}
                    </div>
                  </div>

                  {/* Calories Card */}
                  <div className="card p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <Flame className="w-4 h-4 text-orange-500" />
                      <span>{ui.cardCaloriesTitle}</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {calcData.caloriesKcal.toLocaleString()}{' '}
                      <span className="text-sm font-normal text-gray-500">
                        kcal
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {calcData.weightUsedDefault
                        ? ui.cardCaloriesDefaultNote
                        : ui.cardCaloriesWeightNote(
                            calcData.effectiveWeightKg,
                            calcData.effectiveWeightLb
                          )}
                    </div>
                  </div>

                  {/* Duration Card */}
                  <div className="card p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <Clock className="w-4 h-4 text-sky-500" />
                      <span>{ui.cardDurationTitle}</span>
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {calcData.formattedDuration}
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {ui.cardDurationSub(
                        calcData.durationMinutes,
                        calcData.cadenceStepsPerMin
                      )}
                    </div>
                  </div>
                </div>

                {/* Stride Estimation Banner (shown in forward mode as well) */}
                {calcData.mode === 'steps_to_metrics' && (
                  <div className="card p-4 flex flex-wrap items-center justify-between gap-3 bg-gray-50/70 dark:bg-gray-900/50">
                    <div className="flex items-center gap-2 text-xs">
                      <Ruler className="w-4 h-4 text-sky-500 flex-shrink-0" />
                      <span className="font-semibold text-gray-700 dark:text-gray-200">
                        {ui.strideTitle}:
                      </span>
                      <span className="font-mono font-bold text-gray-900 dark:text-gray-100">
                        {ui.strideValue(
                          calcData.stepLengthCm,
                          calcData.stepLengthIn
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.strideNote}
                    </p>
                  </div>
                )}

                {/* Daily Step Goals Progress (8,000 / 10,000) */}
                <div className="card p-5 space-y-4">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold flex items-center gap-2 text-gray-900 dark:text-gray-100">
                      <Target className="w-4 h-4 text-emerald-500" />
                      <span>{ui.goalsTitle}</span>
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.goalsSubtitle}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {calcData.goalProgress.map(goal => (
                      <div
                        key={goal.targetSteps}
                        className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {goal.achieved ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <Target className="w-4 h-4 text-gray-400" />
                            )}
                            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                              {ui.goalTitle(goal.targetSteps)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span
                              className={`font-bold ${
                                goal.achieved
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-brand-600 dark:text-brand-400'
                              }`}
                            >
                              {goal.percent.toFixed(1)}%
                            </span>
                            <span className="text-gray-500 dark:text-gray-400">
                              ·{' '}
                              {goal.achieved
                                ? ui.goalAchieved(goal.extraSteps)
                                : ui.goalRemaining(goal.remainingSteps)}
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-2.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              goal.achieved ? 'bg-emerald-500' : 'bg-brand-500'
                            }`}
                            style={{ width: `${goal.clampedPercent}%` }}
                          />
                        </div>

                        <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                          {ui.goalMeta(
                            goal.goalDistanceKm,
                            goal.goalDistanceMi,
                            goal.goalDurationMinutes,
                            goal.goalCaloriesKcal
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pace Tier Comparison Table */}
                <div className="card p-5 space-y-3">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.comparisonTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.comparisonSubtitle}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 text-left font-medium">
                            {ui.colTier}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colSpeed}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colSteps}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colDuration}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colCalories}
                          </th>
                          <th className="py-2 pl-2 text-right font-medium">
                            {ui.colCadence}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {calcData.tierComparisons.map(row => (
                          <tr
                            key={row.tierId}
                            onClick={() => {
                              setPaceTier(row.tierId)
                              setActivePresetId(null)
                            }}
                            className={`cursor-pointer transition-colors ${
                              row.isSelected
                                ? 'bg-brand-50/70 dark:bg-brand-950/30 font-semibold text-brand-700 dark:text-brand-300'
                                : 'hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <td className="py-2.5 pr-3">
                              {ui.tierNames[row.tierId]}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono">
                              {row.speedKmh} km/h
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono">
                              {row.steps.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono">
                              {row.formattedDuration}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono">
                              {row.caloriesKcal.toLocaleString()} kcal
                            </td>
                            <td className="py-2.5 pl-2 text-right font-mono">
                              {row.cadenceStepsPerMin} {ui.cadenceUnit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Related Tools & Estimation Disclaimer */}
            <div className="card p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="text-gray-500 dark:text-gray-400 font-medium">
                  {ui.relatedTitle}:
                </span>
                <Link
                  to="/misc/running-pace-calculator"
                  className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  <span>{ui.linkRunningPace}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  to="/misc/daily-calorie-calculator"
                  className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  <span>{ui.linkDailyCalorie}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  to="/misc/exercise-calorie-calculator"
                  className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  <span>{ui.linkExerciseCalorie}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-start gap-2 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
                <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">
                    {ui.disclaimerTitle}:{' '}
                  </span>
                  {ui.disclaimerText}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
