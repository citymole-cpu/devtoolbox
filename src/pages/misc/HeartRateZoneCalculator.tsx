import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateFormulaMaxHr,
  calculateHeartRateZones,
  MAX_AGE,
  MAX_MANUAL_MAX_HR,
  MIN_AGE,
  MIN_MANUAL_MAX_HR,
  MIN_RESTING_HR,
  type HeartRateZoneErrorCode,
  type HeartRateZoneId,
  type MaxHrFormula,
} from '../../lib/heartRateZoneCalculator'
import {
  Activity,
  AlertCircle,
  Flame,
  Gauge,
  HeartPulse,
  Info,
  RotateCcw,
  Sparkles,
} from 'lucide-react'

interface QuickPreset {
  id: 'daily_runner' | 'endurance_athlete' | 'fat_burn_beginner'
  age: string
  restingHr: string
  formula: MaxHrFormula
  customMaxHr: string
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'daily_runner',
    age: '30',
    restingHr: '60',
    formula: 'fox',
    customMaxHr: '',
  },
  {
    id: 'endurance_athlete',
    age: '26',
    restingHr: '48',
    formula: 'tanaka',
    customMaxHr: '194',
  },
  {
    id: 'fat_burn_beginner',
    age: '45',
    restingHr: '70',
    formula: 'tanaka',
    customMaxHr: '',
  },
] as const

interface ZoneStyle {
  barBg: string
  badge: string
  cardBorder: string
  cardBg: string
  accentText: string
  dot: string
}

