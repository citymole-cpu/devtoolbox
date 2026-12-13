import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ALCOHOL_DELTAS,
  ASSUMED_HEARTBEAT_BPM,
  BMI_DELTAS,
  DEFAULT_INPUT,
  DIET_DELTAS,
  EXERCISE_DELTAS,
  LIFE_EXPECTANCY_PRESETS,
  MAX_AGE,
  MIN_AGE,
  SLEEP_DELTAS,
  SMOKING_DELTAS,
  STRESS_DELTAS,
  estimateLifeExpectancy,
  type AlcoholIntake,
  type BiologicalSex,
  type BmiCategory,
  type DietQuality,
  type ExerciseFrequency,
  type LifeExpectancyErrorCode,
  type LifeExpectancyPreset,
  type LifeExpectancyPresetId,
  type LifestyleFactorId,
  type SleepDuration,
  type SmokingStatus,
  type StressLevel,
} from '../../lib/lifeExpectancyEstimator'
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Clock,
  Heart,
  Hourglass,
  Info,
  RotateCcw,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react'

const AGE_QUICK_CHIPS = [20, 30, 40, 50, 65]

function formatNum(value: number, locale: string, maxDecimals = 1): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  })
}

function formatDelta(delta: number, locale: string, unit: string): string {
  if (delta === 0) return `0 ${unit}`
  const sign = delta > 0 ? '+' : '−'
  return `${sign}${formatNum(Math.abs(delta), locale, 1)} ${unit}`
}

