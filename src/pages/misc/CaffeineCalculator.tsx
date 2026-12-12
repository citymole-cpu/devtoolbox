import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ADULT_DAILY_LIMIT_MG,
  CAFFEINE_PRESET_DRINKS,
  DEFAULT_HALF_LIFE_HOURS,
  MAX_CUSTOM_MG,
  MAX_HALF_LIFE_HOURS,
  MAX_SERVINGS,
  MIN_CUSTOM_MG,
  MIN_HALF_LIFE_HOURS,
  SENSITIVE_DAILY_LIMIT_MG,
  SLEEP_THRESHOLD_MG,
  calculateCaffeine,
  formatMinutesAsHHMM,
  getCurrentTimeHHMM,
  parseTimeHHMM,
  type BodyCaffeineLevel,
  type CaffeineErrorCode,
  type CaffeineIntakeEntry,
  type DailyLimitLevel,
  type DayOffset,
  type DrinkId,
  type DrinkPresetId,
} from '../../lib/caffeineCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Clock,
  Coffee,
  CupSoda,
  Info,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'

interface EditableEntry {
  id: string
  drinkId: DrinkId
  servings: string
  intakeTime: string
  dayOffset: DayOffset
  customMgPerServing: string
}

interface ScenarioPreset {
  id: 'morning_americano' | 'workday_double' | 'tea_combo' | 'late_energy'
  currentTime: string
  halfLifeHours: number
  entries: Array<{
    drinkId: DrinkPresetId
    servings: number
    intakeTime: string
    dayOffset?: DayOffset
  }>
}

const SCENARIO_PRESETS: readonly ScenarioPreset[] = [
  {
    id: 'morning_americano',
    currentTime: '14:00',
    halfLifeHours: 5,
    entries: [{ drinkId: 'americano', servings: 1, intakeTime: '08:30', dayOffset: 0 }],
  },
  {
    id: 'workday_double',
    currentTime: '16:30',
    halfLifeHours: 5,
    entries: [
      { drinkId: 'americano', servings: 1, intakeTime: '08:30', dayOffset: 0 },
      { drinkId: 'latte', servings: 1, intakeTime: '13:30', dayOffset: 0 },
    ],
  },
  {
    id: 'tea_combo',
    currentTime: '17:00',
    halfLifeHours: 5,
    entries: [
      { drinkId: 'green_tea', servings: 2, intakeTime: '09:30', dayOffset: 0 },
      { drinkId: 'black_tea', servings: 1, intakeTime: '14:00', dayOffset: 0 },
    ],
  },
  {
    id: 'late_energy',
    currentTime: '19:30',
    halfLifeHours: 5,
    entries: [
      { drinkId: 'americano', servings: 1, intakeTime: '09:00', dayOffset: 0 },
      { drinkId: 'energy_drink', servings: 1, intakeTime: '15:30', dayOffset: 0 },
      { drinkId: 'espresso', servings: 1, intakeTime: '18:00', dayOffset: 0 },
    ],
  },
] as const

const HALF_LIFE_OPTIONS = [3, 4, 5, 6, 7] as const

function shiftTimeFromNow(currentTime: string, hoursAgo: number): {
  intakeTime: string
  dayOffset: DayOffset
} {
  const parsed = parseTimeHHMM(currentTime)
  const baseMinutes = parsed ? parsed.totalMinutes : 12 * 60
  const diff = baseMinutes - Math.round(hoursAgo * 60)
  if (diff < 0) {
    return {
      intakeTime: formatMinutesAsHHMM(diff).formatted,
      dayOffset: -1,
    }
  }
  return {
    intakeTime: formatMinutesAsHHMM(diff).formatted,
    dayOffset: 0,
  }
}

function buildInitialState(): {
  currentTime: string
  entries: EditableEntry[]
} {
  const now = getCurrentTimeHHMM()
  const fourHoursAgo = shiftTimeFromNow(now, 4)
  const oneHourAgo = shiftTimeFromNow(now, 1)
  return {
    currentTime: now,
    entries: [
      {
        id: 'init-1',
        drinkId: 'americano',
        servings: '1',
        intakeTime: fourHoursAgo.intakeTime,
        dayOffset: fourHoursAgo.dayOffset,
        customMgPerServing: '100',
      },
      {
        id: 'init-2',
        drinkId: 'latte',
        servings: '1',
        intakeTime: oneHourAgo.intakeTime,
        dayOffset: oneHourAgo.dayOffset,
        customMgPerServing: '100',
      },
    ],
  }
}

const DAILY_LIMIT_STYLES: Record<
  DailyLimitLevel,
  { badge: string; bar: string; text: string }
> = {
  low: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  moderate: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
  },
  exceeded: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
  },
}

const BODY_LEVEL_STYLES: Record<
  BodyCaffeineLevel,
  { badge: string; text: string }