const ZONE_STYLES: Record<HeartRateZoneId, ZoneStyle> = {
  z1: {
    barBg: 'bg-sky-500 hover:bg-sky-600',
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    cardBorder: 'border-sky-200 dark:border-sky-900/70',
    cardBg: 'bg-sky-50/40 dark:bg-sky-950/15',
    accentText: 'text-sky-600 dark:text-sky-400',
    dot: 'bg-sky-500',
  },
  z2: {
    barBg: 'bg-emerald-500 hover:bg-emerald-600',
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    cardBorder: 'border-emerald-200 dark:border-emerald-900/70',
    cardBg: 'bg-emerald-50/40 dark:bg-emerald-950/15',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  z3: {
    barBg: 'bg-amber-500 hover:bg-amber-600',
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    cardBorder: 'border-amber-200 dark:border-amber-900/70',
    cardBg: 'bg-amber-50/40 dark:bg-amber-950/15',
    accentText: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
  z4: {
    barBg: 'bg-orange-500 hover:bg-orange-600',
    badge:
      'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    cardBorder: 'border-orange-200 dark:border-orange-900/70',
    cardBg: 'bg-orange-50/40 dark:bg-orange-950/15',
    accentText: 'text-orange-600 dark:text-orange-400',
    dot: 'bg-orange-500',
  },
  z5: {
    barBg: 'bg-rose-500 hover:bg-rose-600',
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    cardBorder: 'border-rose-200 dark:border-rose-900/70',
    cardBg: 'bg-rose-50/40 dark:bg-rose-950/15',
    accentText: 'text-rose-600 dark:text-rose-400',
    dot: 'bg-rose-500',
  },
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

export default function HeartRateZoneCalculator() {
  const { language } = useI18n()

  const [age, setAge] = useState<string>('30')
  const [restingHr, setRestingHr] = useState<string>('60')
  const [formula, setFormula] = useState<MaxHrFormula>('fox')
  const [customMaxHr, setCustomMaxHr] = useState<string>('')
  const [activeZoneId, setActiveZoneId] = useState<HeartRateZoneId | null>(null)

  const result = useMemo(
    () =>
      calculateHeartRateZones({
        age,
        restingHr,
        formula,
        customMaxHr,
      }),
    [age, restingHr, formula, customMaxHr]
  )

  const formulaPreview = useMemo(() => {
    const parsedAge = Number(age.trim())
    if (!Number.isFinite(parsedAge) || parsedAge < MIN_AGE || parsedAge > MAX_AGE) {
      return null
    }
    return calculateFormulaMaxHr(parsedAge, formula)
  }, [age, formula])

  const ageSliderValue = useMemo(() => {
    const n = Number(age)
    return Number.isFinite(n) ? clamp(Math.round(n), MIN_AGE, MAX_AGE) : 30
  }, [age])

  const restingSliderValue = useMemo(() => {
    const n = Number(restingHr)
    return Number.isFinite(n) ? clamp(Math.round(n), 30, 120) : 60
  }, [restingHr])

  const maxHrSliderValue = useMemo(() => {
    const custom = customMaxHr.trim()
    if (custom) {
      const n = Number(custom)
      if (Number.isFinite(n)) return clamp(Math.round(n), 100, 230)
    }
    if (formulaPreview) {
      return clamp(formulaPreview.rounded, 100, 230)
    }
    return 190
  }, [customMaxHr, formulaPreview])

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Heart Rate & Age Parameters',
        presetsLabel: 'Quick Scenarios',
        presetNames: {
          daily_runner: 'Age 30 · RHR 60 (Regular Runner)',
          endurance_athlete: 'Age 26 · RHR 48 · Tested 194',
          fat_burn_beginner: 'Age 45 · RHR 70 (Fat-Burn Starter)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Summary',
        formulaLabel: 'Max Heart Rate Formula',
        formulas: {
          fox: {
            title: '220 − Age',
            subtitle: 'Classic Fox formula (general fitness)',
          },
          tanaka: {
            title: '208 − 0.7 × Age',
            subtitle: 'Tanaka formula (more accurate for adults & seniors)',
          },
        } as Record<MaxHrFormula, { title: string; subtitle: string }>,
        ageLabel: 'Age',
        ageUnit: 'yrs',
        ageHint: `${MIN_AGE}–${MAX_AGE} yrs`,
        restingHrLabel: 'Resting Heart Rate (RHR)',
        restingHrUnit: 'bpm',
        restingHrHint: 'Typical 50–80 bpm',
        customMaxHrLabel: 'Measured Max HR (Optional)',
        customMaxHrPlaceholder: (est: number | null) =>
          est !== null ? `Auto: ${est} bpm` : 'Leave blank for formula',
        customMaxHrHint: 'Overrides formula when filled',
        useFormulaBtn: 'Use Formula',
        cardMaxHrTitle: 'Maximum Heart Rate (HRmax)',
        cardMaxHrSourceManual: 'Using measured HRmax',
        cardMaxHrSourceFormula: (f: MaxHrFormula) =>
          f === 'fox' ? 'Formula: 220 − Age' : 'Formula: 208 − 0.7 × Age',
        cardMaxHrFormulaCompare: (est: number) => `Formula estimate: ${est} bpm`,
        cardRestingHrTitle: 'Resting Heart Rate (RHR)',
        restingLevelGood: 'Strong aerobic baseline (< 60 bpm)',
        restingLevelNormal: 'Normal adult range (60–80 bpm)',
        restingLevelHigh: 'Slightly elevated (> 80 bpm)',
        cardHrrTitle: 'Heart Rate Reserve (HRR)',
        cardHrrSub: 'HRmax − RHR (Karvonen base)',
        barTitle: '5 Training Zones (Karvonen %HRR)',
        barSubtitle:
          'Hover or click a segment to highlight the corresponding zone card',
        intensityLabel: 'Intensity (%HRR)',
        pctMaxRefLabel: '%HRmax ref',
        zoneDetails: {
          z1: {
            name: 'Z1 · Recovery',
            purpose: 'Active recovery & warm-up / cool-down',
            advice:
              'Very light effort, easy full-sentence conversation. Promotes circulation and clears metabolic fatigue without adding training stress.',
          },
          z2: {
            name: 'Z2 · Aerobic Base',
            purpose: 'Fat oxidation, mitochondrial density & endurance base',
            advice:
              'Comfortable steady pace (talk test: 4–5 words easily). Ideal for 30–90+ min fat-burn walks, easy runs, and base cycling.',
          },
          z3: {
            name: 'Z3 · Aerobic Endurance',
            purpose: 'Cardiopulmonary efficiency & marathon tempo stamina',
            advice:
              'Moderate-hard effort (short phrases only). Strengthens stroke volume and aerobic power; common for steady-state tempo runs.',
          },
          z4: {
            name: 'Z4 · Lactate Threshold',
            purpose: 'Raise lactate clearance & sustained race pace',
            advice:
              'Hard, controlled effort (few words at a time). Best for 10–30 min threshold blocks or cruise intervals to push speed endurance.',
          },
          z5: {
            name: 'Z5 · VO2 Max',
            purpose: 'Peak oxygen uptake & anaerobic speed capacity',
            advice:
              'Maximum sustainable effort for 1–5 min intervals (no talking). Requires thorough warm-up and adequate recovery between reps.',
          },
        } as Record<
          HeartRateZoneId,
          { name: string; purpose: string; advice: string }
        >,
        guideTitle: 'How the Karvonen Formula Works',
        guideText:
          'Unlike simple %HRmax methods, the Karvonen formula factors in your resting heart rate (RHR) via Heart Rate Reserve (HRR = HRmax − RHR): Target HR = RHR + HRR × Intensity%. This adapts training zones to your actual cardiovascular fitness.',
        disclaimerText:
          'For fitness planning reference only, not medical advice. Stop exercising and consult a doctor if you feel dizziness, chest pain, or abnormal palpitations.',
        errors: {
          invalid_age: `Please enter a valid age between ${MIN_AGE} and ${MAX_AGE} years (0 or negative values are not allowed).`,
          invalid_resting_hr: `Please enter a valid resting heart rate (≥ ${MIN_RESTING_HR} bpm, 0 or negative values are not allowed).`,
          invalid_max_hr: `Please enter a valid measured max heart rate between ${MIN_MANUAL_MAX_HR} and ${MAX_MANUAL_MAX_HR} bpm.`,
          resting_hr_gte_max_hr:
            'Resting heart rate must be lower than maximum heart rate (RHR < HRmax). Please adjust your inputs.',
        } as Record<HeartRateZoneErrorCode, string>,
        reportTitle: 'Heart Rate Zone Summary (Karvonen)',
        reportAge: 'Age',
        reportSourceFormula: (f: MaxHrFormula) =>
          f === 'fox' ? '220 − Age' : '208 − 0.7 × Age',
        reportSourceManual: 'Measured HRmax',
        reportMaxHr: 'Max HR',
        reportRestingHr: 'Resting HR',
        reportHrr: 'Heart Rate Reserve',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: '年齢・心拍数パラメータ',
        presetsLabel: 'クイック例',
        presetNames: {
          daily_runner: '30歳 · 安静時 60 (一般ランナー)',
          endurance_athlete: '26歳 · 安静時 48 · 実測 194',
          fat_burn_beginner: '45歳 · 安静時 70 (脂肪燃焼入門)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        formulaLabel: '最大心拍数の計算式',
        formulas: {
          fox: {
            title: '220 − 年齢',
            subtitle: '標準式（一般的な目安）',
          },
          tanaka: {
            title: '208 − 0.7 × 年齢',
            subtitle: 'Tanaka 式（中高年・持久系に適合）',
          },
        } as Record<MaxHrFormula, { title: string; subtitle: string }>,
        ageLabel: '年齢',
        ageUnit: '歳',
        ageHint: `${MIN_AGE}–${MAX_AGE} 歳`,
        restingHrLabel: '安静時心拍数 (RHR)',
        restingHrUnit: 'bpm',
        restingHrHint: '目安 50–80 bpm',
        customMaxHrLabel: '実測最大心拍数（任意）',
        customMaxHrPlaceholder: (est: number | null) =>
          est !== null ? `自動計算: ${est} bpm` : '空欄で計算式を使用',
        customMaxHrHint: '入力時は計算式より優先',
        useFormulaBtn: '計算式に戻す',
        cardMaxHrTitle: '最大心拍数 (HRmax)',
        cardMaxHrSourceManual: '実測値を使用中',
        cardMaxHrSourceFormula: (f: MaxHrFormula) =>
          f === 'fox' ? '計算式: 220 − 年齢' : '計算式: 208 − 0.7 × 年齢',
        cardMaxHrFormulaCompare: (est: number) => `計算式による推定: ${est} bpm`,
        cardRestingHrTitle: '安静時心拍数 (RHR)',
        restingLevelGood: '良好な有酸素ベース (< 60 bpm)',
        restingLevelNormal: '一般的な成人の範囲 (60–80 bpm)',
        restingLevelHigh: 'やや高め (> 80 bpm)',
        cardHrrTitle: '予備心拍数 (HRR)',
        cardHrrSub: 'HRmax − RHR（カルボーネン法基準）',
        barTitle: '5つのトレーニングゾーン（カルボーネン法）',
        barSubtitle: 'バーをクリックまたはホバーすると該当ゾーンカードが強調表示されます',
        intensityLabel: '強度 (%HRR)',
        pctMaxRefLabel: '最大心拍比参考',
        zoneDetails: {
          z1: {
            name: 'Z1 · リカバリー',
            purpose: '疲労回復・ウォームアップ・クールダウン',
            advice:
              '会話が楽にできる非常に軽い負荷。血流を促し疲労物質の除去を助けるため、休養日やリカバリージョグに最適です。',
          },
          z2: {
            name: 'Z2 · 有酸素ベース',
            purpose: '脂肪燃焼・毛細血管発達・基礎持久力向上',
            advice:
              '無理なく続けられるペース（短い会話が可能）。30〜90分のLSDや有酸素脂肪燃焼トレーニングの主軸になります。',
          },
          z3: {
            name: 'Z3 · 有酸素持久力',
            purpose: '心肺効率の向上・テンポ走スタミナ強化',
            advice:
              'ややきつい強度（短いフレーズのみ会話可能）。心拍出量を高め、ミドル〜ロングの持久走ペースを安定させます。',
          },
          z4: {
            name: 'Z4 · 乳酸性作業閾値',
            purpose: '乳酸処理能力の向上・レースペース強化',
            advice:
              'かなりきつい強度（会話困難）。10〜30分の閾値走やクルーズインターバルでスピード持久力を引き上げます。',
          },
          z5: {
            name: 'Z5 · 最大酸素摂取量',
            purpose: 'VO2max 向上・無酸素スピード限界突破',
            advice:
              '1〜5分程度の高強度インターバル向け最大努力領域。十分なウォームアップとセット間の休息が必要です。',
          },
        } as Record<
          HeartRateZoneId,
          { name: string; purpose: string; advice: string }
        >,
        guideTitle: 'カルボーネン法（Karvonen）の計算式',
        guideText:
          '単純な最大心拍数比ではなく、安静時心拍数を差し引いた予備心拍数（HRR = HRmax − RHR）を用いて「目標心拍数 = 安静時心拍数 + 予備心拍数 × 運動強度(%)」で算出するため、個人の心肺レベルに即したゾーンが得られます。',
        disclaimerText:
          '本ツールの数値はトレーニング計画の参考用であり、医療診断の代替ではありません。胸痛やめまいなど体調に異変を感じた場合は直ちに運動を中止してください。',
        errors: {
          invalid_age: `年齢は ${MIN_AGE}〜${MAX_AGE} 歳の有効な数値を入力してください（0や負数は不可）。`,
          invalid_resting_hr: `安静時心拍数は ${MIN_RESTING_HR} bpm 以上の有効な数値を入力してください（0や負数は不可）。`,
          invalid_max_hr: `実測最大心拍数は ${MIN_MANUAL_MAX_HR}〜${MAX_MANUAL_MAX_HR} bpm の範囲で入力してください。`,
          resting_hr_gte_max_hr:
            '安静時心拍数は最大心拍数より低くする必要があります（安静時心拍数 < 最大心拍数）。入力値を確認してください。',
        } as Record<HeartRateZoneErrorCode, string>,
        reportTitle: '心拍数トレーニングゾーン結果（カルボーネン法）',
        reportAge: '年齢',
        reportSourceFormula: (f: MaxHrFormula) =>
          f === 'fox' ? '220 − 年齢' : '208 − 0.7 × 年齢',
        reportSourceManual: '実測値',
        reportMaxHr: '最大心拍数',
        reportRestingHr: '安静時心拍数',
        reportHrr: '予備心拍数',
      }
    }

    // zh-CN default
    return {
      inputTitle: '年龄与心率参数设置',
      presetsLabel: '常用预设',
      presetNames: {
        daily_runner: '30岁 · 静息60（日常跑者）',
        endurance_athlete: '26岁 · 静息48 · 实测194',
        fat_burn_beginner: '45岁 · 静息70（减脂入门）',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制结果摘要',
      formulaLabel: '最大心率估算公式',
      formulas: {
        fox: {
          title: '220 − 年龄',
          subtitle: '经典通用公式（适合大众健身参考）',
        },
        tanaka: {
          title: '208 − 0.7 × 年龄',
          subtitle: 'Tanaka 公式（对成年人及中老年更准确）',
        },
      } as Record<MaxHrFormula, { title: string; subtitle: string }>,
      ageLabel: '年龄',
      ageUnit: '岁',
      ageHint: `${MIN_AGE}–${MAX_AGE} 岁`,
      restingHrLabel: '静息心率 (RHR)',
      restingHrUnit: 'bpm',
      restingHrHint: '常见 50–80 bpm',
      customMaxHrLabel: '实测最大心率（可选）',
      customMaxHrPlaceholder: (est: number | null) =>
        est !== null ? `留空则用公式 (${est})` : '留空则按公式估算',
      customMaxHrHint: '填写后将覆盖公式结果',
      useFormulaBtn: '改用公式',
      cardMaxHrTitle: '最大心率 (HRmax)',
      cardMaxHrSourceManual: '当前使用手动实测值',
      cardMaxHrSourceFormula: (f: MaxHrFormula) =>
        f === 'fox' ? '公式：220 − 年龄' : '公式：208 − 0.7 × 年龄',
      cardMaxHrFormulaCompare: (est: number) => `公式估算值：${est} bpm`,
      cardRestingHrTitle: '静息心率 (RHR)',
      restingLevelGood: '有氧基础较好（< 60 bpm）',
      restingLevelNormal: '成年人常见范围（60–80 bpm）',
      restingLevelHigh: '略高于常见均值（> 80 bpm）',
      cardHrrTitle: '储备心率 (HRR)',
      cardHrrSub: 'HRmax − RHR（卡沃南公式基数）',
      barTitle: '5 大训练心率区间分布（卡沃南储备心率法）',
      barSubtitle: '悬停或点击任意色段可高亮对应训练区间卡片',
      intensityLabel: '储备心率强度',
      pctMaxRefLabel: '最大心率参考',
      zoneDetails: {
        z1: {
          name: 'Z1 · 恢复区',
          purpose: '热身放松与主动恢复，促进血液循环与代谢清除',
          advice:
            '体感非常轻松，可完整流畅交谈。适合训练前热身、跑后冷身、休跑日低强度恢复散步或轻松骑行。',
        },
        z2: {
          name: 'Z2 · 有氧基础区',
          purpose: '高效燃脂、增加毛细血管密度与有氧耐力根基',
          advice:
            '体感舒适稳定（可说 4–5 字短句）。跑步/骑行减脂与长距离慢跑（LSD）的黄金区间，建议占周跑量 70% 左右。',
        },
        z3: {
          name: 'Z3 · 有氧耐力区',
          purpose: '提升心肺泵血效率与持续有氧输出能力',
          advice:
            '体感微喘但可持续（仅能断续说短词）。用于强化有氧耐力、马拉松节奏跑与中等强度心肺训练。',
        },
        z4: {
          name: 'Z4 · 乳酸阈值区',
          purpose: '提高乳酸清除速率与高配速持续作战能力',
          advice:
            '体感较吃力（难以连续说话）。适合 10–30 分钟乳酸阈值巡航跑或长间歇训练，有效突破配速瓶颈。',
        },
        z5: {
          name: 'Z5 · 最大摄氧区',
          purpose: '冲击最大摄氧量（VO2max）与极限无氧速度',
          advice:
            '极高强度（只能坚持 1–5 分钟），适合 400m–1000m 间歇冲刺。需充分热身并保证组间恢复时间。',
        },
      } as Record<
        HeartRateZoneId,
        { name: string; purpose: string; advice: string }
      >,
      guideTitle: '卡沃南公式（Karvonen）原理说明',
      guideText:
        '相比直接按最大心率百分比计算，卡沃南公式引入静息心率得到储备心率（HRR = 最大心率 − 静息心率），按「目标心率 = 静息心率 + 储备心率 × 训练强度%」推算区间，能更准确反映个人心肺体能水平。',
      disclaimerText:
        '结果仅作日常运动与耐力训练规划参考，不构成医疗诊断。若运动中出现胸闷、头晕或心律异常，请立即停止并就医。',
      errors: {
        invalid_age: `请输入有效年龄（${MIN_AGE}–${MAX_AGE} 岁，不可为 0 或负数）。`,
        invalid_resting_hr: `请输入有效静息心率（需 ≥ ${MIN_RESTING_HR} bpm，不可为 0 或负数）。`,
        invalid_max_hr: `请输入有效的实测最大心率（${MIN_MANUAL_MAX_HR}–${MAX_MANUAL_MAX_HR} bpm）。`,
        resting_hr_gte_max_hr:
          '静息心率必须小于最大心率（静息心率 < 最大心率），请检查输入值。',
      } as Record<HeartRateZoneErrorCode, string>,
      reportTitle: '心率训练区间计算结果（卡沃南公式）',
      reportAge: '年龄',
      reportSourceFormula: (f: MaxHrFormula) =>
        f === 'fox' ? '220 − 年龄' : '208 − 0.7 × 年龄',
      reportSourceManual: '手动实测最大心率',
      reportMaxHr: '最大心率',
      reportRestingHr: '静息心率',
      reportHrr: '储备心率',
    }
  }, [language])

  const summaryText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const sourceText =
      d.maxHrSource === 'manual'
        ? ui.reportSourceManual
        : ui.reportSourceFormula(d.formula)
    const lines = [
      ui.reportTitle,
      `${ui.reportAge}: ${d.age} | ${ui.reportRestingHr}: ${d.restingHr} bpm | ${ui.reportMaxHr}: ${d.maxHr} bpm (${sourceText}) | ${ui.reportHrr}: ${d.heartRateReserve} bpm`,
      '',
      ...d.zones.map(z => {
        const info = ui.zoneDetails[z.id]
        return `${info.name} (${z.minPct}%–${z.maxPct}% HRR): ${z.minBpm}–${z.maxBpm} bpm | ${info.purpose}`
      }),
    ]
    return lines.join('\n')
  }, [result, ui])

  const applyPreset = (preset: QuickPreset) => {
    setAge(preset.age)
    setRestingHr(preset.restingHr)
    setFormula(preset.formula)
    setCustomMaxHr(preset.customMaxHr)
    setActiveZoneId(null)
  }

  const handleReset = () => {
    applyPreset(QUICK_PRESETS[0])
  }

  const calcError = 'error' in result ? result.error : null
  const calcData = 'data' in result ? result.data : null

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-rose-500" />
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
              <CopyButton text={summaryText} label={ui.copySummary} />
            </div>
          </div>

          {/* Quick Scenarios */}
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

          {/* Formula Selector */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.formulaLabel}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['fox', 'tanaka'] as const).map(key => {
                const active = formula === key && !customMaxHr.trim()
                const formulaOnlySelected = formula === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFormula(key)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      formulaOnlySelected
                        ? active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                          : 'border-brand-400/70 bg-brand-50/30 dark:bg-brand-950/15'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-brand-400 dark:hover:border-brand-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                        {ui.formulas[key].title}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          formulaOnlySelected
                            ? 'bg-brand-500'
                            : 'bg-gray-300 dark:bg-gray-700'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {ui.formulas[key].subtitle}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Age, Resting HR, Optional Measured Max HR */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
            {/* Age */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="hrz-age" className="label text-xs mb-0">
                  {ui.ageLabel}
                </label>
                <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                  {ui.ageHint}
                </span>
              </div>
              <div className="relative">
                <input
                  id="hrz-age"
                  type="number"
                  min={MIN_AGE}
                  max={MAX_AGE}
                  step={1}
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  className={`input-field font-mono pr-12 ${
                    calcError === 'invalid_age'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.ageUnit}
                </span>
              </div>
              <input
                aria-label={`${ui.ageLabel} slider`}
                type="range"
                min={MIN_AGE}
                max={MAX_AGE}
                step={1}
                value={ageSliderValue}
                onChange={e => setAge(e.target.value)}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Resting HR */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="hrz-rhr" className="label text-xs mb-0">
                  {ui.restingHrLabel}
                </label>
                <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                  {ui.restingHrHint}
                </span>
              </div>
              <div className="relative">
                <input
                  id="hrz-rhr"
                  type="number"
                  min={MIN_RESTING_HR}
                  max={MAX_MANUAL_MAX_HR}
                  step={1}
                  value={restingHr}
                  onChange={e => setRestingHr(e.target.value)}
                  className={`input-field font-mono pr-12 ${
                    calcError === 'invalid_resting_hr' ||
                    calcError === 'resting_hr_gte_max_hr'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {ui.restingHrUnit}
                </span>
              </div>
              <input
                aria-label={`${ui.restingHrLabel} slider`}
                type="range"
                min={30}
                max={120}
                step={1}
                value={restingSliderValue}
                onChange={e => setRestingHr(e.target.value)}
                className="w-full accent-brand-600 cursor-pointer"
              />
            </div>

            {/* Optional Measured Max HR */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hrz-maxhr" className="label text-xs mb-0">
                  {ui.customMaxHrLabel}
                </label>
                {customMaxHr.trim() ? (
                  <button
                    type="button"
                    onClick={() => setCustomMaxHr('')}
                    className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    {ui.useFormulaBtn}
                  </button>
                ) : (
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {ui.customMaxHrHint}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="hrz-maxhr"
                  type="number"
                  min={MIN_MANUAL_MAX_HR}
                  max={MAX_MANUAL_MAX_HR}
                  step={1}
                  value={customMaxHr}
                  placeholder={ui.customMaxHrPlaceholder(
                    formulaPreview ? formulaPreview.rounded : null
                  )}
                  onChange={e => setCustomMaxHr(e.target.value)}
                  className={`input-field font-mono pr-12 ${
                    calcError === 'invalid_max_hr' ||
                    calcError === 'resting_hr_gte_max_hr'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  bpm
                </span>
              </div>
              <input
                aria-label={`${ui.customMaxHrLabel} slider`}
                type="range"
                min={100}
                max={230}
                step={1}
                value={maxHrSliderValue}
                onChange={e => setCustomMaxHr(e.target.value)}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Validation Error Alert */}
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
            {/* Top Summary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardMaxHrTitle}
                  </span>
                  <Flame className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-rose-600 dark:text-rose-400">
                  {calcData.maxHr}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    bpm
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {calcData.maxHrSource === 'manual'
                    ? `${ui.cardMaxHrSourceManual} · ${ui.cardMaxHrFormulaCompare(calcData.formulaMaxHr)}`
                    : ui.cardMaxHrSourceFormula(calcData.formula)}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardRestingHrTitle}
                  </span>
                  <Activity className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {calcData.restingHr}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    bpm
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {calcData.restingHr < 60
                    ? ui.restingLevelGood
                    : calcData.restingHr <= 80
                      ? ui.restingLevelNormal
                      : ui.restingLevelHigh}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardHrrTitle}
                  </span>
                  <Gauge className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.heartRateReserve}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    bpm
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardHrrSub}
                </p>
              </div>
            </div>

            {/* 5-Zone Colored Segmented Bar */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.barTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.barSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 rounded-xl overflow-hidden">
                {calcData.zones.map(zone => {
                  const style = ZONE_STYLES[zone.id]
                  const isSelected = activeZoneId === zone.id
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onMouseEnter={() => setActiveZoneId(zone.id)}
                      onMouseLeave={() => setActiveZoneId(null)}
                      onClick={() =>
                        setActiveZoneId(prev =>
                          prev === zone.id ? null : zone.id
                        )
                      }
                      className={`${style.barBg} text-white px-3 py-3 text-left sm:text-center transition-all flex sm:flex-col items-center justify-between sm:justify-center gap-1 rounded-lg sm:rounded-none first:sm:rounded-l-xl last:sm:rounded-r-xl ${
                        isSelected
                          ? 'ring-2 ring-offset-2 ring-gray-900 dark:ring-white dark:ring-offset-gray-900 scale-[1.01]'
                          : ''
                      }`}
                    >
                      <span className="text-xs font-bold tracking-wide">
                        {zone.code} · {zone.minPct}–{zone.maxPct}%
                      </span>
                      <span className="text-sm sm:text-base font-extrabold font-mono">
                        {zone.minBpm}–{zone.maxBpm}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Scale ticks */}
              <div className="hidden sm:flex items-center justify-between text-[11px] font-mono text-gray-400 dark:text-gray-500 px-1">
                <span>50% ({calcData.zones[0].minBpm} bpm)</span>
                <span>60% ({calcData.zones[1].minBpm} bpm)</span>
                <span>70% ({calcData.zones[2].minBpm} bpm)</span>
                <span>80% ({calcData.zones[3].minBpm} bpm)</span>
                <span>90% ({calcData.zones[4].minBpm} bpm)</span>
                <span>100% ({calcData.maxHr} bpm)</span>
              </div>
            </div>

            {/* 5 Zone Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {calcData.zones.map(zone => {
                const style = ZONE_STYLES[zone.id]
                const detail = ui.zoneDetails[zone.id]
                const isHighlighted = activeZoneId === zone.id
                return (
                  <div
                    key={zone.id}
                    className={`card p-5 space-y-3 border transition-all ${style.cardBorder} ${style.cardBg} ${
                      isHighlighted
                        ? 'ring-2 ring-brand-500 shadow-md'
                        : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-semibold ${style.badge}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                        {detail.name}
                      </span>
                      <span className="text-xs font-mono font-medium text-gray-500 dark:text-gray-400">
                        {ui.intensityLabel}: {zone.minPct}%–{zone.maxPct}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div
                        className={`text-2xl sm:text-3xl font-extrabold font-mono ${style.accentText}`}
                      >
                        {zone.minBpm} – {zone.maxBpm}{' '}
                        <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                          bpm
                        </span>
                      </div>
                      <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {ui.pctMaxRefLabel}: {zone.pctMaxMinBpm}–{zone.pctMaxMaxBpm}{' '}
                        bpm
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                        {detail.purpose}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        {detail.advice}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        ) : null}

        {/* Formula Guide & Health Disclaimer */}
        <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/60 flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              {ui.guideTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.guideText}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
              {ui.disclaimerText}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
