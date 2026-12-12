import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  buildPercentageTable,
  calculateOneRepMaxFromRaw,
  convertWeight,
  MAX_REPS,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_REPS,
  ONE_REP_MAX_EXERCISES,
  type OneRepMaxErrorCode,
  type OneRepMaxExerciseId,
  type OneRepMaxFormulaId,
  type OneRepMaxUnit,
  type TrainingZoneId,
} from '../../lib/oneRepMaxCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Calculator,
  Dumbbell,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react'

type TableBasis = 'average' | 'median' | OneRepMaxFormulaId

interface QuickPreset {
  id: 'bench_80x5' | 'squat_100x5' | 'deadlift_140x3' | 'ohp_135lbx6'
  exercise: OneRepMaxExerciseId
  unit: OneRepMaxUnit
  weight: string
  reps: string
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'bench_80x5',
    exercise: 'bench',
    unit: 'kg',
    weight: '80',
    reps: '5',
  },
  {
    id: 'squat_100x5',
    exercise: 'squat',
    unit: 'kg',
    weight: '100',
    reps: '5',
  },
  {
    id: 'deadlift_140x3',
    exercise: 'deadlift',
    unit: 'kg',
    weight: '140',
    reps: '3',
  },
  {
    id: 'ohp_135lbx6',
    exercise: 'overhead_press',
    unit: 'lb',
    weight: '135',
    reps: '6',
  },
] as const

