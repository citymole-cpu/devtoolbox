import { useState, useCallback, useMemo } from 'react'
import { Search, Tag, Hash, Replace, AlertCircle, Eraser, Sparkles } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { ToolGuide } from '../../components/ToolGuide'
import { useI18n } from '../../components/I18nProvider'
import { regexTesterTranslations } from '../../lib/i18n'
import {
  FLAG_LIST,
  REGEX_PRESETS,
  createDefaultFlags,
  evaluateRegex,
  flagsToString,
  parseFlagsString,
  type FlagsState,
  type RegexFlag,
  type RegexPreset,
  type RegexPresetId,
} from '../../lib/regexTester'

interface GroupStyle {
  mark: string
  badge: string
}

const FULL_MATCH_STYLE: GroupStyle = {
  mark: 'bg-amber-200/80 text-amber-950 dark:bg-amber-400/35 dark:text-amber-100',
  badge:
    'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40',
}

const CAPTURE_GROUP_STYLES: readonly GroupStyle[] = [
  {
    mark: 'bg-blue-200/85 text-blue-950 dark:bg-blue-500/40 dark:text-blue-100',
    badge:
      'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-500/40',
  },
  {
    mark: 'bg-emerald-200/85 text-emerald-950 dark:bg-emerald-500/40 dark:text-emerald-100',
    badge:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40',
  },
  {
    mark: 'bg-purple-200/85 text-purple-950 dark:bg-purple-500/40 dark:text-purple-100',
    badge:
      'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/20 dark:text-purple-200 dark:border-purple-500/40',
  },
  {
    mark: 'bg-rose-200/85 text-rose-950 dark:bg-rose-500/40 dark:text-rose-100',
    badge:
      'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/40',
  },
  {
    mark: 'bg-cyan-200/85 text-cyan-950 dark:bg-cyan-500/40 dark:text-cyan-100',
    badge:
      'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-200 dark:border-cyan-500/40',
  },
  {
    mark: 'bg-orange-200/85 text-orange-950 dark:bg-orange-500/40 dark:text-orange-100',
    badge:
      'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/40',
  },
]

function getGroupStyle(groupIndex: number): GroupStyle {
  if (groupIndex <= 0) {
    return FULL_MATCH_STYLE
  }
  return CAPTURE_GROUP_STYLES[(groupIndex - 1) % CAPTURE_GROUP_STYLES.length]
}

const PRESET_LABEL_KEYS: Record<
  RegexPresetId,
  | 'presetEmail'
  | 'presetUrl'
  | 'presetMobile'
  | 'presetDate'
  | 'presetIpv4'
  | 'presetChinese'
  | 'presetIdCard'
> = {
  email: 'presetEmail',
  url: 'presetUrl',
  mobile: 'presetMobile',
  date: 'presetDate',
  ipv4: 'presetIpv4',
  chinese: 'presetChinese',
  idCard: 'presetIdCard',
}

