import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_CHILD_AGE_YEARS,
  MAX_CHILD_HEIGHT_CM,
  MAX_CHILD_HEIGHT_IN,
  MAX_PARENT_HEIGHT_CM,
  MAX_PARENT_HEIGHT_IN,
  MIN_CHILD_AGE_YEARS,
  MIN_CHILD_HEIGHT_CM,
  MIN_CHILD_HEIGHT_IN,
  MIN_PARENT_HEIGHT_CM,
  MIN_PARENT_HEIGHT_IN,
  TARGET_HEIGHT_MARGIN_CM,
  convertHeight,
  formatFeetInches,
  parseAndCalculateChildHeight,
  type ChildGender,
  type ChildHeightErrorCode,
  type ChildPercentileBand,
  type HeightUnit,
} from '../../lib/childHeightPredictor'
import {
  AlertCircle,
  Baby,
  Info,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

interface HeightPreset {
  id: 'standard_boy' | 'standard_girl' | 'tall_boy_10y' | 'imperial_girl_8y'
  gender: ChildGender
  unit: HeightUnit
  fatherHeight: string
  motherHeight: string
  childAgeYears: string
  childHeight: string
}

const PRESETS: readonly HeightPreset[] = [
  {
    id: 'standard_boy',
    gender: 'male',
    unit: 'cm',
    fatherHeight: '175',
    motherHeight: '160',
    childAgeYears: '',
    childHeight: '',
  },
  {
    id: 'standard_girl',
    gender: 'female',
    unit: 'cm',
    fatherHeight: '175',
    motherHeight: '160',
    childAgeYears: '',
    childHeight: '',
  },
  {
    id: 'tall_boy_10y',
    gender: 'male',
    unit: 'cm',
    fatherHeight: '182',
    motherHeight: '168',
    childAgeYears: '10',
    childHeight: '143',
  },
  {
    id: 'imperial_girl_8y',
    gender: 'female',
    unit: 'in',
    fatherHeight: '70',
    motherHeight: '64',
    childAgeYears: '8',
    childHeight: '51',
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_COLORS: Record<ChildPercentileBand, string> = {
  below_p3: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  p3_p25: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  p25_p50: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  p50_p75: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  p75_p97: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/40 dark:text-teal-300 dark:border-teal-800',
  above_p97: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800',
}

function formatPrimary(cm: number, inches: number, unit: HeightUnit): string {
  return unit === 'cm' ? `${cm.toFixed(1)} cm` : `${inches.toFixed(1)} in (${formatFeetInches(inches)})`
}

function formatSecondary(cm: number, inches: number, unit: HeightUnit): string {
  return unit === 'cm'
    ? `${inches.toFixed(1)} in (${formatFeetInches(inches)})`
    : `${cm.toFixed(1)} cm`
}

export default function ChildHeightPredictor() {
  const { language } = useI18n()

  const [gender, setGender] = useState<ChildGender>(DEFAULT_PRESET.gender)
  const [unit, setUnit] = useState<HeightUnit>(DEFAULT_PRESET.unit)
  const [fatherHeight, setFatherHeight] = useState<string>(DEFAULT_PRESET.fatherHeight)
  const [motherHeight, setMotherHeight] = useState<string>(DEFAULT_PRESET.motherHeight)
  const [childAgeYears, setChildAgeYears] = useState<string>(DEFAULT_PRESET.childAgeYears)
  const [childHeight, setChildHeight] = useState<string>(DEFAULT_PRESET.childHeight)

  const result = useMemo(
    () =>
      parseAndCalculateChildHeight({
        gender,
        unit,
        fatherHeight,
        motherHeight,
        childAgeYears,
        childHeight,
      }),
    [gender, unit, fatherHeight, motherHeight, childAgeYears, childHeight]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const errorCode = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle: 'For Reference Only · Not a Medical Evaluation',
        disclaimerBody:
          'Genetics only accounts for part of adult height (roughly 60%–80% of population variation). Balanced nutrition, regular exercise, adequate deep sleep, and overall endocrine health all have a major impact. If growth seems unusually slow or falls below P3, please consult a pediatrician.',
        inputTitle: 'Parents & Child Parameters',
        presetsLabel: 'Quick Presets',
        presetNames: {
          standard_boy: 'Boy (175 / 160 cm)',
          standard_girl: 'Girl (175 / 160 cm)',
          tall_boy_10y: '10y Boy (182 / 168 cm)',
          imperial_girl_8y: '8y Girl (70 / 64 in)',
        } as Record<HeightPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        unitLabel: 'Height Unit',
        unitCm: 'Metric (cm)',
        unitIn: 'Imperial (in)',
        genderLabel: "Child's Sex",
        male: 'Boy',
        female: 'Girl',
        fatherLabel: "Father's Height",
        motherLabel: "Mother's Height",
        optionalSectionTitle: 'Optional: Child Current Age & Height (for Same-Age Comparison & Trajectory Refinement)',
        childAgeLabel: 'Current Age (Years)',
        childAgePlaceholder: 'e.g. 10 (0–18)',
        childHeightLabel: 'Current Height',
        childHeightPlaceholder: unit === 'cm' ? 'e.g. 143' : 'e.g. 56',
        clearOptional: 'Clear Optional Fields',
        parentHint:
          unit === 'cm'
            ? `Valid range: ${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm`
            : `Valid range: ${MIN_PARENT_HEIGHT_IN}–${MAX_PARENT_HEIGHT_IN} in`,
        childAgeHint: `Valid range: ${MIN_CHILD_AGE_YEARS}–${MAX_CHILD_AGE_YEARS} years`,
        childHeightHint:
          unit === 'cm'
            ? `Valid range: ${MIN_CHILD_HEIGHT_CM}–${MAX_CHILD_HEIGHT_CM} cm`
            : `Valid range: ${MIN_CHILD_HEIGHT_IN}–${MAX_CHILD_HEIGHT_IN} in`,
        primaryTitle: 'Mid-Parental Height Prediction (Genetic Target)',
        predictedLabel: 'Predicted Adult Height',
        commonRangeLabel: `Typical Range (±${TARGET_HEIGHT_MARGIN_CM} cm)`,
        midParentalAvgLabel: 'Parents Average',
        formulaLabel:
          gender === 'male'
            ? 'Formula: (Father + Mother + 13 cm) / 2'
            : 'Formula: (Father + Mother − 13 cm) / 2',
        adultRefLabel: 'Adult Reference (18y P3–P97)',
        adultMedianLabel: 'P50 Median',
        khamisTitle: 'Same-Age Comparison & Simplified Khamis-Roche Trajectory',
        khamisEmptyHint:
          'Enter the child’s current age (0–18 years) and optional height above to compare with the same-age reference median and refine the adult height projection using a simplified Khamis-Roche growth-trajectory blend.',
        sameAgeRefTitle: 'Same-Age Reference Median',
        atAgeLabel: (age: number) => `At age ${age} yrs`,
        refMedianLabel: 'Reference Median (P50)',
        refP3P97Label: 'Normal Reference Band (P3–P97)',
        childCurrentLabel: "Child's Current Height",
        diffFromMedianLabel: 'Vs. Peer Median',
        percentOfMedianLabel: '% of Median',
        approxPercentileLabel: 'Approx. Percentile',
        needChildHeightPrompt:
          'Age entered! Add the child’s current height above to calculate the peer difference and trajectory-adjusted adult height.',
        khamisAdjustedLabel: 'Trajectory-Adjusted Estimate (Simplified Khamis-Roche)',
        khamisAdjustedRangeLabel: 'Adjusted Reference Range',
        khamisBlendNote: (w: number) =>
          `Blends ${Math.round((1 - w) * 100)}% genetic target + ${Math.round(w * 100)}% current growth-channel projection (full Khamis-Roche also uses child weight & exact half-year coefficients for ages 4–17.5).`,
        aboveMedian: 'Above median',
        belowMedian: 'Below median',
        onMedian: 'At median',
        bandLabels: {
          below_p3: 'Below P3 (Shorter than peers)',
          p3_p25: 'P3–P25 (Lower-normal)',
          p25_p50: 'P25–P50 (Mid-lower normal)',
          p50_p75: 'P50–P75 (Mid-upper normal)',
          p75_p97: 'P75–P97 (Tall-normal)',
          above_p97: 'Above P97 (Taller than peers)',
        } as Record<ChildPercentileBand, string>,
        factorsTitle: 'Key Factors Beyond Genetics',
        factors: [
          {
            title: 'Balanced Nutrition',
            desc: 'Adequate quality protein, calcium, vitamin D, zinc, and regular balanced meals support bone mineralization during growth spurts.',
          },
          {
            title: 'Deep Sleep',
            desc: 'Growth hormone pulses peak during deep slow-wave sleep, especially at night; consistent early bedtimes matter greatly.',
          },
          {
            title: 'Outdoor Exercise',
            desc: 'Weight-bearing & stretching activities (jumping, basketball, swimming, running) plus sunlight exposure help stimulate bone growth and vitamin D synthesis.',
          },
          {
            title: 'Non-Medical Reference',
            desc: 'Individual puberty timing (early/late bloomers) and bone age strongly affect final height. Use clinical bone-age checks if concerned.',
          },
        ],
        errors: {
          invalid_gender: 'Please choose boy or girl.',
          invalid_unit: 'Unsupported height unit.',
          empty_father_height: "Please enter father's height.",
          invalid_father_height: `Father's height must be a valid number within ${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm.`,
          empty_mother_height: "Please enter mother's height.",
          invalid_mother_height: `Mother's height must be a valid number within ${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm.`,
          invalid_child_age: `Child's age must be a valid number between ${MIN_CHILD_AGE_YEARS} and ${MAX_CHILD_AGE_YEARS} years.`,
          invalid_child_height: `Child's height must be a valid number within ${MIN_CHILD_HEIGHT_CM}–${MAX_CHILD_HEIGHT_CM} cm.`,
          missing_child_age: "Please enter the child's current age together with their current height.",
        } as Record<ChildHeightErrorCode, string>,
        reportTitle: 'Child Height Prediction Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle: '参考目安専用 · 医学的評価ではありません',
        disclaimerBody:
          '遺伝が成人身長に占める割合は一部（集団差のおよそ 60〜80%）に過ぎず、栄養・運動・睡眠・内分泌や健康状態が大きく影響します。成長が極端に遅い場合や P3 未満が続く場合は小児科医へご相談ください。',
        inputTitle: '両親と子供のパラメータ',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          standard_boy: '男の子 (175 / 160 cm)',
          standard_girl: '女の子 (175 / 160 cm)',
          tall_boy_10y: '10歳男子 (182 / 168 cm)',
          imperial_girl_8y: '8歳女子 (70 / 64 in)',
        } as Record<HeightPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        unitLabel: '身長の単位',
        unitCm: 'センチ (cm)',
        unitIn: 'インチ (in)',
        genderLabel: '子供の性別',
        male: '男の子',
        female: '女の子',
        fatherLabel: '父親の身長',
        motherLabel: '母親の身長',
        optionalSectionTitle: '任意入力：現在の年齢と身長（同年齢中央値比較・成長軌道補正）',
        childAgeLabel: '現在の年齢（歳）',
        childAgePlaceholder: '例: 10 (0〜18)',
        childHeightLabel: '現在の身長',
        childHeightPlaceholder: unit === 'cm' ? '例: 143' : '例: 56',
        clearOptional: '任意項目をクリア',
        parentHint:
          unit === 'cm'
            ? `入力範囲: ${MIN_PARENT_HEIGHT_CM}〜${MAX_PARENT_HEIGHT_CM} cm`
            : `入力範囲: ${MIN_PARENT_HEIGHT_IN}〜${MAX_PARENT_HEIGHT_IN} in`,
        childAgeHint: `入力範囲: ${MIN_CHILD_AGE_YEARS}〜${MAX_CHILD_AGE_YEARS} 歳`,
        childHeightHint:
          unit === 'cm'
            ? `入力範囲: ${MIN_CHILD_HEIGHT_CM}〜${MAX_CHILD_HEIGHT_CM} cm`
            : `入力範囲: ${MIN_CHILD_HEIGHT_IN}〜${MAX_CHILD_HEIGHT_IN} in`,
        primaryTitle: '両親身長中間値法（遺伝的ターゲット身長）',
        predictedLabel: '予測成人身長',
        commonRangeLabel: `一般的な予測範囲 (±${TARGET_HEIGHT_MARGIN_CM} cm)`,
        midParentalAvgLabel: '両親の平均身長',
        formulaLabel:
          gender === 'male'
            ? '計算式: (父 + 母 + 13 cm) / 2'
            : '計算式: (父 + 母 − 13 cm) / 2',
        adultRefLabel: '成人参考範囲 (18歳 P3–P97)',
        adultMedianLabel: 'P50 中央値',
        khamisTitle: '同年齢中央値との比較 & 簡易 Khamis-Roche 軌道予測',
        khamisEmptyHint:
          '上で子供の現在の年齢（0〜18歳）と現在の身長（任意）を入力すると、同年齢の参考中央値との比較および成長軌道を反映した簡易 Khamis-Roche 予測を確認できます。',
        sameAgeRefTitle: '同年齢の参考身長目安',
        atAgeLabel: (age: number) => `${age} 歳時点`,
        refMedianLabel: '同年齢中央値 (P50)',
        refP3P97Label: '通常参考帯 (P3–P97)',
        childCurrentLabel: '現在の身長',
        diffFromMedianLabel: '中央値との差',
        percentOfMedianLabel: '中央値比',
        approxPercentileLabel: '概算パーセンタイル',
        needChildHeightPrompt:
          '年齢が入力されました。現在の身長も入力すると、同年齢中央値との差と軌道補正後の予測身長が算出されます。',
        khamisAdjustedLabel: '成長軌道補正後の予測（簡易 Khamis-Roche）',
        khamisAdjustedRangeLabel: '補正後の参考範囲',
        khamisBlendNote: (w: number) =>
          `遺伝予測 ${Math.round((1 - w) * 100)}% ＋ 現在の成長軌道予測 ${Math.round(w * 100)}% を合成しています（厳密な Khamis-Roche 法では 4〜17.5 歳の体重と半年齢別係数も用います）。`,
        aboveMedian: '中央値より高め',
        belowMedian: '中央値より低め',
        onMedian: '中央値付近',
        bandLabels: {
          below_p3: 'P3 未満（小柄な傾向）',
          p3_p25: 'P3–P25（やや小柄〜標準）',
          p25_p50: 'P25–P50（標準やや低め）',
          p50_p75: 'P50–P75（標準やや高め）',
          p75_p97: 'P75–P97（高めの標準）',
          above_p97: 'P97 超（非常に高め）',
        } as Record<ChildPercentileBand, string>,
        factorsTitle: '遺伝以外の重要な影響要因',
        factors: [
          {
            title: '栄養バランス',
            desc: '良質なタンパク質・カルシウム・ビタミンD・亜鉛など十分な栄養が成長期の骨発達を支えます。',
          },
          {
            title: '十分な深い睡眠',
            desc: '成長ホルモンは深いノンレム睡眠中に多く分泌されます。規則正しい就寝リズムが大切です。',
          },
          {
            title: '屋外運動と日光',
            desc: '縄跳び・バスケットボール・水泳などの縦方向の刺激や適度な日光浴が成長をサポートします。',
          },
          {
            title: '非医療的参考目安',
            desc: '思春期の早遅や骨年齢によって最終身長は大きく変わります。気になる場合は骨年齢検査などをご相談ください。',
          },
        ],
        errors: {
          invalid_gender: '性別を選択してください。',
          invalid_unit: '未対応の身長単位です。',
          empty_father_height: '父親の身長を入力してください。',
          invalid_father_height: `父親の身長は ${MIN_PARENT_HEIGHT_CM}〜${MAX_PARENT_HEIGHT_CM} cm の有効な数値で入力してください。`,
          empty_mother_height: '母親の身長を入力してください。',
          invalid_mother_height: `母親の身長は ${MIN_PARENT_HEIGHT_CM}〜${MAX_PARENT_HEIGHT_CM} cm の有効な数値で入力してください。`,
          invalid_child_age: `子供の年齢は ${MIN_CHILD_AGE_YEARS}〜${MAX_CHILD_AGE_YEARS} 歳の有効な数値で入力してください。`,
          invalid_child_height: `子供の身長は ${MIN_CHILD_HEIGHT_CM}〜${MAX_CHILD_HEIGHT_CM} cm の有効な数値で入力してください。`,
          missing_child_age: '現在の身長を比較するには、子供の現在の年齢も入力してください。',
        } as Record<ChildHeightErrorCode, string>,
        reportTitle: '子供身長予測レポート',
      }
    }

    return {
      disclaimerTitle: '仅供参考 · 非医学评估或临床诊断',
      disclaimerBody:
        '遗传因素只占成年身高影响的一部分（人群方差约 60%–80%），后天营养摄入、体育运动、充足深度睡眠以及内分泌健康对最终身高影响很大。若孩子生长发育明显偏慢或长期低于 P3，请及时前往儿科/内分泌科就诊。',
      inputTitle: '父母与孩子参数设置',
      presetsLabel: '快捷预设',
      presetNames: {
        standard_boy: '男孩示例 (175 / 160 cm)',
        standard_girl: '女孩示例 (175 / 160 cm)',
        tall_boy_10y: '10岁男孩 (182 / 168 cm)',
        imperial_girl_8y: '8岁女孩 (70 / 64 in)',
      } as Record<HeightPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      unitLabel: '身高单位',
      unitCm: '厘米 (cm)',
      unitIn: '英寸 (in)',
      genderLabel: '孩子性别',
      male: '男孩',
      female: '女孩',
      fatherLabel: '父亲身高',
      motherLabel: '母亲身高',
      optionalSectionTitle: '可选输入：孩子当前年龄与身高（用于同龄中位数对比及生长轨迹修正）',
      childAgeLabel: '孩子当前年龄（岁）',
      childAgePlaceholder: '如 10（0–18 岁）',
      childHeightLabel: '孩子当前身高',
      childHeightPlaceholder: unit === 'cm' ? '如 143' : '如 56',
      clearOptional: '清空可选项',
      parentHint:
        unit === 'cm'
          ? `有效范围：${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm`
          : `有效范围：${MIN_PARENT_HEIGHT_IN}–${MAX_PARENT_HEIGHT_IN} in`,
      childAgeHint: `有效范围：${MIN_CHILD_AGE_YEARS}–${MAX_CHILD_AGE_YEARS} 岁`,
      childHeightHint:
        unit === 'cm'
          ? `有效范围：${MIN_CHILD_HEIGHT_CM}–${MAX_CHILD_HEIGHT_CM} cm`
          : `有效范围：${MIN_CHILD_HEIGHT_IN}–${MAX_CHILD_HEIGHT_IN} in`,
      primaryTitle: '父母身高中值法预测（遗传靶身高）',
      predictedLabel: '预测成年身高',
      commonRangeLabel: `常见波动区间 (±${TARGET_HEIGHT_MARGIN_CM} cm)`,
      midParentalAvgLabel: '父母平均身高',
      formulaLabel:
        gender === 'male'
          ? '计算公式：(父身高 + 母身高 + 13 cm) / 2'
          : '计算公式：(父身高 + 母身高 − 13 cm) / 2',
      adultRefLabel: '18岁成人参考范围 (P3–P97)',
      adultMedianLabel: 'P50 中位数',
      khamisTitle: '同龄参考对比 & Khamis-Roche 简化轨迹修正',
      khamisEmptyHint:
        '在上方可选填写孩子当前年龄（0–18 岁）与当前身高，即可与同龄儿童参考中位数粗略对比，并按 Khamis-Roche 简化思路结合当前生长轨道修正成年身高预估。',
      sameAgeRefTitle: '同龄身高参考中位数',
      atAgeLabel: (age: number) => `${age} 岁参考`,
      refMedianLabel: '同龄参考中位数 (P50)',
      refP3P97Label: '同龄常见区间 (P3–P97)',
      childCurrentLabel: '孩子当前身高',
      diffFromMedianLabel: '与同龄中位数差值',
      percentOfMedianLabel: '占中位数比例',
      approxPercentileLabel: '粗略百分位区间',
      needChildHeightPrompt:
        '已输入年龄！继续填写孩子当前身高，即可查看与同龄中位数的差值及轨迹修正预测身高。',
      khamisAdjustedLabel: '轨迹修正成年身高（Khamis-Roche 简化思路）',
      khamisAdjustedRangeLabel: '修正后参考区间',
      khamisBlendNote: (w: number) =>
        `按遗传靶身高权重 ${Math.round((1 - w) * 100)}% + 当前生长轨道外推权重 ${Math.round(w * 100)}% 融合（完整 Khamis-Roche 法还会引入 4–17.5 岁儿童体重与分龄回归系数）。`,
      aboveMedian: '高于同龄中位数',
      belowMedian: '低于同龄中位数',
      onMedian: '接近同龄中位数',
      bandLabels: {
        below_p3: '低于 P3（明显偏矮，建议关注）',
        p3_p25: 'P3–P25（中等偏矮）',
        p25_p50: 'P25–P50（中等略偏低）',
        p50_p75: 'P50–P75（中等略偏高）',
        p75_p97: 'P75–P97（中等偏高）',
        above_p97: '高于 P97（明显偏高）',
      } as Record<ChildPercentileBand, string>,
      factorsTitle: '除遗传外影响最终身高的关键因素',
      factors: [
        {
          title: '均衡营养',
          desc: '充足优质蛋白、钙、维生素 D 与锌等微量元素，避免挑食和高糖高脂饮食，为骨骼纵向生长提供原料。',
        },
        {
          title: '充足深睡眠',
          desc: '生长激素呈脉冲式分泌，主要在夜间深睡眠期达到高峰；规律作息、早睡早起尤为关键。',
        },
        {
          title: '纵向运动与日照',
          desc: '跳绳、篮球、摸高、游泳及户外阳光活动有助于刺激骨骺生长板并促进维生素 D 合成。',
        },
        {
          title: '骨龄与发育节奏',
          desc: '青春期启动早晚（早长/晚长）会影响终身高实现度，必要时可通过专业骨龄评估了解剩余生长空间。',
        },
      ],
      errors: {
        invalid_gender: '请选择孩子性别。',
        invalid_unit: '不支持的身高单位。',
        empty_father_height: '请输入父亲身高。',
        invalid_father_height: `父亲身高须为 ${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm 范围内的有效数字。`,
        empty_mother_height: '请输入母亲身高。',
        invalid_mother_height: `母亲身高须为 ${MIN_PARENT_HEIGHT_CM}–${MAX_PARENT_HEIGHT_CM} cm 范围内的有效数字。`,
        invalid_child_age: `孩子年龄须为 ${MIN_CHILD_AGE_YEARS}–${MAX_CHILD_AGE_YEARS} 岁之间的有效数字。`,
        invalid_child_height: `孩子当前身高须为 ${MIN_CHILD_HEIGHT_CM}–${MAX_CHILD_HEIGHT_CM} cm 范围内的有效数字。`,
        missing_child_age: '已输入孩子当前身高时，请同时填写孩子当前年龄以便对照同龄中位数。',
      } as Record<ChildHeightErrorCode, string>,
      reportTitle: '儿童身高预测报告',
    }
  }, [language, unit, gender])

  const handleUnitSwitch = (nextUnit: HeightUnit) => {
    if (nextUnit === unit) return
    const conv = (raw: string) => {
      const trimmed = raw.trim()
      if (!trimmed) return ''
      const num = Number(trimmed)
      if (!Number.isFinite(num)) return raw
      return String(convertHeight(num, unit, nextUnit))
    }
    setFatherHeight(conv(fatherHeight))
    setMotherHeight(conv(motherHeight))
    setChildHeight(conv(childHeight))
    setUnit(nextUnit)
  }

  const applyPreset = (preset: HeightPreset) => {
    setGender(preset.gender)
    setUnit(preset.unit)
    setFatherHeight(preset.fatherHeight)
    setMotherHeight(preset.motherHeight)
    setChildAgeYears(preset.childAgeYears)
    setChildHeight(preset.childHeight)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const reportText = useMemo(() => {
    if (!data) return ''
    const d = data
    const lines = [
      `[${ui.reportTitle}]`,
      `${ui.genderLabel}: ${d.gender === 'male' ? ui.male : ui.female}`,
      `${ui.fatherLabel}: ${d.fatherCm.toFixed(1)} cm (${d.fatherIn.toFixed(1)} in)`,
      `${ui.motherLabel}: ${d.motherCm.toFixed(1)} cm (${d.motherIn.toFixed(1)} in)`,
      `${ui.predictedLabel}: ${d.predictedCm.toFixed(1)} cm (${d.predictedIn.toFixed(1)} in / ${formatFeetInches(d.predictedIn)})`,
      `${ui.commonRangeLabel}: ${d.rangeMinCm.toFixed(1)} – ${d.rangeMaxCm.toFixed(1)} cm (${d.rangeMinIn.toFixed(1)} – ${d.rangeMaxIn.toFixed(1)} in)`,
    ]
    if (d.ageComparison) {
      const ac = d.ageComparison
      lines.push(
        `${ui.atAgeLabel(ac.ageYears)} ${ui.refMedianLabel}: ${ac.referenceCm.p50.toFixed(1)} cm (${ac.referenceIn.p50.toFixed(1)} in)`
      )
      if (
        ac.childHeightCm !== null &&
        ac.childHeightIn !== null &&
        ac.diffFromMedianCm !== null &&
        ac.khamisRocheSimplifiedCm !== null &&
        ac.khamisRocheSimplifiedIn !== null &&
        ac.khamisRocheRangeMinCm !== null &&
        ac.khamisRocheRangeMaxCm !== null
      ) {
        const diffSign = ac.diffFromMedianCm > 0 ? '+' : ''
        lines.push(
          `${ui.childCurrentLabel}: ${ac.childHeightCm.toFixed(1)} cm (${ac.childHeightIn.toFixed(1)} in), ${ui.diffFromMedianLabel}: ${diffSign}${ac.diffFromMedianCm.toFixed(1)} cm`
        )
        lines.push(
          `${ui.khamisAdjustedLabel}: ${ac.khamisRocheSimplifiedCm.toFixed(1)} cm (${ac.khamisRocheSimplifiedIn.toFixed(1)} in), ${ui.khamisAdjustedRangeLabel}: ${ac.khamisRocheRangeMinCm.toFixed(1)} – ${ac.khamisRocheRangeMaxCm.toFixed(1)} cm`
        )
      }
    }
    lines.push(`* ${ui.disclaimerTitle}: ${ui.disclaimerBody}`)
    return lines.join('\n')
  }, [data, ui])

  // Visual bar helper coordinates for adult prediction
  const adultBar = useMemo(() => {
    if (!data) return null
    const d = data
    const scaleMin = Math.min(140, d.rangeMinCm - 6, d.adultReferenceCm.p3 - 5)
    const scaleMax = Math.max(200, d.rangeMaxCm + 6, d.adultReferenceCm.p97 + 5)
    const toPct = (cm: number) =>
      Math.max(0, Math.min(100, ((cm - scaleMin) / (scaleMax - scaleMin)) * 100))
    return {
      scaleMin,
      scaleMax,
      rangeStartPct: toPct(d.rangeMinCm),
      rangeEndPct: toPct(d.rangeMaxCm),
      predictedPct: toPct(d.predictedCm),
      refP3Pct: toPct(d.adultReferenceCm.p3),
      refP50Pct: toPct(d.adultReferenceCm.p50),
      refP97Pct: toPct(d.adultReferenceCm.p97),
      khamisPct:
        d.ageComparison?.khamisRocheSimplifiedCm != null
          ? toPct(d.ageComparison.khamisRocheSimplifiedCm)
          : null,
    }
  }, [data])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Input Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ruler className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
              <CopyButton text={reportText} label={ui.copyReport} />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[p.id]}
              </button>
            ))}
          </div>

          {/* Unit & Gender Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.genderLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      gender === g
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {g === 'male' ? ui.male : ui.female}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['cm', 'in'] as const).map(u => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitSwitch(u)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      unit === u
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {u === 'cm' ? ui.unitCm : ui.unitIn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Father & Mother Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="father-height-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.fatherLabel}
              </label>
              <div className="relative">
                <input
                  id="father-height-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={fatherHeight}
                  onChange={e => setFatherHeight(e.target.value)}
                  className="input w-full pr-12 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {unit}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.parentHint}</p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mother-height-input"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {ui.motherLabel}
              </label>
              <div className="relative">
                <input
                  id="mother-height-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={motherHeight}
                  onChange={e => setMotherHeight(e.target.value)}
                  className="input w-full pr-12 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {unit}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.parentHint}</p>
            </div>
          </div>

          {/* Optional Child Current Age & Height */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <Baby className="w-4 h-4 text-brand-500" />
                <span>{ui.optionalSectionTitle}</span>
              </div>
              {(childAgeYears.trim() !== '' || childHeight.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setChildAgeYears('')
                    setChildHeight('')
                  }}
                  className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline"
                >
                  {ui.clearOptional}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="child-age-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.childAgeLabel}
                </label>
                <input
                  id="child-age-input"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  placeholder={ui.childAgePlaceholder}
                  value={childAgeYears}
                  onChange={e => setChildAgeYears(e.target.value)}
                  className="input w-full font-mono"
                />
                <p className="text-xs text-gray-400">{ui.childAgeHint}</p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="child-height-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.childHeightLabel}
                </label>
                <div className="relative">
                  <input
                    id="child-height-input"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder={ui.childHeightPlaceholder}
                    value={childHeight}
                    onChange={e => setChildHeight(e.target.value)}
                    className="input w-full pr-12 font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                    {unit}
                  </span>
                </div>
                <p className="text-xs text-gray-400">{ui.childHeightHint}</p>
              </div>
            </div>
          </div>

          {/* Error Box */}
          {errorCode && (
            <div className="flex items-center gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors[errorCode]}</span>
            </div>
          )}
        </section>

        {/* Results */}
        {data && (
          <>
            {/* Primary Mid-Parental Height Result */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.primaryTitle}
                </h2>
                <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                  {ui.formulaLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/30 p-4">
                  <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                    {ui.predictedLabel}
                  </div>
                  <div className="mt-1 text-2xl sm:text-3xl font-bold font-mono text-brand-700 dark:text-brand-300">
                    {formatPrimary(data.predictedCm, data.predictedIn, unit)}
                  </div>
                  <div className="mt-1 text-xs font-mono text-brand-600/80 dark:text-brand-400/80">
                    {formatSecondary(data.predictedCm, data.predictedIn, unit)}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/40 p-4">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.commonRangeLabel}
                  </div>
                  <div className="mt-1 text-lg sm:text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {unit === 'cm'
                      ? `${data.rangeMinCm.toFixed(1)} – ${data.rangeMaxCm.toFixed(1)} cm`
                      : `${data.rangeMinIn.toFixed(1)} – ${data.rangeMaxIn.toFixed(1)} in`}
                  </div>
                  <div className="mt-1 text-xs font-mono text-gray-500 dark:text-gray-400">
                    {unit === 'cm'
                      ? `${data.rangeMinIn.toFixed(1)} – ${data.rangeMaxIn.toFixed(1)} in`
                      : `${data.rangeMinCm.toFixed(1)} – ${data.rangeMaxCm.toFixed(1)} cm`}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-800/40 p-4">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.midParentalAvgLabel}
                  </div>
                  <div className="mt-1 text-lg sm:text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {formatPrimary(
                      data.midParentalAverageCm,
                      data.midParentalAverageIn,
                      unit
                    )}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.adultMedianLabel}:{' '}
                    <span className="font-mono">
                      {formatPrimary(
                        data.adultReferenceCm.p50,
                        data.adultReferenceIn.p50,
                        unit
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Visual Range Bar */}
              {adultBar && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.adultRefLabel}:{' '}
                      <span className="font-mono">
                        {unit === 'cm'
                          ? `${data.adultReferenceCm.p3.toFixed(1)} – ${data.adultReferenceCm.p97.toFixed(1)} cm`
                          : `${data.adultReferenceIn.p3.toFixed(1)} – ${data.adultReferenceIn.p97.toFixed(1)} in`}
                      </span>
                    </span>
                    <span className="font-mono">
                      {unit === 'cm'
                        ? `${Math.round(adultBar.scaleMin)}–${Math.round(adultBar.scaleMax)} cm`
                        : `${convertHeight(adultBar.scaleMin, 'cm', 'in')}–${convertHeight(adultBar.scaleMax, 'cm', 'in')} in`}
                    </span>
                  </div>

                  <div className="relative h-8 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    {/* Adult reference P3..P97 */}
                    <div
                      className="absolute top-2 bottom-2 rounded bg-gray-200 dark:bg-gray-700"
                      style={{
                        left: `${adultBar.refP3Pct}%`,
                        width: `${Math.max(2, adultBar.refP97Pct - adultBar.refP3Pct)}%`,
                      }}
                    />
                    {/* Mid-parental ±8.5 cm range */}
                    <div
                      className="absolute top-1.5 bottom-1.5 rounded bg-brand-400/35 dark:bg-brand-500/35 border border-brand-500/60"
                      style={{
                        left: `${adultBar.rangeStartPct}%`,
                        width: `${Math.max(2, adultBar.rangeEndPct - adultBar.rangeStartPct)}%`,
                      }}
                    />
                    {/* Reference P50 line */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-gray-400 dark:bg-gray-500"
                      style={{ left: `${adultBar.refP50Pct}%` }}
                      title={ui.adultMedianLabel}
                    />
                    {/* Predicted mid-parental marker */}
                    <div
                      className="absolute top-0 bottom-0 w-1 bg-brand-600 dark:bg-brand-400"
                      style={{ left: `${adultBar.predictedPct}%` }}
                      title={ui.predictedLabel}
                    />
                    {/* Optional Khamis-Roche simplified marker */}
                    {adultBar.khamisPct !== null && (
                      <div
                        className="absolute top-0 bottom-0 w-1 bg-emerald-600 dark:bg-emerald-400"
                        style={{ left: `${adultBar.khamisPct}%` }}
                        title={ui.khamisAdjustedLabel}
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1.5 rounded bg-brand-600 dark:bg-brand-400 inline-block" />
                      {ui.predictedLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded bg-brand-400/35 border border-brand-500/60 inline-block" />
                      {ui.commonRangeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-1.5 rounded bg-gray-400 dark:bg-gray-500 inline-block" />
                      {ui.adultMedianLabel}
                    </span>
                    {adultBar.khamisPct !== null && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-1.5 rounded bg-emerald-600 dark:bg-emerald-400 inline-block" />
                        {ui.khamisAdjustedLabel}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Optional Child Comparison & Khamis-Roche Simplified */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.khamisTitle}
                </h2>
              </div>

              {!data.ageComparison ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/30 p-4 text-sm text-gray-600 dark:text-gray-400">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0 mt-0.5" />
                  <span>{ui.khamisEmptyHint}</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.sameAgeRefTitle} ({ui.atAgeLabel(data.ageComparison.ageYears)})
                      </div>
                      <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {formatPrimary(
                          data.ageComparison.referenceCm.p50,
                          data.ageComparison.referenceIn.p50,
                          unit
                        )}
                      </div>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.refP3P97Label}:{' '}
                        {unit === 'cm'
                          ? `${data.ageComparison.referenceCm.p3.toFixed(1)}–${data.ageComparison.referenceCm.p97.toFixed(1)} cm`
                          : `${data.ageComparison.referenceIn.p3.toFixed(1)}–${data.ageComparison.referenceIn.p97.toFixed(1)} in`}
                      </div>
                    </div>

                    {data.ageComparison.childHeightCm !== null &&
                    data.ageComparison.childHeightIn !== null &&
                    data.ageComparison.diffFromMedianCm !== null &&
                    data.ageComparison.diffFromMedianIn !== null &&
                    data.ageComparison.percentOfMedian !== null &&
                    data.ageComparison.percentileBand !== null &&
                    data.ageComparison.approxPercentile !== null ? (
                      <>
                        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 space-y-1.5">
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.diffFromMedianLabel}
                          </div>
                          <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                            {unit === 'cm'
                              ? `${data.ageComparison.diffFromMedianCm > 0 ? '+' : ''}${data.ageComparison.diffFromMedianCm.toFixed(1)} cm`
                              : `${data.ageComparison.diffFromMedianIn > 0 ? '+' : ''}${data.ageComparison.diffFromMedianIn.toFixed(1)} in`}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`px-2 py-0.5 rounded-full border font-medium ${BAND_COLORS[data.ageComparison.percentileBand]}`}
                            >
                              {ui.bandLabels[data.ageComparison.percentileBand]}
                            </span>
                            <span className="font-mono text-gray-500 dark:text-gray-400">
                              {ui.percentOfMedianLabel}:{' '}
                              {data.ageComparison.percentOfMedian.toFixed(1)}% · ~P
                              {data.ageComparison.approxPercentile}
                            </span>
                          </div>
                        </div>

                        {data.ageComparison.khamisRocheSimplifiedCm !== null &&
                          data.ageComparison.khamisRocheSimplifiedIn !== null &&
                          data.ageComparison.khamisRocheRangeMinCm !== null &&
                          data.ageComparison.khamisRocheRangeMaxCm !== null &&
                          data.ageComparison.khamisRocheRangeMinIn !== null &&
                          data.ageComparison.khamisRocheRangeMaxIn !== null && (
                            <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                {ui.khamisAdjustedLabel}
                              </div>
                              <div className="mt-1 text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                                {formatPrimary(
                                  data.ageComparison.khamisRocheSimplifiedCm,
                                  data.ageComparison.khamisRocheSimplifiedIn,
                                  unit
                                )}
                              </div>
                              <div className="mt-1 text-xs font-mono text-emerald-700/80 dark:text-emerald-400/80">
                                {ui.khamisAdjustedRangeLabel}:{' '}
                                {unit === 'cm'
                                  ? `${data.ageComparison.khamisRocheRangeMinCm.toFixed(1)}–${data.ageComparison.khamisRocheRangeMaxCm.toFixed(1)} cm`
                                  : `${data.ageComparison.khamisRocheRangeMinIn.toFixed(1)}–${data.ageComparison.khamisRocheRangeMaxIn.toFixed(1)} in`}
                              </div>
                            </div>
                          )}
                      </>
                    ) : (
                      <div className="sm:col-span-2 flex items-center gap-2 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4 text-sm text-gray-600 dark:text-gray-400">
                        <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                        <span>{ui.needChildHeightPrompt}</span>
                      </div>
                    )}
                  </div>

                  {data.ageComparison.khamisRocheSimplifiedCm !== null && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {ui.khamisBlendNote(data.ageComparison.trajectoryWeight)}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Factors Card */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.factorsTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ui.factors.map(item => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30 p-3.5 space-y-1"
                  >
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {item.title}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </ToolPage>
  )
}
