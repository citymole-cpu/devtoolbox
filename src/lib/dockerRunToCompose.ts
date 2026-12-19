export type DockerRunErrorCode =
  | 'EMPTY_INPUT'
  | 'UNCLOSED_QUOTE'
  | 'NOT_DOCKER_RUN'
  | 'MISSING_IMAGE'
  | 'MISSING_OPTION_VALUE'

export interface UnsupportedFlag {
  flag: string
  value?: string
  raw: string
}

export interface DockerRunParseSummary {
  serviceName: string
  image: string
  containerName?: string
  command: string[]
  detached: boolean
  portsCount: number
  volumesCount: number
  envCount: number
  networksCount: number
  unsupportedCount: number
}

export interface DockerRunToComposeSuccess {
  ok: true
  yaml: string
  serviceName: string
  image: string
  command: string[]
  unsupportedFlags: UnsupportedFlag[]
  namedVolumes: string[]
  externalNetworks: string[]
  summary: DockerRunParseSummary
}

export interface DockerRunToComposeFailure {
  ok: false
  errorCode: DockerRunErrorCode
  errorDetail?: string
}

export type DockerRunToComposeResult =
  | DockerRunToComposeSuccess
  | DockerRunToComposeFailure

export interface DockerRunExample {
  id: string
  command: string
}

export const DOCKER_RUN_EXAMPLES: DockerRunExample[] = [
  {
    id: 'nginx-web',
    command: `docker run -d \\
  --name my-nginx \\
  -p 8080:80 \\
  -p 8443:443 \\
  -v ./html:/usr/share/nginx/html:ro \\
  -v ./nginx.conf:/etc/nginx/nginx.conf:ro \\
  -e TZ=Asia/Shanghai \\
  -e NGINX_HOST=example.com \\
  --restart unless-stopped \\
  --network web-net \\
  --memory 512m \\
  --cpus 1.5 \\
  --label "com.example.env=production" \\
  nginx:1.27-alpine \\
  nginx -g "daemon off;"`,
  },
  {
    id: 'postgres-advanced',
    command: `docker run -d \\
  --name app-postgres \\
  -p 127.0.0.1:5432:5432 \\
  -v pgdata:/var/lib/postgresql/data \\
  -e POSTGRES_DB=mydb \\
  -e POSTGRES_USER=postgres \\
  -e "POSTGRES_PASSWORD=change_me_in_env" \\
  --env-file .env.local \\
  --user 999:999 \\
  -w /var/lib/postgresql \\
  --hostname db-primary \\
  --add-host host.docker.internal:host-gateway \\
  --cap-add SYS_NICE \\
  --restart always \\
  --shm-size 256m \\
  postgres:16-alpine`,
  },
]

interface TokenizeSuccess {
  ok: true
  tokens: string[]
}

interface TokenizeFailure {
  ok: false
  errorCode: 'EMPTY_INPUT' | 'UNCLOSED_QUOTE'
  errorDetail?: string
}

/**
 * Shell-style tokenizer supporting:
 * - backslash line continuations (`\` + newline)
 * - single quotes `'...'` (literal)
 * - double quotes `"..."` (escaped `\"`, `\\`, `\$`, `` \` ``, line continuation)
 * - unquoted backslash escapes
 */
