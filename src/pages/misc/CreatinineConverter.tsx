import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CREATININE_UMOL_PER_MG_DL,
  FEMALE_REFERENCE_RANGES,
  MALE_REFERENCE_RANGES,
  MAX_CREATININE_MG_DL,
  MAX_CREATININE_UMOL_L,
  MIN_CREATININE_MG_DL,
  MIN_CREATININE_UMOL_L,
  convertCreatinine,
  parseAndCalculateCreatinine,
  type CreatinineBand,
  type CreatinineErrorCode,
  type CreatinineReferenceRow,
  type CreatinineSex,
  type CreatinineUnit,
} from '../../lib/creatinineConverter'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface CreatininePreset {
  id: 'normal_male' | 'normal_female' | 'mild_15mg' | 'high_320umol'
  sex: CreatinineSex
  unit: CreatinineUnit
  value: string
}

const PRESETS: readonly CreatininePreset[] = [
  { id: 'normal_male', sex: 'male', unit: 'umol_l', value: '88.4' },
  { id: 'normal_female', sex: 'female', unit: 'mg_dl', value: '0.8' },
  { id: 'mild_15mg', sex: 'male', unit: 'mg_dl', value: '1.5' },
  { id: 'high_320umol', sex: 'female', unit: 'umol_l', value: '320' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<CreatinineBand, string> = {
  low: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mildly_elevated:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  moderately_elevated:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  markedly_elevated:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSpec {
  maxUmol: number
  segments: readonly { pct: number; color: string; title: string }[]
  ticks: readonly { pct: number; label: string }[]
}

const SPECTRUM_SPECS: Record<CreatinineSex, SpectrumSpec> = {
  male: {
    maxUmol: 550,
    segments: [
      { pct: 9.6, color: 'bg-sky-400', title: '< 53' },
      { pct: 9.7, color: 'bg-emerald-500', title: '53 – 106' },
      { pct: 12.9, color: 'bg-amber-400', title: '107 – 177' },
      { pct: 48.2, color: 'bg-orange-400', title: '178 – 442' },
      { pct: 19.6, color: 'bg-rose-500', title: '> 442' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 9.6, label: '53' },
      { pct: 19.3, label: '106' },
      { pct: 32.2, label: '177' },
      { pct: 80.4, label: '442' },
      { pct: 100, label: '550+' },
    ],
  },
  female: {
    maxUmol: 550,
    segments: [
      { pct: 8.0, color: 'bg-sky-400', title: '< 44' },
      { pct: 9.6, color: 'bg-emerald-500', title: '44 – 97' },
      { pct: 14.6, color: 'bg-amber-400', title: '98 – 177' },
      { pct: 48.2, color: 'bg-orange-400', title: '178 – 442' },
      { pct: 19.6, color: 'bg-rose-500', title: '> 442' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 8.0, label: '44' },
      { pct: 17.6, label: '97' },
      { pct: 32.2, label: '177' },
      { pct: 80.4, label: '442' },
      { pct: 100, label: '550+' },
    ],
  },
}

const UNIT_OPTIONS: readonly { id: CreatinineUnit; label: string }[] = [
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_dl', label: 'mg/dL' },
]

export default function CreatinineConverter() {
  const { language } = useI18n()

  const [sex, setSex] = useState<CreatinineSex>(DEFAULT_PRESET.sex)
  const [unit, setUnit] = useState<CreatinineUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateCreatinine({ value, unit, sex }),
    [value, unit, sex]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Creatinine Alone ≠ Kidney Function',
        disclaimerBody:
          'Serum creatinine reference intervals vary significantly by laboratory, assay method (e.g., enzymatic vs. Jaffe), age, and muscle mass. A single serum creatinine value CANNOT directly diagnose or grade kidney function—please interpret it together with eGFR, urinalysis, and a physician evaluation.',
        egfrLinkLabel: 'Open eGFR Calculator (2021 CKD-EPI)',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_male: '88.4 µmol/L (1.00 mg/dL)',
          normal_female: '0.8 mg/dL (Female)',
          mild_15mg: '1.5 mg/dL (Mildly High)',
          high_320umol: '320 µmol/L (Elevated)',
        } as Record<CreatininePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Creatinine Converter (mg/dL ↔ µmol/L)',
        sexLabel: 'Reference Sex (Adult)',
        sexNames: {
          male: 'Adult Male',
          female: 'Adult Female',
        } as Record<CreatinineSex, string>,
        unitLabel: 'Input Unit',
        inputLabel: 'Serum Creatinine Value',
        inputHint:
          unit === 'umol_l'
            ? `Valid range: ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`
            : `Valid range: ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        roundedIntLabel: 'Rounded Integer',
        factorLabels: {
          umol_l: `mg/dL × ${CREATININE_UMOL_PER_MG_DL}`,
          mg_dl: `µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µmol/L)',
        bands: {
          low: 'Below Typical Reference',
          normal: 'Within Typical Reference',
          mildly_elevated: 'Mildly Elevated',
          moderately_elevated: 'Moderately Elevated',
          markedly_elevated: 'Markedly Elevated',
        } as Record<CreatinineBand, string>,
        refSectionTitle: 'Common Adult Serum Creatinine Reference Intervals by Sex',
        refSectionSubtitle:
          'Reference ranges vary by laboratory, assay method (enzymatic assays often have slightly lower ranges, e.g., 59–104 µmol/L for men and 45–84 µmol/L for women), age, and muscle mass. Always use the reference interval printed on your lab report.',
        tableTitles: {
          male: 'Adult Male Reference Intervals',
          female: 'Adult Female Reference Intervals',
        },
        colCategory: 'Tier',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        rowLabels: {
          male_low: 'Below Typical Range',
          male_normal: 'Typical Adult Male Range',
          male_mildly_elevated: 'Mildly Elevated',
          male_moderately_elevated: 'Moderately Elevated',
          male_markedly_elevated: 'Markedly Elevated',
          female_low: 'Below Typical Range',
          female_normal: 'Typical Adult Female Range',
          female_mildly_elevated: 'Mildly Elevated',
          female_moderately_elevated: 'Moderately Elevated',
          female_markedly_elevated: 'Markedly Elevated',
        } as Record<string, string>,
        formulaSectionTitle: 'Conversion Formula & Clinical Caveats',
        caveats: [
          {
            title: 'Exact Conversion Factor',
            desc: `Creatinine molar mass is ~113.12 g/mol, giving the standard clinical conversion factor: 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L (and µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL} = mg/dL). For example, 1.00 mg/dL = 88.4 µmol/L; 106 µmol/L ≈ 1.20 mg/dL.`,
          },
          {
            title: 'Creatinine Alone ≠ Kidney Function',
            desc: 'Serum creatinine has a nonlinear relationship with GFR and may remain near normal until substantial filtration is lost. Always evaluate kidney function alongside eGFR (which accounts for age and sex), cystatin C, and urinalysis.',
          },
          {
            title: 'Muscle Mass, Age & Diet Effects',
            desc: 'Creatinine is generated from muscle metabolism. Muscular athletes or high meat/creatine-supplement intake can yield higher values with normal kidneys, while elderly, frail, or low-muscle individuals can have deceptively low creatinine.',
          },
          {
            title: 'Assay & Lab Differences',
            desc: 'Jaffe colorimetric methods and enzymatic IDMS-traceable assays can differ in reference intervals (e.g., 53–106 vs. 59–104 µmol/L in adult males; 44–97 vs. 45–84 µmol/L in adult females). Acute illness or dehydration also causes transient shifts.',
          },
        ],
        reportTitle: 'DevToolBox Serum Creatinine Unit Conversion Report',
        reportSexPrefix: 'Reference Sex',
        reportBandPrefix: 'Reference Tier',
        reportDisclaimer:
          'Disclaimer: Reference ranges vary by lab, age, and muscle mass. Creatinine alone cannot determine kidney function (consider eGFR). For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported creatinine unit.',
          invalid_sex: 'Unsupported reference sex option.',
          empty_value: 'Please enter a serum creatinine value.',
          invalid_value: 'Please enter a valid numeric value.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: `Value must be between ${MIN_CREATININE_UMOL_L} and ${MAX_CREATININE_UMOL_L} µmol/L (${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL).`,
        } as Record<CreatinineErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・クレアチニン単体で腎機能は判定不可',
        disclaimerBody:
          '血清クレアチニンの基準範囲は検査機関・測定法（酵素法／ヤッフェ法など）・年齢・筋肉量によって異なります。クレアチニン値のみで腎機能を直接判定することはできないため、必ず eGFR（推算糸球体濾過量）や尿検査などとあわせて医師の判断を仰いでください。',
        egfrLinkLabel: 'eGFR 計算機（2021 CKD-EPI）を開く',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_male: '88.4 µmol/L（1.00 mg/dL）',
          normal_female: '0.8 mg/dL（女性例）',
          mild_15mg: '1.5 mg/dL（軽度高値例）',
          high_320umol: '320 µmol/L（高値例）',
        } as Record<CreatininePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清クレアチニン 単位換算（mg/dL ↔ µmol/L）',
        sexLabel: '性別参考区分（成人）',
        sexNames: {
          male: '成人男性',
          female: '成人女性',
        } as Record<CreatinineSex, string>,
        unitLabel: '入力単位',
        inputLabel: '血清クレアチニン値',
        inputHint:
          unit === 'umol_l'
            ? `有効範囲: ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`
            : `有効範囲: ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        roundedIntLabel: '整数丸め',
        factorLabels: {
          umol_l: `mg/dL × ${CREATININE_UMOL_PER_MG_DL}`,
          mg_dl: `µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL}`,
        },
        spectrumTitle: '参考スケール (µmol/L)',
        bands: {
          low: '一般的な参考下限未満',
          normal: '一般的な参考範囲内',
          mildly_elevated: '軽度高値',
          moderately_elevated: '中等度高値',
          markedly_elevated: '著明高値',
        } as Record<CreatinineBand, string>,
        refSectionTitle: '成人 性別ごとの一般的な血清クレアチニン 参考範囲',
        refSectionSubtitle:
          '検査機関や測定法により基準範囲は異なります（酵素法では男性 57–94 µmol/L / 0.65–1.07 mg/dL、女性 41–70 µmol/L / 0.46–0.79 mg/dL 程度とする日本の施設も多くあります）。必ず受診先の基準値をご確認ください。',
        tableTitles: {
          male: '成人男性 参考範囲',
          female: '成人女性 参考範囲',
        },
        colCategory: '区分',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        rowLabels: {
          male_low: '参考下限未満',
          male_normal: '成人男性 一般参考範囲',
          male_mildly_elevated: '軽度高値',
          male_moderately_elevated: '中等度高値',
          male_markedly_elevated: '著明高値',
          female_low: '参考下限未満',
          female_normal: '成人女性 一般参考範囲',
          female_mildly_elevated: '軽度高値',
          female_moderately_elevated: '中等度高値',
          female_markedly_elevated: '著明高値',
        } as Record<string, string>,
        formulaSectionTitle: '換算式と臨床上の注意点',
        caveats: [
          {
            title: '単位換算係数',
            desc: `クレアチニンの分子量（約 113.12 g/mol）に基づき、標準係数は 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L（µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL} = mg/dL）です。例：1.00 mg/dL = 88.4 µmol/L、106 µmol/L ≈ 1.20 mg/dL。`,
          },
          {
            title: 'クレアチニン単体で腎機能は決まらない',
            desc: '腎機能がかなり低下するまで血清クレアチニンが正常範囲内にとどまる場合もあります。年齢や性別を考慮した eGFR やシスタチンC・尿検査とあわせて評価することが重要です。',
          },
          {
            title: '筋肉量・年齢・食事の影響',
            desc: 'クレアチニンは筋肉から産生されるため、筋肉量が多い方・高たんぱく食・クレアチン摂取では高めになりやすく、高齢者や筋肉量が少ない方では腎機能低下があっても低めに見えることがあります。',
          },
          {
            title: '測定法と検査機関の差',
            desc: '酵素法とヤッフェ法など測定法や施設によって基準範囲は異なります。脱水や激しい運動、薬剤などによる一過性の変動もあるため、経時的な確認と医師への相談が推奨されます。',
          },
        ],
        reportTitle: 'DevToolBox 血清クレアチニン単位換算レポート',
        reportSexPrefix: '参考性別',
        reportBandPrefix: '参考区分',
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・年齢・筋肉量により異なります。クレアチニン単体で腎機能は判定できません（eGFR 等と併用推奨）。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の単位です。',
          invalid_sex: '未対応の性別区分です。',
          empty_value: '血清クレアチニン値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L（${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL）です。`,
        } as Record<CreatinineErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 肌酐单项不能直接判定肾功能',
      disclaimerBody:
        '血清肌酐参考区间因医院实验室、检测方法（如酶法与苦味酸法）、年龄与肌肉量差异而不同；且肌酐单项不能直接判定肾功能好坏（老年人或肌肉量少者肾功能已下降时肌酐仍可看似正常，健壮人群肌酐也可能略偏高），建议结合 eGFR、尿常规及医生综合评估。',
      egfrLinkLabel: '前往 eGFR 肾小球滤过率计算器（2021 CKD-EPI）',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_male: '88.4 µmol/L（1.00 mg/dL）',
        normal_female: '0.8 mg/dL（女性常见）',
        mild_15mg: '1.5 mg/dL（轻度偏高）',
        high_320umol: '320 µmol/L（明显升高）',
      } as Record<CreatininePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清肌酐单位双向换算（mg/dL ↔ µmol/L）',
      sexLabel: '参考性别（成年）',
      sexNames: {
        male: '成年男性',
        female: '成年女性',
      } as Record<CreatinineSex, string>,
      unitLabel: '输入单位',
      inputLabel: '血清肌酐测定值',
      inputHint:
        unit === 'umol_l'
          ? `有效范围：${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`
          : `有效范围：${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL · 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L`,
      resultsTitle: '换算结果与参考区间分级',
      roundedIntLabel: '整数约值',
      factorLabels: {
        umol_l: `mg/dL × ${CREATININE_UMOL_PER_MG_DL}`,
        mg_dl: `µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL}`,
      },
      spectrumTitle: '参考区间刻度 (µmol/L)',
      bands: {
        low: '低于常见参考下限',
        normal: '常见参考区间内',
        mildly_elevated: '轻度偏高',
        moderately_elevated: '中度偏高',
        markedly_elevated: '明显偏高',
      } as Record<CreatinineBand, string>,
      refSectionTitle: '成人血清肌酐常见参考区间分级与对照表（按性别）',
      refSectionSubtitle:
        '不同医院与检测方法参考区间存在差异（例如全自动酶法常见男性约 59–104 µmol/L、女性约 45–84 µmol/L，部分苦味酸法或教材区间为男性 53–106 µmol/L、女性 44–97 µmol/L）。下表仅供单位对照，请以化验单标注区间和医嘱为准。',
      tableTitles: {
        male: '成年男性参考区间',
        female: '成年女性参考区间',
      },
      colCategory: '分级',
      colUmol: 'µmol/L',
      colMgDl: 'mg/dL',
      rowLabels: {
        male_low: '低于常见下限',
        male_normal: '男性常见参考区间',
        male_mildly_elevated: '轻度偏高',
        male_moderately_elevated: '中度偏高',
        male_markedly_elevated: '明显偏高',
        female_low: '低于常见下限',
        female_normal: '女性常见参考区间',
        female_mildly_elevated: '轻度偏高',
        female_moderately_elevated: '中度偏高',
        female_markedly_elevated: '明显偏高',
      } as Record<string, string>,
      formulaSectionTitle: '换算公式与临床提醒',
      caveats: [
        {
          title: '精确换算关系',
          desc: `肌酐分子量约 113.12 g/mol，临床通用精确换算系数为 1 mg/dL = ${CREATININE_UMOL_PER_MG_DL} µmol/L（µmol/L ÷ ${CREATININE_UMOL_PER_MG_DL} = mg/dL）。例如：1.00 mg/dL = 88.4 µmol/L；106 µmol/L ≈ 1.20 mg/dL。`,
        },
        {
          title: '肌酐单项不能判定肾功能',
          desc: '肾小球滤过率下降至一定程度前，血肌酐可能仍位于参考范围内；因此不能仅凭单个肌酐值判断肾功能，临床通常需结合 eGFR（综合年龄与性别）、胱抑素 C、尿蛋白及影像学判断。',
        },
        {
          title: '肌肉量、年龄与饮食影响',
          desc: '肌酐主要来源于肌肉代谢：肌肉发达者、大量进食肉类或服用肌酸补剂者血肌酐可能偏高；而消瘦、老年人或长期卧床者因肌肉量少，血肌酐可能偏低而掩盖真实肾功能下降。',
        },
        {
          title: '实验室与检测方法差异',
          desc: '酶法与苦味酸（Jaffe）法试剂盒的正常上下限不同，脱水、剧烈运动、部分药物及妊娠等生理状态也会影响数值。单次异常请勿自行用药，及时复查并咨询专科医生。',
        },
      ],
      reportTitle: 'DevToolBox 血清肌酐单位换算报告',
      reportSexPrefix: '参考性别',
      reportBandPrefix: '参考分级',
      reportDisclaimer:
        '免责声明：参考区间因实验室、年龄与肌肉量而异；肌酐单项不能直接判定肾功能（建议结合 eGFR）；结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的肌酐单位。',
        invalid_sex: '不支持的性别选项。',
        empty_value: '请输入血清肌酐数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '输入数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_CREATININE_UMOL_L}–${MAX_CREATININE_UMOL_L} µmol/L（或 ${MIN_CREATININE_MG_DL}–${MAX_CREATININE_MG_DL} mg/dL）。`,
      } as Record<CreatinineErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: CreatinineUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertCreatinine(parsed, unit, nextUnit)
      if (nextUnit === 'umol_l') {
        setValue(String(Math.round(converted * 10) / 10))
      } else {
        setValue(converted.toFixed(2))
      }
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: CreatininePreset) => {
    setSex(preset.sex)
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const spectrumSpec = SPECTRUM_SPECS[sex]
  const gaugePct = useMemo(() => {
    if (!data) return 0
    return Math.max(
      1,
      Math.min(99, (data.rawUmolL / spectrumSpec.maxUmol) * 100)
    )
  }, [data, spectrumSpec.maxUmol])

  const reportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportSexPrefix}: ${ui.sexNames[data.sex]}`,
      `µmol/L: ${data.umolL.toFixed(1)} µmol/L (~${data.umolLRoundedInt} µmol/L)`,
      `mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      '------------------------------',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [data, ui])

  const renderRefTable = (
    title: string,
    rows: readonly CreatinineReferenceRow[]
  ) => (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
              <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
              <th className="py-2 font-medium">{ui.colMgDl}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
            {rows.map(row => (
              <tr key={row.id}>
                <td className="py-2 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                  >
                    {ui.rowLabels[row.id]}
                  </span>
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.umolRange}
                </td>
                <td className="py-2 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mgDlRange}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
            <div>
              <Link
                to="/misc/egfr-calculator"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 dark:text-amber-300 underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-200"
              >
                <span>{ui.egfrLinkLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Presets & Actions Toolbar */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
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
        </section>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.converterTitle}
              </h2>
            </div>

            {/* Sex Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.sexLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      sex === s
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.sexNames[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      unit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="creatinine-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="creatinine-value-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'mg_dl' ? '0.01' : '0.1'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {UNIT_OPTIONS.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </section>

          {/* Results Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.resultsTitle}
              </h2>
              {data && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[data.band]}`}
                >
                  {ui.bands[data.band]}
                </span>
              )}
            </div>

            {data ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(1)}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>
                        {ui.roundedIntLabel}:{' '}
                        <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                          {data.umolLRoundedInt}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono">
                        {ui.factorLabels.umol_l}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.sexNames[sex]} · {ui.spectrumTitle}
                    </span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.umolL.toFixed(1)} µmol/L ({data.mgDl.toFixed(2)} mg/dL)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {spectrumSpec.segments.map(seg => (
                        <div
                          key={seg.title}
                          style={{ width: `${seg.pct}%` }}
                          className={seg.color}
                          title={seg.title}
                        />
                      ))}
                    </div>
                    <div
                      className="absolute top-1 -translate-x-1/2 pointer-events-none"
                      style={{ left: `${gaugePct}%` }}
                    >
                      <div className="w-3 h-5 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                    </div>
                    <div className="relative mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      {spectrumSpec.ticks.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === spectrumSpec.ticks.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < spectrumSpec.ticks.length - 1
                              ? '-translate-x-1/2'
                              : ''
                          }`}
                        >
                          {tick.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Sex-based Reference Intervals */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.refSectionTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.refSectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {renderRefTable(ui.tableTitles.male, MALE_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.female, FEMALE_REFERENCE_RANGES)}
          </div>
        </section>

        {/* Conversion Formulas & Clinical Caveats */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.formulaSectionTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ui.caveats.map(item => (
              <div
                key={item.title}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