export default function LifeExpectancyEstimator() {
  const { language } = useI18n()

  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_INPUT.age))
  const [sex, setSex] = useState<BiologicalSex>(DEFAULT_INPUT.sex)
  const [smoking, setSmoking] = useState<SmokingStatus>(DEFAULT_INPUT.smoking)
  const [exercise, setExercise] = useState<ExerciseFrequency>(DEFAULT_INPUT.exercise)
  const [alcohol, setAlcohol] = useState<AlcoholIntake>(DEFAULT_INPUT.alcohol)
  const [sleep, setSleep] = useState<SleepDuration>(DEFAULT_INPUT.sleep)
  const [bmi, setBmi] = useState<BmiCategory>(DEFAULT_INPUT.bmi)
  const [diet, setDiet] = useState<DietQuality>(DEFAULT_INPUT.diet)
  const [stress, setStress] = useState<StressLevel>(DEFAULT_INPUT.stress)

  const parsedAge = useMemo(() => {
    const trimmed = ageInput.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }, [ageInput])

  const result = useMemo(
    () =>
      estimateLifeExpectancy({
        age: parsedAge,
        sex,
        smoking,
        exercise,
        alcohol,
        sleep,
        bmi,
        diet,
        stress,
      }),
    [parsedAge, sex, smoking, exercise, alcohol, sleep, bmi, diet, stress]
  )

  const locale = language === 'en-US' ? 'en-US' : language === 'ja-JP' ? 'ja-JP' : 'zh-CN'

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        bannerTitle: 'Entertainment & Statistical Reference Only — Not a Medical Prediction',
        bannerBody:
          'This estimator uses a simplified additive years model based on general public-health statistics. Individual lifespan varies enormously due to genetics, environment, medical care, and chance. Never treat this as medical advice or a clinical forecast.',
        presetsTitle: 'Quick Presets',
        presetNames: {
          healthy_30: 'Healthy 30yo',
          desk_worker_35: 'Desk Worker 35yo',
          smoker_45: 'Heavy Smoker 45yo',
          active_senior_65: 'Active Senior 65yo',
        } as Record<LifeExpectancyPresetId, string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        inputTitle: 'Profile & Lifestyle Factors',
        ageLabel: 'Current Age',
        ageUnit: 'yrs',
        ageHint: `Enter an age between ${MIN_AGE} and ${MAX_AGE}.`,
        sexLabel: 'Sex (Baseline)',
        sexOptions: {
          female: 'Female (81.0 yrs base)',
          male: 'Male (76.0 yrs base)',
          other: 'Average / Other (78.5 yrs)',
        } as Record<BiologicalSex, string>,
        factorLabels: {
          smoking: 'Smoking Status',
          exercise: 'Exercise Frequency',
          alcohol: 'Alcohol Consumption',
          sleep: 'Nightly Sleep',
          bmi: 'BMI Range',
          diet: 'Diet Quality',
          stress: 'Chronic Stress',
        } as Record<LifestyleFactorId, string>,
        smokingOptions: {
          never: 'Never smoked',
          former: 'Former smoker',
          light: 'Light (<10/day)',
          heavy: 'Heavy (≥10/day)',
        } as Record<SmokingStatus, string>,
        exerciseOptions: {
          sedentary: 'Sedentary (rarely)',
          light: 'Light (1–2x/wk)',
          moderate: 'Moderate (3–4x/wk)',
          active: 'Active (5+x/wk)',
        } as Record<ExerciseFrequency, string>,
        alcoholOptions: {
          none: 'None / rare',
          moderate: 'Light–moderate',
          heavy: 'Frequent / heavy',
        } as Record<AlcoholIntake, string>,
        sleepOptions: {
          short: 'Short (<6 hrs)',
          optimal: 'Optimal (7–8 hrs)',
          long: 'Long (>9 hrs)',
        } as Record<SleepDuration, string>,
        bmiOptions: {
          underweight: 'Underweight (<18.5)',
          normal: 'Normal (18.5–24.9)',
          overweight: 'Overweight (25–29.9)',
          obese: 'Obese (≥30)',
        } as Record<BmiCategory, string>,
        dietOptions: {
          poor: 'Processed / low produce',
          balanced: 'Balanced daily diet',
          mediterranean: 'Whole-food / Mediterranean',
        } as Record<DietQuality, string>,
        stressOptions: {
          high: 'High chronic stress',
          moderate: 'Moderate / manageable',
          low: 'Low / well-supported',
        } as Record<StressLevel, string>,
        yearUnitShort: 'yr',
        yearUnitLong: 'years',
        kpiLifespanTitle: 'Estimated Lifespan',
        kpiLifespanSub: (base: string, delta: string) => `Base ${base} · Lifestyle ${delta}`,
        kpiRemainingTitle: 'Estimated Remaining Time',
        kpiRemainingSub: (months: string) => `Approx. ${months} months`,
        kpiDaysTitle: 'Remaining Days & Weekends',
        kpiDaysValue: (days: string) => `${days} days`,
        kpiWeekendsSub: (weekends: string) => `≈ ${weekends} weekends`,
        kpiPotentialTitle: 'Modifiable Habit Upside',
        kpiPotentialSub: 'Potential gain in this simplified model',
        kpiPotentialZero: 'Already at top tier for modifiable habits',
        survivalFloorNote:
          'Because your current age has reached or exceeded the raw additive baseline, a conditional survival buffer is shown instead of negative years.',
        progressTitle: 'Life Timeline Progress (Rough Estimate)',
        progressLived: (age: string, pct: string) => `Lived ${age} yrs (${pct}%)`,
        progressRemaining: (rem: string) => `${rem} yrs estimated remaining`,
        funTitle: 'Fun Time Conversions',
        funMonths: 'Remaining Months',
        funWeeks: 'Remaining Weeks',
        funWeekends: 'Remaining Weekends',
        funHours: 'Remaining Hours',
        funSummers: 'Remaining Summers',
        funHeartbeats: `Est. Heartbeats (~${ASSUMED_HEARTBEAT_BPM} bpm)`,
        breakdownTitle: 'Factor-by-Factor Model Breakdown',
        breakdownSubtitle: 'Additive years relative to statistical baseline (not additive probabilities in real life)',
        colFactor: 'Factor',
        colChoice: 'Selection',
        colImpact: 'Model Impact',
        colUpside: 'Potential Upside',
        noUpside: 'Optimal',
        disclaimerTitle: 'Model Limitations & Disclaimer',
        disclaimerItems: [
          'This tool applies a simplified additive heuristic (sex baseline + lifestyle deltas) inspired by broad public-health averages. Real life factors interact non-linearly and vary widely by country, genetics, socioeconomic context, and medical history.',
          'Time conversions assume 365.25 days/year, 12 months/year, 7 days/week, and ~70 heartbeats/minute solely as playful perspective on time.',
          'Strictly for entertainment and general wellness reflection — never use for medical, insurance, or financial decisions.',
        ],
        errors: {
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE}.`,
          invalid_sex: 'Invalid sex selection.',
          invalid_smoking: 'Invalid smoking status.',
          invalid_exercise: 'Invalid exercise frequency.',
          invalid_alcohol: 'Invalid alcohol consumption level.',
          invalid_sleep: 'Invalid sleep duration.',
          invalid_bmi: 'Invalid BMI category.',
          invalid_diet: 'Invalid diet quality.',
          invalid_stress: 'Invalid stress level.',
        } as Record<LifeExpectancyErrorCode, string>,
        reportTitle: 'Life Expectancy Rough Estimate Report (Entertainment Only)',
        reportAgeSex: 'Age & Baseline',
        reportLifespan: 'Estimated Lifespan',
        reportRemaining: 'Estimated Remaining',
        reportFun: 'Fun Conversions',
        reportFactors: 'Factor Breakdown',
        reportDisclaimer:
          'Disclaimer: Rough statistical model for entertainment and wellness reflection only; individual differences are huge and this is not a medical prediction.',
      }
    }

    if (language === 'ja-JP') {
      return {
        bannerTitle: '娯楽・統計参考用の概算モデルです（医学的予測ではありません）',
        bannerBody:
          '本ツールは公開されている一般的な公衆衛生統計の常識をもとにした簡易的な加減算モデルです。実際の寿命は遺伝・環境・医療・偶然などにより個人差が極めて大きく、医学的な予測や診断として利用しないでください。',
        presetsTitle: 'クイックプリセット',
        presetNames: {
          healthy_30: '健康的な30歳',
          desk_worker_35: 'デスクワーク35歳',
          smoker_45: 'ヘビースモーカー45歳',
          active_senior_65: '活動的な65歳',
        } as Record<LifeExpectancyPresetId, string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        inputTitle: '基本情報とライフスタイル要因',
        ageLabel: '現在の年齢',
        ageUnit: '歳',
        ageHint: `${MIN_AGE}〜${MAX_AGE} 歳の数値を入力してください。`,
        sexLabel: '性別（統計基準値）',
        sexOptions: {
          female: '女性（基準 81.0 歳）',
          male: '男性（基準 76.0 歳）',
          other: '平均 / その他（基準 78.5 歳）',
        } as Record<BiologicalSex, string>,
        factorLabels: {
          smoking: '喫煙状況',
          exercise: '運動頻度',
          alcohol: '飲酒習慣',
          sleep: '睡眠時間',
          bmi: 'BMI 区分',
          diet: '食事の質',
          stress: '慢性ストレス',
        } as Record<LifestyleFactorId, string>,
        smokingOptions: {
          never: '非喫煙（吸ったことがない）',
          former: '禁煙済み',
          light: '軽度（1日10本未満）',
          heavy: '重度（1日10本以上）',
        } as Record<SmokingStatus, string>,
        exerciseOptions: {
          sedentary: 'ほぼ運動しない',
          light: '軽い運動（週1〜2回）',
          moderate: '適度な運動（週3〜4回）',
          active: '活発な運動（週5回以上）',
        } as Record<ExerciseFrequency, string>,
        alcoholOptions: {
          none: '飲まない / まれ',
          moderate: '少量〜適量',
          heavy: '頻繁 / 多量飲酒',
        } as Record<AlcoholIntake, string>,
        sleepOptions: {
          short: '短時間（6時間未満）',
          optimal: '適正（7〜8時間）',
          long: '長時間（9時間超）',
        } as Record<SleepDuration, string>,
        bmiOptions: {
          underweight: '低体重（18.5未満）',
          normal: '標準（18.5〜24.9）',
          overweight: '過体重（25〜29.9）',
          obese: '肥満（30以上）',
        } as Record<BmiCategory, string>,
        dietOptions: {
          poor: '加工食品中心・野菜少なめ',
          balanced: 'バランスの良い食事',
          mediterranean: '地中海式・自然食中心',
        } as Record<DietQuality, string>,
        stressOptions: {
          high: '高い慢性ストレス',
          moderate: '中程度・管理可能',
          low: '低い・良好なサポート',
        } as Record<StressLevel, string>,
        yearUnitShort: '年',
        yearUnitLong: '年',
        kpiLifespanTitle: '概算予想寿命',
        kpiLifespanSub: (base: string, delta: string) => `基準 ${base} · 生活習慣 ${delta}`,
        kpiRemainingTitle: '概算残り年数',
        kpiRemainingSub: (months: string) => `約 ${months} か月`,
        kpiDaysTitle: '残り日数・週末数',
        kpiDaysValue: (days: string) => `${days} 日`,
        kpiWeekendsSub: (weekends: string) => `約 ${weekends} 回の週末`,
        kpiPotentialTitle: '習慣改善の伸びしろ',
        kpiPotentialSub: 'この簡易モデル上の最大改善余地',
        kpiPotentialZero: '改善可能な項目はすべて最良水準です',
        survivalFloorNote:
          '現在の年齢が単純加減算の基準値に達しているか超えているため、負の値ではなく条件付き余命バッファを表示しています。',
        progressTitle: '人生タイムライン概算進捗',
        progressLived: (age: string, pct: string) => `経過 ${age} 歳 (${pct}%)`,
        progressRemaining: (rem: string) => `残り約 ${rem} 年`,
        funTitle: 'おもしろ時間換算',
        funMonths: '残り月数',
        funWeeks: '残り週数',
        funWeekends: '残りの週末',
        funHours: '残り時間数',
        funSummers: '残りの夏',
        funHeartbeats: `推定心拍数（約${ASSUMED_HEARTBEAT_BPM}回/分）`,
        breakdownTitle: '要因別モデル内訳',
        breakdownSubtitle: '統計基準値に対する加減年数（現実には各要因が複雑に相互作用します）',
        colFactor: '要因',
        colChoice: '現在の選択',
        colImpact: 'モデル加減',
        colUpside: '改善余地',
        noUpside: '最良水準',
        disclaimerTitle: 'モデルの限界と免責事項',
        disclaimerItems: [
          '本ツールは一般的な公衆衛生統計の傾向を単純な加減算（性別基準値＋各生活習慣年数）で表現した参考モデルです。実際には遺伝、地域医療水準、社会環境などが複雑に関係し、個人差が極めて大きくなります。',
          '時間換算は 1年=365.25日、12か月、7日/週、平均心拍数70回/分として算出した娯楽・振り返り用の目安です。',
          '娯楽および健康意識の振り返り専用であり、医療・保険・資産計画の判断材料には絶対に使用しないでください。',
        ],
        errors: {
          invalid_age: `${MIN_AGE}〜${MAX_AGE} 歳の有効な年齢を入力してください。`,
          invalid_sex: '性別の選択が無効です。',
          invalid_smoking: '喫煙状況の選択が無効です。',
          invalid_exercise: '運動頻度の選択が無効です。',
          invalid_alcohol: '飲酒習慣の選択が無効です。',
          invalid_sleep: '睡眠時間の選択が無効です。',
          invalid_bmi: 'BMI 区分の選択が無効です。',
          invalid_diet: '食事の質の選択が無効です。',
          invalid_stress: 'ストレス水準の選択が無効です。',
        } as Record<LifeExpectancyErrorCode, string>,
        reportTitle: '予想寿命概算レポート（娯楽・参考用）',
        reportAgeSex: '年齢・基準値',
        reportLifespan: '概算予想寿命',
        reportRemaining: '概算残り年数',
        reportFun: '時間換算',
        reportFactors: '要因別内訳',
        reportDisclaimer:
          '注意：これは統計常識に基づく簡易概算モデルであり、個人差が極めて大きく、医学的予測ではありません（娯楽・参考用）。',
      }
    }

    return {
      bannerTitle: '粗略统计模型 · 个体差异极大 · 仅供娱乐参考 · 非医学预测',
      bannerBody:
        '本工具基于公开健康统计常识构建简单加减年数模型，未纳入遗传基因、家族病史、医疗条件及突发风险等关键因素。个体寿命差异极大，结果仅供趣味参考与生活习惯自省，切勿作为医学预测或诊断依据。',
      presetsTitle: '快捷预设',
      presetNames: {
        healthy_30: '自律 30 岁',
        desk_worker_35: '久坐上班族 35 岁',
        smoker_45: '重度吸烟 45 岁',
        active_senior_65: '活力长辈 65 岁',
      } as Record<LifeExpectancyPresetId, string>,
      reset: '重置',
      copyReport: '复制报告',
      inputTitle: '基础信息与生活方式因素',
      ageLabel: '当前年龄',
      ageUnit: '岁',
      ageHint: `请输入 ${MIN_AGE}–${MAX_AGE} 岁之间的数字。`,
      sexLabel: '生理性别（统计基准）',
      sexOptions: {
        female: '女性（基准 81.0 岁）',
        male: '男性（基准 76.0 岁）',
        other: '均值 / 其他（基准 78.5 岁）',
      } as Record<BiologicalSex, string>,
      factorLabels: {
        smoking: '吸烟情况',
        exercise: '运动频率',
        alcohol: '饮酒习惯',
        sleep: '每日睡眠',
        bmi: 'BMI 区间',
        diet: '饮食结构',
        stress: '长期压力',
      } as Record<LifestyleFactorId, string>,
      smokingOptions: {
        never: '从不吸烟',
        former: '已戒烟',
        light: '轻度吸烟（<10支/天）',
        heavy: '重度吸烟（≥10支/天）',
      } as Record<SmokingStatus, string>,
      exerciseOptions: {
        sedentary: '久坐少动（很少锻炼）',
        light: '轻度运动（每周 1–2 次）',
        moderate: '规律运动（每周 3–4 次）',
        active: '高频运动（每周 5 次以上）',
      } as Record<ExerciseFrequency, string>,
      alcoholOptions: {
        none: '不饮酒 / 极少',
        moderate: '少量至适度',
        heavy: '频繁 / 过量饮酒',
      } as Record<AlcoholIntake, string>,
      sleepOptions: {
        short: '睡眠不足（<6 小时）',
        optimal: '规律充足（7–8 小时）',
        long: '过长睡眠（>9 小时）',
      } as Record<SleepDuration, string>,
      bmiOptions: {
        underweight: '偏瘦（<18.5）',
        normal: '正常（18.5–24.9）',
        overweight: '超重（25.0–29.9）',
        obese: '肥胖（≥30.0）',
      } as Record<BmiCategory, string>,
      dietOptions: {
        poor: '高油盐 / 少蔬果',
        balanced: '日常均衡饮食',
        mediterranean: '全谷蔬果 / 地中海饮食',
      } as Record<DietQuality, string>,
      stressOptions: {
        high: '高压焦虑',
        moderate: '中等可控',
        low: '心态放松 / 支持良好',
      } as Record<StressLevel, string>,
      yearUnitShort: '年',
      yearUnitLong: '年',
      kpiLifespanTitle: '估算预期寿命',
      kpiLifespanSub: (base: string, delta: string) => `基准 ${base} · 生活方式 ${delta}`,
      kpiRemainingTitle: '估算剩余年数',
      kpiRemainingSub: (months: string) => `约合 ${months} 个月`,
      kpiDaysTitle: '剩余天数与周末数',
      kpiDaysValue: (days: string) => `${days} 天`,
      kpiWeekendsSub: (weekends: string) => `约 ${weekends} 个周末`,
      kpiPotentialTitle: '可改善习惯空间',
      kpiPotentialSub: '此简化模型下优化可控习惯的潜在增幅',
      kpiPotentialZero: '当前可控生活习惯已达模型最优档',
      survivalFloorNote:
        '由于您的当前年龄已达到或超过简单加减模型基准值，已自动启用高龄条件余寿缓冲值以避免出现负剩余年数。',
      progressTitle: '生命时间进度条（粗略趣味估算）',
      progressLived: (age: string, pct: string) => `已走过 ${age} 年（${pct}%）`,
      progressRemaining: (rem: string) => `预计剩余 ${rem} 年`,
      funTitle: '趣味时间换算',
      funMonths: '剩余月数',
      funWeeks: '剩余周数',
      funWeekends: '剩余周末数',
      funHours: '剩余小时数',
      funSummers: '剩余夏天 / 生日',
      funHeartbeats: `预计心跳次数（约 ${ASSUMED_HEARTBEAT_BPM} 次/分）`,
      breakdownTitle: '各生活方式因素加减明细',
      breakdownSubtitle: '基于公开统计常识的简化加减年数（现实中各因素存在复杂交互影响）',
      colFactor: '影响因素',
      colChoice: '当前选择',
      colImpact: '模型增减',
      colUpside: '改善空间',
      noUpside: '已最优',
      disclaimerTitle: '模型说明与重要免责声明',
      disclaimerItems: [
        '本估算器采用“性别统计基准 + 生活方式加减年数”的粗略启发式模型，仅反映宏观人群统计趋势；现实中遗传基因、体检筛查、医疗水平与个人体质差异极大，不能简单线性叠加。',
        '剩余天数按 1 年 = 365.25 天、每月 = 年 × 12、每周末按周数取整、心跳按约 70 次/分钟估算，仅用于直观感受时间珍贵。',
        '本工具仅供娱乐参考与健康生活方式自省，绝对不是医学预测、临床诊断或保险精算依据。',
      ],
      errors: {
        invalid_age: `请输入 ${MIN_AGE}–${MAX_AGE} 之间的有效年龄。`,
        invalid_sex: '性别选项无效。',
        invalid_smoking: '吸烟选项无效。',
        invalid_exercise: '运动频率选项无效。',
        invalid_alcohol: '饮酒习惯选项无效。',
        invalid_sleep: '睡眠时长选项无效。',
        invalid_bmi: 'BMI 区间选项无效。',
        invalid_diet: '饮食结构选项无效。',
        invalid_stress: '压力水平选项无效。',
      } as Record<LifeExpectancyErrorCode, string>,
      reportTitle: '预期寿命估算报告（粗略统计模型 · 仅供娱乐参考）',
      reportAgeSex: '当前年龄与基准',
      reportLifespan: '估算预期寿命',
      reportRemaining: '估算剩余年数',
      reportFun: '趣味时间换算',
      reportFactors: '因素加减明细',
      reportDisclaimer:
        '免责声明：本结果仅为基于公开统计常识的粗略模型估算，个体差异极大，仅供娱乐参考，绝非医学预测。',
    }
  }, [language])

  const applyPreset = (preset: LifeExpectancyPreset) => {
    setAgeInput(String(preset.input.age))
    setSex(preset.input.sex)
    setSmoking(preset.input.smoking)
    setExercise(preset.input.exercise)
    setAlcohol(preset.input.alcohol)
    setSleep(preset.input.sleep)
    setBmi(preset.input.bmi)
    setDiet(preset.input.diet)
    setStress(preset.input.stress)
  }

  const handleReset = () => {
    setAgeInput(String(DEFAULT_INPUT.age))
    setSex(DEFAULT_INPUT.sex)
    setSmoking(DEFAULT_INPUT.smoking)
    setExercise(DEFAULT_INPUT.exercise)
    setAlcohol(DEFAULT_INPUT.alcohol)
    setSleep(DEFAULT_INPUT.sleep)
    setBmi(DEFAULT_INPUT.bmi)
    setDiet(DEFAULT_INPUT.diet)
    setStress(DEFAULT_INPUT.stress)
  }

  const getChoiceLabel = (factorId: LifestyleFactorId, choice: string): string => {
    switch (factorId) {
      case 'smoking':
        return ui.smokingOptions[choice as SmokingStatus] ?? choice
      case 'exercise':
        return ui.exerciseOptions[choice as ExerciseFrequency] ?? choice
      case 'alcohol':
        return ui.alcoholOptions[choice as AlcoholIntake] ?? choice
      case 'sleep':
        return ui.sleepOptions[choice as SleepDuration] ?? choice
      case 'bmi':
        return ui.bmiOptions[choice as BmiCategory] ?? choice
      case 'diet':
        return ui.dietOptions[choice as DietQuality] ?? choice
      case 'stress':
        return ui.stressOptions[choice as StressLevel] ?? choice
    }
  }

  const reportText = useMemo(() => {
    if (!result.ok) return ''
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.reportAgeSex}: ${formatNum(result.age, locale, 1)} ${ui.ageUnit} / ${ui.sexOptions[result.sex]}`,
      `${ui.reportLifespan}: ${formatNum(result.estimatedLifespan, locale, 1)} ${ui.yearUnitLong} (${formatDelta(result.totalLifestyleDelta, locale, ui.yearUnitShort)})`,
      `${ui.reportRemaining}: ${formatNum(result.remainingYears, locale, 1)} ${ui.yearUnitLong} (${result.lifeProgressPercent}%)`,
      `${ui.reportFun}: ${formatNum(result.remainingDays, locale, 0)} d / ${formatNum(result.remainingWeekends, locale, 0)} weekends / ${formatNum(result.remainingMonths, locale, 0)} mo`,
      `${ui.reportFactors}:`,
      ...result.factors.map(
        f =>
          `  - ${ui.factorLabels[f.id]}: ${getChoiceLabel(f.id, f.choice)} (${formatDelta(f.deltaYears, locale, ui.yearUnitShort)})`
      ),
      '',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [result, locale, ui])

  const renderSelectFactor = <T extends string>(
    id: LifestyleFactorId,
    value: T,
    onChange: (val: T) => void,
    deltas: Record<T, number>,
    labels: Record<T, string>
  ) => (
    <div key={id} className="space-y-1.5">
      <label className="label flex items-center justify-between gap-2" htmlFor={`factor-${id}`}>
        <span>{ui.factorLabels[id]}</span>
        <span
          className={`text-xs font-mono ${
            deltas[value] > 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : deltas[value] < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          {formatDelta(deltas[value], locale, ui.yearUnitShort)}
        </span>
      </label>
      <select
        id={`factor-${id}`}
        value={value}
        onChange={e => onChange(e.target.value as T)}
        className="select-field w-full"
      >
        {(Object.keys(deltas) as T[]).map(key => (
          <option key={key} value={key}>
            {labels[key]} ({formatDelta(deltas[key], locale, ui.yearUnitShort)})
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Entertainment / Non-Medical Disclaimer Banner */}
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-amber-900 dark:text-amber-200">{ui.bannerTitle}</p>
            <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">{ui.bannerBody}</p>
          </div>
        </div>

        {/* Top Toolbar: Presets, Reset, Copy */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}
            </span>
            {LIFE_EXPECTANCY_PRESETS.map(preset => (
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

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} className="btn-secondary" />
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Hourglass className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold">{ui.inputTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Age Input */}
            <div className="space-y-2">
              <label className="label" htmlFor="life-age-input">
                {ui.ageLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="life-age-input"
                  type="number"
                  min={MIN_AGE}
                  max={MAX_AGE}
                  step="1"
                  value={ageInput}
                  onChange={e => setAgeInput(e.target.value)}
                  className="input-field font-mono"
                />
                <span className="text-sm text-gray-500 dark:text-gray-400 flex-shrink-0">
                  {ui.ageUnit}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {AGE_QUICK_CHIPS.map(chip => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setAgeInput(String(chip))}
                    className={`px-2 py-0.5 text-xs rounded-md border transition-colors ${
                      parsedAge === chip
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {chip} {ui.ageUnit}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.ageHint}</p>
            </div>

            {/* Sex Selection */}
            <div className="space-y-2">
              <span className="label">{ui.sexLabel}</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['female', 'male', 'other'] as BiologicalSex[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSex(option)}
                    aria-pressed={sex === option}
                    className={`px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium text-left transition-colors ${
                      sex === option
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.sexOptions[option]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1 border-t border-gray-100 dark:border-gray-800/80">
            {renderSelectFactor('smoking', smoking, setSmoking, SMOKING_DELTAS, ui.smokingOptions)}
            {renderSelectFactor('exercise', exercise, setExercise, EXERCISE_DELTAS, ui.exerciseOptions)}
            {renderSelectFactor('alcohol', alcohol, setAlcohol, ALCOHOL_DELTAS, ui.alcoholOptions)}
            {renderSelectFactor('sleep', sleep, setSleep, SLEEP_DELTAS, ui.sleepOptions)}
            {renderSelectFactor('bmi', bmi, setBmi, BMI_DELTAS, ui.bmiOptions)}
            {renderSelectFactor('diet', diet, setDiet, DIET_DELTAS, ui.dietOptions)}
            {renderSelectFactor('stress', stress, setStress, STRESS_DELTAS, ui.stressOptions)}
          </div>
        </div>

        {/* Error Banner */}
        {'error' in result && (
          <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 flex items-center gap-3 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">{ui.errors[result.error]}</span>
          </div>
        )}

        {/* Results */}
        {result.ok && (
          <>
            {result.survivalFloorApplied && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/80 dark:bg-blue-950/30 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-blue-800 dark:text-blue-200">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{ui.survivalFloorNote}</span>
              </div>
            )}

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiLifespanTitle}
                </div>
                <div className="text-2xl font-bold text-brand-600 dark:text-brand-400 font-mono">
                  {formatNum(result.estimatedLifespan, locale, 1)} {ui.yearUnitLong}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiLifespanSub(
                    `${formatNum(result.baseLifeExpectancy, locale, 1)}`,
                    formatDelta(result.totalLifestyleDelta, locale, ui.yearUnitShort)
                  )}
                </div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiRemainingTitle}
                </div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  {formatNum(result.remainingYears, locale, 1)} {ui.yearUnitLong}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiRemainingSub(formatNum(result.remainingMonths, locale, 0))}
                </div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiDaysTitle}
                </div>
                <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                  {ui.kpiDaysValue(formatNum(result.remainingDays, locale, 0))}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiWeekendsSub(formatNum(result.remainingWeekends, locale, 0))}
                </div>
              </div>

              <div className="card p-4 space-y-1.5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiPotentialTitle}
                </div>
                <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 font-mono flex items-center gap-1.5">
                  <TrendingUp className="w-5 h-5" />
                  <span>+{formatNum(result.potentialGainYears, locale, 1)} {ui.yearUnitShort}</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {result.potentialGainYears > 0 ? ui.kpiPotentialSub : ui.kpiPotentialZero}
                </div>
              </div>
            </div>

            {/* Life Timeline Progress */}
            <div className="card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{ui.progressTitle}</h3>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.progressLived(
                    formatNum(result.age, locale, 1),
                    formatNum(result.lifeProgressPercent, locale, 1)
                  )}{' '}
                  · {ui.progressRemaining(formatNum(result.remainingYears, locale, 1))}
                </span>
              </div>
              <div className="w-full h-3.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${result.lifeProgressPercent}%` }}
                />
              </div>
            </div>

            {/* Fun Conversions Grid */}
            <div className="card p-5 space-y-4">
              <h3 className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{ui.funTitle}</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{ui.funMonths}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(result.remainingMonths, locale, 0)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{ui.funWeeks}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(result.remainingWeeks, locale, 0)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Sun className="w-3.5 h-3.5" />
                    <span>{ui.funWeekends}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(result.remainingWeekends, locale, 0)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{ui.funHours}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(result.remainingHours, locale, 0)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>{ui.funSummers}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(Math.floor(result.remainingYears), locale, 0)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    <span>{ui.funHeartbeats}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono">
                    {formatNum(result.remainingHeartbeats, locale, 0)}
                  </div>
                </div>
              </div>
            </div>

            {/* Factor Breakdown Table */}
            <div className="card p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">{ui.breakdownTitle}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.breakdownSubtitle}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.colFactor}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colChoice}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colImpact}</th>
                      <th className="py-2 font-medium">{ui.colUpside}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.factors.map(factor => (
                      <tr key={factor.id}>
                        <td className="py-2.5 pr-4 font-medium">{ui.factorLabels[factor.id]}</td>
                        <td className="py-2.5 pr-4 text-gray-600 dark:text-gray-300">
                          {getChoiceLabel(factor.id, factor.choice)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          <span
                            className={`badge ${
                              factor.deltaYears > 0
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : factor.deltaYears < 0
                                  ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                            }`}
                          >
                            {formatDelta(factor.deltaYears, locale, ui.yearUnitShort)}
                          </span>
                        </td>
                        <td className="py-2.5 font-mono text-xs">
                          {factor.potentialGainYears > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              +{formatNum(factor.potentialGainYears, locale, 1)} {ui.yearUnitShort}
                            </span>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500">{ui.noUpside}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Bottom Disclaimer Card */}
        <div className="card p-5 space-y-2.5 bg-gray-50/60 dark:bg-gray-900/60">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
            <Info className="w-4 h-4 text-gray-500" />
            <span>{ui.disclaimerTitle}</span>
          </div>
          <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.disclaimerItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