export default function RegexTester() {
  const { language } = useI18n()
  const s = regexTesterTranslations[language]

  const [pattern, setPattern] = useState('')
  const [testString, setTestString] = useState('')
  const [replacement, setReplacement] = useState('$1')
  const [flags, setFlags] = useState<FlagsState>(createDefaultFlags)
  const [activePresetId, setActivePresetId] = useState<RegexPresetId | null>(null)

  const flagString = useMemo(() => flagsToString(flags), [flags])

  const toggleFlag = useCallback((flag: RegexFlag) => {
    setActivePresetId(null)
    setFlags((prev) => ({ ...prev, [flag]: !prev[flag] }))
  }, [])

  const selectPreset = useCallback((preset: RegexPreset) => {
    setPattern(preset.pattern)
    setFlags(parseFlagsString(preset.flags))
    setTestString(preset.sampleText)
    setActivePresetId(preset.id)
  }, [])

  const evaluation = useMemo(
    () => evaluateRegex(pattern, flagString, testString, replacement),
    [pattern, flagString, testString, replacement]
  )

  const showResults = Boolean(testString && pattern && evaluation.valid)

  return (
    <ToolPage title={s.title} description={s.description}>
      <div className="space-y-4">
        {/* Quick presets with one-click sample fill */}
        <div className="card p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>{s.presets}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {REGEX_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                    isActive
                      ? 'bg-brand-600 text-white border-brand-600 dark:bg-brand-500 dark:border-brand-500'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-300 dark:border-gray-700'
                  }`}
                >
                  {s[PRESET_LABEL_KEYS[preset.id]]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Pattern & flags */}
        <div className="card p-4 space-y-3">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
            <Search className="w-4 h-4 text-brand-500" />
            <span>{s.pattern}</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-gray-400 dark:text-gray-500 text-lg font-mono select-none">/</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => {
                setActivePresetId(null)
                setPattern(e.target.value)
              }}
              className="flex-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              placeholder={s.patternPh}
              aria-label={s.pattern}
            />
            <span className="text-gray-400 dark:text-gray-500 text-lg font-mono select-none">/</span>
            <span className="text-gray-600 dark:text-gray-300 font-mono text-sm min-w-[44px] px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-center">
              {flagString || '—'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {s.flagsLabel}:
            </span>
            {FLAG_LIST.map((f) => (
              <label
                key={f}
                title={s.flagDesc[f]}
                className="flex items-center gap-1.5 cursor-pointer text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
              >
                <input
                  type="checkbox"
                  checked={flags[f]}
                  onChange={() => toggleFlag(f)}
                  className="rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-brand-600 focus:ring-brand-500"
                />
                <span className="font-mono font-semibold">{f}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">
                  ({s.flagDesc[f]})
                </span>
              </label>
            ))}
          </div>

          {!evaluation.valid && (
            <div
              role="alert"
              className="flex items-start gap-2 text-red-700 dark:text-red-300 text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                {s.errorTitle}: {evaluation.error}
              </span>
            </div>
          )}
        </div>

        {/* Test text */}
        <div className="card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {s.testText}
            </label>
            {testString && (
              <button
                type="button"
                onClick={() => setTestString('')}
                className="btn-ghost btn-sm text-xs inline-flex items-center gap-1"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>{s.clearText}</span>
              </button>
            )}
          </div>
          <textarea
            value={testString}
            onChange={(e) => setTestString(e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 min-h-[120px] resize-y"
            placeholder={s.testTextPh}
            aria-label={s.testText}
          />
        </div>

        {/* Highlighted result + capture group legend */}
        {showResults && (
          <div className="card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <Tag className="w-4 h-4 text-brand-500" />
                <span>{s.highlight}</span>
                <CopyButton text={testString} />
              </div>

              {evaluation.usedGroups.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-gray-500 dark:text-gray-400 mr-1">{s.legendTitle}:</span>
                  {evaluation.usedGroups.map((groupIdx) => {
                    const style = getGroupStyle(groupIdx)
                    return (
                      <span
                        key={groupIdx}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono ${style.badge}`}
                      >
                        <span className="font-semibold">${groupIdx}</span>
                        <span className="font-sans">
                          {groupIdx === 0 ? s.fullMatchLabel : `${s.groupLabel} ${groupIdx}`}
                        </span>
                      </span>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-3 font-mono text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-all leading-relaxed">
              {evaluation.segments.map((seg, idx) => {
                if (!seg.isMatch) {
                  return <span key={idx}>{seg.text}</span>
                }
                const groupIdx = seg.groupIndex ?? 0
                const style = getGroupStyle(groupIdx)
                const title =
                  groupIdx === 0
                    ? `#${(seg.matchIndex ?? 0) + 1} · $0 (${s.fullMatchLabel})`
                    : `#${(seg.matchIndex ?? 0) + 1} · $${groupIdx} (${s.groupLabel} ${groupIdx})`

                if (seg.text === '') {
                  return (
                    <mark
                      key={idx}
                      title={title}
                      className={`inline-block px-1 mx-0.5 rounded text-xs font-semibold ${style.mark}`}
                    >
                      ∅
                    </mark>
                  )
                }

                return (
                  <mark key={idx} title={title} className={`rounded px-0.5 ${style.mark}`}>
                    {seg.text}
                  </mark>
                )
              })}
            </div>
          </div>
        )}

        {/* Match results table */}
        {showResults && (
          <div className="card p-4 space-y-3">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Hash className="w-4 h-4 text-brand-500" />
              <span>{s.matches}</span>
              <span className="text-brand-600 dark:text-brand-400 font-semibold">
                ({evaluation.matches.length} {s.matchUnit})
              </span>
            </div>

            {evaluation.matches.length > 0 ? (
              <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300">
                      <th className="px-3 py-2 text-left font-medium">{s.colNo}</th>
                      <th className="px-3 py-2 text-left font-medium">{s.colMatch}</th>
                      <th className="px-3 py-2 text-left font-medium whitespace-nowrap">
                        {s.colRange}
                      </th>
                      <th className="px-3 py-2 text-left font-medium">{s.colGroups}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {evaluation.matches.map((m, i) => (
                      <tr
                        key={i}
                        className="text-gray-800 dark:text-gray-200 hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400 font-mono">
                          {i + 1}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          <div className="flex items-center gap-2">
                            {m.match ? (
                              <span
                                className={`px-1.5 py-0.5 rounded border text-xs break-all ${FULL_MATCH_STYLE.badge}`}
                              >
                                {m.match}
                              </span>
                            ) : (
                              <span className="text-xs italic text-gray-400 dark:text-gray-500">
                                {s.emptyMatch}
                              </span>
                            )}
                            <CopyButton text={m.match} />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-gray-600 dark:text-gray-300 font-mono whitespace-nowrap">
                          {m.index} – {m.endIndex}
                        </td>
                        <td className="px-3 py-2 font-mono">
                          {m.captureGroups.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {m.captureGroups.map((cg) => {
                                const style = getGroupStyle(cg.groupIndex)
                                const rangeTip =
                                  cg.start !== null && cg.end !== null
                                    ? `${cg.start} – ${cg.end}`
                                    : undefined
                                return (
                                  <span
                                    key={cg.groupIndex}
                                    title={rangeTip}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs ${style.badge}`}
                                  >
                                    <span className="font-semibold">${cg.groupIndex}:</span>
                                    <span className="break-all">
                                      {cg.value ?? s.undefinedGroup}
                                    </span>
                                  </span>
                                )
                              })}
                            </div>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-gray-500 dark:text-gray-400 text-sm bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-3">
                {s.noMatch}
              </div>
            )}
          </div>
        )}

        {/* Replace preview */}
        {showResults && (
          <div className="card p-4 space-y-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Replace className="w-4 h-4 text-brand-500" />
              <span>{s.replacement}</span>
            </label>
            <input
              type="text"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              placeholder={s.replacementPh}
              aria-label={s.replacement}
            />
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {s.replaceResult}
              </span>
              <CopyButton text={evaluation.replaceResult} />
            </div>
            <div className="bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 rounded-lg px-4 py-3 font-mono text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-all">
              {evaluation.replaceResult}
            </div>
          </div>
        )}
      </div>
      <ToolGuide toolId="regex-tester" />
    </ToolPage>
  )
}
