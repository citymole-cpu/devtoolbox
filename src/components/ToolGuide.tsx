import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Code2, HelpCircle, Link2 } from 'lucide-react'
import { getToolById, type ToolInfo } from '../lib/toolRegistry'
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
    relatedTitle: string
  }
> = {
  'zh-CN': {
    stepsTitle: '使用说明',
    exampleTitle: '示例',
    inputLabel: '输入示例',
    outputLabel: '预期输出',
    faqTitle: '常见问题（FAQ）',
    relatedTitle: '相关工具',
  },
  'en-US': {
    stepsTitle: 'How to Use',
    exampleTitle: 'Example',
    inputLabel: 'Sample Input',
    outputLabel: 'Expected Output',
    faqTitle: 'Frequently Asked Questions',
    relatedTitle: 'Related Tools',
  },
  'ja-JP': {
    stepsTitle: '使い方',
    exampleTitle: 'サンプル',
    inputLabel: '入力例',
    outputLabel: '出力結果の例',
    faqTitle: 'よくある質問（FAQ）',
    relatedTitle: '関連ツール',
  },
}

interface ToolGuideProps {
  toolId: ToolGuideId
}

export function ToolGuide({ toolId }: ToolGuideProps) {
  const { language, getToolName, getToolDesc } = useI18n()
  const entry = guides[toolId]
  if (!entry) return null

  const lang: GuideLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const content = entry.locales[lang]
  const labels = LABELS[lang]

  const relatedTools = entry.relatedToolIds
    .map(id => getToolById(id))
    .filter((tool): tool is ToolInfo => Boolean(tool))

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

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Link2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {labels.relatedTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {relatedTools.map(tool => {
              const ToolIcon = tool.icon
              const targetPath = tool.path.endsWith('/') ? tool.path : `${tool.path}/`
              return (
                <Link
                  key={tool.id}
                  to={targetPath}
                  className="group flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-brand-50/40 dark:hover:bg-brand-950/30 transition-colors"
                >
                  <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors flex-shrink-0">
                    <ToolIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-brand-700 dark:group-hover:text-brand-300 truncate">
                        {getToolName(tool)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-500 flex-shrink-0" />
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                      {getToolDesc(tool)}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

export default ToolGuide
