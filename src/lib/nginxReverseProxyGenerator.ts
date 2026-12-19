export type NginxErrorCode =
  | 'SERVER_NAME_EMPTY'
  | 'SERVER_NAME_CONTAINS_SPACE'
  | 'SERVER_NAME_CONTAINS_SEMICOLON'
  | 'SERVER_NAME_INVALID'
  | 'NO_LISTEN_PORT_ENABLED'
  | 'HTTP_PORT_OUT_OF_RANGE'
  | 'HTTPS_PORT_OUT_OF_RANGE'
  | 'DUPLICATE_LISTEN_PORTS'
  | 'SSL_CERT_PATH_INVALID'
  | 'SSL_KEY_PATH_INVALID'
  | 'UPSTREAM_EMPTY'
  | 'UPSTREAM_INVALID'
  | 'UPSTREAM_PORT_OUT_OF_RANGE'
  | 'LOCATION_EMPTY'
  | 'LOCATION_MUST_START_WITH_SLASH'
  | 'LOCATION_INVALID'
  | 'CLIENT_MAX_BODY_SIZE_INVALID'
  | 'PROXY_TIMEOUT_INVALID'
  | 'STATIC_ROOT_MUST_START_WITH_SLASH'
  | 'STATIC_ROOT_INVALID'

export type NginxFieldName =
  | 'serverName'
  | 'httpPort'
  | 'httpsPort'
  | 'sslCertificate'
  | 'sslCertificateKey'
  | 'upstream'
  | 'locationPath'
  | 'clientMaxBodySize'
  | 'proxyConnectTimeout'
  | 'proxySendTimeout'
  | 'proxyReadTimeout'
  | 'staticRoot'

export interface NginxValidationError {
  code: NginxErrorCode
  field: NginxFieldName
  message: string
}

export interface NginxReverseProxyInput {
  serverName: string
  enableHttp: boolean
  httpPort: number | string
  enableHttps: boolean
  httpsPort: number | string
  redirectHttpToHttps: boolean
  sslCertificate: string
  sslCertificateKey: string
  upstream: string
  locationPath: string
  enableWebSocket: boolean
  clientMaxBodySize: string
  proxyConnectTimeout: number | string
  proxySendTimeout: number | string
  proxyReadTimeout: number | string
  enableRealIpHeaders: boolean
  enableGzip: boolean
  staticRoot: string
}

export interface NginxConfigSummary {
  serverBlocks: number
  listenPorts: number[]
  upstreamTarget: string
  hasHttps: boolean
  hasRedirect: boolean
  hasWebSocket: boolean
  hasGzip: boolean
  hasStaticRoot: boolean
}

export interface NginxConfigResult {
  ok: boolean
  config: string
  errors: NginxValidationError[]
  summary: NginxConfigSummary
}

export interface NginxPreset {
  id: string
  input: NginxReverseProxyInput
}

export const DEFAULT_NGINX_INPUT: NginxReverseProxyInput = {
  serverName: 'example.com',
  enableHttp: true,
  httpPort: 80,
  enableHttps: false,
  httpsPort: 443,
  redirectHttpToHttps: true,
  sslCertificate: '/etc/nginx/ssl/example.com.crt',
  sslCertificateKey: '/etc/nginx/ssl/example.com.key',
  upstream: '127.0.0.1:3000',
  locationPath: '/',
  enableWebSocket: false,
  clientMaxBodySize: '10m',
  proxyConnectTimeout: 60,
  proxySendTimeout: 60,
  proxyReadTimeout: 60,
  enableRealIpHeaders: true,
  enableGzip: true,
  staticRoot: '',
}

