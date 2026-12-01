import { useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  EXERCISE_LIST,
  KCAL_PER_RICE_BOWL,
  MAX_DURATION_MINUTES,
  MAX_EXERCISE_ROWS,
  MAX_WEIGHT_KG,
  MIN_DURATION_MINUTES,
  MIN_WEIGHT_KG,
  parseAndCalculateExerciseCalories,
  type ExerciseCalorieErrorCode,
  type ExerciseId,
} from '../../lib/exerciseCalorieCalculator'
import {
  Activity,
  AlertCircle,
  Clock,
  Flame,
  Info,
  Plus,
  RotateCcw,
  Scale,
  Trash2,
  Utensils,
} from 'lucide-react'

interface ExerciseRowState {
  rowId: string
  exerciseId: ExerciseId
  durationMinutes: string
}

interface WorkoutPreset {
  id: 'jogging_30' | 'fat_burn_combo' | 'sports_recovery'
  weightKg: number
  entries: Array<{ exerciseId: ExerciseId; durationMinutes: number }>
}

const WORKOUT_PRESETS: readonly WorkoutPreset[] = [
  {
    id: 'jogging_30',
    weightKg: 70,
    entries: [{ exerciseId: 'jogging', durationMinutes: 30 }],
  },
  {
    id: 'fat_burn_combo',
    weightKg: 65,
    entries: [
      { exerciseId: 'brisk_walk', durationMinutes: 20 },
      { exerciseId: 'jump_rope', durationMinutes: 15 },
      { exerciseId: 'strength_training', durationMinutes: 25 },
    ],
  },
  {
    id: 'sports_recovery',
    weightKg: 72,
    entries: [
      { exerciseId: 'badminton', durationMinutes: 45 },
      { exerciseId: 'yoga', durationMinutes: 20 },
    ],
  },
] as const

const BAR_COLORS = [
  'bg-orange-500',
  'bg-emerald-500',
  'bg-brand-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-cyan-500',
  'bg-rose-500',
  'bg-teal-500',
  'bg-indigo-500',
  'bg-lime-500',
  'bg-pink-500',
  'bg-sky-500',
] as const

const TEXT_COLORS = [
  'text-orange-600 dark:text-orange-400',
  'text-emerald-600 dark:text-emerald-400',
  'text-brand-600 dark:text-brand-400',
  'text-amber-600 dark:text-amber-400',
  'text-violet-600 dark:text-violet-400',
  'text-cyan-600 dark:text-cyan-400',
  'text-rose-600 dark:text-rose-400',
  'text-teal-600 dark:text-teal-400',
  'text-indigo-600 dark:text-indigo-400',
  'text-lime-600 dark:text-lime-400',
  'text-pink-600 dark:text-pink-400',
  'text-sky-600 dark:text-sky-400',
] as const

const QUICK_WEIGHTS = [50, 60, 70, 80] as const

