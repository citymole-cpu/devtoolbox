import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_CIGARETTES_PER_DAY,
  DEFAULT_CIGARETTES_PER_PACK,
  DEFAULT_PRICE_PER_PACK,
  DEFAULT_QUIT_DAYS,
  ESTIMATED_MINUTES_PER_CIGARETTE,
  MAX_CIGARETTES_PER_DAY,
  MAX_CIGARETTES_PER_PACK,
  MAX_PLANNED_FUTURE_DAYS,
  MAX_PRICE_PER_PACK,
  MAX_QUIT_DAYS,
  MIN_CIGARETTES_PER_DAY,
  MIN_CIGARETTES_PER_PACK,
  MIN_PRICE_PER_PACK,
  MIN_QUIT_DAYS,
  SMOKING_PRESETS,
  addDaysToIsoDate,
  calculateSmokingCessationSavings,
  formatLocalIsoDate,
  type HealthMilestoneId,
  type ProjectionPeriodId,
  type QuitInputMode,
  type SmokingCessationErrorCode,
  type SmokingPreset,
  type SmokingPresetId,
} from '../../lib/smokingCessationSavingsCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CalendarDays,
  CheckCircle2,
  CigaretteOff,
  Clock,
  Coins,
  HeartPulse,
  Info,
  PiggyBank,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

type CurrencyCode = 'CNY' | 'USD' | 'JPY' | 'EUR'
type MilestoneFilter = 'all' | 'achieved' | 'upcoming'

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; label: string; decimals: number }> = {
  CNY: { symbol: '¥', label: 'CNY ¥', decimals: 2 },
  USD: { symbol: '$', label: 'USD $', decimals: 2 },
  JPY: { symbol: '¥', label: 'JPY ¥', decimals: 0 },
  EUR: { symbol: '€', label: 'EUR €', decimals: 2 },
}

const CIGARETTES_QUICK_CHIPS = [5, 10, 15, 20, 30, 40]
const PACK_SIZE_CHIPS = [10, 20, 25]
const QUIT_DAYS_CHIPS = [0, 1, 7, 14, 30, 90, 365]

function parseNumberInput(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function formatMoney(amount: number, currency: CurrencyCode, locale: string): string {
  const cfg = CURRENCY_CONFIG[currency]
  const formatted = amount.toLocaleString(locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  })
  return `${cfg.symbol}${formatted}`
}

function formatNumber(value: number, locale: string, maxDecimals = 1): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  })
}

