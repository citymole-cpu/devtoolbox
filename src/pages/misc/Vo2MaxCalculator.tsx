import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateFormulaMaxHr,
  calculateVo2Max,
  combineMinSecToMinutes,
  convertCooperDistanceToMeters,
  convertMetersToCooperUnit,
  FITNESS_LEVEL_ORDER,
  MAX_AGE,
  MAX_COOPER_DISTANCE_M,
  MAX_MANUAL_MAX_HR,
  MAX_MILE15_MINUTES,
  MAX_RESTING_HR,
  MIN_AGE,
  MIN_COOPER_DISTANCE_M,
  MIN_MANUAL_MAX_HR,
  MIN_MILE15_MINUTES,
  MIN_RESTING_HR,
  VO2_MAX_PRESETS,
  type BiologicalSex,
  type CooperDistanceUnit,
  type MaxHrFormula,
  type Vo2MaxErrorCode,
  type Vo2MaxFitnessLevel,
  type Vo2MaxPreset,
} from '../../lib/vo2MaxCalculator'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Gauge,
  HeartPulse,
  Info,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react'

interface LevelStyle {
  badge: string
  bar: string
  text: string
  ring: string
  softBg: string
}

const LEVEL_STYLES: Record<Vo2MaxFitnessLevel, LevelStyle> = {
  very_poor: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-500/30',
    softBg: 'bg-rose-50/70 dark:bg-rose-950/20',
  },
  poor: {
    badge:
      'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    ring: 'ring-orange-500/30',
    softBg: 'bg-orange-50/70 dark:bg-orange-950/20',
  },
  fair: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-500/30',
    softBg: 'bg-amber-50/70 dark:bg-amber-950/20',
  },
  good: {
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
    ring: 'ring-sky-500/30',
    softBg: 'bg-sky-50/70 dark:bg-sky-950/20',
  },
  excellent: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-500/30',
    softBg: 'bg-emerald-50/70 dark:bg-emerald-950/20',
  },
  superior: {
    badge:
      'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    bar: 'bg-violet-500',
    text: 'text-violet-600 dark:text-violet-400',
    ring: 'ring-violet-500/30',
    softBg: 'bg-violet-50/70 dark:bg-violet-950/20',
  },
}

const DEFAULT_PRESET = VO2_MAX_PRESETS[0]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