export const NGINX_PRESETS: NginxPreset[] = [
  {
    id: 'node-http',
    input: { ...DEFAULT_NGINX_INPUT },
  },
  {
    id: 'https-websocket',
    input: {
      serverName: 'app.example.com',
      enableHttp: true,
      httpPort: 80,
      enableHttps: true,
      httpsPort: 443,
      redirectHttpToHttps: true,
      sslCertificate: '/etc/letsencrypt/live/app.example.com/fullchain.pem',
      sslCertificateKey: '/etc/letsencrypt/live/app.example.com/privkey.pem',
      upstream: '127.0.0.1:8080',
      locationPath: '/',
      enableWebSocket: true,
      clientMaxBodySize: '50m',
      proxyConnectTimeout: 60,
      proxySendTimeout: 120,
      proxyReadTimeout: 120,
      enableRealIpHeaders: true,
      enableGzip: true,
      staticRoot: '',
    },
  },
  {
    id: 'spa-api-unix',
    input: {
      serverName: 'web.example.com',
      enableHttp: true,
      httpPort: 80,
      enableHttps: true,
      httpsPort: 443,
      redirectHttpToHttps: true,
      sslCertificate: '/etc/nginx/ssl/web.example.com.crt',
      sslCertificateKey: '/etc/nginx/ssl/web.example.com.key',
      upstream: 'unix:/run/backend.sock',
      locationPath: '/api/',
      enableWebSocket: false,
      clientMaxBodySize: '20m',
      proxyConnectTimeout: 30,
      proxySendTimeout: 60,
      proxyReadTimeout: 60,
      enableRealIpHeaders: true,
      enableGzip: true,
      staticRoot: '/var/www/web.example.com/dist',
    },
  },
]