export function tokenizeDockerCommand(input: string): TokenizeSuccess | TokenizeFailure {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  const tokens: string[] = []
  let current = ''
  let hasToken = false
  let quote: "'" | '"' | null = null
  let i = 0

  while (i < trimmed.length) {
    const ch = trimmed[i]

    if (quote === "'") {
      if (ch === "'") {
        quote = null
        i += 1
      } else {
        current += ch
        i += 1
      }
      continue
    }

    if (quote === '"') {
      if (ch === '\\') {
        const next = trimmed[i + 1]
        if (next === '\r' && trimmed[i + 2] === '\n') {
          i += 3
          continue
        }
        if (next === '\n') {
          i += 2
          continue
        }
        if (next === '"' || next === '\\' || next === '$' || next === '`') {
          current += next
          i += 2
          continue
        }
        current += ch
        i += 1
        continue
      }
      if (ch === '"') {
        quote = null
        i += 1
      } else {
        current += ch
        i += 1
      }
      continue
    }

    // Outside quotes
    if (ch === '\\') {
      const next = trimmed[i + 1]
      if (next === '\r' && trimmed[i + 2] === '\n') {
        i += 3
        continue
      }
      if (next === '\n') {
        i += 2
        continue
      }
      if (next !== undefined) {
        current += next
        hasToken = true
        i += 2
        continue
      }
      current += ch
      hasToken = true
      i += 1
      continue
    }

    if (ch === "'" || ch === '"') {
      quote = ch
      hasToken = true
      i += 1
      continue
    }

    if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current)
        current = ''
        hasToken = false
      }
      i += 1
      continue
    }

    current += ch
    hasToken = true
    i += 1
  }

  if (quote !== null) {
    return { ok: false, errorCode: 'UNCLOSED_QUOTE', errorDetail: quote }
  }

  if (hasToken) {
    tokens.push(current)
  }

  if (tokens.length === 0) {
    return { ok: false, errorCode: 'EMPTY_INPUT' }
  }

  return { ok: true, tokens }
}

/**
 * Derive a valid Docker Compose service name from `--name` or image reference.
 */
export function sanitizeServiceName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
  return cleaned || 'app'
}

export function extractServiceNameFromImage(image: string): string {
  // Strip digest (@sha256:...)
  let base = image.split('@')[0]
  // Strip tag (:tag) only after the last slash (so registry:5000/org/app keeps app)
  const lastSlash = base.lastIndexOf('/')
  const lastSegment = lastSlash >= 0 ? base.slice(lastSlash + 1) : base
  const colonIdx = lastSegment.indexOf(':')
  const withoutTag = colonIdx >= 0 ? lastSegment.slice(0, colonIdx) : lastSegment
  return sanitizeServiceName(withoutTag)
}

function isNamedVolumeSource(source: string): boolean {
  if (!source) return false
  if (source.startsWith('/') || source.startsWith('.') || source.startsWith('~') || source.startsWith('$')) {
    return false
  }
  // Windows path like C:\... or C:/...
  if (/^[a-zA-Z]:[\\/]/.test(source)) {
    return false
  }
  if (source.includes('/') || source.includes('\\')) {
    return false
  }
  return true
}

function extractNamedVolume(volumeSpec: string): string | null {
  // Split by ':' but beware Windows drive letters like C:\foo:/bar
  if (/^[a-zA-Z]:[\\/]/.test(volumeSpec)) {
    return null
  }
  const colonIdx = volumeSpec.indexOf(':')
  if (colonIdx <= 0) {
    return null
  }
  const source = volumeSpec.slice(0, colonIdx)
  return isNamedVolumeSource(source) ? source : null
}

function parseBooleanValue(val: string | undefined, defaultVal = true): boolean {
  if (val === undefined) return defaultVal
  const lower = val.trim().toLowerCase()
  if (lower === 'false' || lower === '0' || lower === 'no') return false
  return true
}

const KNOWN_VALUE_FLAGS = new Set([
  '--name',
  '-p',
  '--publish',
  '-v',
  '--volume',
  '-e',
  '--env',
  '--env-file',
  '--restart',
  '--network',
  '--net',
  '-u',
  '--user',
  '-w',
  '--workdir',
  '--entrypoint',
  '-h',
  '--hostname',
  '--add-host',
  '-l',
  '--label',
  '--cap-add',
  '--cap-drop',
  '-m',
  '--memory',
  '--cpus',
  '--memory-reservation',
  '--shm-size',
  '--dns',
  '--expose',
  '--device',
  '--tmpfs',
  '--pid',
  '--ipc',
  '--platform',
  '--pull',
  '--stop-signal',
  '--stop-grace-period',
  '--log-driver',
  '--log-opt',
  '--health-cmd',
  '--health-interval',
  '--health-timeout',
  '--health-retries',
  '--health-start-period',
])

