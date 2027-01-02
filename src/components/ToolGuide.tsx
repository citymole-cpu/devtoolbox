import { BookOpen, Code2, HelpCircle } from 'lucide-react'
import { useI18n } from './I18nProvider'
import { CopyButton } from './CopyButton'
import toolGuidesData from '../data/toolGuides.json'

type GuideLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface GuideFaq {
  q: string
  a: string
}

interface GuideExample {
  title: string
  description: string
  input: string
  output: string
}

interface GuideLocaleContent {
  steps: string[]
  faqs: GuideFaq[]
  example: GuideExample
}

interface ToolGuideEntry {
  relatedToolIds: string[]
  locales: Record<GuideLocale, GuideLocaleContent>
}

export type ToolGuideId = keyof typeof toolGuidesData

const guides = toolGuidesData as Record<string, ToolGuideEntry>

const LABELS: Record<
  GuideLocale,
  {
    stepsTitle: string
    exampleTitle: string
    inputLabel: string
    outputLabel: string
    faqTitle: string
  }
> = {
  'zh-CN': {
    stepsTitle: '使用说明',
    exampleTitle: '示例',
    inputLabel: '输入示例',
    outputLabel: '预期输出',
    faqTitle: '常见问题（FAQ）',
  },
  'en-US': {
    stepsTitle: 'How to Use',
    exampleTitle: 'Example',
    inputLabel: 'Sample Input',
    outputLabel: 'Expected Output',
    faqTitle: 'Frequently Asked Questions',
  },
  'ja-JP': {
    stepsTitle: '使い方',
    exampleTitle: 'サンプル',
    inputLabel: '入力例',
    outputLabel: '出力結果の例',
    faqTitle: 'よくある質問（FAQ）',
  },
}

interface ToolGuideProps {
  toolId: ToolGuideId
}

export function ToolGuide({ toolId }: ToolGuideProps) {
  const { language } = useI18n()
  const entry = guides[toolId]
  if (!entry) return null

  const lang: GuideLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const content = entry.locales[lang]
  const labels = LABELS[lang]

  return (
    <section className="mt-8 flex flex-col gap-6">
      {/* Steps & Example */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {labels.stepsTitle}
            </h2>
          </div>
          <ol className="space-y-3 text-sm text-gray-600 dark:text-gray-300 leading-relaxed list-decimal list-inside">
            {content.steps.map((step, index) => (
              <li key={index} className="marker:font-semibold marker:text-brand-600 dark:marker:text-brand-400">
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="card p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {labels.exampleTitle}：{content.example.title}
            </h2>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {content.example.description}
          </p>
          <div className="space-y-3">
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 dark:border-gray-800 bg-gray-100/70 dark:bg-gray-900">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {labels.inputLabel}
                </span>
                <CopyButton text={content.example.input} />
              </div>
              <pre className="p-3 text-xs font-mono text-gray-800 dark:text-gray-200 overflow-x-auto whitespace-pre-wrap break-all">
                {content.example.input}
              </pre>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-200 dark:border-gray-800 bg-gray-100/70 dark:bg-gray-900">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {labels.outputLabel}
                </span>
                <CopyButton text={content.example.output} />
              </div>
              <pre className="p-3 text-xs font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                {content.example.output}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {labels.faqTitle}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {content.faqs.map((item, index) => (
            <div
              key={index}
              className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-4"
            >
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1.5">
                {item.q}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default ToolGuide