const FORBIDDEN_NGINX_CHARS = /[;{}'"\\$\r\n]/
const IPV4_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/
const HOSTNAME_REGEX =
  /^(?:\*\.)?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
const UPSTREAM_HOST_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
const IPV6_BRACKET_REGEX = /^\[[0-9a-fA-F:]+\]$/
const BODY_SIZE_REGEX = /^(?:0|[1-9]\d*[kKmMgG]?)$/

function parsePort(value: number | string): number | null {
  const raw = String(value).trim()
  if (!/^\d+$/.test(raw)) return null
  const num = Number(raw)
  if (!Number.isInteger(num) || num < 1 || num > 65535) return null
  return num
}

function parseTimeout(value: number | string): number | null {
  const raw = String(value).trim()
  if (!/^\d+$/.test(raw)) return null
  const num = Number(raw)
  if (!Number.isInteger(num) || num < 1 || num > 86400) return null
  return num
}

function validateServerName(raw: string, errors: NginxValidationError[]): string {
  const value = raw.trim()
  if (!value) {
    errors.push({
      code: 'SERVER_NAME_EMPTY',
      field: 'serverName',
      message: 'server_name 不能为空（示例：example.com 或 _）',
    })
    return ''
  }
  if (/\s/.test(value)) {
    errors.push({
      code: 'SERVER_NAME_CONTAINS_SPACE',
      field: 'serverName',
      message: 'server_name 不能包含空格或换行符',
    })
    return ''
  }
  if (value.includes(';')) {
    errors.push({
      code: 'SERVER_NAME_CONTAINS_SEMICOLON',
      field: 'serverName',
      message: 'server_name 不能包含分号 ";"',
    })
    return ''
  }
  if (FORBIDDEN_NGINX_CHARS.test(value)) {
    errors.push({
      code: 'SERVER_NAME_INVALID',
      field: 'serverName',
      message: 'server_name 包含非法字符，请输入合法域名、通配符域名（*.example.com）、IPv4 或 _',
    })
    return ''
  }
  if (value !== '_' && !IPV4_REGEX.test(value) && !HOSTNAME_REGEX.test(value)) {
    errors.push({
      code: 'SERVER_NAME_INVALID',
      field: 'serverName',
      message: 'server_name 格式不合法，请输入有效域名（如 example.com）、通配符域名、IPv4 或 _',
    })
    return ''
  }
  return value
}

function validateFilePath(
  raw: string,
  field: 'sslCertificate' | 'sslCertificateKey',
  code: 'SSL_CERT_PATH_INVALID' | 'SSL_KEY_PATH_INVALID',
  label: string,
  errors: NginxValidationError[]
): string {
  const value = raw.trim()
  if (!value || !value.startsWith('/') || /\s/.test(value) || FORBIDDEN_NGINX_CHARS.test(value) || value === '/') {
    errors.push({
      code,
      field,
      message: `${label}必须为以 / 开头的绝对文件路径，且不能包含空格或分号`,
    })
    return ''
  }
  return value
}

function validateAndNormalizeUpstream(raw: string, errors: NginxValidationError[]): string {
  const value = raw.trim()
  if (!value) {
    errors.push({
      code: 'UPSTREAM_EMPTY',
      field: 'upstream',
      message: '上游地址不能为空（示例：127.0.0.1:3000 或 unix:/run/app.sock）',
    })
    return ''
  }
  if (/\s/.test(value) || FORBIDDEN_NGINX_CHARS.test(value)) {
    errors.push({
      code: 'UPSTREAM_INVALID',
      field: 'upstream',
      message: '上游地址不能包含空格、分号或特殊指令字符',
    })
    return ''
  }

  // Handle unix socket: unix:/path/to.sock or http(s)://unix:/path/to.sock
  const unixMatch = value.match(/^(?:(https?):\/\/)?unix:(.+)$/i)
  if (unixMatch) {
    const scheme = (unixMatch[1] || 'http').toLowerCase()
    const socketPath = unixMatch[2]
    if (!socketPath.startsWith('/') || socketPath.length <= 1 || socketPath.endsWith(':')) {
      errors.push({
        code: 'UPSTREAM_INVALID',
        field: 'upstream',
        message: 'Unix Socket 路径必须以 / 开头（示例：unix:/run/app.sock）',
      })
      return ''
    }
    return `${scheme}://unix:${socketPath}`
  }

  // Handle host:port or http(s)://host:port
  let scheme = 'http'
  let hostPort = value
  if (value.includes('://')) {
    const schemeMatch = value.match(/^(https?):\/\/(.+)$/i)
    if (!schemeMatch) {
      errors.push({
        code: 'UPSTREAM_INVALID',
        field: 'upstream',
        message: '上游协议仅支持 http://、https:// 或 unix: 套接字',
      })
      return ''
    }
    scheme = schemeMatch[1].toLowerCase()
    hostPort = schemeMatch[2]
  }

  // Reject trailing paths/queries in upstream host:port
  if (hostPort.includes('/') || hostPort.includes('?') || hostPort.includes('#')) {
    errors.push({
      code: 'UPSTREAM_INVALID',
      field: 'upstream',
      message: '上游地址请填写 host:port（如 127.0.0.1:3000）或 unix:/path.sock，不要包含路径或查询参数',
    })
    return ''
  }

  const lastColon = hostPort.lastIndexOf(':')
  if (lastColon <= 0 || lastColon === hostPort.length - 1) {
    errors.push({
      code: 'UPSTREAM_INVALID',
      field: 'upstream',
      message: '上游地址必须包含端口（格式：host:port，例如 127.0.0.1:3000）或使用 unix:/path.sock',
    })
    return ''
  }

  const host = hostPort.slice(0, lastColon)
  const portStr = hostPort.slice(lastColon + 1)

  const validHost = IPV4_REGEX.test(host) || UPSTREAM_HOST_REGEX.test(host) || IPV6_BRACKET_REGEX.test(host)
  if (!validHost) {
    errors.push({
      code: 'UPSTREAM_INVALID',
      field: 'upstream',
      message: '上游主机名或 IP 格式不正确（示例：127.0.0.1:3000、localhost:8080、[0:0:0:0:0:0:0:1]:3000）',
    })
    return ''
  }

  const port = parsePort(portStr)
  if (port === null) {
    errors.push({
      code: 'UPSTREAM_PORT_OUT_OF_RANGE',
      field: 'upstream',
      message: '上游端口必须是 1–65535 之间的整数',
    })
    return ''
  }

  return `${scheme}://${host}:${port}`
}

function validateLocationPath(raw: string, errors: NginxValidationError[]): string {
  const value = raw.trim()
  if (!value) {
    errors.push({
      code: 'LOCATION_EMPTY',
      field: 'locationPath',
      message: 'location 路径不能为空（示例：/ 或 /api/）',
    })
    return ''
  }
  if (!value.startsWith('/')) {
    errors.push({
      code: 'LOCATION_MUST_START_WITH_SLASH',
      field: 'locationPath',
      message: 'location 路径必须以 "/" 开头（例如 / 或 /api/）',
    })
    return ''
  }
  if (/\s/.test(value) || FORBIDDEN_NGINX_CHARS.test(value)) {
    errors.push({
      code: 'LOCATION_INVALID',
      field: 'locationPath',
      message: 'location 路径不能包含空格、分号或花括号',
    })
    return ''
  }
  return value
}

function validateStaticRoot(raw: string, errors: NginxValidationError[]): string {
  const value = raw.trim()
  if (!value) return ''
  if (!value.startsWith('/')) {
    errors.push({
      code: 'STATIC_ROOT_MUST_START_WITH_SLASH',
      field: 'staticRoot',
      message: '静态文件根目录必须以 "/" 开头（例如 /var/www/html）',
    })
    return ''
  }
  if (/\s/.test(value) || FORBIDDEN_NGINX_CHARS.test(value)) {
    errors.push({
      code: 'STATIC_ROOT_INVALID',
      field: 'staticRoot',
      message: '静态文件根目录不能包含空格、分号或花括号',
    })
    return ''
  }
  return value
}

export function generateNginxReverseProxyConfig(input: NginxReverseProxyInput): NginxConfigResult {
  const errors: NginxValidationError[] = []

  const serverName = validateServerName(input.serverName, errors)

  if (!input.enableHttp && !input.enableHttps) {
    errors.push({
      code: 'NO_LISTEN_PORT_ENABLED',
      field: 'httpPort',
      message: '请至少启用 HTTP 或 HTTPS 监听端口之一',
    })
  }

  let httpPort: number | null = null
  if (input.enableHttp) {
    httpPort = parsePort(input.httpPort)
    if (httpPort === null) {
      errors.push({
        code: 'HTTP_PORT_OUT_OF_RANGE',
        field: 'httpPort',
        message: 'HTTP 监听端口必须是 1–65535 之间的整数',
      })
    }
  }

  let httpsPort: number | null = null
  let sslCert = ''
  let sslKey = ''
  if (input.enableHttps) {
    httpsPort = parsePort(input.httpsPort)
    if (httpsPort === null) {
      errors.push({
        code: 'HTTPS_PORT_OUT_OF_RANGE',
        field: 'httpsPort',
        message: 'HTTPS 监听端口必须是 1–65535 之间的整数',
      })
    }
    sslCert = validateFilePath(
      input.sslCertificate,
      'sslCertificate',
      'SSL_CERT_PATH_INVALID',
      'SSL 证书路径（ssl_certificate）',
      errors
    )
    sslKey = validateFilePath(
      input.sslCertificateKey,
      'sslCertificateKey',
      'SSL_KEY_PATH_INVALID',
      'SSL 私钥路径（ssl_certificate_key）',
      errors
    )
  }

  if (httpPort !== null && httpsPort !== null && httpPort === httpsPort) {
    errors.push({
      code: 'DUPLICATE_LISTEN_PORTS',
      field: 'httpsPort',
      message: 'HTTP 与 HTTPS 监听端口不能相同',
    })
  }

  const upstreamTarget = validateAndNormalizeUpstream(input.upstream, errors)
  const locationPath = validateLocationPath(input.locationPath, errors)

  const clientMaxBodySize = input.clientMaxBodySize.trim()
  if (clientMaxBodySize && !BODY_SIZE_REGEX.test(clientMaxBodySize)) {
    errors.push({
      code: 'CLIENT_MAX_BODY_SIZE_INVALID',
      field: 'clientMaxBodySize',
      message: 'client_max_body_size 格式不合法（示例：10m、50M、1g、512k 或 0）',
    })
  }

  const connectTimeout = parseTimeout(input.proxyConnectTimeout)
  if (connectTimeout === null) {
    errors.push({
      code: 'PROXY_TIMEOUT_INVALID',
      field: 'proxyConnectTimeout',
      message: 'proxy_connect_timeout 必须是 1–86400 之间的整数（秒）',
    })
  }

  const sendTimeout = parseTimeout(input.proxySendTimeout)
  if (sendTimeout === null) {
    errors.push({
      code: 'PROXY_TIMEOUT_INVALID',
      field: 'proxySendTimeout',
      message: 'proxy_send_timeout 必须是 1–86400 之间的整数（秒）',
    })
  }

  const readTimeout = parseTimeout(input.proxyReadTimeout)
  if (readTimeout === null) {
    errors.push({
      code: 'PROXY_TIMEOUT_INVALID',
      field: 'proxyReadTimeout',
      message: 'proxy_read_timeout 必须是 1–86400 之间的整数（秒）',
    })
  }

  const staticRoot = validateStaticRoot(input.staticRoot, errors)

  if (errors.length > 0) {
    return {
      ok: false,
      config: '',
      errors,
      summary: {
        serverBlocks: 0,
        listenPorts: [],
        upstreamTarget: '',
        hasHttps: false,
        hasRedirect: false,
        hasWebSocket: false,
        hasGzip: false,
        hasStaticRoot: false,
      },
    }
  }

  const blocks: string[] = []
  const hasRedirect = Boolean(input.enableHttp && input.enableHttps && input.redirectHttpToHttps)
  const listenPorts: number[] = []

  if (hasRedirect && httpPort !== null && httpsPort !== null) {
    listenPorts.push(httpPort)
    const targetUrl =
      httpsPort === 443 ? 'https://$host$request_uri' : `https://$host:${httpsPort}$request_uri`
    blocks.push(
      [
        'server {',
        `    listen ${httpPort};`,
        `    listen [::]:${httpPort};`,
        `    server_name ${serverName};`,
        '',
        `    return 301 ${targetUrl};`,
        '}',
      ].join('\n')
    )
  }

  const mainLines: string[] = ['server {']

  if (input.enableHttp && !hasRedirect && httpPort !== null) {
    listenPorts.push(httpPort)
    mainLines.push(`    listen ${httpPort};`)
    mainLines.push(`    listen [::]:${httpPort};`)
  }

  if (input.enableHttps && httpsPort !== null) {
    listenPorts.push(httpsPort)
    mainLines.push(`    listen ${httpsPort} ssl http2;`)
    mainLines.push(`    listen [::]:${httpsPort} ssl http2;`)
  }

  mainLines.push(`    server_name ${serverName};`)

  if (input.enableHttps) {
    mainLines.push('')
    mainLines.push('    # SSL 证书配置（请替换为实际证书路径）')
    mainLines.push(`    ssl_certificate ${sslCert};`)
    mainLines.push(`    ssl_certificate_key ${sslKey};`)
    mainLines.push('    ssl_protocols TLSv1.2 TLSv1.3;')
    mainLines.push('    ssl_ciphers HIGH:!aNULL:!MD5;')
    mainLines.push('    ssl_prefer_server_ciphers on;')
  }

  if (clientMaxBodySize) {
    mainLines.push('')
    mainLines.push(`    client_max_body_size ${clientMaxBodySize};`)
  }

  if (input.enableGzip) {
    mainLines.push('')
    mainLines.push('    gzip on;')
    mainLines.push('    gzip_vary on;')
    mainLines.push('    gzip_min_length 1024;')
    mainLines.push(
      '    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript image/svg+xml;'
    )
  }

  if (staticRoot) {
    mainLines.push('')
    mainLines.push(`    root ${staticRoot};`)
    mainLines.push('    index index.html index.htm;')
    if (locationPath !== '/') {
      mainLines.push('')
      mainLines.push('    location / {')
      mainLines.push('        try_files $uri $uri/ /index.html;')
      mainLines.push('    }')
    } else {
      mainLines.push('')
      mainLines.push('    location /static/ {')
      mainLines.push('        try_files $uri =404;')
      mainLines.push('        expires 7d;')
      mainLines.push('        access_log off;')
      mainLines.push('    }')
    }
  }

  mainLines.push('')
  mainLines.push(`    location ${locationPath} {`)
  mainLines.push(`        proxy_pass ${upstreamTarget};`)
  mainLines.push('        proxy_http_version 1.1;')
  mainLines.push('        proxy_set_header Host $host;')

  if (input.enableRealIpHeaders) {
    mainLines.push('        proxy_set_header X-Real-IP $remote_addr;')
    mainLines.push('        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;')
    mainLines.push('        proxy_set_header X-Forwarded-Proto $scheme;')
  }

  if (input.enableWebSocket) {
    mainLines.push('        proxy_set_header Upgrade $http_upgrade;')
    mainLines.push('        proxy_set_header Connection "upgrade";')
  }

  mainLines.push(`        proxy_connect_timeout ${connectTimeout}s;`)
  mainLines.push(`        proxy_send_timeout ${sendTimeout}s;`)
  mainLines.push(`        proxy_read_timeout ${readTimeout}s;`)
  mainLines.push('    }')
  mainLines.push('}')

  blocks.push(mainLines.join('\n'))

  return {
    ok: true,
    config: blocks.join('\n\n') + '\n',
    errors: [],
    summary: {
      serverBlocks: blocks.length,
      listenPorts,
      upstreamTarget,
      hasHttps: input.enableHttps,
      hasRedirect,
      hasWebSocket: input.enableWebSocket,
      hasGzip: input.enableGzip,
      hasStaticRoot: Boolean(staticRoot),
    },
  }
}
