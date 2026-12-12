import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BAC_DRINK_PRESETS,
  MAX_CUSTOM_GRAMS,
  MAX_DRINK_COUNT,
  MAX_DURATION_HOURS,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  METABOLISM_RATE_PERMILLE_PER_HOUR,
  MIN_DURATION_HOURS,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  WIDMARK_R,
  calculateBac,
  convertWeight,
  type BacErrorCode,
  type BacGender,
  type BacLevelId,
  type BacWeightUnit,
  type DrinkPresetId,
} from '../../lib/bloodAlcoholCalculator'
import {
  AlertTriangle,
  Beer,
  Clock,
  Info,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Wine,
} from 'lucide-react'

interface QuickPreset {
  id: 'dinner_beer' | 'two_wine' | 'baijiu_toast' | 'sake_izakaya'
  gender: BacGender
  weightUnit: BacWeightUnit
  weight: string
  durationHours: string
  drinks: Record<DrinkPresetId, string>
  customAlcoholGrams: string
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'dinner_beer',
    gender: 'male',
    weightUnit: 'kg',
    weight: '70',
    durationHours: '1',
    drinks: { beer: '2', wine: '0', baijiu: '0', sake: '0' },
    customAlcoholGrams: '0',
  },
  {
    id: 'two_wine',
    gender: 'female',
    weightUnit: 'kg',
    weight: '55',
    durationHours: '1.5',
    drinks: { beer: '0', wine: '2', baijiu: '0', sake: '0' },
    customAlcoholGrams: '0',
  },
  {
    id: 'baijiu_toast',
    gender: 'male',
    weightUnit: 'kg',
    weight: '75',
    durationHours: '2',
    drinks: { beer: '0', wine: '0', baijiu: '2', sake: '0' },
    customAlcoholGrams: '0',
  },
  {
    id: 'sake_izakaya',
    gender: 'male',
    weightUnit: 'lb',
    weight: '155',
    durationHours: '1',
    drinks: { beer: '1', wine: '0', baijiu: '0', sake: '1' },
    customAlcoholGrams: '0',
  },
] as const

const DEFAULT_PRESET = QUICK_PRESETS[0]

const DURATION_SHORTCUTS = ['0', '0.5', '1', '2', '3', '4'] as const

const LEVEL_STYLES: Record<
  BacLevelId,
  { badge: string; bar: string; text: string; border: string }
> = {
  sober: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-900',
  },
  minimal: {
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
    border: 'border-sky-200 dark:border-sky-900',
  },
  mild: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-900',
  },
  moderate: {
    badge:
      'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    border: 'border-orange-200 dark:border-orange-900',
  },
  high: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-200 dark:border-rose-900',
  },
  severe: {
    badge:
      'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800',
    bar: 'bg-red-600',
    text: 'text-red-600 dark:text-red-400',
    border: 'border-red-300 dark:border-red-900',
  },
}

const SCALE_MAX_PERMILLE = 2.0

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function formatDurationMinutes(
  totalMinutes: number,
  language: string
): string {
  if (totalMinutes <= 0) {
    if (language === 'en-US') return '0 min'
    if (language === 'ja-JP') return '0分'
    return '0 分钟'
  }
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  if (language === 'en-US') {
    if (h === 0) return `${m} min`
    if (m === 0) return `${h} h`
    return `${h} h ${m} min`
  }
  if (language === 'ja-JP') {
    if (h === 0) return `${m}分`
    if (m === 0) return `${h}時間`
    return `${h}時間${m}分`
  }
  if (h === 0) return `${m} 分钟`
  if (m === 0) return `${h} 小时`
  return `${h} 小时 ${m} 分钟`
}

