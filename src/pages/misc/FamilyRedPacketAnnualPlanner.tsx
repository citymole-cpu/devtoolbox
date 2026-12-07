import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_NEW_OCCASION_TEMPLATES,
  FAMILY_RED_PACKET_PRESETS,
  INCOME_CAUTION_THRESHOLD_PCT,
  INCOME_HIGH_THRESHOLD_PCT,
  MAX_INCOME_INPUT,
  MAX_OCCASIONS,
  MAX_PACKET_AMOUNT,
  MAX_PACKET_COUNT,
  OCCASION_TYPE_ORDER,
  parseAndCalculateFamilyRedPacketPlan,
  type BudgetTierId,
  type FamilyRedPacketPreset,
  type FamilyRedPacketRawInput,
  type FamilyRedPacketResult,
  type IncomeAlertLevel,
  type OccasionRawItem,
  type OccasionTypeId,
  type RedPacketPlannerErrorCode,
} from '../../lib/familyRedPacketAnnualPlanner'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Gift,
  Info,
  Plus,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = FAMILY_RED_PACKET_PRESETS[0]
const QUICK_INCOMES = [120_000, 200_000, 300_000, 500_000]

function cloneInput(input: FamilyRedPacketRawInput): FamilyRedPacketRawInput {
  return {
    annualNetIncome: input.annualNetIncome,
    occasions: input.occasions.map(item => ({ ...item })),
  }
}

