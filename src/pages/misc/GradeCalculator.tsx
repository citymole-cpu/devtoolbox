import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  TARGET_LETTER_SCORES,
  US_GRADE_SCALE,
  buildFinalGradeScenarios,
  calculateRequiredFinalScore,
  calculateWeightedGrade,
  formatCompactNumber,
  formatScore,
  percentageToLetter,
  type FinalGradeErrorCode,
  type GradeErrorCode,
  type GradeItemInput,
  type GradeValidationError,
  type LetterGrade,
} from '../../lib/gradeCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'

type LangKey = 'zh-CN' | 'en-US' | 'ja-JP'
type CalcMode = 'weighted' | 'final'

interface WeightedPreset {
  id: string
  items: {
    name: Record<LangKey, string>
    score: string
    maxScore: string
    weight: string
  }[]
}

const WEIGHTED_PRESETS: WeightedPreset[] = [
  {
    id: 'full-100',
    items: [
      {
        name: { 'zh-CN': '平时作业', 'en-US': 'Homework', 'ja-JP': '課題・宿題' },
        score: '92',
        maxScore: '100',
        weight: '20',
      },
      {
        name: { 'zh-CN': '课堂测验', 'en-US': 'Quizzes', 'ja-JP': '小テスト' },
        score: '43',
        maxScore: '50',
        weight: '15',
      },
      {
        name: { 'zh-CN': '期中考试', 'en-US': 'Midterm Exam', 'ja-JP': '中間試験' },
        score: '84',
        maxScore: '100',
        weight: '25',
      },
      {
        name: { 'zh-CN': '期末考试', 'en-US': 'Final Exam', 'ja-JP': '期末試験' },
        score: '90',
        maxScore: '100',
        weight: '40',
      },
    ],
  },
  {
    id: 'mid-semester-70',
    items: [
      {
        name: { 'zh-CN': '平时作业', 'en-US': 'Homework', 'ja-JP': '課題・宿題' },
        score: '95',
        maxScore: '100',
        weight: '20',
      },
      {
        name: { 'zh-CN': '实验报告', 'en-US': 'Lab Reports', 'ja-JP': '実験レポート' },
        score: '44',
        maxScore: '50',
        weight: '20',
      },
      {
        name: { 'zh-CN': '期中考试', 'en-US': 'Midterm Exam', 'ja-JP': '中間試験' },
        score: '82',
        maxScore: '100',
        weight: '30',
      },
    ],
  },
  {
    id: 'over-100',
    items: [
      {
        name: { 'zh-CN': '平时作业', 'en-US': 'Assignments', 'ja-JP': '課題' },
        score: '90',
        maxScore: '100',
        weight: '40',
      },
      {
        name: { 'zh-CN': '期中考试', 'en-US': 'Midterm', 'ja-JP': '中間試験' },
        score: '85',
        maxScore: '100',
        weight: '40',
      },
      {
        name: { 'zh-CN': '小组项目', 'en-US': 'Group Project', 'ja-JP': 'グループ発表' },
        score: '96',
        maxScore: '100',
        weight: '40',
      },
    ],
  },
]

const FINAL_PRESETS: {
  id: string
  currentGrade: string
  finalWeight: string
  targetGrade: string
}[] = [
  { id: 'aim-a', currentGrade: '88', finalWeight: '30', targetGrade: '90' },
  { id: 'pass-60', currentGrade: '62', finalWeight: '40', targetGrade: '60' },
  { id: 'impossible', currentGrade: '65', finalWeight: '20', targetGrade: '90' },
  { id: 'already-safe', currentGrade: '95', finalWeight: '20', targetGrade: '70' },
]

let nextItemUid = 100
function createItemId(): string {
  nextItemUid += 1
  return `grade-item-${nextItemUid}`
}

function buildItemsFromPreset(preset: WeightedPreset, lang: LangKey): GradeItemInput[] {
  return preset.items.map(item => ({
    id: createItemId(),
    name: item.name[lang],
    score: item.score,
    maxScore: item.maxScore,
    weight: item.weight,
  }))
}

function letterBadgeClass(letter: LetterGrade): string {
  if (letter.startsWith('A')) {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
  }
  if (letter.startsWith('B')) {
    return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
  }
  if (letter.startsWith('C')) {
    return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  }
  if (letter.startsWith('D')) {
    return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800'
  }
  return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
}