export default function Vo2MaxCalculator() {
  const { language } = useI18n()

  const [sex, setSex] = useState<BiologicalSex>(DEFAULT_PRESET.sex)
  const [ageInput, setAgeInput] = useState<string>(DEFAULT_PRESET.age)
  const [restingHrInput, setRestingHrInput] = useState<string>(DEFAULT_PRESET.restingHr)
  const [formula, setFormula] = useState<MaxHrFormula>(DEFAULT_PRESET.formula)
  const [customMaxHrInput, setCustomMaxHrInput] = useState<string>(DEFAULT_PRESET.customMaxHr)
  const [cooperDistanceInput, setCooperDistanceInput] = useState<string>(
    DEFAULT_PRESET.cooperDistance
  )
  const [cooperUnit, setCooperUnit] = useState<CooperDistanceUnit>(DEFAULT_PRESET.cooperUnit)
  const [mile15MinInput, setMile15MinInput] = useState<string>(DEFAULT_PRESET.mile15Min)
  const [mile15SecInput, setMile15SecInput] = useState<string>(DEFAULT_PRESET.mile15Sec)

  const formulaPreviewMaxHr = useMemo(() => {
    const parsedAge = Number(ageInput.trim())
    if (!Number.isFinite(parsedAge) || parsedAge < MIN_AGE || parsedAge > MAX_AGE) {
      return null
    }
    return calculateFormulaMaxHr(parsedAge, formula)
  }, [ageInput, formula])

  const mile15Combined = useMemo(
    () => combineMinSecToMinutes(mile15MinInput, mile15SecInput),
    [mile15MinInput, mile15SecInput]
  )

  const result = useMemo(
    () =>
      calculateVo2Max({
        age: ageInput,
        sex,
        restingHr: restingHrInput,
        formula,
        customMaxHr: customMaxHrInput,
        cooperDistance: cooperDistanceInput,
        cooperUnit,
        mile15Time: mile15Combined.hasInput ? mile15Combined.minutes : null,
      }),
    [
      ageInput,
      sex,
      restingHrInput,
      formula,
      customMaxHrInput,
      cooperDistanceInput,
      cooperUnit,
      mile15Combined,
    ]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        presetNames: {
          recreational_runner: 'Recreational Runner (30M)',
          endurance_athlete: 'Endurance Athlete (26F)',
          fitness_starter: 'HR-Only Baseline (42M)',
          active_senior: 'Active Senior (58F)',
        } as Record<Vo2MaxPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        basicInfoTitle: 'Physiological Inputs',
        sexLabel: 'Sex',
        male: 'Male',
        female: 'Female',
        ageLabel: 'Age',
        yearsUnit: 'yrs',
        ageHint: `${MIN_AGE}–${MAX_AGE} years`,
        restingHrLabel: 'Resting Heart Rate (RHR)',
        bpmUnit: 'bpm',
        restingHrHint: `Measured upon waking (${MIN_RESTING_HR}–${MAX_RESTING_HR} bpm)`,
        maxHrFormulaLabel: 'Max HR Estimation Formula',
        formulaTanaka: 'Tanaka (208 − 0.7 × Age)',
        formulaFox: 'Fox (220 − Age)',
        estimatedMaxHr: (bpm: number) => `Estimated HRmax: ${bpm} bpm`,
        customMaxHrLabel: 'Measured Max Heart Rate (Optional)',
        customMaxHrPlaceholder: formulaPreviewMaxHr
          ? `Leave blank to use ${formulaPreviewMaxHr.rounded} bpm`
          : 'Optional measured HRmax',
        customMaxHrHint: `Overrides formula if known (${MIN_MANUAL_MAX_HR}–${MAX_MANUAL_MAX_HR} bpm)`,
        fieldTestsTitle: 'Optional Cross-Estimation Field Tests',
        fieldTestsSubtitle:
          'Add either or both running test results to cross-check the heart-rate ratio estimate.',
        cooperLabel: 'Cooper 12-Minute Run Distance',
        cooperPlaceholder: cooperUnit === 'm' ? 'e.g. 2600' : cooperUnit === 'km' ? 'e.g. 2.6' : 'e.g. 1.62',
        cooperHint: `${MIN_COOPER_DISTANCE_M}–${MAX_COOPER_DISTANCE_M} m (or equivalent in km / mi)`,
        unitLabels: { m: 'm', km: 'km', mi: 'mi' } as Record<CooperDistanceUnit, string>,
        mile15Label: '1.5-Mile (2.41 km) Run Time',
        minUnit: 'min',
        secUnit: 'sec',
        mile15Hint: `Total time ${MIN_MILE15_MINUTES}–${MAX_MILE15_MINUTES} min`,
        clearOptional: 'Clear Field Tests',
        primaryTitle: 'Estimated VO2 Max',
        hrRatioPrimaryBadge: 'Heart Rate Ratio Method',
        crossAvgBadge: (n: number) => `Cross-Estimate Avg (${n} methods)`,
        unitVo2: 'mL/(kg·min)',
        metLabel: 'Max Metabolic Equivalent',
        metUnit: 'METs',
        maxHrUsedLabel: 'Max HR Used',
        hrrLabel: 'Heart Rate Reserve',
        sourceManual: 'Measured',
        sourceFormula: 'Estimated',
        spreadLabel: 'Method Spread',
        fitnessScaleTitle: (sexText: string, group: string) =>
          `Fitness Tier Scale (${sexText}, Age ${group})`,
        crossCompareTitle: 'Method-by-Method Breakdown',
        methodHrName: 'Heart Rate Ratio (Uth et al.)',
        methodHrFormula: '15.3 × (HRmax / HRrest)',
        methodCooperName: 'Cooper 12-Minute Run',
        methodCooperFormula: '(Distance_m − 504.9) / 44.73',
        methodMile15Name: '1.5-Mile Run Test',
        methodMile15Formula: '3.5 + 483 / Time_min',
        deltaVsHr: (delta: number) =>
          delta === 0
            ? 'Matches HR-ratio'
            : `${delta > 0 ? '+' : ''}${delta} vs HR-ratio`,
        notProvided: 'Not entered',
        notProvidedHint: 'Enter field test data on the left to enable cross-estimation.',
        normTableTitle: (sexText: string) =>
          `VO2 Max Fitness Reference Table (${sexText}, mL/kg/min)`,
        ageGroupCol: 'Age Group',
        levelLabels: {
          very_poor: 'Very Poor',
          poor: 'Poor',
          fair: 'Fair',
          good: 'Good',
          excellent: 'Excellent',
          superior: 'Superior',
        } as Record<Vo2MaxFitnessLevel, string>,
        relatedTitle: 'Related Endurance & Training Tools',
        hrZoneLinkTitle: 'Heart Rate Zone Calculator',
        hrZoneLinkDesc: 'Turn your resting and max HR into 5 Karvonen aerobic & VO2 max training zones.',
        paceLinkTitle: 'Running Pace Calculator',
        paceLinkDesc: 'Convert target pace, speed, and split times for 5K/10K/Marathon training.',
        disclaimerTitle: 'Formulas & Disclaimer (For Reference Only)',
        disclaimerParagraphs: [
          'The heart-rate ratio equation (15.3 × HRmax / HRrest) provides a convenient non-exercise estimate of cardiorespiratory fitness, while the Cooper 12-minute run and 1.5-mile run formulas estimate VO2 Max from sustained aerobic running performance.',
          'Indirect estimates can vary by 5%–15% due to running economy, temperature, altitude, hydration, fatigue, caffeine, or beta-blocker medications. Laboratory cardiopulmonary exercise testing (CPET) with gas analysis remains the gold standard.',
          'For educational and fitness tracking reference only—not medical advice or clinical diagnosis. Stop maximal running tests immediately if you experience chest pain, dizziness, or unusual shortness of breath.',
        ],
        errors: {
          invalid_sex: 'Please select a valid biological sex.',
          invalid_max_hr_formula: 'Please select a valid max heart rate formula.',
          invalid_age: `Age must be between ${MIN_AGE} and ${MAX_AGE} years.`,
          invalid_resting_hr: `Resting heart rate must be between ${MIN_RESTING_HR} and ${MAX_RESTING_HR} bpm.`,
          invalid_max_hr: `Measured max heart rate must be between ${MIN_MANUAL_MAX_HR} and ${MAX_MANUAL_MAX_HR} bpm.`,
          resting_hr_gte_max_hr: 'Resting heart rate must be lower than max heart rate.',
          invalid_cooper_unit: 'Please select a valid Cooper distance unit.',
          invalid_cooper_distance: `Cooper 12-minute distance must equal ${MIN_COOPER_DISTANCE_M}–${MAX_COOPER_DISTANCE_M} m.`,
          invalid_mile15_time: `1.5-mile run time must be between ${MIN_MILE15_MINUTES}:00 and ${MAX_MILE15_MINUTES}:00 (seconds 0–59).`,
        } as Record<Vo2MaxErrorCode, string>,
        reportTitle: 'VO2 Max Estimation Report',
        reportProfile: 'Profile',
        reportHr: 'Heart Rate Params',
        reportHrRatio: 'HR Ratio VO2 Max',
        reportCooper: 'Cooper 12-Min VO2 Max',
        reportMile15: '1.5-Mile VO2 Max',
        reportCombined: 'Cross-Method Average',
        reportNote: 'Note: Indirect estimation for fitness reference only, not medical diagnosis.',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'クイックプリセット',
        presetNames: {
          recreational_runner: '市民ランナー (30歳男性)',
          endurance_athlete: '持久系アスリート (26歳女性)',
          fitness_starter: '心拍比のみ (42歳男性)',
          active_senior: 'アクティブシニア (58歳女性)',
        } as Record<Vo2MaxPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        basicInfoTitle: '基本生理指標',
        sexLabel: '性別',
        male: '男性',
        female: '女性',
        ageLabel: '年齢',
        yearsUnit: '歳',
        ageHint: `${MIN_AGE}〜${MAX_AGE} 歳`,
        restingHrLabel: '安静時心拍数 (RHR)',
        bpmUnit: 'bpm',
        restingHrHint: `起床時の測定値（${MIN_RESTING_HR}〜${MAX_RESTING_HR} bpm）`,
        maxHrFormulaLabel: '最大心拍数の推定式',
        formulaTanaka: 'Tanaka 式 (208 − 0.7 × 年齢)',
        formulaFox: 'Fox 式 (220 − 年齢)',
        estimatedMaxHr: (bpm: number) => `推定最大心拍数: ${bpm} bpm`,
        customMaxHrLabel: '実測の最大心拍数（任意）',
        customMaxHrPlaceholder: formulaPreviewMaxHr
          ? `空欄時は ${formulaPreviewMaxHr.rounded} bpm を使用`
          : '実測値がある場合のみ入力',
        customMaxHrHint: `入力すると推定式を上書きします（${MIN_MANUAL_MAX_HR}〜${MAX_MANUAL_MAX_HR} bpm）`,
        fieldTestsTitle: '任意のフィールドテスト交差推定',
        fieldTestsSubtitle:
          'クーパー12分間走または1.5マイル走の結果を入力すると、心拍比法と比較・平均できます。',
        cooperLabel: 'クーパー12分間走の距離',
        cooperPlaceholder: cooperUnit === 'm' ? '例: 2600' : cooperUnit === 'km' ? '例: 2.6' : '例: 1.62',
        cooperHint: `${MIN_COOPER_DISTANCE_M}〜${MAX_COOPER_DISTANCE_M} m（km / mi 換算対応）`,
        unitLabels: { m: 'm', km: 'km', mi: 'mi' } as Record<CooperDistanceUnit, string>,
        mile15Label: '1.5マイル（2.41 km）走タイム',
        minUnit: '分',
        secUnit: '秒',
        mile15Hint: `合計 ${MIN_MILE15_MINUTES}〜${MAX_MILE15_MINUTES} 分`,
        clearOptional: 'テスト入力をクリア',
        primaryTitle: '推定 VO2 Max（最大酸素摂取量）',
        hrRatioPrimaryBadge: '心拍比法',
        crossAvgBadge: (n: number) => `交差推定平均（${n}手法）`,
        unitVo2: 'mL/(kg·min)',
        metLabel: '最大代謝当量',
        metUnit: 'METs',
        maxHrUsedLabel: '使用最大心拍数',
        hrrLabel: '予備心拍数 (HRR)',
        sourceManual: '実測値',
        sourceFormula: '推定値',
        spreadLabel: '手法間の差',
        fitnessScaleTitle: (sexText: string, group: string) =>
          `体力レベル判定（${sexText}・${group}歳）`,
        crossCompareTitle: '各手法の推定結果比較',
        methodHrName: '心拍比法（Uthらの式）',
        methodHrFormula: '15.3 × (HRmax / HRrest)',
        methodCooperName: 'クーパー12分間走',
        methodCooperFormula: '(距離_m − 504.9) / 44.73',
        methodMile15Name: '1.5マイル走テスト',
        methodMile15Formula: '3.5 + 483 / タイム_分',
        deltaVsHr: (delta: number) =>
          delta === 0
            ? '心拍比法と一致'
            : `心拍比法比 ${delta > 0 ? '+' : ''}${delta}`,
        notProvided: '未入力',
        notProvidedHint: '左側の任意テストを入力すると交差推定が表示されます。',
        normTableTitle: (sexText: string) =>
          `年齢別 VO2 Max 体力基準表（${sexText}・mL/kg/min）`,
        ageGroupCol: '年齢層',
        levelLabels: {
          very_poor: '非常に低い',
          poor: '低い',
          fair: '標準',
          good: '良好',
          excellent: '優秀',
          superior: '最優秀',
        } as Record<Vo2MaxFitnessLevel, string>,
        relatedTitle: '関連ランニング・心拍ツール',
        hrZoneLinkTitle: '心拍数トレーニングゾーン計算機',
        hrZoneLinkDesc: '安静時・最大心拍数から Z1〜Z5 の心拍ゾーンを算出します。',
        paceLinkTitle: 'ランニングペース計算機',
        paceLinkDesc: '5K/10K/マラソンのペース・時速・ラップタイムを相互換算します。',
        disclaimerTitle: '算出式とご注意（参考用）',
        disclaimerParagraphs: [
          '心拍比法（15.3 × HRmax / HRrest）は運動負荷なしで簡便に心肺持久力を推定でき、クーパー12分間走および1.5マイル走の公式は有酸素走パフォーマンスから VO2 Max を推定します。',
          '間接推定値はランニングエコノミー、気温、標高、水分状態、疲労、カフェイン、降圧薬（β遮断薬）などの影響で 5%〜15% 前後変動する場合があります。正確な測定には呼気ガス分析を伴う心肺運動負荷試験（CPET）が必要です。',
          '本ツールは健康管理・トレーニングの参考用であり、医学的診断ではありません。最大負荷走で胸痛・めまい・異常な息切れを感じた場合は直ちに中止してください。',
        ],
        errors: {
          invalid_sex: '性別を正しく選択してください。',
          invalid_max_hr_formula: '最大心拍数の推定式が不正です。',
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
          invalid_resting_hr: `安静時心拍数は ${MIN_RESTING_HR}〜${MAX_RESTING_HR} bpm の範囲で入力してください。`,
          invalid_max_hr: `実測最大心拍数は ${MIN_MANUAL_MAX_HR}〜${MAX_MANUAL_MAX_HR} bpm の範囲で入力してください。`,
          resting_hr_gte_max_hr: '安静時心拍数は最大心拍数より小さい必要があります。',
          invalid_cooper_unit: 'クーパー走の距離単位が不正です。',
          invalid_cooper_distance: `クーパー12分間走の距離は ${MIN_COOPER_DISTANCE_M}〜${MAX_COOPER_DISTANCE_M} m 相当で入力してください。`,
          invalid_mile15_time: `1.5マイル走のタイムは ${MIN_MILE15_MINUTES}:00〜${MAX_MILE15_MINUTES}:00（秒は 0〜59）で入力してください。`,
        } as Record<Vo2MaxErrorCode, string>,
        reportTitle: 'VO2 Max 推定レポート',
        reportProfile: '基本情報',
        reportHr: '心拍数パラメータ',
        reportHrRatio: '心拍比法 VO2 Max',
        reportCooper: 'クーパー12分間走',
        reportMile15: '1.5マイル走テスト',
        reportCombined: '交差推定平均',
        reportNote: '※ 間接推定値であり参考用です。医学的診断には使用できません。',
      }
    }

    return {
      presetsTitle: '快捷预设',
      presetNames: {
        recreational_runner: '日常跑者 (30岁男)',
        endurance_athlete: '耐力进阶 (26岁女)',
        fitness_starter: '仅心率法基准 (42岁男)',
        active_senior: '活力中年 (58岁女)',
      } as Record<Vo2MaxPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      basicInfoTitle: '基础生理参数',
      sexLabel: '性别',
      male: '男性',
      female: '女性',
      ageLabel: '年龄',
      yearsUnit: '岁',
      ageHint: `${MIN_AGE}–${MAX_AGE} 岁`,
      restingHrLabel: '静息心率 (RHR)',
      bpmUnit: 'bpm',
      restingHrHint: `建议晨起清醒静卧时测量（${MIN_RESTING_HR}–${MAX_RESTING_HR} bpm）`,
      maxHrFormulaLabel: '最大心率估算公式',
      formulaTanaka: 'Tanaka (208 − 0.7 × 年龄)',
      formulaFox: 'Fox (220 − 年龄)',
      estimatedMaxHr: (bpm: number) => `公式估算最大心率：${bpm} bpm`,
      customMaxHrLabel: '实测最大心率（可选覆盖）',
      customMaxHrPlaceholder: formulaPreviewMaxHr
        ? `留空则采用公式值 ${formulaPreviewMaxHr.rounded} bpm`
        : '如有实测最大心率可填写',
      customMaxHrHint: `填写后优先采用实测值（${MIN_MANUAL_MAX_HR}–${MAX_MANUAL_MAX_HR} bpm）`,
      fieldTestsTitle: '可选跑步场地测试交叉估算',
      fieldTestsSubtitle:
        '选填 Cooper 12 分钟跑距离或 1.5 英里跑用时，与心率比法交叉印证并计算综合均值。',
      cooperLabel: 'Cooper 12 分钟跑距离',
      cooperPlaceholder: cooperUnit === 'm' ? '例如 2600' : cooperUnit === 'km' ? '例如 2.6' : '例如 1.62',
      cooperHint: `有效范围 ${MIN_COOPER_DISTANCE_M}–${MAX_COOPER_DISTANCE_M} 米（支持 m / km / mi 切换）`,
      unitLabels: { m: '米 (m)', km: '公里 (km)', mi: '英里 (mi)' } as Record<CooperDistanceUnit, string>,
      mile15Label: '1.5 英里（约 2.41 km）跑用时',
      minUnit: '分',
      secUnit: '秒',
      mile15Hint: `有效范围 ${MIN_MILE15_MINUTES}–${MAX_MILE15_MINUTES} 分钟`,
      clearOptional: '清空场地测试',
      primaryTitle: 'VO2 Max 估算结果',
      hrRatioPrimaryBadge: '心率比法主估算',
      crossAvgBadge: (n: number) => `${n} 法交叉均值`,
      unitVo2: 'mL/(kg·min)',
      metLabel: '最大代谢当量',
      metUnit: 'METs',
      maxHrUsedLabel: '采用最大心率',
      hrrLabel: '储备心率 (HRR)',
      sourceManual: '实测覆盖',
      sourceFormula: '公式估算',
      spreadLabel: '方法极差',
      fitnessScaleTitle: (sexText: string, group: string) =>
        `体能等级刻度（${sexText} · ${group} 岁）`,
      crossCompareTitle: '多公式交叉估算对比',
      methodHrName: '心率比法（Uth 等人公式）',
      methodHrFormula: '15.3 × (最大心率 / 静息心率)',
      methodCooperName: 'Cooper 12 分钟跑测试',
      methodCooperFormula: '(距离_米 − 504.9) / 44.73',
      methodMile15Name: '1.5 英里跑测试',
      methodMile15Formula: '3.5 + 483 / 用时_分钟',
      deltaVsHr: (delta: number) =>
        delta === 0
          ? '与心率比法一致'
          : `较心率比法 ${delta > 0 ? '+' : ''}${delta}`,
      notProvided: '未填写',
      notProvidedHint: '在左侧选填该场地测试数据即可开启交叉估算对比。',
      normTableTitle: (sexText: string) =>
        `按年龄与性别体能等级对照表（${sexText}，单位 mL/kg/min）`,
      ageGroupCol: '年龄段',
      levelLabels: {
        very_poor: '较差',
        poor: '偏低',
        fair: '一般',
        good: '良好',
        excellent: '优秀',
        superior: '卓越',
      } as Record<Vo2MaxFitnessLevel, string>,
      relatedTitle: '关联耐力与心率训练工具',
      hrZoneLinkTitle: '心率区间计算器',
      hrZoneLinkDesc: '结合静息与最大心率计算 Z1–Z5 卡沃南心率训练区间。',
      paceLinkTitle: '跑步配速计算器',
      paceLinkDesc: '在配速、时速与 5K/10K/半马/全马完赛时间之间实时换算。',
      disclaimerTitle: '公式说明与仅供参考声明',
      disclaimerParagraphs: [
        '心率比法（15.3 × HRmax / HRrest）无需剧烈运动即可快速估算最大摄氧量；Cooper 12 分钟跑与 1.5 英里跑公式则依据场地有氧跑表现反推心肺适能，三者交叉印证可减少单一公式偏差。',
        '间接估算受跑步经济性、环境温湿度、海拔、补水、睡眠疲劳、咖啡因及心率药物（如 β 受体阻滞剂）影响，通常存在约 5%–15% 误差。实验室气体代谢分析（CPET）才是金标准。',
        '本工具仅作个人运动与体能趋势参考，不构成医疗诊断或运动处方。进行极限跑测试前请评估自身健康状况，若出现胸闷、头晕或异常呼吸困难请立即停止。',
      ],
      errors: {
        invalid_sex: '请选择有效的生理性别。',
        invalid_max_hr_formula: '请选择有效的最大心率估算公式。',
        invalid_age: `年龄需在 ${MIN_AGE}–${MAX_AGE} 岁之间。`,
        invalid_resting_hr: `静息心率需在 ${MIN_RESTING_HR}–${MAX_RESTING_HR} bpm 之间。`,
        invalid_max_hr: `实测最大心率需在 ${MIN_MANUAL_MAX_HR}–${MAX_MANUAL_MAX_HR} bpm 之间。`,
        resting_hr_gte_max_hr: '静息心率必须低于最大心率。',
        invalid_cooper_unit: '请选择有效的距离单位。',
        invalid_cooper_distance: `Cooper 12 分钟跑距离需相当于 ${MIN_COOPER_DISTANCE_M}–${MAX_COOPER_DISTANCE_M} 米。`,
        invalid_mile15_time: `1.5 英里跑总用时需在 ${MIN_MILE15_MINUTES}:00–${MAX_MILE15_MINUTES}:00 之间（秒数 0–59）。`,
      } as Record<Vo2MaxErrorCode, string>,
      reportTitle: 'VO2 Max 最大摄氧量估算报告',
      reportProfile: '基础信息',
      reportHr: '心率参数',
      reportHrRatio: '心率比法 VO2 Max',
      reportCooper: 'Cooper 12 分钟跑',
      reportMile15: '1.5 英里跑',
      reportCombined: '交叉估算均值',
      reportNote: '注：本结果仅为间接体能参考，不可替代临床心肺功能检测或医疗诊断。',
    }
  }, [language, formulaPreviewMaxHr, cooperUnit])

  const sexLabel = sex === 'male' ? ui.male : ui.female

  const applyPreset = (preset: Vo2MaxPreset) => {
    setSex(preset.sex)
    setAgeInput(preset.age)
    setRestingHrInput(preset.restingHr)
    setFormula(preset.formula)
    setCustomMaxHrInput(preset.customMaxHr)
    setCooperUnit(preset.cooperUnit)
    setCooperDistanceInput(preset.cooperDistance)
    setMile15MinInput(preset.mile15Min)
    setMile15SecInput(preset.mile15Sec)
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClearFieldTests = () => {
    setCooperDistanceInput('')
    setMile15MinInput('')
    setMile15SecInput('')
  }

  const handleCooperUnitChange = (nextUnit: CooperDistanceUnit) => {
    if (nextUnit === cooperUnit) return
    const raw = Number(cooperDistanceInput.trim())
    if (cooperDistanceInput.trim() && Number.isFinite(raw) && raw > 0) {
      const meters = convertCooperDistanceToMeters(raw, cooperUnit)
      const converted = convertMetersToCooperUnit(meters, nextUnit)
      setCooperDistanceInput(String(converted))
    }
    setCooperUnit(nextUnit)
  }

  const reportText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const lines = [
      ui.reportTitle,
      '--------------------------------',
      `${ui.reportProfile}: ${sexLabel}, ${d.age} ${ui.yearsUnit} (${d.ageGroup})`,
      `${ui.reportHr}: RHR ${d.restingHr} bpm | HRmax ${d.maxHr} bpm (${d.maxHrSource === 'manual' ? ui.sourceManual : ui.sourceFormula}) | HRR ${d.heartRateReserve} bpm`,
      `${ui.reportHrRatio}: ${d.hrRatio.vo2Max} ${ui.unitVo2} (${d.hrRatio.metMax} ${ui.metUnit}) · ${ui.levelLabels[d.hrRatio.level]}`,
    ]
    if (d.cooper) {
      lines.push(
        `${ui.reportCooper} (${d.cooper.distanceMeters} m): ${d.cooper.vo2Max} ${ui.unitVo2} (${ui.deltaVsHr(d.cooper.deltaFromHrRatio)}) · ${ui.levelLabels[d.cooper.level]}`
      )
    }
    if (d.mile15) {
      lines.push(
        `${ui.reportMile15} (${d.mile15.formattedTime}): ${d.mile15.vo2Max} ${ui.unitVo2} (${ui.deltaVsHr(d.mile15.deltaFromHrRatio)}) · ${ui.levelLabels[d.mile15.level]}`
      )
    }
    if (d.methodCount > 1) {
      lines.push(
        `${ui.reportCombined} (${d.methodCount}): ${d.combinedVo2Max} ${ui.unitVo2} (${d.combinedMetMax} ${ui.metUnit}) · ${ui.levelLabels[d.combinedLevel]}`
      )
    }
    lines.push('', ui.reportNote)
    return lines.join('\n')
  }, [result, ui, sexLabel])

  const gaugeScale = useMemo(() => {
    if (!result.ok) return null
    const row = result.data.normRow
    const minVal = Math.max(10, Math.floor(row.poorMin - 8))
    const maxVal = Math.ceil(row.superiorMin + 12)
    const span = maxVal - minVal
    const boundaries = [
      minVal,
      row.poorMin,
      row.fairMin,
      row.goodMin,
      row.excellentMin,
      row.superiorMin,
      maxVal,
    ]
    const segments = FITNESS_LEVEL_ORDER.map((lvl, idx) => {
      const start = boundaries[idx]
      const end = boundaries[idx + 1]
      return {
        level: lvl,
        widthPct: ((end - start) / span) * 100,
        start,
        end,
      }
    })
    const activeVo2 =
      result.data.methodCount > 1
        ? result.data.combinedVo2Max
        : result.data.hrRatio.vo2Max
    const markerPct = clamp(((activeVo2 - minVal) / span) * 100, 1.5, 98.5)
    return { minVal, maxVal, segments, markerPct, activeVo2 }
  }, [result])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Toolbar: Presets + Reset + Copy */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {VO2_MAX_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="btn-secondary btn-sm"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-6">
            {/* Core Heart Rate & Demographic Inputs */}
            <div className="card p-5 space-y-5">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold">{ui.basicInfoTitle}</h2>
              </div>

              {/* Sex Toggle */}
              <div>
                <span className="label">{ui.sexLabel}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map(option => {
                    const active = sex === option
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSex(option)}
                        aria-pressed={active}
                        className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        {option === 'male' ? ui.male : ui.female}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Age & Resting HR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vo2-age" className="label">
                    {ui.ageLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="vo2-age"
                      type="number"
                      min={MIN_AGE}
                      max={MAX_AGE}
                      step="1"
                      value={ageInput}
                      onChange={e => setAgeInput(e.target.value)}
                      className="input-field pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.yearsUnit}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.ageHint}
                  </p>
                </div>

                <div>
                  <label htmlFor="vo2-rhr" className="label">
                    {ui.restingHrLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="vo2-rhr"
                      type="number"
                      min={MIN_RESTING_HR}
                      max={MAX_RESTING_HR}
                      step="1"
                      value={restingHrInput}
                      onChange={e => setRestingHrInput(e.target.value)}
                      className="input-field pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.bpmUnit}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.restingHrHint}
                  </p>
                </div>
              </div>

              {/* Max HR Formula */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="label mb-0">{ui.maxHrFormulaLabel}</span>
                  {formulaPreviewMaxHr && (
                    <span className="text-xs font-medium text-brand-600 dark:text-brand-400">
                      {ui.estimatedMaxHr(formulaPreviewMaxHr.rounded)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'tanaka', label: ui.formulaTanaka },
                      { id: 'fox', label: ui.formulaFox },
                    ] as const
                  ).map(item => {
                    const active = formula === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFormula(item.id)}
                        aria-pressed={active}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        {item.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Optional Manual Max HR */}
              <div>
                <label htmlFor="vo2-max-hr" className="label">
                  {ui.customMaxHrLabel}
                </label>
                <div className="relative">
                  <input
                    id="vo2-max-hr"
                    type="number"
                    min={MIN_MANUAL_MAX_HR}
                    max={MAX_MANUAL_MAX_HR}
                    step="1"
                    value={customMaxHrInput}
                    onChange={e => setCustomMaxHrInput(e.target.value)}
                    placeholder={ui.customMaxHrPlaceholder}
                    className="input-field pr-12"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {ui.bpmUnit}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.customMaxHrHint}
                </p>
              </div>
            </div>

            {/* Optional Field Tests */}
            <div className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Timer className="w-5 h-5 text-brand-500" />
                    <h2 className="text-base font-semibold">{ui.fieldTestsTitle}</h2>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.fieldTestsSubtitle}
                  </p>
                </div>
                {(cooperDistanceInput || mile15MinInput || mile15SecInput) && (
                  <button
                    type="button"
                    onClick={handleClearFieldTests}
                    className="btn-ghost btn-sm flex-shrink-0"
                  >
                    {ui.clearOptional}
                  </button>
                )}
              </div>

              {/* Cooper 12-Min Run */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="vo2-cooper" className="label mb-0">
                    {ui.cooperLabel}
                  </label>
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
                    {(['m', 'km', 'mi'] as const).map(unit => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => handleCooperUnitChange(unit)}
                        className={`px-2 py-0.5 text-xs font-medium transition-colors ${
                          cooperUnit === unit
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="vo2-cooper"
                    type="number"
                    min="0"
                    step="any"
                    value={cooperDistanceInput}
                    onChange={e => setCooperDistanceInput(e.target.value)}
                    placeholder={ui.cooperPlaceholder}
                    className="input-field pr-16"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    {ui.unitLabels[cooperUnit]}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.cooperHint}
                </p>
              </div>

              {/* 1.5-Mile Run */}
              <div>
                <span className="label">{ui.mile15Label}</span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      aria-label={`${ui.mile15Label} (${ui.minUnit})`}
                      type="number"
                      min="0"
                      max="60"
                      step="1"
                      value={mile15MinInput}
                      onChange={e => setMile15MinInput(e.target.value)}
                      placeholder="11"
                      className="input-field pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.minUnit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      aria-label={`${ui.mile15Label} (${ui.secUnit})`}
                      type="number"
                      min="0"
                      max="59"
                      step="1"
                      value={mile15SecInput}
                      onChange={e => setMile15SecInput(e.target.value)}
                      placeholder="30"
                      className="input-field pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.secUnit}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.mile15Hint}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Results & Reference */}
          <div className="lg:col-span-7 space-y-6">
            {result.ok === false ? (
              <div className="card p-5 border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20">
                <div className="flex items-start gap-3 text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="text-sm font-medium">{ui.errors[result.error]}</div>
                </div>
              </div>
            ) : (
              <>
                {/* Hero Result Card */}
                {(() => {
                  const d = result.data
                  const activeLevel =
                    d.methodCount > 1 ? d.combinedLevel : d.hrRatio.level
                  const activeVo2 =
                    d.methodCount > 1 ? d.combinedVo2Max : d.hrRatio.vo2Max
                  const activeMet =
                    d.methodCount > 1 ? d.combinedMetMax : d.hrRatio.metMax
                  const style = LEVEL_STYLES[activeLevel]

                  return (
                    <div className="card p-5 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Gauge className="w-5 h-5 text-brand-500" />
                            <h2 className="text-base font-semibold">
                              {ui.primaryTitle}
                            </h2>
                            <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                              {d.methodCount > 1
                                ? ui.crossAvgBadge(d.methodCount)
                                : ui.hrRatioPrimaryBadge}
                            </span>
                          </div>
                          <div className="mt-3 flex items-baseline gap-2.5">
                            <span className="text-4xl font-bold tracking-tight">
                              {activeVo2}
                            </span>
                            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                              {ui.unitVo2}
                            </span>
                          </div>
                        </div>

                        <div
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-semibold ${style.badge}`}
                        >
                          <Trophy className="w-4 h-4" />
                          <span>{ui.levelLabels[activeLevel]}</span>
                        </div>
                      </div>

                      {/* Key Metric Pills */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/70 dark:bg-gray-900/50">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.metLabel}
                          </div>
                          <div className="mt-1 text-lg font-semibold">
                            {activeMet}{' '}
                            <span className="text-xs font-normal text-gray-500">
                              {ui.metUnit}
                            </span>
                          </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/70 dark:bg-gray-900/50">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.maxHrUsedLabel}
                          </div>
                          <div className="mt-1 text-lg font-semibold">
                            {d.maxHr}{' '}
                            <span className="text-xs font-normal text-gray-500">
                              {ui.bpmUnit}
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {d.maxHrSource === 'manual'
                              ? ui.sourceManual
                              : ui.sourceFormula}
                          </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/70 dark:bg-gray-900/50">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.hrrLabel}
                          </div>
                          <div className="mt-1 text-lg font-semibold">
                            {d.heartRateReserve}{' '}
                            <span className="text-xs font-normal text-gray-500">
                              {ui.bpmUnit}
                            </span>
                          </div>
                        </div>

                        <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/70 dark:bg-gray-900/50">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.spreadLabel}
                          </div>
                          <div className="mt-1 text-lg font-semibold">
                            {d.methodCount > 1 ? `±${(d.spreadVo2Max / 2).toFixed(1)}` : '—'}
                          </div>
                        </div>
                      </div>

                      {/* Segmented Tier Gauge */}
                      {gaugeScale && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                            <span>{ui.fitnessScaleTitle(sexLabel, d.ageGroup)}</span>
                            <span className="font-mono font-medium text-gray-700 dark:text-gray-300">
                              {gaugeScale.activeVo2} {ui.unitVo2}
                            </span>
                          </div>
                          <div className="relative pt-3 pb-1">
                            <div
                              className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                              style={{ left: `${gaugeScale.markerPct}%` }}
                            >
                              <span className="w-2.5 h-2.5 rounded-full bg-gray-900 dark:bg-white ring-2 ring-white dark:ring-gray-900 shadow" />
                            </div>
                            <div className="h-3 w-full rounded-full overflow-hidden flex bg-gray-200 dark:bg-gray-800">
                              {gaugeScale.segments.map(seg => (
                                <div
                                  key={seg.level}
                                  className={`${LEVEL_STYLES[seg.level].bar} h-full border-r border-white/40 dark:border-gray-950/40 last:border-r-0`}
                                  style={{ width: `${seg.widthPct}%` }}
                                  title={`${ui.levelLabels[seg.level]}: ${seg.start.toFixed(1)}–${seg.end.toFixed(1)}`}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
                            {FITNESS_LEVEL_ORDER.map(lvl => (
                              <span key={lvl} className="inline-flex items-center gap-1">
                                <span
                                  className={`w-2 h-2 rounded-full ${LEVEL_STYLES[lvl].bar}`}
                                />
                                <span>{ui.levelLabels[lvl]}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}

                {/* Method-by-Method Breakdown */}
                <div className="card p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-brand-500" />
                    <h2 className="text-base font-semibold">{ui.crossCompareTitle}</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* HR Ratio */}
                    <div
                      className={`rounded-xl border p-4 space-y-2 ${LEVEL_STYLES[result.data.hrRatio.level].softBg} border-gray-200 dark:border-gray-800`}
                    >
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        {ui.methodHrName}
                      </div>
                      <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ui.methodHrFormula}
                      </div>
                      <div className="pt-1 flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold">
                          {result.data.hrRatio.vo2Max}
                        </span>
                        <span className="text-xs text-gray-500">{ui.unitVo2}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className={`badge border ${LEVEL_STYLES[result.data.hrRatio.level].badge}`}
                        >
                          {ui.levelLabels[result.data.hrRatio.level]}
                        </span>
                        <span className="text-[11px] text-gray-500">
                          {result.data.hrRatio.metMax} {ui.metUnit}
                        </span>
                      </div>
                    </div>

                    {/* Cooper 12-min */}
                    <div
                      className={`rounded-xl border p-4 space-y-2 ${
                        result.data.cooper
                          ? LEVEL_STYLES[result.data.cooper.level].softBg
                          : 'bg-gray-50/60 dark:bg-gray-900/40'
                      } border-gray-200 dark:border-gray-800`}
                    >
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        {ui.methodCooperName}
                      </div>
                      <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ui.methodCooperFormula}
                      </div>
                      {result.data.cooper ? (
                        <>
                          <div className="pt-1 flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold">
                              {result.data.cooper.vo2Max}
                            </span>
                            <span className="text-xs text-gray-500">{ui.unitVo2}</span>
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {result.data.cooper.distanceMeters} m ({result.data.cooper.distanceKm} km) ·{' '}
                            {ui.deltaVsHr(result.data.cooper.deltaFromHrRatio)}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`badge border ${LEVEL_STYLES[result.data.cooper.level].badge}`}
                            >
                              {ui.levelLabels[result.data.cooper.level]}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {result.data.cooper.metMax} {ui.metUnit}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="pt-2 space-y-1">
                          <div className="text-sm font-medium text-gray-400">
                            {ui.notProvided}
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.notProvidedHint}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* 1.5-Mile Run */}
                    <div
                      className={`rounded-xl border p-4 space-y-2 ${
                        result.data.mile15
                          ? LEVEL_STYLES[result.data.mile15.level].softBg
                          : 'bg-gray-50/60 dark:bg-gray-900/40'
                      } border-gray-200 dark:border-gray-800`}
                    >
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                        {ui.methodMile15Name}
                      </div>
                      <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ui.methodMile15Formula}
                      </div>
                      {result.data.mile15 ? (
                        <>
                          <div className="pt-1 flex items-baseline gap-1.5">
                            <span className="text-2xl font-bold">
                              {result.data.mile15.vo2Max}
                            </span>
                            <span className="text-xs text-gray-500">{ui.unitVo2}</span>
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {result.data.mile15.formattedTime} ·{' '}
                            {ui.deltaVsHr(result.data.mile15.deltaFromHrRatio)}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`badge border ${LEVEL_STYLES[result.data.mile15.level].badge}`}
                            >
                              {ui.levelLabels[result.data.mile15.level]}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {result.data.mile15.metMax} {ui.metUnit}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="pt-2 space-y-1">
                          <div className="text-sm font-medium text-gray-400">
                            {ui.notProvided}
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.notProvidedHint}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Age & Sex Norm Reference Table */}
                <div className="card p-5 space-y-3">
                  <h2 className="text-base font-semibold">
                    {ui.normTableTitle(sexLabel)}
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 text-left font-medium">
                            {ui.ageGroupCol}
                          </th>
                          {FITNESS_LEVEL_ORDER.map(lvl => (
                            <th key={lvl} className="py-2 px-2 text-center font-medium">
                              {ui.levelLabels[lvl]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                        {result.data.normTable.map(row => {
                          const isCurrentRow = row.ageGroup === result.data.ageGroup
                          const activeLevel =
                            result.data.methodCount > 1
                              ? result.data.combinedLevel
                              : result.data.hrRatio.level
                          const cells: Record<Vo2MaxFitnessLevel, string> = {
                            very_poor: `< ${row.poorMin.toFixed(1)}`,
                            poor: `${row.poorMin.toFixed(1)}–${(row.fairMin - 0.1).toFixed(1)}`,
                            fair: `${row.fairMin.toFixed(1)}–${(row.goodMin - 0.1).toFixed(1)}`,
                            good: `${row.goodMin.toFixed(1)}–${(row.excellentMin - 0.1).toFixed(1)}`,
                            excellent: `${row.excellentMin.toFixed(1)}–${(row.superiorMin - 0.1).toFixed(1)}`,
                            superior: `≥ ${row.superiorMin.toFixed(1)}`,
                          }
                          return (
                            <tr
                              key={row.ageGroup}
                              className={
                                isCurrentRow
                                  ? 'bg-brand-50/70 dark:bg-brand-950/25 font-semibold'
                                  : ''
                              }
                            >
                              <td className="py-2 pr-3 whitespace-nowrap text-gray-800 dark:text-gray-200">
                                {row.ageGroup}
                              </td>
                              {FITNESS_LEVEL_ORDER.map(lvl => {
                                const highlightCell = isCurrentRow && lvl === activeLevel
                                return (
                                  <td
                                    key={lvl}
                                    className={`py-2 px-2 text-center whitespace-nowrap font-mono ${
                                      highlightCell
                                        ? `rounded ring-1 ${LEVEL_STYLES[lvl].ring} ${LEVEL_STYLES[lvl].softBg} ${LEVEL_STYLES[lvl].text}`
                                        : 'text-gray-600 dark:text-gray-400'
                                    }`}
                                  >
                                    {cells[lvl]}
                                  </td>
                                )
                              })}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Related Tools */}
            <div className="card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                {ui.relatedTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  to="/misc/heart-rate-zone-calculator"
                  className="group rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 hover:border-brand-400 dark:hover:border-brand-600 transition-colors flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {ui.hrZoneLinkTitle}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.hrZoneLinkDesc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 flex-shrink-0 mt-0.5" />
                </Link>
                <Link
                  to="/misc/running-pace-calculator"
                  className="group rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 hover:border-brand-400 dark:hover:border-brand-600 transition-colors flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium group-hover:text-brand-600 dark:group-hover:text-brand-400">
                      {ui.paceLinkTitle}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.paceLinkDesc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-brand-500 flex-shrink-0 mt-0.5" />
                </Link>
              </div>
            </div>

            {/* Formulas & Disclaimer */}
            <div className="card p-5 space-y-2.5 bg-gray-50/70 dark:bg-gray-900/50">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                <Info className="w-4 h-4 text-brand-500" />
                <span>{ui.disclaimerTitle}</span>
              </div>
              <div className="space-y-2 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                {ui.disclaimerParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
