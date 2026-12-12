import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ADULT_MIN_AGE,
  KPA_PER_MMHG,
  MAX_AGE,
  MAX_DIASTOLIC_KPA,
  MAX_DIASTOLIC_MMHG,
  MAX_PULSE_BPM,
  MAX_READINGS,
  MAX_SYSTOLIC_KPA,
  MAX_SYSTOLIC_MMHG,
  MIN_AGE,
  MIN_DIASTOLIC_KPA,
  MIN_DIASTOLIC_MMHG,
  MIN_PULSE_BPM,
  MIN_SYSTOLIC_KPA,
  MIN_SYSTOLIC_MMHG,
  calculateBloodPressure,
  convertPressure,
  type BpAccAhaCategory,
  type BpCategory,
  type BpErrorCode,
  type BpMapLevel,
  type BpPulsePressureLevel,
  type BpPulseRateLevel,
  type BpUnit,
} from '../../lib/bloodPressureCalculator'
import {
  Activity,
  AlertTriangle,
  Globe,
  HeartPulse,
  Info,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'

interface ReadingRowInput {
  id: number
  systolic: string
  diastolic: string
  pulse: string
  note: string
}

interface QuickPreset {
  id: 'normal' | 'high_normal' | 'grade_1' | 'grade_2' | 'multi_avg'
  unit: BpUnit
  age: string
  readings: Array<{ systolic: string; diastolic: string; pulse: string; note: string }>
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'normal',
    unit: 'mmHg',
    age: '32',
    readings: [{ systolic: '115', diastolic: '75', pulse: '70', note: '' }],
  },
  {
    id: 'high_normal',
    unit: 'mmHg',
    age: '40',
    readings: [{ systolic: '130', diastolic: '84', pulse: '74', note: '' }],
  },
  {
    id: 'grade_1',
    unit: 'mmHg',
    age: '48',
    readings: [{ systolic: '146', diastolic: '92', pulse: '78', note: '' }],
  },
  {
    id: 'grade_2',
    unit: 'mmHg',
    age: '58',
    readings: [{ systolic: '166', diastolic: '102', pulse: '82', note: '' }],
  },
  {
    id: 'multi_avg',
    unit: 'mmHg',
    age: '45',
    readings: [
      { systolic: '124', diastolic: '80', pulse: '72', note: '07:30' },
      { systolic: '128', diastolic: '82', pulse: '75', note: '12:30' },
      { systolic: '122', diastolic: '78', pulse: '70', note: '21:00' },
    ],
  },
] as const

const DEFAULT_PRESET = QUICK_PRESETS[0]

const CATEGORY_STYLES: Record<
  BpCategory,
  { badge: string; bar: string; text: string; border: string; rowBg: string }
> = {
  low: {
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
    border: 'border-sky-200 dark:border-sky-900',
    rowBg: 'bg-sky-50/70 dark:bg-sky-950/30',
  },
  normal: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-900',
    rowBg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
  },
  high_normal: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-900',
    rowBg: 'bg-amber-50/70 dark:bg-amber-950/30',
  },
  grade_1: {
    badge:
      'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    border: 'border-orange-200 dark:border-orange-900',
    rowBg: 'bg-orange-50/70 dark:bg-orange-950/30',
  },
  grade_2: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-600',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-300 dark:border-rose-900',
    rowBg: 'bg-rose-50/70 dark:bg-rose-950/30',
  },
}

const CATEGORY_ORDER: readonly BpCategory[] = [
  'low',
  'normal',
  'high_normal',
  'grade_1',
  'grade_2',
]

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function getMarkerPercent(category: BpCategory, systolicMmHg: number, diastolicMmHg: number): number {
  // Map each of the 5 equal 20% segments cleanly to a visual indicator position
  if (category === 'low') {
    const ratio = Math.max(0, Math.min(1, (systolicMmHg - 60) / 30))
    return 4 + ratio * 14
  }
  if (category === 'normal') {
    const sRatio = (systolicMmHg - 90) / 30
    const dRatio = (diastolicMmHg - 60) / 20
    const ratio = Math.max(0, Math.min(1, Math.max(sRatio, dRatio)))
    return 22 + ratio * 16
  }
  if (category === 'high_normal') {
    const sRatio = (systolicMmHg - 120) / 20
    const dRatio = (diastolicMmHg - 80) / 10
    const ratio = Math.max(0, Math.min(1, Math.max(sRatio, dRatio)))
    return 42 + ratio * 16
  }
  if (category === 'grade_1') {
    const sRatio = (systolicMmHg - 140) / 20
    const dRatio = (diastolicMmHg - 90) / 10
    const ratio = Math.max(0, Math.min(1, Math.max(sRatio, dRatio)))
    return 62 + ratio * 16
  }
  const sRatio = (systolicMmHg - 160) / 40
  const dRatio = (diastolicMmHg - 100) / 20
  const ratio = Math.max(0, Math.min(1, Math.max(sRatio, dRatio)))
  return 82 + ratio * 15
}