> = {
  sleep_friendly: {
    badge:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  mild: {
    badge:
      'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    text: 'text-sky-600 dark:text-sky-400',
  },
  elevated: {
    badge:
      'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    text: 'text-amber-600 dark:text-amber-400',
  },
  high: {
    badge:
      'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    text: 'text-rose-600 dark:text-rose-400',
  },
}

let entryCounter = 100
function nextEntryId(): string {
  entryCounter += 1
  return `entry-${entryCounter}`
}

export default function CaffeineCalculator() {
  const { language } = useI18n()

  const [initialState] = useState(buildInitialState)
  const [currentTime, setCurrentTime] = useState<string>(initialState.currentTime)
  const [halfLifeInput, setHalfLifeInput] = useState<string>(
    String(DEFAULT_HALF_LIFE_HOURS)
  )
  const [entries, setEntries] = useState<EditableEntry[]>(initialState.entries)
  const [activePresetId, setActivePresetId] = useState<ScenarioPreset['id'] | null>(
    null
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Scenarios',
        presetNames: {
          morning_americano: 'Morning Americano',
          workday_double: 'Two-Cup Workday',
          tea_combo: 'Tea Combo',
          late_energy: 'Late Energy Boost',
        } as Record<ScenarioPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        refTimeTitle: 'Reference Time & Half-Life',
        currentTimeLabel: 'Current / Reference Time',
        useNow: 'Now',
        halfLifeLabel: 'Caffeine Half-Life',
        halfLifeUnit: 'h',
        halfLifeHint: `Default ${DEFAULT_HALF_LIFE_HOURS}h (individual range ${MIN_HALF_LIFE_HOURS}–${MAX_HALF_LIFE_HOURS}h depending on genetics, liver enzymes, smoking, pregnancy, or medications)`,
        drinksTitle: 'Select Drinks (Multi-Select & Servings)',
        approxNote:
          'Approximate caffeine values per standard serving — actual content varies by brand, bean roast, and brew method.',
        drinkNames: {
          espresso: 'Espresso',
          americano: 'Americano',
          latte: 'Latte',
          black_tea: 'Black Tea',
          green_tea: 'Green Tea',
          cola: 'Cola',
          energy_drink: 'Energy Drink',
          custom: 'Custom Drink',
        } as Record<DrinkId, string>,
        drinkUnits: {
          espresso: '~63 mg / shot (30 ml)',
          americano: '~150 mg / cup',
          latte: '~75 mg / cup',
          black_tea: '~47 mg / cup',
          green_tea: '~28 mg / cup',
          cola: '~34 mg / can',
          energy_drink: '~80 mg / can',
          custom: 'Custom mg / serving',
        } as Record<DrinkId, string>,
        addCustomDrink: '+ Add Custom Drink',
        selectedEntriesTitle: 'Intake Log & Timing',
        emptyHint: 'Click any drink card above to add an intake entry.',
        servingsLabel: 'Servings',
        customMgLabel: 'mg / serving',
        intakeTimeLabel: 'Intake Time',
        today: 'Today',
        yesterday: 'Yesterday',
        agoNow: 'Now',
        ago2h: '-2h',
        ago4h: '-4h',
        duplicateEntry: 'Add another time',
        removeEntry: 'Remove',
        totalIntakeLabel: 'Total Caffeine Intake',
        currentRemainingLabel: 'Estimated Active in Body',
        metabolizedLabel: 'Metabolized so far',
        below50Label: `Time to Drop Below ${SLEEP_THRESHOLD_MG} mg`,
        alreadyBelow50: `Already below ${SLEEP_THRESHOLD_MG} mg`,
        atThresholdNow: `Right at ${SLEEP_THRESHOLD_MG} mg (drops below immediately)`,
        inDuration: (h: number, m: number) =>
          h > 0 ? (m > 0 ? `In ~${h}h ${m}m` : `In ~${h}h`) : `In ~${m}m`,
        nextDayBadge: 'Next day',
        yesterdayBadge: 'Yesterday',
        dailyLimitTitle: `Comparison vs. ${ADULT_DAILY_LIMIT_MG} mg Adult Daily Limit`,
        dailyLimitLevels: {
          low: `Well within limit (≤ ${SENSITIVE_DAILY_LIMIT_MG} mg)`,
          moderate: `Within ${ADULT_DAILY_LIMIT_MG} mg adult limit`,
          exceeded: `Exceeds ${ADULT_DAILY_LIMIT_MG} mg adult limit`,
        } as Record<DailyLimitLevel, string>,
        remainingAllowance: (mg: number) => `${mg} mg remaining below ${ADULT_DAILY_LIMIT_MG} mg reference`,
        exceededBy: (mg: number) => `${mg} mg above ${ADULT_DAILY_LIMIT_MG} mg reference`,
        specialPopulationNote:
          '400 mg/day is a general reference ceiling for healthy adults (FDA/EFSA). Pregnant or breastfeeding individuals (often advised ≤ 200 mg/day), adolescents, and people with heart conditions, anxiety, or sleep disorders have lower limits — follow medical advice.',
        bodyLevels: {
          sleep_friendly: `< ${SLEEP_THRESHOLD_MG} mg · Low / Sleep-friendly`,
          mild: '50–99 mg · Mild alertness',
          elevated: '100–199 mg · Elevated (may affect sleep)',
          high: '≥ 200 mg · High active level',
        } as Record<BodyCaffeineLevel, string>,
        curveTitle: 'Metabolism Decay Curve',
        curveSubtitle: `Exponential decay with ${halfLifeInput}h half-life · Dashed line = ${SLEEP_THRESHOLD_MG} mg sleep threshold`,
        nowMarker: 'Now',
        thresholdMarker: `${SLEEP_THRESHOLD_MG} mg`,
        tableTitle: 'Projected Levels Over Time',
        colOffset: 'Offset',
        colClock: 'Clock Time',
        colRemaining: 'Remaining',
        colStatus: 'Status',
        breakdownTitle: 'Per-Drink Breakdown',
        colDrink: 'Drink',
        colIntake: 'Intake',
        colElapsed: 'Elapsed',
        colRemainingShort: 'Remaining',
        sleepLinkTitle: 'Planning tonight’s bedtime?',
        sleepLinkDesc: (timeStr: string, already: boolean) =>
          already
            ? `Your estimated caffeine is already below ${SLEEP_THRESHOLD_MG} mg. Check your optimal 90-minute sleep cycles.`
            : `Your estimated caffeine drops below ${SLEEP_THRESHOLD_MG} mg around ${timeStr}. Plan your bedtime around 90-minute sleep cycles.`,
        sleepLinkButton: 'Open Sleep Cycle Calculator',
        fixFutureDay: 'Mark future entries as Yesterday',
        fixFutureTime: 'Set reference time to latest intake',
        errors: {
          no_drinks_selected: 'Select at least one drink to calculate caffeine metabolism.',
          invalid_current_time: 'Please enter a valid 24-hour reference time (HH:mm).',
          invalid_half_life: `Half-life must be between ${MIN_HALF_LIFE_HOURS} and ${MAX_HALF_LIFE_HOURS} hours.`,
          invalid_drink_type: 'Unknown drink type selected.',
          invalid_servings: `Servings must be greater than 0 and at most ${MAX_SERVINGS}.`,
          invalid_custom_mg: `Custom caffeine per serving must be between ${MIN_CUSTOM_MG} and ${MAX_CUSTOM_MG} mg.`,
          invalid_intake_time: 'Please enter a valid 24-hour intake time (HH:mm).',
          invalid_day_offset: 'Day offset must be Today or Yesterday.',
          intake_in_future:
            'An intake time is later than the current reference time. Switch that entry to Yesterday or adjust the reference time.',
        } as Record<CaffeineErrorCode, string>,
        reportHeader: 'Caffeine Intake & Metabolism Report',
        disclaimerTitle: 'Reference & Health Notice',
        disclaimerText:
          'Caffeine content varies significantly by bean variety, roast, serving size, and brand. Metabolism speed varies widely across individuals (typical half-life 3–7 hours, average ~5 hours). All calculations run locally in your browser and are for informational reference only, not medical advice.',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'クイックプリセット',
        presetNames: {
          morning_americano: '朝のアメリカーノ',
          workday_double: '仕事日の2杯',
          tea_combo: 'お茶の日の組み合わせ',
          late_energy: '夕方のエナジー補給',
        } as Record<ScenarioPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        refTimeTitle: '基準時刻・半減期設定',
        currentTimeLabel: '現在 / 基準時刻',
        useNow: '現在時刻',
        halfLifeLabel: 'カフェイン半減期',
        halfLifeUnit: '時間',
        halfLifeHint: `標準約 ${DEFAULT_HALF_LIFE_HOURS} 時間（体質・喫煙・妊娠・服薬等により個人差 ${MIN_HALF_LIFE_HOURS}〜${MAX_HALF_LIFE_HOURS} 時間）`,
        drinksTitle: '飲み物を選択（複数選択・杯数調整）',
        approxNote:
          '記載のカフェイン量は一般的な1杯あたりの目安です。ブランドや抽出方法により異なります。',
        drinkNames: {
          espresso: 'エスプレッソ',
          americano: 'アメリカーノ',
          latte: 'カフェラテ',
          black_tea: '紅茶',
          green_tea: '緑茶',
          cola: 'コーラ',
          energy_drink: 'エナジードリンク',
          custom: 'カスタム飲料',
        } as Record<DrinkId, string>,
        drinkUnits: {
          espresso: '約 63 mg / ショット (30 ml)',
          americano: '約 150 mg / 杯',
          latte: '約 75 mg / 杯',
          black_tea: '約 47 mg / 杯',
          green_tea: '約 28 mg / 杯',
          cola: '約 34 mg / 缶',
          energy_drink: '約 80 mg / 本',
          custom: '任意の mg / 杯',
        } as Record<DrinkId, string>,
        addCustomDrink: '+ カスタム飲料を追加',
        selectedEntriesTitle: '摂取リストと時刻',
        emptyHint: '上の飲み物カードをクリックして追加してください。',
        servingsLabel: '杯数',
        customMgLabel: 'mg / 杯',
        intakeTimeLabel: '摂取時刻',
        today: '今日',
        yesterday: '昨日',
        agoNow: '現在',
        ago2h: '2時間前',
        ago4h: '4時間前',
        duplicateEntry: '別時刻で追加',
        removeEntry: '削除',
        totalIntakeLabel: '総カフェイン摂取量',
        currentRemainingLabel: '体内の推定残存量',
        metabolizedLabel: '代謝済み',
        below50Label: `${SLEEP_THRESHOLD_MG} mg 未満になる目安時刻`,
        alreadyBelow50: `すでに ${SLEEP_THRESHOLD_MG} mg 未満です`,
        atThresholdNow: `ちょうど ${SLEEP_THRESHOLD_MG} mg（直後に基準未満）`,
        inDuration: (h: number, m: number) =>
          h > 0 ? (m > 0 ? `あと約 ${h}時間${m}分` : `あと約 ${h}時間`) : `あと約 ${m}分`,
        nextDayBadge: '翌日',
        yesterdayBadge: '昨日',
        dailyLimitTitle: `成人1日上限目安（${ADULT_DAILY_LIMIT_MG} mg）との比較`,
        dailyLimitLevels: {
          low: `余裕あり（${SENSITIVE_DAILY_LIMIT_MG} mg 以下）`,
          moderate: `成人上限 ${ADULT_DAILY_LIMIT_MG} mg の範囲内`,
          exceeded: `成人上限 ${ADULT_DAILY_LIMIT_MG} mg を超過`,
        } as Record<DailyLimitLevel, string>,
        remainingAllowance: (mg: number) => `${ADULT_DAILY_LIMIT_MG} mg 上限まで残り ${mg} mg`,
        exceededBy: (mg: number) => `${ADULT_DAILY_LIMIT_MG} mg 上限を ${mg} mg 超過`,
        specialPopulationNote:
          '1日 400 mg は健康な成人の一般的な上限目安です。妊娠中・授乳中の方（多くの機関で 200 mg 以下推奨）、未成年、心疾患・不眠傾向・服薬中の方は上限がより低いため、医師の指示に従ってください。',
        bodyLevels: {
          sleep_friendly: `${SLEEP_THRESHOLD_MG} mg 未満 · 就寝しやすい水準`,
          mild: '50〜99 mg · 軽度の覚醒',
          elevated: '100〜199 mg · やや高め（睡眠に影響の恐れ）',
          high: '200 mg 以上 · 高水準',
        } as Record<BodyCaffeineLevel, string>,
        curveTitle: '代謝減衰カーブ',
        curveSubtitle: `半減期 ${halfLifeInput} 時間による指数減衰 · 破線 = ${SLEEP_THRESHOLD_MG} mg 目安ライン`,
        nowMarker: '現在',
        thresholdMarker: `${SLEEP_THRESHOLD_MG} mg`,
        tableTitle: '時間帯別の残存量予測表',
        colOffset: '経過',
        colClock: '時刻',
        colRemaining: '残存量',
        colStatus: '状態',
        breakdownTitle: '飲み物別の内訳',
        colDrink: '飲み物',
        colIntake: '摂取量',
        colElapsed: '経過時間',
        colRemainingShort: '残存量',
        sleepLinkTitle: '今夜の就寝時刻を計画しますか？',
        sleepLinkDesc: (timeStr: string, already: boolean) =>
          already
            ? `体内のカフェインはすでに ${SLEEP_THRESHOLD_MG} mg 未満です。90分睡眠サイクルで最適な就寝時刻を確認できます。`
            : `体内のカフェインが ${SLEEP_THRESHOLD_MG} mg 未満に下がるのは ${timeStr} 頃です。睡眠サイクル計算機とあわせて就寝時刻を計画しましょう。`,
        sleepLinkButton: '睡眠サイクル計算機を開く',
        fixFutureDay: '未来の摂取時刻を「昨日」に変更',
        fixFutureTime: '基準時刻を最新の摂取時刻に合わせる',
        errors: {
          no_drinks_selected: '飲み物を1つ以上選択してください。',
          invalid_current_time: '基準時刻は24時間形式（HH:mm）で入力してください。',
          invalid_half_life: `半減期は ${MIN_HALF_LIFE_HOURS}〜${MAX_HALF_LIFE_HOURS} 時間の範囲で指定してください。`,
          invalid_drink_type: '不明な飲み物が指定されました。',
          invalid_servings: `杯数は 0 より大きく ${MAX_SERVINGS} 以下で入力してください。`,
          invalid_custom_mg: `カスタム含有量は ${MIN_CUSTOM_MG}〜${MAX_CUSTOM_MG} mg の範囲で入力してください。`,
          invalid_intake_time: '摂取時刻は24時間形式（HH:mm）で入力してください。',
          invalid_day_offset: '日付指定が不正です。',
          intake_in_future:
            '基準時刻より後の摂取時刻が含まれています。「昨日」に切り替えるか基準時刻を調整してください。',
        } as Record<CaffeineErrorCode, string>,
        reportHeader: 'カフェイン摂取・代謝レポート',
        disclaimerTitle: '参考情報とご注意',
        disclaimerText:
          '実際のカフェイン量は豆の種類・焙煎・抽出方法・メーカーにより大きく異なります。代謝速度にも個人差（半減期 3〜7 時間、平均約 5 時間）があります。計算はブラウザ内で完結し、医療アドバイスの代替にはなりません。',
      }
    }

    return {
      presetsTitle: '快捷场景预设',
      presetNames: {
        morning_americano: '早间一杯美式',
        workday_double: '工作日双杯提神',
        tea_combo: '日常饮茶组合',
        late_energy: '下午晚些能量补给',
      } as Record<ScenarioPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      refTimeTitle: '参考时间与半衰期',
      currentTimeLabel: '当前 / 参考时间',
      useNow: '设为当前时间',
      halfLifeLabel: '咖啡因半衰期',
      halfLifeUnit: '小时',
      halfLifeHint: `默认按约 ${DEFAULT_HALF_LIFE_HOURS} 小时计算（个体差异通常在 ${MIN_HALF_LIFE_HOURS}–${MAX_HALF_LIFE_HOURS} 小时之间，受代谢酶、吸烟、孕期或药物等影响）`,
      drinksTitle: '饮品选择（支持多选与杯数增减）',
      approxNote:
        '以下单份咖啡因含量为常见参考约数，实际含量因品牌、豆种、冲泡方式与杯型而异。',
      drinkNames: {
        espresso: '浓缩咖啡',
        americano: '美式咖啡',
        latte: '拿铁咖啡',
        black_tea: '红茶',
        green_tea: '绿茶',
        cola: '可乐',
        energy_drink: '能量饮料',
        custom: '自定义饮品',
      } as Record<DrinkId, string>,
      drinkUnits: {
        espresso: '约 63 mg / 份 (30 ml)',
        americano: '约 150 mg / 杯',
        latte: '约 75 mg / 杯',
        black_tea: '约 47 mg / 杯',
        green_tea: '约 28 mg / 杯',
        cola: '约 34 mg / 罐',
        energy_drink: '约 80 mg / 罐',
        custom: '自定义 mg / 份',
      } as Record<DrinkId, string>,
      addCustomDrink: '+ 添加自定义饮品',
      selectedEntriesTitle: '已选饮品与摄入时间',
      emptyHint: '请点击上方任意饮品卡片添加摄入记录。',
      servingsLabel: '杯 / 份数',
      customMgLabel: 'mg / 份',
      intakeTimeLabel: '摄入时间',
      today: '今天',
      yesterday: '昨天',
      agoNow: '此刻',
      ago2h: '2小时前',
      ago4h: '4小时前',
      duplicateEntry: '再添不同时间',
      removeEntry: '移除',
      totalIntakeLabel: '当日总摄入量',
      currentRemainingLabel: '当前体内估算剩余',
      metabolizedLabel: '已代谢约',
      below50Label: `降至 ${SLEEP_THRESHOLD_MG} mg 以下的大致时间`,
      alreadyBelow50: `已低于 ${SLEEP_THRESHOLD_MG} mg`,
      atThresholdNow: `当前正好 ${SLEEP_THRESHOLD_MG} mg（随即降至阈值以下）`,
      inDuration: (h: number, m: number) =>
        h > 0 ? (m > 0 ? `约 ${h} 小时 ${m} 分钟后` : `约 ${h} 小时后`) : `约 ${m} 分钟后`,
      nextDayBadge: '次日',
      yesterdayBadge: '昨日',
      dailyLimitTitle: `与成人每日 ${ADULT_DAILY_LIMIT_MG} mg 常用上限参考对比`,
      dailyLimitLevels: {
        low: `处于较低区间（≤ ${SENSITIVE_DAILY_LIMIT_MG} mg）`,
        moderate: `未超出成人每日 ${ADULT_DAILY_LIMIT_MG} mg 参考上限`,
        exceeded: `已超出成人每日 ${ADULT_DAILY_LIMIT_MG} mg 参考上限`,
      } as Record<DailyLimitLevel, string>,
      remainingAllowance: (mg: number) => `距离 ${ADULT_DAILY_LIMIT_MG} mg 参考上限还余 ${mg} mg`,
      exceededBy: (mg: number) => `已超出 ${ADULT_DAILY_LIMIT_MG} mg 参考上限 ${mg} mg`,
      specialPopulationNote:
        '400 mg/天为健康成人常用参考上限（FDA / EFSA）。孕期及哺乳期人群（通常建议 ≤ 200 mg/天或更低）、青少年以及心血管疾病、焦虑、失眠或服药人群的耐受上限更低，请务必遵医嘱。',
      bodyLevels: {
        sleep_friendly: `< ${SLEEP_THRESHOLD_MG} mg · 较低 / 较不影响入睡`,
        mild: '50–99 mg · 轻度提神水平',
        elevated: '100–199 mg · 偏高（可能影响入睡）',
        high: '≥ 200 mg · 较高活跃水平',
      } as Record<BodyCaffeineLevel, string>,
      curveTitle: '体内咖啡因代谢衰减曲线',
      curveSubtitle: `按半衰期 ${halfLifeInput} 小时指数衰减估算 · 虚线为 ${SLEEP_THRESHOLD_MG} mg 睡眠参考线`,
      nowMarker: '当前',
      thresholdMarker: `${SLEEP_THRESHOLD_MG} mg`,
      tableTitle: '未来时段剩余量预测表',
      colOffset: '相对时间',
      colClock: '时间点',
      colRemaining: '估算剩余量',
      colStatus: '状态参考',
      breakdownTitle: '各饮品摄入与代谢明细',
      colDrink: '饮品',
      colIntake: '摄入量',
      colElapsed: '已过时长',
      colRemainingShort: '当前剩余',
      sleepLinkTitle: '准备规划今晚的入睡时间？',
      sleepLinkDesc: (timeStr: string, already: boolean) =>
        already
          ? `当前估算剩余咖啡因已低于 ${SLEEP_THRESHOLD_MG} mg，可前往睡眠周期计算器按 90 分钟周期规划入睡/起床时间。`
          : `预计约在 ${timeStr} 降至 ${SLEEP_THRESHOLD_MG} mg 以下，可前往睡眠周期计算器规划最佳入睡时间。`,
      sleepLinkButton: '前往睡眠周期计算器',
      fixFutureDay: '将晚于参考时间的记录改为「昨天」',
      fixFutureTime: '将参考时间调至最晚摄入时间',
      errors: {
        no_drinks_selected: '请至少选择一种饮品以估算咖啡因代谢。',
        invalid_current_time: '请输入有效的 24 小时制参考时间（HH:mm）。',
        invalid_half_life: `半衰期需在 ${MIN_HALF_LIFE_HOURS}–${MAX_HALF_LIFE_HOURS} 小时之间。`,
        invalid_drink_type: '包含不支持的饮品类型。',
        invalid_servings: `杯/份数需大于 0 且不超过 ${MAX_SERVINGS}。`,
        invalid_custom_mg: `自定义每份咖啡因含量需在 ${MIN_CUSTOM_MG}–${MAX_CUSTOM_MG} mg 之间。`,
        invalid_intake_time: '请输入有效的 24 小时制摄入时间（HH:mm）。',
        invalid_day_offset: '日期偏移仅支持今天或昨天。',
        intake_in_future:
          '存在晚于当前参考时间的摄入记录，请将其切换为「昨天」或调后当前参考时间。',
      } as Record<CaffeineErrorCode, string>,
      reportHeader: '咖啡因摄入与代谢估算报告',
      disclaimerTitle: '参考与健康提示',
      disclaimerText:
        '饮品实际咖啡因含量会因品牌、配方、豆种和萃取时长而有较大差异；个体代谢半衰期也存在 3–7 小时的差异（本页默认约 5 小时）。所有计算均在浏览器本地完成，仅供日常参考，不构成医疗建议。',
    }
  }, [language, halfLifeInput])

  const parsedEntries: CaffeineIntakeEntry[] = useMemo(
    () =>
      entries.map(e => ({
        id: e.id,
        drinkId: e.drinkId,
        servings: e.servings.trim() === '' ? Number.NaN : Number(e.servings),
        intakeTime: e.intakeTime,
        dayOffset: e.dayOffset,
        customMgPerServing:
          e.drinkId === 'custom'
            ? e.customMgPerServing.trim() === ''
              ? Number.NaN
              : Number(e.customMgPerServing)
            : undefined,
      })),
    [entries]
  )

  const parsedHalfLife =
    halfLifeInput.trim() === '' ? Number.NaN : Number(halfLifeInput)

  const calcResult = useMemo(
    () =>
      calculateCaffeine({
        entries: parsedEntries,
        currentTime,
        halfLifeHours: parsedHalfLife,
      }),
    [parsedEntries, currentTime, parsedHalfLife]
  )

  const calcData = 'data' in calcResult ? calcResult.data : null
  const calcError = 'error' in calcResult ? calcResult.error : null

  const servingsByPreset = useMemo(() => {
    const map: Partial<Record<DrinkPresetId, { count: number; totalServings: number }>> =
      {}
    for (const e of entries) {
      if (e.drinkId === 'custom') continue
      const num = Number(e.servings)
      const prev = map[e.drinkId] ?? { count: 0, totalServings: 0 }
      map[e.drinkId] = {
        count: prev.count + 1,
        totalServings: prev.totalServings + (Number.isFinite(num) && num > 0 ? num : 0),
      }
    }
    return map
  }, [entries])

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id)
    setCurrentTime(preset.currentTime)
    setHalfLifeInput(String(preset.halfLifeHours))
    setEntries(
      preset.entries.map(item => ({
        id: nextEntryId(),
        drinkId: item.drinkId,
        servings: String(item.servings),
        intakeTime: item.intakeTime,
        dayOffset: item.dayOffset ?? 0,
        customMgPerServing: '100',
      }))
    )
  }

  const handleReset = () => {
    setActivePresetId(null)
    const fresh = buildInitialState()
    setCurrentTime(fresh.currentTime)
    setHalfLifeInput(String(DEFAULT_HALF_LIFE_HOURS))
    setEntries(fresh.entries)
  }

  const handleToggleOrAddPreset = (drinkId: DrinkPresetId) => {
    setActivePresetId(null)
    const existing = entries.filter(e => e.drinkId === drinkId)
    if (existing.length === 0) {
      setEntries(prev => [
        ...prev,
        {
          id: nextEntryId(),
          drinkId,
          servings: '1',
          intakeTime: parseTimeHHMM(currentTime)?.formatted ?? getCurrentTimeHHMM(),
          dayOffset: 0,
          customMgPerServing: '100',
        },
      ])
    } else {
      // Remove all entries of this drinkId on toggle off
      setEntries(prev => prev.filter(e => e.drinkId !== drinkId))
    }
  }

  const handleAdjustPresetServings = (drinkId: DrinkPresetId, delta: number) => {
    setActivePresetId(null)
    const idx = entries.findIndex(e => e.drinkId === drinkId)
    if (idx === -1) {
      if (delta > 0) {
        setEntries(prev => [
          ...prev,
          {
            id: nextEntryId(),
            drinkId,
            servings: String(delta),
            intakeTime: parseTimeHHMM(currentTime)?.formatted ?? getCurrentTimeHHMM(),
            dayOffset: 0,
            customMgPerServing: '100',
          },
        ])
      }
      return
    }
    const target = entries[idx]
    const currentNum = Number(target.servings)
    const base = Number.isFinite(currentNum) ? currentNum : 1
    const nextVal = Math.round((base + delta) * 100) / 100
    if (nextVal <= 0) {
      setEntries(prev => prev.filter((_, i) => i !== idx))
    } else {
      const clamped = Math.min(MAX_SERVINGS, nextVal)
      setEntries(prev =>
        prev.map((item, i) => (i === idx ? { ...item, servings: String(clamped) } : item))
      )
    }
  }

  const handleAddCustomDrink = () => {
    setActivePresetId(null)
    setEntries(prev => [
      ...prev,
      {
        id: nextEntryId(),
        drinkId: 'custom',
        servings: '1',
        intakeTime: parseTimeHHMM(currentTime)?.formatted ?? getCurrentTimeHHMM(),
        dayOffset: 0,
        customMgPerServing: '100',
      },
    ])
  }

  const handleUpdateEntry = (
    id: string,
    patch: Partial<Omit<EditableEntry, 'id'>>
  ) => {
    setActivePresetId(null)
    setEntries(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)))
  }

  const handleStepEntryServings = (id: string, delta: number) => {
    setActivePresetId(null)
    setEntries(prev =>
      prev.flatMap(item => {
        if (item.id !== id) return [item]
        const cur = Number(item.servings)
        const base = Number.isFinite(cur) ? cur : 1
        const nextVal = Math.round((base + delta) * 100) / 100
        if (nextVal <= 0) return []
        return [{ ...item, servings: String(Math.min(MAX_SERVINGS, nextVal)) }]
      })
    )
  }

  const handleDuplicateEntry = (entry: EditableEntry) => {
    setActivePresetId(null)
    setEntries(prev => [
      ...prev,
      {
        ...entry,
        id: nextEntryId(),
        intakeTime: parseTimeHHMM(currentTime)?.formatted ?? entry.intakeTime,
        dayOffset: 0,
      },
    ])
  }

  const handleRemoveEntry = (id: string) => {
    setActivePresetId(null)
    setEntries(prev => prev.filter(item => item.id !== id))
  }

  const handleFixFutureToYesterday = () => {
    const refParsed = parseTimeHHMM(currentTime)
    if (!refParsed) return
    setEntries(prev =>
      prev.map(e => {
        const p = parseTimeHHMM(e.intakeTime)
        if (p && e.dayOffset === 0 && p.totalMinutes > refParsed.totalMinutes) {
          return { ...e, dayOffset: -1 }
        }
        return e
      })
    )
  }

  const handleFixFutureRefTime = () => {
    let maxTodayMin = -1
    for (const e of entries) {
      const p = parseTimeHHMM(e.intakeTime)
      if (p && e.dayOffset === 0 && p.totalMinutes > maxTodayMin) {
        maxTodayMin = p.totalMinutes
      }
    }
    if (maxTodayMin >= 0) {
      setCurrentTime(formatMinutesAsHHMM(maxTodayMin).formatted)
    }
  }

  const reportText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const lines: string[] = [
      ui.reportHeader,
      `${ui.currentTimeLabel}: ${d.currentTime.formatted} | ${ui.halfLifeLabel}: ${d.halfLifeHours}h`,
      `${ui.totalIntakeLabel}: ${d.totalIntakeMg} mg (${d.dailyLimitPercent}% / ${d.dailyLimitMg} mg)`,
      `${ui.currentRemainingLabel}: ${d.currentRemainingMg} mg (${ui.bodyLevels[d.bodyLevel]})`,
    ]
    if (d.alreadyBelowThreshold) {
      lines.push(`${ui.below50Label}: ${ui.alreadyBelow50}`)
    } else {
      const h = Math.floor(d.minutesToBelowThreshold / 60)
      const m = d.minutesToBelowThreshold % 60
      const dayTag = d.belowThresholdDayOffset > 0 ? ` (${ui.nextDayBadge})` : ''
      lines.push(
        `${ui.below50Label}: ${d.belowThresholdTime.formatted}${dayTag} (${ui.inDuration(h, m)})`
      )
    }
    lines.push('---')
    for (const item of d.entries) {
      const dayTag = item.dayOffset === -1 ? ` (${ui.yesterdayBadge})` : ''
      lines.push(
        `- ${ui.drinkNames[item.drinkId]} x${item.servings} @ ${item.intakeTime.formatted}${dayTag}: ${item.intakeMg} mg -> ${item.remainingMg} mg`
      )
    }
    return lines.join('\n')
  }, [calcData, ui])

  // SVG chart geometry
  const chartGeometry = useMemo(() => {
    if (!calcData) return null
    const pts = calcData.curvePoints
    if (pts.length === 0) return null

    const width = 680
    const height = 240
    const padLeft = 46
    const padRight = 20
    const padTop = 20
    const padBottom = 34
    const plotW = width - padLeft - padRight
    const plotH = height - padTop - padBottom

    const minX = pts[0].relativeMinutesFromNow
    const maxX = pts[pts.length - 1].relativeMinutesFromNow
    const spanX = Math.max(60, maxX - minX)

    const peakMg = Math.max(
      120,
      SLEEP_THRESHOLD_MG * 1.4,
      ...pts.map(p => p.remainingMg)
    )
    const maxY = Math.ceil(peakMg / 50) * 50

    const toX = (relMin: number) => padLeft + ((relMin - minX) / spanX) * plotW
    const toY = (mg: number) => padTop + plotH - (mg / maxY) * plotH

    const pathD = pts
      .map((p, idx) => {
        const x = toX(p.relativeMinutesFromNow).toFixed(1)
        const y = toY(p.remainingMg).toFixed(1)
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`
      })
      .join(' ')

    const areaD = `${pathD} L ${toX(maxX).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${toX(minX).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`

    const nowX = toX(0)
    const nowY = toY(calcData.currentRemainingMg)
    const thresholdY = toY(SLEEP_THRESHOLD_MG)

    const belowRelMin = calcData.minutesToBelowThreshold
    const showThresholdDot =
      !calcData.alreadyBelowThreshold &&
      belowRelMin >= 0 &&
      belowRelMin <= maxX
    const thresholdDotX = toX(belowRelMin)

    const yTicks = [0, Math.round(maxY * 0.5), maxY]
    if (Math.abs(SLEEP_THRESHOLD_MG - yTicks[1]) > maxY * 0.08) {
      // Keep 50 mg distinct
    }

    const xTicks: Array<{ relMin: number; label: string }> = []
    const stepHours = spanX > 20 * 60 ? 6 : 4
    const startH = Math.ceil(minX / (stepHours * 60)) * stepHours
    for (let h = startH; h * 60 <= maxX; h += stepHours) {
      const rel = h * 60
      xTicks.push({
        relMin: rel,
        label: h === 0 ? ui.nowMarker : h > 0 ? `+${h}h` : `${h}h`,
      })
    }
    if (!xTicks.some(t => t.relMin === 0)) {
      xTicks.push({ relMin: 0, label: ui.nowMarker })
    }
    xTicks.sort((a, b) => a.relMin - b.relMin)

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      pathD,
      areaD,
      nowX,
      nowY,
      thresholdY,
      showThresholdDot,
      thresholdDotX,
      yTicks,
      xTicks,
      toX,
      toY,
    }
  }, [calcData, ui.nowMarker])

  const renderDrinkIcon = (drinkId: DrinkId) => {
    switch (drinkId) {
      case 'energy_drink':
        return <Zap className="w-4 h-4" />
      case 'cola':
        return <CupSoda className="w-4 h-4" />
      default:
        return <Coffee className="w-4 h-4" />
    }
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Reset + Copy */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
                {ui.presetsTitle}:
              </span>
              {SCENARIO_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    activePresetId === preset.id
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400 dark:hover:border-brand-600'
                  }`}
                >
                  {ui.presetNames[preset.id]}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
              {calcData && (
                <CopyButton
                  text={reportText}
                  label={ui.copyReport}
                  className="border border-gray-200 dark:border-gray-700"
                />
              )}
            </div>
          </div>
        </div>

        {/* Inputs Row: Reference Time & Half-Life + Drink Multi-Select */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Reference Time & Half-Life + Selected Entries */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-500" />
                <h2 className="text-sm font-semibold">{ui.refTimeTitle}</h2>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="caffeine-current-time"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {ui.currentTimeLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => setCurrentTime(getCurrentTimeHHMM())}
                    className="inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{ui.useNow}</span>
                  </button>
                </div>
                <input
                  id="caffeine-current-time"
                  type="time"
                  value={currentTime}
                  onChange={e => {
                    setActivePresetId(null)
                    setCurrentTime(e.target.value)
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="caffeine-half-life"
                    className="text-xs font-medium text-gray-600 dark:text-gray-400"
                  >
                    {ui.halfLifeLabel} ({MIN_HALF_LIFE_HOURS}–{MAX_HALF_LIFE_HOURS}{' '}
                    {ui.halfLifeUnit})
                  </label>
                  <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400">
                    {halfLifeInput || '—'} {ui.halfLifeUnit}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {HALF_LIFE_OPTIONS.map(h => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        setActivePresetId(null)
                        setHalfLifeInput(String(h))
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        Number(halfLifeInput) === h
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {h}
                      {ui.halfLifeUnit}
                    </button>
                  ))}
                  <input
                    id="caffeine-half-life"
                    type="number"
                    min={MIN_HALF_LIFE_HOURS}
                    max={MAX_HALF_LIFE_HOURS}
                    step={0.5}
                    value={halfLifeInput}
                    onChange={e => {
                      setActivePresetId(null)
                      setHalfLifeInput(e.target.value)
                    }}
                    className="w-20 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {ui.halfLifeHint}
                </p>
              </div>
            </div>

            {/* Selected Entries & Timing */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{ui.selectedEntriesTitle}</h2>
                <button
                  type="button"
                  onClick={handleAddCustomDrink}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {ui.addCustomDrink}
                </button>
              </div>

              {entries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-5 text-center text-xs text-gray-500 dark:text-gray-400">
                  {ui.emptyHint}
                </div>
              ) : (
                <div className="space-y-3">
                  {entries.map(entry => {
                    const baseMg =
                      entry.drinkId === 'custom'
                        ? Number(entry.customMgPerServing) || 0
                        : CAFFEINE_PRESET_DRINKS.find(d => d.id === entry.drinkId)
                            ?.caffeineMg ?? 0
                    const servingsNum = Number(entry.servings)
                    const estTotalMg =
                      Number.isFinite(servingsNum) && servingsNum > 0 && baseMg > 0
                        ? Math.round(servingsNum * baseMg * 10) / 10
                        : 0

                    return (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-brand-500">
                              {renderDrinkIcon(entry.drinkId)}
                            </span>
                            <span className="text-sm font-medium truncate">
                              {ui.drinkNames[entry.drinkId]}
                            </span>
                            <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                              (~{estTotalMg} mg)
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDuplicateEntry(entry)}
                              title={ui.duplicateEntry}
                              className="p-1 rounded text-gray-400 hover:text-brand-500 hover:bg-gray-200/60 dark:hover:bg-gray-700/60"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveEntry(entry.id)}
                              title={ui.removeEntry}
                              className="p-1 rounded text-gray-400 hover:text-rose-500 hover:bg-gray-200/60 dark:hover:bg-gray-700/60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                              {ui.servingsLabel}
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStepEntryServings(entry.id, -0.5)}
                                className="p-1.5 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400"
                                aria-label="Decrease servings"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min={0.25}
                                max={MAX_SERVINGS}
                                step={0.5}
                                value={entry.servings}
                                onChange={e =>
                                  handleUpdateEntry(entry.id, { servings: e.target.value })
                                }
                                className="w-full px-2 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-center focus:outline-none focus:ring-2 focus:ring-brand-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleStepEntryServings(entry.id, 0.5)}
                                className="p-1.5 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400"
                                aria-label="Increase servings"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                              {ui.intakeTimeLabel}
                            </label>
                            <div className="flex items-center gap-1">
                              <input
                                type="time"
                                value={entry.intakeTime}
                                onChange={e =>
                                  handleUpdateEntry(entry.id, {
                                    intakeTime: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateEntry(entry.id, {
                                    dayOffset: entry.dayOffset === 0 ? -1 : 0,
                                  })
                                }
                                className={`px-2 py-1 rounded-md text-[11px] font-medium border flex-shrink-0 ${
                                  entry.dayOffset === -1
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                                }`}
                              >
                                {entry.dayOffset === -1 ? ui.yesterday : ui.today}
                              </button>
                            </div>
                          </div>
                        </div>

                        {entry.drinkId === 'custom' && (
                          <div>
                            <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                              {ui.customMgLabel}
                            </label>
                            <input
                              type="number"
                              min={MIN_CUSTOM_MG}
                              max={MAX_CUSTOM_MG}
                              step={5}
                              value={entry.customMgPerServing}
                              onChange={e =>
                                handleUpdateEntry(entry.id, {
                                  customMgPerServing: e.target.value,
                                })
                              }
                              className="w-full px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {[
                            { label: ui.agoNow, hoursAgo: 0 },
                            { label: ui.ago2h, hoursAgo: 2 },
                            { label: ui.ago4h, hoursAgo: 4 },
                          ].map(chip => (
                            <button
                              key={chip.hoursAgo}
                              type="button"
                              onClick={() => {
                                const shifted = shiftTimeFromNow(
                                  currentTime,
                                  chip.hoursAgo
                                )
                                handleUpdateEntry(entry.id, shifted)
                              }}
                              className="px-2 py-0.5 rounded bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-300 hover:border-brand-400"
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: 7 Preset Drinks Multi-Select Grid + Results */}
          <div className="lg:col-span-7 space-y-6">
            {/* Preset Drink Multi-Select */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4 text-brand-500" />
                  <h2 className="text-sm font-semibold">{ui.drinksTitle}</h2>
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.approxNote}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {CAFFEINE_PRESET_DRINKS.map(drink => {
                  const stats = servingsByPreset[drink.id]
                  const selected = Boolean(stats && stats.count > 0)
                  return (
                    <div
                      key={drink.id}
                      className={`rounded-xl border p-3 transition-all flex flex-col justify-between gap-2.5 ${
                        selected
                          ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/25 shadow-sm'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleOrAddPreset(drink.id)}
                        className="text-left flex items-start justify-between gap-2 w-full"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                selected
                                  ? 'text-brand-600 dark:text-brand-400'
                                  : 'text-gray-500 dark:text-gray-400'
                              }
                            >
                              {renderDrinkIcon(drink.id)}
                            </span>
                            <span className="text-sm font-semibold truncate">
                              {ui.drinkNames[drink.id]}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {ui.drinkUnits[drink.id]}
                          </div>
                        </div>
                        {selected && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-brand-600 text-white flex-shrink-0">
                            ×{stats?.totalServings}
                          </span>
                        )}
                      </button>

                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustPresetServings(drink.id, -1)}
                          disabled={!selected}
                          className="p-1.5 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 disabled:opacity-40 hover:border-brand-400"
                          aria-label={`Decrease ${ui.drinkNames[drink.id]}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustPresetServings(drink.id, 1)}
                          className="p-1.5 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400"
                          aria-label={`Increase ${ui.drinkNames[drink.id]}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Error State OR Calculation Results */}
            {calcError || !calcData ? (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-5 space-y-3">
                <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-sm font-medium">
                      {calcError ? ui.errors[calcError] : ''}
                    </div>
                    <div className="text-xs font-mono opacity-75">
                      error_code: {calcError}
                    </div>
                  </div>
                </div>
                {calcError === 'intake_in_future' && (
                  <div className="flex flex-wrap gap-2 pl-7">
                    <button
                      type="button"
                      onClick={handleFixFutureToYesterday}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-gray-900 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-900/40"
                    >
                      {ui.fixFutureDay}
                    </button>
                    <button
                      type="button"
                      onClick={handleFixFutureRefTime}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-gray-900 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-100/60 dark:hover:bg-rose-900/40"
                    >
                      {ui.fixFutureTime}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Primary Hero Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Total Intake */}
                  <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.totalIntakeLabel}
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold font-mono tracking-tight">
                        {calcData.totalIntakeMg}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">mg</span>
                    </div>
                    <div
                      className={`mt-2.5 inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                        DAILY_LIMIT_STYLES[calcData.dailyLimitLevel].badge
                      }`}
                    >
                      {calcData.dailyLimitPercent}% / {ADULT_DAILY_LIMIT_MG} mg
                    </div>
                  </div>

                  {/* Current Remaining */}
                  <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.currentRemainingLabel}
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span
                        className={`text-3xl font-bold font-mono tracking-tight ${
                          BODY_LEVEL_STYLES[calcData.bodyLevel].text
                        }`}
                      >
                        {calcData.currentRemainingMg}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">mg</span>
                    </div>
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {ui.metabolizedLabel}: {calcData.metabolizedMg} mg
                    </div>
                  </div>

                  {/* Time Below 50 mg */}
                  <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.below50Label}
                    </div>
                    {calcData.alreadyBelowThreshold ? (
                      <>
                        <div className="mt-2 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                          {ui.alreadyBelow50}
                        </div>
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {ui.bodyLevels[calcData.bodyLevel]}
                        </div>
                      </>
                    ) : calcData.minutesToBelowThreshold === 0 ? (
                      <>
                        <div className="mt-2 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                          {calcData.belowThresholdTime.formatted}
                        </div>
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {ui.atThresholdNow}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-3xl font-bold font-mono tracking-tight text-brand-600 dark:text-brand-400">
                            {calcData.belowThresholdTime.formatted}
                          </span>
                          {calcData.belowThresholdDayOffset > 0 && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                              {ui.nextDayBadge}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          {ui.inDuration(
                            Math.floor(calcData.minutesToBelowThreshold / 60),
                            calcData.minutesToBelowThreshold % 60
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* 400 mg Adult Daily Limit Comparison */}
                <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-brand-500" />
                      <h3 className="text-sm font-semibold">{ui.dailyLimitTitle}</h3>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                        DAILY_LIMIT_STYLES[calcData.dailyLimitLevel].badge
                      }`}
                    >
                      {ui.dailyLimitLevels[calcData.dailyLimitLevel]}
                    </span>
                  </div>

                  <div className="relative h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        DAILY_LIMIT_STYLES[calcData.dailyLimitLevel].bar
                      }`}
                      style={{
                        width: `${Math.min(100, calcData.dailyLimitPercent)}%`,
                      }}
                    />
                    {/* 200mg marker */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-gray-400/70 dark:bg-gray-500/70"
                      style={{ left: '50%' }}
                      title="200 mg"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-gray-600 dark:text-gray-300">
                      {calcData.totalIntakeMg} mg / {ADULT_DAILY_LIMIT_MG} mg
                    </span>
                    <span
                      className={
                        DAILY_LIMIT_STYLES[calcData.dailyLimitLevel].text
                      }
                    >
                      {calcData.excessOverLimitMg > 0
                        ? ui.exceededBy(calcData.excessOverLimitMg)
                        : ui.remainingAllowance(calcData.remainingAllowanceMg)}
                    </span>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 p-3 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{ui.specialPopulationNote}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Decay Curve + Timeline Table + Breakdown + Sleep Cycle Link */}
        {calcData && (
          <div className="space-y-6">
            {/* SVG Decay Curve */}
            {chartGeometry && (
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-brand-500" />
                      <h3 className="text-sm font-semibold">{ui.curveTitle}</h3>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.curveSubtitle}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${
                      BODY_LEVEL_STYLES[calcData.bodyLevel].badge
                    }`}
                  >
                    {ui.bodyLevels[calcData.bodyLevel]}
                  </span>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                    className="w-full min-w-[500px] h-auto"
                    role="img"
                    aria-label={ui.curveTitle}
                  >
                    <defs>
                      <linearGradient id="caffeineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal grid lines */}
                    {chartGeometry.yTicks.map(tick => {
                      const y = chartGeometry.toY(tick)
                      return (
                        <g key={tick}>
                          <line
                            x1={chartGeometry.padLeft}
                            y1={y}
                            x2={chartGeometry.width - chartGeometry.padRight}
                            y2={y}
                            stroke="currentColor"
                            className="text-gray-200 dark:text-gray-800"
                            strokeWidth="1"
                          />
                          <text
                            x={chartGeometry.padLeft - 8}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-gray-400 text-[10px] font-mono"
                          >
                            {tick}
                          </text>
                        </g>
                      )
                    })}

                    {/* 50mg threshold dashed line */}
                    <line
                      x1={chartGeometry.padLeft}
                      y1={chartGeometry.thresholdY}
                      x2={chartGeometry.width - chartGeometry.padRight}
                      y2={chartGeometry.thresholdY}
                      stroke="#10b981"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />
                    <text
                      x={chartGeometry.width - chartGeometry.padRight - 4}
                      y={chartGeometry.thresholdY - 5}
                      textAnchor="end"
                      className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-semibold"
                    >
                      {ui.thresholdMarker}
                    </text>

                    {/* Area & curve */}
                    <path d={chartGeometry.areaD} fill="url(#caffeineAreaGrad)" />
                    <path
                      d={chartGeometry.pathD}
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />

                    {/* Vertical Now line */}
                    <line
                      x1={chartGeometry.nowX}
                      y1={chartGeometry.padTop}
                      x2={chartGeometry.nowX}
                      y2={chartGeometry.padTop + chartGeometry.plotH}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={chartGeometry.nowX}
                      cy={chartGeometry.nowY}
                      r="4.5"
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={chartGeometry.nowX + 5}
                      y={chartGeometry.padTop + 11}
                      className="fill-amber-600 dark:fill-amber-400 text-[10px] font-semibold"
                    >
                      {ui.nowMarker} ({calcData.currentRemainingMg}mg)
                    </text>

                    {/* 50mg intersection marker */}
                    {chartGeometry.showThresholdDot && (
                      <g>
                        <circle
                          cx={chartGeometry.thresholdDotX}
                          cy={chartGeometry.thresholdY}
                          r="4.5"
                          fill="#10b981"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                        <text
                          x={chartGeometry.thresholdDotX}
                          y={chartGeometry.thresholdY - 9}
                          textAnchor="middle"
                          className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-mono font-semibold"
                        >
                          {calcData.belowThresholdTime.formatted}
                        </text>
                      </g>
                    )}

                    {/* X-axis labels */}
                    {chartGeometry.xTicks.map(tick => (
                      <text
                        key={tick.relMin}
                        x={chartGeometry.toX(tick.relMin)}
                        y={chartGeometry.height - 10}
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {tick.label}
                      </text>
                    ))}
                  </svg>
                </div>
              </div>
            )}

            {/* Time-Point Table & Per-Drink Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Time-Point Projection Table */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-3">
                <h3 className="text-sm font-semibold">{ui.tableTitle}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 text-left font-medium">{ui.colOffset}</th>
                        <th className="py-2 text-left font-medium">{ui.colClock}</th>
                        <th className="py-2 text-right font-medium">
                          {ui.colRemaining}
                        </th>
                        <th className="py-2 text-right font-medium">{ui.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {calcData.timelinePoints.map(pt => (
                        <tr key={pt.offsetHours}>
                          <td className="py-2 font-mono text-gray-600 dark:text-gray-300">
                            {pt.offsetHours === 0 ? ui.nowMarker : `+${pt.offsetHours}h`}
                          </td>
                          <td className="py-2 font-mono">
                            {pt.time.formatted}
                            {pt.dayOffset > 0 && (
                              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                                +{pt.dayOffset}d
                              </span>
                            )}
                          </td>
                          <td className="py-2 text-right font-mono font-semibold">
                            {pt.remainingMg} mg
                          </td>
                          <td className="py-2 text-right">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[10px] font-medium ${
                                BODY_LEVEL_STYLES[pt.bodyLevel].badge
                              }`}
                            >
                              {pt.isBelowThreshold
                                ? `< ${SLEEP_THRESHOLD_MG} mg`
                                : `${pt.remainingMg} mg`}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Per-Drink Breakdown */}
              <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5 space-y-3">
                <h3 className="text-sm font-semibold">{ui.breakdownTitle}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 text-left font-medium">{ui.colDrink}</th>
                        <th className="py-2 text-right font-medium">{ui.colIntake}</th>
                        <th className="py-2 text-right font-medium">{ui.colElapsed}</th>
                        <th className="py-2 text-right font-medium">
                          {ui.colRemainingShort}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {calcData.entries.map(item => (
                        <tr key={item.id}>
                          <td className="py-2">
                            <div className="font-medium">
                              {ui.drinkNames[item.drinkId]} ×{item.servings}
                            </div>
                            <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                              {item.intakeTime.formatted}
                              {item.dayOffset === -1 ? ` (${ui.yesterdayBadge})` : ''}
                            </div>
                          </td>
                          <td className="py-2 text-right font-mono">
                            {item.intakeMg} mg
                          </td>
                          <td className="py-2 text-right font-mono text-gray-500 dark:text-gray-400">
                            {item.elapsedHours}h
                          </td>
                          <td className="py-2 text-right font-mono font-semibold">
                            {item.remainingMg} mg
                            <div className="text-[10px] font-normal text-gray-400">
                              ({item.percentRemaining}%)
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Cross-link to Sleep Cycle Calculator */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 flex-shrink-0">
                  <Moon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                    <span>{ui.sleepLinkTitle}</span>
                  </div>
                  <p className="text-xs text-indigo-800/80 dark:text-indigo-300 mt-1 leading-relaxed">
                    {ui.sleepLinkDesc(
                      `${calcData.belowThresholdTime.formatted}${
                        calcData.belowThresholdDayOffset > 0
                          ? ` (${ui.nextDayBadge})`
                          : ''
                      }`,
                      calcData.alreadyBelowThreshold
                    )}
                  </p>
                </div>
              </div>
              <Link
                to="/misc/sleep-cycle-calculator"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex-shrink-0 transition-colors"
              >
                <span>{ui.sleepLinkButton}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Reference & Disclaimer Card */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-5">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold">{ui.disclaimerTitle}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
                {ui.disclaimerText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