const KNOWN_UNSUPPORTED_BOOLEAN_FLAGS = new Set([
  '--rm',
  '-P',
  '--publish-all',
  '--oom-kill-disable',
  '--no-healthcheck',
  '--sig-proxy',
  '--disable-content-trust',
])

const KNOWN_UNSUPPORTED_VALUE_FLAGS = new Set([
  '--mount',
  '--ulimit',
  '--sysctl',
  '--security-opt',
  '--cgroup-parent',
  '--cidfile',
  '--cpu-shares',
  '-c',
  '--cpu-period',
  '--cpu-quota',
  '--cpuset-cpus',
  '--cpuset-mems',
  '--blkio-weight',
  '--dns-opt',
  '--dns-search',
  '--domainname',
  '--group-add',
  '--ip',
  '--ip6',
  '--isolation',
  '--kernel-memory',
  '--label-file',
  '--link',
  '--mac-address',
  '--memory-swap',
  '--memory-swappiness',
  '--network-alias',
  '--oom-score-adj',
  '--pids-limit',
  '--runtime',
  '--storage-opt',
  '--userns',
  '--uts',
  '--volume-driver',
  '--volumes-from',
  '-a',
  '--attach',
])

const BUILTIN_NETWORK_MODES = new Set(['host', 'none', 'bridge'])

interface ServiceConfig {
  image: string
  container_name?: string
  restart?: string
  ports: string[]
  expose: string[]
  volumes: string[]
  environment: string[]
  env_file: string[]
  network_mode?: string
  networks: string[]
  privileged?: boolean
  read_only?: boolean
  init?: boolean
  stdin_open?: boolean
  tty?: boolean
  user?: string
  working_dir?: string
  entrypoint?: string
  hostname?: string
  extra_hosts: string[]
  labels: string[]
  cap_add: string[]
  cap_drop: string[]
  dns: string[]
  devices: string[]
  tmpfs: string[]
  shm_size?: string
  pid?: string
  ipc?: string
  platform?: string
  pull_policy?: string
  stop_signal?: string
  stop_grace_period?: string
  memoryLimit?: string
  memoryReservation?: string
  cpusLimit?: string
  loggingDriver?: string
  loggingOptions: Record<string, string>
  healthCmd?: string
  healthInterval?: string
  healthTimeout?: string
  healthRetries?: number
  healthStartPeriod?: string
  command: string[]
}