export default function BloodPressureCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BpUnit>(DEFAULT_PRESET.unit)
  const [ageInput, setAgeInput] = useState<string>(DEFAULT_PRESET.age)
  const [nextRowId, setNextRowId] = useState<number>(10)
  const [readings, setReadings] = useState<ReadingRowInput[]>(() =>
    DEFAULT_PRESET.readings.map((r, i) => ({ id: i + 1, ...r }))
  )
  const [activePresetId, setActivePresetId] = useState<QuickPreset['id'] | null>(DEFAULT_PRESET.id)

  const ui = useMemo(() => {
    const sMin = unit === 'mmHg' ? MIN_SYSTOLIC_MMHG : MIN_SYSTOLIC_KPA
    const sMax = unit === 'mmHg' ? MAX_SYSTOLIC_MMHG : MAX_SYSTOLIC_KPA
    const dMin = unit === 'mmHg' ? MIN_DIASTOLIC_MMHG : MIN_DIASTOLIC_KPA
    const dMax = unit === 'mmHg' ? MAX_DIASTOLIC_MMHG : MAX_DIASTOLIC_KPA

    if (language === 'en-US') {
      return {
        noticeTitle: 'Reference Only — A Single Reading Cannot Diagnose Hypertension',
        noticeBody:
          'Blood pressure fluctuates naturally with activity, posture, stress, and time of day. Measure under standardized resting conditions and consult a licensed physician for diagnosis or treatment changes.',
        minorWarning: `Note: Age is under ${ADULT_MIN_AGE}. Adult blood pressure thresholds below do not apply to children or adolescents, who require age-, sex-, and height-specific percentiles.`,
        severeAlertTitle: 'Markedly Elevated Blood Pressure (≥ 180 / 110 mmHg)',
        severeAlertBody:
          'Re-measure after resting 5 minutes. If readings remain ≥ 180/110 mmHg—especially with chest pain, shortness of breath, severe headache, numbness, or vision changes—seek prompt medical attention.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal: 'Normal (115/75)',
          high_normal: 'High-Normal (130/84)',
          grade_1: 'Grade 1 (146/92)',
          grade_2: 'Grade 2 (166/102)',
          multi_avg: '3 Readings Avg',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        inputTitle: 'Blood Pressure Readings',
        unitLabel: 'Input Unit',
        ageLabel: `Age (optional, ${MIN_AGE}–${MAX_AGE})`,
        agePlaceholder: 'e.g. 35',
        readingsCountLabel: (n: number) => `${n} / ${MAX_READINGS} readings`,
        addReadingBtn: 'Add Reading',
        removeReadingLabel: 'Remove reading',
        readingRowTitle: (idx: number) => `Reading #${idx + 1}`,
        systolicLabel: `Systolic (${sMin}–${sMax} ${unit})`,
        diastolicLabel: `Diastolic (${dMin}–${dMax} ${unit})`,
        pulseLabel: `Pulse (${MIN_PULSE_BPM}–${MAX_PULSE_BPM} bpm, opt.)`,
        noteLabel: 'Time / Note (opt.)',
        notePlaceholder: 'e.g. Morning',
        unitConversionHint: `1 kPa ≈ 7.50 mmHg · 1 mmHg ≈ ${KPA_PER_MMHG.toFixed(4)} kPa`,
        heroTitleSingle: 'Blood Pressure Classification',
        heroTitleAverage: (n: number) => `Average of ${n} Readings`,
        isolatedSystolicTag: 'Isolated Systolic Pattern (SBP ≥ 140 & DBP < 90)',
        scaleTitle: 'Adult BP Spectrum (China / WHO / ESH Reference)',
        scaleMarks: ['<90/60', '<120/80', '120–139/80–89', '140–159/90–99', '≥160/100'],
        metricPulsePressure: 'Pulse Pressure (PP)',
        metricMap: 'Mean Arterial Pressure (MAP)',
        metricPulse: 'Heart Rate / Pulse',
        metricAccAha: 'US ACC/AHA (2017) Ref.',
        notEntered: 'Not entered',
        normalRangePp: 'Ref. 30–60 mmHg',
        normalRangeMap: 'Ref. 70–100 mmHg',
        normalRangeHr: 'Ref. 60–100 bpm',
        ppLevels: {
          narrow: 'Narrow (<30)',
          normal: 'Normal (30–60)',
          wide: 'Wide (>60)',
        } as Record<BpPulsePressureLevel, string>,
        mapLevels: {
          low: 'Low (<70)',
          normal: 'Normal (70–100)',
          elevated: 'Elevated (>100)',
        } as Record<BpMapLevel, string>,
        pulseLevels: {
          low: 'Low (<60)',
          normal: 'Normal (60–100)',
          high: 'Elevated (>100)',
        } as Record<BpPulseRateLevel, string>,
        categories: {
          low: {
            name: 'Low / Hypotension Ref.',
            desc: 'Systolic < 90 mmHg or diastolic < 60 mmHg. If asymptomatic, it may be normal for your physiology; seek care if dizzy or fainting.',
            sbpRange: '< 90',
            dbpRange: '< 60',
            kpaRange: '< 12.0 / 8.0',
          },
          normal: {
            name: 'Normal Blood Pressure',
            desc: 'Systolic < 120 mmHg and diastolic < 80 mmHg. Maintain balanced diet, regular exercise, and periodic checks.',
            sbpRange: '90–119',
            dbpRange: '60–79',
            kpaRange: '12.0–15.9 / 8.0–10.5',
          },
          high_normal: {
            name: 'High-Normal',
            desc: 'Systolic 120–139 mmHg or diastolic 80–89 mmHg. Lifestyle adjustments (reducing sodium, weight management, exercise) are recommended.',
            sbpRange: '120–139',
            dbpRange: '80–89',
            kpaRange: '16.0–18.5 / 10.7–11.9',
          },
          grade_1: {
            name: 'Grade 1 Hypertension',
            desc: 'Systolic 140–159 mmHg or diastolic 90–99 mmHg. Track multiple days of home/clinic readings and consult a physician.',
            sbpRange: '140–159',
            dbpRange: '90–99',
            kpaRange: '18.7–21.2 / 12.0–13.2',
          },
          grade_2: {
            name: 'Grade 2+ Hypertension',
            desc: 'Systolic ≥ 160 mmHg or diastolic ≥ 100 mmHg (≥ 180/110 is Grade 3 / severe). Prompt medical evaluation is strongly advised.',
            sbpRange: '≥ 160',
            dbpRange: '≥ 100',
            kpaRange: '≥ 21.3 / 13.3',
          },
        } as Record<
          BpCategory,
          { name: string; desc: string; sbpRange: string; dbpRange: string; kpaRange: string }
        >,
        accAhaCategories: {
          normal: 'Normal (<120/80)',
          elevated: 'Elevated (120–129/<80)',
          stage_1: 'Stage 1 (130–139/80–89)',
          stage_2: 'Stage 2 (≥140/90)',
          crisis: 'Crisis (>180/120)',
        } as Record<BpAccAhaCategory, string>,
        spreadTitle: 'Multi-Reading Fluctuation Summary',
        colSystolicRange: 'Systolic Range',
        colDiastolicRange: 'Diastolic Range',
        colPulseRange: 'Pulse Range',
        breakdownTitle: 'Individual Reading Breakdown',
        colIndex: '#',
        colBp: 'BP (mmHg / kPa)',
        colPpMap: 'PP / MAP',
        colPulse: 'Pulse',
        colGrade: 'Grade',
        tableTitle: 'Adult Blood Pressure Grading & Regional Differences',
        colCategory: 'Category',
        colSbp: 'Systolic (mmHg)',
        colDbp: 'Diastolic (mmHg)',
        colKpa: 'Equivalent (kPa)',
        colStatus: 'Current',
        currentTag: 'Current',
        regionalNoteTitle: 'Standard & Regional Differences',
        regionalNotes: [
          'China (2024 Guideline) / WHO / European ESH: Office hypertension threshold is ≥ 140/90 mmHg (Normal <120/80, High-Normal 120–139/80–89, Grade 1 140–159/90–99, Grade 2 160–179/100–109, Grade 3 ≥180/110).',
          'United States (ACC/AHA 2017): Defines Stage 1 hypertension earlier at 130–139 / 80–89 mmHg, and Stage 2 at ≥ 140/90 mmHg.',
          'Japan (JSH 2019): Office normal is <120/80, high-normal 120–129/<80, elevated 130–139/80–89, Grade I ≥140/90; home BP threshold is 135/85 mmHg.',
          'When systolic and diastolic fall into different grades, the higher grade determines the overall classification.',
        ],
        tipsTitle: 'Standard Measurement Guide & Medical Disclaimer',
        tipsLines: [
          'Rest quietly for 5–10 minutes before measuring; avoid coffee, strong tea, smoking, alcohol, and vigorous exercise for 30 minutes prior.',
          'Empty your bladder, sit upright with back supported, feet flat on the floor (do not cross legs), and keep the cuff at heart level.',
          'Take 2–3 readings 1–2 minutes apart and use the average; home readings are often taken morning (before meds) and evening.',
          'Disclaimer: This calculator is for educational and daily health tracking reference only and cannot substitute for professional medical diagnosis or treatment.',
        ],
        errors: {
          invalid_unit: 'Invalid blood pressure unit.',
          empty_readings: 'Please enter at least 1 blood pressure reading.',
          too_many_readings: `At most ${MAX_READINGS} readings can be averaged at once.`,
          invalid_systolic: 'Please enter a valid systolic pressure.',
          systolic_out_of_range: `Systolic pressure must be between ${sMin} and ${sMax} ${unit}.`,
          invalid_diastolic: 'Please enter a valid diastolic pressure.',
          diastolic_out_of_range: `Diastolic pressure must be between ${dMin} and ${dMax} ${unit}.`,
          diastolic_gte_systolic: 'Diastolic pressure must be strictly lower than systolic pressure.',
          invalid_pulse: 'Please enter a valid pulse rate or leave it blank.',
          pulse_out_of_range: `Pulse rate must be between ${MIN_PULSE_BPM} and ${MAX_PULSE_BPM} bpm.`,
          invalid_age: 'Please enter a valid age or leave it blank.',
          age_out_of_range: `Age must be between ${MIN_AGE} and ${MAX_AGE}.`,
        } as Record<BpErrorCode, string>,
        rowErrorPrefix: (idx: number) => `Reading #${idx + 1}: `,
        reportHeader: 'Blood Pressure Reference Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        noticeTitle: '参考情報のみ — 1回の測定だけで高血圧と診断することはできません',
        noticeBody:
          '血圧は姿勢・時間帯・運動・緊張などで変動します。安静・正しい姿勢で複数日測定し、診断や治療判断は必ず医師にご相談ください。',
        minorWarning: `注意：年齢が ${ADULT_MIN_AGE} 歳未満です。以下の成人向け血圧区分は小児・未成年にはそのまま適用されません。`,
        severeAlertTitle: '著しい高値（180 / 110 mmHg 以上）',
        severeAlertBody:
          '安静にして 5 分後に再測定してください。180/110 mmHg 以上が続く場合や、胸痛・息切れ・激しい頭痛・しびれ・視覚異常を伴う場合は速やかに受診してください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal: '正常 (115/75)',
          high_normal: '正常高値 (130/84)',
          grade_1: '1度高血圧 (146/92)',
          grade_2: '2度高血圧 (166/102)',
          multi_avg: '3回測定平均',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        inputTitle: '血圧測定値の入力',
        unitLabel: '入力単位',
        ageLabel: `年齢（任意・${MIN_AGE}–${MAX_AGE} 歳）`,
        agePlaceholder: '例: 35',
        readingsCountLabel: (n: number) => `${n} / ${MAX_READINGS} 回`,
        addReadingBtn: '測定行を追加',
        removeReadingLabel: '測定行を削除',
        readingRowTitle: (idx: number) => `測定 #${idx + 1}`,
        systolicLabel: `収縮期血圧 / 上 (${sMin}–${sMax} ${unit})`,
        diastolicLabel: `拡張期血圧 / 下 (${dMin}–${dMax} ${unit})`,
        pulseLabel: `脈拍 (${MIN_PULSE_BPM}–${MAX_PULSE_BPM} bpm・任意)`,
        noteLabel: '時刻・メモ（任意）',
        notePlaceholder: '例: 朝起きてすぐ',
        unitConversionHint: `1 kPa ≈ 7.50 mmHg · 1 mmHg ≈ ${KPA_PER_MMHG.toFixed(4)} kPa`,
        heroTitleSingle: '血圧分類の目安',
        heroTitleAverage: (n: number) => `${n} 回の平均値と分類`,
        isolatedSystolicTag: '孤立性収縮期高血圧パターン（上 ≥ 140 かつ 下 < 90）',
        scaleTitle: '成人血圧区分ゲージ（中国/WHO/ESH 140/90 基準）',
        scaleMarks: ['<90/60', '<120/80', '120–139/80–89', '140–159/90–99', '≥160/100'],
        metricPulsePressure: '脈圧 (PP)',
        metricMap: '平均動脈圧 (MAP)',
        metricPulse: '脈拍数',
        metricAccAha: '米国 ACC/AHA (2017) 参考',
        notEntered: '未入力',
        normalRangePp: '目安 30–60 mmHg',
        normalRangeMap: '目安 70–100 mmHg',
        normalRangeHr: '目安 60–100 bpm',
        ppLevels: {
          narrow: '狭小 (<30)',
          normal: '標準 (30–60)',
          wide: '開大 (>60)',
        } as Record<BpPulsePressureLevel, string>,
        mapLevels: {
          low: '低め (<70)',
          normal: '標準 (70–100)',
          elevated: '高め (>100)',
        } as Record<BpMapLevel, string>,
        pulseLevels: {
          low: '低め (<60)',
          normal: '標準 (60–100)',
          high: '高め (>100)',
        } as Record<BpPulseRateLevel, string>,
        categories: {
          low: {
            name: '低血圧参考値',
            desc: '収縮期 < 90 mmHg または拡張期 < 60 mmHg。無症状なら問題ないこともありますが、めまい・立ちくらみ等がある場合は受診してください。',
            sbpRange: '< 90',
            dbpRange: '< 60',
            kpaRange: '< 12.0 / 8.0',
          },
          normal: {
            name: '正常血圧',
            desc: '収縮期 < 120 mmHg かつ拡張期 < 80 mmHg。減塩・運動・定期的な測定の継続がおすすめです。',
            sbpRange: '90–119',
            dbpRange: '60–79',
            kpaRange: '12.0–15.9 / 8.0–10.5',
          },
          high_normal: {
            name: '正常高値',
            desc: '収縮期 120–139 mmHg または拡張期 80–89 mmHg。生活習慣の見直し（減塩・体重管理・有酸素運動）が推奨されます。',
            sbpRange: '120–139',
            dbpRange: '80–89',
            kpaRange: '16.0–18.5 / 10.7–11.9',
          },
          grade_1: {
            name: '高血圧 1度（軽度）',
            desc: '収縮期 140–159 mmHg または拡張期 90–99 mmHg。複数日の記録をつけて医療機関へご相談ください。',
            sbpRange: '140–159',
            dbpRange: '90–99',
            kpaRange: '18.7–21.2 / 12.0–13.2',
          },
          grade_2: {
            name: '高血圧 2度以上',
            desc: '収縮期 ≥ 160 mmHg または拡張期 ≥ 100 mmHg（≥ 180/110 は 3度相当）。速やかな医療機関の受診をおすすめします。',
            sbpRange: '≥ 160',
            dbpRange: '≥ 100',
            kpaRange: '≥ 21.3 / 13.3',
          },
        } as Record<
          BpCategory,
          { name: string; desc: string; sbpRange: string; dbpRange: string; kpaRange: string }
        >,
        accAhaCategories: {
          normal: '正常 (<120/80)',
          elevated: '血圧上昇 (120–129/<80)',
          stage_1: 'Stage 1 (130–139/80–89)',
          stage_2: 'Stage 2 (≥140/90)',
          crisis: '高血圧緊急 (>180/120)',
        } as Record<BpAccAhaCategory, string>,
        spreadTitle: '複数回測定の変動幅',
        colSystolicRange: '収縮期範囲',
        colDiastolicRange: '拡張期範囲',
        colPulseRange: '脈拍範囲',
        breakdownTitle: '各測定値の内訳',
        colIndex: '#',
        colBp: '血圧 (mmHg / kPa)',
        colPpMap: '脈圧 / MAP',
        colPulse: '脈拍',
        colGrade: '区分',
        tableTitle: '成人血圧分類表と地域・ガイドライン間の違い',
        colCategory: '分類',
        colSbp: '収縮期 (mmHg)',
        colDbp: '拡張期 (mmHg)',
        colKpa: '換算 (kPa)',
        colStatus: '判定',
        currentTag: '該当',
        regionalNoteTitle: '主なガイドラインと地域差',
        regionalNotes: [
          '中国（2024年版）・WHO・欧州 ESH：診察室血圧 ≥ 140/90 mmHg を高血圧とし、正常 <120/80、正常高値 120–139/80–89、1度 140–159/90–99、2度 160–179/100–109、3度 ≥180/110 に区分します。',
          '米国（ACC/AHA 2017）：130–139 / 80–89 mmHg から Stage 1 高血圧（120–129/<80 は Elevated、≥140/90 は Stage 2）と厳しめに設定されています。',
          '日本（JSH 2019）：診察室血圧 <120/80 を正常、120–129/<80 を正常高値、130–139/80–89 を高値血圧、≥140/90 を高血圧とし、家庭血圧は 135/85 mmHg 以上を高血圧基準とします。',
          '収縮期と拡張期で異なる区分になる場合は、高い方の区分を採用します。',
        ],
        tipsTitle: '正しい測定方法と免責事項',
        tipsLines: [
          '測定前 30 分はコーヒー・紅茶・喫煙・飲酒・激しい運動を避け、5〜10 分安静にしてから測定してください。',
          '排尿を済ませ、背もたれに寄りかかって足を組まずに床につけ、カフ（腕帯）を心臓と同じ高さに保ちます。',
          '1〜2 分間隔で 2〜3 回測定して平均を取るのが目安です。家庭血圧は朝（服薬前）と就寝前の測定が一般的です。',
          '免責事項：本ツールは日常の健康管理・数値換算の参考用であり、医療診断や治療指示に代わるものではありません。',
        ],
        errors: {
          invalid_unit: '無効な血圧単位です。',
          empty_readings: '少なくとも 1 件の血圧値を入力してください。',
          too_many_readings: `同時に平均できるのは最大 ${MAX_READINGS} 回までです。`,
          invalid_systolic: '有効な収縮期血圧（上の血圧）を入力してください。',
          systolic_out_of_range: `収縮期血圧は ${sMin}〜${sMax} ${unit} の範囲で入力してください。`,
          invalid_diastolic: '有効な拡張期血圧（下の血圧）を入力してください。',
          diastolic_out_of_range: `拡張期血圧は ${dMin}〜${dMax} ${unit} の範囲で入力してください。`,
          diastolic_gte_systolic: '拡張期血圧は収縮期血圧より小さい値である必要があります。',
          invalid_pulse: '有効な脈拍数を入力するか空欄にしてください。',
          pulse_out_of_range: `脈拍数は ${MIN_PULSE_BPM}〜${MAX_PULSE_BPM} bpm の範囲で入力してください。`,
          invalid_age: '有効な年齢を入力するか空欄にしてください。',
          age_out_of_range: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の範囲で入力してください。`,
        } as Record<BpErrorCode, string>,
        rowErrorPrefix: (idx: number) => `測定 #${idx + 1}: `,
        reportHeader: '血圧分類参考レポート',
      }
    }

    return {
      noticeTitle: '仅供参考 — 单次测量不能确诊，请规范测量并遵医嘱',
      noticeBody:
        '血压会受情绪、体位、运动、咖啡因与昼夜节律影响而波动。单次数值异常不能作为高血压诊断依据，请按规范多次测量并咨询专业医生。',
      minorWarning: `提示：当前填写年龄低于 ${ADULT_MIN_AGE} 岁。下方成人血压分级标准仅适用于 18 岁及以上人群，儿童与青少年需结合年龄、性别与身高百分位评估。`,
      severeAlertTitle: '重度血压升高提示（≥ 180 / 110 mmHg）',
      severeAlertBody:
        '请静坐休息 5 分钟后规范复测。若多次复测仍 ≥ 180/110 mmHg，或伴随胸痛、呼吸困难、剧烈头痛、肢体麻木、视物模糊等症状，请立即就医。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal: '正常血压 (115/75)',
        high_normal: '正常高值 (130/84)',
        grade_1: '1 级高血压 (146/92)',
        grade_2: '2 级高血压 (166/102)',
        multi_avg: '3 次测量求平均',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      inputTitle: '血压测量录入',
      unitLabel: '输入单位',
      ageLabel: `年龄（可选，${MIN_AGE}–${MAX_AGE} 岁）`,
      agePlaceholder: '例如 35',
      readingsCountLabel: (n: number) => `已添加 ${n} / ${MAX_READINGS} 次`,
      addReadingBtn: '添加测量记录',
      removeReadingLabel: '删除该条记录',
      readingRowTitle: (idx: number) => `第 ${idx + 1} 次测量`,
      systolicLabel: `收缩压 / 高压 (${sMin}–${sMax} ${unit})`,
      diastolicLabel: `舒张压 / 低压 (${dMin}–${dMax} ${unit})`,
      pulseLabel: `脉搏 (${MIN_PULSE_BPM}–${MAX_PULSE_BPM} bpm，可选)`,
      noteLabel: '时段/备注（可选）',
      notePlaceholder: '例如 早晨空腹',
      unitConversionHint: `换算关系：1 kPa ≈ 7.50 mmHg · 1 mmHg ≈ ${KPA_PER_MMHG.toFixed(4)} kPa`,
      heroTitleSingle: '血压分级参考结果',
      heroTitleAverage: (n: number) => `共 ${n} 次测量的平均值与分级`,
      isolatedSystolicTag: '单纯收缩期升高特征（收缩压 ≥ 140 且 舒张压 < 90）',
      scaleTitle: '成人血压分段参考条（中国 / WHO / ESH 常用标准）',
      scaleMarks: ['<90/60', '<120/80', '120–139/80–89', '140–159/90–99', '≥160/100'],
      metricPulsePressure: '脉压差 (PP)',
      metricMap: '平均动脉压 (MAP)',
      metricPulse: '平均脉搏',
      metricAccAha: '美国 ACC/AHA (2017) 对照',
      notEntered: '未填写',
      normalRangePp: '常规参考 30–60 mmHg',
      normalRangeMap: '常规参考 70–100 mmHg',
      normalRangeHr: '静息参考 60–100 bpm',
      ppLevels: {
        narrow: '偏窄 (<30)',
        normal: '正常参考 (30–60)',
        wide: '偏宽 (>60)',
      } as Record<BpPulsePressureLevel, string>,
      mapLevels: {
        low: '偏低 (<70)',
        normal: '正常参考 (70–100)',
        elevated: '偏高 (>100)',
      } as Record<BpMapLevel, string>,
      pulseLevels: {
        low: '偏慢 (<60)',
        normal: '正常静息 (60–100)',
        high: '偏快 (>100)',
      } as Record<BpPulseRateLevel, string>,
      categories: {
        low: {
          name: '血压偏低参考',
          desc: '收缩压 < 90 mmHg 或舒张压 < 60 mmHg。若无头晕、乏力等不适，可能属个体生理常态；若伴随不适请及时就医。',
          sbpRange: '< 90',
          dbpRange: '< 60',
          kpaRange: '< 12.0 / 8.0',
        },
        normal: {
          name: '正常血压',
          desc: '收缩压 < 120 mmHg 且舒张压 < 80 mmHg。建议保持低盐均衡饮食、规律运动与定期监测。',
          sbpRange: '90–119',
          dbpRange: '60–79',
          kpaRange: '12.0–15.9 / 8.0–10.5',
        },
        high_normal: {
          name: '正常高值',
          desc: '收缩压 120–139 mmHg 或舒张压 80–89 mmHg。建议通过限盐控重、规律有氧运动与作息管理预防进一步升高。',
          sbpRange: '120–139',
          dbpRange: '80–89',
          kpaRange: '16.0–18.5 / 10.7–11.9',
        },
        grade_1: {
          name: '高血压 1 级（轻度）',
          desc: '收缩压 140–159 mmHg 或舒张压 90–99 mmHg。建议连续多日规范记录早晚血压，并携带记录向医生咨询评估。',
          sbpRange: '140–159',
          dbpRange: '90–99',
          kpaRange: '18.7–21.2 / 12.0–13.2',
        },
        grade_2: {
          name: '高血压 2 级及以上',
          desc: '收缩压 ≥ 160 mmHg 或舒张压 ≥ 100 mmHg（其中 ≥ 180/110 属 3 级/重度升高）。建议尽快就医排查并遵医嘱规范管理。',
          sbpRange: '≥ 160',
          dbpRange: '≥ 100',
          kpaRange: '≥ 21.3 / 13.3',
        },
      } as Record<
        BpCategory,
        { name: string; desc: string; sbpRange: string; dbpRange: string; kpaRange: string }
      >,
      accAhaCategories: {
        normal: '正常 (<120/80)',
        elevated: '血压升高 (120–129/<80)',
        stage_1: '1 期 (130–139/80–89)',
        stage_2: '2 期 (≥140/90)',
        crisis: '危象 (>180/120)',
      } as Record<BpAccAhaCategory, string>,
      spreadTitle: '多次测量波动统计',
      colSystolicRange: '收缩压范围',
      colDiastolicRange: '舒张压范围',
      colPulseRange: '脉搏范围',
      breakdownTitle: '单次测量明细',
      colIndex: '次序',
      colBp: '血压 (mmHg / kPa)',
      colPpMap: '脉压差 / MAP',
      colPulse: '脉搏',
      colGrade: '单次分级',
      tableTitle: '成人血压分级标准表与地区差异说明',
      colCategory: '分级',
      colSbp: '收缩压 (mmHg)',
      colDbp: '舒张压 (mmHg)',
      colKpa: '千帕换算 (kPa)',
      colStatus: '当前',
      currentTag: '当前定位',
      regionalNoteTitle: '所依据的常用标准与地区差异',
      regionalNotes: [
        '中国《高血压防治指南（2024年修订版）》/ WHO / 欧洲 ESH：以诊室血压 ≥ 140/90 mmHg 为高血压界值；正常 <120/80，正常高值 120–139/80–89，1 级 140–159/90–99，2 级 160–179/100–109，3 级 ≥180/110。',
        '美国（ACC/AHA 2017 标准）：诊断起点更严格，将 130–139/80–89 mmHg 划为 1 期高血压，120–129/<80 为血压升高（Elevated），≥140/90 为 2 期。',
        '日本（JSH 2019 标准）：诊室正常 <120/80，正常高值 120–129/<80，高值血压 130–139/80–89，I 度及以上 ≥140/90；家庭自测高血压界值为 ≥135/85 mmHg。',
        '当收缩压与舒张压分属不同级别时，遵循「就高原则」按较高一级进行分类。',
      ],
      tipsTitle: '规范测量方法提示与免责声明',
      tipsLines: [
        '静坐准备：测前 30 分钟内避免饮用咖啡、浓茶、酒精、吸烟或剧烈运动，排空膀胱后静坐休息 5–10 分钟再测量。',
        '标准姿势：端坐于有靠背的椅子上，双脚平放地面勿跷二郎腿，上臂袖带松紧适中并与心脏保持同一水平高度。',
        '多次取均：每次测 2–3 遍（间隔 1–2 分钟）取平均值更稳妥；日常连续监测建议每天早（服药前）、晚（睡前）固定时段记录。',
        '免责声明：本工具仅用于健康科普与日常数值参考，单次或居家记录不能替代执业医师诊断与处方，请勿自行停药或调药。',
      ],
      errors: {
        invalid_unit: '无效的血压单位。',
        empty_readings: '请至少保留 1 条测量记录。',
        too_many_readings: `最多支持 ${MAX_READINGS} 次测量记录求平均。`,
        invalid_systolic: '请输入有效的收缩压数值。',
        systolic_out_of_range: `收缩压需在 ${sMin}–${sMax} ${unit} 范围内。`,
        invalid_diastolic: '请输入有效的舒张压数值。',
        diastolic_out_of_range: `舒张压需在 ${dMin}–${dMax} ${unit} 范围内。`,
        diastolic_gte_systolic: '舒张压（低压）必须严格小于收缩压（高压）。',
        invalid_pulse: '请输入有效的脉搏数值或留空。',
        pulse_out_of_range: `脉搏需在 ${MIN_PULSE_BPM}–${MAX_PULSE_BPM} bpm 范围内。`,
        invalid_age: '请输入有效的年龄或留空。',
        age_out_of_range: `年龄需在 ${MIN_AGE}–${MAX_AGE} 岁范围内。`,
      } as Record<BpErrorCode, string>,
      rowErrorPrefix: (idx: number) => `第 ${idx + 1} 次测量：`,
      reportHeader: '血压分类参考报告',
    }
  }, [language, unit])

  const parsedResult = useMemo(() => {
    const trimmedAge = ageInput.trim()
    const age = trimmedAge === '' ? null : parseStrictNumber(trimmedAge)

    const mappedReadings = readings.map(r => ({
      systolic: parseStrictNumber(r.systolic),
      diastolic: parseStrictNumber(r.diastolic),
      pulse: r.pulse.trim() === '' ? null : parseStrictNumber(r.pulse),
      note: r.note,
    }))

    return calculateBloodPressure({
      unit,
      age,
      readings: mappedReadings,
    })
  }, [unit, ageInput, readings])

  const calcData = 'data' in parsedResult ? parsedResult.data : null
  const calcErrorText =
    'error' in parsedResult
      ? `${parsedResult.readingIndex !== undefined ? ui.rowErrorPrefix(parsedResult.readingIndex) : ''}${ui.errors[parsedResult.error]}`
      : null

  const handleSwitchUnit = (nextUnit: BpUnit) => {
    if (nextUnit === unit) return
    setReadings(prev =>
      prev.map(row => {
        const s = parseStrictNumber(row.systolic)
        const d = parseStrictNumber(row.diastolic)
        return {
          ...row,
          systolic: Number.isFinite(s) ? String(convertPressure(s, unit, nextUnit)) : row.systolic,
          diastolic: Number.isFinite(d) ? String(convertPressure(d, unit, nextUnit)) : row.diastolic,
        }
      })
    )
    setUnit(nextUnit)
    setActivePresetId(null)
  }

  const handleApplyPreset = (preset: QuickPreset) => {
    let baseId = nextRowId
    setUnit(preset.unit)
    setAgeInput(preset.age)
    setReadings(
      preset.readings.map(r => {
        const id = baseId++
        return { id, ...r }
      })
    )
    setNextRowId(baseId)
    setActivePresetId(preset.id)
  }

  const handleReset = () => {
    handleApplyPreset(DEFAULT_PRESET)
  }

  const handleAddReading = () => {
    if (readings.length >= MAX_READINGS) return
    const last = readings[readings.length - 1]
    setReadings(prev => [
      ...prev,
      {
        id: nextRowId,
        systolic: last?.systolic ?? (unit === 'mmHg' ? '120' : '16'),
        diastolic: last?.diastolic ?? (unit === 'mmHg' ? '80' : '10.67'),
        pulse: last?.pulse ?? '',
        note: '',
      },
    ])
    setNextRowId(prev => prev + 1)
    setActivePresetId(null)
  }

  const handleRemoveReading = (id: number) => {
    if (readings.length <= 1) return
    setReadings(prev => prev.filter(r => r.id !== id))
    setActivePresetId(null)
  }

  const handleUpdateReading = (
    id: number,
    field: keyof Omit<ReadingRowInput, 'id'>,
    value: string
  ) => {
    setReadings(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)))
    setActivePresetId(null)
  }

  const reportText = useMemo(() => {
    if (!calcData) return ''
    const avg = calcData.average
    const cat = ui.categories[avg.category]
    const lines = [
      `[${ui.reportHeader}]`,
      `${calcData.readingCount > 1 ? ui.heroTitleAverage(calcData.readingCount) : ui.heroTitleSingle}: ${avg.systolicMmHg} / ${avg.diastolicMmHg} mmHg (${avg.systolicKpa.toFixed(2)} / ${avg.diastolicKpa.toFixed(2)} kPa)`,
      `${ui.colGrade}: ${cat.name}${avg.isSevereElevated ? ' (≥180/110)' : ''}`,
      `${ui.metricAccAha}: ${ui.accAhaCategories[avg.accAhaCategory]}`,
      `${ui.metricPulsePressure}: ${avg.pulsePressureMmHg} mmHg (${avg.pulsePressureKpa.toFixed(2)} kPa) · ${ui.ppLevels[avg.pulsePressureLevel]}`,
      `${ui.metricMap}: ${avg.mapMmHg} mmHg (${avg.mapKpa.toFixed(2)} kPa) · ${ui.mapLevels[avg.mapLevel]}`,
      `${ui.metricPulse}: ${avg.pulseBpm !== null ? `${avg.pulseBpm} bpm (${ui.pulseLevels[avg.pulseRateLevel!]})` : ui.notEntered}`,
    ]
    if (calcData.age !== null) {
      lines.push(`${ui.ageLabel}: ${calcData.age}`)
    }
    if (calcData.readingCount > 1) {
      lines.push('')
      calcData.readings.forEach(r => {
        const noteSuffix = r.note ? ` [${r.note}]` : ''
        const pulseSuffix = r.pulseBpm !== null ? ` · HR ${r.pulseBpm} bpm` : ''
        lines.push(
          `#${r.index + 1}${noteSuffix}: ${r.systolicMmHg}/${r.diastolicMmHg} mmHg (${r.systolicKpa.toFixed(2)}/${r.diastolicKpa.toFixed(2)} kPa)${pulseSuffix} -> ${ui.categories[r.category].name}`
        )
      })
    }
    lines.push('', ui.noticeTitle)
    return lines.join('\n')
  }, [calcData, ui])

  const markerLeftPercent = calcData
    ? getMarkerPercent(
        calcData.average.category,
        calcData.average.systolicMmHg,
        calcData.average.diastolicMmHg
      )
    : 30

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Notice Banner */}
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-amber-900 dark:text-amber-200">{ui.noticeTitle}</p>
            <p className="text-amber-800/90 dark:text-amber-300/90 text-xs leading-relaxed">
              {ui.noticeBody}
            </p>
          </div>
        </div>

        {/* Presets & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  activePresetId === preset.id
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                }`}
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={handleReset} className="btn-ghost btn-sm inline-flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </div>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-5">
            <div className="card p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-rose-500" />
                  {ui.inputTitle}
                </h2>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.readingsCountLabel(readings.length)}
                </span>
              </div>

              {/* Unit & Optional Age */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.unitLabel}
                  </span>
                  <div className="grid grid-cols-2 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {(['mmHg', 'kPa'] as const).map(u => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => handleSwitchUnit(u)}
                        className={`px-3 py-2 text-xs font-medium transition-colors ${
                          unit === u
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="bp-age-input"
                    className="block text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {ui.ageLabel}
                  </label>
                  <input
                    id="bp-age-input"
                    type="number"
                    inputMode="numeric"
                    min={MIN_AGE}
                    max={MAX_AGE}
                    step="1"
                    placeholder={ui.agePlaceholder}
                    value={ageInput}
                    onChange={e => {
                      setAgeInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className="input"
                  />
                </div>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.unitConversionHint}</p>

              {/* Readings List */}
              <div className="space-y-3">
                {readings.map((row, idx) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/50 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {ui.readingRowTitle(idx)}
                      </span>
                      {readings.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveReading(row.id)}
                          aria-label={ui.removeReadingLabel}
                          title={ui.removeReadingLabel}
                          className="p-1 rounded-md text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor={`bp-sbp-${row.id}`}
                          className="block text-[11px] font-medium text-gray-600 dark:text-gray-400"
                        >
                          {ui.systolicLabel}
                        </label>
                        <input
                          id={`bp-sbp-${row.id}`}
                          type="number"
                          inputMode="decimal"
                          step={unit === 'mmHg' ? '1' : '0.1'}
                          value={row.systolic}
                          onChange={e => handleUpdateReading(row.id, 'systolic', e.target.value)}
                          className="input font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`bp-dbp-${row.id}`}
                          className="block text-[11px] font-medium text-gray-600 dark:text-gray-400"
                        >
                          {ui.diastolicLabel}
                        </label>
                        <input
                          id={`bp-dbp-${row.id}`}
                          type="number"
                          inputMode="decimal"
                          step={unit === 'mmHg' ? '1' : '0.1'}
                          value={row.diastolic}
                          onChange={e => handleUpdateReading(row.id, 'diastolic', e.target.value)}
                          className="input font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor={`bp-pulse-${row.id}`}
                          className="block text-[11px] font-medium text-gray-600 dark:text-gray-400"
                        >
                          {ui.pulseLabel}
                        </label>
                        <input
                          id={`bp-pulse-${row.id}`}
                          type="number"
                          inputMode="numeric"
                          min={MIN_PULSE_BPM}
                          max={MAX_PULSE_BPM}
                          step="1"
                          value={row.pulse}
                          onChange={e => handleUpdateReading(row.id, 'pulse', e.target.value)}
                          className="input font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`bp-note-${row.id}`}
                          className="block text-[11px] font-medium text-gray-600 dark:text-gray-400"
                        >
                          {ui.noteLabel}
                        </label>
                        <input
                          id={`bp-note-${row.id}`}
                          type="text"
                          maxLength={24}
                          placeholder={ui.notePlaceholder}
                          value={row.note}
                          onChange={e => handleUpdateReading(row.id, 'note', e.target.value)}
                          className="input"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddReading}
                disabled={readings.length >= MAX_READINGS}
                className="w-full py-2 px-3 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {ui.addReadingBtn} ({readings.length}/{MAX_READINGS})
                </span>
              </button>
            </div>
          </div>

          {/* Right Column: Results & Standards */}
          <div className="lg:col-span-7 space-y-5">
            {!calcData ? (
              <div className="card p-6 border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    {calcErrorText}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {calcData.isMinorReference && (
                  <div className="rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-3.5 flex items-start gap-2.5 text-xs text-sky-900 dark:text-sky-200">
                    <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
                    <span>{ui.minorWarning}</span>
                  </div>
                )}

                {calcData.average.isSevereElevated && (
                  <div className="rounded-xl border border-rose-400 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-rose-900 dark:text-rose-200">
                        {ui.severeAlertTitle}
                      </p>
                      <p className="text-rose-800 dark:text-rose-300 leading-relaxed">
                        {ui.severeAlertBody}
                      </p>
                    </div>
                  </div>
                )}

                {/* Main Classification Card */}
                <div
                  className={`card p-6 space-y-5 border ${
                    CATEGORY_STYLES[calcData.average.category].border
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {calcData.readingCount > 1
                          ? ui.heroTitleAverage(calcData.readingCount)
                          : ui.heroTitleSingle}
                      </p>
                      <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <span
                          className={`text-4xl sm:text-5xl font-bold font-mono tracking-tight ${
                            CATEGORY_STYLES[calcData.average.category].text
                          }`}
                        >
                          {calcData.average.systolicMmHg} / {calcData.average.diastolicMmHg}
                        </span>
                        <span className="text-base font-semibold text-gray-500 dark:text-gray-400">
                          mmHg
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                        {calcData.average.systolicKpa.toFixed(2)} /{' '}
                        {calcData.average.diastolicKpa.toFixed(2)} kPa
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-semibold border ${
                          CATEGORY_STYLES[calcData.average.category].badge
                        }`}
                      >
                        {ui.categories[calcData.average.category].name}
                      </span>
                      {calcData.average.isIsolatedSystolic && (
                        <span className="text-[11px] font-medium text-orange-600 dark:text-orange-400">
                          {ui.isolatedSystolicTag}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {ui.categories[calcData.average.category].desc}
                  </p>

                  {/* Segmented Color Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                      <span>{ui.scaleTitle}</span>
                      <span className="font-mono">
                        {calcData.average.systolicMmHg}/{calcData.average.diastolicMmHg} mmHg
                      </span>
                    </div>
                    <div className="relative h-3.5 rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                      <div className="w-1/5 bg-sky-400" title={ui.scaleMarks[0]} />
                      <div className="w-1/5 bg-emerald-500" title={ui.scaleMarks[1]} />
                      <div className="w-1/5 bg-amber-400" title={ui.scaleMarks[2]} />
                      <div className="w-1/5 bg-orange-500" title={ui.scaleMarks[3]} />
                      <div className="w-1/5 bg-rose-600" title={ui.scaleMarks[4]} />
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-gray-900 dark:bg-white shadow"
                        style={{ left: `calc(${markerLeftPercent}% - 2px)` }}
                      />
                    </div>
                    <div className="grid grid-cols-5 text-center text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                      {ui.scaleMarks.map(mark => (
                        <span key={mark} className="truncate px-0.5">
                          {mark}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200 dark:border-gray-800">
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.metricPulsePressure}
                        </span>
                        <span className="text-[11px] font-medium text-brand-600 dark:text-brand-400">
                          {ui.ppLevels[calcData.average.pulsePressureLevel]}
                        </span>
                      </div>
                      <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                        {calcData.average.pulsePressureMmHg} mmHg
                        <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                          ({calcData.average.pulsePressureKpa.toFixed(2)} kPa)
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.normalRangePp}
                      </div>
                    </div>

                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.metricMap}
                        </span>
                        <span className="text-[11px] font-medium text-brand-600 dark:text-brand-400">
                          {ui.mapLevels[calcData.average.mapLevel]}
                        </span>
                      </div>
                      <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                        {calcData.average.mapMmHg} mmHg
                        <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                          ({calcData.average.mapKpa.toFixed(2)} kPa)
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.normalRangeMap}
                      </div>
                    </div>

                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.metricPulse}
                        </span>
                        {calcData.average.pulseRateLevel && (
                          <span className="text-[11px] font-medium text-brand-600 dark:text-brand-400">
                            {ui.pulseLevels[calcData.average.pulseRateLevel]}
                          </span>
                        )}
                      </div>
                      <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                        {calcData.average.pulseBpm !== null
                          ? `${calcData.average.pulseBpm} bpm`
                          : ui.notEntered}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.normalRangeHr}
                      </div>
                    </div>

                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3.5 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Globe className="w-3.5 h-3.5" />
                        <span>{ui.metricAccAha}</span>
                      </div>
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 pt-1">
                        {ui.accAhaCategories[calcData.average.accAhaCategory]}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Multi-Reading Summary & Breakdown */}
                {calcData.readingCount > 1 && (
                  <div className="card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-brand-500" />
                        {ui.breakdownTitle}
                      </h3>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.spreadTitle}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3 text-xs">
                        <div className="text-gray-500 dark:text-gray-400">
                          {ui.colSystolicRange}
                        </div>
                        <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {calcData.systolicRangeMmHg.min}–{calcData.systolicRangeMmHg.max} mmHg (Δ{' '}
                          {calcData.systolicRangeMmHg.spread})
                        </div>
                      </div>
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3 text-xs">
                        <div className="text-gray-500 dark:text-gray-400">
                          {ui.colDiastolicRange}
                        </div>
                        <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {calcData.diastolicRangeMmHg.min}–{calcData.diastolicRangeMmHg.max} mmHg
                          (Δ {calcData.diastolicRangeMmHg.spread})
                        </div>
                      </div>
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3 text-xs">
                        <div className="text-gray-500 dark:text-gray-400">{ui.colPulseRange}</div>
                        <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {calcData.pulseRangeBpm
                            ? `${calcData.pulseRangeBpm.min}–${calcData.pulseRangeBpm.max} bpm (Δ ${calcData.pulseRangeBpm.spread})`
                            : ui.notEntered}
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                            <th className="py-2 pr-3 font-medium">{ui.colIndex}</th>
                            <th className="py-2 px-3 font-medium">{ui.colBp}</th>
                            <th className="py-2 px-3 font-medium">{ui.colPpMap}</th>
                            <th className="py-2 px-3 font-medium">{ui.colPulse}</th>
                            <th className="py-2 pl-3 font-medium">{ui.colGrade}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                          {calcData.readings.map(r => (
                            <tr key={r.index}>
                              <td className="py-2 pr-3 text-xs font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                                #{r.index + 1}
                                {r.note ? ` · ${r.note}` : ''}
                              </td>
                              <td className="py-2 px-3 font-mono text-xs text-gray-900 dark:text-gray-100 whitespace-nowrap">
                                <span className="font-semibold">
                                  {r.systolicMmHg}/{r.diastolicMmHg}
                                </span>{' '}
                                <span className="text-gray-500 dark:text-gray-400">
                                  ({r.systolicKpa.toFixed(2)}/{r.diastolicKpa.toFixed(2)})
                                </span>
                              </td>
                              <td className="py-2 px-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                {r.pulsePressureMmHg} / {r.mapMmHg}
                              </td>
                              <td className="py-2 px-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                {r.pulseBpm !== null ? `${r.pulseBpm}` : '—'}
                              </td>
                              <td className="py-2 pl-3">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${
                                    CATEGORY_STYLES[r.category].badge
                                  }`}
                                >
                                  {ui.categories[r.category].name}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Reference Standards Table + Regional Differences */}
                <div className="card p-5 space-y-4">
                  <h3 className="text-base font-semibold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-brand-500" />
                    {ui.tableTitle}
                  </h3>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                          <th className="py-2 px-3 font-medium">{ui.colSbp}</th>
                          <th className="py-2 px-3 font-medium">{ui.colDbp}</th>
                          <th className="py-2 px-3 font-medium">{ui.colKpa}</th>
                          <th className="py-2 pl-3 font-medium">{ui.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                        {CATEGORY_ORDER.map(catId => {
                          const meta = ui.categories[catId]
                          const isCurrent = calcData.average.category === catId
                          return (
                            <tr
                              key={catId}
                              className={isCurrent ? CATEGORY_STYLES[catId].rowBg : undefined}
                            >
                              <td className="py-2.5 pr-3">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                                    CATEGORY_STYLES[catId].badge
                                  }`}
                                >
                                  {meta.name}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs text-gray-800 dark:text-gray-200">
                                {meta.sbpRange}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs text-gray-800 dark:text-gray-200">
                                {meta.dbpRange}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-xs text-gray-600 dark:text-gray-400">
                                {meta.kpaRange}
                              </td>
                              <td className="py-2.5 pl-3 text-xs font-semibold">
                                {isCurrent ? (
                                  <span className={CATEGORY_STYLES[catId].text}>
                                    {ui.currentTag}
                                  </span>
                                ) : (
                                  <span className="text-gray-300 dark:text-gray-700">—</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-2">
                    <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {ui.regionalNoteTitle}
                    </h4>
                    <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                      {ui.regionalNotes.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Measurement Guide & Disclaimer */}
                <div className="card p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Info className="w-4 h-4 text-sky-500" />
                    {ui.tipsTitle}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                    {ui.tipsLines.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