export default function BloodAlcoholCalculator() {
  const { language } = useI18n()

  const [gender, setGender] = useState<BacGender>(DEFAULT_PRESET.gender)
  const [weightUnit, setWeightUnit] = useState<BacWeightUnit>(
    DEFAULT_PRESET.weightUnit
  )
  const [weightInput, setWeightInput] = useState<string>(DEFAULT_PRESET.weight)
  const [durationInput, setDurationInput] = useState<string>(
    DEFAULT_PRESET.durationHours
  )
  const [drinkInputs, setDrinkInputs] = useState<Record<DrinkPresetId, string>>(
    { ...DEFAULT_PRESET.drinks }
  )
  const [customGramsInput, setCustomGramsInput] = useState<string>(
    DEFAULT_PRESET.customAlcoholGrams
  )
  const [activePresetId, setActivePresetId] = useState<
    QuickPreset['id'] | null
  >(DEFAULT_PRESET.id)

  const ui = useMemo(() => {
    const minW = weightUnit === 'kg' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
    const maxW = weightUnit === 'kg' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB

    if (language === 'en-US') {
      return {
        warningTitle: 'Strict Safety Notice — Rough Estimate Only · Do Not Drive After Drinking',
        warningBody:
          'This tool provides a rough theoretical estimate based on the Widmark formula. Individual alcohol absorption and metabolism vary widely by food intake, liver enzymes, genetics, hydration, and medications. Never use this result to judge whether it is safe or legal to drive. Do not drink and drive.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          dinner_beer: '70 kg Male · 2 Beers (1h)',
          two_wine: '55 kg Female · 2 Glasses Wine (1.5h)',
          baijiu_toast: '75 kg Male · 2 Shots Baijiu (2h)',
          sake_izakaya: '155 lb Male · Beer + Sake (1h)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        inputTitle: 'Body & Drinking Parameters',
        genderLabel: 'Sex (Widmark r)',
        maleLabel: `Male (r = ${WIDMARK_R.male})`,
        femaleLabel: `Female (r = ${WIDMARK_R.female})`,
        weightLabel: 'Body Weight',
        weightRangeHint: `${minW}–${maxW} ${weightUnit}`,
        convertedWeight: (val: number, unit: BacWeightUnit) =>
          `≈ ${val} ${unit}`,
        durationLabel: 'Time Since First Drink',
        durationUnit: 'h',
        durationHint: `${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS} h (avg metabolism ~${METABOLISM_RATE_PERMILLE_PER_HOUR}‰/h)`,
        drinksTitle: 'Common Drink Presets (Approximate Values)',
        drinksNote:
          'Alcohol content below is an approximate reference; actual ABV and serving size vary by brand and pour.',
        drinkNames: {
          beer: {
            name: 'Beer',
            spec: 'Approx. 5% · 330 ml',
            unit: 'bottle/can',
          },
          wine: {
            name: 'Red Wine',
            spec: 'Approx. 12% · 150 ml',
            unit: 'glass',
          },
          baijiu: {
            name: 'Baijiu / Spirits',
            spec: 'Approx. 40% · 50 ml',
            unit: 'shot/cup',
          },
          sake: {
            name: 'Sake',
            spec: 'Approx. 15% · 180 ml',
            unit: 'go/cup',
          },
        } as Record<DrinkPresetId, { name: string; spec: string; unit: string }>,
        approxGramsLabel: (g: number) => `≈ ${g} g alcohol`,
        customGramsLabel: 'Custom Pure Alcohol (g)',
        customGramsHint: `0–${MAX_CUSTOM_GRAMS} g (optional extra or direct entry)`,
        heroTitle: 'Estimated Current BAC',
        permilleLabel: 'Per Mille (‰ / g·L⁻¹)',
        percentLabel: 'Percent (% / g·100mL⁻¹)',
        mgLabel: 'mg / 100 mL',
        totalAlcoholLabel: 'Total Alcohol Intake',
        peakBacLabel: 'Est. Peak (without metabolism)',
        metabolizedLabel: 'Est. Metabolized So Far',
        zeroTimeLabel: 'Est. Time to Zero (from now)',
        totalZeroTimeLabel: 'Total Metabolism Time (from start)',
        alreadyZeroText: 'Estimated near 0‰ (metabolized)',
        scaleTitle: 'BAC Scale & Impairment Reference',
        scaleLegend: [
          { mark: '0‰', label: '0‰' },
          { mark: '0.2‰', label: '0.2‰ (0.02%)' },
          { mark: '0.5‰', label: '0.5‰ (0.05%)' },
          { mark: '0.8‰', label: '0.8‰ (0.08%)' },
          { mark: '1.5‰+', label: '1.5‰+' },
        ],
        levels: {
          sober: {
            name: 'Near Zero (0‰)',
            desc: 'Estimated alcohol has been metabolized; individual trace differences may still remain.',
          },
          minimal: {
            name: 'Minimal (< 0.2‰ / 0.02%)',
            desc: 'Mild relaxation or slight warmth; reaction speed can still be subtly affected.',
          },
          mild: {
            name: 'Mild Impairment (0.2–0.49‰)',
            desc: 'Judgment and attention begin to decline; 0.2‰ (20 mg/100 mL) is a common drink-driving legal threshold in many regions.',
          },
          moderate: {
            name: 'Moderate Impairment (0.5–0.79‰)',
            desc: 'Noticeably slower reaction, reduced coordination, and impaired distance/speed perception.',
          },
          high: {
            name: 'Significant Impairment (0.8–1.49‰)',
            desc: 'At or above 0.8‰ (0.08% / 80 mg/100 mL); marked loss of balance, coordination, and judgment.',
          },
          severe: {
            name: 'Severe Intoxication Risk (≥ 1.5‰)',
            desc: 'Slurred speech, unsteady gait, nausea, blackouts, or acute alcohol poisoning risk.',
          },
        } as Record<BacLevelId, { name: string; desc: string }>,
        timelineTitle: 'Estimated Metabolism Timeline (~0.15‰ / hour)',
        timelineSubtitle:
          'Shows projected BAC decay from now if no additional alcohol is consumed.',
        colOffset: 'Time From Now',
        colBacPermille: 'BAC (‰)',
        colBacPercent: 'BAC (%)',
        colMg: 'mg/100mL',
        colLevel: 'Reference State',
        nowLabel: 'Now (+0 h)',
        afterHours: (h: number) => `+${h} h`,
        zeroReached: 'Est. Zero',
        formulaTitle: 'Widmark Formula & Calculation Notes',
        formulaLines: [
          'Widmark Formula: BAC (‰) = Alcohol (g) / (r × Weight_kg) − 0.15 × t; BAC (%) = BAC (‰) / 10.',
          `Distribution factor r: ${WIDMARK_R.male} for males, ${WIDMARK_R.female} for females (higher body fat lowers water ratio and raises BAC).`,
          'Pure alcohol (g) = Volume (mL) × ABV × 0.789 g/mL (ethanol density).',
          `Assumed average elimination rate: ~${METABOLISM_RATE_PERMILLE_PER_HOUR}‰ per hour (~0.015%/h). Empty stomach drinking, liver function, and genetics can cause large deviations.`,
        ],
        errors: {
          invalid_gender: 'Please select a valid sex option.',
          invalid_weight_unit: 'Unsupported weight unit.',
          invalid_weight: 'Please enter a valid numeric body weight.',
          weight_out_of_range: `Body weight must be between ${minW} and ${maxW} ${weightUnit}.`,
          invalid_duration: 'Please enter a valid drinking duration (hours).',
          duration_out_of_range: `Drinking duration must be between ${MIN_DURATION_HOURS} and ${MAX_DURATION_HOURS} hours.`,
          invalid_drink_count: `Drink quantities must be valid numbers between 0 and ${MAX_DRINK_COUNT}.`,
          invalid_custom_grams: `Custom alcohol grams must be between 0 and ${MAX_CUSTOM_GRAMS} g.`,
          no_alcohol_entered:
            'Please add at least one drink or enter custom alcohol grams (> 0 g) to estimate BAC.',
        } as Record<BacErrorCode, string>,
        reportTitle: 'BAC Rough Estimation Report (Reference Only)',
        reportGender: 'Sex',
        reportWeight: 'Weight',
        reportDuration: 'Duration',
        reportTotalAlcohol: 'Total Alcohol',
        reportBac: 'Estimated BAC',
        reportZeroTime: 'Est. Time to Zero',
        reportLevel: 'Reference Level',
        reportWarning:
          'WARNING: Rough Widmark estimate only. Individual differences are huge. NEVER use as a basis for driving. Do not drink and drive.',
      }
    }

    if (language === 'ja-JP') {
      return {
        warningTitle: '重要なご注意 — あくまで概算値です・飲酒運転は絶対禁止',
        warningBody:
          '本ツールは Widmark 式による理論上の概算ツールです。食事の有無、体質、肝機能、代謝速度などにより個人差が非常に大きく、実際の血中アルコール濃度とは大きく異なる場合があります。運転可否の判断根拠として絶対に使用しないでください。飲酒したら運転しないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          dinner_beer: '70 kg 男性 · ビール2本 (1時間)',
          two_wine: '55 kg 女性 · ワイン2杯 (1.5時間)',
          baijiu_toast: '75 kg 男性 · 白酒2杯 (2時間)',
          sake_izakaya: '155 lb 男性 · ビール+日本酒 (1時間)',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        inputTitle: '体格・飲酒条件の設定',
        genderLabel: '性別（Widmark 係数 r）',
        maleLabel: `男性 (r = ${WIDMARK_R.male})`,
        femaleLabel: `女性 (r = ${WIDMARK_R.female})`,
        weightLabel: '体重',
        weightRangeHint: `${minW}–${maxW} ${weightUnit}`,
        convertedWeight: (val: number, unit: BacWeightUnit) =>
          `換算 ≈ ${val} ${unit}`,
        durationLabel: '飲酒開始からの経過時間',
        durationUnit: '時間',
        durationHint: `${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS} 時間（代謝目安 約${METABOLISM_RATE_PERMILLE_PER_HOUR}‰/時）`,
        drinksTitle: 'よく飲むお酒のプリセット（目安値）',
        drinksNote:
          'アルコール度数と容量は一般的な目安値（約数）です。銘柄や注ぎ方によって実際の純アルコール量は異なります。',
        drinkNames: {
          beer: {
            name: 'ビール',
            spec: '約 5% · 330 ml',
            unit: '本/缶',
          },
          wine: {
            name: '赤ワイン',
            spec: '約 12% · 150 ml',
            unit: '杯',
          },
          baijiu: {
            name: '白酒・蒸留酒',
            spec: '約 40% · 50 ml',
            unit: '杯',
          },
          sake: {
            name: '日本酒',
            spec: '約 15% · 180 ml',
            unit: '合/杯',
          },
        } as Record<DrinkPresetId, { name: string; spec: string; unit: string }>,
        approxGramsLabel: (g: number) => `純アルコール 約 ${g} g`,
        customGramsLabel: 'カスタム純アルコール量 (g)',
        customGramsHint: `0–${MAX_CUSTOM_GRAMS} g（追加または直接入力）`,
        heroTitle: '現在の推定血中アルコール濃度 (BAC)',
        permilleLabel: 'パーミル (‰ / g·L⁻¹)',
        percentLabel: 'パーセント (% / g·100mL⁻¹)',
        mgLabel: 'mg / 100 mL',
        totalAlcoholLabel: '合計純アルコール量',
        peakBacLabel: '代謝前ピーク推定',
        metabolizedLabel: 'これまで代謝された目安',
        zeroTimeLabel: 'ゼロになるまでの目安（今から）',
        totalZeroTimeLabel: '飲酒開始からの総分解時間目安',
        alreadyZeroText: 'ほぼ 0‰（分解済み目安）',
        scaleTitle: 'BAC 水準ゲージと一般的な影響目安',
        scaleLegend: [
          { mark: '0‰', label: '0‰' },
          { mark: '0.2‰', label: '0.2‰ (0.02%)' },
          { mark: '0.5‰', label: '0.5‰ (0.05%)' },
          { mark: '0.8‰', label: '0.8‰ (0.08%)' },
          { mark: '1.5‰+', label: '1.5‰+' },
        ],
        levels: {
          sober: {
            name: 'ほぼゼロ (0‰)',
            desc: '計算上はほぼ分解された水準ですが、体調や個人差により体内に残存している場合があります。',
          },
          minimal: {
            name: '軽微な影響 (< 0.2‰ / 0.02%)',
            desc: '軽いリラックス感やほろ酔いの手前ですが、集中力や反応速度に影響が出始めることがあります。',
          },
          mild: {
            name: '軽度の影響 (0.2–0.49‰)',
            desc: '判断力・反応速度が低下し始める段階。0.2‰（20 mg/100 mL）は多くの地域で酒気帯び基準の目安となります。',
          },
          moderate: {
            name: '中等度の影響 (0.5–0.79‰)',
            desc: '運動協調性・反射神経が明らかに低下し、距離感や状況判断が鈍くなります。',
          },
          high: {
            name: '顕著な影響 (0.8–1.49‰)',
            desc: '0.8‰（0.08% / 80 mg/100 mL）以上の水準。バランス感覚や判断力が大きく損なわれます。',
          },
          severe: {
            name: '高度の中毒リスク (≥ 1.5‰)',
            desc: 'ろれつが回らない、ふらつき、吐き気、記憶障害や急性アルコール中毒のリスクが高い状態です。',
          },
        } as Record<BacLevelId, { name: string; desc: string }>,
        timelineTitle: '推定アルコール代謝タイムテーブル（約 0.15‰ / 時間）',
        timelineSubtitle:
          'これ以上飲酒しない場合の、現在時刻からの推定減少推移です。',
        colOffset: '経過時間',
        colBacPermille: 'BAC (‰)',
        colBacPercent: 'BAC (%)',
        colMg: 'mg/100mL',
        colLevel: '参考状態',
        nowLabel: '現在 (+0 時間)',
        afterHours: (h: number) => `+${h} 時間`,
        zeroReached: '0‰ 到達目安',
        formulaTitle: 'Widmark 式と計算の前提',
        formulaLines: [
          'Widmark 式：BAC (‰) = 純アルコール量 (g) ÷ (r × 体重 kg) − 0.15 × 経過時間 t；BAC (%) = BAC (‰) ÷ 10。',
          `分布係数 r：男性 ${WIDMARK_R.male}、女性 ${WIDMARK_R.female}（体脂肪率や体水分量の違いによる目安）。`,
          '純アルコール量 (g) = 飲酒量 (mL) × アルコール度数 × 0.789 g/mL（エタノール比重）。',
          `代謝速度目安：1 時間あたり約 ${METABOLISM_RATE_PERMILLE_PER_HOUR}‰（約 0.015%/時）。空腹時の飲酒、肝機能、遺伝的体質により大きく変わります。`,
        ],
        errors: {
          invalid_gender: '有効な性別を選択してください。',
          invalid_weight_unit: '未対応の体重単位です。',
          invalid_weight: '有効な数値の体重を入力してください。',
          weight_out_of_range: `体重は ${minW}〜${maxW} ${weightUnit} の範囲で入力してください。`,
          invalid_duration: '有効な飲酒経過時間（時間）を入力してください。',
          duration_out_of_range: `飲酒経過時間は ${MIN_DURATION_HOURS}〜${MAX_DURATION_HOURS} 時間の範囲で入力してください。`,
          invalid_drink_count: `飲酒数は 0〜${MAX_DRINK_COUNT} の有効な数値を入力してください。`,
          invalid_custom_grams: `カスタム純アルコール量は 0〜${MAX_CUSTOM_GRAMS} g の範囲で入力してください。`,
          no_alcohol_entered:
            'いずれかの酒類を追加するか、カスタム純アルコール量（> 0 g）を入力してください。',
        } as Record<BacErrorCode, string>,
        reportTitle: '血中アルコール濃度 (BAC) 概算レポート（参考値）',
        reportGender: '性別',
        reportWeight: '体重',
        reportDuration: '飲酒時間',
        reportTotalAlcohol: '合計純アルコール',
        reportBac: '推定 BAC',
        reportZeroTime: 'ゼロ到達目安',
        reportLevel: '参考区分',
        reportWarning:
          '注意：Widmark 式による概算であり個人差が大きいため、運転可否の判断に絶対に使用しないでください。飲酒運転厳禁。',
      }
    }

    return {
      warningTitle: '重要安全提示：仅为粗略估算 · 个体差异大 · 绝不能作为能否驾车的依据 · 饮酒不开车',
      warningBody:
        '本工具基于 Widmark 公式按平均参数估算，实际血液酒精浓度受进食情况、饮酒速度、肝脏代谢酶活性、遗传体质、药物及健康状况影响极大。计算结果严禁用于判断是否可以驾驶机动车或从事高危作业——喝酒不开车，开车不喝酒！',
      presetsLabel: '快捷预设',
      presetNames: {
        dinner_beer: '70 kg 男性 · 2 瓶啤酒 (1 小时)',
        two_wine: '55 kg 女性 · 2 杯红酒 (1.5 小时)',
        baijiu_toast: '75 kg 男性 · 2 两白酒 (2 小时)',
        sake_izakaya: '155 lb 男性 · 啤酒 + 清酒 (1 小时)',
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      inputTitle: '身体与饮酒参数',
      genderLabel: '性别（Widmark 系数 r）',
      maleLabel: `男性 (r = ${WIDMARK_R.male})`,
      femaleLabel: `女性 (r = ${WIDMARK_R.female})`,
      weightLabel: '体重',
      weightRangeHint: `${minW}–${maxW} ${weightUnit}`,
      convertedWeight: (val: number, unit: BacWeightUnit) =>
        `换算约 ${val} ${unit}`,
      durationLabel: '饮酒时长（从开始饮酒至今）',
      durationUnit: '小时',
      durationHint: `${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS} 小时（按约 ${METABOLISM_RATE_PERMILLE_PER_HOUR}‰/小时代谢估算）`,
      drinksTitle: '常见酒类预设（均为约数）',
      drinksNote:
        '以下酒精度与单杯容量均为常见约数，不同品牌、酒精度与实际倒酒量差异较大，请以实际为准。',
      drinkNames: {
        beer: {
          name: '啤酒',
          spec: '约 5% · 330 ml',
          unit: '瓶/罐',
        },
        wine: {
          name: '红酒',
          spec: '约 12% · 150 ml',
          unit: '杯',
        },
        baijiu: {
          name: '白酒',
          spec: '约 40% · 50 ml',
          unit: '杯/两',
        },
        sake: {
          name: '清酒',
          spec: '约 15% · 180 ml',
          unit: '合/杯',
        },
      } as Record<DrinkPresetId, { name: string; spec: string; unit: string }>,
      approxGramsLabel: (g: number) => `约含纯酒精 ${g} g`,
      customGramsLabel: '自定义酒精克数 (g)',
      customGramsHint: `0–${MAX_CUSTOM_GRAMS} g（可与预设叠加或单独输入）`,
      heroTitle: '当前血液酒精浓度（BAC）估算值',
      permilleLabel: '千分比 (‰ / g·L⁻¹)',
      percentLabel: '百分比 (% / g·100mL⁻¹)',
      mgLabel: '毫克/100毫升 (mg/100mL)',
      totalAlcoholLabel: '摄入纯酒精总量',
      peakBacLabel: '未代谢峰值约',
      metabolizedLabel: '已代谢约',
      zeroTimeLabel: '预计归零时间（从现在起）',
      totalZeroTimeLabel: '从开喝起完全代谢总时长约',
      alreadyZeroText: '已基本代谢归零（约 0‰）',
      scaleTitle: 'BAC 浓度标尺与常见影响分级参考',
      scaleLegend: [
        { mark: '0‰', label: '0‰' },
        { mark: '0.2‰', label: '0.2‰ (饮驾线)' },
        { mark: '0.5‰', label: '0.5‰' },
        { mark: '0.8‰', label: '0.8‰ (醉驾线)' },
        { mark: '1.5‰+', label: '1.5‰+' },
      ],
      levels: {
        sober: {
          name: '接近归零 (0‰)',
          desc: '按平均速率估算已基本代谢完，但个体残余代谢时间可能更长，仍不建议驾车。',
        },
        minimal: {
          name: '轻微影响 (< 0.2‰ / 0.02%)',
          desc: '可能出现轻微放松感，注意分配与精细动作反应仍可能受轻微影响。',
        },
        mild: {
          name: '轻度影响 (0.2–0.49‰)',
          desc: '判断力与反应速度开始下降；0.2‰（20 mg/100mL）为常见饮酒驾驶参考阈值，请勿驾车。',
        },
        moderate: {
          name: '中度影响 (0.5–0.79‰)',
          desc: '协调性、视觉追踪与注意力明显下降，制动与应急反应变慢。',
        },
        high: {
          name: '显著受损 (0.8–1.49‰)',
          desc: '已达到或超过 0.8‰（0.08% / 80 mg/100mL）常见醉酒驾驶阈值，平衡与判断严重下降。',
        },
        severe: {
          name: '高度/重度中毒风险 (≥ 1.5‰)',
          desc: '言语不清、步态不稳、恶心呕吐、记忆断片或急性酒精中毒风险，需注意安全并及时看护。',
        },
      } as Record<BacLevelId, { name: string; desc: string }>,
      timelineTitle: '预计代谢时间表（按每小时约代谢 0.15‰ 估算）',
      timelineSubtitle: '假设从现在起不再继续饮酒，各整点后的大致 BAC 下降参考。',
      colOffset: '距今时间',
      colBacPermille: 'BAC (‰)',
      colBacPercent: 'BAC (%)',
      colMg: 'mg/100mL',
      colLevel: '参考影响状态',
      nowLabel: '当前 (+0 小时)',
      afterHours: (h: number) => `+${h} 小时`,
      zeroReached: '预计归零',
      formulaTitle: 'Widmark 公式与估算说明',
      formulaLines: [
        'Widmark 公式：BAC (‰) = 纯酒精克数 (g) ÷ (r × 体重 kg) − 0.15 × 饮酒时长 t；BAC (%) = BAC (‰) ÷ 10。',
        `体液分布系数 r：男性取 ${WIDMARK_R.male}，女性取 ${WIDMARK_R.female}（体脂比例越高、体水分越少，同量酒精下 BAC 往往更高）。`,
        '纯酒精克数 (g) = 酒液容量 (mL) × 酒精度 × 0.789 g/mL（乙醇密度约数）。',
        `平均代谢速率：按每小时约代谢 ${METABOLISM_RATE_PERMILLE_PER_HOUR}‰（约 0.015%/小时）估算。空腹饮酒、熬夜疲劳、肝功能与基因差异会导致实际值与估算值偏差较大。`,
      ],
      errors: {
        invalid_gender: '请选择有效的性别选项。',
        invalid_weight_unit: '不支持的体重单位。',
        invalid_weight: '请输入有效的数字体重。',
        weight_out_of_range: `体重需在 ${minW}–${maxW} ${weightUnit} 之间。`,
        invalid_duration: '请输入有效的饮酒时长（小时）。',
        duration_out_of_range: `饮酒时长需在 ${MIN_DURATION_HOURS}–${MAX_DURATION_HOURS} 小时之间。`,
        invalid_drink_count: `各酒类数量需为 0–${MAX_DRINK_COUNT} 的有效数字。`,
        invalid_custom_grams: `自定义酒精克数需在 0–${MAX_CUSTOM_GRAMS} g 之间。`,
        no_alcohol_entered:
          '请至少选择 1 份预设酒类，或输入大于 0 g 的自定义酒精克数。',
      } as Record<BacErrorCode, string>,
      reportTitle: '血液酒精浓度（BAC）粗略估算报告',
      reportGender: '性别',
      reportWeight: '体重',
      reportDuration: '饮酒时长',
      reportTotalAlcohol: '纯酒精总量',
      reportBac: '当前估算 BAC',
      reportZeroTime: '预计归零时间',
      reportLevel: '参考影响分级',
      reportWarning:
        '免责声明：仅为 Widmark 公式粗略估算，个体差异极大，绝不能作为能否驾车的依据，饮酒不开车！',
    }
  }, [language, weightUnit])

  const result = useMemo(() => {
    const parsedDrinks: Partial<Record<DrinkPresetId, number>> = {}
    for (const preset of BAC_DRINK_PRESETS) {
      const raw = drinkInputs[preset.id].trim()
      parsedDrinks[preset.id] = raw === '' ? 0 : Number(raw)
    }

    const customRaw = customGramsInput.trim()
    const customAlcoholGrams = customRaw === '' ? 0 : Number(customRaw)

    return calculateBac({
      gender,
      weightUnit,
      weight: parseStrictNumber(weightInput),
      durationHours: parseStrictNumber(durationInput),
      drinks: parsedDrinks,
      customAlcoholGrams,
    })
  }, [
    gender,
    weightUnit,
    weightInput,
    durationInput,
    drinkInputs,
    customGramsInput,
  ])

  const handleApplyPreset = (preset: QuickPreset) => {
    setGender(preset.gender)
    setWeightUnit(preset.weightUnit)
    setWeightInput(preset.weight)
    setDurationInput(preset.durationHours)
    setDrinkInputs({ ...preset.drinks })
    setCustomGramsInput(preset.customAlcoholGrams)
    setActivePresetId(preset.id)
  }

  const handleReset = () => {
    handleApplyPreset(DEFAULT_PRESET)
  }

  const handleSwitchUnit = (nextUnit: BacWeightUnit) => {
    if (nextUnit === weightUnit) return
    const current = parseStrictNumber(weightInput)
    if (Number.isFinite(current) && current > 0) {
      const converted = convertWeight(current, weightUnit, nextUnit)
      setWeightInput(String(converted))
    } else {
      setWeightInput(nextUnit === 'kg' ? '70' : '154')
    }
    setWeightUnit(nextUnit)
    setActivePresetId(null)
  }

  const handleStepDrink = (id: DrinkPresetId, delta: number) => {
    const current = Number(drinkInputs[id].trim() || '0')
    const base = Number.isFinite(current) ? current : 0
    const next = clamp(Math.round((base + delta) * 10) / 10, 0, MAX_DRINK_COUNT)
    setDrinkInputs(prev => ({ ...prev, [id]: String(next) }))
    setActivePresetId(null)
  }

  const calcData = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const convertedWeightHint = useMemo(() => {
    const num = parseStrictNumber(weightInput)
    if (!Number.isFinite(num) || num <= 0) return null
    const targetUnit: BacWeightUnit = weightUnit === 'kg' ? 'lb' : 'kg'
    return ui.convertedWeight(
      convertWeight(num, weightUnit, targetUnit),
      targetUnit
    )
  }, [weightInput, weightUnit, ui])

  const reportText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const zeroText =
      d.minutesToZero <= 0
        ? ui.alreadyZeroText
        : formatDurationMinutes(d.minutesToZero, language)
    const genderText = d.gender === 'male' ? ui.maleLabel : ui.femaleLabel
    return [
      ui.reportTitle,
      `${ui.reportGender}: ${genderText}`,
      `${ui.reportWeight}: ${d.inputWeight} ${d.weightUnit} (${d.weightKg} kg / ${d.weightLb} lb)`,
      `${ui.reportDuration}: ${d.durationHours} ${ui.durationUnit}`,
      `${ui.reportTotalAlcohol}: ${d.totalAlcoholGrams} g`,
      `${ui.reportBac}: ${d.bacPermille.toFixed(2)}‰ (${d.bacPercent.toFixed(3)}% / ${d.bacMgPer100Ml.toFixed(0)} mg/100mL)`,
      `${ui.reportZeroTime}: ${zeroText}`,
      `${ui.reportLevel}: ${ui.levels[d.level].name}`,
      ui.reportWarning,
    ].join('\n')
  }, [calcData, ui, language])

  const markerLeftPercent = calcData
    ? clamp((calcData.bacPermille / SCALE_MAX_PERMILLE) * 100, 0, 100)
    : 0

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Safety Warning Banner */}
        <div
          role="alert"
          className="rounded-xl border-2 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-red-800 dark:text-red-200">
                {ui.warningTitle}
              </h2>
              <p className="text-xs leading-relaxed text-red-700 dark:text-red-300">
                {ui.warningBody}
              </p>
            </div>
          </div>
        </div>

        {/* Presets & Actions Bar */}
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
                  onClick={() => handleApplyPreset(preset)}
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
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-5">
            {/* Body & Time */}
            <div className="card p-5 space-y-4">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand-500" />
                {ui.inputTitle}
              </h2>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.genderLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as const).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setGender(g)
                        setActivePresetId(null)
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        gender === g
                          ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {g === 'male' ? ui.maleLabel : ui.femaleLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weight + Unit Toggle */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="bac-weight-input"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {ui.weightLabel} ({ui.weightRangeHint})
                  </label>
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {(['kg', 'lb'] as const).map(unit => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => handleSwitchUnit(unit)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                          weightUnit === unit
                            ? 'bg-brand-600 text-white'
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
                    id="bac-weight-input"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    value={weightInput}
                    onChange={e => {
                      setWeightInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className="input pr-12"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">
                    {weightUnit}
                  </span>
                </div>
                {convertedWeightHint && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {convertedWeightHint}
                  </p>
                )}
              </div>

              {/* Drinking Duration */}
              <div className="space-y-1.5">
                <label
                  htmlFor="bac-duration-input"
                  className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {ui.durationLabel}
                </label>
                <div className="relative">
                  <input
                    id="bac-duration-input"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min={MIN_DURATION_HOURS}
                    max={MAX_DURATION_HOURS}
                    value={durationInput}
                    onChange={e => {
                      setDurationInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className="input pr-14"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">
                    {ui.durationUnit}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {DURATION_SHORTCUTS.map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setDurationInput(val)
                        setActivePresetId(null)
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                        durationInput.trim() === val
                          ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-400 text-brand-700 dark:text-brand-300'
                          : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                      }`}
                    >
                      {val} {ui.durationUnit}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.durationHint}
                </p>
              </div>
            </div>

            {/* Drinks Selection */}
            <div className="card p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Beer className="w-4 h-4 text-amber-500" />
                  {ui.drinksTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.drinksNote}
                </p>
              </div>

              <div className="space-y-2.5">
                {BAC_DRINK_PRESETS.map(preset => {
                  const meta = ui.drinkNames[preset.id]
                  const rawCount = drinkInputs[preset.id]
                  const countNum = Number(rawCount)
                  const active = Number.isFinite(countNum) && countNum > 0
                  return (
                    <div
                      key={preset.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors ${
                        active
                          ? 'border-brand-300 dark:border-brand-700 bg-brand-50/40 dark:bg-brand-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Wine className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {meta.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {meta.spec}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 pl-5">
                          {ui.approxGramsLabel(preset.approxGrams)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStepDrink(preset.id, -1)}
                          aria-label={`-${meta.name}`}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={MAX_DRINK_COUNT}
                          step="0.5"
                          aria-label={meta.name}
                          value={rawCount}
                          onChange={e => {
                            setDrinkInputs(prev => ({
                              ...prev,
                              [preset.id]: e.target.value,
                            }))
                            setActivePresetId(null)
                          }}
                          className="w-14 text-center input py-1 px-1.5 text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleStepDrink(preset.id, 1)}
                          aria-label={`+${meta.name}`}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Custom Alcohol Grams */}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-1.5">
                <label
                  htmlFor="bac-custom-grams"
                  className="text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  {ui.customGramsLabel}
                </label>
                <div className="relative">
                  <input
                    id="bac-custom-grams"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_CUSTOM_GRAMS}
                    step="1"
                    value={customGramsInput}
                    onChange={e => {
                      setCustomGramsInput(e.target.value)
                      setActivePresetId(null)
                    }}
                    className="input pr-10"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">
                    g
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.customGramsHint}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7 space-y-5">
            {!calcData ? (
              <div className="card p-6 border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    {calcError ? ui.errors[calcError] : ''}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Main BAC Card */}
                <div
                  className={`card p-6 space-y-5 border ${
                    LEVEL_STYLES[calcData.level].border
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {ui.heroTitle}
                      </p>
                      <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-2">
                        <div>
                          <span
                            className={`text-4xl sm:text-5xl font-bold font-mono tracking-tight ${
                              LEVEL_STYLES[calcData.level].text
                            }`}
                          >
                            {calcData.bacPermille.toFixed(2)}‰
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {ui.permilleLabel}
                          </span>
                        </div>
                        <div className="pl-0 sm:pl-4 sm:border-l border-gray-200 dark:border-gray-800">
                          <span className="text-2xl sm:text-3xl font-bold font-mono text-gray-800 dark:text-gray-100">
                            {calcData.bacPercent.toFixed(3)}%
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {ui.percentLabel}
                          </span>
                        </div>
                        <div className="pl-0 sm:pl-4 sm:border-l border-gray-200 dark:border-gray-800">
                          <span className="text-xl font-semibold font-mono text-gray-700 dark:text-gray-200">
                            {calcData.bacMgPer100Ml.toFixed(0)}
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            {ui.mgLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                        LEVEL_STYLES[calcData.level].badge
                      }`}
                    >
                      {ui.levels[calcData.level].name}
                    </span>
                  </div>

                  {/* Level description */}
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {ui.levels[calcData.level].desc}
                  </p>

                  {/* Color Scale Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                      <span>{ui.scaleTitle}</span>
                      <span className="font-mono">
                        {calcData.bacPermille.toFixed(2)}‰
                      </span>
                    </div>
                    <div className="relative h-3.5 rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                      <div className="w-[10%] bg-sky-400" title="0–0.2‰" />
                      <div className="w-[15%] bg-amber-400" title="0.2–0.5‰" />
                      <div className="w-[15%] bg-orange-500" title="0.5–0.8‰" />
                      <div className="w-[35%] bg-rose-500" title="0.8–1.5‰" />
                      <div className="w-[25%] bg-red-700" title="1.5‰+" />
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-gray-900 dark:bg-white shadow"
                        style={{
                          left: `calc(${markerLeftPercent}% - 2px)`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                      {ui.scaleLegend.map(item => (
                        <span key={item.mark}>{item.label}</span>
                      ))}
                    </div>
                  </div>

                  {/* Summary Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-200 dark:border-gray-800">
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.totalAlcoholLabel}
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                        {calcData.totalAlcoholGrams} g
                      </div>
                    </div>
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.peakBacLabel}
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                        {calcData.peakBacPermille.toFixed(2)}‰
                      </div>
                    </div>
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.metabolizedLabel}
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                        −{calcData.metabolizedPermille.toFixed(2)}‰
                      </div>
                    </div>
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.zeroTimeLabel}
                      </div>
                      <div className="mt-1 text-base font-bold font-mono text-brand-600 dark:text-brand-400">
                        {calcData.minutesToZero <= 0
                          ? ui.alreadyZeroText
                          : formatDurationMinutes(
                              calcData.minutesToZero,
                              language
                            )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Metabolism Timeline Table */}
                <div className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-500" />
                        {ui.timelineTitle}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.timelineSubtitle}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {ui.totalZeroTimeLabel}:{' '}
                      {formatDurationMinutes(
                        calcData.totalMetabolismMinutes,
                        language
                      )}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">
                            {ui.colOffset}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {ui.colBacPermille}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {ui.colBacPercent}
                          </th>
                          <th className="py-2 px-3 font-medium">{ui.colMg}</th>
                          <th className="py-2 pl-3 font-medium">
                            {ui.colLevel}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                        {calcData.timeline.map((point, idx) => (
                          <tr
                            key={`${point.hoursFromNow}-${idx}`}
                            className={
                              point.isZero
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                                : undefined
                            }
                          >
                            <td className="py-2 pr-3 font-mono text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {point.hoursFromNow === 0
                                ? ui.nowLabel
                                : point.isZero &&
                                    !Number.isInteger(point.hoursFromNow)
                                  ? `${ui.afterHours(point.hoursFromNow)} (${ui.zeroReached})`
                                  : ui.afterHours(point.hoursFromNow)}
                            </td>
                            <td className="py-2 px-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                              {point.bacPermille.toFixed(2)}‰
                            </td>
                            <td className="py-2 px-3 font-mono text-gray-700 dark:text-gray-300">
                              {point.bacPercent.toFixed(3)}%
                            </td>
                            <td className="py-2 px-3 font-mono text-gray-600 dark:text-gray-400">
                              {point.bacMgPer100Ml.toFixed(0)}
                            </td>
                            <td className="py-2 pl-3">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${
                                  LEVEL_STYLES[point.level].badge
                                }`}
                              >
                                {ui.levels[point.level].name}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Formula & Notes */}
                <div className="card p-5 space-y-2.5">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Info className="w-4 h-4 text-sky-500" />
                    {ui.formulaTitle}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                    {ui.formulaLines.map((line, i) => (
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