function formatMoney(v: number): string {
  return v.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(v: number): string {
  if (v > 0) return `+${formatMoney(v)}`
  if (v < 0) return `-${formatMoney(Math.abs(v))}`
  return formatMoney(0)
}

function formatCompactMoney(v: number): string {
  return Math.round(v).toLocaleString('en-US')
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<
    FamilyRedPacketPreset['id'],
    { title: string; subtitle: string }
  >
  clearOccasionsBtn: string
  resetBtn: string
  copyReport: string
  incomeCardTitle: string
  annualIncomeLabel: string
  annualIncomeHint: string
  thresholdNote: (cautionAmt: string, highAmt: string) => string
  occasionsCardTitle: string
  occasionsCountBadge: (count: number, max: number) => string
  quickAddLabel: string
  addOccasionBtn: string
  emptyOccasionsTitle: string
  emptyOccasionsDesc: string
  occasionTypes: Record<OccasionTypeId, string>
  colType: string
  colNote: string
  notePlaceholder: string
  colSentCount: string
  colSentAmount: string
  colReceivedCount: string
  colReceivedAmount: string
  rowExpenseLabel: string
  rowIncomeLabel: string
  deleteRowLabel: string
  errors: Record<RedPacketPlannerErrorCode, (rowIndex?: number) => string>
  zeroOccasionsBannerTitle: string
  zeroOccasionsBannerDesc: string
  alertTitles: Record<IncomeAlertLevel, string>
  alertMessages: Record<
    IncomeAlertLevel,
    (ratioPct: number | null, netExpense: string, cautionAmt: string, highAmt: string) => string
  >
  kpiExpenseTitle: string
  kpiExpenseSub: (sentCount: number, sharePct: number | null) => string
  kpiIncomeTitle: string
  kpiIncomeSub: (receivedCount: number) => string
  kpiNetTitle: string
  kpiNetSurplusTitle: string
  kpiNetSub: (ratioPct: number | null) => string
  kpiNetSurplusSub: string
  kpiMonthlyTitle: string
  kpiMonthlySub: (monthlyNet: string) => string
  chartTitle: string
  chartSubtitle: string
  legendExpense: string
  legendIncome: string
  typeTableTitle: string
  typeTableSubtitle: string
  colOccasionCount: string
  colSentSummary: string
  colReceivedSummary: string
  colNetExpense: string
  colExpenseShare: string
  totalRowLabel: string
  packetsUnit: (n: number) => string
  tierTitle: string
  tierSubtitle: string
  tierNames: Record<BudgetTierId, string>
  tierDesc: Record<BudgetTierId, string>
  colTier: string
  colTierExpense: string
  colTierIncome: string
  colTierNet: string
  colTierMonthly: string
  colTierRatio: string
  colTierDiff: string
  colTierStatus: string
  tierStatusBadge: Record<IncomeAlertLevel, string>
  currentTag: string
  disclaimer: string
  reportHeader: string
  reportSummaryLine: (
    expense: string,
    income: string,
    net: string,
    ratio: string,
    monthly: string
  ) => string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭人情场景预设',
    presetLabels: {
      young_couple_balanced: {
        title: '年轻小家庭 · 常规往来',
        subtitle: '春节+2场婚礼+满月+父母生日 · 年收 26 万',
      },
      mid_career_peak: {
        title: '育儿中坚 · 人情高峰',
        subtitle: '春节+4场婚礼+满月+升学+寿宴 · 年收 30 万',
      },
      newlywed_return_year: {
        title: '办喜事回礼年 · 净收入',
        subtitle: '自家办酒收礼高于当年随礼 · 净结余示例',
      },
      minimal_frugal_family: {
        title: '精简往来 · 节俭低负担',
        subtitle: '仅直系春节与至亲生日 · 占比 <3%',
      },
    },
    clearOccasionsBtn: '清空场合（0 场合）',
    resetBtn: '重置默认',
    copyReport: '复制规划摘要',
    incomeCardTitle: '家庭收入基准',
    annualIncomeLabel: '家庭税后年收入（元）',
    annualIncomeHint: `0 – ${MAX_INCOME_INPUT.toLocaleString()} 元（用于计算净支出占比与预警）`,
    thresholdNote: (cautionAmt, highAmt) =>
      `参考警戒线：净支出超过年收入 ${INCOME_CAUTION_THRESHOLD_PCT}%（${cautionAmt} 元）提示关注；超过 ${INCOME_HIGH_THRESHOLD_PCT}%（${highAmt} 元）发出偏高预警。`,
    occasionsCardTitle: '年度人情场合收支清单',
    occasionsCountBadge: (count, max) => `${count} / ${max} 个场合`,
    quickAddLabel: '快捷添加场合：',
    addOccasionBtn: '添加场合',
    emptyOccasionsTitle: '当前未添加任何红包场合',
    emptyOccasionsDesc:
      '年度红包支出、收入与净支出均为 0.00。你可以点击上方“快捷添加场合”或选择家庭场景预设开始规划。',
    occasionTypes: {
      spring_festival: '春节压岁钱',
      wedding: '婚礼随礼',
      full_month: '满月/百日',
      graduation: '升学/谢师',
      birthday: '生日/寿宴',
      other: '其他场合',
    },
    colType: '场合类型',
    colNote: '备注说明（可选）',
    notePlaceholder: '例如：表弟婚礼 / 双方父母压岁钱',
    colSentCount: '预计发出数',
    colSentAmount: '发出单金额',
    colReceivedCount: '预计收回数',
    colReceivedAmount: '收回单金额',
    rowExpenseLabel: '发出小计',
    rowIncomeLabel: '收回小计',
    deleteRowLabel: '删除场合',
    errors: {
      too_many_occasions: () => `场合数量不能超过 ${MAX_OCCASIONS} 条，请删除部分条目后重试。`,
      invalid_income: () =>
        `家庭税后年收入格式无效，请输入 0 到 ${MAX_INCOME_INPUT.toLocaleString()} 之间的数字。`,
      invalid_sent_count: row =>
        `第 ${row ?? ''} 行“预计发出数”无效，请输入 0 到 ${MAX_PACKET_COUNT} 之间的整数。`,
      invalid_sent_amount: row =>
        `第 ${row ?? ''} 行“发出单金额”无效，请输入 0 到 ${MAX_PACKET_AMOUNT.toLocaleString()} 之间的数字。`,
      invalid_received_count: row =>
        `第 ${row ?? ''} 行“预计收回数”无效，请输入 0 到 ${MAX_PACKET_COUNT} 之间的整数。`,
      invalid_received_amount: row =>
        `第 ${row ?? ''} 行“收回单金额”无效，请输入 0 到 ${MAX_PACKET_AMOUNT.toLocaleString()} 之间的数字。`,
    },
    zeroOccasionsBannerTitle: '零场合边界：当前清单为空',
    zeroOccasionsBannerDesc:
      '暂无年度人情往来场合，总支出、总收入与净支出均为 0，占比预警未触发。',
    alertTitles: {
      surplus: '年度人情净结余（收入大于支出）',
      balanced: '年度人情收支相抵',
      healthy: '人情净支出占比合理（≤ 3%）',
      caution: '人情净支出提示（超过 3% 警戒线）',
      high: '人情净支出偏高预警（超过 5% 红线）',
      no_income: '已产生净支出，但年收入为 0（无法计算比例）',
    },
    alertMessages: {
      surplus: (_r, net) =>
        `今年预计收回红包高于发出，净结余 ${net} 元。如涉及未来需回礼的亲友，建议预留部分结余作为来年回礼基金。`,
      balanced: () => '年度红包发出与收回刚好持平，对家庭年度现金流无额外净负担。',
      healthy: (r, net, cautionAmt) =>
        `净支出 ${net} 元，占家庭税后年收入 ${r?.toFixed(2) ?? '0.00'}%，低于 3% 提示线（${cautionAmt} 元），处于轻松可控区间。`,
      caution: (r, net, cautionAmt, highAmt) =>
        `净支出 ${net} 元，占家庭年收入 ${r?.toFixed(2) ?? '0.00'}%，已超过 3% 提示线（${cautionAmt} 元），接近 5% 上限（${highAmt} 元）。建议适当控制非核心往来或微调单包金额。`,
      high: (r, net, _cautionAmt, highAmt) =>
        `净支出 ${net} 元，占家庭年收入 ${r?.toFixed(2) ?? '0.00'}%，已明显超过 5% 偏高预警线（${highAmt} 元）！建议参照下方“节俭型”档位梳理亲疏关系，提前按月专款储备。`,
      no_income: (_r, net) =>
        `当前净支出为 ${net} 元，请填写大于 0 的家庭税后年收入以评估占收入比例。`,
    },
    kpiExpenseTitle: '年度红包总支出',
    kpiExpenseSub: (sentCount, sharePct) =>
      `共发出 ${sentCount} 个${sharePct !== null ? ` · 占年收入 ${sharePct.toFixed(2)}%` : ''}`,
    kpiIncomeTitle: '年度红包总收入',
    kpiIncomeSub: receivedCount => `共收回 ${receivedCount} 个`,
    kpiNetTitle: '年度净支出',
    kpiNetSurplusTitle: '年度净结余',
    kpiNetSub: ratioPct =>
      ratioPct !== null ? `占家庭年收入 ${ratioPct.toFixed(2)}%` : '未填写有效年收入',
    kpiNetSurplusSub: '收回高于发出，产生净回流',
    kpiMonthlyTitle: '月均人情支出',
    kpiMonthlySub: monthlyNet => `按月均摊净支出 ${monthlyNet} 元`,
    chartTitle: '按场合类型汇总收支对比图',
    chartSubtitle: '红色柱为发出支出，绿色柱为收回收入（单位：元）',
    legendExpense: '发出支出',
    legendIncome: '收回收入',
    typeTableTitle: '按场合类型拆分收支明细表',
    typeTableSubtitle: '汇总各人情类别的往来笔数、金额、净支出与支出占比',
    colOccasionCount: '场合数',
    colSentSummary: '发出（数 / 金额）',
    colReceivedSummary: '收回（数 / 金额）',
    colNetExpense: '净支出',
    colExpenseShare: '支出占比',
    totalRowLabel: '全年合计',
    packetsUnit: n => `${n} 个`,
    tierTitle: '不同预算档位横向对比',
    tierSubtitle: '以当前场合频次为基准，对比不同随礼标准对净支出与收入占比的影响',
    tierNames: {
      frugal: '节俭型（70% 标准）',
      standard: '常规型（100% 当前）',
      generous: '宽裕型（140% 标准）',
    },
    tierDesc: {
      frugal: '远亲适度减档、精简礼数，降低人情现金流压力',
      standard: '按当前输入的各场合单包金额与数量执行',
      generous: '重要亲友升档或为临时喜事预留充足机动额度',
    },
    colTier: '预算档位',
    colTierExpense: '年度总支出',
    colTierIncome: '年度总收入',
    colTierNet: '年度净支出',
    colTierMonthly: '月均支出',
    colTierRatio: '净支出占比',
    colTierDiff: '较当前净差额',
    colTierStatus: '负荷评估',
    tierStatusBadge: {
      surplus: '净结余',
      balanced: '相抵',
      healthy: '合理 ≤3%',
      caution: '提示 >3%',
      high: '偏高 >5%',
      no_income: '待填收入',
    },
    currentTag: '当前方案',
    disclaimer:
      '免责与参考提示：各地风俗习惯、地区消费水平及亲疏关系不同，红包金额因人而异，本测算结果仅作家庭财务预算参考。建议结合往年礼簿与家庭现金流合理量力而行。',
    reportHeader: '【家庭年度红包往来收支规划摘要】',
    reportSummaryLine: (expense, income, net, ratio, monthly) =>
      `年度总支出：${expense} 元 | 年度总收入：${income} 元 | 年度净支出：${net} 元（占年收入 ${ratio}）| 月均支出：${monthly} 元`,
  },
  'en-US': {
    presetsTitle: 'Family Scenario Presets',
    presetLabels: {
      young_couple_balanced: {
        title: 'Young Couple · Balanced',
        subtitle: 'Spring Festival + 2 Weddings + Baby + Birthdays · 260k income',
      },
      mid_career_peak: {
        title: 'Mid-Career · Peak Social Year',
        subtitle: 'Spring Festival + 4 Weddings + Baby + Grad + Birthdays · 300k',
      },
      newlywed_return_year: {
        title: 'Hosting Event · Net Inflow',
        subtitle: 'Received gift money exceeds outgoing gifts (net surplus)',
      },
      minimal_frugal_family: {
        title: 'Minimal · Frugal Family',
        subtitle: 'Immediate family only · <3% of annual income',
      },
    },
    clearOccasionsBtn: 'Clear Occasions (0)',
    resetBtn: 'Reset',
    copyReport: 'Copy Summary',
    incomeCardTitle: 'Household Income Baseline',
    annualIncomeLabel: 'Household After-Tax Annual Income',
    annualIncomeHint: `0 – ${MAX_INCOME_INPUT.toLocaleString()} (used for net expense ratio & alerts)`,
    thresholdNote: (cautionAmt, highAmt) =>
      `Alert thresholds: Net expense > ${INCOME_CAUTION_THRESHOLD_PCT}% (${cautionAmt}) triggers caution; > ${INCOME_HIGH_THRESHOLD_PCT}% (${highAmt}) triggers high-load alert.`,
    occasionsCardTitle: 'Annual Social & Red-Packet Occasions',
    occasionsCountBadge: (count, max) => `${count} / ${max} occasions`,
    quickAddLabel: 'Quick add:',
    addOccasionBtn: 'Add Occasion',
    emptyOccasionsTitle: 'No Occasions Added Yet',
    emptyOccasionsDesc:
      'Total expense, total income, and net expense are all 0.00. Use quick-add buttons or presets above to build your annual plan.',
    occasionTypes: {
      spring_festival: 'Spring Festival',
      wedding: 'Wedding',
      full_month: 'Baby Full-Month',
      graduation: 'Graduation',
      birthday: 'Birthday',
      other: 'Other',
    },
    colType: 'Occasion Type',
    colNote: 'Note (Optional)',
    notePlaceholder: 'e.g., Cousin wedding / Parents Spring Festival',
    colSentCount: 'Sent Qty',
    colSentAmount: 'Sent Amount',
    colReceivedCount: 'Recv Qty',
    colReceivedAmount: 'Recv Amount',
    rowExpenseLabel: 'Expense',
    rowIncomeLabel: 'Income',
    deleteRowLabel: 'Delete occasion',
    errors: {
      too_many_occasions: () => `Cannot exceed ${MAX_OCCASIONS} occasions. Please remove some items.`,
      invalid_income: () =>
        `Invalid household annual income. Enter a number between 0 and ${MAX_INCOME_INPUT.toLocaleString()}.`,
      invalid_sent_count: row =>
        `Row ${row ?? ''}: Invalid sent quantity. Enter an integer from 0 to ${MAX_PACKET_COUNT}.`,
      invalid_sent_amount: row =>
        `Row ${row ?? ''}: Invalid sent amount. Enter a number from 0 to ${MAX_PACKET_AMOUNT.toLocaleString()}.`,
      invalid_received_count: row =>
        `Row ${row ?? ''}: Invalid received quantity. Enter an integer from 0 to ${MAX_PACKET_COUNT}.`,
      invalid_received_amount: row =>
        `Row ${row ?? ''}: Invalid received amount. Enter a number from 0 to ${MAX_PACKET_AMOUNT.toLocaleString()}.`,
    },
    zeroOccasionsBannerTitle: 'Zero-Occasion Boundary: Empty List',
    zeroOccasionsBannerDesc:
      'No red-packet occasions configured. Expense, income, and net expense are 0 with no ratio alert triggered.',
    alertTitles: {
      surplus: 'Annual Net Surplus (Received > Sent)',
      balanced: 'Annual Break-Even',
      healthy: 'Healthy Social Gift Ratio (≤ 3%)',
      caution: 'Caution: Net Expense Exceeds 3% of Income',
      high: 'High Alert: Net Expense Exceeds 5% of Income',
      no_income: 'Net Expense > 0 with Zero Annual Income',
    },
    alertMessages: {
      surplus: (_r, net) =>
        `Expected gifts received exceed outgoing gifts by ${net}. Consider setting aside part of this surplus for future reciprocal gifts.`,
      balanced: () => 'Outgoing and incoming red packets break even with zero net impact on cash flow.',
      healthy: (r, net, cautionAmt) =>
        `Net expense of ${net} is ${r?.toFixed(2) ?? '0.00'}% of annual income, staying safely below the 3% threshold (${cautionAmt}).`,
      caution: (r, net, cautionAmt, highAmt) =>
        `Net expense of ${net} (${r?.toFixed(2) ?? '0.00'}% of income) exceeds the 3% caution line (${cautionAmt}) and nears 5% (${highAmt}). Consider trimming non-core gifts.`,
      high: (r, net, _cautionAmt, highAmt) =>
        `Net expense of ${net} (${r?.toFixed(2) ?? '0.00'}% of income) significantly exceeds the 5% high alert line (${highAmt}). Review the Frugal tier below or set up a monthly sinking fund.`,
      no_income: (_r, net) =>
        `Current net expense is ${net}. Enter a positive annual income to evaluate the income share alert.`,
    },
    kpiExpenseTitle: 'Total Annual Expense',
    kpiExpenseSub: (sentCount, sharePct) =>
      `${sentCount} sent${sharePct !== null ? ` · ${sharePct.toFixed(2)}% of income` : ''}`,
    kpiIncomeTitle: 'Total Annual Income',
    kpiIncomeSub: receivedCount => `${receivedCount} received`,
    kpiNetTitle: 'Annual Net Expense',
    kpiNetSurplusTitle: 'Annual Net Surplus',
    kpiNetSub: ratioPct =>
      ratioPct !== null ? `${ratioPct.toFixed(2)}% of annual income` : 'No positive income set',
    kpiNetSurplusSub: 'Incoming gifts exceed outgoing gifts',
    kpiMonthlyTitle: 'Monthly Avg Expense',
    kpiMonthlySub: monthlyNet => `Monthly net avg: ${monthlyNet}`,
    chartTitle: 'Expense vs Income by Occasion Type',
    chartSubtitle: 'Rose bars = Outgoing Expense, Emerald bars = Incoming Gifts',
    legendExpense: 'Expense',
    legendIncome: 'Income',
    typeTableTitle: 'Breakdown by Occasion Type',
    typeTableSubtitle: 'Aggregated counts, expense, income, net expense, and share by category',
    colOccasionCount: 'Occasions',
    colSentSummary: 'Sent (Qty / Amount)',
    colReceivedSummary: 'Recv (Qty / Amount)',
    colNetExpense: 'Net Expense',
    colExpenseShare: 'Expense Share',
    totalRowLabel: 'Annual Total',
    packetsUnit: n => `${n} pkts`,
    tierTitle: 'Budget Tier Comparison',
    tierSubtitle: 'Compare Frugal (70%), Standard (100%), and Generous (140%) gift standards',
    tierNames: {
      frugal: 'Frugal (70%)',
      standard: 'Standard (100% Current)',
      generous: 'Generous (140%)',
    },
    tierDesc: {
      frugal: 'Lower per-packet amounts for distant contacts to ease cashflow',
      standard: 'Uses your exact current occasion settings',
      generous: 'Upgraded gift amounts plus buffer for unexpected invitations',
    },
    colTier: 'Budget Tier',
    colTierExpense: 'Total Expense',
    colTierIncome: 'Total Income',
    colTierNet: 'Net Expense',
    colTierMonthly: 'Monthly Expense',
    colTierRatio: 'Income Share',
    colTierDiff: 'Net Diff vs Current',
    colTierStatus: 'Load Status',
    tierStatusBadge: {
      surplus: 'Surplus',
      balanced: 'Even',
      healthy: 'OK ≤3%',
      caution: 'Watch >3%',
      high: 'High >5%',
      no_income: 'No Income',
    },
    currentTag: 'Current',
    disclaimer:
      'Disclaimer: Local customs, living costs, and relationship closeness vary widely. Gift amounts differ from person to person—results are for household budgeting reference only.',
    reportHeader: '[Family Annual Red-Packet Budget Summary]',
    reportSummaryLine: (expense, income, net, ratio, monthly) =>
      `Total Expense: ${expense} | Total Income: ${income} | Net Expense: ${net} (${ratio} of income) | Monthly Avg Expense: ${monthly}`,
  },
  'ja-JP': {
    presetsTitle: '世帯ご祝儀・お年玉シナリオプリセット',
    presetLabels: {
      young_couple_balanced: {
        title: '共働き若年世帯 · 標準',
        subtitle: '春節/正月+結婚式2件+出産+誕生日 · 年収26万',
      },
      mid_career_peak: {
        title: '子育て世帯 · 交際費ピーク',
        subtitle: '春節+結婚式4件+出産+進学+祝宴 · 年収30万',
      },
      newlywed_return_year: {
        title: '慶事受取年 · 収支プラス',
        subtitle: '祝儀受取が支出を上回るケース（純黒字例）',
      },
      minimal_frugal_family: {
        title: 'ミニマル · 節約世帯',
        subtitle: '近親者のみ · 年収比 3% 未満',
      },
    },
    clearOccasionsBtn: 'イベントを空にする (0件)',
    resetBtn: 'リセット',
    copyReport: '要約をコピー',
    incomeCardTitle: '世帯年収基準',
    annualIncomeLabel: '世帯手取り年収',
    annualIncomeHint: `0 – ${MAX_INCOME_INPUT.toLocaleString()}（純支出比率・警告判定に使用）`,
    thresholdNote: (cautionAmt, highAmt) =>
      `目安ライン：純支出が年収の ${INCOME_CAUTION_THRESHOLD_PCT}%（${cautionAmt}）超で注意、${INCOME_HIGH_THRESHOLD_PCT}%（${highAmt}）超で過大警告。`,
    occasionsCardTitle: '年間ご祝儀・お年玉イベント一覧',
    occasionsCountBadge: (count, max) => `${count} / ${max} 件`,
    quickAddLabel: 'クイック追加：',
    addOccasionBtn: 'イベント追加',
    emptyOccasionsTitle: 'イベントが登録されていません',
    emptyOccasionsDesc:
      '年間支出・収入・純支出はすべて 0.00 です。上のクイック追加またはプリセットから計画を始められます。',
    occasionTypes: {
      spring_festival: '春節・お年玉',
      wedding: '結婚式',
      full_month: '出産・満月祝',
      graduation: '入学・進学祝',
      birthday: '誕生日・長寿祝',
      other: 'その他',
    },
    colType: '種別',
    colNote: 'メモ（任意）',
    notePlaceholder: '例：同僚の結婚式 / 両親へのお年玉',
    colSentCount: '渡す件数',
    colSentAmount: '1件金額(出)',
    colReceivedCount: '受取件数',
    colReceivedAmount: '1件金額(入)',
    rowExpenseLabel: '支出小計',
    rowIncomeLabel: '収入小計',
    deleteRowLabel: '削除',
    errors: {
      too_many_occasions: () => `イベント数は ${MAX_OCCASIONS} 件以内にしてください。`,
      invalid_income: () =>
        `世帯年収が無効です。0 〜 ${MAX_INCOME_INPUT.toLocaleString()} の数値を入力してください。`,
      invalid_sent_count: row =>
        `${row ?? ''} 行目の「渡す件数」が無効です。0 〜 ${MAX_PACKET_COUNT} の整数を入力してください。`,
      invalid_sent_amount: row =>
        `${row ?? ''} 行目の「渡す金額」が無効です。0 〜 ${MAX_PACKET_AMOUNT.toLocaleString()} の数値を入力してください。`,
      invalid_received_count: row =>
        `${row ?? ''} 行目の「受取件数」が無効です。0 〜 ${MAX_PACKET_COUNT} の整数を入力してください。`,
      invalid_received_amount: row =>
        `${row ?? ''} 行目の「受取金額」が無効です。0 〜 ${MAX_PACKET_AMOUNT.toLocaleString()} の数値を入力してください。`,
    },
    zeroOccasionsBannerTitle: 'ゼロ件境界：イベントリストが空です',
    zeroOccasionsBannerDesc:
      'イベントが0件のため、支出・収入・純支出はいずれも 0 となり警告は発生しません。',
    alertTitles: {
      surplus: '年間収支プラス（受取超過）',
      balanced: '年間収支均衡',
      healthy: '純支出比率は適正範囲（≤ 3%）',
      caution: '注意：純支出が年収の 3% を超過',
      high: '警告：純支出が年収の 5% を超過（負担過多）',
      no_income: '純支出あり・年収が 0（比率計算不可）',
    },
    alertMessages: {
      surplus: (_r, net) =>
        `受取総額が支出を ${net} 上回っています。今後の返礼用として一部を取り分けておくと安心です。`,
      balanced: () => '年間の支出と受取が同額で、家計キャッシュフローへの純負担はありません。',
      healthy: (r, net, cautionAmt) =>
        `純支出 ${net}（年収の ${r?.toFixed(2) ?? '0.00'}%）は 3% 注意ライン（${cautionAmt}）を下回っており適正です。`,
      caution: (r, net, cautionAmt, highAmt) =>
        `純支出 ${net}（年収の ${r?.toFixed(2) ?? '0.00'}%）が 3% 注意ライン（${cautionAmt}）を超え、5% 上限（${highAmt}）に近づいています。金額や対象の見直しをご検討ください。`,
      high: (r, net, _cautionAmt, highAmt) =>
        `純支出 ${net}（年収の ${r?.toFixed(2) ?? '0.00'}%）が 5% 警告ライン（${highAmt}）を大きく超えています。下の節約プランを参考に毎月の積立をご検討ください。`,
      no_income: (_r, net) =>
        `現在の純支出は ${net} です。比率判定のため正の世帯年収を入力してください。`,
    },
    kpiExpenseTitle: '年間総支出',
    kpiExpenseSub: (sentCount, sharePct) =>
      `計 ${sentCount} 件送付${sharePct !== null ? ` · 年収比 ${sharePct.toFixed(2)}%` : ''}`,
    kpiIncomeTitle: '年間総収入',
    kpiIncomeSub: receivedCount => `計 ${receivedCount} 件受取`,
    kpiNetTitle: '年間純支出',
    kpiNetSurplusTitle: '年間純黒字',
    kpiNetSub: ratioPct =>
      ratioPct !== null ? `世帯年収の ${ratioPct.toFixed(2)}%` : '有効な年収未設定',
    kpiNetSurplusSub: '受取が支出を上回っています',
    kpiMonthlyTitle: '月平均支出',
    kpiMonthlySub: monthlyNet => `月平均純支出：${monthlyNet}`,
    chartTitle: 'イベント種別ごとの収支比較グラフ',
    chartSubtitle: '赤色バー＝支出（渡す）、緑色バー＝収入（受取）',
    legendExpense: '支出（渡す）',
    legendIncome: '収入（受取）',
    typeTableTitle: 'イベント種別ごとの収支内訳表',
    typeTableSubtitle: '種別ごとの件数・支出・収入・純支出・支出構成比を集計',
    colOccasionCount: 'イベント数',
    colSentSummary: '渡す（件 / 金額）',
    colReceivedSummary: '受取（件 / 金額）',
    colNetExpense: '純支出',
    colExpenseShare: '支出割合',
    totalRowLabel: '年間合計',
    packetsUnit: n => `${n} 件`,
    tierTitle: '予算ランク別横並び比較',
    tierSubtitle: '現在のイベント回数を基準に、節約（70%）・標準（100%）・ゆとり（140%）を比較',
    tierNames: {
      frugal: '節約型（70% 基準）',
      standard: '標準型（100% 現在）',
      generous: 'ゆとり型（140% 基準）',
    },
    tierDesc: {
      frugal: '遠縁の金額を抑えて家計負担を軽減するプラン',
      standard: '現在入力されている各イベントの設定をそのまま適用',
      generous: '親しい間柄の増額や突発的な慶事への予備枠を確保',
    },
    colTier: '予算ランク',
    colTierExpense: '年間総支出',
    colTierIncome: '年間総収入',
    colTierNet: '年間純支出',
    colTierMonthly: '月平均支出',
    colTierRatio: '年収比',
    colTierDiff: '現在比差額',
    colTierStatus: '負担判定',
    tierStatusBadge: {
      surplus: '純黒字',
      balanced: '均衡',
      healthy: '適正 ≤3%',
      caution: '注意 >3%',
      high: '過大 >5%',
      no_income: '年収未定',
    },
    currentTag: '現在',
    disclaimer:
      'ご注意：地域慣習や間柄によりご祝儀・お年玉の相場は大きく異なります。金額は人によって異なるため、試算結果は家計計画の参考値としてご利用ください。',
    reportHeader: '【世帯年間ご祝儀・お年玉収支プラン要約】',
    reportSummaryLine: (expense, income, net, ratio, monthly) =>
      `年間総支出：${expense} | 年間総収入：${income} | 年間純支出：${net}（年収比 ${ratio}）| 月平均支出：${monthly}`,
  },
}