export default function ExerciseCalorieCalculator() {
  const { language } = useI18n()
  const nextIdRef = useRef(4)

  const [weightInput, setWeightInput] = useState<string>(
    String(WORKOUT_PRESETS[1].weightKg)
  )
  const [rows, setRows] = useState<ExerciseRowState[]>(() =>
    WORKOUT_PRESETS[1].entries.map((entry, idx) => ({
      rowId: `row-${idx + 1}`,
      exerciseId: entry.exerciseId,
      durationMinutes: String(entry.durationMinutes),
    }))
  )

  const result = useMemo(
    () =>
      parseAndCalculateExerciseCalories({
        weightKg: weightInput,
        entries: rows,
      }),
    [weightInput, rows]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Weight & Exercise Sessions',
        presetsLabel: 'Quick Presets',
        presetNames: {
          jogging_30: '30m Jogging (70 kg)',
          fat_burn_combo: 'Fat-Burn Combo (3 items)',
          sports_recovery: 'Badminton + Yoga',
        } as Record<WorkoutPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        weightLabel: 'Body Weight',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`,
        exercisesHeader: 'Exercise List (Stack Multiple Activities)',
        exerciseCountBadge: (count: number) =>
          `${count} / ${MAX_EXERCISE_ROWS} items`,
        addExerciseBtn: 'Add Exercise',
        exerciseLabel: 'Exercise (Reference MET)',
        durationLabel: 'Duration (min)',
        durationHint: `${MIN_DURATION_MINUTES}–${MAX_DURATION_MINUTES} min`,
        removeRowAria: 'Remove exercise row',
        metRefTag: (met: number) => `MET ${met} (ref)`,
        exerciseNames: {
          slow_walk: 'Slow Walking',
          brisk_walk: 'Brisk Walking',
          jogging: 'Jogging',
          running: 'Running',
          cycling: 'Cycling',
          swimming: 'Swimming',
          jump_rope: 'Jump Rope',
          yoga: 'Yoga',
          strength_training: 'Strength Training',
          stair_climbing: 'Stair Climbing',
          badminton: 'Badminton',
          basketball: 'Basketball',
        } as Record<ExerciseId, string>,
        categoryNames: {
          cardio: 'Cardio',
          strength: 'Strength / Flexibility',
          sports: 'Ball Sports',
        },
        totalBurnTitle: 'Total Calories Burned',
        totalBurnSubtitle: (avgMet: number) =>
          `Weighted avg MET: ${avgMet} (reference)`,
        riceBowlTitle: 'Rice Bowl Equivalent',
        riceBowlUnit: 'bowls',
        riceBowlSubtitle: `1 bowl ≈ ${KCAL_PER_RICE_BOWL} kcal (reference only)`,
        durationTotalTitle: 'Total Duration',
        durationMinUnit: 'min',
        durationHoursSubtitle: (hours: number, count: number) =>
          `${hours} hrs · ${count} ${count === 1 ? 'activity' : 'activities'}`,
        kcalUnit: 'kcal',
        chartTitle: 'Calorie Share by Exercise',
        chartSubtitle:
          'Stacked proportion & per-activity breakdown bar chart',
        breakdownTableTitle: 'Activity Breakdown Details',
        colIndex: '#',
        colExercise: 'Exercise',
        colMet: 'MET (Ref)',
        colDuration: 'Duration',
        colCalories: 'Calories',
        colRice: 'Rice Bowls',
        colShare: 'Share',
        formulaLabel: 'Formula',
        formulaText:
          'Calories (kcal) = MET × Weight (kg) × Duration (hours)',
        refTableTitle: '12 Common Exercises Reference MET Table',
        refTableSubtitle:
          'MET values are standard reference values; click any row to add it to your workout',
        refPer30Min: (w: number) => `Est. 30 min (${w} kg)`,
        clickToAdd: '+ Add',
        disclaimerTitle: 'Health & Reference Disclaimer',
        disclaimerText:
          'MET values shown are common reference values; actual energy expenditure varies by individual pace, intensity, age, sex, and fitness level. Rice bowl equivalents (1 bowl ≈ 200 kcal) are rough estimates for intuitive comparison only. This tool runs locally in your browser and cannot replace professional fitness or medical advice.',
        errors: {
          invalid_weight: `Please enter a valid body weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg (0 or negative values are not allowed).`,
          empty_entries: 'Please add at least one exercise session.',
          invalid_exercise: 'Selected exercise item is invalid.',
          invalid_duration: `Please enter a valid duration between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes (0 or negative values are not allowed).`,
        } as Record<ExerciseCalorieErrorCode, string>,
        rowErrorPrefix: (rowIdx: number) => `Row #${rowIdx}: `,
        reportTitle: 'Exercise Calorie Burn Report',
        reportWeight: 'Body Weight',
        reportTotal: 'Total Burned',
        reportRice: 'Rice Equivalent',
        reportDuration: 'Total Duration',
        reportItemsHeader: 'Activities',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '体重と運動メニュー設定',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          jogging_30: 'ジョギング 30分 (70 kg)',
          fat_burn_combo: '脂肪燃焼セット (3種目)',
          sports_recovery: 'バドミントン + ヨガ',
        } as Record<WorkoutPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        weightLabel: '体重',
        weightUnit: 'kg',
        weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`,
        exercisesHeader: '運動種目リスト（複数種目の合算に対応）',
        exerciseCountBadge: (count: number) =>
          `${count} / ${MAX_EXERCISE_ROWS} 種目`,
        addExerciseBtn: '運動を追加',
        exerciseLabel: '運動種目（MET 参考値）',
        durationLabel: '運動時間（分）',
        durationHint: `${MIN_DURATION_MINUTES}–${MAX_DURATION_MINUTES} 分`,
        removeRowAria: 'この運動行を削除',
        metRefTag: (met: number) => `MET ${met}（参考値）`,
        exerciseNames: {
          slow_walk: 'スローウォーキング',
          brisk_walk: '早歩き',
          jogging: 'ジョギング',
          running: 'ランニング',
          cycling: 'サイクリング',
          swimming: '水泳',
          jump_rope: '縄跳び',
          yoga: 'ヨガ',
          strength_training: '筋力トレーニング',
          stair_climbing: '階段上り',
          badminton: 'バドミントン',
          basketball: 'バスケットボール',
        } as Record<ExerciseId, string>,
        categoryNames: {
          cardio: '有酸素運動',
          strength: '筋トレ・柔軟',
          sports: '球技',
        },
        totalBurnTitle: '総消費カロリー',
        totalBurnSubtitle: (avgMet: number) =>
          `加重平均 MET：${avgMet}（参考値）`,
        riceBowlTitle: 'ご飯換算（目安）',
        riceBowlUnit: '杯分',
        riceBowlSubtitle: `茶碗1杯 ≈ ${KCAL_PER_RICE_BOWL} kcal（参考値）`,
        durationTotalTitle: '合計運動時間',
        durationMinUnit: '分',
        durationHoursSubtitle: (hours: number, count: number) =>
          `${hours} 時間 · ${count} 種目`,
        kcalUnit: 'kcal',
        chartTitle: '種目別消費カロリー割合',
        chartSubtitle: '合計に対する各種目の構成比バーチャート',
        breakdownTableTitle: '種目別の内訳',
        colIndex: '#',
        colExercise: '運動種目',
        colMet: 'MET（参考）',
        colDuration: '時間',
        colCalories: '消費量',
        colRice: 'ご飯換算',
        colShare: '割合',
        formulaLabel: '計算式',
        formulaText: '消費カロリー (kcal) = MET × 体重 (kg) × 時間 (h)',
        refTableTitle: '代表的な12種目の MET 参考値一覧',
        refTableSubtitle:
          'MET 値は一般的な参考値です。行をクリックするとリストに追加できます',
        refPer30Min: (w: number) => `30分あたり (${w} kg)`,
        clickToAdd: '+ 追加',
        disclaimerTitle: '参考値・免責事項',
        disclaimerText:
          '各運動の MET 値は一般的な参考値であり、実際の消費カロリーは運動強度・ペース・年齢・体格・個人差によって異なります。ご飯換算（茶碗1杯 ≈ 200 kcal）も目安としてご利用ください。本ツールはブラウザ内で完結して計算を行い、専門的な運動指導や医療アドバイスの代替にはなりません。',
        errors: {
          invalid_weight: `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で有効な数値を入力してください（0以下は不可）。`,
          empty_entries: '少なくとも1つの運動種目を追加してください。',
          invalid_exercise: '選択された運動種目が無効です。',
          invalid_duration: `運動時間は ${MIN_DURATION_MINUTES}〜${MAX_DURATION_MINUTES} 分の範囲で有効な数値を入力してください（0以下は不可）。`,
        } as Record<ExerciseCalorieErrorCode, string>,
        rowErrorPrefix: (rowIdx: number) => `${rowIdx}行目: `,
        reportTitle: '運動消費カロリー試算レポート',
        reportWeight: '体重',
        reportTotal: '総消費カロリー',
        reportRice: 'ご飯換算',
        reportDuration: '合計運動時間',
        reportItemsHeader: '内訳',
      }
    }

    return {
      inputTitle: '体重与运动项目设置',
      presetsLabel: '常用组合预设',
      presetNames: {
        jogging_30: '慢跑 30 分钟 (70 kg)',
        fat_burn_combo: '减脂组合（3 项叠加）',
        sports_recovery: '羽毛球 + 瑜伽放松',
      } as Record<WorkoutPreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制报告',
      weightLabel: '体重',
      weightUnit: 'kg',
      weightHint: `${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg`,
      exercisesHeader: '运动项目列表（支持多项运动叠加汇总）',
      exerciseCountBadge: (count: number) =>
        `${count} / ${MAX_EXERCISE_ROWS} 项`,
      addExerciseBtn: '添加运动',
      exerciseLabel: '运动项目（常用 MET 参考值）',
      durationLabel: '运动时长（分钟）',
      durationHint: `${MIN_DURATION_MINUTES}–${MAX_DURATION_MINUTES} 分钟`,
      removeRowAria: '删除该运动项',
      metRefTag: (met: number) => `MET ${met}（参考值）`,
      exerciseNames: {
        slow_walk: '慢走',
        brisk_walk: '快走',
        jogging: '慢跑',
        running: '跑步',
        cycling: '骑行',
        swimming: '游泳',
        jump_rope: '跳绳',
        yoga: '瑜伽',
        strength_training: '力量训练',
        stair_climbing: '爬楼梯',
        badminton: '羽毛球',
        basketball: '篮球',
      } as Record<ExerciseId, string>,
      categoryNames: {
        cardio: '有氧运动',
        strength: '力量 / 柔韧',
        sports: '球类运动',
      },
      totalBurnTitle: '总消耗热量',
      totalBurnSubtitle: (avgMet: number) =>
        `加权平均 MET：${avgMet}（参考值）`,
      riceBowlTitle: '约合米饭碗数',
      riceBowlUnit: '碗',
      riceBowlSubtitle: `按 1 碗米饭 ≈ ${KCAL_PER_RICE_BOWL} kcal 估算（仅供参考）`,
      durationTotalTitle: '总运动时长',
      durationMinUnit: '分钟',
      durationHoursSubtitle: (hours: number, count: number) =>
        `折合 ${hours} 小时 · 共 ${count} 项运动`,
      kcalUnit: 'kcal',
      chartTitle: '各运动消耗占比条形图',
      chartSubtitle: '多项运动热量占比分布与单项对比',
      breakdownTableTitle: '各项运动消耗明细',
      colIndex: '#',
      colExercise: '运动项目',
      colMet: 'MET（参考值）',
      colDuration: '时长',
      colCalories: '消耗热量',
      colRice: '约合米饭',
      colShare: '占比',
      formulaLabel: '计算公式',
      formulaText: '消耗（kcal）= MET × 体重（kg）× 时长（小时）',
      refTableTitle: '12 种常见运动 MET 参考值对照表',
      refTableSubtitle:
        'MET 值为常用参考值；点击任意运动行可快速添加到上方列表',
      refPer30Min: (w: number) => `30 分钟估算 (${w} kg)`,
      clickToAdd: '+ 添加',
      disclaimerTitle: '参考说明与健康提示',
      disclaimerText:
        '各运动的 MET 值为常用参考值，实际热量消耗因个人体脂、年龄、配速、动作标准度与运动强度而异；米饭换算（1 碗 ≈ 200 kcal）仅作直观参考。所有计算均在本地浏览器完成，不能替代专业运动指导或医疗建议。',
      errors: {
        invalid_weight: `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重（不允许 0 或负数）。`,
        empty_entries: '请至少保留一项运动记录。',
        invalid_exercise: '所选运动项目无效，请重新选择。',
        invalid_duration: `请输入 ${MIN_DURATION_MINUTES}–${MAX_DURATION_MINUTES} 分钟之间的有效运动时长（不允许 0 或负数）。`,
      } as Record<ExerciseCalorieErrorCode, string>,
      rowErrorPrefix: (rowIdx: number) => `第 ${rowIdx} 项：`,
      reportTitle: '运动卡路里消耗计算报告',
      reportWeight: '体重',
      reportTotal: '总消耗热量',
      reportRice: '约合米饭',
      reportDuration: '总运动时长',
      reportItemsHeader: '运动明细',
    }
  }, [language])

  const calcData = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null
  const invalidRowId = 'invalidRowId' in result ? result.invalidRowId : undefined

  const invalidRowIndex = useMemo(() => {
    if (!invalidRowId) return -1
    return rows.findIndex(r => r.rowId === invalidRowId)
  }, [invalidRowId, rows])

  const previewWeightForTable = useMemo(() => {
    const parsed = Number(weightInput.trim())
    if (
      Number.isFinite(parsed) &&
      parsed >= MIN_WEIGHT_KG &&
      parsed <= MAX_WEIGHT_KG
    ) {
      return parsed
    }
    return 70
  }, [weightInput])

  const addRow = (exerciseId: ExerciseId = 'jogging', duration = 30) => {
    if (rows.length >= MAX_EXERCISE_ROWS) return
    const id = `row-${nextIdRef.current++}`
    setRows(prev => [
      ...prev,
      { rowId: id, exerciseId, durationMinutes: String(duration) },
    ])
  }

  const removeRow = (rowId: string) => {
    if (rows.length <= 1) return
    setRows(prev => prev.filter(r => r.rowId !== rowId))
  }

  const updateRowExercise = (rowId: string, exerciseId: ExerciseId) => {
    setRows(prev =>
      prev.map(r => (r.rowId === rowId ? { ...r, exerciseId } : r))
    )
  }

  const updateRowDuration = (rowId: string, durationMinutes: string) => {
    setRows(prev =>
      prev.map(r => (r.rowId === rowId ? { ...r, durationMinutes } : r))
    )
  }

  const applyPreset = (preset: WorkoutPreset) => {
    setWeightInput(String(preset.weightKg))
    setRows(
      preset.entries.map(entry => ({
        rowId: `row-${nextIdRef.current++}`,
        exerciseId: entry.exerciseId,
        durationMinutes: String(entry.durationMinutes),
      }))
    )
  }

  const handleReset = () => {
    applyPreset(WORKOUT_PRESETS[1])
  }

  const summaryText = useMemo(() => {
    if (!calcData) return ''
    const lines = [
      `${ui.reportTitle}`,
      `${ui.reportWeight}: ${calcData.weightKg} kg`,
      `${ui.reportTotal}: ${calcData.totalCalories} kcal`,
      `${ui.reportRice}: ≈ ${calcData.riceBowls} ${ui.riceBowlUnit} (1 ≈ ${KCAL_PER_RICE_BOWL} kcal)`,
      `${ui.reportDuration}: ${calcData.totalDurationMinutes} ${ui.durationMinUnit} (${calcData.totalDurationHours} h)`,
      `${ui.reportItemsHeader}:`,
      ...calcData.entries.map(
        (item, idx) =>
          `  ${idx + 1}. ${ui.exerciseNames[item.exerciseId]} (${item.durationMinutes} min, MET ${item.met}) -> ${item.calories} kcal (${item.sharePercent}%)`
      ),
    ]
    return lines.join('\n')
  }, [calcData, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {calcData && <CopyButton text={summaryText} label={ui.copySummary} />}
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {WORKOUT_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Weight Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="ecc-weight"
                  className="label text-xs mb-0 flex items-center gap-1.5"
                >
                  <Scale className="w-3.5 h-3.5 text-brand-500" />
                  <span>
                    {ui.weightLabel} ({ui.weightUnit})
                  </span>
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint}
                </span>
              </div>
              <input
                id="ecc-weight"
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

            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              {QUICK_WEIGHTS.map(w => {
                const isSelected = weightInput.trim() === String(w)
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightInput(String(w))}
                    className={`px-3 py-2 rounded-lg text-xs font-mono font-medium border transition-colors ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {w} kg
                  </button>
                )
              })}
            </div>
          </div>

          {/* Exercise Rows */}
          <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.exercisesHeader}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                  {ui.exerciseCountBadge(rows.length)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => addRow('jogging', 30)}
                disabled={rows.length >= MAX_EXERCISE_ROWS}
                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{ui.addExerciseBtn}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {rows.map((row, index) => {
                const rowBreakdown = calcData?.entries.find(
                  e => e.rowId === row.rowId
                )
                const isRowInvalid =
                  (calcError === 'invalid_duration' ||
                    calcError === 'invalid_exercise') &&
                  invalidRowId === row.rowId
                const colorClass = TEXT_COLORS[index % TEXT_COLORS.length]

                return (
                  <div
                    key={row.rowId}
                    className={`p-3 rounded-xl border transition-colors ${
                      isRowInvalid
                        ? 'border-red-400 dark:border-red-700 bg-red-50/40 dark:bg-red-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40'
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      {/* Exercise Select */}
                      <div className="sm:col-span-6">
                        <label
                          htmlFor={`ecc-ex-${row.rowId}`}
                          className="label text-[11px] mb-1 flex items-center justify-between"
                        >
                          <span>
                            #{index + 1} · {ui.exerciseLabel}
                          </span>
                        </label>
                        <select
                          id={`ecc-ex-${row.rowId}`}
                          value={row.exerciseId}
                          onChange={e =>
                            updateRowExercise(
                              row.rowId,
                              e.target.value as ExerciseId
                            )
                          }
                          className="input-field text-sm"
                        >
                          {EXERCISE_LIST.map(ex => (
                            <option key={ex.id} value={ex.id}>
                              {ui.exerciseNames[ex.id]} — {ui.metRefTag(ex.met)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Duration Input */}
                      <div className="sm:col-span-3">
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor={`ecc-dur-${row.rowId}`}
                            className="label text-[11px] mb-0"
                          >
                            {ui.durationLabel}
                          </label>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500">
                            {ui.durationHint}
                          </span>
                        </div>
                        <input
                          id={`ecc-dur-${row.rowId}`}
                          type="number"
                          min={MIN_DURATION_MINUTES}
                          max={MAX_DURATION_MINUTES}
                          step={1}
                          value={row.durationMinutes}
                          onChange={e =>
                            updateRowDuration(row.rowId, e.target.value)
                          }
                          className={`input-field font-mono text-sm ${
                            isRowInvalid && calcError === 'invalid_duration'
                              ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                              : ''
                          }`}
                        />
                      </div>

                      {/* Row Live Calories + Remove */}
                      <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
                        <div className="text-left sm:text-right">
                          <div className="text-[11px] text-gray-400 dark:text-gray-500">
                            {rowBreakdown
                              ? `${rowBreakdown.sharePercent}%`
                              : '--'}
                          </div>
                          <div
                            className={`text-sm font-bold font-mono ${
                              rowBreakdown
                                ? colorClass
                                : 'text-gray-400 dark:text-gray-500'
                            }`}
                          >
                            {rowBreakdown
                              ? `${rowBreakdown.calories.toLocaleString()} ${ui.kcalUnit}`
                              : `-- ${ui.kcalUnit}`}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeRow(row.rowId)}
                          disabled={rows.length <= 1}
                          aria-label={ui.removeRowAria}
                          className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 hover:border-red-300 dark:hover:text-red-400 dark:hover:border-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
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
            <span className="text-sm font-medium">
              {invalidRowIndex >= 0 ? ui.rowErrorPrefix(invalidRowIndex + 1) : ''}
              {ui.errors[calcError]}
            </span>
          </div>
        ) : calcData ? (
          <>
            {/* Top Summary Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.totalBurnTitle}
                  </span>
                  <Flame className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-orange-600 dark:text-orange-400">
                  {calcData.totalCalories.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.kcalUnit}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.totalBurnSubtitle(calcData.weightedAverageMet)}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.riceBowlTitle}
                  </span>
                  <Utensils className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  ≈ {calcData.riceBowls.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.riceBowlUnit}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.riceBowlSubtitle}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.durationTotalTitle}
                  </span>
                  <Clock className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.totalDurationMinutes.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    {ui.durationMinUnit}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.durationHoursSubtitle(
                    calcData.totalDurationHours,
                    calcData.entries.length
                  )}
                </p>
              </div>
            </div>

            {/* Calorie Share Bar Chart */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.chartTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.formulaLabel}: {ui.formulaText}
                </span>
              </div>

              {/* Stacked Proportional Bar */}
              <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                {calcData.entries.map((entry, idx) => (
                  <div
                    key={entry.rowId}
                    className={`h-full transition-all duration-300 ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                    style={{ width: `${entry.sharePercent}%` }}
                    title={`#${idx + 1} ${ui.exerciseNames[entry.exerciseId]}: ${entry.calories} kcal (${entry.sharePercent}%)`}
                  />
                ))}
              </div>

              {/* Per-Exercise Horizontal Bars */}
              <div className="space-y-3 pt-1">
                {calcData.entries.map((entry, idx) => {
                  const barColor = BAR_COLORS[idx % BAR_COLORS.length]
                  const textColor = TEXT_COLORS[idx % TEXT_COLORS.length]
                  return (
                    <div key={entry.rowId} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                          <span
                            className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${barColor}`}
                          />
                          <span>
                            #{idx + 1} {ui.exerciseNames[entry.exerciseId]}
                          </span>
                          <span className="text-xs text-gray-400 dark:text-gray-500 font-mono">
                            ({entry.durationMinutes} {ui.durationMinUnit} · MET{' '}
                            {entry.met})
                          </span>
                        </span>
                        <span className={`font-mono font-semibold ${textColor}`}>
                          {entry.calories.toLocaleString()} {ui.kcalUnit} (
                          {entry.sharePercent}%)
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${entry.sharePercent}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Breakdown Table */}
            <div className="card p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.breakdownTableTitle}
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colIndex}</th>
                      <th className="py-2 pr-3 font-medium">{ui.colExercise}</th>
                      <th className="py-2 pr-3 font-medium text-right">
                        {ui.colMet}
                      </th>
                      <th className="py-2 pr-3 font-medium text-right">
                        {ui.colDuration}
                      </th>
                      <th className="py-2 pr-3 font-medium text-right">
                        {ui.colCalories}
                      </th>
                      <th className="py-2 pr-3 font-medium text-right">
                        {ui.colRice}
                      </th>
                      <th className="py-2 font-medium text-right">
                        {ui.colShare}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {calcData.entries.map((entry, idx) => (
                      <tr key={entry.rowId}>
                        <td className="py-2.5 pr-3 font-mono text-gray-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-gray-800 dark:text-gray-200">
                          {ui.exerciseNames[entry.exerciseId]}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                          {entry.met}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                          {entry.durationMinutes} {ui.durationMinUnit}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-right font-semibold text-orange-600 dark:text-orange-400">
                          {entry.calories.toLocaleString()} {ui.kcalUnit}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                          ≈ {entry.riceBowls} {ui.riceBowlUnit}
                        </td>
                        <td className="py-2.5 font-mono text-right text-gray-700 dark:text-gray-300">
                          {entry.sharePercent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}

        {/* 12 Common Exercises Reference MET Table */}
        <div className="card p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.refTableTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.refTableSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {EXERCISE_LIST.map(ex => {
              const est30 = Number(
                (ex.met * previewWeightForTable * 0.5).toFixed(1)
              )
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => addRow(ex.id, 30)}
                  disabled={rows.length >= MAX_EXERCISE_ROWS}
                  className="p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-brand-400 dark:hover:border-brand-500 text-left transition-colors flex items-center justify-between gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {ui.exerciseNames[ex.id]}
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.metRefTag(ex.met)} · {ui.refPer30Min(previewWeightForTable)}:{' '}
                      {est30} {ui.kcalUnit}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-brand-600 dark:text-brand-400 flex-shrink-0">
                    {ui.clickToAdd}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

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
      </div>
    </ToolPage>
  )
}
