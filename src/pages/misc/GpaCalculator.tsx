import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  GRADE_SCALE,
  calculateGpa,
  formatCredits,
  formatGpa,
  letterToMidpointPercent,
  percentageToGradeEntry,
  type CourseInput,
  type GpaErrorCode,
  type GpaValidationError,
  type GradeMode,
} from '../../lib/gpaCalculator'
import {
  AlertCircle,
  BookOpen,
  Calculator,
  GraduationCap,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'

interface ExampleCourseSeed {
  name: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  credits: string
  letter: string
  percentage: string
}

interface ExamplePreset {
  id: string
  gradeMode: GradeMode
  cumulativeEnabled: boolean
  priorGpa: string
  priorCredits: string
  courses: ExampleCourseSeed[]
}

const EXAMPLES: ExamplePreset[] = [
  {
    id: 'honors-semester',
    gradeMode: 'letter',
    cumulativeEnabled: false,
    priorGpa: '3.40',
    priorCredits: '60',
    courses: [
      {
        name: { 'zh-CN': '高等数学', 'en-US': 'Calculus II', 'ja-JP': '微分積分学 II' },
        credits: '4',
        letter: 'A',
        percentage: '95',
      },
      {
        name: { 'zh-CN': '数据结构与算法', 'en-US': 'Data Structures', 'ja-JP': 'データ構造とアルゴリズム' },
        credits: '4',
        letter: 'A-',
        percentage: '91',
      },
      {
        name: { 'zh-CN': '大学英语', 'en-US': 'Academic Writing', 'ja-JP': 'アカデミック英語' },
        credits: '3',
        letter: 'B+',
        percentage: '88',
      },
      {
        name: { 'zh-CN': '线性代数', 'en-US': 'Linear Algebra', 'ja-JP': '線形代数学' },
        credits: '3',
        letter: 'A',
        percentage: '94',
      },
    ],
  },
  {
    id: 'percent-semester',
    gradeMode: 'percentage',
    cumulativeEnabled: false,
    priorGpa: '3.20',
    priorCredits: '45',
    courses: [
      {
        name: { 'zh-CN': '计算机网络', 'en-US': 'Computer Networks', 'ja-JP': 'コンピュータネットワーク' },
        credits: '3',
        letter: 'A-',
        percentage: '92',
      },
      {
        name: { 'zh-CN': '操作系统', 'en-US': 'Operating Systems', 'ja-JP': 'オペレーティングシステム' },
        credits: '4',
        letter: 'B+',
        percentage: '87',
      },
      {
        name: { 'zh-CN': '概率论与数理统计', 'en-US': 'Probability & Statistics', 'ja-JP': '確率・統計' },
        credits: '3',
        letter: 'B',
        percentage: '84',
      },
      {
        name: { 'zh-CN': '数据库原理', 'en-US': 'Database Systems', 'ja-JP': 'データベース論' },
        credits: '3',
        letter: 'A',
        percentage: '95',
      },
    ],
  },
  {
    id: 'cumulative-boost',
    gradeMode: 'letter',
    cumulativeEnabled: true,
    priorGpa: '3.25',
    priorCredits: '60',
    courses: [
      {
        name: { 'zh-CN': '机器学习基础', 'en-US': 'Machine Learning', 'ja-JP': '機械学習基礎' },
        credits: '4',
        letter: 'A',
        percentage: '96',
      },
      {
        name: { 'zh-CN': '软件工程', 'en-US': 'Software Engineering', 'ja-JP': 'ソフトウェア工学' },
        credits: '3',
        letter: 'A-',
        percentage: '91',
      },
      {
        name: { 'zh-CN': '编译原理', 'en-US': 'Compiler Design', 'ja-JP': 'コンパイラ設計' },
        credits: '3',
        letter: 'B+',
        percentage: '88',
      },
      {
        name: { 'zh-CN': '毕业设计预研', 'en-US': 'Capstone Seminar', 'ja-JP': '卒業研究ゼミ' },
        credits: '2',
        letter: 'A+',
        percentage: '98',
      },
    ],
  },
]

let nextCourseUid = 100

function createCourseId(): string {
  nextCourseUid += 1
  return `course-${nextCourseUid}`
}

function buildInitialCourses(lang: 'zh-CN' | 'en-US' | 'ja-JP'): CourseInput[] {
  const seed = EXAMPLES[0]
  return seed.courses.map((c, idx) => ({
    id: `init-${idx + 1}`,
    name: c.name[lang],
    credits: c.credits,
    gradeMode: 'letter',
    grade: c.letter,
  }))
}

export default function GpaCalculator() {
  const { language } = useI18n()
  const langKey: 'zh-CN' | 'en-US' | 'ja-JP' =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'

  const [globalGradeMode, setGlobalGradeMode] = useState<GradeMode>('letter')
  const [courses, setCourses] = useState<CourseInput[]>(() => buildInitialCourses('zh-CN'))
  const [cumulativeEnabled, setCumulativeEnabled] = useState<boolean>(false)
  const [priorGpa, setPriorGpa] = useState<string>('3.40')
  const [priorCredits, setPriorCredits] = useState<string>('60')
  const [decimals, setDecimals] = useState<number>(2)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        gradeModeLabel: 'Grade Input Mode',
        letterMode: '4.0 Letter Grade (A+ ~ F)',
        percentageMode: 'Percentage (0 – 100)',
        decimalsLabel: 'Decimals',
        examplesLabel: 'Quick Examples',
        exampleLabels: {
          'honors-semester': 'Letter Grade Semester',
          'percent-semester': 'Percentage Semester',
          'cumulative-boost': 'Cumulative GPA Boost',
        } as Record<string, string>,
        reset: 'Reset',
        copyResult: 'Copy Summary',
        coursesTitle: 'Current Semester Courses',
        addCourse: 'Add Course',
        courseNameHeader: 'Course Name (Optional)',
        creditsHeader: 'Credits',
        gradeHeader: 'Grade',
        gpHeader: 'Grade Point',
        qpHeader: 'Weighted Points',
        courseNamePlaceholder: (idx: number) => `Course ${idx + 1}`,
        creditsPlaceholder: 'e.g. 3',
        percentPlaceholder: '0 - 100',
        removeCourse: 'Remove course',
        cumulativeTitle: 'Cumulative GPA Mode',
        cumulativeToggle: 'Include previous GPA & completed credits',
        priorGpaLabel: 'Previous Cumulative GPA (0.0 – 4.0)',
        priorCreditsLabel: 'Completed Credits',
        priorGpaPlaceholder: 'e.g. 3.40',
        priorCreditsPlaceholder: 'e.g. 60',
        semesterGpaTitle: 'Semester GPA',
        cumulativeGpaTitle: 'Cumulative GPA',
        totalCreditsLabel: 'Total Credits',
        qualityPointsLabel: 'Total Grade Points',
        courseCountLabel: 'Courses',
        equivalentGradeLabel: 'Approx. Letter',
        priorSummaryLabel: 'Previous',
        deltaLabel: 'Change vs Prior',
        formulaTitle: 'Formula & Breakdown',
        formulaSemester: 'Semester GPA = Σ(Credits × Grade Point) / Σ(Credits)',
        formulaCumulative: 'Cumulative GPA = (Prior GPA × Prior Credits + Σ(Credits × Grade Point)) / (Prior Credits + Σ(Credits))',
        distributionTitle: 'Grade Distribution',
        creditsUnit: 'cr',
        coursesUnit: 'courses',
        scaleTitle: '4.0 GPA & Percentage Conversion Scale',
        scaleLetter: 'Letter',
        scaleGp: '4.0 GPA',
        scalePercent: 'Percentage',
        scaleNote: 'Standard 4.0 scale (A+ = 4.0, A = 4.0, A- = 3.7 ... F = 0.0). Exact cutoffs may vary slightly by university.',
        validationTitle: 'Please fix the following input issues:',
        coursePrefix: (idx: number) => `Course #${idx + 1}: `,
        errors: {
          no_courses: 'Please add at least one course.',
          course_credit_empty: 'Credits cannot be empty.',
          course_credit_invalid: 'Credits must be a valid number.',
          course_credit_non_positive: 'Credits must be greater than 0.',
          course_credit_too_large: 'Credits value is unrealistically large.',
          course_grade_empty: 'Grade cannot be empty.',
          course_letter_invalid: 'Invalid letter grade (supported: A+ to F).',
          course_percentage_invalid: 'Percentage score must be a valid number.',
          course_percentage_out_of_range: 'Percentage score must be between 0 and 100.',
          prior_gpa_empty: 'Previous GPA cannot be empty when Cumulative mode is enabled.',
          prior_gpa_invalid: 'Previous GPA must be a valid number.',
          prior_gpa_out_of_range: 'Previous GPA must be between 0.0 and 4.0.',
          prior_credits_empty: 'Completed credits cannot be empty when Cumulative mode is enabled.',
          prior_credits_invalid: 'Completed credits must be a valid number.',
          prior_credits_non_positive: 'Completed credits must be greater than 0.',
          prior_credits_too_large: 'Completed credits value is unrealistically large.',
        } as Record<GpaErrorCode, string>,
        copyHeading: 'GPA Calculator Summary',
        copySemester: 'Semester GPA',
        copyCumulative: 'Cumulative GPA',
        copyCredits: 'Credits',
        copyQualityPoints: 'Total Grade Points',
        copyCoursesHeader: 'Courses:',
      }
    }

    if (language === 'ja-JP') {
      return {
        gradeModeLabel: '成績入力方式',
        letterMode: '4.0 評価ランク (A+ 〜 F)',
        percentageMode: '100点満点 (0 〜 100)',
        decimalsLabel: '小数桁数',
        examplesLabel: 'クイック例',
        exampleLabels: {
          'honors-semester': '評価ランク例',
          'percent-semester': '100点満点例',
          'cumulative-boost': '通算 GPA 計算例',
        } as Record<string, string>,
        reset: 'リセット',
        copyResult: '結果をコピー',
        coursesTitle: '今学期の履修科目',
        addCourse: '科目を追加',
        courseNameHeader: '科目名（任意）',
        creditsHeader: '単位数',
        gradeHeader: '成績',
        gpHeader: 'GP',
        qpHeader: '単位×GP',
        courseNamePlaceholder: (idx: number) => `科目 ${idx + 1}`,
        creditsPlaceholder: '例: 3',
        percentPlaceholder: '0 - 100',
        removeCourse: '科目を削除',
        cumulativeTitle: '通算（累積）GPA モード',
        cumulativeToggle: '既存の GPA と既修得単位数を含めて計算する',
        priorGpaLabel: '既存の通算 GPA (0.0 〜 4.0)',
        priorCreditsLabel: '既修得単位数',
        priorGpaPlaceholder: '例: 3.40',
        priorCreditsPlaceholder: '例: 60',
        semesterGpaTitle: '今学期 GPA',
        cumulativeGpaTitle: '通算 GPA',
        totalCreditsLabel: '合計単位数',
        qualityPointsLabel: '合計ポイント',
        courseCountLabel: '科目数',
        equivalentGradeLabel: '目安ランク',
        priorSummaryLabel: '既存',
        deltaLabel: '前回比',
        formulaTitle: '計算式と内訳',
        formulaSemester: '学期 GPA = Σ(単位数 × GP) / Σ(単位数)',
        formulaCumulative: '通算 GPA = (既存 GPA × 既修得単位 + Σ(単位数 × GP)) / (既修得単位 + Σ(単位数))',
        distributionTitle: '評価分布',
        creditsUnit: '単位',
        coursesUnit: '科目',
        scaleTitle: '4.0 制評価ランク・100点満点 換算表',
        scaleLetter: '評価',
        scaleGp: '4.0 GP',
        scalePercent: '点数目安',
        scaleNote: '標準 4.0 スケール（A+ = 4.0, A = 4.0, A- = 3.7 ... F = 0.0）。大学により細かな基準は異なる場合があります。',
        validationTitle: '以下の入力内容を確認してください：',
        coursePrefix: (idx: number) => `科目 #${idx + 1}: `,
        errors: {
          no_courses: '少なくとも 1 つの科目を追加してください。',
          course_credit_empty: '単位数を入力してください。',
          course_credit_invalid: '単位数には有効な数値を入力してください。',
          course_credit_non_positive: '単位数は 0 より大きい値にしてください。',
          course_credit_too_large: '単位数が大きすぎます。',
          course_grade_empty: '成績を入力してください。',
          course_letter_invalid: '無効な評価ランクです（A+ 〜 F を選択）。',
          course_percentage_invalid: '点数には有効な数値を入力してください。',
          course_percentage_out_of_range: '点数は 0 〜 100 の範囲で入力してください。',
          prior_gpa_empty: '通算モードでは既存 GPA を入力してください。',
          prior_gpa_invalid: '既存 GPA には有効な数値を入力してください。',
          prior_gpa_out_of_range: '既存 GPA は 0.0 〜 4.0 の範囲で入力してください。',
          prior_credits_empty: '通算モードでは既修得単位数を入力してください。',
          prior_credits_invalid: '既修得単位数には有効な数値を入力してください。',
          prior_credits_non_positive: '既修得単位数は 0 より大きい値にしてください。',
          prior_credits_too_large: '既修得単位数が大きすぎます。',
        } as Record<GpaErrorCode, string>,
        copyHeading: 'GPA 計算結果',
        copySemester: '今学期 GPA',
        copyCumulative: '通算 GPA',
        copyCredits: '単位数',
        copyQualityPoints: '合計ポイント',
        copyCoursesHeader: '科目一覧:',
      }
    }

    return {
      gradeModeLabel: '成绩输入方式',
      letterMode: '4.0 字母等级 (A+ ~ F)',
      percentageMode: '百分制换算 (0 – 100)',
      decimalsLabel: '小数位数',
      examplesLabel: '快捷示例',
      exampleLabels: {
        'honors-semester': '字母等级示例',
        'percent-semester': '百分制示例',
        'cumulative-boost': '累计 GPA 示例',
      } as Record<string, string>,
      reset: '重置',
      copyResult: '复制结果',
      coursesTitle: '本学期课程列表',
      addCourse: '添加课程',
      courseNameHeader: '课程名称（可选）',
      creditsHeader: '学分',
      gradeHeader: '成绩',
      gpHeader: '绩点',
      qpHeader: '学分绩点',
      courseNamePlaceholder: (idx: number) => `课程 ${idx + 1}`,
      creditsPlaceholder: '例如 3',
      percentPlaceholder: '0 - 100',
      removeCourse: '删除该课程',
      cumulativeTitle: '累计 GPA 模式',
      cumulativeToggle: '并入已有 GPA 与已修学分，计算最新累计 GPA',
      priorGpaLabel: '已有累计 GPA (0.0 – 4.0)',
      priorCreditsLabel: '已修总学分',
      priorGpaPlaceholder: '例如 3.40',
      priorCreditsPlaceholder: '例如 60',
      semesterGpaTitle: '本学期 GPA',
      cumulativeGpaTitle: '累计总 GPA',
      totalCreditsLabel: '总学分',
      qualityPointsLabel: '总学分绩点',
      courseCountLabel: '课程数',
      equivalentGradeLabel: '折合等级',
      priorSummaryLabel: '已有基础',
      deltaLabel: '较此前变化',
      formulaTitle: '计算公式与代入过程',
      formulaSemester: '学期 GPA = Σ(学分 × 绩点) / Σ(学分)',
      formulaCumulative: '累计 GPA = (已有 GPA × 已修学分 + Σ(学分 × 绩点)) / (已修学分 + Σ(学分))',
      distributionTitle: '成绩分布统计',
      creditsUnit: '学分',
      coursesUnit: '门',
      scaleTitle: '4.0 制字母等级与百分制换算对照表',
      scaleLetter: '字母等级',
      scaleGp: '4.0 绩点',
      scalePercent: '百分制区间',
      scaleNote: '采用通用标准 4.0 制（A+ = 4.0、A = 4.0、A- = 3.7 …… F = 0.0）。各高校具体换算细则可能略有差异，请以本校教务规定为准。',
      validationTitle: '请修正以下输入错误：',
      coursePrefix: (idx: number) => `第 ${idx + 1} 门课程：`,
      errors: {
        no_courses: '请至少保留一门课程。',
        course_credit_empty: '学分不能为空。',
        course_credit_invalid: '学分必须为有效数字。',
        course_credit_non_positive: '学分必须大于 0。',
        course_credit_too_large: '学分数值过大，请检查。',
        course_grade_empty: '成绩不能为空。',
        course_letter_invalid: '无效的字母等级（支持 A+ ~ F）。',
        course_percentage_invalid: '百分制成绩必须为有效数字。',
        course_percentage_out_of_range: '百分制成绩必须在 0 到 100 之间。',
        prior_gpa_empty: '开启累计模式时，已有 GPA 不能为空。',
        prior_gpa_invalid: '已有 GPA 必须为有效数字。',
        prior_gpa_out_of_range: '已有 GPA 必须在 0.0 到 4.0 之间。',
        prior_credits_empty: '开启累计模式时，已修总学分不能为空。',
        prior_credits_invalid: '已修总学分必须为有效数字。',
        prior_credits_non_positive: '已修总学分必须大于 0。',
        prior_credits_too_large: '已修总学分数值过大，请检查。',
      } as Record<GpaErrorCode, string>,
      copyHeading: 'GPA 计算结果',
      copySemester: '本学期 GPA',
      copyCumulative: '累计总 GPA',
      copyCredits: '总学分',
      copyQualityPoints: '总学分绩点',
      copyCoursesHeader: '课程明细：',
    }
  }, [language])

  const result = useMemo(
    () =>
      calculateGpa(courses, {
        enabled: cumulativeEnabled,
        priorGpa,
        priorCredits,
      }),
    [courses, cumulativeEnabled, priorGpa, priorCredits]
  )

  const courseErrorIds = useMemo(() => {
    const set = new Set<string>()
    if (!result.ok && 'errors' in result) {
      for (const err of result.errors) {
        if (err.courseId) set.add(err.courseId)
      }
    }
    return set
  }, [result])

  const handleGlobalModeSwitch = (nextMode: GradeMode) => {
    if (nextMode === globalGradeMode) return
    setGlobalGradeMode(nextMode)
    setCourses(prev =>
      prev.map(course => {
        if (course.gradeMode === nextMode) return course
        if (nextMode === 'percentage') {
          const mid = letterToMidpointPercent(course.grade)
          return {
            ...course,
            gradeMode: 'percentage',
            grade: mid !== null ? String(mid) : '85',
          }
        }
        const num = Number(course.grade.trim())
        const entry = Number.isFinite(num) ? percentageToGradeEntry(num) : null
        return {
          ...course,
          gradeMode: 'letter',
          grade: entry ? entry.letter : 'A',
        }
      })
    )
  }

  const handleCourseChange = (
    id: string,
    field: keyof Pick<CourseInput, 'name' | 'credits' | 'grade'>,
    value: string
  ) => {
    setCourses(prev =>
      prev.map(course => (course.id === id ? { ...course, [field]: value } : course))
    )
  }

  const handleAddCourse = () => {
    setCourses(prev => [
      ...prev,
      {
        id: createCourseId(),
        name: '',
        credits: '3',
        gradeMode: globalGradeMode,
        grade: globalGradeMode === 'letter' ? 'A' : '90',
      },
    ])
  }

  const handleRemoveCourse = (id: string) => {
    setCourses(prev => (prev.length <= 1 ? prev : prev.filter(c => c.id !== id)))
  }

  const handleApplyExample = (preset: ExamplePreset) => {
    setGlobalGradeMode(preset.gradeMode)
    setCumulativeEnabled(preset.cumulativeEnabled)
    setPriorGpa(preset.priorGpa)
    setPriorCredits(preset.priorCredits)
    setCourses(
      preset.courses.map(c => ({
        id: createCourseId(),
        name: c.name[langKey],
        credits: c.credits,
        gradeMode: preset.gradeMode,
        grade: preset.gradeMode === 'letter' ? c.letter : c.percentage,
      }))
    )
  }

  const handleReset = () => {
    setGlobalGradeMode('letter')
    setCumulativeEnabled(false)
    setPriorGpa('')
    setPriorCredits('')
    setCourses([
      {
        id: createCourseId(),
        name: '',
        credits: '3',
        gradeMode: 'letter',
        grade: 'A',
      },
      {
        id: createCourseId(),
        name: '',
        credits: '3',
        gradeMode: 'letter',
        grade: 'B+',
      },
      {
        id: createCourseId(),
        name: '',
        credits: '3',
        gradeMode: 'letter',
        grade: 'A-',
      },
    ])
  }

  const formatErrorMessage = (err: GpaValidationError): string => {
    const base = ui.errors[err.code]
    if (typeof err.courseIndex === 'number') {
      return `${ui.coursePrefix(err.courseIndex)}${base}`
    }
    return base
  }

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const lines: string[] = [
      ui.copyHeading,
      `${ui.copySemester}: ${formatGpa(result.semester.gpa, decimals)} / 4.00 (${ui.copyCredits}: ${formatCredits(result.semester.totalCredits)}, ${ui.copyQualityPoints}: ${formatCredits(result.semester.totalQualityPoints, 2)})`,
    ]
    if (result.cumulative) {
      const sign = result.cumulative.gpaDelta >= 0 ? '+' : ''
      lines.push(
        `${ui.copyCumulative}: ${formatGpa(result.cumulative.gpa, decimals)} / 4.00 (${ui.copyCredits}: ${formatCredits(result.cumulative.totalCredits)}, ${ui.deltaLabel}: ${sign}${formatGpa(result.cumulative.gpaDelta, decimals)})`
      )
    }
    lines.push('', ui.copyCoursesHeader)
    result.courses.forEach((c, idx) => {
      const label = c.name || ui.courseNamePlaceholder(idx)
      const gradeStr =
        c.gradeMode === 'percentage' ? `${c.rawGrade}% (${c.letterGrade})` : c.letterGrade
      lines.push(
        `- ${label}: ${formatCredits(c.credits)} ${ui.creditsUnit} × ${formatGpa(c.gradePoint, 1)} (${gradeStr}) = ${formatCredits(c.qualityPoints, 2)}`
      )
    })
    return lines.join('\n')
  }, [result, decimals, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Controls: Mode, Decimals, Quick Examples, Reset */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.gradeModeLabel}
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                <button
                  type="button"
                  onClick={() => handleGlobalModeSwitch('letter')}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                    globalGradeMode === 'letter'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.letterMode}
                </button>
                <button
                  type="button"
                  onClick={() => handleGlobalModeSwitch('percentage')}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                    globalGradeMode === 'percentage'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {ui.percentageMode}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">{ui.decimalsLabel}</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 p-0.5">
                  {[2, 3, 4].map(d => (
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {ui.examplesLabel}:
            </span>
            {EXAMPLES.map(ex => (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleApplyExample(ex)}
                className="px-2.5 py-1 text-xs rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {ui.exampleLabels[ex.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Result Summary Cards */}
        {result.ok ? (
          <div className={`grid gap-4 ${result.cumulative ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            {/* Semester GPA Card */}
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 dark:from-blue-950/40 dark:to-indigo-950/20 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                    <GraduationCap className="w-4 h-4" />
                    {ui.semesterGpaTitle}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                      {formatGpa(result.semester.gpa, decimals)}
                    </span>
                    <span className="text-sm font-mono text-gray-500 dark:text-gray-400">/ 4.00</span>
                    <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                      {result.semester.equivalentLetter}
                    </span>
                  </div>
                </div>
                {copyText && <CopyButton text={copyText} label={ui.copyResult} />}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-blue-200/60 dark:border-blue-800/50">
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.totalCreditsLabel}</div>
                  <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                    {formatCredits(result.semester.totalCredits)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.qualityPointsLabel}</div>
                  <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                    {formatCredits(result.semester.totalQualityPoints, 2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.courseCountLabel}</div>
                  <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                    {result.courses.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Cumulative GPA Card */}
            {result.cumulative && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/80 to-teal-50/50 dark:from-emerald-950/40 dark:to-teal-950/20 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      <Calculator className="w-4 h-4" />
                      {ui.cumulativeGpaTitle}
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                        {formatGpa(result.cumulative.gpa, decimals)}
                      </span>
                      <span className="text-sm font-mono text-gray-500 dark:text-gray-400">/ 4.00</span>
                      <span className="ml-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                        {result.cumulative.equivalentLetter}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-semibold ${
                      result.cumulative.gpaDelta >= 0
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                    }`}
                  >
                    {result.cumulative.gpaDelta >= 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    {result.cumulative.gpaDelta >= 0 ? '+' : ''}
                    {formatGpa(result.cumulative.gpaDelta, decimals)}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-emerald-200/60 dark:border-emerald-800/50">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.totalCreditsLabel}</div>
                    <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatCredits(result.cumulative.totalCredits)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.qualityPointsLabel}</div>
                    <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatCredits(result.cumulative.totalQualityPoints, 2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.priorSummaryLabel}</div>
                    <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatGpa(result.cumulative.priorGpa, 2)} ({formatCredits(result.cumulative.priorCredits)})
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 p-4">
            <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1 text-sm">
                <div className="font-semibold">{ui.validationTitle}</div>
                <ul className="list-disc list-inside space-y-0.5 text-xs sm:text-sm">
                  {('errors' in result ? result.errors : []).map((err, idx) => (
                    <li key={`${err.code}-${err.courseId ?? 'global'}-${idx}`}>
                      {formatErrorMessage(err)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Course Rows Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-500" />
              {ui.coursesTitle}
            </h2>
            <button
              type="button"
              onClick={handleAddCourse}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {ui.addCourse}
            </button>
          </div>

          {/* Desktop header */}
          <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-2 text-xs font-medium text-gray-500 dark:text-gray-400">
            <div className="col-span-4">{ui.courseNameHeader}</div>
            <div className="col-span-2">{ui.creditsHeader}</div>
            <div className="col-span-3">{ui.gradeHeader}</div>
            <div className="col-span-1 text-right">{ui.gpHeader}</div>
            <div className="col-span-1 text-right">{ui.qpHeader}</div>
            <div className="col-span-1" />
          </div>

          <div className="space-y-2.5">
            {courses.map((course, idx) => {
              const hasError = courseErrorIds.has(course.id)
              const evaluated = result.ok ? result.courses[idx] : undefined
              const previewEntry =
                course.gradeMode === 'percentage' && course.grade.trim() !== ''
                  ? percentageToGradeEntry(Number(course.grade))
                  : null

              return (
                <div
                  key={course.id}
                  className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 sm:p-2 rounded-lg border transition-colors ${
                    hasError
                      ? 'border-rose-300 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30'
                  }`}
                >
                  {/* Name */}
                  <div className="sm:col-span-4">
                    <label className="block sm:hidden text-xs text-gray-500 mb-1">
                      {ui.courseNameHeader}
                    </label>
                    <input
                      type="text"
                      value={course.name ?? ''}
                      onChange={e => handleCourseChange(course.id, 'name', e.target.value)}
                      placeholder={ui.courseNamePlaceholder(idx)}
                      className="w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Credits */}
                  <div className="sm:col-span-2">
                    <label className="block sm:hidden text-xs text-gray-500 mb-1">
                      {ui.creditsHeader}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={course.credits}
                      onChange={e => handleCourseChange(course.id, 'credits', e.target.value)}
                      placeholder={ui.creditsPlaceholder}
                      className="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Grade */}
                  <div className="sm:col-span-3">
                    <label className="block sm:hidden text-xs text-gray-500 mb-1">
                      {ui.gradeHeader}
                    </label>
                    {course.gradeMode === 'letter' ? (
                      <select
                        value={course.grade}
                        onChange={e => handleCourseChange(course.id, 'grade', e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-mono rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {GRADE_SCALE.map(entry => (
                          <option key={entry.letter} value={entry.letter}>
                            {entry.letter} ({entry.gradePoint.toFixed(1)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          value={course.grade}
                          onChange={e => handleCourseChange(course.id, 'grade', e.target.value)}
                          placeholder={ui.percentPlaceholder}
                          className="w-full px-3 py-1.5 pr-14 text-sm font-mono rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {previewEntry && (
                          <span className="absolute right-2 px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                            {previewEntry.letter}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Grade Point & Weighted Points */}
                  <div className="flex sm:contents items-center justify-between text-xs sm:text-sm font-mono text-gray-700 dark:text-gray-300 pt-1 sm:pt-0">
                    <div className="sm:col-span-1 sm:text-right">
                      <span className="sm:hidden text-gray-500 mr-1">{ui.gpHeader}:</span>
                      {evaluated ? evaluated.gradePoint.toFixed(1) : '—'}
                    </div>
                    <div className="sm:col-span-1 sm:text-right font-semibold">
                      <span className="sm:hidden text-gray-500 mr-1">{ui.qpHeader}:</span>
                      {evaluated ? formatCredits(evaluated.qualityPoints, 2) : '—'}
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveCourse(course.id)}
                        disabled={courses.length <= 1}
                        title={ui.removeCourse}
                        aria-label={ui.removeCourse}
                        className="p-1.5 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Cumulative GPA Toggle & Inputs */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.cumulativeTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.cumulativeToggle}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cumulativeEnabled}
              onClick={() => setCumulativeEnabled(v => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                cumulativeEnabled ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  cumulativeEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {cumulativeEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                  {ui.priorGpaLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  value={priorGpa}
                  onChange={e => setPriorGpa(e.target.value)}
                  placeholder={ui.priorGpaPlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                  {ui.priorCreditsLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={priorCredits}
                  onChange={e => setPriorCredits(e.target.value)}
                  placeholder={ui.priorCreditsPlaceholder}
                  className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Formula & Distribution */}
        {result.ok && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.formulaTitle}
              </h3>
              <div className="space-y-2 text-xs font-mono text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/60 p-3 rounded-lg">
                <div>{ui.formulaSemester}</div>
                <div className="text-blue-700 dark:text-blue-300 font-semibold">
                  = {formatCredits(result.semester.totalQualityPoints, 2)} /{' '}
                  {formatCredits(result.semester.totalCredits)} ={' '}
                  {formatGpa(result.semester.gpa, decimals)}
                </div>
                {result.cumulative && (
                  <div className="pt-2 mt-2 border-t border-gray-200 dark:border-gray-700 space-y-1">
                    <div>{ui.formulaCumulative}</div>
                    <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      = ({formatCredits(result.cumulative.priorQualityPoints, 2)} +{' '}
                      {formatCredits(result.semester.totalQualityPoints, 2)}) / (
                      {formatCredits(result.cumulative.priorCredits)} +{' '}
                      {formatCredits(result.semester.totalCredits)}) ={' '}
                      {formatGpa(result.cumulative.gpa, decimals)}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.distributionTitle}
              </h3>
              <div className="space-y-2">
                {result.distribution.map(item => {
                  const ratio =
                    result.semester.totalCredits > 0
                      ? (item.credits / result.semester.totalCredits) * 100
                      : 0
                  const barColor =
                    item.band === 'A'
                      ? 'bg-emerald-500'
                      : item.band === 'B'
                      ? 'bg-blue-500'
                      : item.band === 'C'
                      ? 'bg-amber-500'
                      : item.band === 'D'
                      ? 'bg-orange-500'
                      : 'bg-rose-500'
                  return (
                    <div key={item.band} className="flex items-center gap-3 text-xs">
                      <span className="w-6 font-mono font-bold text-gray-700 dark:text-gray-200">
                        {item.band}
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${barColor}`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <span className="w-28 text-right font-mono text-gray-600 dark:text-gray-400">
                        {item.courses} {ui.coursesUnit} · {formatCredits(item.credits)}{' '}
                        {ui.creditsUnit}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* 4.0 Scale Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {ui.scaleTitle}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {GRADE_SCALE.map(entry => (
              <div
                key={entry.letter}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-2.5 text-center"
              >
                <div className="text-sm font-bold font-mono text-gray-900 dark:text-white">
                  {entry.letter}
                </div>
                <div className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                  {entry.gradePoint.toFixed(1)}
                </div>
                <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                  {entry.letter === 'F'
                    ? '< 60%'
                    : entry.letter === 'A+'
                    ? '97–100%'
                    : `${entry.minPercent}–${Math.floor(entry.maxPercent)}%`}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{ui.scaleNote}</p>
        </div>
      </div>
    </ToolPage>
  )
}