export default function SmokingCessationSavingsCalculator() {
  const { language } = useI18n()

  const todayIso = useMemo(() => formatLocalIsoDate(), [])
  const defaultQuitDate = useMemo(
    () => addDaysToIsoDate(todayIso, -DEFAULT_QUIT_DAYS) ?? todayIso,
    [todayIso]
  )

  const [currency, setCurrency] = useState<CurrencyCode>('CNY')
  const [cigarettesPerDayInput, setCigarettesPerDayInput] = useState<string>(
    String(DEFAULT_CIGARETTES_PER_DAY)
  )
  const [pricePerPackInput, setPricePerPackInput] = useState<string>(String(DEFAULT_PRICE_PER_PACK))
  const [cigarettesPerPackInput, setCigarettesPerPackInput] = useState<string>(
    String(DEFAULT_CIGARETTES_PER_PACK)
  )
  const [inputMode, setInputMode] = useState<QuitInputMode>('days')
  const [quitDaysInput, setQuitDaysInput] = useState<string>(String(DEFAULT_QUIT_DAYS))
  const [quitDateInput, setQuitDateInput] = useState<string>(defaultQuitDate)
  const [milestoneFilter, setMilestoneFilter] = useState<MilestoneFilter>('all')

  const parsedCigarettesPerDay = useMemo(
    () => parseNumberInput(cigarettesPerDayInput),
    [cigarettesPerDayInput]
  )
  const parsedPricePerPack = useMemo(() => parseNumberInput(pricePerPackInput), [pricePerPackInput])
  const parsedCigarettesPerPack = useMemo(
    () => parseNumberInput(cigarettesPerPackInput),
    [cigarettesPerPackInput]
  )
  const parsedQuitDays = useMemo(() => parseNumberInput(quitDaysInput), [quitDaysInput])

  const result = useMemo(
    () =>
      calculateSmokingCessationSavings({
        cigarettesPerDay: parsedCigarettesPerDay,
        pricePerPack: parsedPricePerPack,
        cigarettesPerPack: parsedCigarettesPerPack,
        inputMode,
        quitDays: inputMode === 'days' ? parsedQuitDays : undefined,
        quitDate: inputMode === 'date' ? quitDateInput : undefined,
        referenceDate: todayIso,
      }),
    [
      parsedCigarettesPerDay,
      parsedPricePerPack,
      parsedCigarettesPerPack,
      inputMode,
      parsedQuitDays,
      quitDateInput,
      todayIso,
    ]
  )

  const locale = language === 'en-US' ? 'en-US' : language === 'ja-JP' ? 'ja-JP' : 'zh-CN'

  const ui = useMemo(() => {
    const formatRemainingTime = (remainingMinutes: number, lang: string): string => {
      if (remainingMinutes <= 0) {
        return lang === 'en-US' ? 'Achieved' : lang === 'ja-JP' ? '達成済み' : '已达成'
      }
      if (remainingMinutes < 60) {
        const m = Math.ceil(remainingMinutes)
        return lang === 'en-US' ? `In ~${m} min` : lang === 'ja-JP' ? `あと約 ${m} 分` : `还差约 ${m} 分钟`
      }
      if (remainingMinutes < 1440) {
        const h = Number((remainingMinutes / 60).toFixed(1))
        return lang === 'en-US' ? `In ~${h} h` : lang === 'ja-JP' ? `あと約 ${h} 時間` : `还差约 ${h} 小时`
      }
      const d = Math.ceil(remainingMinutes / 1440)
      if (d >= 365) {
        const y = Number((d / 365).toFixed(1))
        return lang === 'en-US'
          ? `In ~${y} yrs (${d} d)`
          : lang === 'ja-JP'
            ? `あと約 ${y} 年（${d} 日）`
            : `还差约 ${y} 年（${d} 天）`
      }
      return lang === 'en-US' ? `In ${d} ${d === 1 ? 'day' : 'days'}` : lang === 'ja-JP' ? `あと ${d} 日` : `还差 ${d} 天`
    }

    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        presetNames: {
          light: 'Light Smoker (5/day · 30d)',
          moderate: 'Pack-a-Day (20/day · 30d)',
          heavy: 'Heavy Smoker (40/day · 90d)',
          fresh_start: 'Fresh Start (15/day · Day 1)',
          one_year: '1-Year Smoke-Free (20/day)',
        } as Record<SmokingPresetId, string>,
        currencyLabel: 'Currency',
        reset: 'Reset',
        copyReport: 'Copy Report',
        inputSectionTitle: 'Smoking Habit & Quit Timeline',
        cigarettesPerDayLabel: 'Cigarettes per Day',
        cigarettesUnit: 'cigs/day',
        pricePerPackLabel: 'Price per Pack',
        perPackUnit: '/ pack',
        cigarettesPerPackLabel: 'Cigarettes per Pack',
        packSizeUnit: 'cigs/pack',
        modeLabel: 'Duration Input Mode',
        modeDays: 'Smoke-Free Days',
        modeDate: 'Quit / Planned Date',
        quitDaysLabel: 'Days Smoke-Free',
        daysUnit: 'days',
        quitDaysHint: `Enter 0 for starting today, or decimal days (e.g. 0.5 = 12 hours). Range: ${MIN_QUIT_DAYS}–${MAX_QUIT_DAYS}.`,
        quitDateLabel: 'Quit Date (Past or Planned Future Date)',
        quitDateHint: 'Pick a past date to track savings so far, or a future date to preview your quit plan.',
        dateShortcuts: [
          { label: 'Today', offset: 0 },
          { label: '7 days ago', offset: -7 },
          { label: '30 days ago', offset: -30 },
          { label: '1 year ago', offset: -365 },
          { label: 'Plan: +7 days', offset: 7 },
        ],
        plannedBanner: (daysUntil: number, dateStr: string) =>
          `Planned quit date: ${dateStr} (${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} from today). Below are your projected savings and recovery milestones starting from that date.`,
        startingTodayBanner:
          'Day 0 — Starting today! Every cigarette skipped from this moment counts toward your savings and recovery milestones.',
        quitBanner: (days: number, dateStr: string | null) =>
          dateStr
            ? `Smoke-free for ${formatNumber(days, 'en-US', 2)} days (since ${dateStr}). Keep going!`
            : `Smoke-free for ${formatNumber(days, 'en-US', 2)} days. Keep going!`,
        kpiSavedTitle: 'Money Saved So Far',
        kpiDailyCostSub: (daily: string, perCig: string) => `${daily}/day · ${perCig}/cig`,
        kpiAvoidedTitle: 'Cigarettes Avoided',
        kpiAvoidedSub: (packs: string, hours: string) =>
          `${packs} packs · ~${hours} h reclaimed (${ESTIMATED_MINUTES_PER_CIGARETTE} min/cig)`,
        kpiYearlyTitle: '1-Year Projected Savings',
        kpiYearlySub: (monthly: string, weekly: string) => `${monthly}/30d · ${weekly}/wk`,
        kpiLongTermTitle: '5-Year / 10-Year Savings',
        kpiFiveYearLabel: '5 Years',
        kpiTenYearLabel: '10 Years',
        projectionsTitle: 'Cumulative Savings Forecast',
        projectionsSubtitle: 'Based on 365 days/year and 30 days/month at your current habit cost',
        colPeriod: 'Horizon',
        colTargetDate: 'Est. Date',
        colCigarettes: 'Cigs Avoided',
        colPacks: 'Packs Avoided',
        colSavings: 'Money Saved',
        periodLabels: {
          '1_week': '1 Week (7d)',
          '1_month': '1 Month (30d)',
          '3_months': '3 Months (90d)',
          '6_months': '6 Months (180d)',
          '1_year': '1 Year (365d)',
          '5_years': '5 Years',
          '10_years': '10 Years',
        } as Record<ProjectionPeriodId, string>,
        timelineTitle: 'Health Recovery Timeline (Public Health Reference)',
        timelineSubtitle: (done: number, total: number) =>
          `${done} of ${total} general recovery milestones reached`,
        nextMilestoneLabel: 'Next Milestone',
        allMilestonesAchieved: 'All listed long-term health milestones achieved!',
        filterAll: 'All',
        filterAchieved: 'Achieved',
        filterUpcoming: 'Upcoming',
        emptyFilterText: 'No milestones in this filter.',
        statusAchieved: 'Achieved',
        statusUpcoming: 'In Progress',
        estDatePrefix: 'Est.',
        formatRemaining: (m: number) => formatRemainingTime(m, 'en-US'),
        milestones: {
          '20_min': {
            time: '20 Minutes',
            title: 'Heart Rate & Blood Pressure Begin Dropping',
            desc: 'Elevated heart rate and blood pressure caused by nicotine start returning toward normal levels.',
          },
          '12_hours': {
            time: '12 Hours',
            title: 'Blood Carbon Monoxide Drops to Normal',
            desc: 'Carbon monoxide levels in the bloodstream normalize, allowing blood to carry oxygen more effectively.',
          },
          '24_hours': {
            time: '24 Hours',
            title: 'Nicotine Drops & Early Cardiovascular Relief',
            desc: 'Bloodstream nicotine drops sharply and acute smoking-related strain on the cardiovascular system begins easing.',
          },
          '48_hours': {
            time: '48 Hours',
            title: 'Sense of Taste & Smell Begin Recovering',
            desc: 'Nerve endings damaged by smoke start regenerating; foods and aromas gradually become more noticeable.',
          },
          '72_hours': {
            time: '72 Hours',
            title: 'Airways Relax & Breathing Feels Easier',
            desc: 'Bronchial tubes start relaxing, making breathing smoother and overall energy levels begin to rise.',
          },
          '2_weeks': {
            time: '2 Weeks – 3 Months',
            title: 'Circulation & Lung Function Improve',
            desc: 'Blood circulation improves noticeably and lung capacity begins increasing, making walking and exercise easier.',
          },
          '1_month': {
            time: '1 – 9 Months',
            title: 'Coughing & Shortness of Breath Decrease',
            desc: 'Tiny hair-like cilia in the lungs gradually recover normal function, clearing mucus and lowering respiratory infection risk.',
          },
          '1_year': {
            time: '1 Year',
            title: 'Coronary Heart Disease Risk Cut Roughly in Half',
            desc: 'Excess risk of coronary heart disease drops to roughly half that of someone who continues smoking.',
          },
          '5_years': {
            time: '5 Years',
            title: 'Stroke Risk Drops Substantially',
            desc: 'Blood vessels widen and clotting risk declines; stroke risk decreases significantly over 5–15 years toward non-smoker levels.',
          },
          '10_years': {
            time: '10 Years',
            title: 'Lung Cancer Mortality Risk Roughly Halved',
            desc: 'Risk of dying from lung cancer falls to roughly half that of a continuing smoker; risks of mouth, throat, esophagus, and bladder cancers also decline.',
          },
          '15_years': {
            time: '15 Years',
            title: 'Coronary Heart Disease Risk Approaches Non-Smoker',
            desc: 'Long-term coronary heart disease risk drops close to that of a person who has never smoked.',
          },
        } as Record<HealthMilestoneId, { time: string; title: string; desc: string }>,
        disclaimerTitle: 'Important Notice & Medical Disclaimer',
        disclaimerParagraphs: [
          'Financial savings are mathematical estimates based on your entered cigarette consumption and pack price (without accounting for future tobacco price inflation or investment returns).',
          'The health recovery timeline summarizes widely published public-health reference milestones (e.g., WHO, CDC, and NHS general guidance) for educational and motivational reference only. Individual recovery varies depending on age, smoking duration, intensity, and existing medical conditions.',
          'This tool does not provide medical advice or diagnosis. If you are planning to quit smoking or experiencing withdrawal symptoms, please consult a qualified healthcare professional or a certified smoking cessation clinic.',
        ],
        errors: {
          invalid_cigarettes_per_day: `Daily cigarettes must be between ${MIN_CIGARETTES_PER_DAY} and ${MAX_CIGARETTES_PER_DAY}.`,
          invalid_price_per_pack: `Price per pack must be between ${MIN_PRICE_PER_PACK} and ${MAX_PRICE_PER_PACK}.`,
          invalid_cigarettes_per_pack: `Cigarettes per pack must be an integer between ${MIN_CIGARETTES_PER_PACK} and ${MAX_CIGARETTES_PER_PACK}.`,
          invalid_input_mode: 'Invalid duration input mode.',
          invalid_quit_days: `Smoke-free days must be between ${MIN_QUIT_DAYS} and ${MAX_QUIT_DAYS}.`,
          invalid_quit_date: `Please enter a valid date (YYYY-MM-DD), within ${MAX_QUIT_DAYS} days in the past or ${MAX_PLANNED_FUTURE_DAYS} days in the future.`,
          invalid_reference_date: 'Invalid reference date.',
        } as Record<SmokingCessationErrorCode, string>,
        reportTitle: 'Smoking Cessation Savings & Health Recovery Report',
        reportHabit: 'Smoking Habit',
        reportStatus: 'Status',
        reportSavedSoFar: 'Saved So Far',
        reportCigsAvoided: 'Cigarettes Avoided',
        reportYearly: '1-Year Savings',
        reportFiveYear: '5-Year Savings',
        reportTenYear: '10-Year Savings',
        reportMilestones: 'Health Milestones Achieved',
        reportDisclaimer:
          'Note: For reference only. Individual health recovery varies; please consult a healthcare professional for smoking cessation support.',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'クイックプリセット',
        presetNames: {
          light: 'ライト層 (1日5本・30日)',
          moderate: '1日1箱 (20本・30日)',
          heavy: 'ヘビー層 (1日40本・90日)',
          fresh_start: '禁煙スタート (15本・1日目)',
          one_year: '禁煙1年達成 (20本・365日)',
        } as Record<SmokingPresetId, string>,
        currencyLabel: '通貨',
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        inputSectionTitle: '喫煙習慣と禁煙期間',
        cigarettesPerDayLabel: '1日の喫煙本数',
        cigarettesUnit: '本/日',
        pricePerPackLabel: '1箱の価格',
        perPackUnit: '/ 箱',
        cigarettesPerPackLabel: '1箱の本数',
        packSizeUnit: '本/箱',
        modeLabel: '期間の入力方法',
        modeDays: '禁煙日数で入力',
        modeDate: '禁煙開始・予定日',
        quitDaysLabel: '禁煙経過日数',
        daysUnit: '日',
        quitDaysHint: `今日から開始は 0、小数（例：0.5 = 12時間）も入力できます（${MIN_QUIT_DAYS}〜${MAX_QUIT_DAYS} 日）。`,
        quitDateLabel: '禁煙開始日（または予定日）',
        quitDateHint: '過去の日付で現在の節約額を、未来の日付で禁煙プランの予測を確認できます。',
        dateShortcuts: [
          { label: '今日', offset: 0 },
          { label: '7日前', offset: -7 },
          { label: '30日前', offset: -30 },
          { label: '1年前', offset: -365 },
          { label: '予定: 7日後', offset: 7 },
        ],
        plannedBanner: (daysUntil: number, dateStr: string) =>
          `禁煙予定日：${dateStr}（あと ${daysUntil} 日）。開始日以降の節約額と健康回復タイムラインの予測を表示しています。`,
        startingTodayBanner:
          '禁煙 0 日目（今日スタート）！この瞬間から吸わなかった1本1本が節約と健康回復につながります。',
        quitBanner: (days: number, dateStr: string | null) =>
          dateStr
            ? `禁煙継続 ${formatNumber(days, 'ja-JP', 2)} 日目（開始日：${dateStr}）。素晴らしい継続です！`
            : `禁煙継続 ${formatNumber(days, 'ja-JP', 2)} 日目。素晴らしい継続です！`,
        kpiSavedTitle: 'これまでの節約額',
        kpiDailyCostSub: (daily: string, perCig: string) => `${daily}/日 · ${perCig}/本`,
        kpiAvoidedTitle: '吸わずに済んだ本数',
        kpiAvoidedSub: (packs: string, hours: string) =>
          `${packs} 箱分 · 約 ${hours} 時間を節約（1本約${ESTIMATED_MINUTES_PER_CIGARETTE}分換算）`,
        kpiYearlyTitle: '1年間の節約見込み',
        kpiYearlySub: (monthly: string, weekly: string) => `30日 ${monthly} · 1週 ${weekly}`,
        kpiLongTermTitle: '5年 / 10年 累計節約額',
        kpiFiveYearLabel: '5年間',
        kpiTenYearLabel: '10年間',
        projectionsTitle: '期間別の累計節約シミュレーション',
        projectionsSubtitle: '現在の喫煙コストをもとに 1年=365日、1か月=30日 で試算',
        colPeriod: '期間',
        colTargetDate: '目安日',
        colCigarettes: '節約本数',
        colPacks: '節約箱数',
        colSavings: '累計節約額',
        periodLabels: {
          '1_week': '1週間（7日）',
          '1_month': '1か月（30日）',
          '3_months': '3か月（90日）',
          '6_months': '6か月（180日）',
          '1_year': '1年（365日）',
          '5_years': '5年',
          '10_years': '10年',
        } as Record<ProjectionPeriodId, string>,
        timelineTitle: '禁煙後の健康回復タイムライン（一般的な公衆衛生目安）',
        timelineSubtitle: (done: number, total: number) =>
          `${total} 項目中 ${done} 項目の一般的な回復目安を達成`,
        nextMilestoneLabel: '次のマイルストーン',
        allMilestonesAchieved: '一覧の長期回復マイルストーンをすべて達成しました！',
        filterAll: 'すべて',
        filterAchieved: '達成済み',
        filterUpcoming: 'これから',
        emptyFilterText: '該当するマイルストーンはありません。',
        statusAchieved: '達成済み',
        statusUpcoming: '進行中',
        estDatePrefix: '目安',
        formatRemaining: (m: number) => formatRemainingTime(m, 'ja-JP'),
        milestones: {
          '20_min': {
            time: '20分後',
            title: '心拍数と血圧が下がり始める',
            desc: 'ニコチンによって上昇していた心拍数や血圧が、通常の範囲に向かって落ち着き始めます。',
          },
          '12_hours': {
            time: '12時間後',
            title: '血中の一酸化炭素濃度が正常水準へ',
            desc: '血液中の一酸化炭素が減少し、全身へ酸素を運ぶ力が回復し始めます。',
          },
          '24_hours': {
            time: '24時間後',
            title: '血中ニコチン低下・循環器負担が軽減開始',
            desc: '血中ニコチンが大きく低下し、喫煙による急性の心血管系への負担が和らぎ始めます。',
          },
          '48_hours': {
            time: '48時間後',
            title: '味覚・嗅覚が少しずつ回復',
            desc: '煙で鈍くなっていた神経末端の回復が始まり、食事の味や香りをより感じやすくなります。',
          },
          '72_hours': {
            time: '72時間後',
            title: '気管支がゆるみ呼吸が楽になる',
            desc: '気管支の緊張がほぐれ始め、呼吸のしやすさや体の軽さを感じやすくなります。',
          },
          '2_weeks': {
            time: '2週間〜3か月',
            title: '血行と肺機能が改善',
            desc: '全身の血液循環が良くなり、肺機能の改善によって歩行や運動が楽になってきます。',
          },
          '1_month': {
            time: '1〜9か月',
            title: '咳や息切れが徐々に減少',
            desc: '気道の線毛機能が回復し、たんの排出が改善して咳や息切れが減っていきます。',
          },
          '1_year': {
            time: '1年後',
            title: '冠動脈心疾患のリスクが約半分に低下',
            desc: '喫煙を続けた場合と比べ、冠動脈心疾患の超過リスクがおよそ半分程度まで下がるとされています。',
          },
          '5_years': {
            time: '5年後',
            title: '脳卒中リスクが大きく低下',
            desc: '血管の回復が進み、5〜15年かけて脳卒中のリスクが非喫煙者に近づいていきます。',
          },
          '10_years': {
            time: '10年後',
            title: '肺がん死亡リスクが約半分に',
            desc: '喫煙継続者と比べて肺がんによる死亡リスクが約半分に低下し、口腔・咽頭・食道など他のがんリスクも減少します。',
          },
          '15_years': {
            time: '15年後',
            title: '冠動脈心疾患リスクが非喫煙者に近づく',
            desc: '長期的な冠動脈心疾患のリスクが、喫煙歴のない人と同水準に近づくとされています。',
          },
        } as Record<HealthMilestoneId, { time: string; title: string; desc: string }>,
        disclaimerTitle: 'ご注意・免責事項',
        disclaimerParagraphs: [
          '節約金額は入力された喫煙本数と1箱価格に基づく単純試算であり、将来のたばこ税改定や運用利回り等は考慮していません。',
          '健康回復タイムラインは WHO・CDC・NHS 等の一般的な公衆衛生資料に基づく目安であり、あくまで参考情報です。実際の回復速度は年齢・喫煙歴・健康状態により個人差があります。',
          '本ツールは医療行為や診断の代替にはなりません。禁煙のご相談や離脱症状への対処については、医師や禁煙外来などの専門家へご相談ください。',
        ],
        errors: {
          invalid_cigarettes_per_day: `1日の喫煙本数は ${MIN_CIGARETTES_PER_DAY}〜${MAX_CIGARETTES_PER_DAY} の範囲で入力してください。`,
          invalid_price_per_pack: `1箱の価格は ${MIN_PRICE_PER_PACK}〜${MAX_PRICE_PER_PACK} の範囲で入力してください。`,
          invalid_cigarettes_per_pack: `1箱の本数は ${MIN_CIGARETTES_PER_PACK}〜${MAX_CIGARETTES_PER_PACK} の整数で入力してください。`,
          invalid_input_mode: '入力モードが正しくありません。',
          invalid_quit_days: `禁煙日数は ${MIN_QUIT_DAYS}〜${MAX_QUIT_DAYS} 日の範囲で入力してください。`,
          invalid_quit_date: `有効な日付（YYYY-MM-DD）を入力してください（過去 ${MAX_QUIT_DAYS} 日〜未来 ${MAX_PLANNED_FUTURE_DAYS} 日以内）。`,
          invalid_reference_date: '基準日が正しくありません。',
        } as Record<SmokingCessationErrorCode, string>,
        reportTitle: '禁煙節約＆健康回復レポート',
        reportHabit: '喫煙習慣',
        reportStatus: 'ステータス',
        reportSavedSoFar: 'これまでの節約額',
        reportCigsAvoided: '節約本数',
        reportYearly: '1年間の節約見込み',
        reportFiveYear: '5年間の節約見込み',
        reportTenYear: '10年間の節約見込み',
        reportMilestones: '達成した健康マイルストーン',
        reportDisclaimer:
          '※本試算および健康回復目安は参考情報です。禁煙の際は医師・禁煙外来などの専門家へご相談ください。',
      }
    }

    return {
      presetsTitle: '快捷预设',
      presetNames: {
        light: '轻度吸烟（5支/天 · 30天）',
        moderate: '日均一包（20支/天 · 30天）',
        heavy: '重度吸烟（40支/天 · 90天）',
        fresh_start: '刚开始戒烟（15支/天 · 第1天）',
        one_year: '戒烟满一年（20支/天 · 365天）',
      } as Record<SmokingPresetId, string>,
      currencyLabel: '币种',
      reset: '重置',
      copyReport: '复制报告',
      inputSectionTitle: '吸烟习惯与戒烟进度',
      cigarettesPerDayLabel: '每日吸烟支数',
      cigarettesUnit: '支/天',
      pricePerPackLabel: '每包香烟价格',
      perPackUnit: '/ 包',
      cigarettesPerPackLabel: '每包支数',
      packSizeUnit: '支/包',
      modeLabel: '戒烟时间输入方式',
      modeDays: '按已戒烟天数',
      modeDate: '按戒烟/计划日期',
      quitDaysLabel: '已戒烟天数',
      daysUnit: '天',
      quitDaysHint: `填 0 表示今天开始，也可填小数（如 0.5 天 = 12 小时），范围 ${MIN_QUIT_DAYS}–${MAX_QUIT_DAYS} 天。`,
      quitDateLabel: '戒烟日期（支持过去日期或未来计划戒烟日期）',
      quitDateHint: '选过去日期可计算已省金额与已达成的恢复节点；选未来日期可预览计划戒烟后的省钱与恢复日程。',
      dateShortcuts: [
        { label: '今天开始', offset: 0 },
        { label: '7 天前', offset: -7 },
        { label: '30 天前', offset: -30 },
        { label: '1 年前', offset: -365 },
        { label: '计划：7 天后', offset: 7 },
      ],
      plannedBanner: (daysUntil: number, dateStr: string) =>
        `计划戒烟日期：${dateStr}（距今天还有 ${daysUntil} 天）。以下展示从该日期开始后的预计节省金额与健康恢复时间线。`,
      startingTodayBanner:
        '戒烟第 0 天（今天起步）！从此刻起少吸的每一支烟，都在为你省下开支并启动身体恢复。',
      quitBanner: (days: number, dateStr: string | null) =>
        dateStr
          ? `已坚持戒烟 ${formatNumber(days, 'zh-CN', 2)} 天（起始日期：${dateStr}），继续保持！`
          : `已坚持戒烟 ${formatNumber(days, 'zh-CN', 2)} 天，继续保持！`,
      kpiSavedTitle: '累计已节省金额',
      kpiDailyCostSub: (daily: string, perCig: string) => `日均 ${daily} · 单支 ${perCig}`,
      kpiAvoidedTitle: '累计少吸支数',
      kpiAvoidedSub: (packs: string, hours: string) =>
        `相当于 ${packs} 包 · 约省下 ${hours} 小时（按每支 ${ESTIMATED_MINUTES_PER_CIGARETTE} 分钟估）`,
      kpiYearlyTitle: '1 年预计节省',
      kpiYearlySub: (monthly: string, weekly: string) => `30天 ${monthly} · 每周 ${weekly}`,
      kpiLongTermTitle: '5 年 / 10 年累计节省',
      kpiFiveYearLabel: '5 年累计',
      kpiTenYearLabel: '10 年累计',
      projectionsTitle: '长期节省金额预测表',
      projectionsSubtitle: '按当前烟价与每日支数静态推算（1 年按 365 天、1 个月按 30 天计）',
      colPeriod: '时间周期',
      colTargetDate: '预计达成日期',
      colCigarettes: '少吸支数',
      colPacks: '少买包数',
      colSavings: '预计节省金额',
      periodLabels: {
        '1_week': '1 周（7 天）',
        '1_month': '1 个月（30 天）',
        '3_months': '3 个月（90 天）',
        '6_months': '6 个月（180 天）',
        '1_year': '1 年（365 天）',
        '5_years': '5 年',
        '10_years': '10 年',
      } as Record<ProjectionPeriodId, string>,
      timelineTitle: '戒烟后健康恢复时间线（公开健康常识参考）',
      timelineSubtitle: (done: number, total: number) =>
        `已达成 ${done} / ${total} 个常见健康恢复参考节点`,
      nextMilestoneLabel: '下一个恢复节点',
      allMilestonesAchieved: '所列长期健康恢复参考节点已全部达成！',
      filterAll: '全部',
      filterAchieved: '已达成',
      filterUpcoming: '待达成',
      emptyFilterText: '当前筛选条件下暂无节点。',
      statusAchieved: '已达成',
      statusUpcoming: '恢复中',
      estDatePrefix: '预计',
      formatRemaining: (m: number) => formatRemainingTime(m, 'zh-CN'),
      milestones: {
        '20_min': {
          time: '20 分钟',
          title: '心率与血压开始回落',
          desc: '因尼古丁刺激而升高的心率和血压开始逐步向正常水平回落。',
        },
        '12_hours': {
          time: '12 小时',
          title: '血液一氧化碳水平恢复正常',
          desc: '血液中一氧化碳含量降至正常范围，红细胞携氧能力明显改善。',
        },
        '24_hours': {
          time: '24 小时',
          title: '体内尼古丁大幅下降，心血管负荷减轻',
          desc: '血液中的尼古丁水平显著下降，吸烟带来的急性心血管压力开始缓解。',
        },
        '48_hours': {
          time: '48 小时',
          title: '味觉与嗅觉开始敏感恢复',
          desc: '受损的神经末梢开始修复，对食物味道和气味的感知能力逐渐提升。',
        },
        '72_hours': {
          time: '72 小时',
          title: '支气管开始舒张，呼吸更顺畅',
          desc: '支气管平滑肌逐渐放松，呼吸阻力减轻，整体精力开始回升。',
        },
        '2_weeks': {
          time: '2 周 – 3 个月',
          title: '血液循环与肺功能逐步改善',
          desc: '末梢血液循环明显改善，肺功能逐渐提升，快走与日常运动更轻松。',
        },
        '1_month': {
          time: '1 – 9 个月',
          title: '咳嗽与气短逐渐减少',
          desc: '肺部纤毛功能逐步恢复，清除黏液能力增强，咳嗽、咳痰与气短现象减少。',
        },
        '1_year': {
          time: '1 年',
          title: '冠心病额外风险下降约一半',
          desc: '与继续吸烟者相比，冠心病的额外患病风险大致下降至约一半左右。',
        },
        '5_years': {
          time: '5 年',
          title: '中风风险显著降低',
          desc: '血管状态持续修复，戒烟 5–15 年间中风风险逐步向不吸烟者水平靠拢。',
        },
        '10_years': {
          time: '10 年',
          title: '肺癌死亡风险降至约一半',
          desc: '与继续吸烟者相比，死于肺癌的风险大约减半，口腔、咽喉、食道等癌症风险也明显下降。',
        },
        '15_years': {
          time: '15 年',
          title: '冠心病风险接近从未吸烟者',
          desc: '长期冠心病发病风险逐步接近从未吸烟人群的水平。',
        },
      } as Record<HealthMilestoneId, { time: string; title: string; desc: string }>,
      disclaimerTitle: '重要提示与免责声明',
      disclaimerParagraphs: [
        '节省金额基于您输入的每日吸烟支数、每包价格与每包支数静态计算（未计入未来烟价波动或理财复利收益）。',
        '健康恢复时间线整理自 WHO、CDC、NHS 等机构发布的公开健康科普常识节点，仅用于科普与自我激励参考；实际恢复节奏因年龄、烟龄、吸烟量及个人基础健康状况而异。',
        '本工具仅供参考，不构成任何医疗诊断或治疗建议。如需科学戒烟方案、尼古丁替代疗法或缓解戒断反应，请咨询专业医生或正规戒烟门诊。',
      ],
      errors: {
        invalid_cigarettes_per_day: `每日吸烟支数需在 ${MIN_CIGARETTES_PER_DAY}–${MAX_CIGARETTES_PER_DAY} 之间。`,
        invalid_price_per_pack: `每包价格需在 ${MIN_PRICE_PER_PACK}–${MAX_PRICE_PER_PACK} 之间。`,
        invalid_cigarettes_per_pack: `每包支数需为 ${MIN_CIGARETTES_PER_PACK}–${MAX_CIGARETTES_PER_PACK} 之间的整数。`,
        invalid_input_mode: '戒烟时间输入方式无效。',
        invalid_quit_days: `已戒烟天数需在 ${MIN_QUIT_DAYS}–${MAX_QUIT_DAYS} 天之间。`,
        invalid_quit_date: `请输入有效的公历日期（YYYY-MM-DD），且在过去 ${MAX_QUIT_DAYS} 天至未来 ${MAX_PLANNED_FUTURE_DAYS} 天范围内。`,
        invalid_reference_date: '参考日期格式无效。',
      } as Record<SmokingCessationErrorCode, string>,
      reportTitle: '戒烟节省与健康恢复报告',
      reportHabit: '原吸烟习惯',
      reportStatus: '当前状态',
      reportSavedSoFar: '已节省金额',
      reportCigsAvoided: '少吸支数',
      reportYearly: '1 年预计节省',
      reportFiveYear: '5 年预计节省',
      reportTenYear: '10 年预计节省',
      reportMilestones: '健康恢复节点进度',
      reportDisclaimer: '注：本测算与健康恢复时间线仅供参考，科学戒烟请咨询专业医生或戒烟门诊。',
    }
  }, [language])

  const applyPreset = (preset: SmokingPreset) => {
    setCigarettesPerDayInput(String(preset.cigarettesPerDay))
    setPricePerPackInput(String(preset.pricePerPack))
    setCigarettesPerPackInput(String(preset.cigarettesPerPack))
    setInputMode('days')
    setQuitDaysInput(String(preset.quitDays))
    setQuitDateInput(addDaysToIsoDate(todayIso, -preset.quitDays) ?? todayIso)
  }

  const handleReset = () => {
    setCigarettesPerDayInput(String(DEFAULT_CIGARETTES_PER_DAY))
    setPricePerPackInput(String(DEFAULT_PRICE_PER_PACK))
    setCigarettesPerPackInput(String(DEFAULT_CIGARETTES_PER_PACK))
    setInputMode('days')
    setQuitDaysInput(String(DEFAULT_QUIT_DAYS))
    setQuitDateInput(defaultQuitDate)
    setMilestoneFilter('all')
  }

  const handleSwitchMode = (nextMode: QuitInputMode) => {
    if (nextMode === inputMode) return
    if (nextMode === 'date' && Number.isFinite(parsedQuitDays) && parsedQuitDays >= 0) {
      const synced = addDaysToIsoDate(todayIso, -Math.floor(parsedQuitDays))
      if (synced) setQuitDateInput(synced)
    } else if (nextMode === 'days' && result.ok) {
      setQuitDaysInput(String(Math.floor(result.quitDays)))
    }
    setInputMode(nextMode)
  }

  const filteredMilestones = useMemo(() => {
    if (!result.ok) return []
    if (milestoneFilter === 'achieved') return result.milestones.filter(m => m.achieved)
    if (milestoneFilter === 'upcoming') return result.milestones.filter(m => !m.achieved)
    return result.milestones
  }, [result, milestoneFilter])

  const reportText = useMemo(() => {
    if (!result.ok) return ''
    const statusText =
      result.status === 'planned'
        ? ui.plannedBanner(result.daysUntilQuit, result.quitDate ?? '')
        : result.status === 'starting_today'
          ? ui.startingTodayBanner
          : ui.quitBanner(result.quitDays, result.quitDate)

    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.reportHabit}: ${result.cigarettesPerDay} ${ui.cigarettesUnit}, ${formatMoney(result.pricePerPack, currency, locale)} / ${result.cigarettesPerPack} ${ui.packSizeUnit}`,
      `${ui.reportStatus}: ${statusText}`,
      `${ui.reportSavedSoFar}: ${formatMoney(result.savedSoFar, currency, locale)}`,
      `${ui.reportCigsAvoided}: ${formatNumber(result.cigarettesAvoided, locale, 1)} (${formatNumber(result.packsAvoided, locale, 2)} packs)`,
      `${ui.reportYearly}: ${formatMoney(result.yearlySavings, currency, locale)}`,
      `${ui.reportFiveYear}: ${formatMoney(result.fiveYearSavings, currency, locale)}`,
      `${ui.reportTenYear}: ${formatMoney(result.tenYearSavings, currency, locale)}`,
      `${ui.reportMilestones}: ${result.achievedMilestoneCount} / ${result.totalMilestones}`,
      ...result.milestones.map(m => {
        const meta = ui.milestones[m.id]
        const mark = m.achieved ? '[x]' : '[ ]'
        return `  ${mark} ${meta.time} - ${meta.title} (${m.progressPercent}%)`
      }),
      '',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [result, currency, locale, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Toolbar: Presets, Currency, Reset, Copy */}
        <div className="card p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                {ui.presetsTitle}
              </span>
              {SMOKING_PRESETS.map(preset => (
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
              <div className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-50 dark:bg-gray-900">
                {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map(code => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    aria-label={`${ui.currencyLabel}: ${code}`}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors ${
                      currency === code
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {CURRENCY_CONFIG[code].label}
                  </button>
                ))}
              </div>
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
        </div>

        {/* Input Card */}
        <div className="card p-5 space-y-5">
          <div className="flex items-center gap-2">
            <CigaretteOff className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold">{ui.inputSectionTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Cigarettes per day */}
            <div className="space-y-2">
              <label className="label" htmlFor="cigs-per-day">
                {ui.cigarettesPerDayLabel}
              </label>
              <div className="relative">
                <input
                  id="cigs-per-day"
                  type="number"
                  min={MIN_CIGARETTES_PER_DAY}
                  max={MAX_CIGARETTES_PER_DAY}
                  step="1"
                  value={cigarettesPerDayInput}
                  onChange={e => setCigarettesPerDayInput(e.target.value)}
                  className="input-field pr-16 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.cigarettesUnit}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CIGARETTES_QUICK_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCigarettesPerDayInput(String(v))}
                    className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                      parsedCigarettesPerDay === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Price per pack */}
            <div className="space-y-2">
              <label className="label" htmlFor="price-per-pack">
                {ui.pricePerPackLabel}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-500 dark:text-gray-400">
                  {CURRENCY_CONFIG[currency].symbol}
                </span>
                <input
                  id="price-per-pack"
                  type="number"
                  min={MIN_PRICE_PER_PACK}
                  max={MAX_PRICE_PER_PACK}
                  step="0.5"
                  value={pricePerPackInput}
                  onChange={e => setPricePerPackInput(e.target.value)}
                  className="input-field pl-7 pr-14 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.perPackUnit}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(currency === 'JPY'
                  ? [500, 580, 600, 650]
                  : currency === 'USD' || currency === 'EUR'
                    ? [8, 10, 12, 15]
                    : [15, 20, 25, 30, 50]
                ).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPricePerPackInput(String(v))}
                    className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                      parsedPricePerPack === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {CURRENCY_CONFIG[currency].symbol}
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Cigarettes per pack */}
            <div className="space-y-2">
              <label className="label" htmlFor="cigs-per-pack">
                {ui.cigarettesPerPackLabel}
              </label>
              <div className="relative">
                <input
                  id="cigs-per-pack"
                  type="number"
                  min={MIN_CIGARETTES_PER_PACK}
                  max={MAX_CIGARETTES_PER_PACK}
                  step="1"
                  value={cigarettesPerPackInput}
                  onChange={e => setCigarettesPerPackInput(e.target.value)}
                  className="input-field pr-16 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.packSizeUnit}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PACK_SIZE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCigarettesPerPackInput(String(v))}
                    className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                      parsedCigarettesPerPack === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quit Duration / Date Switcher */}
          <div className="pt-4 border-t border-gray-200 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.modeLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-50 dark:bg-gray-900">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('days')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inputMode === 'days'
                      ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{ui.modeDays}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('date')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inputMode === 'date'
                      ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>{ui.modeDate}</span>
                </button>
              </div>
            </div>

            {inputMode === 'days' ? (
              <div className="space-y-2">
                <label className="label" htmlFor="quit-days">
                  {ui.quitDaysLabel}
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="relative sm:w-56">
                    <input
                      id="quit-days"
                      type="number"
                      min={MIN_QUIT_DAYS}
                      max={MAX_QUIT_DAYS}
                      step="1"
                      value={quitDaysInput}
                      onChange={e => setQuitDaysInput(e.target.value)}
                      className="input-field pr-14 font-mono"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
                      {ui.daysUnit}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUIT_DAYS_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setQuitDaysInput(String(v))}
                        className={`px-2.5 py-1 rounded text-xs font-mono border transition-colors ${
                          parsedQuitDays === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {v} {ui.daysUnit}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.quitDaysHint}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="label" htmlFor="quit-date">
                  {ui.quitDateLabel}
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    id="quit-date"
                    type="date"
                    value={quitDateInput}
                    onChange={e => setQuitDateInput(e.target.value)}
                    className="input-field sm:w-56 font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {ui.dateShortcuts.map(sc => {
                      const target = addDaysToIsoDate(todayIso, sc.offset) ?? todayIso
                      return (
                        <button
                          key={sc.label}
                          type="button"
                          onClick={() => setQuitDateInput(target)}
                          className={`px-2.5 py-1 rounded text-xs border transition-colors ${
                            quitDateInput === target
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          {sc.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.quitDateHint}</p>
              </div>
            )}
          </div>
        </div>

        {/* Validation Error */}
        {'error' in result && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium">{ui.errors[result.error]}</p>
              <p className="text-xs opacity-75 font-mono mt-0.5">error_code: {result.error}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result.ok && (
          <>
            {/* Status Banner */}
            <div
              className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-sm ${
                result.status === 'planned'
                  ? 'border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200'
                  : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <Award className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>
                {result.status === 'planned'
                  ? ui.plannedBanner(result.daysUntilQuit, result.quitDate ?? '')
                  : result.status === 'starting_today'
                    ? ui.startingTodayBanner
                    : ui.quitBanner(result.quitDays, result.quitDate)}
              </span>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 border-emerald-200/80 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/60 to-white dark:from-emerald-950/20 dark:to-gray-900">
                <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiSavedTitle}</span>
                  <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  {formatMoney(result.savedSoFar, currency, locale)}
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiDailyCostSub(
                    formatMoney(result.dailyCost, currency, locale),
                    formatMoney(result.pricePerCigarette, currency, locale)
                  )}
                </p>
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiAvoidedTitle}</span>
                  <CigaretteOff className="w-4 h-4 text-brand-500" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatNumber(result.cigarettesAvoided, locale, 1)}
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAvoidedSub(
                    formatNumber(result.packsAvoided, locale, 2),
                    formatNumber(result.timeReclaimedHours, locale, 1)
                  )}
                </p>
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiYearlyTitle}</span>
                  <Coins className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(result.yearlySavings, currency, locale)}
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiYearlySub(
                    formatMoney(result.monthlyCost, currency, locale),
                    formatMoney(result.weeklyCost, currency, locale)
                  )}
                </p>
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiLongTermTitle}</span>
                  <TrendingUp className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="mt-2 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiFiveYearLabel}
                    </span>
                    <span className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatMoney(result.fiveYearSavings, currency, locale)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.kpiTenYearLabel}
                    </span>
                    <span className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400">
                      {formatMoney(result.tenYearSavings, currency, locale)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Savings Projection Table */}
            <div className="card p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-brand-500" />
                  <span>{ui.projectionsTitle}</span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.projectionsSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.colPeriod}</th>
                      <th className="py-2 px-3 text-left font-medium">{ui.colTargetDate}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colCigarettes}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colPacks}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.colSavings}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.projections.map(proj => {
                      const barPct =
                        result.tenYearSavings > 0
                          ? Math.max(2, Math.min(100, (proj.moneySaved / result.tenYearSavings) * 100))
                          : 0
                      const highlight =
                        proj.id === '1_year' || proj.id === '5_years' || proj.id === '10_years'
                      return (
                        <tr
                          key={proj.id}
                          className={
                            highlight ? 'bg-gray-50/70 dark:bg-gray-800/30 font-medium' : undefined
                          }
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            {ui.periodLabels[proj.id]}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {proj.estimatedDate ?? '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                            {formatNumber(proj.cigarettesAvoided, locale, 1)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {formatNumber(proj.packsAvoided, locale, 1)}
                          </td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <div className="flex flex-col items-end gap-1">
                              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                {formatMoney(proj.moneySaved, currency, locale)}
                              </span>
                              <div className="w-28 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full"
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Health Recovery Timeline */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    <span>{ui.timelineTitle}</span>
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {ui.timelineSubtitle(result.achievedMilestoneCount, result.totalMilestones)}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 p-0.5 bg-gray-50 dark:bg-gray-900 self-start">
                  {(
                    [
                      ['all', ui.filterAll],
                      ['achieved', ui.filterAchieved],
                      ['upcoming', ui.filterUpcoming],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMilestoneFilter(key)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        milestoneFilter === key
                          ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Next Milestone Callout */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                {result.nextMilestone ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="badge bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                        {ui.nextMilestoneLabel}
                      </span>
                      <span className="font-medium">
                        {ui.milestones[result.nextMilestone.id].time} ·{' '}
                        {ui.milestones[result.nextMilestone.id].title}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-gray-600 dark:text-gray-300">
                      {ui.formatRemaining(result.nextMilestone.remainingMinutes)}
                      {result.nextMilestone.estimatedDate
                        ? ` (${ui.estDatePrefix} ${result.nextMilestone.estimatedDate})`
                        : ''}
                    </span>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{ui.allMilestonesAchieved}</span>
                  </div>
                )}
              </div>

              {/* Milestone List */}
              {filteredMilestones.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                  {ui.emptyFilterText}
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredMilestones.map(milestone => {
                    const meta = ui.milestones[milestone.id]
                    return (
                      <div
                        key={milestone.id}
                        className={`rounded-xl border p-4 transition-colors ${
                          milestone.achieved
                            ? 'border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/15'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {milestone.achieved ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                            ) : (
                              <Clock className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono">
                                  {meta.time}
                                </span>
                                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                  {meta.title}
                                </h3>
                              </div>
                              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                                {meta.desc}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 flex-shrink-0">
                            <span
                              className={`badge ${
                                milestone.achieved
                                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {milestone.achieved
                                ? ui.statusAchieved
                                : `${milestone.progressPercent}% · ${ui.formatRemaining(milestone.remainingMinutes)}`}
                            </span>
                            {milestone.estimatedDate && (
                              <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                                {ui.estDatePrefix}: {milestone.estimatedDate}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 h-1.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              milestone.achieved ? 'bg-emerald-500' : 'bg-brand-500'
                            }`}
                            style={{ width: `${milestone.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* Health & Medical Disclaimer */}
        <div className="card p-5 border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{ui.disclaimerTitle}</span>
          </div>
          <div className="space-y-1.5 text-xs text-amber-900/85 dark:text-amber-200/85 leading-relaxed">
            {ui.disclaimerParagraphs.map((para, idx) => (
              <p key={idx} className="flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 opacity-75" />
                <span>{para}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
