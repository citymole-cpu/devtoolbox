import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_COOKING_MINUTES_PER_MEAL,
  MAX_HOURLY_TIME_VALUE,
  MAX_MEALS_PER_MONTH,
  MAX_MONTHLY_UTILITY_COST,
  MAX_PRICE_PER_MEAL,
  calculateTakeoutVsCooking,
  type AdviceTier,
  type HealthAlertLevel,
  type TakeoutVsCookingErrorCode,
  type TakeoutVsCookingInput,
  type TakeoutVsCookingResult,
} from '../../lib/takeoutVsCookingCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  HeartPulse,
  Info,
  RotateCcw,
  Scale,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: TakeoutVsCookingInput
  label: Record<Language, string>
}

const DEFAULT_INPUT: TakeoutVsCookingInput = {
  takeoutOrdersPerMonth: '24',
  takeoutPricePerOrder: '32',
  cookingIngredientCostPerMeal: '14',
  cookingMealsPerMonth: '36',
  cookingMinutesPerMeal: '40',
  hourlyTimeValue: '45',
  monthlyUtilityAndCookwareCost: '120',
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'balanced-mix',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '混合方案 (24外卖+36自炊)',
      'en-US': 'Balanced Mix (24+36)',
      'ja-JP': '併用プラン (24+36)',
    },
  },
  {
    id: 'all-takeout',
    input: {
      takeoutOrdersPerMonth: '60',
      takeoutPricePerOrder: '35',
      cookingIngredientCostPerMeal: '15',
      cookingMealsPerMonth: '0',
      cookingMinutesPerMeal: '45',
      hourlyTimeValue: '50',
      monthlyUtilityAndCookwareCost: '120',
    },
    label: {
      'zh-CN': '全外卖上班族 (60餐)',
      'en-US': '100% Takeout (60 meals)',
      'ja-JP': '完全外食・デリバリー',
    },
  },
  {
    id: 'all-cooking',
    input: {
      takeoutOrdersPerMonth: '0',
      takeoutPricePerOrder: '35',
      cookingIngredientCostPerMeal: '13',
      cookingMealsPerMonth: '60',
      cookingMinutesPerMeal: '35',
      hourlyTimeValue: '40',
      monthlyUtilityAndCookwareCost: '120',
    },
    label: {
      'zh-CN': '全自炊省钱派 (60餐)',
      'en-US': '100% Home Cooking',
      'ja-JP': '完全自炊プラン',
    },
  },
  {
    id: 'zero-time-cost',
    input: {
      takeoutOrdersPerMonth: '20',
      takeoutPricePerOrder: '32',
      cookingIngredientCostPerMeal: '14',
      cookingMealsPerMonth: '40',
      cookingMinutesPerMeal: '45',
      hourlyTimeValue: '0',
      monthlyUtilityAndCookwareCost: '100',
    },
    label: {
      'zh-CN': '时间成本为 0',
      'en-US': 'Zero Time Value',
      'ja-JP': '時間コスト 0',
    },
  },
  {
    id: 'high-time-reversed',
    input: {
      takeoutOrdersPerMonth: '30',
      takeoutPricePerOrder: '35',
      cookingIngredientCostPerMeal: '16',
      cookingMealsPerMonth: '30',
      cookingMinutesPerMeal: '90',
      hourlyTimeValue: '150',
      monthlyUtilityAndCookwareCost: '150',
    },
    label: {
      'zh-CN': '高时薪/长耗时反转',
      'en-US': 'High Hourly Wage Reversal',
      'ja-JP': '高時給・長時間で逆転',
    },
  },
]

const TAKEOUT_PRICE_CHIPS = ['25', '32', '40', '55']
const INGREDIENT_CHIPS = ['10', '14', '18', '25']
const HOURLY_WAGE_CHIPS = ['0', '30', '50', '100', '150']

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyReport: string
  takeoutSectionTitle: string
  cookingSectionTitle: string
  takeoutOrdersLabel: string
  takeoutPriceLabel: string
  cookingMealsLabel: string
  ingredientCostLabel: string
  cookingMinutesLabel: string
  hourlyValueLabel: string
  utilityCostLabel: string
  unitMealsPerMonth: string
  unitMinutes: string
  unitPerHour: string
  unitPerMonth: string
  unitPerYear: string
  unitPerMeal: string
  unitHoursPerMonth: string
  currencyUnit: string
  totalMealsNote: (total: number) => string
  verdictCashCook: (annual: string) => string
  verdictCashTakeout: (annual: string) => string
  verdictCashTie: string
  verdictFullCook: (annual: string) => string
  verdictFullTakeout: (annual: string) => string
  verdictFullTie: string
  timeReversalAlert: (breakevenWage: string | null, breakevenMin: string | null) => string
  kpiTakeoutTitle: string
  kpiTakeoutSub: (perMeal: string) => string
  kpiCookingCashTitle: string
  kpiCookingCashSub: (perMeal: string) => string
  kpiCookingFullTitle: string
  kpiCookingFullSub: (perMeal: string, hours: string) => string
  kpiAnnualDiffTitle: string
  kpiAnnualDiffCash: (amount: string) => string
  kpiAnnualDiffFull: (amount: string) => string
  currentPlanTitle: string
  currentPlanMix: (takeout: number, cooking: number, takeoutPct: string, cookingPct: string) => string
  currentCashLabel: string
  currentFullLabel: string
  currentSavingsCashLabel: string
  currentSavingsFullLabel: string
  healthTitle: string
  healthBadges: Record<HealthAlertLevel, string>
  healthMessages: Record<HealthAlertLevel, (sharePct: string, orders: number) => string>
  chartTitle: string
  chartSubtitle: string
  chartBarTakeout: string
  chartBarCookingCash: string
  chartBarCookingFull: string
  chartBarCurrentCash: string
  hybridTitle: string
  hybridSubtitle: (totalMeals: number) => string
  hybridRecommendBanner: (cookPct: number, cookMeals: number, takeoutMeals: number, cashSave: string, fullSave: string) => string
  thRatio: string
  thMealsSplit: string
  thMonthlyCash: string
  thMonthlyFull: string
  thCookHours: string
  thAnnualCashSave: string
  thAnnualFullSave: string
  recommendedTag: string
  sensitivityTitle: string
  sensitivitySubtitle: string
  breakevenWageText: (wage: string | null) => string
  breakevenTimeText: (mins: string | null) => string
  thHourlyWage: string
  thTimeCostMonth: string
  thCookFullMonth: string
  thMonthlyDiff: string
  thAnnualDiff: string
  thWinner: string
  winnerCook: string
  winnerTakeout: string
  winnerTie: string
  currentBadge: string
  adviceTitle: string
  adviceHeadlines: Record<AdviceTier, string>
  adviceDescriptions: Record<AdviceTier, (cashSave: string, fullSave: string, cookPct: number) => string>
  mealPrepTitle: string
  mealPrepTips: string[]
  disclaimer: string
  errors: Record<TakeoutVsCookingErrorCode, string>
  report: {
    title: string
    inputs: string
    comparison: string
    currentStatus: string
    hybrid: string
    sensitivity: string
    disclaimer: string
  }
}

const COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyReport: '复制对比报告',
    takeoutSectionTitle: '外卖与餐次设定',
    cookingSectionTitle: '自炊与时间成本设定',
    takeoutOrdersLabel: '每月外卖次数（次/月）',
    takeoutPriceLabel: '平均每单外卖价格含配送费（元/单）',
    cookingMealsLabel: '每月自炊次数（餐/月）',
    ingredientCostLabel: '自炊每餐食材成本（元/餐）',
    cookingMinutesLabel: '做饭单次耗时（含备菜洗碗，分钟/餐）',
    hourlyValueLabel: '通勤/做饭时间价值（时薪估算，元/小时）',
    utilityCostLabel: '厨具水电燃气月均分摊（元/月）',
    unitMealsPerMonth: '餐/月',
    unitMinutes: '分钟',
    unitPerHour: '元/小时',
    unitPerMonth: '元/月',
    unitPerYear: '元/年',
    unitPerMeal: '元/餐',
    unitHoursPerMonth: '小时/月',
    currencyUnit: '元',
    totalMealsNote: total => `当前对比基准总餐次：${total} 餐/月（外卖 + 自炊合计）`,
    verdictCashCook: annual => `现金口径：全部自炊每年可省 ${annual} 元`,
    verdictCashTakeout: annual => `现金口径：全部外卖反而更省 ${annual} 元/年`,
    verdictCashTie: '现金口径：外卖与自炊年花费持平',
    verdictFullCook: annual => `含时间成本口径：自炊每年净省 ${annual} 元`,
    verdictFullTakeout: annual => `含时间成本口径：外卖每年净省 ${annual} 元`,
    verdictFullTie: '含时间成本口径：两种方式综合成本持平',
    timeReversalAlert: (wage, min) =>
      `结论反转提醒：仅看现金花销自炊更省钱，但计入您的做饭时间价值后，外卖综合成本更低！${
        wage ? `当您的时薪低于 ${wage} 元/小时` : ''
      }${wage && min ? '，或' : ''}${
        min ? `通过批量备餐将单次耗时压缩到 ${min} 分钟以内` : ''
      }时，自炊才会重新占优。`,
    kpiTakeoutTitle: '全外卖月 / 年总成本',
    kpiTakeoutSub: perMeal => `折合每餐 ${perMeal} 元（同等总餐次）`,
    kpiCookingCashTitle: '全自炊月 / 年成本（仅现金）',
    kpiCookingCashSub: perMeal => `食材+水电折合 ${perMeal} 元/餐`,
    kpiCookingFullTitle: '全自炊月 / 年成本（含时间）',
    kpiCookingFullSub: (perMeal, hrs) => `含时间 ${perMeal} 元/餐 · 耗时 ${hrs} 小时/月`,
    kpiAnnualDiffTitle: '年省金额（自炊 vs 外卖）',
    kpiAnnualDiffCash: amount => `现金口径年省：${amount} 元`,
    kpiAnnualDiffFull: amount => `含时间口径净差：${amount} 元`,
    currentPlanTitle: '当前现状与外卖占比分析',
    currentPlanMix: (t, c, tp, cp) => `当前每月外卖 ${t} 次（${tp}%）+ 自炊 ${c} 次（${cp}%）`,
    currentCashLabel: '当前月/年现金支出',
    currentFullLabel: '当前含时间成本月/年总计',
    currentSavingsCashLabel: '相比全外卖每年省（现金）',
    currentSavingsFullLabel: '相比全外卖每年省（含时间）',
    healthTitle: '饮食健康与油盐提醒',
    healthBadges: {
      none: '全自炊饮食',
      low: '低频外卖（较均衡）',
      moderate: '中频外卖（注意搭配）',
      high: '高频外卖预警（油盐偏高风险）',
    },
    healthMessages: {
      none: () => '当前外卖占比 0%，自主掌控用油用盐与食材新鲜度，营养结构最可控。',
      low: (pct, orders) =>
        `外卖占比 ${pct}%（${orders} 单/月），整体处于较健康区间；点外卖时建议备注少油少盐，额外补充蔬菜与优质蛋白。`,
      moderate: (pct, orders) =>
        `外卖占比 ${pct}%（${orders} 单/月），存在一定重油高钠风险；建议优先挑选清蒸、水煮或轻食套餐，避免长期高糖奶茶配重口味快餐。`,
      high: (pct, orders) =>
        `高频外卖警告：外卖占比达 ${pct}%（${orders} 单/月）！长期高频外食易导致油脂、钠盐与隐形糖摄入超标，且膳食纤维不足。建议每周至少安排 3–5 顿简单自炊或半成品快手菜。`,
    },
    chartTitle: '月度成本结构对比图',
    chartSubtitle: '按相同总餐次直观对比现金成本与时间折算成本',
    chartBarTakeout: '100% 外卖',
    chartBarCookingCash: '100% 自炊（仅现金）',
    chartBarCookingFull: '100% 自炊（现金 + 时间）',
    chartBarCurrentCash: '当前混合方案（仅现金）',
    hybridTitle: '混合方案（部分外卖 + 部分自炊）比例对比与最优建议',
    hybridSubtitle: total => `基于每月 ${total} 餐测算不同自炊比例的现金支出、时间投入与年省金额`,
    hybridRecommendBanner: (pct, cookM, takeM, cashSave, fullSave) =>
      `推荐混合方案：${pct}% 自炊 + ${100 - pct}% 外卖（约 ${cookM} 餐自炊 + ${takeM} 餐外卖/月）。相比全外卖每年现金节省 ${cashSave} 元，含时间口径净差 ${fullSave} 元，兼顾钱包、精力与饮食健康。`,
    thRatio: '方案比例（自炊/外卖）',
    thMealsSplit: '月度餐次分配',
    thMonthlyCash: '月现金支出',
    thMonthlyFull: '月含时间成本',
    thCookHours: '月做饭耗时',
    thAnnualCashSave: '年省现金',
    thAnnualFullSave: '年净省（含时间）',
    recommendedTag: '推荐',
    sensitivityTitle: '时间成本敏感性分析（时薪变化对结论的影响）',
    sensitivitySubtitle: '时薪越高，做饭的机会成本越高；观察不同时薪下外卖与自炊的盈亏变化',
    breakevenWageText: wage =>
      wage !== null
        ? `盈亏平衡时薪：${wage} 元/小时（低于此值自炊综合更省，高于此值外卖综合更优）`
        : '盈亏平衡时薪：无正平衡点（自炊现金不省钱或单次耗时为 0）',
    breakevenTimeText: mins =>
      mins !== null
        ? `当前时薪下自炊不亏的耗时上限：${mins} 分钟/餐`
        : '当前条件下单次耗时无正上限',
    thHourlyWage: '假设时薪',
    thTimeCostMonth: '月时间折算',
    thCookFullMonth: '全自炊月总成本',
    thMonthlyDiff: '月净差（外卖-自炊）',
    thAnnualDiff: '年净差',
    thWinner: '综合更优',
    winnerCook: '自炊更优',
    winnerTakeout: '外卖更优',
    winnerTie: '持平',
    currentBadge: '当前',
    adviceTitle: '综合结论与备餐省钱建议',
    adviceHeadlines: {
      strong_cook: '自炊性价比极高，建议作为主力饮食方式',
      balanced_cook: '自炊可稳定省钱，推荐「工作日简餐+周末备餐」混合模式',
      time_reversed: '现金省钱但时间成本偏高，建议靠批量备餐压低单餐耗时',
      takeout_cheaper: '当前自炊现金成本高于外卖，建议复核食材损耗或优先高性价比食堂/外卖',
    },
    adviceDescriptions: {
      strong_cook: (cash, full, pct) =>
        `按当前参数，全自炊每年可省现金 ${cash} 元（含时间仍净省 ${full} 元）。建议保持 ${pct}%–100% 自炊频率，工作忙时留少量外卖缓冲即可避免倦怠。`,
      balanced_cook: (cash, full, pct) =>
        `自炊每年可省现金 ${cash} 元（含时间净省 ${full} 元）。推荐维持 ${pct}% 左右自炊比例，把复杂菜留给周末，工作日采用 15 分钟快手菜。`,
      time_reversed: (cash, full, pct) =>
        `虽然全自炊每年可省现金 ${cash} 元，但计入时间价值后反而多支出 ${full} 元。建议先采取 ${pct}% 自炊（如周末或闲暇下厨），或通过批量备餐把单餐耗时降半，即可实现金钱时间双赢。`,
      takeout_cheaper: (cash, _full, _pct) =>
        `当前参数下全自炊每年现金反而多支出 ${cash} 元（常见于单人小份买菜浪费高或外卖单价极低）。若追求省钱可直接选择高性价比套餐/食堂；若为健康则建议适量购买净菜/半成品。`,
    },
    mealPrepTitle: '备餐 / 批量做饭省钱提效技巧',
    mealPrepTips: [
      '周末集中备菜（Meal Prep）：一次洗切分装 3–4 天的肉类与耐放蔬菜，把单餐做饭时间从 45 分钟压缩到 15 分钟内。',
      '主食与汤羹大锅批量做：米饭/杂粮饭分装冷冻，一次炖一大锅咖喱、卤肉或番茄牛腩分餐食用，均摊水电与洗锅时间。',
      '善用效率厨具：空气炸锅、电饭煲预约、高压锅可实现“免看管烹饪”，做饭期间同步洗漱或处理事务，大幅降低机会成本。',
      '精准控量减少损耗：一人食优先买可冷冻鸡胸/虾仁/毛豆/西兰花等不易腐败食材，避免蔬菜放坏导致隐性成本上升。',
    ],
    disclaimer: '注：以上计算均基于您输入的假设参数，结果仅供参考，不构成个人财务或医学营养建议。',
    errors: {
      empty_takeout_orders: '请输入每月外卖次数（可填 0）。',
      invalid_takeout_orders: '每月外卖次数格式无效，请输入非负数字。',
      negative_takeout_orders: '每月外卖次数不能为负数。',
      takeout_orders_out_of_range: `每月外卖次数不能超过 ${MAX_MEALS_PER_MONTH} 次。`,
      empty_takeout_price: '请输入平均每单外卖价格。',
      invalid_takeout_price: '每单外卖价格格式无效，请输入非负数字。',
      negative_takeout_price: '每单外卖价格不能为负数。',
      takeout_price_out_of_range: `每单外卖价格不能超过 ${MAX_PRICE_PER_MEAL} 元。`,
      empty_ingredient_cost: '请输入自炊每餐食材成本。',
      invalid_ingredient_cost: '食材成本格式无效，请输入非负数字。',
      negative_ingredient_cost: '食材成本不能为负数。',
      ingredient_cost_out_of_range: `单餐食材成本不能超过 ${MAX_PRICE_PER_MEAL} 元。`,
      empty_cooking_meals: '请输入每月自炊次数（可填 0）。',
      invalid_cooking_meals: '每月自炊次数格式无效，请输入非负数字。',
      negative_cooking_meals: '每月自炊次数不能为负数。',
      cooking_meals_out_of_range: `每月自炊次数不能超过 ${MAX_MEALS_PER_MONTH} 次。`,
      zero_total_meals: '每月外卖次数与每月自炊次数不能同时为 0，请至少填写一项大于 0。',
      empty_cooking_minutes: '请输入做饭单次耗时（分钟）。',
      invalid_cooking_minutes: '做饭单次耗时格式无效，请输入非负数字。',
      negative_cooking_minutes: '做饭单次耗时不能为负数。',
      cooking_minutes_out_of_range: `做饭单次耗时不能超过 ${MAX_COOKING_MINUTES_PER_MEAL} 分钟。`,
      empty_hourly_value: '请输入时间价值（时薪，可填 0）。',
      invalid_hourly_value: '时间价值（时薪）格式无效，请输入非负数字。',
      negative_hourly_value: '时间价值（时薪）不能为负数。',
      hourly_value_out_of_range: `时间价值（时薪）不能超过 ${MAX_HOURLY_TIME_VALUE} 元/小时。`,
      empty_utility_cost: '请输入厨具水电燃气月均分摊（可填 0）。',
      invalid_utility_cost: '厨具水电燃气月均分摊格式无效，请输入非负数字。',
      negative_utility_cost: '厨具水电燃气月均分摊不能为负数。',
      utility_cost_out_of_range: `厨具水电燃气月均分摊不能超过 ${MAX_MONTHLY_UTILITY_COST} 元/月。`,
    },
    report: {
      title: '外卖 vs 自炊成本对比报告',
      inputs: '输入参数',
      comparison: '同等总餐次对比（100% 外卖 vs 100% 自炊）',
      currentStatus: '当前混合方案现状',
      hybrid: '推荐混合方案',
      sensitivity: '时间成本敏感性',
      disclaimer: '结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',
    takeoutSectionTitle: 'Takeout & Meal Volume',
    cookingSectionTitle: 'Home Cooking & Time Value',
    takeoutOrdersLabel: 'Takeout Orders / Month',
    takeoutPriceLabel: 'Avg. Takeout Price incl. Delivery',
    cookingMealsLabel: 'Home-Cooked Meals / Month',
    ingredientCostLabel: 'Ingredient Cost / Meal',
    cookingMinutesLabel: 'Cooking & Cleanup Time / Meal (min)',
    hourlyValueLabel: 'Hourly Time Value (Wage Estimate / hr)',
    utilityCostLabel: 'Monthly Cookware & Utility Allocation',
    unitMealsPerMonth: 'meals/mo',
    unitMinutes: 'min',
    unitPerHour: '/hr',
    unitPerMonth: '/mo',
    unitPerYear: '/yr',
    unitPerMeal: '/meal',
    unitHoursPerMonth: 'hrs/mo',
    currencyUnit: '',
    totalMealsNote: total => `Benchmark total volume: ${total} meals/month (Takeout + Cooking)`,
    verdictCashCook: annual => `Cash Basis: 100% cooking saves ${annual}/yr`,
    verdictCashTakeout: annual => `Cash Basis: 100% takeout is cheaper by ${annual}/yr`,
    verdictCashTie: 'Cash Basis: Takeout and cooking cost the same',
    verdictFullCook: annual => `Time-Adjusted: Cooking still saves ${annual}/yr`,
    verdictFullTakeout: annual => `Time-Adjusted: Takeout saves ${annual}/yr net`,
    verdictFullTie: 'Time-Adjusted: Both options break even',
    timeReversalAlert: (wage, min) =>
      `Conclusion Reversed by Time Cost: Cooking saves cash, but once your time value is included, takeout is more economical!${
        wage ? ` Cooking wins overall if your hourly time value is below ${wage}/hr` : ''
      }${wage && min ? ' or ' : ''}${
        min ? `if batch prep cuts cooking time under ${min} min/meal` : ''
      }.`,
    kpiTakeoutTitle: 'All-Takeout Cost (Mo / Yr)',
    kpiTakeoutSub: perMeal => `${perMeal} per meal (same total volume)`,
    kpiCookingCashTitle: 'All-Cooking Cash Cost (Mo / Yr)',
    kpiCookingCashSub: perMeal => `Ingredients + utilities: ${perMeal}/meal`,
    kpiCookingFullTitle: 'All-Cooking incl. Time (Mo / Yr)',
    kpiCookingFullSub: (perMeal, hrs) => `${perMeal}/meal incl. time · ${hrs} hrs/mo`,
    kpiAnnualDiffTitle: 'Annual Difference (Cooking vs Takeout)',
    kpiAnnualDiffCash: amount => `Cash savings: ${amount}/yr`,
    kpiAnnualDiffFull: amount => `Time-adjusted net: ${amount}/yr`,
    currentPlanTitle: 'Current Lifestyle & Takeout Share',
    currentPlanMix: (t, c, tp, cp) => `Current mix: ${t} takeout (${tp}%) + ${c} home-cooked (${cp}%) / mo`,
    currentCashLabel: 'Current Cash Spend (Mo / Yr)',
    currentFullLabel: 'Current Total incl. Time (Mo / Yr)',
    currentSavingsCashLabel: 'Cash Saved vs All-Takeout / Yr',
    currentSavingsFullLabel: 'Time-Adjusted Saved vs All-Takeout / Yr',
    healthTitle: 'Nutrition & Oil/Salt Alert',
    healthBadges: {
      none: '100% Home-Cooked',
      low: 'Low Takeout Share (Balanced)',
      moderate: 'Moderate Takeout Share',
      high: 'High Takeout Alert (Oil/Salt Risk)',
    },
    healthMessages: {
      none: () => '0% takeout share. You have full control over cooking oil, sodium, and fresh ingredients.',
      low: (pct, orders) =>
        `Takeout is ${pct}% (${orders} orders/mo). Balanced overall; choose steamed/grilled options and extra veggies when ordering.`,
      moderate: (pct, orders) =>
        `Takeout is ${pct}% (${orders} orders/mo). Watch out for excess oil and sodium; favor light meals and pair with fresh produce.`,
      high: (pct, orders) =>
        `High-Frequency Takeout Alert: ${pct}% (${orders} orders/mo)! Frequent takeout often carries excess oil, sodium, and hidden sugar while lacking fiber. Try adding 3–5 quick home meals per week.`,
    },
    chartTitle: 'Monthly Cost Comparison',
    chartSubtitle: 'Comparing cash outlay vs time-adjusted total on equal meal volume',
    chartBarTakeout: '100% Takeout',
    chartBarCookingCash: '100% Cooking (Cash Only)',
    chartBarCookingFull: '100% Cooking (Cash + Time)',
    chartBarCurrentCash: 'Current Mix (Cash Only)',
    hybridTitle: 'Hybrid Plan Ratio Comparison & Recommendation',
    hybridSubtitle: total => `Evaluating cash cost, time spent, and annual savings across ratios (${total} meals/mo)`,
    hybridRecommendBanner: (pct, cookM, takeM, cashSave, fullSave) =>
      `Recommended Hybrid: ${pct}% Cooking + ${100 - pct}% Takeout (${cookM} cooked + ${takeM} takeout/mo). Saves ${cashSave}/yr in cash (time-adjusted net: ${fullSave}/yr) while staying sustainable.`,
    thRatio: 'Cooking / Takeout Split',
    thMealsSplit: 'Meals / Month',
    thMonthlyCash: 'Monthly Cash',
    thMonthlyFull: 'Monthly incl. Time',
    thCookHours: 'Cook Hours / Mo',
    thAnnualCashSave: 'Annual Cash Saved',
    thAnnualFullSave: 'Annual Net (incl. Time)',
    recommendedTag: 'Best',
    sensitivityTitle: 'Time Value Sensitivity Analysis',
    sensitivitySubtitle: 'See how different hourly time valuations affect whether cooking or takeout wins',
    breakevenWageText: wage =>
      wage !== null
        ? `Breakeven Hourly Wage: ${wage}/hr (below this, cooking wins overall; above this, takeout wins)`
        : 'Breakeven Hourly Wage: N/A (no cash savings or 0 cooking minutes)',
    breakevenTimeText: mins =>
      mins !== null
        ? `Max Cooking Time to Break Even at Current Wage: ${mins} min/meal`
        : 'Max Cooking Time: N/A under current inputs',
    thHourlyWage: 'Hourly Wage',
    thTimeCostMonth: 'Time Cost / Mo',
    thCookFullMonth: 'Cooking Full / Mo',
    thMonthlyDiff: 'Monthly Diff',
    thAnnualDiff: 'Annual Diff',
    thWinner: 'Winner',
    winnerCook: 'Cooking',
    winnerTakeout: 'Takeout',
    winnerTie: 'Tie',
    currentBadge: 'Current',
    adviceTitle: 'Actionable Recommendations & Meal-Prep Tips',
    adviceHeadlines: {
      strong_cook: 'Home cooking delivers major savings — make it your primary routine',
      balanced_cook: 'Cooking saves reliably — combine weekday quick meals with weekend prep',
      time_reversed: 'Cash savings exist, but high time cost flips the result — optimize prep speed',
      takeout_cheaper: 'Cooking cash cost exceeds takeout — check ingredient waste or value canteens',
    },
    adviceDescriptions: {
      strong_cook: (cash, full, pct) =>
        `Full home cooking saves ${cash}/yr in cash and ${full}/yr even after valuing your time. Aim for ${pct}%–100% home cooking while keeping occasional takeout for busy days.`,
      balanced_cook: (cash, full, pct) =>
        `Full cooking saves ${cash}/yr in cash (${full}/yr time-adjusted). Maintaining around ${pct}% home cooking captures most savings without burnout.`,
      time_reversed: (cash, full, pct) =>
        `Full cooking saves ${cash}/yr in cash, yet costs ${full}/yr more when counting time. Try ${pct}% home cooking on relaxed days, or batch-prep to halve cooking time per meal.`,
      takeout_cheaper: (cash, _full, _pct) =>
        `Under current inputs, cooking spends ${cash}/yr more in cash (often due to small-portion ingredient waste or low takeout prices). Mix affordable meals with selective healthy prep.`,
    },
    mealPrepTitle: 'Batch Cooking & Meal-Prep Tips',
    mealPrepTips: [
      'Weekend Batch Prep: Wash, chop, and portion proteins & hardy veggies for 3–4 days at once to drop active weekday cooking under 15 minutes.',
      'Cook Big-Batch Bases: Freeze portioned rice/grains and simmer larger batches of curry, stew, or braised dishes to amortize utilities and cleanup.',
      'Use Hands-Off Appliances: Air fryers, rice cookers with timers, and pressure cookers let you multitask while food cooks, cutting opportunity cost.',
      'Minimize Spoilage: Stock frozen staples (chicken breast, shrimp, edamame, broccoli) for solo meals so spoiled produce does not inflate per-meal costs.',
    ],
    disclaimer: 'Note: Results are estimates based on your inputs and are for reference only.',
    errors: {
      empty_takeout_orders: 'Please enter monthly takeout orders (0 is allowed).',
      invalid_takeout_orders: 'Monthly takeout orders must be a valid non-negative number.',
      negative_takeout_orders: 'Monthly takeout orders cannot be negative.',
      takeout_orders_out_of_range: `Monthly takeout orders cannot exceed ${MAX_MEALS_PER_MONTH}.`,
      empty_takeout_price: 'Please enter average takeout price per order.',
      invalid_takeout_price: 'Takeout price must be a valid non-negative number.',
      negative_takeout_price: 'Takeout price cannot be negative.',
      takeout_price_out_of_range: `Takeout price cannot exceed ${MAX_PRICE_PER_MEAL}.`,
      empty_ingredient_cost: 'Please enter ingredient cost per home-cooked meal.',
      invalid_ingredient_cost: 'Ingredient cost must be a valid non-negative number.',
      negative_ingredient_cost: 'Ingredient cost cannot be negative.',
      ingredient_cost_out_of_range: `Ingredient cost cannot exceed ${MAX_PRICE_PER_MEAL}.`,
      empty_cooking_meals: 'Please enter monthly home-cooked meals (0 is allowed).',
      invalid_cooking_meals: 'Monthly home-cooked meals must be a valid non-negative number.',
      negative_cooking_meals: 'Monthly home-cooked meals cannot be negative.',
      cooking_meals_out_of_range: `Monthly home-cooked meals cannot exceed ${MAX_MEALS_PER_MONTH}.`,
      zero_total_meals: 'Takeout orders and home-cooked meals cannot both be 0.',
      empty_cooking_minutes: 'Please enter cooking time per meal (minutes).',
      invalid_cooking_minutes: 'Cooking minutes must be a valid non-negative number.',
      negative_cooking_minutes: 'Cooking minutes cannot be negative.',
      cooking_minutes_out_of_range: `Cooking minutes cannot exceed ${MAX_COOKING_MINUTES_PER_MEAL}.`,
      empty_hourly_value: 'Please enter hourly time value (0 is allowed).',
      invalid_hourly_value: 'Hourly time value must be a valid non-negative number.',
      negative_hourly_value: 'Hourly time value cannot be negative.',
      hourly_value_out_of_range: `Hourly time value cannot exceed ${MAX_HOURLY_TIME_VALUE}.`,
      empty_utility_cost: 'Please enter monthly utility & cookware cost (0 is allowed).',
      invalid_utility_cost: 'Monthly utility cost must be a valid non-negative number.',
      negative_utility_cost: 'Monthly utility cost cannot be negative.',
      utility_cost_out_of_range: `Monthly utility cost cannot exceed ${MAX_MONTHLY_UTILITY_COST}.`,
    },
    report: {
      title: 'Takeout vs. Home Cooking Cost Report',
      inputs: 'Inputs',
      comparison: 'Equal-Volume Comparison (100% Takeout vs 100% Cooking)',
      currentStatus: 'Current Mixed Lifestyle',
      hybrid: 'Recommended Hybrid Plan',
      sensitivity: 'Time Cost Sensitivity',
      disclaimer: 'For reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックシナリオ',
    resetBtn: 'デフォルトに戻す',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',
    takeoutSectionTitle: '外食・デリバリーと食事回数設定',
    cookingSectionTitle: '自炊と時間コスト設定',
    takeoutOrdersLabel: '月間の外食・デリバリー回数（回/月）',
    takeoutPriceLabel: '1回あたり平均価格・送料込（/回）',
    cookingMealsLabel: '月間の自炊回数（食/月）',
    ingredientCostLabel: '自炊1食あたり食材費（/食）',
    cookingMinutesLabel: '1食あたり調理・片付け時間（分/食）',
    hourlyValueLabel: '時間価値・時給換算（/時間）',
    utilityCostLabel: '調理器具・水道光熱費の月平均按分（/月）',
    unitMealsPerMonth: '食/月',
    unitMinutes: '分',
    unitPerHour: '/時間',
    unitPerMonth: '/月',
    unitPerYear: '/年',
    unitPerMeal: '/食',
    unitHoursPerMonth: '時間/月',
    currencyUnit: '',
    totalMealsNote: total => `比較基準の合計食数：月 ${total} 食（外食・デリバリー + 自炊）`,
    verdictCashCook: annual => `現金ベース：全自炊で年間 ${annual} の節約`,
    verdictCashTakeout: annual => `現金ベース：全外食の方が年間 ${annual} 安い`,
    verdictCashTie: '現金ベース：外食と自炊の年間コストは同額',
    verdictFullCook: annual => `時間コスト込み：自炊で年間 ${annual} 相当のプラス`,
    verdictFullTakeout: annual => `時間コスト込み：外食の方が年間 ${annual} 相当有利`,
    verdictFullTie: '時間コスト込み：両方の総合コストが均衡',
    timeReversalAlert: (wage, min) =>
      `時間コストによる結論逆転：現金支出は自炊が安いですが、調理時間の価値を加味すると外食の方が総合的に有利です！${
        wage ? `時給換算が ${wage}/時間 未満` : ''
      }${wage && min ? '、または' : ''}${
        min ? `作り置きで1食 ${min} 分以内に短縮` : ''
      }できると自炊が再び有利になります。`,
    kpiTakeoutTitle: '全外食 月額 / 年額コスト',
    kpiTakeoutSub: perMeal => `1食あたり ${perMeal}（同食数比較）`,
    kpiCookingCashTitle: '全自炊 月額 / 年額（現金のみ）',
    kpiCookingCashSub: perMeal => `食材＋光熱費 ${perMeal}/食`,
    kpiCookingFullTitle: '全自炊 月額 / 年額（時間込み）',
    kpiCookingFullSub: (perMeal, hrs) => `時間込み ${perMeal}/食 · 月 ${hrs} 時間`,
    kpiAnnualDiffTitle: '年間差額（自炊 vs 外食）',
    kpiAnnualDiffCash: amount => `現金ベース年間節約：${amount}`,
    kpiAnnualDiffFull: amount => `時間込み年間純差額：${amount}`,
    currentPlanTitle: '現在の食事バランスと外食比率',
    currentPlanMix: (t, c, tp, cp) => `現在：外食 ${t} 回（${tp}%）+ 自炊 ${c} 食（${cp}%）/ 月`,
    currentCashLabel: '現在の月額 / 年額 現金支出',
    currentFullLabel: '現在の時間込み 月額 / 年額',
    currentSavingsCashLabel: '全外食比の年間現金節約',
    currentSavingsFullLabel: '全外食比の年間純節約（時間込）',
    healthTitle: '栄養バランス・塩分脂質アラート',
    healthBadges: {
      none: '完全自炊スタイル',
      low: '外食低頻度（バランス良好）',
      moderate: '外食中頻度（メニュー工夫推奨）',
      high: '高頻度外食注意（脂質・塩分過多リスク）',
    },
    healthMessages: {
      none: () => '外食比率 0%。油・塩分や食材の鮮度を自分でコントロールでき、栄養管理に最適です。',
      low: (pct, orders) =>
        `外食比率は ${pct}%（月 ${orders} 回）で良好な水準です。注文時は野菜多め・薄味を選ぶとより安心です。`,
      moderate: (pct, orders) =>
        `外食比率は ${pct}%（月 ${orders} 回）。脂質や塩分が増えやすいため、蒸し料理や定食物を選び、野菜を意識して補いましょう。`,
      high: (pct, orders) =>
        `高頻度外食アラート：外食比率が ${pct}%（月 ${orders} 回）に達しています。脂質・塩分・糖質の過剰摂取や食物繊維不足につながりやすいため、週 3〜5 食は簡単な自炊を取り入れるのがおすすめです。`,
    },
    chartTitle: '月間コスト構造の比較',
    chartSubtitle: '同じ総食数における現金支出と時間換算コストの比較',
    chartBarTakeout: '100% 外食',
    chartBarCookingCash: '100% 自炊（現金のみ）',
    chartBarCookingFull: '100% 自炊（現金＋時間）',
    chartBarCurrentCash: '現在の併用プラン（現金のみ）',
    hybridTitle: '併用プラン（外食＋自炊）比率比較と最適提案',
    hybridSubtitle: total => `月 ${total} 食ベースでの比率別コスト・調理時間・年間節約額`,
    hybridRecommendBanner: (pct, cookM, takeM, cashSave, fullSave) =>
      `推奨併用比率：自炊 ${pct}% ＋ 外食 ${100 - pct}%（月あたり自炊 ${cookM} 食＋外食 ${takeM} 回）。全外食に比べ年間現金 ${cashSave} 節約（時間込純差 ${fullSave}）。無理なく続けられるバランスです。`,
    thRatio: '比率（自炊 / 外食）',
    thMealsSplit: '月間食数配分',
    thMonthlyCash: '月現金支出',
    thMonthlyFull: '月時間込コスト',
    thCookHours: '月調理時間',
    thAnnualCashSave: '年現金節約',
    thAnnualFullSave: '年純節約（時間込）',
    recommendedTag: '推奨',
    sensitivityTitle: '時間コスト感度分析（時給変動の影響）',
    sensitivitySubtitle: '時間単価が変わると自炊と外食のどちらが有利になるかを確認できます',
    breakevenWageText: wage =>
      wage !== null
        ? `損益分岐時給：${wage}/時間（これ未満なら自炊優位、これ以上なら外食優位）`
        : '損益分岐時給：なし（現金節約がない、または調理時間 0）',
    breakevenTimeText: mins =>
      mins !== null
        ? `現在の時給で自炊が有利になる上限時間：${mins} 分/食`
        : '上限時間：現在の条件では該当なし',
    thHourlyWage: '想定時給',
    thTimeCostMonth: '月時間コスト',
    thCookFullMonth: '全自炊月総コスト',
    thMonthlyDiff: '月純差額',
    thAnnualDiff: '年純差額',
    thWinner: '優位',
    winnerCook: '自炊',
    winnerTakeout: '外食',
    winnerTie: '均衡',
    currentBadge: '現在',
    adviceTitle: '総合アドバイス・作り置き時短テクニック',
    adviceHeadlines: {
      strong_cook: '自炊のコスパが非常に高く、メインの食事スタイルに最適です',
      balanced_cook: '自炊で安定節約が可能。「平日時短＋週末作り置き」がおすすめ',
      time_reversed: '現金は浮くものの時間コストが重め。まとめ調理で時短を目指しましょう',
      takeout_cheaper: '現在は外食の方が現金コストが低め。食材ロスや割安食堂の活用を見直しましょう',
    },
    adviceDescriptions: {
      strong_cook: (cash, full, pct) =>
        `現在の条件では全自炊で年間現金 ${cash}（時間込みでも ${full}）節約できます。無理のないよう自炊率 ${pct}%〜100% を目安に継続しましょう。`,
      balanced_cook: (cash, full, pct) =>
        `全自炊で年間現金 ${cash}（時間込み ${full}）の節約になります。自炊率 ${pct}% 前後を保つとストレスなく節約効果を最大化できます。`,
      time_reversed: (cash, full, pct) =>
        `現金では年間 ${cash} 節約できますが、時間価値を含めると ${full} 割高になります。休日中心で自炊率 ${pct}% に抑えるか、まとめ調理で1食あたりの時間を半減させるのが有効です。`,
      takeout_cheaper: (cash, _full, _pct) =>
        `現在の設定では自炊の方が現金で年間 ${cash} 高くなります（少量購入の食材ロスや外食単価の安さが要因）。コスパの良い定食やカット野菜を活用しましょう。`,
    },
    mealPrepTitle: '作り置き・まとめ調理の節約＆時短コツ',
    mealPrepTips: [
      '週末のまとめて下ごしらえ：3〜4日分の肉・野菜を一括でカット・小分け冷凍し、平日の調理時間を 15 分以内に短縮。',
      '主食と煮込みの大量調理：ご飯やカレー・シチューはまとめて作って小分け冷凍すると、光熱費と洗い物の手間を大幅に削減。',
      'ほったらかし家電の活用：電気圧力鍋やエアフライヤー、炊飯器タイマーを使えば調理中に他の作業ができ、機会費用を抑えられます。',
      '食材ロス対策：一人暮らしは冷凍ブロッコリーや冷凍肉・魚などを常備し、使い切れず廃棄する隠れコストを防ぎましょう。',
    ],
    disclaimer: '※試算結果は入力値に基づく目安であり、家計・栄養判断の最終保証を行うものではありません（参考値）。',
    errors: {
      empty_takeout_orders: '月間の外食・デリバリー回数を入力してください（0も可）。',
      invalid_takeout_orders: '外食回数は0以上の有効な数値で入力してください。',
      negative_takeout_orders: '外食回数に負の値は入力できません。',
      takeout_orders_out_of_range: `外食回数は ${MAX_MEALS_PER_MONTH} 以下で入力してください。`,
      empty_takeout_price: '外食1回あたりの平均価格を入力してください。',
      invalid_takeout_price: '外食価格は0以上の有効な数値で入力してください。',
      negative_takeout_price: '外食価格に負の値は入力できません。',
      takeout_price_out_of_range: `外食価格は ${MAX_PRICE_PER_MEAL} 以下で入力してください。`,
      empty_ingredient_cost: '自炊1食あたりの食材費を入力してください。',
      invalid_ingredient_cost: '食材費は0以上の有効な数値で入力してください。',
      negative_ingredient_cost: '食材費に負の値は入力できません。',
      ingredient_cost_out_of_range: `食材費は ${MAX_PRICE_PER_MEAL} 以下で入力してください。`,
      empty_cooking_meals: '月間の自炊回数を入力してください（0も可）。',
      invalid_cooking_meals: '自炊回数は0以上の有効な数値で入力してください。',
      negative_cooking_meals: '自炊回数に負の値は入力できません。',
      cooking_meals_out_of_range: `自炊回数は ${MAX_MEALS_PER_MONTH} 以下で入力してください。`,
      zero_total_meals: '外食回数と自炊回数を同時に 0 にすることはできません。',
      empty_cooking_minutes: '1食あたりの調理時間を入力してください。',
      invalid_cooking_minutes: '調理時間は0以上の有効な数値で入力してください。',
      negative_cooking_minutes: '調理時間に負の値は入力できません。',
      cooking_minutes_out_of_range: `調理時間は ${MAX_COOKING_MINUTES_PER_MEAL} 分以下で入力してください。`,
      empty_hourly_value: '時間価値（時給換算）を入力してください（0も可）。',
      invalid_hourly_value: '時間価値は0以上の有効な数値で入力してください。',
      negative_hourly_value: '時間価値に負の値は入力できません。',
      hourly_value_out_of_range: `時間価値は ${MAX_HOURLY_TIME_VALUE} 以下で入力してください。`,
      empty_utility_cost: '調理器具・光熱費の月按分を入力してください（0も可）。',
      invalid_utility_cost: '光熱費按分は0以上の有効な数値で入力してください。',
      negative_utility_cost: '光熱費按分に負の値は入力できません。',
      utility_cost_out_of_range: `光熱費按分は ${MAX_MONTHLY_UTILITY_COST} 以下で入力してください。`,
    },
    report: {
      title: '外食 vs 自炊コスト比較レポート',
      inputs: '入力条件',
      comparison: '同食数比較（100% 外食 vs 100% 自炊）',
      currentStatus: '現在の併用状況',
      hybrid: '推奨併用プラン',
      sensitivity: '時間コスト感度分析',
      disclaimer: '試算結果は参考値です。',
    },
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const prefix = value > 0 ? '+' : value < 0 ? '-' : ''
  return `${prefix}${formatMoney(Math.abs(value))}`
}

function buildReportText(
  result: TakeoutVsCookingResult,
  ui: UiCopy
): string {
  const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
  const lines: string[] = [
    `=== ${ui.report.title} ===`,
    '',
    `[${ui.report.inputs}]`,
    `- ${ui.takeoutOrdersLabel}: ${result.takeoutOrdersPerMonth} | ${ui.takeoutPriceLabel}: ${formatMoney(result.takeoutPricePerOrder)}${unit}`,
    `- ${ui.cookingMealsLabel}: ${result.cookingMealsPerMonth} | ${ui.ingredientCostLabel}: ${formatMoney(result.cookingIngredientCostPerMeal)}${unit}`,
    `- ${ui.cookingMinutesLabel}: ${result.cookingMinutesPerMeal} ${ui.unitMinutes} | ${ui.hourlyValueLabel}: ${formatMoney(result.hourlyTimeValue)}${unit}`,
    `- ${ui.utilityCostLabel}: ${formatMoney(result.monthlyUtilityAndCookwareCost)}${unit}`,
    `- Total meals benchmark: ${result.totalMealsPerMonth} ${ui.unitMealsPerMonth}`,
    '',
    `[${ui.report.comparison}]`,
    `- ${ui.kpiTakeoutTitle}: ${formatMoney(result.allTakeoutMonthlyCost)}${unit} (${formatMoney(result.allTakeoutAnnualCost)}${unit}/yr)`,
    `- ${ui.kpiCookingCashTitle}: ${formatMoney(result.allCookingCashMonthlyCost)}${unit} (${formatMoney(result.allCookingCashAnnualCost)}${unit}/yr)`,
    `- ${ui.kpiCookingFullTitle}: ${formatMoney(result.allCookingFullMonthlyCost)}${unit} (${formatMoney(result.allCookingFullAnnualCost)}${unit}/yr)`,
    `- ${ui.kpiAnnualDiffCash(formatSignedMoney(result.annualCashSavingsWithCooking) + unit)}`,
    `- ${ui.kpiAnnualDiffFull(formatSignedMoney(result.annualFullSavingsWithCooking) + unit)}`,
    '',
    `[${ui.report.currentStatus}]`,
    `- ${ui.currentPlanMix(result.takeoutOrdersPerMonth, result.cookingMealsPerMonth, result.takeoutSharePct.toFixed(1), result.cookingSharePct.toFixed(1))}`,
    `- ${ui.currentCashLabel}: ${formatMoney(result.currentTotalCashMonthlyCost)}${unit} / ${formatMoney(result.currentTotalCashAnnualCost)}${unit}`,
    `- ${ui.currentFullLabel}: ${formatMoney(result.currentTotalFullMonthlyCost)}${unit} / ${formatMoney(result.currentTotalFullAnnualCost)}${unit}`,
    '',
    `[${ui.report.hybrid}]`,
    `- ${result.recommendedCookingSharePct}% / ${100 - result.recommendedCookingSharePct}% (${result.recommendedCookingMeals} + ${result.recommendedTakeoutMeals} ${ui.unitMealsPerMonth})`,
    '',
    `[${ui.report.sensitivity}]`,
    `- ${ui.breakevenWageText(result.breakevenHourlyWage !== null ? formatMoney(result.breakevenHourlyWage) : null)}`,
    '',
    ui.report.disclaimer,
  ]
  return lines.filter(l => l !== undefined).join('\n')
}

export default function TakeoutVsCookingCalculator() {
  const { language } = useI18n()
  const ui = COPY[language]

  const [input, setInput] = useState<TakeoutVsCookingInput>(DEFAULT_INPUT)

  const outcome = useMemo(() => calculateTakeoutVsCooking(input), [input])

  const updateField = (key: keyof TakeoutVsCookingInput, value: string) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => setInput(DEFAULT_INPUT)

  const handleClear = () =>
    setInput({
      takeoutOrdersPerMonth: '',
      takeoutPricePerOrder: '',
      cookingIngredientCostPerMeal: '',
      cookingMealsPerMonth: '',
      cookingMinutesPerMeal: '',
      hourlyTimeValue: '',
      monthlyUtilityAndCookwareCost: '',
    })

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    return buildReportText(outcome.data, ui)
  }, [outcome, ui])

  const maxBarValue = useMemo(() => {
    if (!outcome.ok) return 1
    const d = outcome.data
    return Math.max(
      1,
      d.allTakeoutMonthlyCost,
      d.allCookingCashMonthlyCost,
      d.allCookingFullMonthlyCost,
      d.currentTotalCashMonthlyCost
    )
  }, [outcome])

  const healthStyles: Record<HealthAlertLevel, string> = {
    none: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200',
    low: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200',
    moderate: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200',
    high: 'border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200',
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset & Actions Bar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mr-1">
              {ui.presetsTitle}:
            </span>
            {SCENARIO_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput(preset.input)}
                className="px-2.5 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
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
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clearBtn}</span>
            </button>
            {outcome.ok && <CopyButton text={reportText} label={ui.copyReport} />}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Takeout & Volume Card */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <ShoppingBag className="w-4 h-4 text-amber-500" />
              <h2>{ui.takeoutSectionTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.takeoutOrdersLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_MEALS_PER_MONTH}
                  step="1"
                  value={input.takeoutOrdersPerMonth}
                  onChange={e => updateField('takeoutOrdersPerMonth', e.target.value)}
                  className="input w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.cookingMealsLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_MEALS_PER_MONTH}
                  step="1"
                  value={input.cookingMealsPerMonth}
                  onChange={e => updateField('cookingMealsPerMonth', e.target.value)}
                  className="input w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.takeoutPriceLabel}
              </label>
              <input
                type="number"
                min={0}
                max={MAX_PRICE_PER_MEAL}
                step="0.5"
                value={input.takeoutPricePerOrder}
                onChange={e => updateField('takeoutPricePerOrder', e.target.value)}
                className="input w-full"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {TAKEOUT_PRICE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateField('takeoutPricePerOrder', v)}
                    className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                      input.takeoutPricePerOrder === v
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {outcome.ok && (
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                <span>{ui.totalMealsNote(outcome.data.totalMealsPerMonth)}</span>
              </div>
            )}
          </div>

          {/* Cooking & Time Card */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <ChefHat className="w-4 h-4 text-emerald-500" />
              <h2>{ui.cookingSectionTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.ingredientCostLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_PRICE_PER_MEAL}
                  step="0.5"
                  value={input.cookingIngredientCostPerMeal}
                  onChange={e => updateField('cookingIngredientCostPerMeal', e.target.value)}
                  className="input w-full"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {INGREDIENT_CHIPS.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => updateField('cookingIngredientCostPerMeal', v)}
                      className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                        input.cookingIngredientCostPerMeal === v
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.cookingMinutesLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_COOKING_MINUTES_PER_MEAL}
                  step="5"
                  value={input.cookingMinutesPerMeal}
                  onChange={e => updateField('cookingMinutesPerMeal', e.target.value)}
                  className="input w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.hourlyValueLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_HOURLY_TIME_VALUE}
                  step="5"
                  value={input.hourlyTimeValue}
                  onChange={e => updateField('hourlyTimeValue', e.target.value)}
                  className="input w-full"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {HOURLY_WAGE_CHIPS.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => updateField('hourlyTimeValue', v)}
                      className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                        input.hourlyTimeValue === v
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.utilityCostLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={MAX_MONTHLY_UTILITY_COST}
                  step="10"
                  value={input.monthlyUtilityAndCookwareCost}
                  onChange={e => updateField('monthlyUtilityAndCookwareCost', e.target.value)}
                  className="input w-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {'error' in outcome ? (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-medium">{ui.errors[outcome.error.code]}</div>
          </div>
        ) : null}

        {/* Results */}
        {outcome.ok && (
          <div className="space-y-6">
            {/* Dual Verdict Banner */}
            <div className="card p-4 border-l-4 border-l-brand-500 space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <Scale className="w-4 h-4" />
                  {outcome.data.cashWinner === 'cooking'
                    ? ui.verdictCashCook(formatMoney(outcome.data.annualCashSavingsWithCooking))
                    : outcome.data.cashWinner === 'takeout'
                    ? ui.verdictCashTakeout(formatMoney(Math.abs(outcome.data.annualCashSavingsWithCooking)))
                    : ui.verdictCashTie}
                </span>
                <span className="text-gray-300 dark:text-gray-700">|</span>
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    outcome.data.fullWinner === 'cooking'
                      ? 'text-brand-600 dark:text-brand-400'
                      : outcome.data.fullWinner === 'takeout'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  {outcome.data.fullWinner === 'cooking'
                    ? ui.verdictFullCook(formatMoney(outcome.data.annualFullSavingsWithCooking))
                    : outcome.data.fullWinner === 'takeout'
                    ? ui.verdictFullTakeout(formatMoney(Math.abs(outcome.data.annualFullSavingsWithCooking)))
                    : ui.verdictFullTie}
                </span>
              </div>

              {outcome.data.timeReversedConclusion && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {ui.timeReversalAlert(
                      outcome.data.breakevenHourlyWage !== null
                        ? formatMoney(outcome.data.breakevenHourlyWage)
                        : null,
                      outcome.data.breakevenCookingMinutesPerMeal !== null
                        ? String(outcome.data.breakevenCookingMinutesPerMeal)
                        : null
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiTakeoutTitle}</div>
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {formatMoney(outcome.data.allTakeoutMonthlyCost)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerMonth}</span>
                </div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {formatMoney(outcome.data.allTakeoutAnnualCost)} {ui.unitPerYear}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiTakeoutSub(formatMoney(outcome.data.takeoutPerMealCost))}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiCookingCashTitle}</div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(outcome.data.allCookingCashMonthlyCost)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerMonth}</span>
                </div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {formatMoney(outcome.data.allCookingCashAnnualCost)} {ui.unitPerYear}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiCookingCashSub(formatMoney(outcome.data.cookingCashPerMealCost))}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiCookingFullTitle}</div>
                <div className="text-xl font-bold text-brand-600 dark:text-brand-400">
                  {formatMoney(outcome.data.allCookingFullMonthlyCost)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerMonth}</span>
                </div>
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {formatMoney(outcome.data.allCookingFullAnnualCost)} {ui.unitPerYear}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiCookingFullSub(
                    formatMoney(outcome.data.cookingFullPerMealCost),
                    outcome.data.allCookingMonthlyHours.toFixed(1)
                  )}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiAnnualDiffTitle}</div>
                <div
                  className={`text-xl font-bold ${
                    outcome.data.annualFullSavingsWithCooking >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatSignedMoney(outcome.data.annualFullSavingsWithCooking)}
                  <span className="text-xs font-normal text-gray-500 ml-1">{ui.unitPerYear}</span>
                </div>
                <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.kpiAnnualDiffCash(formatSignedMoney(outcome.data.annualCashSavingsWithCooking))}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualDiffFull(formatSignedMoney(outcome.data.annualFullSavingsWithCooking))}
                </div>
              </div>
            </div>

            {/* Current Mix + Health Alert + Cost Bars */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Current Lifestyle & Health Card */}
              <div className="card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    <h3>{ui.currentPlanTitle}</h3>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-gray-600 dark:text-gray-300">
                    {ui.currentPlanMix(
                      outcome.data.takeoutOrdersPerMonth,
                      outcome.data.cookingMealsPerMonth,
                      outcome.data.takeoutSharePct.toFixed(1),
                      outcome.data.cookingSharePct.toFixed(1)
                    )}
                  </div>
                  <div className="h-3 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                    <div
                      className="bg-amber-500 transition-all"
                      style={{ width: `${outcome.data.takeoutSharePct}%` }}
                    />
                    <div
                      className="bg-emerald-500 transition-all"
                      style={{ width: `${outcome.data.cookingSharePct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-gray-500 dark:text-gray-400">{ui.currentCashLabel}</div>
                    <div className="font-semibold text-sm mt-0.5">
                      {formatMoney(outcome.data.currentTotalCashMonthlyCost)} /{' '}
                      {formatMoney(outcome.data.currentTotalCashAnnualCost)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-gray-500 dark:text-gray-400">{ui.currentFullLabel}</div>
                    <div className="font-semibold text-sm mt-0.5">
                      {formatMoney(outcome.data.currentTotalFullMonthlyCost)} /{' '}
                      {formatMoney(outcome.data.currentTotalFullAnnualCost)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-gray-500 dark:text-gray-400">{ui.currentSavingsCashLabel}</div>
                    <div className="font-semibold text-sm mt-0.5 text-emerald-600 dark:text-emerald-400">
                      {formatSignedMoney(outcome.data.currentSavingsVsAllTakeoutCashAnnual)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-gray-500 dark:text-gray-400">{ui.currentSavingsFullLabel}</div>
                    <div
                      className={`font-semibold text-sm mt-0.5 ${
                        outcome.data.currentSavingsVsAllTakeoutFullAnnual >= 0
                          ? 'text-brand-600 dark:text-brand-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatSignedMoney(outcome.data.currentSavingsVsAllTakeoutFullAnnual)}
                    </div>
                  </div>
                </div>

                <div className={`rounded-xl border p-3.5 space-y-1 ${healthStyles[outcome.data.healthAlertLevel]}`}>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Flame className="w-4 h-4 flex-shrink-0" />
                    <span>
                      {ui.healthTitle} · {ui.healthBadges[outcome.data.healthAlertLevel]}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed">
                    {ui.healthMessages[outcome.data.healthAlertLevel](
                      outcome.data.takeoutSharePct.toFixed(1),
                      outcome.data.takeoutOrdersPerMonth
                    )}
                  </p>
                </div>
              </div>

              {/* Monthly Cost Bar Chart */}
              <div className="card p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2 font-semibold">
                    <BarChart3 className="w-4 h-4 text-brand-500" />
                    <h3>{ui.chartTitle}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.chartSubtitle}</p>
                </div>

                <div className="space-y-4 pt-1">
                  {[
                    {
                      label: ui.chartBarTakeout,
                      value: outcome.data.allTakeoutMonthlyCost,
                      color: 'bg-amber-500',
                    },
                    {
                      label: ui.chartBarCookingCash,
                      value: outcome.data.allCookingCashMonthlyCost,
                      color: 'bg-emerald-500',
                    },
                    {
                      label: ui.chartBarCookingFull,
                      value: outcome.data.allCookingFullMonthlyCost,
                      color: 'bg-brand-500',
                    },
                    {
                      label: ui.chartBarCurrentCash,
                      value: outcome.data.currentTotalCashMonthlyCost,
                      color: 'bg-violet-500',
                    },
                  ].map(bar => {
                    const widthPct = Math.min(100, Math.max(2, (bar.value / maxBarValue) * 100))
                    return (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-700 dark:text-gray-300 font-medium">{bar.label}</span>
                          <span className="font-mono font-semibold">
                            {formatMoney(bar.value)} {ui.unitPerMonth}
                          </span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${bar.color}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Hybrid Ratio Recommendation Table */}
            <div className="card p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <h3>{ui.hybridTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.hybridSubtitle(outcome.data.totalMealsPerMonth)}
                </p>
              </div>

              {(() => {
                const rec = outcome.data.hybridOptions.find(o => o.isRecommended)
                if (!rec) return null
                return (
                  <div className="rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30 p-3.5 text-xs text-brand-900 dark:text-brand-200 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 flex-shrink-0 mt-0.5" />
                    <span>
                      {ui.hybridRecommendBanner(
                        rec.cookingSharePct,
                        rec.cookingMealsPerMonth,
                        rec.takeoutMealsPerMonth,
                        formatSignedMoney(rec.annualCashSavingsVsTakeout),
                        formatSignedMoney(rec.annualFullSavingsVsTakeout)
                      )}
                    </span>
                  </div>
                )
              })()}

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.thRatio}</th>
                      <th className="py-2 px-3 font-medium">{ui.thMealsSplit}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thMonthlyCash}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thMonthlyFull}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thCookHours}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thAnnualCashSave}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.thAnnualFullSave}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.hybridOptions.map(opt => (
                      <tr
                        key={opt.cookingSharePct}
                        className={
                          opt.isRecommended
                            ? 'bg-brand-50/50 dark:bg-brand-950/25 font-medium'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span>
                            {opt.cookingSharePct}% / {opt.takeoutSharePct}%
                          </span>
                          {opt.isRecommended && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-brand-600 text-white">
                              {ui.recommendedTag}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-gray-600 dark:text-gray-300">
                          {opt.cookingMealsPerMonth} + {opt.takeoutMealsPerMonth}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {formatMoney(opt.monthlyCashCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {formatMoney(opt.monthlyFullCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {opt.monthlyCookingHours.toFixed(1)} h
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono ${
                            opt.annualCashSavingsVsTakeout >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatSignedMoney(opt.annualCashSavingsVsTakeout)}
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-mono ${
                            opt.annualFullSavingsVsTakeout >= 0
                              ? 'text-brand-600 dark:text-brand-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatSignedMoney(opt.annualFullSavingsVsTakeout)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Time Cost Sensitivity Analysis */}
            <div className="card p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold">
                  <TrendingUp className="w-4 h-4 text-brand-500" />
                  <h3>{ui.sensitivityTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.sensitivitySubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>
                    {ui.breakevenWageText(
                      outcome.data.breakevenHourlyWage !== null
                        ? formatMoney(outcome.data.breakevenHourlyWage)
                        : null
                    )}
                  </span>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <span>
                    {ui.breakevenTimeText(
                      outcome.data.breakevenCookingMinutesPerMeal !== null
                        ? String(outcome.data.breakevenCookingMinutesPerMeal)
                        : null
                    )}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.thHourlyWage}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thTimeCostMonth}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thCookFullMonth}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thMonthlyDiff}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.thAnnualDiff}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.thWinner}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.sensitivityPoints.map(pt => (
                      <tr
                        key={pt.hourlyWage}
                        className={
                          pt.isCurrent
                            ? 'bg-brand-50/50 dark:bg-brand-950/25 font-medium'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="py-2 pr-3 whitespace-nowrap font-mono">
                          {formatMoney(pt.hourlyWage)} {ui.unitPerHour}
                          {pt.isCurrent && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-brand-600 text-white">
                              {ui.currentBadge}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          {formatMoney(pt.cookingMonthlyTimeCost)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          {formatMoney(pt.cookingMonthlyFullCost)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono ${
                            pt.monthlyNetSavings >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatSignedMoney(pt.monthlyNetSavings)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono ${
                            pt.annualNetSavings >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatSignedMoney(pt.annualNetSavings)}
                        </td>
                        <td className="py-2 pl-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                              pt.winner === 'cooking'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : pt.winner === 'takeout'
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {pt.winner === 'cooking'
                              ? ui.winnerCook
                              : pt.winner === 'takeout'
                              ? ui.winnerTakeout
                              : ui.winnerTie}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Advice & Meal Prep Tips */}
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-2 font-semibold">
                <ChefHat className="w-4 h-4 text-emerald-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-4 space-y-1.5">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceHeadlines[outcome.data.adviceTier]}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  {ui.adviceDescriptions[outcome.data.adviceTier](
                    formatMoney(Math.abs(outcome.data.annualCashSavingsWithCooking)),
                    formatMoney(Math.abs(outcome.data.annualFullSavingsWithCooking)),
                    outcome.data.recommendedCookingSharePct
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.mealPrepTitle}
                </div>
                <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                  {ui.mealPrepTips.map(tip => (
                    <li key={tip} className="leading-relaxed">
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-[11px] text-gray-400 dark:text-gray-500 pt-1 border-t border-gray-100 dark:border-gray-800">
                {ui.disclaimer}
              </p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