const YAML_BOOL_OR_NULL = /^(true|false|yes|no|on|off|null|~)$/i
const YAML_NUMBER = /^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/
const YAML_NEEDS_QUOTE = /[:#{}[\],&*?|<>=!%@`"'\\\r\n]/

function formatYamlScalar(value: string, forceQuote = false): string {
  if (
    forceQuote ||
    value === '' ||
    value !== value.trim() ||
    YAML_BOOL_OR_NULL.test(value) ||
    YAML_NUMBER.test(value) ||
    YAML_NEEDS_QUOTE.test(value) ||
    value.startsWith('-') ||
    value.startsWith('?')
  ) {
    const escaped = value
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t')
    return `"${escaped}"`
  }
  return value
}

function serializeComposeYaml(
  serviceName: string,
  svc: ServiceConfig,
  namedVolumes: string[],
  externalNetworks: string[]
): string {
  const lines: string[] = ['services:', `  ${serviceName}:`]
  const ind = '    '

  lines.push(`${ind}image: ${formatYamlScalar(svc.image)}`)

  if (svc.container_name) {
    lines.push(`${ind}container_name: ${formatYamlScalar(svc.container_name)}`)
  }
  if (svc.platform) {
    lines.push(`${ind}platform: ${formatYamlScalar(svc.platform)}`)
  }
  if (svc.pull_policy) {
    lines.push(`${ind}pull_policy: ${formatYamlScalar(svc.pull_policy)}`)
  }
  if (svc.restart) {
    lines.push(`${ind}restart: ${formatYamlScalar(svc.restart)}`)
  }
  if (svc.hostname) {
    lines.push(`${ind}hostname: ${formatYamlScalar(svc.hostname)}`)
  }
  if (svc.user) {
    lines.push(`${ind}user: ${formatYamlScalar(svc.user, true)}`)
  }
  if (svc.working_dir) {
    lines.push(`${ind}working_dir: ${formatYamlScalar(svc.working_dir)}`)
  }
  if (svc.entrypoint !== undefined) {
    lines.push(`${ind}entrypoint: ${formatYamlScalar(svc.entrypoint)}`)
  }
  if (svc.command.length > 0) {
    const needsArray = svc.command.some(
      arg => /\s/.test(arg) || arg === '' || /["']/.test(arg)
    )
    if (needsArray) {
      const items = svc.command.map(arg => formatYamlScalar(arg, true)).join(', ')
      lines.push(`${ind}command: [${items}]`)
    } else {
      lines.push(`${ind}command: ${formatYamlScalar(svc.command.join(' '))}`)
    }
  }

  if (svc.privileged !== undefined) {
    lines.push(`${ind}privileged: ${svc.privileged}`)
  }
  if (svc.read_only !== undefined) {
    lines.push(`${ind}read_only: ${svc.read_only}`)
  }
  if (svc.init !== undefined) {
    lines.push(`${ind}init: ${svc.init}`)
  }
  if (svc.stdin_open) {
    lines.push(`${ind}stdin_open: true`)
  }
  if (svc.tty) {
    lines.push(`${ind}tty: true`)
  }
  if (svc.shm_size) {
    lines.push(`${ind}shm_size: ${formatYamlScalar(svc.shm_size)}`)
  }
  if (svc.pid) {
    lines.push(`${ind}pid: ${formatYamlScalar(svc.pid)}`)
  }
  if (svc.ipc) {
    lines.push(`${ind}ipc: ${formatYamlScalar(svc.ipc)}`)
  }
  if (svc.stop_signal) {
    lines.push(`${ind}stop_signal: ${formatYamlScalar(svc.stop_signal)}`)
  }
  if (svc.stop_grace_period) {
    lines.push(`${ind}stop_grace_period: ${formatYamlScalar(svc.stop_grace_period)}`)
  }

  const pushStringList = (key: string, items: string[], forceQuote = false) => {
    if (items.length === 0) return
    lines.push(`${ind}${key}:`)
    for (const item of items) {
      lines.push(`${ind}  - ${formatYamlScalar(item, forceQuote)}`)
    }
  }

  pushStringList('ports', svc.ports, true)
  pushStringList('expose', svc.expose, true)
  pushStringList('volumes', svc.volumes)
  pushStringList('tmpfs', svc.tmpfs)
  pushStringList('environment', svc.environment)
  pushStringList('env_file', svc.env_file)
  pushStringList('extra_hosts', svc.extra_hosts, true)
  pushStringList('dns', svc.dns)
  pushStringList('devices', svc.devices)
  pushStringList('labels', svc.labels)
  pushStringList('cap_add', svc.cap_add)
  pushStringList('cap_drop', svc.cap_drop)

  if (svc.network_mode) {
    lines.push(`${ind}network_mode: ${formatYamlScalar(svc.network_mode)}`)
  } else if (svc.networks.length > 0) {
    pushStringList('networks', svc.networks)
  }

  if (svc.memoryLimit || svc.cpusLimit || svc.memoryReservation) {
    lines.push(`${ind}deploy:`)
    lines.push(`${ind}  resources:`)
    if (svc.memoryLimit || svc.cpusLimit) {
      lines.push(`${ind}    limits:`)
      if (svc.cpusLimit) {
        lines.push(`${ind}      cpus: ${formatYamlScalar(svc.cpusLimit, true)}`)
      }
      if (svc.memoryLimit) {
        lines.push(`${ind}      memory: ${formatYamlScalar(svc.memoryLimit)}`)
      }
    }
    if (svc.memoryReservation) {
      lines.push(`${ind}    reservations:`)
      lines.push(`${ind}      memory: ${formatYamlScalar(svc.memoryReservation)}`)
    }
  }

  if (svc.loggingDriver || Object.keys(svc.loggingOptions).length > 0) {
    lines.push(`${ind}logging:`)
    if (svc.loggingDriver) {
      lines.push(`${ind}  driver: ${formatYamlScalar(svc.loggingDriver)}`)
    }
    const optEntries = Object.entries(svc.loggingOptions)
    if (optEntries.length > 0) {
      lines.push(`${ind}  options:`)
      for (const [k, v] of optEntries) {
        lines.push(`${ind}    ${formatYamlScalar(k)}: ${formatYamlScalar(v, true)}`)
      }
    }
  }

  if (
    svc.healthCmd ||
    svc.healthInterval ||
    svc.healthTimeout ||
    svc.healthRetries !== undefined ||
    svc.healthStartPeriod
  ) {
    lines.push(`${ind}healthcheck:`)
    if (svc.healthCmd) {
      lines.push(`${ind}  test: ["CMD-SHELL", ${formatYamlScalar(svc.healthCmd, true)}]`)
    }
    if (svc.healthInterval) {
      lines.push(`${ind}  interval: ${formatYamlScalar(svc.healthInterval)}`)
    }
    if (svc.healthTimeout) {
      lines.push(`${ind}  timeout: ${formatYamlScalar(svc.healthTimeout)}`)
    }
    if (svc.healthRetries !== undefined) {
      lines.push(`${ind}  retries: ${svc.healthRetries}`)
    }
    if (svc.healthStartPeriod) {
      lines.push(`${ind}  start_period: ${formatYamlScalar(svc.healthStartPeriod)}`)
    }
  }

  if (namedVolumes.length > 0) {
    lines.push('')
    lines.push('volumes:')
    for (const vol of namedVolumes) {
      lines.push(`  ${vol}:`)
    }
  }

  if (externalNetworks.length > 0) {
    lines.push('')
    lines.push('networks:')
    for (const net of externalNetworks) {
      lines.push(`  ${net}:`)
      lines.push('    external: true')
    }
  }

  return lines.join('\n')
}

export function convertDockerRunToCompose(input: string): DockerRunToComposeResult {
  const tokenized = tokenizeDockerCommand(input)
  if (!tokenized.ok && 'errorCode' in tokenized) {
    return {
      ok: false,
      errorCode: tokenized.errorCode,
      errorDetail: tokenized.errorDetail,
    }
  }

  const tokens = 'tokens' in tokenized ? [...tokenized.tokens] : []

  // Strip optional leading `sudo`
  if (tokens[0] === 'sudo') {
    tokens.shift()
  }

  if (tokens[0] !== 'docker') {
    return { ok: false, errorCode: 'NOT_DOCKER_RUN' }
  }

  let idx = 1
  if (tokens[idx] === 'container' && tokens[idx + 1] === 'run') {
    idx += 2
  } else if (tokens[idx] === 'run') {
    idx += 1
  } else {
    return { ok: false, errorCode: 'NOT_DOCKER_RUN' }
  }

  const svc: ServiceConfig = {
    image: '',
    ports: [],
    expose: [],
    volumes: [],
    environment: [],
    env_file: [],
    networks: [],
    extra_hosts: [],
    labels: [],
    cap_add: [],
    cap_drop: [],
    dns: [],
    devices: [],
    tmpfs: [],
    loggingOptions: {},
    command: [],
  }

  const unsupportedFlags: UnsupportedFlag[] = []
  let detached = false
  let imageFound = false

  const pushUnsupported = (flag: string, value?: string) => {
    unsupportedFlags.push({
      flag,
      value,
      raw: value !== undefined ? `${flag} ${value}` : flag,
    })
  }

  while (idx < tokens.length) {
    const token = tokens[idx]

    if (token === '--') {
      idx += 1
      if (idx < tokens.length) {
        svc.image = tokens[idx]
        imageFound = true
        idx += 1
        svc.command = tokens.slice(idx)
      }
      break
    }

    if (!token.startsWith('-') || token === '-') {
      svc.image = token
      imageFound = true
      idx += 1
      svc.command = tokens.slice(idx)
      break
    }

    // Split --flag=value or -f=value
    let flag = token
    let inlineValue: string | undefined
    const eqIndex = token.indexOf('=')
    if (eqIndex > 0) {
      flag = token.slice(0, eqIndex)
      inlineValue = token.slice(eqIndex + 1)
    }

    // Handle combined short boolean flags like -dit, -it, -di
    if (
      !flag.startsWith('--') &&
      flag.length > 2 &&
      inlineValue === undefined &&
      /^-[ditP]+$/.test(flag)
    ) {
      for (const shortCh of flag.slice(1)) {
        if (shortCh === 'd') {
          detached = true
        } else if (shortCh === 'i') {
          svc.stdin_open = true
        } else if (shortCh === 't') {
          svc.tty = true
        } else if (shortCh === 'P') {
          pushUnsupported('-P')
        }
      }
      idx += 1
      continue
    }

    // Recognized boolean flags
    if (flag === '-d' || flag === '--detach') {
      detached = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }
    if (flag === '-i' || flag === '--interactive') {
      svc.stdin_open = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }
    if (flag === '-t' || flag === '--tty') {
      svc.tty = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }
    if (flag === '--privileged') {
      svc.privileged = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }
    if (flag === '--read-only') {
      svc.read_only = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }
    if (flag === '--init') {
      svc.init = parseBooleanValue(inlineValue, true)
      idx += 1
      continue
    }

    // Known value flags
    if (KNOWN_VALUE_FLAGS.has(flag)) {
      let value: string
      if (inlineValue !== undefined) {
        value = inlineValue
        idx += 1
      } else {
        if (idx + 1 >= tokens.length) {
          return {
            ok: false,
            errorCode: 'MISSING_OPTION_VALUE',
            errorDetail: flag,
          }
        }
        value = tokens[idx + 1]
        idx += 2
      }

      switch (flag) {
        case '--name':
          svc.container_name = value
          break
        case '-p':
        case '--publish':
          svc.ports.push(value)
          break
        case '-v':
        case '--volume':
          svc.volumes.push(value)
          break
        case '-e':
        case '--env':
          svc.environment.push(value)
          break
        case '--env-file':
          svc.env_file.push(value)
          break
        case '--restart':
          svc.restart = value
          break
        case '--network':
        case '--net':
          if (BUILTIN_NETWORK_MODES.has(value) || value.startsWith('container:')) {
            svc.network_mode = value
          } else if (!svc.networks.includes(value)) {
            svc.networks.push(value)
          }
          break
        case '-u':
        case '--user':
          svc.user = value
          break
        case '-w':
        case '--workdir':
          svc.working_dir = value
          break
        case '--entrypoint':
          svc.entrypoint = value
          break
        case '-h':
        case '--hostname':
          svc.hostname = value
          break
        case '--add-host':
          svc.extra_hosts.push(value)
          break
        case '-l':
        case '--label':
          svc.labels.push(value)
          break
        case '--cap-add':
          svc.cap_add.push(value)
          break
        case '--cap-drop':
          svc.cap_drop.push(value)
          break
        case '-m':
        case '--memory':
          svc.memoryLimit = value
          break
        case '--cpus':
          svc.cpusLimit = value
          break
        case '--memory-reservation':
          svc.memoryReservation = value
          break
        case '--shm-size':
          svc.shm_size = value
          break
        case '--dns':
          svc.dns.push(value)
          break
        case '--expose':
          svc.expose.push(value)
          break
        case '--device':
          svc.devices.push(value)
          break
        case '--tmpfs':
          svc.tmpfs.push(value)
          break
        case '--pid':
          svc.pid = value
          break
        case '--ipc':
          svc.ipc = value
          break
        case '--platform':
          svc.platform = value
          break
        case '--pull':
          svc.pull_policy = value
          break
        case '--stop-signal':
          svc.stop_signal = value
          break
        case '--stop-grace-period':
          svc.stop_grace_period = value
          break
        case '--log-driver':
          svc.loggingDriver = value
          break
        case '--log-opt': {
          const optEq = value.indexOf('=')
          if (optEq > 0) {
            svc.loggingOptions[value.slice(0, optEq)] = value.slice(optEq + 1)
          } else {
            svc.loggingOptions[value] = ''
          }
          break
        }
        case '--health-cmd':
          svc.healthCmd = value
          break
        case '--health-interval':
          svc.healthInterval = value
          break
        case '--health-timeout':
          svc.healthTimeout = value
          break
        case '--health-retries': {
          const parsed = Number.parseInt(value, 10)
          if (!Number.isNaN(parsed)) {
            svc.healthRetries = parsed
          } else {
            pushUnsupported(flag, value)
          }
          break
        }
        case '--health-start-period':
          svc.healthStartPeriod = value
          break
      }
      continue
    }

    // Known unsupported boolean flags (never consume the following token)
    if (KNOWN_UNSUPPORTED_BOOLEAN_FLAGS.has(flag)) {
      if (inlineValue !== undefined) {
        pushUnsupported(flag, inlineValue)
      } else {
        pushUnsupported(flag)
      }
      idx += 1
      continue
    }

    // Known unsupported value flags
    if (KNOWN_UNSUPPORTED_VALUE_FLAGS.has(flag)) {
      if (inlineValue !== undefined) {
        pushUnsupported(flag, inlineValue)
        idx += 1
      } else if (idx + 1 < tokens.length) {
        pushUnsupported(flag, tokens[idx + 1])
        idx += 2
      } else {
        return {
          ok: false,
          errorCode: 'MISSING_OPTION_VALUE',
          errorDetail: flag,
        }
      }
      continue
    }

    // Completely unknown flags: preserve without silently dropping
    if (inlineValue !== undefined) {
      pushUnsupported(flag, inlineValue)
      idx += 1
    } else if (
      idx + 2 < tokens.length &&
      !tokens[idx + 1].startsWith('-') &&
      tokens[idx + 2].startsWith('-')
    ) {
      // Heuristic: next token is followed by another flag, so next token is this flag's value
      pushUnsupported(flag, tokens[idx + 1])
      idx += 2
    } else {
      pushUnsupported(flag)
      idx += 1
    }
  }

  if (!imageFound || !svc.image) {
    return { ok: false, errorCode: 'MISSING_IMAGE' }
  }

  const serviceName = svc.container_name
    ? sanitizeServiceName(svc.container_name)
    : extractServiceNameFromImage(svc.image)

  const namedVolumes: string[] = []
  for (const vol of svc.volumes) {
    const named = extractNamedVolume(vol)
    if (named && !namedVolumes.includes(named)) {
      namedVolumes.push(named)
    }
  }

  const externalNetworks = [...svc.networks]

  const yaml = serializeComposeYaml(serviceName, svc, namedVolumes, externalNetworks)

  return {
    ok: true,
    yaml,
    serviceName,
    image: svc.image,
    command: svc.command,
    unsupportedFlags,
    namedVolumes,
    externalNetworks,
    summary: {
      serviceName,
      image: svc.image,
      containerName: svc.container_name,
      command: svc.command,
      detached,
      portsCount: svc.ports.length,
      volumesCount: svc.volumes.length,
      envCount: svc.environment.length + svc.env_file.length,
      networksCount: svc.networks.length + (svc.network_mode ? 1 : 0),
      unsupportedCount: unsupportedFlags.length,
    },
  }
}