const ZONE_BADGE_STYLES: Record<TrainingZoneId, string> = {
  peak: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  strength:
    'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  hypertrophy:
    'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  endurance:
    'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export default function OneRepMaxCalculator() {
  const { language } = useI18n()

  const [exercise, setExercise] = useState<OneRepMaxExerciseId>('bench')
  const [unit, setUnit] = useState<OneRepMaxUnit>('kg')
  const [weight, setWeight] = useState<string>('80')
  const [reps, setReps] = useState<string>('5')
  const [tableBasis, setTableBasis] = useState<TableBasis>('average')

  const result = useMemo(
    () =>
      calculateOneRepMaxFromRaw({
        weight,
        reps,
        unit,
        exercise,
      }),
    [weight, reps, unit, exercise]
  )

  const calcError = 'error' in result ? result.error : null
  const calcData = 'data' in result ? result.data : null

  const weightSliderMax = unit === 'kg' ? 300 : 660
  const weightSliderStep = unit === 'kg' ? 2.5 : 5
  const weightSliderValue = useMemo(() => {
    const parsed = Number(weight)
    return Number.isFinite(parsed)
      ? clamp(parsed, 5, weightSliderMax)
      : unit === 'kg'
        ? 80
        : 175
  }, [weight, weightSliderMax, unit])

  const repsSliderValue = useMemo(() => {
    const parsed = Number(reps)
    return Number.isFinite(parsed)
      ? clamp(Math.round(parsed), MIN_REPS, MAX_REPS)
      : 5
  }, [reps])

  const activeTableRows = useMemo(() => {
    if (!calcData) return []
    if (tableBasis === 'average') return calcData.percentageTable
    if (tableBasis === 'median') {
      return buildPercentageTable(calcData.median.rawValue, calcData.unit)
    }
    const found = calcData.formulas.find(item => item.id === tableBasis)
    return buildPercentageTable(
      found ? found.rawValue : calcData.average.rawValue,
      calcData.unit
    )
  }, [calcData, tableBasis])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Lift Parameters & Exercise Label',
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        presetsLabel: 'Quick Presets',
        presetNames: {
          bench_80x5: 'Bench 80 kg × 5',
          squat_100x5: 'Squat 100 kg × 5',
          deadlift_140x3: 'Deadlift 140 kg × 3',
          ohp_135lbx6: 'OHP 135 lb × 6',
        } as Record<QuickPreset['id'], string>,
        exerciseLabel: 'Exercise Preset (Label Only)',
        exercises: {
          squat: 'Squat',
          bench: 'Bench Press',
          deadlift: 'Deadlift',
          overhead_press: 'Overhead Press',
        } as Record<OneRepMaxExerciseId, string>,
        unitLabel: 'Weight Unit',
        unitKg: 'Metric (kg)',
        unitLb: 'Imperial (lb)',
        weightLabel: 'Lifted Weight',
        weightHint: (u: OneRepMaxUnit) =>
          u === 'kg' ? `> 0 – ${MAX_WEIGHT_KG} kg` : `> 0 – ${MAX_WEIGHT_LB} lb`,
        repsLabel: 'Completed Reps',
        repsHint: `${MIN_REPS}–${MAX_REPS} reps`,
        repsUnit: 'reps',
        highRepsBanner:
          'Note: Above 10 reps, 1RM estimation variance increases noticeably. Testing with 3–8 reps provides tighter estimates across formulas.',
        directMaxBanner:
          'Reps = 1: Your tested 1RM equals the lifted weight directly across all formulas.',
        cardAvgTitle: 'Estimated 1RM (Mean)',
        cardMedianTitle: 'Estimated 1RM (Median)',
        cardRangeTitle: 'Formula Spread & Input',
        cardSpreadSub: (min: number, max: number, u: OneRepMaxUnit) =>
          `Range across 4 formulas: ${min}–${max} ${u}`,
        cardInputSub: (wKg: number, wLb: number, r: number) =>
          `Set: ${wKg} kg (${wLb} lb) × ${r} reps`,
        formulaTitle: 'Four-Formula Comparison',
        formulaSubtitle:
          'Compare Epley, Brzycki, Lombardi, and O\'Conner estimates side by side.',
        colFormula: 'Formula',
        colExpression: 'Equation',
        colPrimary: (u: OneRepMaxUnit) => `Estimated 1RM (${u})`,
        colSecondary: (u: OneRepMaxUnit) =>
          `Converted (${u === 'kg' ? 'lb' : 'kg'})`,
        colDiff: 'vs. Mean',
        percentTitle: 'Training Load Percentage Table (50%–100%)',
        percentSubtitle:
          'Target weights in 5% increments and approximate repetitions per intensity zone.',
        basisLabel: 'Reference 1RM',
        basisMean: '4-Formula Mean',
        basisMedian: '4-Formula Median',
        colPercent: '% of 1RM',
        colWeightKg: 'Weight (kg)',
        colWeightLb: 'Weight (lb)',
        colApproxReps: 'Approx. Reps',
        colZone: 'Training Focus',
        zones: {
          peak: 'Max Strength / Peak',
          strength: 'Strength / Power',
          hypertrophy: 'Hypertrophy',
          endurance: 'Muscular Endurance',
        } as Record<TrainingZoneId, string>,
        safetyTitle: 'Estimation Notice & Lifting Safety',
        safetyPoints: [
          '1RM formulas are mathematical estimates, not guarantees. Accuracy is highest in the 2–10 rep range and decreases as reps increase.',
          'Always warm up progressively, use safety pins or a spotter on heavy sets, and maintain strict form before increasing load.',
        ],
        errors: {
          invalid_unit: 'Invalid weight unit. Choose kg or lb.',
          invalid_exercise: 'Invalid exercise preset.',
          invalid_weight: 'Please enter a valid positive number for lifted weight.',
          non_positive_weight: 'Lifted weight must be greater than 0.',
          weight_out_of_range: `Lifted weight is out of range (max ${MAX_WEIGHT_KG} kg / ${MAX_WEIGHT_LB} lb).`,
          invalid_reps: 'Please enter a valid integer for completed reps.',
          reps_not_integer: 'Completed reps must be a whole number (1–30).',
          reps_out_of_range: `Completed reps must be between ${MIN_REPS} and ${MAX_REPS}.`,
        } as Record<OneRepMaxErrorCode, string>,
        reportHeader: 'One-Rep Max (1RM) Estimation Report',
        reportExercise: 'Exercise',
        reportInput: 'Input Set',
        reportMean: 'Mean 1RM',
        reportMedian: 'Median 1RM',
        reportFormulas: 'Formula Breakdown',
        reportTable: 'Training Percentages',
        reportDisclaimer:
          'Note: Estimates only; higher reps increase variance. Lift safely with proper warm-up and spotters.',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '挙上パラメータと種目ラベル',
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          bench_80x5: 'ベンチ 80 kg × 5',
          squat_100x5: 'スクワット 100 kg × 5',
          deadlift_140x3: 'デッドリフト 140 kg × 3',
          ohp_135lbx6: 'OHP 135 lb × 6',
        } as Record<QuickPreset['id'], string>,
        exerciseLabel: '種目プリセット（ラベル表示のみ）',
        exercises: {
          squat: 'スクワット',
          bench: 'ベンチプレス',
          deadlift: 'デッドリフト',
          overhead_press: 'オーバーヘッドプレス',
        } as Record<OneRepMaxExerciseId, string>,
        unitLabel: '重量単位',
        unitKg: 'メートル法 (kg)',
        unitLb: 'ヤード・ポンド法 (lb)',
        weightLabel: '挙上重量',
        weightHint: (u: OneRepMaxUnit) =>
          u === 'kg' ? `> 0 – ${MAX_WEIGHT_KG} kg` : `> 0 – ${MAX_WEIGHT_LB} lb`,
        repsLabel: '反復回数（レップ数）',
        repsHint: `${MIN_REPS}–${MAX_REPS} 回`,
        repsUnit: '回',
        highRepsBanner:
          '注意：10回を超えると式ごとの推定誤差が大きくなります。精度を高めるには 3〜8 回での測定が目安になります。',
        directMaxBanner:
          '回数 = 1：すべての式で推定 1RM は入力重量と同一になります。',
        cardAvgTitle: '推定 1RM（4式平均）',
        cardMedianTitle: '推定 1RM（4式中央値）',
        cardRangeTitle: '推定レンジと入力セット',
        cardSpreadSub: (min: number, max: number, u: OneRepMaxUnit) =>
          `4式の範囲: ${min}–${max} ${u}`,
        cardInputSub: (wKg: number, wLb: number, r: number) =>
          `入力: ${wKg} kg (${wLb} lb) × ${r} 回`,
        formulaTitle: '4公式の推定 1RM 比較',
        formulaSubtitle:
          'Epley・Brzycki・Lombardi・O\'Conner の各推定値を一覧比較します。',
        colFormula: '公式',
        colExpression: '計算式',
        colPrimary: (u: OneRepMaxUnit) => `推定 1RM (${u})`,
        colSecondary: (u: OneRepMaxUnit) =>
          `換算 (${u === 'kg' ? 'lb' : 'kg'})`,
        colDiff: '平均との差',
        percentTitle: 'トレーニング負荷パーセンテージ表（50%〜100%）',
        percentSubtitle:
          '5%刻みの推奨重量と、各負荷帯での目安レップ数・トレーニング目的です。',
        basisLabel: '基準 1RM',
        basisMean: '4式平均',
        basisMedian: '4式中央値',
        colPercent: '1RM 比率',
        colWeightKg: '重量 (kg)',
        colWeightLb: '重量 (lb)',
        colApproxReps: '目安回数',
        colZone: '主な目的',
        zones: {
          peak: '最大筋力・ピーク',
          strength: '筋力・パワー',
          hypertrophy: '筋肥大',
          endurance: '筋持久力',
        } as Record<TrainingZoneId, string>,
        safetyTitle: '推定精度と安全上の注意',
        safetyPoints: [
          '各公式の 1RM は理論上の推定値であり、回数が多いほど（特に10回超）個人差や誤差が大きくなります。',
          '高重量を扱う際は十分なウォーミングアップ、セーフティバーの設定、補助者（スポッター）の確保を行ってください。',
        ],
        errors: {
          invalid_unit: '重量単位が不正です（kg または lb を選択してください）。',
          invalid_exercise: '種目プリセットが不正です。',
          invalid_weight: '有効な正の数値で挙上重量を入力してください。',
          non_positive_weight: '挙上重量は 0 より大きい値を入力してください。',
          weight_out_of_range: `挙上重量が許容範囲外です（上限 ${MAX_WEIGHT_KG} kg / ${MAX_WEIGHT_LB} lb）。`,
          invalid_reps: '反復回数は有効な整数を入力してください。',
          reps_not_integer: '反復回数は整数（1〜30回）で入力してください。',
          reps_out_of_range: `反復回数は ${MIN_REPS}〜${MAX_REPS} 回の範囲で入力してください。`,
        } as Record<OneRepMaxErrorCode, string>,
        reportHeader: '最大挙上重量（1RM）推定レポート',
        reportExercise: '種目',
        reportInput: '入力セット',
        reportMean: '平均 1RM',
        reportMedian: '中央値 1RM',
        reportFormulas: '公式別比較',
        reportTable: 'パーセンテージ負荷表',
        reportDisclaimer:
          '注意：推定値のため回数が多いほど誤差が広がります。ウォーミングアップと安全対策を徹底してください。',
      }
    }

    return {
      inputTitle: '举重参数与动作标签',
      resetBtn: '重置',
      copyReport: '复制报告',
      presetsLabel: '快捷预设',
      presetNames: {
        bench_80x5: '卧推 80 kg × 5',
        squat_100x5: '深蹲 100 kg × 5',
        deadlift_140x3: '硬拉 140 kg × 3',
        ohp_135lbx6: '推举 135 lb × 6',
      } as Record<QuickPreset['id'], string>,
      exerciseLabel: '动作预设（仅作标签）',
      exercises: {
        squat: '深蹲',
        bench: '卧推',
        deadlift: '硬拉',
        overhead_press: '推举',
      } as Record<OneRepMaxExerciseId, string>,
      unitLabel: '重量单位',
      unitKg: '公制 (kg)',
      unitLb: '英制 (lb)',
      weightLabel: '举起重量',
      weightHint: (u: OneRepMaxUnit) =>
        u === 'kg' ? `> 0 – ${MAX_WEIGHT_KG} kg` : `> 0 – ${MAX_WEIGHT_LB} lb`,
      repsLabel: '完成次数',
      repsHint: `${MIN_REPS}–${MAX_REPS} 次`,
      repsUnit: '次',
      highRepsBanner:
        '误差提示：完成次数超过 10 次后，公式推算的 1RM 误差会明显增大；采用 3–8 次力竭重量估算通常更准确。',
      directMaxBanner:
        '次数 = 1：直接按输入重量作为 1RM，所有公式结果均等于输入重量。',
      cardAvgTitle: '估算 1RM（四公式均值）',
      cardMedianTitle: '估算 1RM（四公式中位数）',
      cardRangeTitle: '公式区间与输入重量',
      cardSpreadSub: (min: number, max: number, u: OneRepMaxUnit) =>
        `四公式区间：${min}–${max} ${u}`,
      cardInputSub: (wKg: number, wLb: number, r: number) =>
        `输入：${wKg} kg（${wLb} lb）× ${r} 次`,
      formulaTitle: '四大经典公式 1RM 对比表',
      formulaSubtitle:
        '横向对比 Epley、Brzycki、Lombardi 与 O\'Conner 公式估算结果。',
      colFormula: '公式名称',
      colExpression: '计算公式',
      colPrimary: (u: OneRepMaxUnit) => `估算 1RM (${u})`,
      colSecondary: (u: OneRepMaxUnit) =>
        `换算 (${u === 'kg' ? 'lb' : 'kg'})`,
      colDiff: '与均值差',
      percentTitle: '训练重量百分比参考表（50%–100%）',
      percentSubtitle:
        '按 5% 递增展示各强度对应的训练重量及大致可完成次数。',
      basisLabel: '计算基准',
      basisMean: '四公式均值',
      basisMedian: '四公式中位数',
      colPercent: '1RM 百分比',
      colWeightKg: '重量 (kg)',
      colWeightLb: '重量 (lb)',
      colApproxReps: '大致次数',
      colZone: '训练方向',
      zones: {
        peak: '极限力量 / 冲顶',
        strength: '绝对力量 / 爆发',
        hypertrophy: '肌肥大 / 增肌',
        endurance: '肌肉耐力 / 热身',
      } as Record<TrainingZoneId, string>,
      safetyTitle: '公式估算说明与训练安全提示',
      safetyPoints: [
        '1RM 公式结果为数学经验估算，仅供参考；完成次数越多（尤其 >10 次）或不同动作技术差异越大，估算误差也会相应放大。',
        '大重量试举前请充分热身，务必使用安全护杠或请同伴保护，切勿在动作变形或无保护的情况下盲目冲击极限重量。',
      ],
      errors: {
        invalid_unit: '重量单位无效，请选择 kg 或 lb。',
        invalid_exercise: '动作预设无效。',
        invalid_weight: '请输入有效的正数重量。',
        non_positive_weight: '举起重量必须大于 0。',
        weight_out_of_range: `举起重量超出范围（最大 ${MAX_WEIGHT_KG} kg / ${MAX_WEIGHT_LB} lb）。`,
        invalid_reps: '请输入有效的整数完成次数。',
        reps_not_integer: '完成次数必须为整数（1–30 次）。',
        reps_out_of_range: `完成次数必须在 ${MIN_REPS}–${MAX_REPS} 次之间。`,
      } as Record<OneRepMaxErrorCode, string>,
      reportHeader: '一次最大重量（1RM）估算报告',
      reportExercise: '训练动作',
      reportInput: '输入组次',
      reportMean: '均值 1RM',
      reportMedian: '中位数 1RM',
      reportFormulas: '四公式明细',
      reportTable: '训练重量百分比表',
      reportDisclaimer:
        '提示：公式为经验估算，次数越多误差越大；大重量训练请做好热身与安全保护。',
    }
  }, [language])

  const reportText = useMemo(() => {
    if (!calcData) return ''
    const lines = [
      ui.reportHeader,
      `${ui.reportExercise}: ${ui.exercises[calcData.exercise]}`,
      `${ui.reportInput}: ${calcData.inputWeight} ${calcData.unit} × ${calcData.reps}`,
      `${ui.reportMean}: ${calcData.average.kg} kg / ${calcData.average.lb} lb`,
      `${ui.reportMedian}: ${calcData.median.kg} kg / ${calcData.median.lb} lb`,
      '',
      `${ui.reportFormulas}:`,
      ...calcData.formulas.map(
        f => `- ${f.name}: ${f.kg} kg / ${f.lb} lb (${f.expression})`
      ),
      '',
      `${ui.reportTable} (${
        tableBasis === 'average'
          ? ui.basisMean
          : tableBasis === 'median'
            ? ui.basisMedian
            : calcData.formulas.find(f => f.id === tableBasis)?.name ?? ''
      }):`,
      ...activeTableRows.map(
        row =>
          `- ${row.percentage}%: ${row.kg} kg / ${row.lb} lb (~${row.approxRepsRange} ${ui.repsUnit})`
      ),
      '',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [calcData, activeTableRows, tableBasis, ui])

  function handleUnitSwitch(nextUnit: OneRepMaxUnit) {
    if (nextUnit === unit) return
    const parsed = Number(weight.trim())
    if (Number.isFinite(parsed) && parsed > 0) {
      setWeight(String(convertWeight(parsed, unit, nextUnit, 1)))
    }
    setUnit(nextUnit)
  }

  function applyPreset(preset: QuickPreset) {
    setExercise(preset.exercise)
    setUnit(preset.unit)
    setWeight(preset.weight)
    setReps(preset.reps)
  }

  function handleReset() {
    setExercise('bench')
    setUnit('kg')
    setWeight('80')
    setReps('5')
    setTableBasis('average')
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary btn-sm flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <CopyButton text={reportText} label={ui.copyReport} />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-full text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Exercise Label & Unit Toggle */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-2">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.exerciseLabel}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ONE_REP_MAX_EXERCISES.map(item => {
                  const active = exercise === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setExercise(item)}
                      className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                      }`}
                    >
                      {ui.exercises[item]}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.unitLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('kg')}
                  className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    unit === 'kg'
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                  }`}
                >
                  {ui.unitKg}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('lb')}
                  className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                    unit === 'lb'
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                  }`}
                >
                  {ui.unitLb}
                </button>
              </div>
            </div>
          </div>

          {/* Weight & Reps Sliders + Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            {/* Weight */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="orm-weight" className="label text-xs mb-0">
                  {ui.weightLabel}
                </label>
                <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                  {ui.weightHint(unit)}
                </span>
              </div>
              <div className="relative">
                <input
                  id="orm-weight"
                  type="number"
                  min={0.5}
                  max={unit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB}
                  step="any"
                  value={weight}
                  onChange={e => setWeight(e.target.value)}
                  className={`input-field font-mono pr-12 ${
                    calcError === 'invalid_weight' ||
                    calcError === 'non_positive_weight' ||
                    calcError === 'weight_out_of_range'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                  {unit}
                </span>
              </div>
              <input
                aria-label={`${ui.weightLabel} slider`}
                type="range"
                min={5}
                max={weightSliderMax}
                step={weightSliderStep}
                value={weightSliderValue}
                onChange={e => setWeight(e.target.value)}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Reps */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="orm-reps" className="label text-xs mb-0">
                  {ui.repsLabel}
                </label>
                <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                  {ui.repsHint}
                </span>
              </div>
              <div className="relative">
                <input
                  id="orm-reps"
                  type="number"
                  min={MIN_REPS}
                  max={MAX_REPS}
                  step={1}
                  value={reps}
                  onChange={e => setReps(e.target.value)}
                  className={`input-field font-mono pr-14 ${
                    calcError === 'invalid_reps' ||
                    calcError === 'reps_not_integer' ||
                    calcError === 'reps_out_of_range'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.repsUnit}
                </span>
              </div>
              <input
                aria-label={`${ui.repsLabel} slider`}
                type="range"
                min={MIN_REPS}
                max={MAX_REPS}
                step={1}
                value={repsSliderValue}
                onChange={e => setReps(e.target.value)}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Error Banner or Results */}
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
            {/* Reps = 1 or > 10 Info Banner */}
            {calcData.isDirectMax && (
              <div className="card p-3.5 border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/25 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm">
                <Info className="w-4 h-4 flex-shrink-0" />
                <span>{ui.directMaxBanner}</span>
              </div>
            )}
            {calcData.reps > 10 && (
              <div className="card p-3.5 border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/25 flex items-center gap-2.5 text-amber-800 dark:text-amber-300 text-xs sm:text-sm">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.highRepsBanner}</span>
              </div>
            )}

            {/* Top Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardAvgTitle}
                  </span>
                  <Calculator className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.average.value}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {calcData.unit}
                  </span>
                </div>
                <p className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {calcData.unit === 'kg'
                    ? `${calcData.average.lb} lb`
                    : `${calcData.average.kg} kg`}{' '}
                  · {ui.exercises[calcData.exercise]}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardMedianTitle}
                  </span>
                  <Target className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {calcData.median.value}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {calcData.unit}
                  </span>
                </div>
                <p className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {calcData.unit === 'kg'
                    ? `${calcData.median.lb} lb`
                    : `${calcData.median.kg} kg`}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardRangeTitle}
                  </span>
                  <BarChart3 className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {calcData.minValue === calcData.maxValue
                    ? `${calcData.minValue}`
                    : `${calcData.minValue}–${calcData.maxValue}`}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {calcData.unit}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardInputSub(
                    calcData.weightKg,
                    calcData.weightLb,
                    calcData.reps
                  )}
                </p>
              </div>
            </div>

            {/* Four Formula Comparison Table */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.formulaTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.formulaSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colFormula}
                      </th>
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colExpression}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colPrimary(calcData.unit)}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colSecondary(calcData.unit)}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colDiff}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {calcData.formulas.map(item => {
                      const diffSign = item.diffFromAverage > 0 ? '+' : ''
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-900/40 transition-colors"
                        >
                          <td className="py-2.5 px-3 font-semibold text-gray-900 dark:text-gray-100">
                            {item.name}{' '}
                            <span className="text-xs font-normal text-gray-400">
                              ({item.year})
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-gray-500 dark:text-gray-400">
                            {item.expression}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-brand-600 dark:text-brand-400">
                            {item.value} {calcData.unit}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                            {calcData.unit === 'kg'
                              ? `${item.lb} lb`
                              : `${item.kg} kg`}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
                            {diffSign}
                            {item.diffFromAverage} {calcData.unit}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Training Load Percentage Table (50% - 100%) */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.percentTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.percentSubtitle}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="orm-basis"
                    className="text-xs font-medium text-gray-500 dark:text-gray-400"
                  >
                    {ui.basisLabel}:
                  </label>
                  <select
                    id="orm-basis"
                    value={tableBasis}
                    onChange={e => setTableBasis(e.target.value as TableBasis)}
                    className="input-field py-1.5 px-2.5 text-xs w-auto"
                  >
                    <option value="average">{ui.basisMean}</option>
                    <option value="median">{ui.basisMedian}</option>
                    {calcData.formulas.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colPercent}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colWeightKg}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colWeightLb}
                      </th>
                      <th className="py-2.5 px-3 text-center font-medium">
                        {ui.colApproxReps}
                      </th>
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colZone}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {activeTableRows.map(row => (
                      <tr
                        key={row.percentage}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-900/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {row.percentage}%
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono ${
                            calcData.unit === 'kg'
                              ? 'font-bold text-brand-600 dark:text-brand-400'
                              : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {row.kg} kg
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono ${
                            calcData.unit === 'lb'
                              ? 'font-bold text-brand-600 dark:text-brand-400'
                              : 'text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {row.lb} lb
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-gray-700 dark:text-gray-300">
                          ~{row.approxRepsRange}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-medium ${ZONE_BADGE_STYLES[row.zone]}`}
                          >
                            {ui.zones[row.zone]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}

        {/* Estimation Notice & Lifting Safety */}
        <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/60 flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              {ui.safetyTitle}
            </div>
            {ui.safetyPoints.map((point, idx) => (
              <p
                key={idx}
                className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed"
              >
                {point}
              </p>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