export default function GradeCalculator() {
  const { language } = useI18n()
  const langKey: LangKey = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'

  const [mode, setMode] = useState<CalcMode>('weighted')
  const [decimals, setDecimals] = useState<number>(2)
  const [items, setItems] = useState<GradeItemInput[]>(() =>
    buildItemsFromPreset(WEIGHTED_PRESETS[0], 'zh-CN')
  )
  const [currentGrade, setCurrentGrade] = useState<string>('88')
  const [finalWeight, setFinalWeight] = useState<string>('30')
  const [targetGrade, setTargetGrade] = useState<string>('90')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeLabel: 'Calculator Mode',
        weightedMode: 'Weighted Average',
        finalMode: 'Final Grade Needed',
        decimalsLabel: 'Decimals',
        examplesLabel: 'Quick Examples',
        weightedPresetLabels: {
          'full-100': 'Complete (100%)',
          'mid-semester-70': 'Mid-Semester (70%)',
          'over-100': 'Over 100% (120%)',
        } as Record<string, string>,
        finalPresetLabels: {
          'aim-a': 'Aim for A- (90%)',
          'pass-60': 'Pass Course (60%)',
          impossible: 'Unreachable (>100%)',
          'already-safe': 'Already Safe (<0%)',
        } as Record<string, string>,
        reset: 'Reset',
        copyResult: 'Copy Summary',
        privacyNote: '100% client-side: no network requests, no storage — your grades are never uploaded or saved.',
        itemsTitle: 'Assessment Items',
        addItem: 'Add Item',
        itemNameHeader: 'Item Name (Optional)',
        scoreHeader: 'Score',
        maxScoreHeader: 'Max Score',
        weightHeader: 'Weight (%)',
        percentHeader: 'Percent',
        letterHeader: 'Letter',
        contributionHeader: 'Contribution',
        normalizedWeightHeader: 'Norm. Weight',
        itemNamePlaceholder: (idx: number) => `Item ${idx + 1}`,
        scorePlaceholder: 'e.g. 88',
        maxScorePlaceholder: 'e.g. 100',
        weightPlaceholder: 'e.g. 25',
        removeItem: 'Remove item',
        weightedResultTitle: 'Weighted Average Grade',
        currentNormalizedLabel: 'Current Grade (Normalized)',
        letterGradeLabel: 'Letter Grade',
        totalWeightLabel: 'Total Weight',
        rawEarnedLabel: 'Points Earned (of 100)',
        remainingWeightLabel: 'Remaining Weight',
        weightExactNote: 'Weights sum to exactly 100%.',
        weightUnderNotice: (total: string, remaining: string) =>
          `Weights sum to ${total}% (${remaining}% remaining). The main grade below is normalized over the entered weights; raw points earned out of 100 are shown separately.`,
        weightOverNotice: (total: string) =>
          `Weights sum to ${total}% (exceeds 100%). The main grade below is normalized proportionally to 100%.`,
        sendToFinalBtn: 'Estimate Final Exam Score Needed',
        breakdownTitle: 'Weighted Breakdown',
        formulaTitle: 'Formula',
        formulaWeighted: 'Normalized Score = Σ((Score / Max Score) × 100 × Weight) / Σ(Weight)',
        formulaRaw: 'Points Earned (of 100) = Σ((Score / Max Score) × Weight)',
        formulaFinal: 'Required Final Score = (Target − Current × (1 − FinalWeight)) / FinalWeight',
        finalInputsTitle: 'Final Exam Target Inputs',
        currentGradeLabel: 'Current Grade (%)',
        finalWeightLabel: 'Final Exam Weight (%)',
        targetGradeLabel: 'Target Overall Grade (%)',
        targetShortcutsLabel: 'Target Letter Shortcuts',
        currentWeightSummary: (w: string) => `Current coursework weight: ${w}%`,
        requiredScoreTitle: 'Required Final Exam Score',
        statusAchievable: 'Achievable',
        statusImpossible: 'Impossible to Reach',
        statusAlreadySafe: 'Already Guaranteed',
        impossibleDesc: (maxGrade: string) =>
          `Even with a perfect 100% on the final exam, the highest overall grade you can reach is ${maxGrade}%.`,
        alreadySafeDesc: (minGrade: string) =>
          `You have already locked in this target! Even with 0% on the final exam, your overall grade will be ${minGrade}%.`,
        achievableDesc: (score: string, letter: string) =>
          `You need at least ${score}% (approx. ${letter}) on the final exam to reach your target.`,
        maxPossibleLabel: 'Max Possible (Final = 100%)',
        minPossibleLabel: 'Min Possible (Final = 0%)',
        scenariosTitle: 'Required Final Score by Letter Grade',
        scenarioTargetCol: 'Target Grade',
        scenarioMinCol: 'Min %',
        scenarioNeedCol: 'Final Needed',
        scenarioStatusCol: 'Status',
        scaleTitle: 'Common US Letter Grade Scale (+/-)',
        scaleLetterCol: 'Letter',
        scaleRangeCol: 'Percentage Range',
        scaleNote: 'Uses the common US +/- percentage scale (A+: 97–100, A: 93–96.99, A-: 90–92.99, ..., D-: 60–62.99, F: <60). Exact cutoffs vary by school and syllabus.',
        validationTitle: 'Please fix the following input issues:',
        itemPrefix: (idx: number) => `Item #${idx + 1}: `,
        weightedErrors: {
          no_items: 'Please add at least one assessment item.',
          item_empty_row: 'Empty row — please fill in score, max score, and weight, or remove this row.',
          item_score_empty: 'Score cannot be empty.',
          item_score_invalid: 'Score must be a valid number.',
          item_score_negative: 'Score cannot be negative.',
          item_max_score_empty: 'Max score cannot be empty.',
          item_max_score_invalid: 'Max score must be a valid number.',
          item_max_score_non_positive: 'Max score must be greater than 0.',
          item_score_exceeds_max: 'Score cannot exceed max score.',
          item_weight_empty: 'Weight cannot be empty.',
          item_weight_invalid: 'Weight must be a valid number.',
          item_weight_non_positive: 'Weight must be greater than 0.',
          item_weight_too_large: 'Weight value is unrealistically large.',
        } as Record<GradeErrorCode, string>,
        finalErrors: {
          current_empty: 'Current grade cannot be empty.',
          current_invalid: 'Current grade must be a valid number.',
          current_out_of_range: 'Current grade must be between 0 and 100.',
          final_weight_empty: 'Final exam weight cannot be empty.',
          final_weight_invalid: 'Final exam weight must be a valid number.',
          final_weight_out_of_range: 'Final exam weight must be greater than 0 and at most 100.',
          target_empty: 'Target overall grade cannot be empty.',
          target_invalid: 'Target overall grade must be a valid number.',
          target_out_of_range: 'Target overall grade must be between 0 and 100.',
        } as Record<FinalGradeErrorCode, string>,
        copyWeightedTitle: 'Weighted Grade Summary',
        copyFinalTitle: 'Final Grade Needed Summary',
      }
    }

    if (language === 'ja-JP') {
      return {
        modeLabel: '計算モード',
        weightedMode: '加重平均スコア',
        finalMode: '期末試験の必要点',
        decimalsLabel: '小数桁数',
        examplesLabel: 'クイック例',
        weightedPresetLabels: {
          'full-100': '合計 100% 例',
          'mid-semester-70': '中間時点 (70%)',
          'over-100': '100% 超過 (120%)',
        } as Record<string, string>,
        finalPresetLabels: {
          'aim-a': 'A- を目指す (90%)',
          'pass-60': '単位取得 (60%)',
          impossible: '到達不可 (>100%)',
          'already-safe': '達成確定 (<0%)',
        } as Record<string, string>,
        reset: 'リセット',
        copyResult: '結果をコピー',
        privacyNote: '完全ローカル計算：通信なし・保存なし。入力した成績は送信・保存されません。',
        itemsTitle: '評価項目リスト',
        addItem: '項目を追加',
        itemNameHeader: '項目名（任意）',
        scoreHeader: '得点',
        maxScoreHeader: '満点',
        weightHeader: '重み (%)',
        percentHeader: '得点率',
        letterHeader: '評価',
        contributionHeader: '加重寄与',
        normalizedWeightHeader: '正規化重み',
        itemNamePlaceholder: (idx: number) => `項目 ${idx + 1}`,
        scorePlaceholder: '例 88',
        maxScorePlaceholder: '例 100',
        weightPlaceholder: '例 25',
        removeItem: 'この項目を削除',
        weightedResultTitle: '加重平均成績',
        currentNormalizedLabel: '現在の成績（正規化後）',
        letterGradeLabel: '文字評価',
        totalWeightLabel: '重み合計',
        rawEarnedLabel: '獲得素点（100点満点中）',
        remainingWeightLabel: '残りの重み',
        weightExactNote: '重みの合計はちょうど 100% です。',
        weightUnderNotice: (total: string, remaining: string) =>
          `重みの合計は ${total}%（残り ${remaining}%）です。下のメインスコアは入力済みの重みで正規化しており、100% 換算の獲得済み点数は別途表示しています。`,
        weightOverNotice: (total: string) =>
          `重みの合計が ${total}%（100% 超過）です。下のメインスコアは 100% 基準に正規化して計算しています。`,
        sendToFinalBtn: 'この成績から期末必要点を逆算',
        breakdownTitle: '項目別内訳',
        formulaTitle: '計算式',
        formulaWeighted: '正規化スコア = Σ((得点 / 満点) × 100 × 重み) / Σ(重み)',
        formulaRaw: '獲得素点（100点中）= Σ((得点 / 満点) × 重み)',
        formulaFinal: '期末必要点 = (目標 − 現在 × (1 − 期末重み)) / 期末重み',
        finalInputsTitle: '期末試験の逆算条件',
        currentGradeLabel: '現在の成績 (%)',
        finalWeightLabel: '期末試験の重み (%)',
        targetGradeLabel: '目標総合点 (%)',
        targetShortcutsLabel: '目標評価ショートカット',
        currentWeightSummary: (w: string) => `これまでの重み合計: ${w}%`,
        requiredScoreTitle: '期末試験で必要な点数',
        statusAchievable: '到達可能',
        statusImpossible: '到達不可',
        statusAlreadySafe: 'すでに達成確定',
        impossibleDesc: (maxGrade: string) =>
          `期末試験で満点（100%）を取っても、最高到達点は ${maxGrade}% となり目標に届きません。`,
        alreadySafeDesc: (minGrade: string) =>
          `目標はすでに確定しています！期末試験が 0% でも総合点は ${minGrade}% です。`,
        achievableDesc: (score: string, letter: string) =>
          `目標達成には期末試験で少なくとも ${score}%（目安 ${letter}）が必要です。`,
        maxPossibleLabel: '最高到達点 (期末 100%)',
        minPossibleLabel: '最低保証点 (期末 0%)',
        scenariosTitle: '目標評価ごとの期末必要点',
        scenarioTargetCol: '目標評価',
        scenarioMinCol: '基準 %',
        scenarioNeedCol: '必要点',
        scenarioStatusCol: '判定',
        scaleTitle: '一般的な米国式評価基準 (+/-)',
        scaleLetterCol: '評価',
        scaleRangeCol: '得点率範囲',
        scaleNote: '一般的な米国式 +/- 評価基準（A+: 97〜100、A: 93〜96.99、A-: 90〜92.99 … D-: 60〜62.99、F: 60未満）を採用。実際の区分は大学や講義により異なります。',
        validationTitle: '以下の入力エラーを修正してください：',
        itemPrefix: (idx: number) => `項目 #${idx + 1}: `,
        weightedErrors: {
          no_items: '評価項目を少なくとも 1 つ追加してください。',
          item_empty_row: '空行です。得点・満点・重みを入力するか、この行を削除してください。',
          item_score_empty: '得点を入力してください。',
          item_score_invalid: '得点は有効な数値で入力してください。',
          item_score_negative: '得点は 0 以上にしてください。',
          item_max_score_empty: '満点を入力してください。',
          item_max_score_invalid: '満点は有効な数値で入力してください。',
          item_max_score_non_positive: '満点は 0 より大きい数値にしてください。',
          item_score_exceeds_max: '得点が満点を超えています。',
          item_weight_empty: '重みを入力してください。',
          item_weight_invalid: '重みは有効な数値で入力してください。',
          item_weight_non_positive: '重みは 0 より大きい数値にしてください。',
          item_weight_too_large: '重みの値が大きすぎます。',
        } as Record<GradeErrorCode, string>,
        finalErrors: {
          current_empty: '現在の成績を入力してください。',
          current_invalid: '現在の成績は有効な数値で入力してください。',
          current_out_of_range: '現在の成績は 0〜100 の範囲で入力してください。',
          final_weight_empty: '期末試験の重みを入力してください。',
          final_weight_invalid: '期末試験の重みは有効な数値で入力してください。',
          final_weight_out_of_range: '期末試験の重みは 0 より大きく 100 以下にしてください。',
          target_empty: '目標総合点を入力してください。',
          target_invalid: '目標総合点は有効な数値で入力してください。',
          target_out_of_range: '目標総合点は 0〜100 の範囲で入力してください。',
        } as Record<FinalGradeErrorCode, string>,
        copyWeightedTitle: '加重平均成績まとめ',
        copyFinalTitle: '期末試験必要点まとめ',
      }
    }

    return {
      modeLabel: '计算模式',
      weightedMode: '加权平均分',
      finalMode: '期末所需分数反算',
      decimalsLabel: '小数位数',
      examplesLabel: '快捷示例',
      weightedPresetLabels: {
        'full-100': '完整权重 (100%)',
        'mid-semester-70': '期中进度 (70%)',
        'over-100': '超百归一化 (120%)',
      } as Record<string, string>,
      finalPresetLabels: {
        'aim-a': '冲刺 A- (90%)',
        'pass-60': '及格稳过 (60%)',
        impossible: '不可能达到 (>100%)',
        'already-safe': '已经稳过 (<0%)',
      } as Record<string, string>,
      reset: '重置',
      copyResult: '复制结果',
      privacyNote: '纯前端本地计算：零网络请求、零持久化保存，成绩数据不会上传或留存。',
      itemsTitle: '考核项列表',
      addItem: '添加考核项',
      itemNameHeader: '考核项名称（可选）',
      scoreHeader: '得分',
      maxScoreHeader: '满分',
      weightHeader: '权重 (%)',
      percentHeader: '得分率',
      letterHeader: '等级',
      contributionHeader: '权重得分',
      normalizedWeightHeader: '归一化权重',
      itemNamePlaceholder: (idx: number) => `考核项 ${idx + 1}`,
      scorePlaceholder: '例如 88',
      maxScorePlaceholder: '例如 100',
      weightPlaceholder: '例如 25',
      removeItem: '删除该项',
      weightedResultTitle: '加权平均成绩',
      currentNormalizedLabel: '当前成绩（归一化）',
      letterGradeLabel: '字母等级',
      totalWeightLabel: '权重合计',
      rawEarnedLabel: '已获总评（按 100% 计）',
      remainingWeightLabel: '剩余未评权重',
      weightExactNote: '权重合计恰好为 100%。',
      weightUnderNotice: (total: string, remaining: string) =>
        `当前权重合计为 ${total}%（还差 ${remaining}% 未计入），下方主成绩已按已填权重归一化显示；按总评 100% 折算的已获分数见右侧卡片。`,
      weightOverNotice: (total: string) =>
        `当前权重合计为 ${total}%（超过 100%），下方主成绩已按各权重占比归一化至百分制显示。`,
      sendToFinalBtn: '用当前成绩反算期末需要考多少分',
      breakdownTitle: '各项权重得分明细',
      formulaTitle: '计算公式',
      formulaWeighted: '归一化平均分 = Σ((得分 / 满分) × 100 × 权重) / Σ(权重)',
      formulaRaw: '已获总评（百分制）= Σ((得分 / 满分) × 权重)',
      formulaFinal: '期末所需分数 = (目标总评 − 当前成绩 × (1 − 期末权重)) / 期末权重',
      finalInputsTitle: '期末所需分数反算参数',
      currentGradeLabel: '当前成绩 (%)',
      finalWeightLabel: '期末权重 (%)',
      targetGradeLabel: '目标总评 (%)',
      targetShortcutsLabel: '常用目标等级',
      currentWeightSummary: (w: string) => `已计入平时/期中权重：${w}%`,
      requiredScoreTitle: '期末考试所需分数',
      statusAchievable: '可以达到',
      statusImpossible: '不可能达到',
      statusAlreadySafe: '已经稳过',
      impossibleDesc: (maxGrade: string) =>
        `即使期末考试拿满分 100%，最终总评最高也只有 ${maxGrade}%，无法达到目标。`,
      alreadySafeDesc: (minGrade: string) =>
        `当前分数已经稳过目标！即使期末考 0%，最终总评也能达到 ${minGrade}%。`,
      achievableDesc: (score: string, letter: string) =>
        `期末考试至少需要考到 ${score}%（折合等级约 ${letter}）才能达成目标总评。`,
      maxPossibleLabel: '最高可达（期末 100%）',
      minPossibleLabel: '最低保底（期末 0%）',
      scenariosTitle: '各目标等级所需期末分数对照',
      scenarioTargetCol: '目标等级',
      scenarioMinCol: '门槛 %',
      scenarioNeedCol: '期末所需',
      scenarioStatusCol: '结论',
      scaleTitle: '常见美式字母等级分档表 (+/-)',
      scaleLetterCol: '字母等级',
      scaleRangeCol: '百分制区间',
      scaleNote: '本工具采用常见美式 +/- 分档（A+：97–100，A：93–96.99，A-：90–92.99，…，D-：60–62.99，F：<60）。不同学校或课程大纲的分档可能略有差异。',
      validationTitle: '请修正以下输入问题：',
      itemPrefix: (idx: number) => `第 ${idx + 1} 项：`,
      weightedErrors: {
        no_items: '请至少保留一个考核项。',
        item_empty_row: '空行：请填写得分、满分与权重，或删除该行。',
        item_score_empty: '得分不能为空。',
        item_score_invalid: '得分必须是有效数字。',
        item_score_negative: '得分不能为负数。',
        item_max_score_empty: '满分不能为空。',
        item_max_score_invalid: '满分必须是有效数字。',
        item_max_score_non_positive: '满分必须大于 0。',
        item_score_exceeds_max: '得分不能超过满分。',
        item_weight_empty: '权重不能为空。',
        item_weight_invalid: '权重必须是有效数字。',
        item_weight_non_positive: '权重必须大于 0。',
        item_weight_too_large: '权重数值过大，请检查输入。',
      } as Record<GradeErrorCode, string>,
      finalErrors: {
        current_empty: '当前成绩不能为空。',
        current_invalid: '当前成绩必须是有效数字。',
        current_out_of_range: '当前成绩必须在 0 到 100 之间。',
        final_weight_empty: '期末权重不能为空。',
        final_weight_invalid: '期末权重必须是有效数字。',
        final_weight_out_of_range: '期末权重必须大于 0 且不超过 100。',
        target_empty: '目标总评不能为空。',
        target_invalid: '目标总评必须是有效数字。',
        target_out_of_range: '目标总评必须在 0 到 100 之间。',
      } as Record<FinalGradeErrorCode, string>,
      copyWeightedTitle: '加权平均分计算结果',
      copyFinalTitle: '期末所需分数反算结果',
    }
  }, [language])

  const weightedResult = useMemo(() => calculateWeightedGrade(items), [items])
  const finalResult = useMemo(
    () => calculateRequiredFinalScore({ currentGrade, finalWeight, targetGrade }),
    [currentGrade, finalWeight, targetGrade]
  )

  const scenarios = useMemo(() => {
    if (!finalResult.ok) return []
    return buildFinalGradeScenarios(finalResult.currentGrade, finalResult.finalWeight)
  }, [finalResult])

  const handleUpdateItem = (id: string, patch: Partial<GradeItemInput>) => {
    setItems(prev => prev.map(item => (item.id === id ? { ...item, ...patch } : item)))
  }

  const handleAddItem = () => {
    setItems(prev => [
      ...prev,
      {
        id: createItemId(),
        name: '',
        score: '85',
        maxScore: '100',
        weight: '10',
      },
    ])
  }

  const handleRemoveItem = (id: string) => {
    setItems(prev => (prev.length <= 1 ? prev : prev.filter(item => item.id !== id)))
  }

  const handleApplyWeightedPreset = (preset: WeightedPreset) => {
    setItems(buildItemsFromPreset(preset, langKey))
  }

  const handleApplyFinalPreset = (preset: (typeof FINAL_PRESETS)[number]) => {
    setCurrentGrade(preset.currentGrade)
    setFinalWeight(preset.finalWeight)
    setTargetGrade(preset.targetGrade)
  }

  const handleSendToFinal = () => {
    if (!weightedResult.ok) return
    setCurrentGrade(formatScore(weightedResult.normalizedScore, 2))
    if (weightedResult.weightStatus === 'under' && weightedResult.remainingWeight > 0) {
      setFinalWeight(formatCompactNumber(weightedResult.remainingWeight, 2))
    }
    setMode('final')
  }

  const handleReset = () => {
    if (mode === 'weighted') {
      setItems(buildItemsFromPreset(WEIGHTED_PRESETS[0], langKey))
    } else {
      setCurrentGrade('88')
      setFinalWeight('30')
      setTargetGrade('90')
    }
  }

  const formatWeightedError = (err: GradeValidationError): string => {
    const base = ui.weightedErrors[err.code]
    if (typeof err.itemIndex === 'number') {
      return `${ui.itemPrefix(err.itemIndex)}${base}`
    }
    return base
  }

  const copyText = useMemo(() => {
    if (mode === 'weighted') {
      if (!weightedResult.ok) return ''
      const lines: string[] = [
        ui.copyWeightedTitle,
        `${ui.currentNormalizedLabel}: ${formatScore(weightedResult.normalizedScore, decimals)}% (${weightedResult.letterGrade})`,
        `${ui.totalWeightLabel}: ${formatCompactNumber(weightedResult.totalWeight, 2)}%`,
      ]
      if (weightedResult.weightStatus !== 'exact') {
        lines.push(`${ui.rawEarnedLabel}: ${formatScore(weightedResult.rawWeightedScore, decimals)}%`)
      }
      lines.push('', ui.itemsTitle + ':')
      weightedResult.items.forEach((item, idx) => {
        const label = item.name || ui.itemNamePlaceholder(idx)
        lines.push(
          `- ${label}: ${formatCompactNumber(item.score)}/${formatCompactNumber(item.maxScore)} (${formatScore(item.percentage, 1)}%, ${item.letterGrade}), ${ui.weightHeader}: ${formatCompactNumber(item.weight)}%`
        )
      })
      return lines.join('\n')
    }

    if (!finalResult.ok) return ''
    const statusText =
      finalResult.status === 'impossible'
        ? ui.statusImpossible
        : finalResult.status === 'already_achieved'
          ? ui.statusAlreadySafe
          : ui.statusAchievable
    return [
      ui.copyFinalTitle,
      `${ui.currentGradeLabel}: ${formatScore(finalResult.currentGrade, decimals)}% (${formatCompactNumber(finalResult.currentWeight, 2)}%)`,
      `${ui.finalWeightLabel}: ${formatCompactNumber(finalResult.finalWeight, 2)}%`,
      `${ui.targetGradeLabel}: ${formatScore(finalResult.targetGrade, decimals)}%`,
      `${ui.requiredScoreTitle}: ${formatScore(finalResult.requiredScore, decimals)}% (${statusText})`,
      `${ui.maxPossibleLabel}: ${formatScore(finalResult.maxPossibleGrade, decimals)}%`,
      `${ui.minPossibleLabel}: ${formatScore(finalResult.minPossibleGrade, decimals)}%`,
    ].join('\n')
  }, [mode, weightedResult, finalResult, decimals, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy Notice */}
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{ui.privacyNote}</span>
        </div>

        {/* Top Control Bar */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.modeLabel}
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                <button
                  type="button"
                  onClick={() => setMode('weighted')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                    mode === 'weighted'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  {ui.weightedMode}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('final')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                    mode === 'final'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  {ui.finalMode}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.decimalsLabel}</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                  {[1, 2].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDecimals(d)}
                      className={`px-2 py-1 text-xs font-mono rounded-md transition-colors ${
                        decimals === d
                          ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                          : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                      }`}
                    >
                      .{d}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
              <CopyButton text={copyText} label={ui.copyResult} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5" />
              {ui.examplesLabel}:
            </span>
            {mode === 'weighted'
              ? WEIGHTED_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyWeightedPreset(preset)}
                    className="px-2.5 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {ui.weightedPresetLabels[preset.id]}
                  </button>
                ))
              : FINAL_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyFinalPreset(preset)}
                    className="px-2.5 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {ui.finalPresetLabels[preset.id]}
                  </button>
                ))}
          </div>
        </div>

        {/* Weighted Average Mode */}
        {mode === 'weighted' && (
          <div className="space-y-6">
            {/* Items Input Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.itemsTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {ui.addItem}
                </button>
              </div>

              <div className="hidden md:grid md:grid-cols-12 gap-2 px-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                <div className="md:col-span-4">{ui.itemNameHeader}</div>
                <div className="md:col-span-2">{ui.scoreHeader}</div>
                <div className="md:col-span-2">{ui.maxScoreHeader}</div>
                <div className="md:col-span-2">{ui.weightHeader}</div>
                <div className="md:col-span-1 text-right">{ui.percentHeader}</div>
                <div className="md:col-span-1 text-right" />
              </div>

              <div className="space-y-2.5">
                {items.map((item, idx) => {
                  const s = Number(item.score.trim())
                  const m = Number(item.maxScore.trim())
                  const validPct =
                    item.score.trim() !== '' &&
                    item.maxScore.trim() !== '' &&
                    Number.isFinite(s) &&
                    Number.isFinite(m) &&
                    s >= 0 &&
                    m > 0 &&
                    s <= m + 1e-9
                  const pct = validPct ? (s / m) * 100 : null

                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-12 gap-2 items-center rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-2.5 md:p-2"
                    >
                      <div className="col-span-12 md:col-span-4">
                        <input
                          type="text"
                          value={item.name ?? ''}
                          onChange={e => handleUpdateItem(item.id, { name: e.target.value })}
                          placeholder={ui.itemNamePlaceholder(idx)}
                          className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <label className="md:hidden block text-[11px] text-gray-500 mb-0.5">
                          {ui.scoreHeader}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.score}
                          onChange={e => handleUpdateItem(item.id, { score: e.target.value })}
                          placeholder={ui.scorePlaceholder}
                          className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <label className="md:hidden block text-[11px] text-gray-500 mb-0.5">
                          {ui.maxScoreHeader}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.maxScore}
                          onChange={e => handleUpdateItem(item.id, { maxScore: e.target.value })}
                          placeholder={ui.maxScorePlaceholder}
                          className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-4 md:col-span-2">
                        <label className="md:hidden block text-[11px] text-gray-500 mb-0.5">
                          {ui.weightHeader}
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.weight}
                          onChange={e => handleUpdateItem(item.id, { weight: e.target.value })}
                          placeholder={ui.weightPlaceholder}
                          className="w-full rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="col-span-9 md:col-span-1 text-left md:text-right text-xs font-mono text-gray-600 dark:text-gray-300">
                        {pct !== null ? `${formatScore(pct, 1)}%` : '—'}
                      </div>
                      <div className="col-span-3 md:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={items.length <= 1}
                          title={ui.removeItem}
                          aria-label={ui.removeItem}
                          className="p-1.5 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Validation Errors */}
            {!weightedResult.ok && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{ui.validationTitle}</span>
                </div>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-rose-700 dark:text-rose-300 space-y-1">
                  {('errors' in weightedResult ? weightedResult.errors : []).map((err, i) => (
                    <li key={`${err.code}-${err.itemId ?? i}`}>{formatWeightedError(err)}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Results */}
            {weightedResult.ok && (
              <div className="space-y-4">
                {weightedResult.weightStatus !== 'exact' && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {weightedResult.weightStatus === 'under'
                        ? ui.weightUnderNotice(
                            formatCompactNumber(weightedResult.totalWeight, 2),
                            formatCompactNumber(weightedResult.remainingWeight, 2)
                          )
                        : ui.weightOverNotice(formatCompactNumber(weightedResult.totalWeight, 2))}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-1">
                    <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
                      {ui.currentNormalizedLabel}
                    </div>
                    <div className="text-3xl font-bold font-mono text-blue-900 dark:text-blue-100">
                      {formatScore(weightedResult.normalizedScore, decimals)}%
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.letterGradeLabel}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center justify-center rounded-lg border px-3 py-1 text-2xl font-bold font-mono ${letterBadgeClass(
                          weightedResult.letterGrade
                        )}`}
                      >
                        {weightedResult.letterGrade}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.totalWeightLabel}
                    </div>
                    <div
                      className={`text-2xl font-bold font-mono ${
                        weightedResult.weightStatus === 'exact'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {formatCompactNumber(weightedResult.totalWeight, 2)}%
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {weightedResult.weightStatus === 'exact'
                        ? ui.weightExactNote
                        : weightedResult.weightStatus === 'under'
                          ? `${ui.remainingWeightLabel}: ${formatCompactNumber(weightedResult.remainingWeight, 2)}%`
                          : `+${formatCompactNumber(weightedResult.weightDelta, 2)}%`}
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                    <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                      {ui.rawEarnedLabel}
                    </div>
                    <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatScore(weightedResult.rawWeightedScore, decimals)}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">/ 100</div>
                  </div>
                </div>

                {/* Quick bridge to final exam mode */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSendToFinal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs sm:text-sm font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/70 transition-colors"
                  >
                    <Target className="w-4 h-4" />
                    {ui.sendToFinalBtn}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Breakdown Table */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.breakdownTitle}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.itemNameHeader}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.scoreHeader}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.percentHeader}</th>
                          <th className="py-2 px-3 font-medium text-center">{ui.letterHeader}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.weightHeader}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.normalizedWeightHeader}</th>
                          <th className="py-2 pl-3 font-medium text-right">{ui.contributionHeader}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {weightedResult.items.map((item, idx) => (
                          <tr key={item.id}>
                            <td className="py-2 pr-3 text-gray-900 dark:text-gray-100">
                              {item.name || ui.itemNamePlaceholder(idx)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono">
                              {formatCompactNumber(item.score)} / {formatCompactNumber(item.maxScore)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono">
                              {formatScore(item.percentage, decimals)}%
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span
                                className={`inline-flex rounded border px-1.5 py-0.5 text-xs font-mono font-semibold ${letterBadgeClass(
                                  item.letterGrade
                                )}`}
                              >
                                {item.letterGrade}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono">
                              {formatCompactNumber(item.weight, 2)}%
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                              {formatScore(item.normalizedWeight, 1)}%
                            </td>
                            <td className="py-2 pl-3 text-right font-mono font-medium">
                              {formatScore(item.normalizedContribution, decimals)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Final Grade Calculator (Reverse Mode) */}
        {mode === 'final' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.finalInputsTitle}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.currentGradeLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={currentGrade}
                    onChange={e => setCurrentGrade(e.target.value)}
                    placeholder="88"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-base font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.finalWeightLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={finalWeight}
                    onChange={e => setFinalWeight(e.target.value)}
                    placeholder="30"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-base font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {finalResult.ok && (
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.currentWeightSummary(formatCompactNumber(finalResult.currentWeight, 2))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.targetGradeLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={targetGrade}
                    onChange={e => setTargetGrade(e.target.value)}
                    placeholder="90"
                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-base font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">
                  {ui.targetShortcutsLabel}:
                </span>
                {TARGET_LETTER_SCORES.map(t => (
                  <button
                    key={t.letter}
                    type="button"
                    onClick={() => setTargetGrade(String(t.minPercent))}
                    className={`px-2 py-1 text-xs font-mono rounded-md border transition-colors ${
                      targetGrade.trim() === String(t.minPercent)
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {t.letter} ({t.minPercent}%)
                  </button>
                ))}
              </div>
            </div>

            {!finalResult.ok && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{ui.validationTitle}</span>
                </div>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-rose-700 dark:text-rose-300 space-y-1">
                  {('errors' in finalResult ? finalResult.errors : []).map(code => (
                    <li key={code}>{ui.finalErrors[code]}</li>
                  ))}
                </ul>
              </div>
            )}

            {finalResult.ok && (
              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-5 space-y-3 ${
                    finalResult.status === 'impossible'
                      ? 'border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/40'
                      : finalResult.status === 'already_achieved'
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40'
                        : 'border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-200">
                      {ui.requiredScoreTitle}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        finalResult.status === 'impossible'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/70 dark:text-rose-200'
                          : finalResult.status === 'already_achieved'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-200'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/70 dark:text-blue-200'
                      }`}
                    >
                      {finalResult.status === 'impossible' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {finalResult.status === 'impossible'
                        ? ui.statusImpossible
                        : finalResult.status === 'already_achieved'
                          ? ui.statusAlreadySafe
                          : ui.statusAchievable}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-3">
                    <div
                      className={`text-4xl font-bold font-mono ${
                        finalResult.status === 'impossible'
                          ? 'text-rose-700 dark:text-rose-300'
                          : finalResult.status === 'already_achieved'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-blue-800 dark:text-blue-200'
                      }`}
                    >
                      {formatScore(finalResult.requiredScore, decimals)}%
                    </div>
                    {finalResult.requiredLetter && (
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-sm font-mono font-semibold ${letterBadgeClass(
                          finalResult.requiredLetter
                        )}`}
                      >
                        {finalResult.requiredLetter}
                      </span>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                    {finalResult.status === 'impossible'
                      ? ui.impossibleDesc(formatScore(finalResult.maxPossibleGrade, decimals))
                      : finalResult.status === 'already_achieved'
                        ? ui.alreadySafeDesc(formatScore(finalResult.minPossibleGrade, decimals))
                        : ui.achievableDesc(
                            formatScore(finalResult.requiredScore, decimals),
                            finalResult.requiredLetter ?? percentageToLetter(finalResult.requiredScore)
                          )}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-200/70 dark:border-gray-700/70">
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                      <span className="font-medium">{ui.maxPossibleLabel}: </span>
                      <span className="font-mono font-semibold">
                        {formatScore(finalResult.maxPossibleGrade, decimals)}% ({percentageToLetter(finalResult.maxPossibleGrade)})
                      </span>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                      <span className="font-medium">{ui.minPossibleLabel}: </span>
                      <span className="font-mono font-semibold">
                        {formatScore(finalResult.minPossibleGrade, decimals)}% ({percentageToLetter(finalResult.minPossibleGrade)})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scenarios Table */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.scenariosTitle}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3 font-medium">{ui.scenarioTargetCol}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.scenarioMinCol}</th>
                          <th className="py-2 px-3 font-medium text-right">{ui.scenarioNeedCol}</th>
                          <th className="py-2 pl-3 font-medium text-right">{ui.scenarioStatusCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {scenarios.map(row => (
                          <tr key={row.letter}>
                            <td className="py-2 pr-3">
                              <span
                                className={`inline-flex rounded border px-1.5 py-0.5 text-xs font-mono font-semibold ${letterBadgeClass(
                                  row.letter
                                )}`}
                              >
                                {row.letter}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono">{row.targetPercent}%</td>
                            <td className="py-2 px-3 text-right font-mono font-semibold">
                              {formatScore(row.requiredScore, decimals)}%
                            </td>
                            <td className="py-2 pl-3 text-right text-xs">
                              {row.status === 'impossible' ? (
                                <span className="text-rose-600 dark:text-rose-400 font-medium">
                                  {ui.statusImpossible}
                                </span>
                              ) : row.status === 'already_achieved' ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                  {ui.statusAlreadySafe}
                                </span>
                              ) : (
                                <span className="text-blue-600 dark:text-blue-400 font-medium">
                                  {ui.statusAchievable}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Formula & Scale Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Calculator className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{ui.formulaTitle}</span>
            </div>
            <div className="space-y-1.5 text-xs font-mono text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/60 rounded-lg p-3">
              <div>{ui.formulaWeighted}</div>
              <div>{ui.formulaRaw}</div>
              <div>{ui.formulaFinal}</div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{ui.scaleTitle}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
              {US_GRADE_SCALE.map(band => (
                <div
                  key={band.letter}
                  className="flex items-center justify-between rounded-md border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-2 py-1"
                >
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {band.letter}
                  </span>
                  <span className="font-mono text-gray-500 dark:text-gray-400">
                    {band.minPercent}–{band.maxPercent}%
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">{ui.scaleNote}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
