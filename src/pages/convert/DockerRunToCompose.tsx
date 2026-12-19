import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, RotateCcw, Sparkles, Terminal, Trash2 } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  convertDockerRunToCompose,
  DOCKER_RUN_EXAMPLES,
  type DockerRunErrorCode,
} from '../../lib/dockerRunToCompose'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      inputTitle: 'docker run Command',
      inputPlaceholder: 'Paste a docker run command (supports \\ line continuations and quotes)...',
      examplesLabel: 'Examples',
      exampleNames: {
        'nginx-web': 'Nginx Web Service',
        'postgres-advanced': 'PostgreSQL + Volumes & Limits',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      outputTitle: 'docker-compose.yml',
      copyYaml: 'Copy YAML',
      summaryService: 'Service',
      summaryImage: 'Image',
      summaryPorts: 'Ports',
      summaryVolumes: 'Volumes',
      summaryEnv: 'Env',
      summaryDetached: 'Detached (-d)',
      summaryCommand: 'Command',
      detachedHint: 'Use `docker compose up -d` to run in background.',
      unsupportedTitle: 'Unrecognized / Manual Flags',
      unsupportedDesc:
        'The following arguments were not automatically mapped to docker-compose.yml and were preserved here so nothing is silently dropped. Please review and configure them manually if needed:',
      allMapped: 'All flags were mapped cleanly to docker-compose.yml.',
      supportedTitle: 'Supported docker run Flags',
      supportedBody:
        'Supports backslash line continuations, single/double quotes, and common flags including --name, -p/--publish, -v/--volume (with automatic top-level named volumes), -e/--env, --env-file, --restart, --network/--net, -d/-i/-t, --privileged, -u/--user, -w/--workdir, --entrypoint, -h/--hostname, --add-host, -l/--label, --cap-add/--cap-drop, -m/--memory, --cpus, --shm-size, --dns, --expose, --device, --tmpfs, --log-driver/--log-opt, and --health-*.',
      errors: {
        EMPTY_INPUT: 'Please paste a docker run command to convert.',
        UNCLOSED_QUOTE: 'Unclosed quote detected in the command. Please check matching single or double quotes.',
        NOT_DOCKER_RUN: 'Command must start with "docker run" (or "docker container run", optionally prefixed with "sudo").',
        MISSING_IMAGE: 'No Docker image name was found in the command.',
        MISSING_OPTION_VALUE: 'Flag is missing its required value.',
      } as Record<DockerRunErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      inputTitle: 'docker run コマンド',
      inputPlaceholder: 'docker run コマンドを貼り付けてください（バックスラッシュ改行・引用符に対応）...',
      examplesLabel: 'サンプル',
      exampleNames: {
        'nginx-web': 'Nginx Web サービス',
        'postgres-advanced': 'PostgreSQL（ボリューム・制限付き）',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      outputTitle: 'docker-compose.yml',
      copyYaml: 'YAML をコピー',
      summaryService: 'サービス名',
      summaryImage: 'イメージ',
      summaryPorts: 'ポート',
      summaryVolumes: 'ボリューム',
      summaryEnv: '環境変数',
      summaryDetached: 'バックグラウンド (-d)',
      summaryCommand: 'コマンド',
      detachedHint: 'バックグラウンド起動時は `docker compose up -d` を使用してください。',
      unsupportedTitle: '未対応・手動確認が必要なオプション',
      unsupportedDesc:
        '以下のオプションは自動変換されず、見落とし防止のためここに一覧表示しています。必要に応じて手動で docker-compose.yml に追記してください：',
      allMapped: 'すべてのオプションが docker-compose.yml に変換されました。',
      supportedTitle: '対応している主な docker run オプション',
      supportedBody:
        'バックスラッシュ改行・単一/二重引用符に対応。--name、-p/--publish、-v/--volume（名前付きボリュームのトップレベル宣言を含む）、-e/--env、--env-file、--restart、--network/--net、-d/-i/-t、--privileged、-u/--user、-w/--workdir、--entrypoint、-h/--hostname、--add-host、-l/--label、--cap-add/--cap-drop、-m/--memory、--cpus、--shm-size、--dns、--expose、--device、--tmpfs、--log-driver/--log-opt、--health-* などをサポートします。',
      errors: {
        EMPTY_INPUT: '変換する docker run コマンドを入力してください。',
        UNCLOSED_QUOTE: '引用符が閉じられていません。シングルクォートまたはダブルクォートの対応を確認してください。',
        NOT_DOCKER_RUN: 'コマンドは "docker run"（または "docker container run"、先頭に "sudo" 可）で始まる必要があります。',
        MISSING_IMAGE: 'コマンド内に Docker イメージ名が見つかりませんでした。',
        MISSING_OPTION_VALUE: 'オプションに必要な値が不足しています。',
      } as Record<DockerRunErrorCode, string>,
    }
  }

  return {
    inputTitle: 'docker run 命令',
    inputPlaceholder: '粘贴 docker run 命令（支持反斜杠 \\ 续行与单/双引号）...',
    examplesLabel: '快捷示例',
    exampleNames: {
      'nginx-web': '示例 1：Nginx Web 服务',
      'postgres-advanced': '示例 2：PostgreSQL 全参数',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    outputTitle: 'docker-compose.yml',
    copyYaml: '复制 YAML',
    summaryService: '服务名',
    summaryImage: '镜像',
    summaryPorts: '端口映射',
    summaryVolumes: '卷挂载',
    summaryEnv: '环境变量',
    summaryDetached: '后台运行 (-d)',
    summaryCommand: '容器命令',
    detachedHint: 'Compose 中请使用 `docker compose up -d` 后台启动。',
    unsupportedTitle: '未识别 / 需手动处理的参数',
    unsupportedDesc:
      '以下参数未能自动映射为 Compose 字段，已单独列出避免静默丢弃，请按需手动补充到 docker-compose.yml：',
    allMapped: '所有参数均已完整映射为 docker-compose.yml。',
    supportedTitle: '支持的常用 docker run 参数',
    supportedBody:
      '支持反斜杠续行与单/双引号解析；覆盖 --name、-p/--publish、-v/--volume（自动声明顶层命名卷）、-e/--env、--env-file、--restart、--network/--net、-d/-i/-t、--privileged、-u/--user、-w/--workdir、--entrypoint、-h/--hostname、--add-host、-l/--label、--cap-add/--cap-drop、-m/--memory、--cpus、--shm-size、--dns、--expose、--device、--tmpfs、--log-driver/--log-opt、--health-* 等参数，并准确分离镜像名与容器启动命令。',
    errors: {
      EMPTY_INPUT: '请输入或粘贴一条 docker run 命令。',
      UNCLOSED_QUOTE: '检测到未闭合的引号，请检查单引号或双引号是否成对。',
      NOT_DOCKER_RUN: '命令必须以 "docker run"（或 "docker container run"，可带 "sudo" 前缀）开头。',
      MISSING_IMAGE: '未在命令中检测到 Docker 镜像名，请检查参数与镜像位置。',
      MISSING_OPTION_VALUE: '参数缺少必需的值。',
    } as Record<DockerRunErrorCode, string>,
  }
}