function buildReportText(result: FamilyRedPacketResult, ui: UiCopy): string {
  const ratioStr =
    result.netIncomeRatioPct !== null ? `${result.netIncomeRatioPct.toFixed(2)}%` : 'N/A'
  const lines: string[] = [
    ui.reportHeader,
    ui.reportSummaryLine(
      formatMoney(result.totalExpense),
      formatMoney(result.totalIncome),
      formatMoney(result.netExpense),
      ratioStr,
      formatMoney(result.monthlyAverageExpense)
    ),
    ...result.byType
      .filter(t => t.occasionCount > 0)
      .map(
        t =>
          `- ${ui.occasionTypes[t.type]} (${t.occasionCount}): ${ui.legendExpense} ${formatMoney(t.expense)} / ${ui.legendIncome} ${formatMoney(t.income)} / ${ui.colNetExpense} ${formatMoney(t.netExpense)}`
      ),
  ]
  return lines.join('\n')
}

export default function FamilyRedPacketAnnualPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [raw, setRaw] = useState<FamilyRedPacketRawInput>(() =>
    cloneInput(DEFAULT_PRESET.input)
  )
  const [nextIdNum, setNextIdNum] = useState<number>(100)

  const parsed = useMemo(() => parseAndCalculateFamilyRedPacketPlan(raw), [raw])

  const applyPreset = (preset: FamilyRedPacketPreset) => {
    setRaw(cloneInput(preset.input))
  }

  const clearOccasions = () => {
    setRaw(prev => ({ ...prev, occasions: [] }))
  }

  const addOccasion = (type: OccasionTypeId) => {
    if (raw.occasions.length >= MAX_OCCASIONS) return
    const tpl = DEFAULT_NEW_OCCASION_TEMPLATES[type]
    const id = `occ-${nextIdNum}`
    setNextIdNum(n => n + 1)
    const newItem: OccasionRawItem = {
      id,
      type,
      note: '',
      sentCount: String(tpl.sentCount),
      sentUnitAmount: String(tpl.sentUnitAmount),
      receivedCount: String(tpl.receivedCount),
      receivedUnitAmount: String(tpl.receivedUnitAmount),
    }
    setRaw(prev => ({ ...prev, occasions: [...prev.occasions, newItem] }))
  }

  const updateOccasion = <K extends keyof OccasionRawItem>(
    id: string,
    key: K,
    value: OccasionRawItem[K]
  ) => {
    setRaw(prev => ({
      ...prev,
      occasions: prev.occasions.map(item =>
        item.id === id ? { ...item, [key]: value } : item
      ),
    }))
  }

  const removeOccasion = (id: string) => {
    setRaw(prev => ({
      ...prev,
      occasions: prev.occasions.filter(item => item.id !== id),
    }))
  }

  const reportText = useMemo(() => {
    if (!parsed.ok || !parsed.result) return ''
    return buildReportText(parsed.result, ui)
  }, [parsed, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.presetsTitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={clearOccasions}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.clearOccasionsBtn}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              {reportText && (
                <CopyButton text={reportText} label={ui.copyReport} />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FAMILY_RED_PACKET_PRESETS.map(p => {
              const label = ui.presetLabels[p.id]
              const isActive =
                raw.annualNetIncome === p.input.annualNetIncome &&
                raw.occasions.length === p.input.occasions.length &&
                raw.occasions.every(
                  (o, idx) =>
                    o.type === p.input.occasions[idx]?.type &&
                    o.sentCount === p.input.occasions[idx]?.sentCount &&
                    o.sentUnitAmount === p.input.occasions[idx]?.sentUnitAmount &&
                    o.receivedCount === p.input.occasions[idx]?.receivedCount &&
                    o.receivedUnitAmount === p.input.occasions[idx]?.receivedUnitAmount
                )
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    isActive
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/50 dark:bg-gray-900/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Household Annual Income */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.incomeCardTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.annualIncomeLabel}
              </label>
              <input
                type="number"
                min={0}
                max={MAX_INCOME_INPUT}
                step={1000}
                value={raw.annualNetIncome}
                onChange={e =>
                  setRaw(prev => ({ ...prev, annualNetIncome: e.target.value }))
                }
                aria-label={ui.annualIncomeLabel}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100"
              />
              <div className="text-[11px] text-gray-400">{ui.annualIncomeHint}</div>
            </div>

            <div className="lg:col-span-7 space-y-2">
              <div className="flex flex-wrap gap-2">
                {QUICK_INCOMES.map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      setRaw(prev => ({ ...prev, annualNetIncome: String(val) }))
                    }
                    className={`px-2.5 py-1 rounded-md border text-xs font-mono transition-colors ${
                      raw.annualNetIncome === String(val)
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {val.toLocaleString()}
                  </button>
                ))}
              </div>
              {parsed.ok && parsed.result && (
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                  {ui.thresholdNote(
                    formatCompactMoney(parsed.result.cautionThresholdAmount),
                    formatCompactMoney(parsed.result.highThresholdAmount)
                  )}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Occasions List */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-rose-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.occasionsCardTitle}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {ui.occasionsCountBadge(raw.occasions.length, MAX_OCCASIONS)}
              </span>
            </div>

            <button
              type="button"
              disabled={raw.occasions.length >= MAX_OCCASIONS}
              onClick={() => addOccasion('other')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {ui.addOccasionBtn}
            </button>
          </div>

          {/* Quick Add Occasion Type Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500 dark:text-gray-400">
              {ui.quickAddLabel}
            </span>
            {OCCASION_TYPE_ORDER.map(type => (
              <button
                key={type}
                type="button"
                disabled={raw.occasions.length >= MAX_OCCASIONS}
                onClick={() => addOccasion(type)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-40 transition-colors"
              >
                <Plus className="w-3 h-3" />
                {ui.occasionTypes[type]}
              </button>
            ))}
          </div>

          {raw.occasions.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 text-center space-y-1.5">
              <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                {ui.emptyOccasionsTitle}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
                {ui.emptyOccasionsDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {raw.occasions.map((item, idx) => {
                const sentC = Number(item.sentCount)
                const sentA = Number(item.sentUnitAmount)
                const recvC = Number(item.receivedCount)
                const recvA = Number(item.receivedUnitAmount)
                const rowExp =
                  Number.isFinite(sentC) && Number.isFinite(sentA) && sentC >= 0 && sentA >= 0
                    ? sentC * sentA
                    : null
                const rowInc =
                  Number.isFinite(recvC) && Number.isFinite(recvA) && recvC >= 0 && recvA >= 0
                    ? recvC * recvA
                    : null

                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/40 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                      <div className="lg:col-span-2 space-y-1">
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                          #{idx + 1} · {ui.colType}
                        </label>
                        <select
                          value={item.type}
                          onChange={e =>
                            updateOccasion(item.id, 'type', e.target.value as OccasionTypeId)
                          }
                          aria-label={`${ui.colType} ${idx + 1}`}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs text-gray-900 dark:text-gray-100"
                        >
                          {OCCASION_TYPE_ORDER.map(t => (
                            <option key={t} value={t}>
                              {ui.occasionTypes[t]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="lg:col-span-3 space-y-1">
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                          {ui.colNote}
                        </label>
                        <input
                          type="text"
                          value={item.note}
                          placeholder={ui.notePlaceholder}
                          onChange={e => updateOccasion(item.id, 'note', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs text-gray-900 dark:text-gray-100"
                        />
                      </div>

                      <div className="lg:col-span-1 space-y-1">
                        <label className="block text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          {ui.colSentCount}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={MAX_PACKET_COUNT}
                          step={1}
                          value={item.sentCount}
                          onChange={e =>
                            updateOccasion(item.id, 'sentCount', e.target.value)
                          }
                          aria-label={`${ui.colSentCount} ${idx + 1}`}
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                        />
                      </div>

                      <div className="lg:col-span-2 space-y-1">
                        <label className="block text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          {ui.colSentAmount}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={MAX_PACKET_AMOUNT}
                          step={50}
                          value={item.sentUnitAmount}
                          onChange={e =>
                            updateOccasion(item.id, 'sentUnitAmount', e.target.value)
                          }
                          aria-label={`${ui.colSentAmount} ${idx + 1}`}
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                        />
                      </div>

                      <div className="lg:col-span-1 space-y-1">
                        <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {ui.colReceivedCount}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={MAX_PACKET_COUNT}
                          step={1}
                          value={item.receivedCount}
                          onChange={e =>
                            updateOccasion(item.id, 'receivedCount', e.target.value)
                          }
                          aria-label={`${ui.colReceivedCount} ${idx + 1}`}
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                        />
                      </div>

                      <div className="lg:col-span-2 space-y-1">
                        <label className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          {ui.colReceivedAmount}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={MAX_PACKET_AMOUNT}
                          step={50}
                          value={item.receivedUnitAmount}
                          onChange={e =>
                            updateOccasion(item.id, 'receivedUnitAmount', e.target.value)
                          }
                          aria-label={`${ui.colReceivedAmount} ${idx + 1}`}
                          className="w-full px-2 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-right text-gray-900 dark:text-gray-100"
                        />
                      </div>

                      <div className="lg:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeOccasion(item.id)}
                          aria-label={ui.deleteRowLabel}
                          title={ui.deleteRowLabel}
                          className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-400 hover:text-rose-500 hover:border-rose-300 dark:hover:border-rose-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-gray-500 dark:text-gray-400">
                      <span>
                        {ui.rowExpenseLabel}:{' '}
                        <strong className="font-mono text-rose-600 dark:text-rose-400">
                          {rowExp !== null ? formatMoney(rowExp) : '--'}
                        </strong>
                      </span>
                      <span>
                        {ui.rowIncomeLabel}:{' '}
                        <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                          {rowInc !== null ? formatMoney(rowInc) : '--'}
                        </strong>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Validation Error */}
        {!parsed.ok && parsed.error && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="font-medium">
              {ui.errors[parsed.error](parsed.errorRowIndex)}
            </div>
          </div>
        )}

        {/* Results */}
        {parsed.ok && parsed.result && (
          <>
            {parsed.result.isZeroOccasions && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 text-blue-800 dark:text-blue-300 text-xs">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">
                    {ui.zeroOccasionsBannerTitle}
                  </div>
                  <p className="mt-0.5 leading-relaxed">
                    {ui.zeroOccasionsBannerDesc}
                  </p>
                </div>
              </div>
            )}

            {/* Income Ratio Alert Banner */}
            <AlertBanner result={parsed.result} ui={ui} />

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <ArrowUpCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>{ui.kpiExpenseTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400">
                  {formatMoney(parsed.result.totalExpense)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiExpenseSub(
                    parsed.result.totalSentCount,
                    parsed.result.expenseIncomeRatioPct
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <ArrowDownCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.kpiIncomeTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(parsed.result.totalIncome)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiIncomeSub(parsed.result.totalReceivedCount)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Scale className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    {parsed.result.netExpense < 0
                      ? ui.kpiNetSurplusTitle
                      : ui.kpiNetTitle}
                  </span>
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    parsed.result.netExpense < 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : parsed.result.incomeAlertLevel === 'high'
                        ? 'text-rose-600 dark:text-rose-400'
                        : parsed.result.incomeAlertLevel === 'caution'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {parsed.result.netExpense < 0
                    ? formatMoney(Math.abs(parsed.result.netExpense))
                    : formatMoney(parsed.result.netExpense)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {parsed.result.netExpense < 0
                    ? ui.kpiNetSurplusSub
                    : ui.kpiNetSub(parsed.result.netIncomeRatioPct)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <CalendarDays className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.kpiMonthlyTitle}</span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(parsed.result.monthlyAverageExpense)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlySub(formatMoney(parsed.result.monthlyAverageNetExpense))}
                </div>
              </div>
            </div>

            {/* SVG Grouped Bar Chart + Type Summary Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-brand-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.chartTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>

                <OccasionComparisonSvgChart result={parsed.result} ui={ui} />

                <div className="flex items-center justify-center gap-5 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" />
                    {ui.legendExpense}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
                    {ui.legendIncome}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.typeTableTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.typeTableSubtitle}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="text-left py-2 pr-2 font-medium">{ui.colType}</th>
                        <th className="text-right py-2 px-2 font-medium">{ui.colOccasionCount}</th>
                        <th className="text-right py-2 px-2 font-medium">{ui.colSentSummary}</th>
                        <th className="text-right py-2 px-2 font-medium">{ui.colReceivedSummary}</th>
                        <th className="text-right py-2 px-2 font-medium">{ui.colNetExpense}</th>
                        <th className="text-right py-2 pl-2 font-medium">{ui.colExpenseShare}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {parsed.result.byType.map(row => (
                        <tr
                          key={row.type}
                          className={
                            row.occasionCount === 0 ? 'opacity-45' : ''
                          }
                        >
                          <td className="py-2.5 pr-2 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {ui.occasionTypes[row.type]}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-gray-600 dark:text-gray-300">
                            {row.occasionCount}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            {ui.packetsUnit(row.sentCount)} / {formatCompactMoney(row.expense)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {ui.packetsUnit(row.receivedCount)} / {formatCompactMoney(row.income)}
                          </td>
                          <td
                            className={`py-2.5 px-2 text-right font-mono font-semibold whitespace-nowrap ${
                              row.netExpense > 0
                                ? 'text-gray-900 dark:text-gray-100'
                                : row.netExpense < 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-gray-400'
                            }`}
                          >
                            {formatSignedMoney(row.netExpense)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-gray-600 dark:text-gray-300">
                            {row.expenseSharePct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-semibold text-gray-900 dark:text-gray-100">
                        <td className="py-2.5 pr-2">{ui.totalRowLabel}</td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {parsed.result.occasionCount}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-rose-600 dark:text-rose-400">
                          {ui.packetsUnit(parsed.result.totalSentCount)} /{' '}
                          {formatCompactMoney(parsed.result.totalExpense)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {ui.packetsUnit(parsed.result.totalReceivedCount)} /{' '}
                          {formatCompactMoney(parsed.result.totalIncome)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {formatSignedMoney(parsed.result.netExpense)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono">
                          {parsed.result.totalExpense > 0 ? '100.0%' : '0.0%'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Budget Tier Horizontal Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tierTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.tierSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="text-left py-2 pr-3 font-medium">{ui.colTier}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierExpense}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierIncome}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierNet}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierMonthly}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierRatio}</th>
                      <th className="text-right py-2 px-2 font-medium">{ui.colTierDiff}</th>
                      <th className="text-right py-2 pl-2 font-medium">{ui.colTierStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {parsed.result.tierComparisons.map(tier => {
                      const isCurrent = tier.id === 'standard'
                      return (
                        <tr
                          key={tier.id}
                          className={
                            isCurrent
                              ? 'bg-brand-50/40 dark:bg-brand-950/20'
                              : ''
                          }
                        >
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-900 dark:text-gray-100">
                                {ui.tierNames[tier.id]}
                              </span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                  {ui.currentTag}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                              {ui.tierDesc[tier.id]}
                            </div>
                          </td>
                          <td className="py-3 px-2 text-right font-mono text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            {formatMoney(tier.totalExpense)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            {formatMoney(tier.totalIncome)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {formatSignedMoney(tier.netExpense)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {formatMoney(tier.monthlyAverageExpense)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                            {tier.netIncomeRatioPct !== null
                              ? `${tier.netIncomeRatioPct.toFixed(2)}%`
                              : 'N/A'}
                          </td>
                          <td
                            className={`py-3 px-2 text-right font-mono whitespace-nowrap ${
                              tier.diffFromCurrentNet < 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : tier.diffFromCurrentNet > 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-gray-400'
                            }`}
                          >
                            {formatSignedMoney(tier.diffFromCurrentNet)}
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${getAlertBadgeClass(
                                tier.alertLevel
                              )}`}
                            >
                              {ui.tierStatusBadge[tier.alertLevel]}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="flex items-start gap-2.5 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400" />
              <span>{ui.disclaimer}</span>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}

function getAlertBadgeClass(level: IncomeAlertLevel): string {
  switch (level) {
    case 'surplus':
    case 'healthy':
      return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
    case 'balanced':
      return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
    case 'caution':
      return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
    case 'high':
      return 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
    case 'no_income':
      return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
  }
}

function AlertBanner({
  result,
  ui,
}: {
  result: FamilyRedPacketResult
  ui: UiCopy
}) {
  const level = result.incomeAlertLevel
  const isHigh = level === 'high'
  const isCaution = level === 'caution'
  const isGood = level === 'surplus' || level === 'healthy' || level === 'balanced'

  const containerClass = isHigh
    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
    : isCaution
      ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
      : isGood
        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300'
        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300'

  const IconComp = isHigh
    ? AlertCircle
    : isCaution
      ? AlertTriangle
      : isGood
        ? CheckCircle2
        : Info

  const displayNet =
    result.netExpense < 0
      ? formatMoney(Math.abs(result.netExpense))
      : formatMoney(result.netExpense)

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border text-xs ${containerClass}`}>
      <IconComp className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <div className="font-semibold text-sm">{ui.alertTitles[level]}</div>
        <p className="leading-relaxed">
          {ui.alertMessages[level](
            result.netIncomeRatioPct,
            displayNet,
            formatCompactMoney(result.cautionThresholdAmount),
            formatCompactMoney(result.highThresholdAmount)
          )}
        </p>
      </div>
    </div>
  )
}

function OccasionComparisonSvgChart({
  result,
  ui,
}: {
  result: FamilyRedPacketResult
  ui: UiCopy
}) {
  const width = 440
  const height = 230
  const padLeft = 46
  const padRight = 14
  const padTop = 16
  const padBottom = 42
  const chartW = width - padLeft - padRight
  const chartH = height - padTop - padBottom

  const maxVal = Math.max(
    1000,
    ...result.byType.flatMap(t => [t.expense, t.income])
  )

  const groupWidth = chartW / result.byType.length
  const barWidth = Math.min(18, groupWidth * 0.3)
  const gap = 4

  const ticks = [0, 0.25, 0.5, 0.75, 1]

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[320px]"
        role="img"
        aria-label={ui.chartTitle}
      >
        {ticks.map((t, i) => {
          const y = padTop + chartH * (1 - t)
          const labelVal = Math.round(maxVal * t)
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                strokeOpacity={t === 0 ? 0.25 : 0.1}
                strokeDasharray={t === 0 ? undefined : '3 3'}
                className="text-gray-400 dark:text-gray-600"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="currentColor"
                className="text-gray-400 dark:text-gray-500 font-mono"
              >
                {labelVal >= 1000
                  ? `${(labelVal / 1000).toFixed(labelVal % 1000 === 0 ? 0 : 1)}k`
                  : labelVal}
              </text>
            </g>
          )
        })}

        {result.byType.map((item, idx) => {
          const cx = padLeft + groupWidth * idx + groupWidth / 2
          const expH = (item.expense / maxVal) * chartH
          const incH = (item.income / maxVal) * chartH
          const expX = cx - barWidth - gap / 2
          const incX = cx + gap / 2
          const baseY = padTop + chartH
          const labelText = ui.occasionTypes[item.type]

          return (
            <g key={item.type}>
              <rect
                x={expX}
                y={baseY - expH}
                width={barWidth}
                height={Math.max(expH, item.expense > 0 ? 2 : 0)}
                rx="3"
                fill="#f43f5e"
              >
                <title>
                  {labelText} - {ui.legendExpense}: {formatMoney(item.expense)}
                </title>
              </rect>
              <rect
                x={incX}
                y={baseY - incH}
                width={barWidth}
                height={Math.max(incH, item.income > 0 ? 2 : 0)}
                rx="3"
                fill="#10b981"
              >
                <title>
                  {labelText} - {ui.legendIncome}: {formatMoney(item.income)}
                </title>
              </rect>
              <text
                x={cx}
                y={baseY + 14}
                textAnchor="middle"
                fontSize="9"
                fill="currentColor"
                className="text-gray-500 dark:text-gray-400"
              >
                {labelText.length > 6 ? `${labelText.slice(0, 5)}…` : labelText}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
