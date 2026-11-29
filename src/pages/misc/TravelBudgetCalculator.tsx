import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_TRAVEL_DAYS,
  DEFAULT_TRAVELERS,
  parseAndCalculateTravelBudget,
  TRAVEL_TIER_PRESETS,
  type TravelBudgetCategoryKey,
  type TravelBudgetErrorCode,
  type TravelTierPreset,
} from '../../lib/travelBudgetCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Compass,
  Hotel,
  Plane,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react'

const QUICK_DAYS = [2, 3, 5, 7, 10]
const QUICK_TRAVELERS = [1, 2, 3, 4, 6]

const CATEGORY_COLORS: Record<
  TravelBudgetCategoryKey,
  { bar: string; dot: string; badge: string }
> = {
  transport: {
    bar: 'bg-sky-500',
    dot: 'bg-sky-500',
    badge: 'text-sky-600 dark:text-sky-400',
  },
  accommodation: {
    bar: 'bg-indigo-500',
    dot: 'bg-indigo-500',
    badge: 'text-indigo-600 dark:text-indigo-400',
  },
  meals: {
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
  },
  tickets: {
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
  },
  shopping: {
    bar: 'bg-rose-500',
    dot: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400',
  },
}

const DEFAULT_PRESET = TRAVEL_TIER_PRESETS[1] // comfort

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function TravelBudgetCalculator() {
  const { language } = useI18n()

  const [daysInput, setDaysInput] = useState<string>(String(DEFAULT_TRAVEL_DAYS))
  const [travelersInput, setTravelersInput] = useState<string>(
    String(DEFAULT_TRAVELERS)
  )
  const [transportInput, setTransportInput] = useState<string>(
    String(DEFAULT_PRESET.transport)
  )
  const [accommodationInput, setAccommodationInput] = useState<string>(
    String(DEFAULT_PRESET.accommodationPerNight)
  )
  const [mealsInput, setMealsInput] = useState<string>(
    String(DEFAULT_PRESET.mealsPerPersonPerDay)
  )
  const [ticketsInput, setTicketsInput] = useState<string>(
    String(DEFAULT_PRESET.tickets)
  )
  const [shoppingInput, setShoppingInput] = useState<string>(
    String(DEFAULT_PRESET.shopping)
  )
  const [budgetLimitInput, setBudgetLimitInput] = useState<string>('10000')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Tier Presets (Click to Fill Reference Values)',
        copyResult: 'Copy Result',
        clear: 'Clear',
        tripBasicsTitle: 'Trip Info & Budget Limit',
        expensesTitle: 'Expense Breakdown Inputs',
        daysLabel: 'Travel Days',
        daysPlaceholder: 'e.g. 5',
        dayUnit: (n: number) => `${n}d`,
        travelersLabel: 'Travelers',
        travelersPlaceholder: 'e.g. 2',
        travelerUnit: (n: number) => `${n}p`,
        budgetLimitLabel: 'Budget Limit (Optional)',
        budgetLimitPlaceholder: 'Leave blank for no ceiling',
        budgetLimitHint: 'Over-budget alert triggers when total exceeds this limit',
        transportLabel: 'Transportation (Round-trip Total)',
        transportPlaceholder: 'Flights, trains, local transit',
        accommodationLabel: 'Accommodation (Per Night × Days)',
        accommodationPlaceholder: 'Nightly hotel / stay cost',
        mealsLabel: 'Meals (Per Person / Day)',
        mealsPlaceholder: 'Daily food & drinks per person',
        ticketsLabel: 'Tickets & Activities (Total)',
        ticketsPlaceholder: 'Attractions, tours, shows',
        shoppingLabel: 'Shopping & Others (Total)',
        shoppingPlaceholder: 'Souvenirs, insurance, contingency',
        subtotalPreview: 'Subtotal',
        emptyHint:
          'Enter travel days, number of travelers, and expense items or choose a quick preset above.',
        overBudgetTitle: 'Over Budget Alert',
        overBudgetDesc: (total: string, limit: string, over: string, pct: string) =>
          `Total budget ${total} exceeds your ${limit} limit (${pct}% used) by ${over}.`,
        withinBudgetTitle: 'Within Budget',
        withinBudgetDesc: (total: string, limit: string, rem: string, pct: string) =>
          `Total budget ${total} is within your ${limit} limit (${pct}% used), with ${rem} remaining.`,
        totalBudget: 'Total Budget',
        totalMeta: (d: number, p: number) => `${d} days · ${p} travelers`,
        perPersonBudget: 'Per Person',
        perPersonMeta: (p: number) => `Total ÷ ${p} travelers`,
        perDayBudget: 'Per Day',
        perDayMeta: (d: number) => `Total ÷ ${d} days`,
        perPersonPerDay: 'Per Person / Day',
        perPersonPerDayMeta: (d: number, p: number) => `Total ÷ (${d} × ${p})`,
        breakdownTitle: 'Category Breakdown & Share',
        breakdownTotalLabel: 'Sum of Categories',
        zeroBudgetNote: 'All expense items are currently 0.',
        categories: {
          transport: 'Transportation (Round-trip)',
          accommodation: 'Accommodation',
          meals: 'Meals',
          tickets: 'Tickets & Activities',
          shopping: 'Shopping & Others',
        } as Record<TravelBudgetCategoryKey, string>,
        formulaAccommodation: (nightly: string, days: number) =>
          `${nightly} × ${days} nights/days`,
        formulaMeals: (daily: string, days: number, travelers: number) =>
          `${daily} × ${days}d × ${travelers}p`,
        copyHeader: 'Travel Budget Summary',
        copyDaysTravelers: (d: number, p: number) =>
          `Trip: ${d} days, ${p} travelers`,
        copyTotal: 'Total Budget',
        copyPerPerson: 'Per Person',
        copyPerDay: 'Per Day',
        copyPerPersonDay: 'Per Person / Day',
        copyLimitOver: (limit: string, over: string) =>
          `Budget Limit: ${limit} (Over budget by ${over})`,
        copyLimitOk: (limit: string, rem: string) =>
          `Budget Limit: ${limit} (Remaining ${rem})`,
        disclaimer:
          'Preset values are for reference only; every field can be adjusted manually to match your destination and currency.',
        errors: {
          invalid_days: 'Travel days must be a valid whole number.',
          non_positive_days: 'Travel days must be greater than 0.',
          days_out_of_range: 'Travel days cannot exceed 365.',
          invalid_travelers: 'Number of travelers must be a valid whole number.',
          non_positive_travelers: 'Number of travelers must be greater than 0.',
          travelers_out_of_range: 'Number of travelers cannot exceed 500.',
          invalid_transport: 'Transportation budget must be a valid number.',
          negative_transport: 'Transportation budget cannot be negative.',
          invalid_accommodation: 'Accommodation per night must be a valid number.',
          negative_accommodation: 'Accommodation per night cannot be negative.',
          invalid_meals: 'Meals per person per day must be a valid number.',
          negative_meals: 'Meals per person per day cannot be negative.',
          invalid_tickets: 'Tickets & activities budget must be a valid number.',
          negative_tickets: 'Tickets & activities budget cannot be negative.',
          invalid_shopping: 'Shopping & others budget must be a valid number.',
          negative_shopping: 'Shopping & others budget cannot be negative.',
          invalid_budget_limit: 'Budget limit must be a valid number.',
          negative_budget_limit: 'Budget limit cannot be negative.',
          non_positive_budget_limit: 'Budget limit must be greater than 0.',
          amount_out_of_range: 'Input amount exceeds the allowed maximum.',
        } as Record<TravelBudgetErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'クイックプラン（参考値を一括入力）',
        copyResult: '結果をコピー',
        clear: 'クリア',
        tripBasicsTitle: '旅行日数・人数・予算上限',
        expensesTitle: '費用項目入力',
        daysLabel: '旅行日数',
        daysPlaceholder: '例: 5',
        dayUnit: (n: number) => `${n}日`,
        travelersLabel: '旅行人数',
        travelersPlaceholder: '例: 2',
        travelerUnit: (n: number) => `${n}名`,
        budgetLimitLabel: '予算上限（任意）',
        budgetLimitPlaceholder: '空欄で上限なし',
        budgetLimitHint: '合計がこの上限を超えると赤字アラートを表示します',
        transportLabel: '交通費（往復合計）',
        transportPlaceholder: '航空券・新幹線など',
        accommodationLabel: '宿泊費（1泊 × 日数）',
        accommodationPlaceholder: '1泊あたりの宿泊費',
        mealsLabel: '食事代（1人1日あたり）',
        mealsPlaceholder: '1人1日あたりの食費',
        ticketsLabel: '入場券・アクティビティ（合計）',
        ticketsPlaceholder: '観光施設・体験ツアーなど',
        shoppingLabel: '買い物・その他（合計）',
        shoppingPlaceholder: 'お土産・保険・予備費など',
        subtotalPreview: '小計',
        emptyHint:
          '旅行日数・人数・各費用を入力するか、上のクイックプランを選択してください。',
        overBudgetTitle: '予算オーバー警告',
        overBudgetDesc: (total: string, limit: string, over: string, pct: string) =>
          `合計予算 ${total} は上限 ${limit}（消化率 ${pct}%）を ${over} 超過しています。`,
        withinBudgetTitle: '予算内',
        withinBudgetDesc: (total: string, limit: string, rem: string, pct: string) =>
          `合計予算 ${total} は上限 ${limit} 以内です（消化率 ${pct}%、残り ${rem}）。`,
        totalBudget: '合計予算',
        totalMeta: (d: number, p: number) => `${d}日間 · ${p}名`,
        perPersonBudget: '1人あたり予算',
        perPersonMeta: (p: number) => `合計 ÷ ${p}名`,
        perDayBudget: '1日あたり予算',
        perDayMeta: (d: number) => `合計 ÷ ${d}日`,
        perPersonPerDay: '1人1日あたり',
        perPersonPerDayMeta: (d: number, p: number) => `合計 ÷ (${d} × ${p})`,
        breakdownTitle: '項目別内訳と構成比',
        breakdownTotalLabel: '項目合計',
        zeroBudgetNote: '現在すべての費用項目が 0 です。',
        categories: {
          transport: '交通費（往復）',
          accommodation: '宿泊費',
          meals: '食事代',
          tickets: '入場券・アクティビティ',
          shopping: '買い物・その他',
        } as Record<TravelBudgetCategoryKey, string>,
        formulaAccommodation: (nightly: string, days: number) =>
          `${nightly} × ${days}日`,
        formulaMeals: (daily: string, days: number, travelers: number) =>
          `${daily} × ${days}日 × ${travelers}名`,
        copyHeader: '旅行予算サマリー',
        copyDaysTravelers: (d: number, p: number) => `日程: ${d}日間 / ${p}名`,
        copyTotal: '合計予算',
        copyPerPerson: '1人あたり',
        copyPerDay: '1日あたり',
        copyPerPersonDay: '1人1日あたり',
        copyLimitOver: (limit: string, over: string) =>
          `予算上限: ${limit}（超過 ${over}）`,
        copyLimitOk: (limit: string, rem: string) =>
          `予算上限: ${limit}（残額 ${rem}）`,
        disclaimer:
          'プリセットの金額は参考値です。すべての項目は渡航先や通貨に合わせて手動で変更できます。',
        errors: {
          invalid_days: '旅行日数は整数で入力してください。',
          non_positive_days: '旅行日数は 1 日以上で入力してください。',
          days_out_of_range: '旅行日数は 365 日以下で入力してください。',
          invalid_travelers: '旅行人数は整数で入力してください。',
          non_positive_travelers: '旅行人数は 1 名以上で入力してください。',
          travelers_out_of_range: '旅行人数は 500 名以下で入力してください。',
          invalid_transport: '交通費は有効な数値で入力してください。',
          negative_transport: '交通費はマイナスにできません。',
          invalid_accommodation: '宿泊費は有効な数値で入力してください。',
          negative_accommodation: '宿泊費はマイナスにできません。',
          invalid_meals: '食事代は有効な数値で入力してください。',
          negative_meals: '食事代はマイナスにできません。',
          invalid_tickets: '入場券・アクティビティ費は有効な数値で入力してください。',
          negative_tickets: '入場券・アクティビティ費はマイナスにできません。',
          invalid_shopping: '買い物・その他は有効な数値で入力してください。',
          negative_shopping: '買い物・その他はマイナスにできません。',
          invalid_budget_limit: '予算上限は有効な数値で入力してください。',
          negative_budget_limit: '予算上限はマイナスにできません。',
          non_positive_budget_limit: '予算上限は 0 より大きい値を入力してください。',
          amount_out_of_range: '入力値が上限を超えています。',
        } as Record<TravelBudgetErrorCode, string>,
      }
    }

    return {
      presetsTitle: '快捷套餐（点击一键填入参考值，各项均可手动改）',
      copyResult: '复制结果',
      clear: '清空',
      tripBasicsTitle: '行程人数与预算上限',
      expensesTitle: '分项开支输入',
      daysLabel: '旅行天数',
      daysPlaceholder: '如 5',
      dayUnit: (n: number) => `${n} 天`,
      travelersLabel: '出行人数',
      travelersPlaceholder: '如 2',
      travelerUnit: (n: number) => `${n} 人`,
      budgetLimitLabel: '预算上限（可选）',
      budgetLimitPlaceholder: '留空则不设上限',
      budgetLimitHint: '总预算超过此上限时将标红提示超支金额',
      transportLabel: '交通（往返总计）',
      transportPlaceholder: '机票、高铁、当地交通等',
      accommodationLabel: '住宿（每晚 × 天数）',
      accommodationPlaceholder: '每晚住宿单价',
      mealsLabel: '餐饮（每天每人）',
      mealsPlaceholder: '每人每天餐饮预算',
      ticketsLabel: '门票 / 活动（总计）',
      ticketsPlaceholder: '景区门票、游玩项目等',
      shoppingLabel: '购物 / 其他（总计）',
      shoppingPlaceholder: '伴手礼、保险、应急备用金等',
      subtotalPreview: '小计',
      emptyHint: '请输入旅行天数、出行人数和各项预算，或点击上方快捷套餐一键填入。',
      overBudgetTitle: '超出预算提醒',
      overBudgetDesc: (total: string, limit: string, over: string, pct: string) =>
        `当前总预算 ${total} 已超过预算上限 ${limit}（占比 ${pct}%），超支 ${over}。`,
      withinBudgetTitle: '预算可控',
      withinBudgetDesc: (total: string, limit: string, rem: string, pct: string) =>
        `当前总预算 ${total} 未超出上限 ${limit}（已用 ${pct}%），还余 ${rem}。`,
      totalBudget: '总预算',
      totalMeta: (d: number, p: number) => `${d} 天 · ${p} 人`,
      perPersonBudget: '人均预算',
      perPersonMeta: (p: number) => `总预算 ÷ ${p} 人`,
      perDayBudget: '每天预算',
      perDayMeta: (d: number) => `总预算 ÷ ${d} 天`,
      perPersonPerDay: '人均每天',
      perPersonPerDayMeta: (d: number, p: number) => `总预算 ÷ (${d} × ${p})`,
      breakdownTitle: '分项占比条形图与明细',
      breakdownTotalLabel: '分项合计',
      zeroBudgetNote: '当前各项预算均为 0。',
      categories: {
        transport: '交通（往返）',
        accommodation: '住宿',
        meals: '餐饮',
        tickets: '门票 / 活动',
        shopping: '购物 / 其他',
      } as Record<TravelBudgetCategoryKey, string>,
      formulaAccommodation: (nightly: string, days: number) =>
        `${nightly} × ${days} 天`,
      formulaMeals: (daily: string, days: number, travelers: number) =>
        `${daily} × ${days} 天 × ${travelers} 人`,
      copyHeader: '旅行预算计算结果',
      copyDaysTravelers: (d: number, p: number) => `行程：${d} 天 · ${p} 人`,
      copyTotal: '总预算',
      copyPerPerson: '人均预算',
      copyPerDay: '每天预算',
      copyPerPersonDay: '人均每天',
      copyLimitOver: (limit: string, over: string) =>
        `预算上限：${limit}（已超支 ${over}）`,
      copyLimitOk: (limit: string, rem: string) =>
        `预算上限：${limit}（结余 ${rem}）`,
      disclaimer:
        '快捷套餐数值仅供参考，所有分项均可按目的地与币种自由修改。',
      errors: {
        invalid_days: '旅行天数必须是有效的整数。',
        non_positive_days: '旅行天数必须大于 0（不能为 0 或负数）。',
        days_out_of_range: '旅行天数不能超过 365 天。',
        invalid_travelers: '出行人数必须是有效的整数。',
        non_positive_travelers: '出行人数必须大于 0（不能为 0 或负数）。',
        travelers_out_of_range: '出行人数不能超过 500 人。',
        invalid_transport: '交通预算必须是有效数字。',
        negative_transport: '交通预算不能为负数。',
        invalid_accommodation: '住宿每晚费用必须是有效数字。',
        negative_accommodation: '住宿每晚费用不能为负数。',
        invalid_meals: '餐饮每天每人费用必须是有效数字。',
        negative_meals: '餐饮每天每人费用不能为负数。',
        invalid_tickets: '门票/活动预算必须是有效数字。',
        negative_tickets: '门票/活动预算不能为负数。',
        invalid_shopping: '购物/其他预算必须是有效数字。',
        negative_shopping: '购物/其他预算不能为负数。',
        invalid_budget_limit: '预算上限必须是有效数字。',
        negative_budget_limit: '预算上限不能为负数。',
        non_positive_budget_limit: '预算上限必须大于 0。',
        amount_out_of_range: '输入金额超出允许的最大范围。',
      } as Record<TravelBudgetErrorCode, string>,
    }
  }, [language])

  const calcResult = useMemo(
    () =>
      parseAndCalculateTravelBudget({
        days: daysInput,
        travelers: travelersInput,
        transport: transportInput,
        accommodationPerNight: accommodationInput,
        mealsPerPersonPerDay: mealsInput,
        tickets: ticketsInput,
        shopping: shoppingInput,
        budgetLimit: budgetLimitInput,
      }),
    [
      daysInput,
      travelersInput,
      transportInput,
      accommodationInput,
      mealsInput,
      ticketsInput,
      shoppingInput,
      budgetLimitInput,
    ]
  )

  const hasAnyInput =
    daysInput.trim() !== '' ||
    travelersInput.trim() !== '' ||
    transportInput.trim() !== '' ||
    accommodationInput.trim() !== '' ||
    mealsInput.trim() !== '' ||
    ticketsInput.trim() !== '' ||
    shoppingInput.trim() !== '' ||
    budgetLimitInput.trim() !== ''

  const activeTierId = useMemo(() => {
    const t = Number(transportInput)
    const a = Number(accommodationInput)
    const m = Number(mealsInput)
    const k = Number(ticketsInput)
    const s = Number(shoppingInput)
    if (
      transportInput.trim() === '' ||
      accommodationInput.trim() === '' ||
      mealsInput.trim() === '' ||
      ticketsInput.trim() === '' ||
      shoppingInput.trim() === ''
    ) {
      return null
    }
    const found = TRAVEL_TIER_PRESETS.find(
      p =>
        p.transport === t &&
        p.accommodationPerNight === a &&
        p.mealsPerPersonPerDay === m &&
        p.tickets === k &&
        p.shopping === s
    )
    return found ? found.id : null
  }, [
    transportInput,
    accommodationInput,
    mealsInput,
    ticketsInput,
    shoppingInput,
  ])

  const applyPreset = (preset: TravelTierPreset) => {
    const parsedDays = Number(daysInput.trim())
    const parsedTravelers = Number(travelersInput.trim())
    if (!daysInput.trim() || !Number.isInteger(parsedDays) || parsedDays <= 0) {
      setDaysInput(String(DEFAULT_TRAVEL_DAYS))
    }
    if (
      !travelersInput.trim() ||
      !Number.isInteger(parsedTravelers) ||
      parsedTravelers <= 0
    ) {
      setTravelersInput(String(DEFAULT_TRAVELERS))
    }
    setTransportInput(String(preset.transport))
    setAccommodationInput(String(preset.accommodationPerNight))
    setMealsInput(String(preset.mealsPerPersonPerDay))
    setTicketsInput(String(preset.tickets))
    setShoppingInput(String(preset.shopping))
  }

  const handleClear = () => {
    setDaysInput('')
    setTravelersInput('')
    setTransportInput('')
    setAccommodationInput('')
    setMealsInput('')
    setTicketsInput('')
    setShoppingInput('')
    setBudgetLimitInput('')
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok) return ''
    const d = calcResult.data
    const lines = [
      ui.copyHeader,
      ui.copyDaysTravelers(d.days, d.travelers),
      `${ui.copyTotal}: ${formatMoney(d.totalBudget)}`,
      `${ui.copyPerPerson}: ${formatMoney(d.perPersonBudget)}`,
      `${ui.copyPerDay}: ${formatMoney(d.perDayBudget)}`,
      `${ui.copyPerPersonDay}: ${formatMoney(d.perPersonPerDayBudget)}`,
    ]
    if (d.budgetLimit !== null) {
      lines.push(
        d.isOverBudget
          ? ui.copyLimitOver(
              formatMoney(d.budgetLimit),
              formatMoney(d.overBudgetAmount)
            )
          : ui.copyLimitOk(
              formatMoney(d.budgetLimit),
              formatMoney(d.remainingBudget)
            )
      )
    }
    lines.push('---')
    for (const item of d.breakdown) {
      lines.push(
        `${ui.categories[item.key]}: ${formatMoney(item.amount)} (${item.percent.toFixed(1)}%)`
      )
    }
    return lines.join('\n')
  }, [calcResult, ui])

  // Live preview helper for accommodation & meals formula hints
  const parsedDaysNum = Number(daysInput.trim())
  const parsedTravelersNum = Number(travelersInput.trim())
  const validDaysForHint =
    Number.isInteger(parsedDaysNum) && parsedDaysNum > 0 ? parsedDaysNum : null
  const validTravelersForHint =
    Number.isInteger(parsedTravelersNum) && parsedTravelersNum > 0
      ? parsedTravelersNum
      : null

  const accommodationNightlyNum = Number(accommodationInput.trim() || '0')
  const mealsDailyNum = Number(mealsInput.trim() || '0')

  const getCategoryIcon = (key: TravelBudgetCategoryKey) => {
    switch (key) {
      case 'transport':
        return <Plane className="w-4 h-4 text-sky-500" />
      case 'accommodation':
        return <Hotel className="w-4 h-4 text-indigo-500" />
      case 'meals':
        return <Utensils className="w-4 h-4 text-amber-500" />
      case 'tickets':
        return <Ticket className="w-4 h-4 text-emerald-500" />
      case 'shopping':
        return <ShoppingBag className="w-4 h-4 text-rose-500" />
    }
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Tier Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-sky-500" />
              {ui.presetsTitle}
            </span>
            <div className="flex items-center gap-2">
              {copySummaryText && (
                <CopyButton text={copySummaryText} label={ui.copyResult} />
              )}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TRAVEL_TIER_PRESETS.map(preset => {
              const isActive = activeTierId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    isActive
                      ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/60 hover:border-sky-400 dark:hover:border-sky-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        isActive
                          ? 'text-sky-700 dark:text-sky-300'
                          : 'text-gray-800 dark:text-gray-100'
                      }`}
                    >
                      {preset.label[language]}
                    </span>
                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {preset.accommodationPerNight}/n · {preset.mealsPerPersonPerDay}/d
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                    {preset.desc[language]}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-6">
          {/* Trip Basics */}
          <div>
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-sky-500" />
              {ui.tripBasicsTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Days */}
              <div>
                <label
                  htmlFor="tb-days"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Calendar className="w-4 h-4 text-gray-400" />
                  {ui.daysLabel}
                </label>
                <input
                  id="tb-days"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="1"
                  max="365"
                  value={daysInput}
                  onChange={e => setDaysInput(e.target.value)}
                  placeholder={ui.daysPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_DAYS.map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysInput(String(d))}
                      className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors ${
                        daysInput === String(d)
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-sky-300'
                      }`}
                    >
                      {ui.dayUnit(d)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Travelers */}
              <div>
                <label
                  htmlFor="tb-travelers"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Users className="w-4 h-4 text-gray-400" />
                  {ui.travelersLabel}
                </label>
                <input
                  id="tb-travelers"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="1"
                  max="500"
                  value={travelersInput}
                  onChange={e => setTravelersInput(e.target.value)}
                  placeholder={ui.travelersPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_TRAVELERS.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setTravelersInput(String(p))}
                      className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors ${
                        travelersInput === String(p)
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-sky-300'
                      }`}
                    >
                      {ui.travelerUnit(p)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Budget Limit */}
              <div>
                <label
                  htmlFor="tb-limit"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Wallet className="w-4 h-4 text-gray-400" />
                  {ui.budgetLimitLabel}
                </label>
                <input
                  id="tb-limit"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={budgetLimitInput}
                  onChange={e => setBudgetLimitInput(e.target.value)}
                  placeholder={ui.budgetLimitPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
                <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                  {ui.budgetLimitHint}
                </p>
              </div>
            </div>
          </div>

          <hr className="border-gray-200 dark:border-gray-800" />

          {/* Expense Inputs */}
          <div>
            <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-sky-500" />
              {ui.expensesTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Transport */}
              <div>
                <label
                  htmlFor="tb-transport"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Plane className="w-4 h-4 text-sky-500" />
                  {ui.transportLabel}
                </label>
                <input
                  id="tb-transport"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={transportInput}
                  onChange={e => setTransportInput(e.target.value)}
                  placeholder={ui.transportPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>

              {/* Accommodation */}
              <div>
                <label
                  htmlFor="tb-accommodation"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Hotel className="w-4 h-4 text-indigo-500" />
                  {ui.accommodationLabel}
                </label>
                <input
                  id="tb-accommodation"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={accommodationInput}
                  onChange={e => setAccommodationInput(e.target.value)}
                  placeholder={ui.accommodationPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
                {validDaysForHint !== null &&
                  Number.isFinite(accommodationNightlyNum) &&
                  accommodationNightlyNum >= 0 && (
                    <p className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                      {ui.subtotalPreview}:{' '}
                      {formatMoney(accommodationNightlyNum * validDaysForHint)} (
                      {ui.formulaAccommodation(
                        formatMoney(accommodationNightlyNum),
                        validDaysForHint
                      )}
                      )
                    </p>
                  )}
              </div>

              {/* Meals */}
              <div>
                <label
                  htmlFor="tb-meals"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Utensils className="w-4 h-4 text-amber-500" />
                  {ui.mealsLabel}
                </label>
                <input
                  id="tb-meals"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={mealsInput}
                  onChange={e => setMealsInput(e.target.value)}
                  placeholder={ui.mealsPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
                {validDaysForHint !== null &&
                  validTravelersForHint !== null &&
                  Number.isFinite(mealsDailyNum) &&
                  mealsDailyNum >= 0 && (
                    <p className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                      {ui.subtotalPreview}:{' '}
                      {formatMoney(
                        mealsDailyNum * validDaysForHint * validTravelersForHint
                      )}{' '}
                      (
                      {ui.formulaMeals(
                        formatMoney(mealsDailyNum),
                        validDaysForHint,
                        validTravelersForHint
                      )}
                      )
                    </p>
                  )}
              </div>

              {/* Tickets */}
              <div>
                <label
                  htmlFor="tb-tickets"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <Ticket className="w-4 h-4 text-emerald-500" />
                  {ui.ticketsLabel}
                </label>
                <input
                  id="tb-tickets"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={ticketsInput}
                  onChange={e => setTicketsInput(e.target.value)}
                  placeholder={ui.ticketsPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>

              {/* Shopping */}
              <div>
                <label
                  htmlFor="tb-shopping"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  <ShoppingBag className="w-4 h-4 text-rose-500" />
                  {ui.shoppingLabel}
                </label>
                <input
                  id="tb-shopping"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  value={shoppingInput}
                  onChange={e => setShoppingInput(e.target.value)}
                  placeholder={ui.shoppingPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in calcResult && hasAnyInput && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1"
            >
              {calcResult.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{ui.errors[err]}</span>
                </div>
              ))}
            </div>
          )}

          {!calcResult.ok && !hasAnyInput && (
            <div className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Compass className="w-4 h-4" />
              <span>{ui.emptyHint}</span>
            </div>
          )}
        </div>

        {/* Results */}
        {calcResult.ok && (
          <>
            {/* Budget Limit Status Banner */}
            {calcResult.data.budgetLimit !== null && (
              <div
                className={`rounded-xl border p-4 sm:p-5 ${
                  calcResult.data.isOverBudget
                    ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                    : 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {calcResult.data.isOverBudget ? (
                      <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-sm">
                        {calcResult.data.isOverBudget
                          ? ui.overBudgetTitle
                          : ui.withinBudgetTitle}
                      </div>
                      <p className="text-sm mt-0.5">
                        {calcResult.data.isOverBudget
                          ? ui.overBudgetDesc(
                              formatMoney(calcResult.data.totalBudget),
                              formatMoney(calcResult.data.budgetLimit),
                              formatMoney(calcResult.data.overBudgetAmount),
                              (calcResult.data.budgetUsagePercent ?? 0).toFixed(1)
                            )
                          : ui.withinBudgetDesc(
                              formatMoney(calcResult.data.totalBudget),
                              formatMoney(calcResult.data.budgetLimit),
                              formatMoney(calcResult.data.remainingBudget),
                              (calcResult.data.budgetUsagePercent ?? 0).toFixed(1)
                            )}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`text-lg font-bold font-mono ${
                      calcResult.data.isOverBudget
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {calcResult.data.isOverBudget
                      ? `+${formatMoney(calcResult.data.overBudgetAmount)}`
                      : `-${formatMoney(calcResult.data.remainingBudget)}`}
                  </div>
                </div>

                {/* Budget usage bar */}
                <div className="mt-3 h-2 w-full rounded-full bg-white/70 dark:bg-gray-900/70 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      calcResult.data.isOverBudget
                        ? 'bg-red-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        calcResult.data.budgetUsagePercent ?? 0
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* 4 Key Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Budget */}
              <div
                className={`rounded-xl border p-5 ${
                  calcResult.data.isOverBudget
                    ? 'bg-gradient-to-br from-red-50 to-rose-50/70 dark:from-red-950/40 dark:to-gray-900 border-red-300 dark:border-red-800'
                    : 'bg-gradient-to-br from-sky-50 to-indigo-50/70 dark:from-sky-950/40 dark:to-gray-900 border-sky-200/80 dark:border-sky-900/60'
                }`}
              >
                <div
                  className={`text-xs font-medium ${
                    calcResult.data.isOverBudget
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {ui.totalBudget}
                </div>
                <div
                  className={`mt-2 text-2xl font-bold font-mono tracking-tight ${
                    calcResult.data.isOverBudget
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-gray-900 dark:text-gray-50'
                  }`}
                >
                  {formatMoney(calcResult.data.totalBudget)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.totalMeta(
                    calcResult.data.days,
                    calcResult.data.travelers
                  )}
                </div>
              </div>

              {/* Per Person Budget */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.perPersonBudget}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight">
                  {formatMoney(calcResult.data.perPersonBudget)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.perPersonMeta(calcResult.data.travelers)}
                </div>
              </div>

              {/* Per Day Budget */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.perDayBudget}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight">
                  {formatMoney(calcResult.data.perDayBudget)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.perDayMeta(calcResult.data.days)}
                </div>
              </div>

              {/* Per Person Per Day */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.perPersonPerDay}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-50 tracking-tight">
                  {formatMoney(calcResult.data.perPersonPerDayBudget)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.perPersonPerDayMeta(
                    calcResult.data.days,
                    calcResult.data.travelers
                  )}
                </div>
              </div>
            </div>

            {/* Category Breakdown Bar Chart */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-sky-500" />
                  {ui.breakdownTitle}
                </h2>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.breakdownTotalLabel}:{' '}
                  {formatMoney(calcResult.data.totalBudget)}
                </span>
              </div>

              {/* Stacked Proportion Bar */}
              {calcResult.data.totalBudget > 0 ? (
                <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                  {calcResult.data.breakdown.map(item =>
                    item.percent > 0 ? (
                      <div
                        key={item.key}
                        className={`${CATEGORY_COLORS[item.key].bar} h-full transition-all duration-300`}
                        style={{ width: `${item.percent}%` }}
                        title={`${ui.categories[item.key]}: ${formatMoney(
                          item.amount
                        )} (${item.percent.toFixed(1)}%)`}
                      />
                    ) : null
                  )}
                </div>
              ) : (
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.zeroBudgetNote}
                </div>
              )}

              {/* Individual Category Bars */}
              <div className="space-y-4">
                {calcResult.data.breakdown.map(item => {
                  const colors = CATEGORY_COLORS[item.key]
                  const formulaNote =
                    item.key === 'accommodation'
                      ? ui.formulaAccommodation(
                          formatMoney(calcResult.data.accommodationPerNight),
                          calcResult.data.days
                        )
                      : item.key === 'meals'
                        ? ui.formulaMeals(
                            formatMoney(calcResult.data.mealsPerPersonPerDay),
                            calcResult.data.days,
                            calcResult.data.travelers
                          )
                        : null

                  return (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${colors.dot}`}
                          />
                          {getCategoryIcon(item.key)}
                          <span className="font-medium text-gray-800 dark:text-gray-200">
                            {ui.categories[item.key]}
                          </span>
                          {formulaNote && (
                            <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                              ({formulaNote})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(item.amount)}
                          </span>
                          <span className={`text-xs w-14 text-right ${colors.badge}`}>
                            {item.percent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${colors.bar} transition-all duration-300`}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800">
                {ui.disclaimer}
              </p>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
