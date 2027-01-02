import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Link2 } from 'lucide-react'
import { categories, getToolById, type ToolInfo } from '../lib/toolRegistry'
import { useI18n } from './I18nProvider'
import toolGuidesData from '../data/toolGuides.json'

interface ToolGuideRelatedEntry {
  relatedToolIds?: string[]
}

const guides = toolGuidesData as Record<string, ToolGuideRelatedEntry>

const RELATED_TITLE: Record<'zh-CN' | 'en-US' | 'ja-JP', string> = {
  'zh-CN': '相关工具',
  'en-US': 'Related tools',
  'ja-JP': '関連ツール',
}

/**
 * 与 scripts/prerender-seo.mjs 保持一致的选链逻辑：
 * 1. 若 toolGuides.json 中有该工具条目，优先使用其 relatedToolIds；
 * 2. 否则按同分类 + 小写共享关键词数降序 + registry 原顺序取前 count（默认 8）个；
 * 3. 过滤自链与重复路径。
 */
export function getRelatedTools(tool: ToolInfo, count = 8): ToolInfo[] {
  const seen = new Set<string>([tool.path])
  const guideIds = guides[tool.id]?.relatedToolIds

  if (Array.isArray(guideIds) && guideIds.length > 0) {
    const curated: ToolInfo[] = []
    for (const id of guideIds) {
      const target = getToolById(id)
      if (!target || target.id === tool.id || seen.has(target.path)) continue
      seen.add(target.path)
      curated.push(target)
    }
    if (curated.length > 0) return curated
  }

  const category = categories.find(c => c.tools.some(t => t.path === tool.path))
  if (!category) return []

  const kw = new Set(tool.keywords.map(k => k.toLowerCase()))
  const scored = category.tools
    .filter(o => o.path !== tool.path && o.id !== tool.id)
    .map((o, i) => ({
      tool: o,
      index: i,
      score: o.keywords.filter(k => kw.has(k.toLowerCase())).length,
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)

  const result: ToolInfo[] = []
  for (const item of scored) {
    if (seen.has(item.tool.path)) continue
    seen.add(item.tool.path)
    result.push(item.tool)
    if (result.length >= count) break
  }
  return result
}

interface RelatedToolsProps {
  tool: ToolInfo
}

export function RelatedTools({ tool }: RelatedToolsProps) {
  const { language, getToolName, getToolDesc } = useI18n()
  const relatedTools = useMemo(() => getRelatedTools(tool, 8), [tool])

  if (relatedTools.length === 0) return null

  const lang =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const title = RELATED_TITLE[lang]

  return (
    <section className="card p-6" aria-label={title}>
      <div className="flex items-center gap-2 mb-4">
        <Link2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          {title}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {relatedTools.map(item => {
          const ToolIcon = item.icon
          const targetPath = item.path.endsWith('/') ? item.path : `${item.path}/`
          return (
            <Link
              key={item.id}
              to={targetPath}
              className="group flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-brand-50/40 dark:hover:bg-brand-950/30 transition-colors"
            >
              <div className="p-2 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors flex-shrink-0">
                <ToolIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-brand-700 dark:group-hover:text-brand-300 truncate">
                    {getToolName(item)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-500 flex-shrink-0" />
                </div>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                  {getToolDesc(item)}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default RelatedTools
