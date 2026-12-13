import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ABO_PHENOTYPES,
  POPULATION_PRIORS,
  RH_PHENOTYPES,
  VALID_ABO_GENOTYPES_BY_PHENOTYPE,
  VALID_RH_GENOTYPES_BY_PHENOTYPE,
  calculateBloodTypeInheritance,
  type AboGenotypeInput,
  type AboPhenotype,
  type BloodTypeErrorCode,
  type CalculationMode,
  type ConsistencyStatus,
  type PopulationModel,
  type RareVariantHint,
  type RhGenotypeInput,
  type RhPhenotype,
} from '../../lib/bloodTypeInheritance'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Dna,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'

interface ParentState {
  abo: AboPhenotype
  aboGenotype: AboGenotypeInput
  rh: RhPhenotype
  rhGenotype: RhGenotypeInput
}

interface PresetItem {
  id: 'a_b_unknown' | 'o_o' | 'ab_o' | 'ao_bo' | 'cis_ab_check' | 'rh_neg_pair'
  mode: CalculationMode
  father: ParentState
  mother: ParentState
  child: { abo: AboPhenotype; rh: RhPhenotype }
  populationModel?: PopulationModel
}

const PRESETS: readonly PresetItem[] = [
  {
    id: 'a_b_unknown',
    mode: 'predict',
    father: { abo: 'A', aboGenotype: 'unknown', rh: '+', rhGenotype: 'unknown' },
    mother: { abo: 'B', aboGenotype: 'unknown', rh: '+', rhGenotype: 'unknown' },
    child: { abo: 'O', rh: '+' },
  },
  {
    id: 'o_o',
    mode: 'predict',
    father: { abo: 'O', aboGenotype: 'OO', rh: '+', rhGenotype: 'unknown' },
    mother: { abo: 'O', aboGenotype: 'OO', rh: '+', rhGenotype: 'unknown' },
    child: { abo: 'O', rh: '+' },
  },
  {
    id: 'ab_o',
    mode: 'predict',
    father: { abo: 'AB', aboGenotype: 'AB', rh: '+', rhGenotype: 'DD' },
    mother: { abo: 'O', aboGenotype: 'OO', rh: '-', rhGenotype: 'dd' },
    child: { abo: 'A', rh: '+' },
  },
  {
    id: 'ao_bo',
    mode: 'predict',
    father: { abo: 'A', aboGenotype: 'AO', rh: '+', rhGenotype: 'Dd' },
    mother: { abo: 'B', aboGenotype: 'BO', rh: '+', rhGenotype: 'Dd' },
    child: { abo: 'AB', rh: '-' },
  },
  {
    id: 'cis_ab_check',
    mode: 'check',
    father: { abo: 'AB', aboGenotype: 'AB', rh: '+', rhGenotype: 'unknown' },
    mother: { abo: 'O', aboGenotype: 'OO', rh: '+', rhGenotype: 'unknown' },
    child: { abo: 'O', rh: '+' },
  },
  {
    id: 'rh_neg_pair',
    mode: 'predict',
    father: { abo: 'A', aboGenotype: 'unknown', rh: '-', rhGenotype: 'dd' },
    mother: { abo: 'O', aboGenotype: 'OO', rh: '-', rhGenotype: 'dd' },
    child: { abo: 'A', rh: '-' },
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const ABO_BAR_COLORS: Record<AboPhenotype, string> = {
  A: 'bg-rose-500',
  B: 'bg-sky-500',
  AB: 'bg-violet-500',
  O: 'bg-emerald-500',
}

const ABO_BADGE_COLORS: Record<AboPhenotype, string> = {
  A: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  B: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  AB: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  O: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
}

function formatPercent(prob: number): string {
  const pct = prob * 100
  if (pct === 0) return '0%'
  if (Math.abs(pct - 100) < 1e-6) return '100%'
  if (pct < 0.01) return '<0.01%'
  if (Math.abs(pct - Math.round(pct * 10) / 10) < 1e-4) {
    return `${pct.toFixed(1)}%`
  }
  return `${pct.toFixed(2)}%`
}

export default function BloodTypeInheritanceCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<CalculationMode>(DEFAULT_PRESET.mode)
  const [populationModel, setPopulationModel] = useState<PopulationModel>('east_asian')
  const [father, setFather] = useState<ParentState>(DEFAULT_PRESET.father)
  const [mother, setMother] = useState<ParentState>(DEFAULT_PRESET.mother)
  const [child, setChild] = useState<{ abo: AboPhenotype; rh: RhPhenotype }>(DEFAULT_PRESET.child)

  const response = useMemo(
    () =>
      calculateBloodTypeInheritance({
        mode,
        populationModel,
        father,
        mother,
        child: mode === 'check' ? child : undefined,
      }),
    [mode, populationModel, father, mother, child]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeLabel: 'Calculation Mode',
        modePredict: 'Predict Child from Parents',
        modeCheck: 'Parents + Child Consistency Check',
        presetsLabel: 'Quick Presets',
        presetNames: {
          a_b_unknown: 'A + B (Unknown Genotype)',
          o_o: 'O + O (100% O)',
          ab_o: 'AB + O (50% A / 50% B)',
          ao_bo: 'AO + BO (All 4 at 25%)',
          cis_ab_check: 'AB + O → O (Check)',
          rh_neg_pair: 'Rh− + Rh− (100% Rh−)',
        },
        resetBtn: 'Reset',
        swapParentsBtn: 'Swap Parents',
        copyReport: 'Copy Report',
        disclaimerTitle: 'Science Reference Only — Not for Paternity or Medical Decisions',
        disclaimerText:
          'Calculated strictly by classic Mendelian ABO & RhD rules. Rare genetic exceptions exist — including Bombay / para-Bombay phenotype (hh), cis-AB allele, weak/DEL RhD variants, chimerism, and de novo gene mutations — as well as blood typing errors. Results are for educational reference ONLY and MUST NOT be used for paternity testing, legal proof, or clinical/transfusion decisions.',
        fatherTitle: 'Father Blood Type',
        motherTitle: 'Mother Blood Type',
        childTitle: 'Child Blood Type (to Check)',
        aboLabel: 'ABO Phenotype',
        aboGenotypeLabel: 'ABO Genotype (Optional)',
        rhLabel: 'Rh Factor',
        rhGenotypeLabel: 'Rh Genotype (Optional)',
        rhPositive: 'Rh+ (Positive)',
        rhNegative: 'Rh− (Negative)',
        unknownGenotype: 'Unknown (Estimate via population prior)',
        abFixedGenotype: 'AB (Unique genotype)',
        oFixedGenotype: 'OO (Unique genotype)',
        rhNegFixedGenotype: 'dd (Unique recessive)',
        populationSectionTitle: 'Unknown-Genotype Assumption',
        populationModels: {
          east_asian: 'East Asian Ref (Iᴬ=0.20, Iᴮ=0.20, i=0.60, d=0.10)',
          global: 'Global / European Ref (Iᴬ=0.21, Iᴮ=0.16, i=0.63, d=0.39)',
          equal: 'Equal Prior (50% Homozygous / 50% Heterozygous)',
        } as Record<PopulationModel, string>,
        populationActiveNote: (aAA: string, aAO: string, bBB: string, bBO: string, rDD: string, rDd: string) =>
          `Applied weights when genotype is unknown: Type A (${aAA} AA / ${aAO} AO), Type B (${bBB} BB / ${bBO} BO), Rh+ (${rDD} DD / ${rDd} Dd).`,
        aboResultsTitle: 'Offspring ABO Blood Type Probabilities',
        rhResultsTitle: 'Offspring Rh Factor Probabilities',
        aboGenotypeTitle: 'Offspring ABO Genotype Breakdown',
        combinedTitle: 'Combined ABO + Rh Blood Type Matrix (8 Types)',
        impossibleTag: 'Standard Mendelian: 0%',
        consistencyTitle: 'Mendelian Consistency Check Result',
        consistencyVerdicts: {
          consistent: 'Consistent with Standard Mendelian Inheritance',
          abo_inconsistent: 'ABO Inconsistent Under Standard Mendelian Rules',
          rh_inconsistent: 'Rh Inconsistent Under Standard Mendelian Rules',
          both_inconsistent: 'Both ABO & Rh Inconsistent Under Standard Mendelian Rules',
        } as Record<ConsistencyStatus, string>,
        consistencySummaryConsistent: (abo: string, rh: string, combined: string) =>
          `This child blood type is genetically possible under standard Mendelian inheritance. Estimated probability under current settings: ABO ${abo}, Rh ${rh}, Combined ${combined}.`,
        consistencySummaryInconsistent:
          'Under classic single-locus Mendelian rules with the selected phenotypes/genotypes, this combination yields 0% probability. However, rare biological variants or typing issues can produce unexpected phenotypes:',
        aboCheckLabel: 'ABO System',
        rhCheckLabel: 'RhD System',
        passLabel: 'Possible',
        failLabel: '0% (Standard)',
        compatibleAboTitle: 'Compatible Parental ABO Genotype Combinations',
        compatibleRhTitle: 'Compatible Parental Rh Genotype Combinations',
        rareHintsTitle: 'Possible Rare Genetic Exceptions & Notes',
        rareHints: {
          cis_ab:
            'cis-AB variant: A rare allele encoding both A and B glycosyltransferase activity on one chromosome — a cis-AB/O × O/O couple can have AB or O children.',
          bombay_phenotype:
            'Bombay / para-Bombay phenotype (hh): Lacking H antigen causes A or B alleles to test serologically as Type O, which can reappear as A/B/AB in children inheriting H from the other parent.',
          rh_weak_del_variant:
            'Weak D / Partial D / DEL variant: Serologically typed Rh− parents may carry low-expression RHD variants capable of transmitting an Rh+ phenotype.',
          general_mutation_or_typing:
            'Other causes: De novo gene mutation, blood group chimerism, bone marrow transplant, or serological typing discrepancies. Always consult a qualified clinical lab; do not infer parentage.',
        } as Record<RareVariantHint, string>,
        referenceTitle: 'ABO & Rh Mendelian Genetics Reference',
        referenceItems: [
          'ABO alleles: Iᴬ and Iᴮ are codominant; both are dominant over recessive i (O). Type A may be AA or AO; Type B may be BB or BO; Type AB is AB; Type O is OO.',
          'RhD alleles: D (Rh+) is dominant over d (Rh−). Rh+ may be DD or Dd; Rh− is always homozygous dd.',
          'Independent assortment: ABO (chromosome 9) and RhD (chromosome 1) inherit independently.',
        ],
        reportHeader: 'DevToolBox Blood Type Inheritance Report',
        reportParents: 'Parents',
        reportFather: 'Father',
        reportMother: 'Mother',
        reportChild: 'Child Checked',
        reportUnknown: 'unknown',
        reportAboDist: 'Offspring ABO Distribution',
        reportRhDist: 'Offspring Rh Distribution',
        reportDisclaimer:
          'Disclaimer: Rare variants (e.g. Bombay phenotype, cis-AB) & gene mutations exist. For science reference only; NEVER use for paternity testing or medical decisions.',
        errors: {
          INVALID_MODE: 'Invalid calculation mode.',
          INVALID_POPULATION_MODEL: 'Invalid population frequency model.',
          MISSING_PARENT_INPUT: 'Missing parent blood type input.',
          INVALID_ABO_TYPE: 'Invalid parent ABO blood type.',
          INVALID_ABO_GENOTYPE: 'Invalid parent ABO genotype.',
          MISMATCHED_ABO_GENOTYPE: 'Selected ABO genotype does not match the ABO phenotype.',
          INVALID_RH_TYPE: 'Invalid parent Rh type.',
          INVALID_RH_GENOTYPE: 'Invalid parent Rh genotype.',
          MISMATCHED_RH_GENOTYPE: 'Selected Rh genotype does not match the Rh phenotype.',
          MISSING_CHILD_INPUT: 'Please select the child blood type for consistency checking.',
          INVALID_CHILD_ABO_TYPE: 'Invalid child ABO blood type.',
          INVALID_CHILD_RH_TYPE: 'Invalid child Rh type.',
        } as Record<BloodTypeErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        modeLabel: '計算モード',
        modePredict: '両親から子の血液型を予測',
        modeCheck: '両親＋子の整合性チェック',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          a_b_unknown: 'A + B（遺伝子型不明）',
          o_o: 'O + O（100% O型）',
          ab_o: 'AB + O（A/B 各 50%）',
          ao_bo: 'AO + BO（4型各 25%）',
          cis_ab_check: 'AB + O → O（整合チェック）',
          rh_neg_pair: 'Rh− + Rh−（100% Rh−）',
        },
        resetBtn: 'リセット',
        swapParentsBtn: '父母を入替',
        copyReport: 'レポートをコピー',
        disclaimerTitle: '科学参考用・親子鑑定や医療判断には使用不可',
        disclaimerText:
          '本ツールは古典的なメンデル遺伝法則（ABO式・RhD式）に基づいて計算しています。実際にはボンベイ型（hh）・cis-AB型・Weak D/DEL変異・キメラ・突然変異などの希少変異や検査誤差が存在します。結果は科学学習・参考専用であり、親子鑑定、法的証明、臨床医療・輸血判断には絶対に使用しないでください。',
        fatherTitle: '父親の血液型',
        motherTitle: '母親の血液型',
        childTitle: 'チェック対象の子どもの血液型',
        aboLabel: 'ABO 表現型',
        aboGenotypeLabel: 'ABO 遺伝子型（任意）',
        rhLabel: 'Rh 因子',
        rhGenotypeLabel: 'Rh 遺伝子型（任意）',
        rhPositive: 'Rh+（陽性）',
        rhNegative: 'Rh−（陰性）',
        unknownGenotype: '不明（集団頻度から推定）',
        abFixedGenotype: 'AB（遺伝子型一意）',
        oFixedGenotype: 'OO（劣性ホモ一意）',
        rhNegFixedGenotype: 'dd（劣性ホモ一意）',
        populationSectionTitle: '遺伝子型不明時の集団頻度モデル',
        populationModels: {
          east_asian: '東アジア参考頻度 (Iᴬ=0.20, Iᴮ=0.20, i=0.60, d=0.10)',
          global: '欧米・世界平均参考 (Iᴬ=0.21, Iᴮ=0.16, i=0.63, d=0.39)',
          equal: '等確率仮定 (ホモ 50% / ヘテロ 50%)',
        } as Record<PopulationModel, string>,
        populationActiveNote: (aAA: string, aAO: string, bBB: string, bBO: string, rDD: string, rDd: string) =>
          `不明時の重み付け：A型 (${aAA} AA / ${aAO} AO)、B型 (${bBB} BB / ${bBO} BO)、Rh+ (${rDD} DD / ${rDd} Dd)。`,
        aboResultsTitle: '子どもの ABO 血液型確率分布',
        rhResultsTitle: '子どもの Rh 因子確率',
        aboGenotypeTitle: '子どもの ABO 遺伝子型内訳',
        combinedTitle: 'ABO＋Rh 8通り血液型確率',
        impossibleTag: '通常メンデル: 0%',
        consistencyTitle: 'メンデル遺伝 整合性チェック結果',
        consistencyVerdicts: {
          consistent: '標準的なメンデル遺伝法則と整合しています',
          abo_inconsistent: '標準ABOメンデル遺伝法則と不整合です',
          rh_inconsistent: '標準RhDメンデル遺伝法則と不整合です',
          both_inconsistent: '標準ABO・RhDの双方と不整合です',
        } as Record<ConsistencyStatus, string>,
        consistencySummaryConsistent: (abo: string, rh: string, combined: string) =>
          `標準的なメンデル遺伝法則上、この組み合わせは出現可能です。現在の設定での推定確率：ABO ${abo}、Rh ${rh}、複合 ${combined}。`,
        consistencySummaryInconsistent:
          '選択された表現型・遺伝子型と標準的なメンデル遺伝法則の下では確率 0% となります。ただし、以下のような希少な遺伝的変異や検査要因が知られています：',
        aboCheckLabel: 'ABO式',
        rhCheckLabel: 'RhD式',
        passLabel: '出現可能',
        failLabel: '0% (通常)',
        compatibleAboTitle: 'この子が生まれ得る両親の ABO 遺伝子型ペア',
        compatibleRhTitle: 'この子が生まれ得る両親の Rh 遺伝子型ペア',
        rareHintsTitle: '希少変異・例外要因に関する補足',
        rareHints: {
          cis_ab:
            'cis-AB 変異：1本の染色体上に A と B 両方の活性を持つ特殊な対立遺伝子です。cis-AB/O × O/O の場合、AB型やO型の子が生まれることがあります。',
          bombay_phenotype:
            'ボンベイ型 / パラボンベイ型（hh）：H抗原欠損により遺伝的にA・B対立遺伝子を持っていても表現型がO型と判定され、子にA/B/AB型が現れることがあります。',
          rh_weak_del_variant:
            'Weak D / Partial D / DEL 変異：通常の血清学的検査で Rh− と判定されても微弱な D 抗原変異を保因し、Rh+ の子に伝わる場合があります。',
          general_mutation_or_typing:
            'その他：新生突然変異、血液キメラ、骨髄移植歴、または血液型検査の誤判定。医療・検査機関での確認が必要であり、親子関係の推定には使えません。',
        } as Record<RareVariantHint, string>,
        referenceTitle: 'ABO・Rh メンデル遺伝の解説',
        referenceItems: [
          'ABO 対立遺伝子：Iᴬ と Iᴮ は共優性で、どちらも劣性の i (O) に対して優性です。A型は AA または AO、B型は BB または BO、AB型は AB、O型は OO です。',
          'RhD 対立遺伝子：D (Rh+) は d (Rh−) に対して優性です。Rh+ は DD または Dd、Rh− は必ず dd です。',
          '独立の法則：ABO（9番染色体）と RhD（1番染色体）は互いに独立して遺伝します。',
        ],
        reportHeader: 'DevToolBox 血液型遺伝計算レポート',
        reportParents: '両親',
        reportFather: '父',
        reportMother: '母',
        reportChild: '確認対象の子',
        reportUnknown: '不明',
        reportAboDist: '子の ABO 確率分布',
        reportRhDist: '子の Rh 確率分布',
        reportDisclaimer:
          '注：ボンベイ型・cis-AB等の希少変異や遺伝子変異が存在します。科学参考用であり、親子鑑定や医療判断には絶対に使用できません。',
        errors: {
          INVALID_MODE: '無効な計算モードです。',
          INVALID_POPULATION_MODEL: '無効な集団頻度モデルです。',
          MISSING_PARENT_INPUT: '両親の血液型入力が不足しています。',
          INVALID_ABO_TYPE: '親の ABO 血液型が無効です。',
          INVALID_ABO_GENOTYPE: '親の ABO 遺伝子型が無効です。',
          MISMATCHED_ABO_GENOTYPE: '選択された ABO 遺伝子型が表現型と一致しません。',
          INVALID_RH_TYPE: '親の Rh 型が無効です。',
          INVALID_RH_GENOTYPE: '親の Rh 遺伝子型が無効です。',
          MISMATCHED_RH_GENOTYPE: '選択された Rh 遺伝子型が表現型と一致しません。',
          MISSING_CHILD_INPUT: '整合性チェック用の子どもの血液型を選択してください。',
          INVALID_CHILD_ABO_TYPE: '子どもの ABO 血液型が無効です。',
          INVALID_CHILD_RH_TYPE: '子どもの Rh 型が無効です。',
        } as Record<BloodTypeErrorCode, string>,
      }
    }

    // zh-CN
    return {
      modeLabel: '计算模式',
      modePredict: '由父母推子女',
      modeCheck: '父母 + 子女一致性检查',
      presetsLabel: '快捷预设',
      presetNames: {
        a_b_unknown: 'A + B（基因型未知）',
        o_o: 'O + O（100% O型）',
        ab_o: 'AB + O（A/B 各 50%）',
        ao_bo: 'AO + BO（四血型各 25%）',
        cis_ab_check: 'AB + O → O（一致性检查）',
        rh_neg_pair: 'Rh− + Rh−（100% 阴性）',
      },
      resetBtn: '重置',
      swapParentsBtn: '互换父母',
      copyReport: '复制报告',
      disclaimerTitle: '科普参考声明：严禁用于亲子鉴定或医学判断',
      disclaimerText:
        '本工具仅按经典孟德尔遗传规律推算 ABO 与 RhD 血型概率。现实中存在孟买型 / 类孟买型（hh）、cis-AB（顺式 AB）、弱 D / DEL 变异、嵌合体及新发基因突变等罕见例外，亦可能存在血型检测误差。结果仅供遗传学科普参考，绝对不能用于亲子鉴定、法律举证或临床输血/医疗诊断！',
      fatherTitle: '父亲血型',
      motherTitle: '母亲血型',
      childTitle: '待核查的子女血型',
      aboLabel: 'ABO 表现型',
      aboGenotypeLabel: 'ABO 基因型（可选）',
      rhLabel: 'Rh 血型',
      rhGenotypeLabel: 'Rh 基因型（可选）',
      rhPositive: 'Rh+（阳性）',
      rhNegative: 'Rh−（阴性）',
      unknownGenotype: '未知（按人群基因频率估算）',
      abFixedGenotype: 'AB（基因型唯一）',
      oFixedGenotype: 'OO（隐性纯合唯一）',
      rhNegFixedGenotype: 'dd（隐性纯合唯一）',
      populationSectionTitle: '未知基因型估算假设',
      populationModels: {
        east_asian: '中国/东亚人群参考频率 (Iᴬ=0.20, Iᴮ=0.20, i=0.60, d=0.10)',
        global: '欧美/全球平均参考频率 (Iᴬ=0.21, Iᴮ=0.16, i=0.63, d=0.39)',
        equal: '等概率假设 (纯合 50% / 杂合 50%)',
      } as Record<PopulationModel, string>,
      populationActiveNote: (aAA: string, aAO: string, bBB: string, bBO: string, rDD: string, rDd: string) =>
        `当前未知基因型权重假设：A 型（AA ${aAA} / AO ${aAO}）、B 型（BB ${bBB} / BO ${bBO}）、Rh+（DD ${rDD} / Dd ${rDd}）。`,
      aboResultsTitle: '子女 ABO 血型概率分布',
      rhResultsTitle: '子女 Rh 血型概率',
      aboGenotypeTitle: '子女 ABO 基因型细分',
      combinedTitle: 'ABO + Rh 8 种完整血型概率',
      impossibleTag: '常规孟德尔: 0%',
      consistencyTitle: '孟德尔遗传一致性检查结果',
      consistencyVerdicts: {
        consistent: '符合经典孟德尔血型遗传规律',
        abo_inconsistent: 'ABO 血型不符合经典孟德尔遗传规律',
        rh_inconsistent: 'Rh 血型不符合经典孟德尔遗传规律',
        both_inconsistent: 'ABO 与 Rh 均不符合经典孟德尔遗传规律',
      } as Record<ConsistencyStatus, string>,
      consistencySummaryConsistent: (abo: string, rh: string, combined: string) =>
        `按经典孟德尔遗传规律，父母有可能生出该血型的子女。当前假设下理论概率：ABO ${abo}，Rh ${rh}，组合 ${combined}。`,
      consistencySummaryInconsistent:
        '在所选表现型/基因型与经典单基因孟德尔规律下，该子女血型理论概率为 0%。但实际生物学中仍存在多种罕见变异或检测因素：',
      aboCheckLabel: 'ABO 系统',
      rhCheckLabel: 'RhD 系统',
      passLabel: '可能',
      failLabel: '0% (常规)',
      compatibleAboTitle: '可生出该子女的父母 ABO 基因型组合',
      compatibleRhTitle: '可生出该子女的父母 Rh 基因型组合',
      rareHintsTitle: '罕见变异与非经典遗传说明',
      rareHints: {
        cis_ab:
          'cis-AB（顺式 AB 变异）：A 与 B 酶活性编码在同一条染色体上；当父母一方为 cis-AB/O、另一方为 O/O 时，子女可能直接出现 AB 型或 O 型。',
        bombay_phenotype:
          '孟买型 / 类孟买型（hh）：缺乏 H 抗原前体，即便携带 A 或 B 基因，常规血清学也会表现为 O 型；若配偶提供正常 H 基因，子女即可重新表现出 A/B/AB 型。',
        rh_weak_del_variant:
          '弱 D / 部分 D / DEL 变异：常规血清学测得 Rh 阴性的个体，实际上可能携带极低表达的 RHD 变异等位基因，使后代检测为 Rh 阳性。',
        general_mutation_or_typing:
          '其他可能：新发基因突变、造血嵌合体、骨髓移植史或血型血清学分型误差。请以正规医疗机构复检为准，切勿据此推断血缘关系。',
      } as Record<RareVariantHint, string>,
      referenceTitle: 'ABO 与 Rh 孟德尔遗传原理速查',
      referenceItems: [
        'ABO 基因座（第 9 号染色体）：Iᴬ 与 Iᴮ 为共显性，均对隐性基因 i (O) 为显性；A 型基因型可为 AA 或 AO，B 型可为 BB 或 BO，AB 型为 AB，O 型为 OO。',
        'RhD 基因座（第 1 号染色体）：显性基因 D 决定 Rh+（基因型 DD 或 Dd），隐性纯合 dd 为 Rh−。',
        '自由组合定律：ABO 与 RhD 位于不同染色体，彼此独立遗传，组合概率为两系统概率之积。',
      ],
      reportHeader: 'DevToolBox 血型遗传计算报告',
      reportParents: '父母输入',
      reportFather: '父亲',
      reportMother: '母亲',
      reportChild: '核查子女',
      reportUnknown: '未知',
      reportAboDist: '子女 ABO 概率分布',
      reportRhDist: '子女 Rh 概率分布',
      reportDisclaimer:
        '声明：存在孟买型、cis-AB 等罕见变异与基因突变，本工具仅供科普参考，严禁用于亲子鉴定或医学判断。',
      errors: {
        INVALID_MODE: '计算模式无效。',
        INVALID_POPULATION_MODEL: '群体频率假设模型无效。',
        MISSING_PARENT_INPUT: '缺少父母血型输入。',
        INVALID_ABO_TYPE: '父母 ABO 血型无效。',
        INVALID_ABO_GENOTYPE: '父母 ABO 基因型无效。',
        MISMATCHED_ABO_GENOTYPE: '所选 ABO 基因型与表现型不匹配。',
        INVALID_RH_TYPE: '父母 Rh 血型无效。',
        INVALID_RH_GENOTYPE: '父母 Rh 基因型无效。',
        MISMATCHED_RH_GENOTYPE: '所选 Rh 基因型与表现型不匹配。',
        MISSING_CHILD_INPUT: '请选择待核查的子女血型。',
        INVALID_CHILD_ABO_TYPE: '子女 ABO 血型无效。',
        INVALID_CHILD_RH_TYPE: '子女 Rh 血型无效。',
      } as Record<BloodTypeErrorCode, string>,
    }
  }, [language])

  const handleParentAboChange = (which: 'father' | 'mother', nextAbo: AboPhenotype) => {
    const updater = (prev: ParentState): ParentState => {
      let nextGeno: AboGenotypeInput = 'unknown'
      if (nextAbo === 'AB') nextGeno = 'AB'
      else if (nextAbo === 'O') nextGeno = 'OO'
      return { ...prev, abo: nextAbo, aboGenotype: nextGeno }
    }
    if (which === 'father') setFather(updater)
    else setMother(updater)
  }

  const handleParentRhChange = (which: 'father' | 'mother', nextRh: RhPhenotype) => {
    const updater = (prev: ParentState): ParentState => {
      const nextGeno: RhGenotypeInput = nextRh === '-' ? 'dd' : 'unknown'
      return { ...prev, rh: nextRh, rhGenotype: nextGeno }
    }
    if (which === 'father') setFather(updater)
    else setMother(updater)
  }

  const handleSwapParents = () => {
    setFather(mother)
    setMother(father)
  }

  const applyPreset = (preset: PresetItem) => {
    setMode(preset.mode)
    setFather(preset.father)
    setMother(preset.mother)
    setChild(preset.child)
    if (preset.populationModel) {
      setPopulationModel(preset.populationModel)
    }
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
    setPopulationModel('east_asian')
  }

  const prior = POPULATION_PRIORS[populationModel]
  const calcData = 'data' in response ? response.data : null
  const calcError = 'error' in response ? response.error : null

  const copyText = useMemo(() => {
    if (!calcData) return ''
    const d = calcData
    const fmtParent = (p: ParentState) =>
      `${p.abo}${p.rh} (${p.aboGenotype === 'unknown' ? ui.reportUnknown : p.aboGenotype}, ${p.rhGenotype === 'unknown' ? ui.reportUnknown : p.rhGenotype})`
    const lines: string[] = [
      ui.reportHeader,
      `${ui.reportParents}: ${ui.reportFather} ${fmtParent(father)} | ${ui.reportMother} ${fmtParent(mother)}`,
    ]
    if (d.consistency) {
      lines.push(
        `${ui.reportChild}: ${d.consistency.child.abo}${d.consistency.child.rh} -> ${ui.consistencyVerdicts[d.consistency.status]} (${formatPercent(d.consistency.combinedProbability)})`
      )
    }
    lines.push(
      `${ui.reportAboDist}: ` +
        ABO_PHENOTYPES.map((p) => `${p} ${formatPercent(d.aboProbabilities[p])}`).join(' | ')
    )
    lines.push(
      `${ui.reportRhDist}: Rh+ ${formatPercent(d.rhPositiveProbability)} | Rh- ${formatPercent(d.rhNegativeProbability)}`
    )
    lines.push(ui.reportDisclaimer)
    return lines.join('\n')
  }, [calcData, father, mother, ui])

  const renderParentCard = (which: 'father' | 'mother', title: string, state: ParentState) => {
    const setParent = which === 'father' ? setFather : setMother
    const validAboGeno = VALID_ABO_GENOTYPES_BY_PHENOTYPE[state.abo]
    const validRhGeno = VALID_RH_GENOTYPES_BY_PHENOTYPE[state.rh]
    const canPickAboGeno = state.abo === 'A' || state.abo === 'B'
    const canPickRhGeno = state.rh === '+'

    return (
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-rose-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ABO_BADGE_COLORS[state.abo]}`}
          >
            {state.abo}
            {state.rh}
          </span>
        </div>

        {/* ABO Phenotype */}
        <div className="space-y-1.5">
          <label className="label">{ui.aboLabel}</label>
          <div className="grid grid-cols-4 gap-2">
            {ABO_PHENOTYPES.map((abo) => {
              const active = state.abo === abo
              return (
                <button
                  key={abo}
                  type="button"
                  onClick={() => handleParentAboChange(which, abo)}
                  className={`py-2 rounded-lg text-sm font-semibold border transition-colors ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {abo}
                </button>
              )
            })}
          </div>
        </div>

        {/* Optional ABO Genotype */}
        <div className="space-y-1.5">
          <label className="label">{ui.aboGenotypeLabel}</label>
          {canPickAboGeno ? (
            <select
              value={state.aboGenotype}
              onChange={(e) =>
                setParent((prev) => ({
                  ...prev,
                  aboGenotype: e.target.value as AboGenotypeInput,
                }))
              }
              className="select-field w-full"
            >
              <option value="unknown">{ui.unknownGenotype}</option>
              {validAboGeno.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 text-sm text-gray-500 dark:text-gray-400 font-mono">
              {state.abo === 'AB' ? ui.abFixedGenotype : ui.oFixedGenotype}
            </div>
          )}
        </div>

        {/* Rh Phenotype */}
        <div className="space-y-1.5">
          <label className="label">{ui.rhLabel}</label>
          <div className="grid grid-cols-2 gap-2">
            {RH_PHENOTYPES.map((rh) => {
              const active = state.rh === rh
              return (
                <button
                  key={rh}
                  type="button"
                  onClick={() => handleParentRhChange(which, rh)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {rh === '+' ? ui.rhPositive : ui.rhNegative}
                </button>
              )
            })}
          </div>
        </div>

        {/* Optional Rh Genotype */}
        <div className="space-y-1.5">
          <label className="label">{ui.rhGenotypeLabel}</label>
          {canPickRhGeno ? (
            <select
              value={state.rhGenotype}
              onChange={(e) =>
                setParent((prev) => ({
                  ...prev,
                  rhGenotype: e.target.value as RhGenotypeInput,
                }))
              }
              className="select-field w-full"
            >
              <option value="unknown">{ui.unknownGenotype}</option>
              {validRhGeno.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 text-sm text-gray-500 dark:text-gray-400 font-mono">
              {ui.rhNegFixedGenotype}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Mode + Presets + Actions Bar */}
        <div className="card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.modeLabel}:
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-900">
                <button
                  type="button"
                  onClick={() => setMode('predict')}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                    mode === 'predict'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.modePredict}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('check')}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${
                    mode === 'check'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.modeCheck}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSwapParents}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{ui.swapParentsBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <CopyButton text={copyText} label={ui.copyReport} />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/40 dark:hover:text-brand-300 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Science & Non-Paternity Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="leading-relaxed opacity-90">{ui.disclaimerText}</p>
          </div>
        </div>

        {/* Parent Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderParentCard('father', ui.fatherTitle, father)}
          {renderParentCard('mother', ui.motherTitle, mother)}
        </div>

        {/* Child Input Card (only in consistency check mode) */}
        {mode === 'check' && (
          <div className="card p-5 space-y-4 border-brand-200 dark:border-brand-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dna className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.childTitle}
                </h2>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ABO_BADGE_COLORS[child.abo]}`}
              >
                {child.abo}
                {child.rh}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="label">{ui.aboLabel}</label>
                <div className="grid grid-cols-4 gap-2">
                  {ABO_PHENOTYPES.map((abo) => (
                    <button
                      key={abo}
                      type="button"
                      onClick={() => setChild((prev) => ({ ...prev, abo }))}
                      className={`py-2 rounded-lg text-sm font-semibold border transition-colors ${
                        child.abo === abo
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {abo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="label">{ui.rhLabel}</label>
                <div className="grid grid-cols-2 gap-2">
                  {RH_PHENOTYPES.map((rh) => (
                    <button
                      key={rh}
                      type="button"
                      onClick={() => setChild((prev) => ({ ...prev, rh }))}
                      className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                        child.rh === rh
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {rh === '+' ? ui.rhPositive : ui.rhNegative}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Population Assumption Selector (active whenever any genotype is unknown) */}
        {calcData && calcData.usedPopulationAssumption && (
          <div className="card p-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                <span>{ui.populationSectionTitle}</span>
              </div>
              <select
                value={populationModel}
                onChange={(e) => setPopulationModel(e.target.value as PopulationModel)}
                className="select-field text-xs sm:text-sm"
              >
                {(['east_asian', 'global', 'equal'] as const).map((m) => (
                  <option key={m} value={m}>
                    {ui.populationModels[m]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.populationActiveNote(
                formatPercent(prior.aWeights.AA),
                formatPercent(prior.aWeights.AO),
                formatPercent(prior.bWeights.BB),
                formatPercent(prior.bWeights.BO),
                formatPercent(prior.rhPosWeights.DD),
                formatPercent(prior.rhPosWeights.Dd)
              )}
            </p>
          </div>
        )}

        {/* Error Display */}
        {calcError && (
          <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 flex items-center gap-3 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div className="text-sm">
              <span className="font-mono text-xs mr-2 px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/60">
                {calcError}
              </span>
              <span>{ui.errors[calcError]}</span>
            </div>
          </div>
        )}

        {/* Results */}
        {calcData && (
          <div className="space-y-6">
            {/* Consistency Check Verdict Card */}
            {calcData.consistency && (
              <div
                className={`rounded-xl border p-5 space-y-4 ${
                  calcData.consistency.isConsistent
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {calcData.consistency.isConsistent ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        {ui.consistencyTitle}
                      </div>
                      <h3
                        className={`text-lg font-bold ${
                          calcData.consistency.isConsistent
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        {ui.consistencyVerdicts[calcData.consistency.status]}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        calcData.consistency.aboPossible
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/50 dark:text-rose-300 dark:border-rose-800'
                      }`}
                    >
                      {ui.aboCheckLabel}:{' '}
                      {calcData.consistency.aboPossible ? ui.passLabel : ui.failLabel}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        calcData.consistency.rhPossible
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/50 dark:text-rose-300 dark:border-rose-800'
                      }`}
                    >
                      {ui.rhCheckLabel}:{' '}
                      {calcData.consistency.rhPossible ? ui.passLabel : ui.failLabel}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                  {calcData.consistency.isConsistent
                    ? ui.consistencySummaryConsistent(
                        formatPercent(calcData.consistency.aboProbability),
                        formatPercent(calcData.consistency.rhProbability),
                        formatPercent(calcData.consistency.combinedProbability)
                      )
                    : ui.consistencySummaryInconsistent}
                </p>

                {calcData.consistency.compatibleAboPairs.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.compatibleAboTitle}:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {calcData.consistency.compatibleAboPairs.map((pair) => (
                        <span
                          key={`${pair.fatherGenotype}-${pair.motherGenotype}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-white/80 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700"
                        >
                          {pair.fatherGenotype} × {pair.motherGenotype} →{' '}
                          {calcData.consistency!.child.abo} (
                          {formatPercent(pair.childProbability)})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {calcData.consistency.compatibleRhPairs.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.compatibleRhTitle}:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {calcData.consistency.compatibleRhPairs.map((pair) => (
                        <span
                          key={`${pair.fatherGenotype}-${pair.motherGenotype}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-white/80 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-700"
                        >
                          {pair.fatherGenotype} × {pair.motherGenotype} → Rh
                          {calcData.consistency!.child.rh} (
                          {formatPercent(pair.childProbability)})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {calcData.consistency.rareVariantHints.length > 0 && (
                  <div className="rounded-lg bg-white/80 dark:bg-gray-900/70 border border-rose-200/80 dark:border-rose-800/60 p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      {ui.rareHintsTitle}
                    </div>
                    <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-4">
                      {calcData.consistency.rareVariantHints.map((hint) => (
                        <li key={hint} className="leading-relaxed">
                          {ui.rareHints[hint]}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Probability Bar Charts: ABO + Rh */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* ABO Bar Chart */}
              <div className="card p-5 space-y-4 lg:col-span-2">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.aboResultsTitle}
                </h2>
                <div className="space-y-3.5">
                  {ABO_PHENOTYPES.map((abo) => {
                    const prob = calcData.aboProbabilities[abo]
                    const pctWidth = Math.min(100, Math.max(0, prob * 100))
                    const isZero = prob <= 1e-12
                    return (
                      <div key={abo} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center justify-center w-9 py-0.5 rounded text-xs font-bold border ${ABO_BADGE_COLORS[abo]}`}
                            >
                              {abo}
                            </span>
                            {isZero && (
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                ({ui.impossibleTag})
                              </span>
                            )}
                          </div>
                          <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                            {formatPercent(prob)}
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${ABO_BAR_COLORS[abo]}`}
                            style={{ width: `${pctWidth}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Rh Bar Chart */}
              <div className="card p-5 space-y-4">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.rhResultsTitle}
                </h2>
                <div className="space-y-4">
                  {[
                    {
                      label: ui.rhPositive,
                      prob: calcData.rhPositiveProbability,
                      color: 'bg-teal-500',
                    },
                    {
                      label: ui.rhNegative,
                      prob: calcData.rhNegativeProbability,
                      color: 'bg-amber-500',
                    },
                  ].map((item) => {
                    const pctWidth = Math.min(100, Math.max(0, item.prob * 100))
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            {item.label}
                          </span>
                          <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                            {formatPercent(item.prob)}
                          </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                            style={{ width: `${pctWidth}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}

                  <div className="pt-2 border-t border-gray-100 dark:border-gray-800 grid grid-cols-3 gap-2">
                    {calcData.rhGenotypeProbabilities.map((rg) => (
                      <div
                        key={rg.genotype}
                        className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-2 text-center"
                      >
                        <div className="font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                          {rg.genotype}
                        </div>
                        <div className="font-mono text-xs text-gray-500 dark:text-gray-400">
                          {formatPercent(rg.probability)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Offspring ABO Genotypes + Combined 8 Blood Types */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="card p-5 space-y-3">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.aboGenotypeTitle}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {calcData.aboGenotypeProbabilities.map((g) => (
                    <div
                      key={g.genotype}
                      className={`rounded-lg border p-3 flex items-center justify-between ${
                        g.probability > 1e-12
                          ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
                          : 'border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 opacity-60'
                      }`}
                    >
                      <div>
                        <div className="font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                          {g.genotype}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {g.phenotype}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {formatPercent(g.probability)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-5 space-y-3">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.combinedTitle}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {calcData.combinedProbabilities.map((c) => (
                    <div
                      key={c.code}
                      className={`rounded-lg border p-2.5 text-center space-y-1 ${
                        c.probability > 1e-12
                          ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
                          : 'border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 opacity-55'
                      }`}
                    >
                      <div className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {c.code}
                      </div>
                      <div className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {formatPercent(c.probability)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Genetics Reference Note */}
            <div className="card p-5 space-y-2.5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.referenceTitle}
              </h2>
              <ul className="space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-400 list-disc pl-5">
                {ui.referenceItems.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