export default function DockerRunToCompose() {
  const { language } = useI18n()
  const copy = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<string>(DOCKER_RUN_EXAMPLES[0].command)

  const result = useMemo(() => convertDockerRunToCompose(input), [input])

  const handleReset = () => {
    setInput(DOCKER_RUN_EXAMPLES[0].command)
  }

  const handleClear = () => {
    setInput('')
  }

  const failureResult = !result.ok && 'errorCode' in result ? result : null
  const successResult = result.ok && 'yaml' in result ? result : null

  const errorMessage = failureResult
    ? `${copy.errors[failureResult.errorCode]}${failureResult.errorDetail ? ` (${failureResult.errorDetail})` : ''}`
    : null

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Toolbar & Examples */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-brand-500" />
              <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                {copy.inputTitle}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {copy.examplesLabel}:
              </span>
              {DOCKER_RUN_EXAMPLES.map(example => (
                <button
                  key={example.id}
                  type="button"
                  onClick={() => setInput(example.command)}
                  className="btn-secondary btn-sm text-xs"
                >
                  {copy.exampleNames[example.id] ?? example.id}
                </button>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm text-xs inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.reset}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost btn-sm text-xs inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {copy.clear}
              </button>
            </div>
          </div>

          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            rows={8}
            spellCheck={false}
            placeholder={copy.inputPlaceholder}
            className="input font-mono text-sm leading-relaxed resize-y min-h-[160px]"
          />
        </div>

        {/* Error Alert */}
        {failureResult && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <div className="font-medium">{errorMessage}</div>
              <div className="text-xs opacity-80 font-mono">Error Code: {failureResult.errorCode}</div>
            </div>
          </div>
        )}

        {/* Output Section */}
        {successResult && (
          <>
            {/* Parsed Summary Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryService}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100 truncate" title={successResult.summary.serviceName}>
                  {successResult.summary.serviceName}
                </div>
              </div>
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryImage}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-brand-600 dark:text-brand-400 truncate" title={successResult.summary.image}>
                  {successResult.summary.image}
                </div>
              </div>
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryPorts}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {successResult.summary.portsCount}
                </div>
              </div>
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryVolumes}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {successResult.summary.volumesCount}
                </div>
              </div>
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryEnv}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {successResult.summary.envCount}
                </div>
              </div>
              <div className="card p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.summaryCommand}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100 truncate" title={successResult.summary.command.join(' ') || '-'}>
                  {successResult.summary.command.length > 0 ? successResult.summary.command.join(' ') : '-'}
                </div>
              </div>
            </div>

            {/* YAML Result Card */}
            <div className="card p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {copy.outputTitle}
                  </span>
                  {successResult.summary.detached && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                      {copy.summaryDetached}
                    </span>
                  )}
                </div>
                <CopyButton text={successResult.yaml} label={copy.copyYaml} />
              </div>

              <pre className="rounded-xl bg-gray-950 text-gray-100 p-4 overflow-x-auto font-mono text-sm leading-relaxed border border-gray-800">
                <code>{successResult.yaml}</code>
              </pre>

              {successResult.summary.detached && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.detachedHint}</p>
              )}
            </div>

            {/* Unsupported / Unrecognized Flags Warning Card */}
            {successResult.unsupportedFlags.length > 0 ? (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {copy.unsupportedTitle} ({successResult.unsupportedFlags.length})
                  </span>
                </div>
                <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed">
                  {copy.unsupportedDesc}
                </p>
                <div className="flex flex-wrap gap-2">
                  {successResult.unsupportedFlags.map((item, index) => (
                    <code
                      key={`${item.raw}-${index}`}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 font-mono text-xs border border-amber-200 dark:border-amber-800"
                    >
                      {item.raw}
                    </code>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20 px-4 py-3 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{copy.allMapped}</span>
              </div>
            )}
          </>
        )}

        {/* Supported Flags Info Card */}
        <div className="card p-5 flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {copy.supportedTitle}
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {copy.supportedBody}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
