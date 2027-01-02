export type Language = 'zh-CN' | 'en-US' | 'ja-JP';

export interface TranslationDictionary {
  // App brand & common
  appName: string;
  tagline: string;
  searchPlaceholder: string;
  searchShortcut: string;
  clientOnlyNotice: string;
  toggleTheme: string;
  lightMode: string;
  darkMode: string;
  languageSelect: string;
  home: string;
  tools: string;
  categories: string;
  allTools: string;
  noResults: string;
  copy: string;
  copied: string;
  clear: string;
  paste: string;
  reset: string;
  export: string;
  import: string;
  download: string;
  upload: string;
  format: string;
  minify: string;
  input: string;
  output: string;

  // Home Features
  featureRealtime: string;
  featureClientOnly: string;
  featureDarkMode: string;
  featureSearch: string;
  heroTitle: string;
  heroSubtitle: string;
  getExtension: string;
  homeIntroTitle: string;
  homeIntroP1: string;
  homeIntroP2: string;

  // Sister tools (same domain)
  sisterToolsTitle: string;
  sisterToolsSubtitle: string;
  mermaidToolName: string;
  mermaidToolDesc: string;
  cyberchefToolName: string;
  cyberchefToolDesc: string;

  // Favorites & Recent
  favorites: string;
  favoritesEmpty: string;
  recentTools: string;
  recentEmpty: string;
  clearRecent: string;
  addFavorite: string;
  removeFavorite: string;
  favorite: string;
  favorited: string;

  // Share Link
  shareLink: string;
  shareLinkCopied: string;
  shareLinkTooLong: string;
  shareLinkFailed: string;

  // Categories
  catJson: string;
  catConvert: string;
  catNet: string;
  catEncode: string;
  catCrypto: string;
  catFormat: string;
  catCss: string;
  catText: string;
  catImage: string;
  catRef: string;
  catMisc: string;
}

export const translations: Record<Language, TranslationDictionary> = {
  'zh-CN': {
    appName: 'DevToolBox',
    tagline: '现代化极速开发者全能离线工具箱',
    searchPlaceholder: '搜索工具、代码或关键字...',
    searchShortcut: 'Ctrl+K',
    clientOnlyNotice: '纯前端运行 · 数据零上传',
    toggleTheme: '切换明暗主题',
    lightMode: '浅色模式',
    darkMode: '深色模式',
    languageSelect: '切换语言 (Language)',
    home: '首页',
    tools: '工具',
    categories: '分类',
    allTools: '全部工具',
    noResults: '未找到相关工具',
    copy: '复制',
    copied: '已复制',
    clear: '清空',
    paste: '粘贴',
    reset: '重置',
    export: '导出',
    import: '导入',
    download: '下载',
    upload: '上传',
    format: '美化格式化',
    minify: '压缩紧凑',
    input: '输入内容',
    output: '输出结果',

    featureRealtime: '即时响应 · 毫秒转换',
    featureClientOnly: '纯前端处理 · 数据不上传',
    featureDarkMode: '深色模式 · 护眼沉浸',
    featureSearch: 'Ctrl+K 全局快速搜索',
    heroTitle: '开发者工具箱',
    heroSubtitle: '全套 485 个常用开发工具，覆盖 JSON、编解码、加解密、格式转换、图片媒体、文本处理与速查对照，100% 离线运行。',
    getExtension: '安装 Chrome 扩展',
    homeIntroTitle: '关于 DevToolBox',
    homeIntroP1: 'DevToolBox 是一个免费在线开发者工具箱，提供 485 个常用工具，涵盖 JSON 处理、格式转换、编解码、加密哈希、代码格式化、文本处理、图片处理和开发速查。所有工具都在浏览器本地运行，数据不会上传到任何服务器，打开即用，无需注册登录。',
    homeIntroP2: '无论是格式化一段 JSON、生成二维码、计算文件哈希，还是查询 HTTP 状态码、转换时间戳，都可以在这里一键完成。支持深色模式、快捷键搜索（Ctrl+K）和中英日三语界面，手机和电脑都能用。',

    sisterToolsTitle: '同站工具',
    sisterToolsSubtitle: '同域名（zapbits.xyz）下的其他免费在线工具，打开即用。',
    mermaidToolName: 'Mermaid 在线编辑器',
    mermaidToolDesc: '用简洁文本语法绘制流程图、时序图、甘特图、类图与状态图，支持实时预览与导出图片。',
    cyberchefToolName: 'CyberChef 数据处理工具',
    cyberchefToolDesc: '在浏览器中自由组合编码、解码、加密、解密与格式转换操作的瑞士军刀式工具集。',

    favorites: '我的收藏',
    favoritesEmpty: '还没有收藏任何工具，点击工具卡片或工具页上的星标即可收藏。',
    recentTools: '最近使用',
    recentEmpty: '还没有最近使用的工具，打开任意工具后会自动记录在这里。',
    clearRecent: '清除最近使用',
    addFavorite: '收藏工具',
    removeFavorite: '取消收藏',
    favorite: '收藏',
    favorited: '已收藏',

    shareLink: '分享链接',
    shareLinkCopied: '已复制链接',
    shareLinkTooLong: '内容过长，超出 8000 字符限制，无法生成分享链接',
    shareLinkFailed: '复制分享链接失败',

    catJson: 'JSON 工具',
    catConvert: '格式转换',
    catNet: '网络与接口',
    catEncode: '编码解码',
    catCrypto: '加密解密',
    catFormat: '代码格式化',
    catCss: 'CSS 布局',
    catText: '文本与代码处理',
    catImage: '图片与多媒体',
    catRef: '开发参考速查',
    catMisc: '实用辅助工具'
  },
  'en-US': {
    appName: 'DevToolBox',
    tagline: 'Modern High-Performance Developer Toolbox',
    searchPlaceholder: 'Search tools, code, or keywords...',
    searchShortcut: 'Ctrl+K',
    clientOnlyNotice: '100% Client-Side · Zero Data Upload',
    toggleTheme: 'Toggle Theme',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    languageSelect: 'Switch Language',
    home: 'Home',
    tools: 'Tools',
    categories: 'Categories',
    allTools: 'All Tools',
    noResults: 'No tools found',
    copy: 'Copy',
    copied: 'Copied',
    clear: 'Clear',
    paste: 'Paste',
    reset: 'Reset',
    export: 'Export',
    import: 'Import',
    download: 'Download',
    upload: 'Upload',
    format: 'Format & Prettify',
    minify: 'Minify',
    input: 'Input',
    output: 'Output',

    featureRealtime: 'Realtime Response',
    featureClientOnly: 'Client-side Only, Zero Upload',
    featureDarkMode: 'Dark Mode Support',
    featureSearch: 'Ctrl+K Quick Search',
    heroTitle: 'Developer Toolbox',
    heroSubtitle: '485 offline developer utilities: JSON, encoders, cryptography, converters, image media, and technical references.',
    getExtension: 'Get the Chrome Extension',
    homeIntroTitle: 'About DevToolBox',
    homeIntroP1: 'DevToolBox is a free online developer toolbox with 485 handy tools for JSON, format conversion, encoding, encryption & hashing, code formatting, text processing, image tools and quick references. Every tool runs locally in your browser — no uploads, no sign-up, just open and use.',
    homeIntroP2: 'Format a JSON snippet, generate a QR code, hash a file, look up HTTP status codes or convert a timestamp — it is all one click away. Dark mode, Ctrl+K quick search and Chinese, English and Japanese interfaces work on desktop and mobile.',

    sisterToolsTitle: 'More tools on this site',
    sisterToolsSubtitle: 'Other free browser-based utilities on zapbits.xyz, ready to use.',
    mermaidToolName: 'Mermaid Online Editor',
    mermaidToolDesc: 'Write text syntax to create flowcharts, sequence diagrams, Gantt charts, class and state diagrams with live preview and image export.',
    cyberchefToolName: 'CyberChef Data Tool',
    cyberchefToolDesc: 'A Swiss-army-knife toolkit for chaining encoding, decoding, encryption, decryption, and data transformations in your browser.',

    favorites: 'Favorites',
    favoritesEmpty: 'No favorite tools yet. Click the star icon on any tool card or tool page to save it here.',
    recentTools: 'Recently Used',
    recentEmpty: 'No recently used tools yet. Tools you open will appear here automatically.',
    clearRecent: 'Clear Recent',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    favorite: 'Favorite',
    favorited: 'Favorited',

    shareLink: 'Share Link',
    shareLinkCopied: 'Link Copied',
    shareLinkTooLong: 'Content is too long (exceeds 8,000-character URL limit)',
    shareLinkFailed: 'Failed to copy share link',

    catJson: 'JSON Utilities',
    catConvert: 'Format Converters',
    catNet: 'Network & API',
    catEncode: 'Encoders & Decoders',
    catCrypto: 'Cryptography & Hashes',
    catFormat: 'Code Formatters',
    catCss: 'CSS Layout',
    catText: 'Text & Regex Tools',
    catImage: 'Image & Media',
    catRef: 'Quick References',
    catMisc: 'Misc & Utilities'
  },
  'ja-JP': {
    appName: 'DevToolBox',
    tagline: 'モダンで高速なオフライン開発者ツールボックス',
    searchPlaceholder: 'ツール名、コード、キーワードを検索...',
    searchShortcut: 'Ctrl+K',
    clientOnlyNotice: '完全クライアント側処理 · データ送信なし',
    toggleTheme: 'テーマ切り替え',
    lightMode: 'ライトモード',
    darkMode: 'ダークモード',
    languageSelect: '言語切り替え (Language)',
    home: 'ホーム',
    tools: 'ツール',
    categories: 'カテゴリ',
    allTools: 'すべてのツール',
    noResults: '一致するツールが見つかりません',
    copy: 'コピー',
    copied: 'コピー完了',
    clear: 'クリア',
    paste: '貼り付け',
    reset: 'リセット',
    export: 'エクスポート',
    import: 'インポート',
    download: 'ダウンロード',
    upload: 'アップロード',
    format: '整形・フォーマット',
    minify: '圧縮 (Minify)',
    input: '入力',
    output: '出力',

    featureRealtime: 'ミリ秒単位のリアルタイム変換',
    featureClientOnly: 'クライアント限定 · データ通信なし',
    featureDarkMode: '目に優しいダークモード',
    featureSearch: 'Ctrl+K 高速インクリメンタル検索',
    heroTitle: '開発者ツールボックス',
    heroSubtitle: 'JSON整形、暗号化、エンコード/デコード、画像処理、コマンド早見表など485の必須ツールをオフラインで一括提供。',
    getExtension: 'Chrome 拡張機能をインストール',
    homeIntroTitle: 'DevToolBox について',
    homeIntroP1: 'DevToolBox は 485 の便利なツールを備えた無料のオンラインデベロッパーツールボックスです。JSON 処理、フォーマット変換、エンコード、暗号化・ハッシュ、コード整形、テキスト処理、画像処理、リファレンスをカバーします。すべてのツールはブラウザ内でローカルに動作し、データがサーバーにアップロードされることはありません。登録不要で、開くだけで使えます。',
    homeIntroP2: 'JSON の整形、QR コードの生成、ファイルハッシュの計算、HTTP ステータスコードの確認、タイムスタンプの変換など、すべてワンクリックで完了します。ダークモード、Ctrl+K クイック検索、中国語・英語・日本語インターフェースに対応し、PC でもスマホでも使えます。',

    sisterToolsTitle: '同サイトのツール',
    sisterToolsSubtitle: '同じドメイン（zapbits.xyz）で提供している無料のオンラインツールです。',
    mermaidToolName: 'Mermaid オンラインエディタ',
    mermaidToolDesc: 'テキスト記法でフローチャート、シーケンス図、ガントチャート、クラス図・状態図を描画し、リアルタイムプレビューや画像書き出しができます。',
    cyberchefToolName: 'CyberChef データ処理ツール',
    cyberchefToolDesc: 'ブラウザ上でエンコード、デコード、暗号化、復号、データ変換の操作を自在に組み合わせられるツールセットです。',

    favorites: 'お気に入り',
    favoritesEmpty: 'お気に入りのツールはまだありません。ツールカードまたはツールページの星アイコンをクリックして追加できます。',
    recentTools: '最近使ったツール',
    recentEmpty: '最近使ったツールはまだありません。ツールを開くと自動的にここに記録されます。',
    clearRecent: '履歴をクリア',
    addFavorite: 'お気に入りに追加',
    removeFavorite: 'お気に入りから削除',
    favorite: 'お気に入り',
    favorited: 'お気に入り済み',

    shareLink: '共有リンク',
    shareLinkCopied: 'リンクをコピーしました',
    shareLinkTooLong: '内容が長すぎます（URL上限8000文字を超過）',
    shareLinkFailed: '共有リンクのコピーに失敗しました',

    catJson: 'JSON ツール',
    catConvert: 'フォーマット変換',
    catNet: 'ネットワーク＆API',
    catEncode: 'エンコード / デコード',
    catCrypto: '暗号化・ハッシュ',
    catFormat: 'コード整形',
    catCss: 'CSS レイアウト',
    catText: 'テキスト・文字列処理',
    catImage: '画像＆メディア処理',
    catRef: '開発リファレンス・早見表',
    catMisc: '実用ユーティリティ'
  }
};

export const toolTranslations: Record<Language, Record<string, { name: string; description: string }>> = {
  'zh-CN': {},
  'en-US': {
  "json-formatter": {
    "name": "JSON Formatter",
    "description": "Format, validate, beautify and minify JSON data"
  },
  "json-tree": {
    "name": "JSON Tree View",
    "description": "Interactive expandable nodes tree visualization"
  },
  "json-minify-escape": {
    "name": "JSON Minify & Escape",
    "description": "Compress JSON to single line with quote escaping"
  },
  "json-mock": {
    "name": "JSON Mock Generator",
    "description": "Generate mock dataset for testing and prototyping"
  },
  "json-escape": {
    "name": "JSON Escaper",
    "description": "Escape and unescape JSON string values"
  },
  "json-path": {
    "name": "JSONPath Evaluator",
    "description": "Filter and query JSON datasets with JSONPath"
  },
  "json-diff": {
    "name": "JSON Diff",
    "description": "Compare difference between two JSON payloads"
  },
  "json-to-typescript": {
    "name": "JSON → TypeScript",
    "description": "Generate TS interfaces and types from JSON"
  },
  "json-to-go": {
    "name": "JSON → Go Struct",
    "description": "Generate Golang struct definitions from JSON"
  },
  "json-to-java": {
    "name": "JSON → Java Class",
    "description": "Generate POJO class definitions from JSON"
  },
  "json-to-csharp": {
    "name": "JSON → C# Class",
    "description": "Generate C# models with annotations from JSON"
  },
  "json-to-rust": {
    "name": "JSON to Rust Struct",
    "description": "Generate Rust structs with serde annotations from JSON, supporting nested structs and array type inference"
  },
  "json-to-python": {
    "name": "JSON to Python Dataclass",
    "description": "Generate typed Python @dataclass, Pydantic v2 BaseModel, and TypedDict definitions from JSON with nested classes and array inference"
  },
  "json-to-zod": {
    "name": "JSON to Zod Schema",
    "description": "Infer Zod validation schemas and z.infer TypeScript types from any JSON with nested objects, merged object arrays, .int()/.nullable(), and ISO datetime/email/URL detection"
  },
  "json-schema": {
    "name": "JSON Schema Generator",
    "description": "Infer standard JSON Schema definitions"
  },
  "curl-to-code": {
    "name": "cURL to Code",
    "description": "Convert cURL requests to Fetch, Python, and Go code"
  },
  "docker-run-to-compose": {
    "name": "docker run to Compose",
    "description": "Convert docker run commands into standard docker-compose.yml with multiline & quote parsing, ports/volumes/env/resource limits, and unsupported flag warnings"
  },
  "json-to-sql": {
    "name": "JSON to SQL",
    "description": "Convert JSON object arrays to SQL INSERT queries"
  },
  "html-markdown": {
    "name": "HTML ↔ Markdown",
    "description": "Bidirectional converter between HTML and Markdown"
  },
  "markdown-to-html": {
    "name": "Markdown to HTML",
    "description": "Convert Markdown to clean, XSS-sanitized HTML source or full web documents in your browser with GFM tables, task lists, code classes, and live preview"
  },
  "json-yaml": {
    "name": "JSON ↔ YAML",
    "description": "Seamless conversion between JSON and YAML"
  },
  "json-xml": {
    "name": "JSON ↔ XML",
    "description": "Convert between JSON and XML structures"
  },
  "json-csv": {
    "name": "JSON ↔ CSV",
    "description": "Convert JSON to CSV spreadsheet formats"
  },
  "json-toml": {
    "name": "JSON ↔ TOML",
    "description": "Bidirectional JSON and TOML converter"
  },
  "json-properties": {
    "name": "Properties ↔ JSON",
    "description": "Java Properties to JSON config parser"
  },
  "radix": {
    "name": "Radix Base Converter",
    "description": "Convert between Binary, Octal, Decimal, Hex, and Base 2-36"
  },
  "base-converter": {
    "name": "Base Converter (Bitwise & Two's Complement)",
    "description": "Real-time Binary, Octal, Decimal, and Hex converter with BigInt 64-bit+ signed support, 8/16/32/64-bit two's complement, 4-bit grouping, ASCII mapping, and bitwise operations"
  },
  "roman-numeral-converter": {
    "name": "Roman Numeral Converter",
    "description": "Convert between Arabic numbers and Roman numerals in real time (1–3,999 standard subtractive notation plus 4,000–3,999,999 vinculum overline extension), with strict validation, step-by-step breakdown, 1–100 chart, and century reference"
  },
  "rmb-capital": {
    "name": "RMB Capitalizer",
    "description": "Convert numbers to Chinese official uppercase amount"
  },
  "currency-capital": {
    "name": "Global Currency Capitalizer",
    "description": "Spell out numbers in USD, EUR, GBP, JPY, and check dates"
  },
  "query-string": {
    "name": "URL QueryString ↔ JSON",
    "description": "Parse URL query string to JSON object bidirectionally"
  },
  "http-client": {
    "name": "HTTP Client Tester",
    "description": "Lightweight in-browser API testing tool (GET/POST/PUT/DELETE)"
  },
  "cidr": {
    "name": "CIDR Subnet Calculator",
    "description": "Convert IPv4 CIDR & dotted subnet masks, inspect RFC 3021 /31 & /32 boundaries, classify special ranges, and split subnets"
  },
  "websocket": {
    "name": "WebSocket Online Tester",
    "description": "Connect to ws/wss endpoints and test realtime messaging"
  },
  "robots-gen": {
    "name": "Robots.txt Generator",
    "description": "Generate robots.txt crawl rules and sitemap directives"
  },
  "htpasswd-gen": {
    "name": ".htpasswd Auth Generator",
    "description": "Generate HTTP Basic Auth passwords for Nginx and Apache"
  },
  "url-encode": {
    "name": "URL Encode / Decode",
    "description": "Encode or decode standard URL components"
  },
  "base64": {
    "name": "Base64 Encode / Decode",
    "description": "Text and UTF-8 Base64 conversion"
  },
  "unicode": {
    "name": "Unicode Converter",
    "description": "Native Unicode character escape & conversion"
  },
  "html-entities": {
    "name": "HTML Entity Encoder / Decoder",
    "description": "Encode and decode HTML entities locally: special chars (< > & \" '), named, decimal, and hex entities with non-ASCII & Emoji code-point support and invalid-entity detection"
  },
  "jwt": {
    "name": "JWT Decoder",
    "description": "Decode JSON Web Tokens locally in your browser to inspect Header, Payload, standard claims, and expiry status (no signature verification)"
  },
  "morse": {
    "name": "Morse Code Converter",
    "description": "Translate text to Morse code signals with audio playback"
  },
  "md5": {
    "name": "MD5 Hash",
    "description": "Calculate 128-bit MD5 checksums (hex & uppercase)"
  },
  "sha": {
    "name": "SHA-1 / SHA-256 / SHA-512",
    "description": "Standard secure cryptographic hash algorithms"
  },
  "hmac": {
    "name": "HMAC Generator",
    "description": "Keyed-hash message authentication code generator"
  },
  "aes": {
    "name": "AES Encrypt / Decrypt",
    "description": "AES-128/192/256 CBC & ECB mode cipher"
  },
  "des": {
    "name": "DES / 3DES Cipher",
    "description": "Standard Data Encryption Standard cipher"
  },
  "rsa": {
    "name": "RSA Key Pair & Cipher",
    "description": "Generate RSA key pairs and encrypt/decrypt text"
  },
  "crc32": {
    "name": "CRC32 Checksum",
    "description": "Calculate 32-bit cyclic redundancy check values"
  },
  "file-hash": {
    "name": "Browser File Hash Checker",
    "description": "Calculate SHA-256 / MD5 hash of local files securely"
  },
  "uuid": {
    "name": "UUID / NanoID Generator",
    "description": "Bulk generate RFC4122 UUID v4 and NanoIDs"
  },
  "html-format": {
    "name": "HTML Formatter & Minifier",
    "description": "Beautify messy HTML DOM or compress into single line"
  },
  "css-format": {
    "name": "CSS Formatter & Minifier",
    "description": "Clean CSS stylesheet layout and compress bundle size"
  },
  "css-generator": {
    "name": "CSS Triangle & Ribbon Generator",
    "description": "Generate pure CSS triangles and corner ribbon badges"
  },
  "css-visual": {
    "name": "CSS Visual Effects Studio",
    "description": "Visual designer for Box Shadow, Gradient, and Glassmorphism"
  },
  "js-format": {
    "name": "JavaScript Formatter",
    "description": "Prettify and clean up JavaScript source code"
  },
  "code-universal": {
    "name": "Universal Code Formatter",
    "description": "Format multi-language code: Python, Java, PHP, C++, Ruby"
  },
  "header-cookie": {
    "name": "HTTP Header & Cookie Parser",
    "description": "Parse raw HTTP headers and Cookie strings to JSON"
  },
  "sql-format": {
    "name": "SQL Formatter",
    "description": "Format and uppercase SQL queries (MySQL, PostgreSQL, Oracle)"
  },
  "sql-in-clause-generator": {
    "name": "SQL IN Clause Generator",
    "description": "Convert a list of values (newline, comma, tab, semicolon, or space separated) into ready-to-paste SQL IN (...) or WHERE col IN (...) clauses with quote escaping, numeric validation, deduplication, sorting, line wrapping, and Oracle batch splitting"
  },
  "csv-to-sql-insert-generator": {
    "name": "CSV to SQL INSERT Generator",
    "description": "Convert CSV/TSV data into batch SQL INSERT statements locally in your browser with header toggle, delimiter auto-detection, RFC 4180 quoted comma/newline parsing, number & NULL inference, single-quote escaping, batching, and MySQL/PostgreSQL/SQL Server presets"
  },
  "dotenv-example-generator": {
    "name": ".env to .env.example Generator",
    "description": "Client-side .env sanitizer that converts .env files into commit-safe .env.example templates: supports export prefix, quoted values, =/# inside values, empty/placeholder/typed modes (preserving numbers & URL host without credentials), mandatory secret clearing with key list alert, invalid line reporting, and download"
  },
  "xml-format": {
    "name": "XML Formatter & Minifier",
    "description": "Indent or minify XML documents with syntax validation"
  },
  "case-converter": {
    "name": "Letter Case Converter",
    "description": "Convert camelCase, snake_case, PascalCase, and kebab-case"
  },
  "text-diff": {
    "name": "Text Diff Checker",
    "description": "Side-by-side line & char diff comparison"
  },
  "regex-tester": {
    "name": "Regex Tester",
    "description": "Realtime regex testing, capture group color highlighting, positions & replace"
  },
  "text-stats": {
    "name": "Text Word Counter",
    "description": "Count characters, words, lines, and reading time"
  },
  "text-replace": {
    "name": "Batch Text Replacer",
    "description": "Batch find, replace, and filter strings with regex"
  },
  "text-sort": {
    "name": "Text Line Sorter & Deduplicator",
    "description": "Sort lines alphabetically/numerically and deduplicate"
  },
  "text-reverse": {
    "name": "Text Inverter & Reverser",
    "description": "Reverse string characters or flip lines upside down"
  },
  "chinese-convert": {
    "name": "Simplified ↔ Traditional Chinese",
    "description": "Convert between Simplified and Traditional Chinese"
  },
  "pinyin": {
    "name": "Chinese Pinyin Annotator",
    "description": "Convert Chinese characters to Pinyin with tone marks"
  },
  "dbc-sbc": {
    "name": "Half-width ↔ Full-width Converter",
    "description": "Convert between half-width and full-width alphanumeric chars"
  },
  "mars-text": {
    "name": "Martian & Stylized Text",
    "description": "Convert text to retro Martian cipher, bubble, and aesthetic font"
  },
  "batch-process": {
    "name": "Batch String Formatter",
    "description": "Batch add prefix, suffix, line numbers, or join lines"
  },
  "idcard-validator": {
    "name": "ID Card Checksum Validator",
    "description": "Validate national ID card format and calculate 18th check digit"
  },
  "ascii-art": {
    "name": "ASCII Banner Font Generator",
    "description": "Generate Figlet ASCII art text banners for terminals"
  },
  "image-crop": {
    "name": "Image Cropper",
    "description": "Free and preset aspect ratio image cropping"
  },
  "image-resize": {
    "name": "Image Resizer",
    "description": "Resize images locally in your browser by pixels or percentage with aspect-ratio lock, common presets (1080p, avatar, ID photo), and PNG/JPEG/WebP export (never uploaded)"
  },
  "exif-viewer": {
    "name": "Photo Exif Inspector & Cleaner",
    "description": "Inspect camera aperture, ISO, GPS coordinates and strip metadata"
  },
  "signature-extract": {
    "name": "Signature Stamp Extractor",
    "description": "Extract transparent signature seal from paper photos"
  },
  "image-to-pdf": {
    "name": "Images to PDF Converter",
    "description": "Package multiple images into standard A4 PDF documents"
  },
  "doodle-board": {
    "name": "Online Doodle & Whiteboard",
    "description": "Freehand sketching board with shapes, undo/redo, and export"
  },
  "avatar-frame": {
    "name": "Avatar Frame Decorator",
    "description": "Decorate social avatars with holiday ribbons and cyber rings"
  },
  "id-photo-std": {
    "name": "ID Photo Background & Layout",
    "description": "Standard passport photo resizing, background swap and 6-inch print grid"
  },
  "image-grayscale": {
    "name": "Grayscale & B/W Converter",
    "description": "Convert images to weighted grayscale, high-contrast B/W, or vintage sepia"
  },
  "favicon-gen": {
    "name": "Favicon Generator",
    "description": "Generate 16/32/48/180/192/512 PNG favicons, multi-size favicon.ico, HTML <link> tags, and site.webmanifest locally from images or 1–2 characters/Emoji"
  },
  "gif-frames": {
    "name": "GIF Frame Decompiler",
    "description": "Decompose animated GIF into individual frames for preview and download"
  },
  "image-convert": {
    "name": "Image Format Converter",
    "description": "Convert PNG, JPG, WebP, GIF, and AVIF formats"
  },
  "nine-grid": {
    "name": "Nine-Grid Image Slicer",
    "description": "Slice photo into 9 equal tiles for Instagram and social media"
  },
  "watermark": {
    "name": "Image Watermark Tool",
    "description": "Add custom text and tiled security watermarks to photos"
  },
  "image-transform": {
    "name": "Image Rotation & Flip",
    "description": "Rotate clockwise/counter-clockwise and flip horizontally/vertically"
  },
  "image-filters": {
    "name": "Photo Color Filters",
    "description": "Apply vintage, invert, high-contrast, and monochrome filters"
  },
  "image-picker": {
    "name": "Image Color Eyedropper",
    "description": "Pick pixel colors from uploaded image and extract theme palette"
  },
  "placeholder": {
    "name": "Placeholder Image Generator",
    "description": "Generate custom dimension placeholder graphics with text"
  },
  "text-to-image": {
    "name": "Text to Card Image",
    "description": "Render long text, notes, and code snippets into polished card images"
  },
  "signature-pad": {
    "name": "Signature Canvas & Paint",
    "description": "Draw calligraphy signatures on canvas and export transparent PNG"
  },
  "id-photo": {
    "name": "Passport Photo Specs",
    "description": "Quick reference for passport and visa photo dimensions with cropping"
  },
  "image-base64": {
    "name": "Image to Base64 Converter",
    "description": "Convert PNG, JPEG, WebP, GIF, and SVG images locally to raw Base64, Data URI, HTML <img>, and CSS background-image with size expansion stats and Base64-to-image preview (no uploads)"
  },
  "image-compress": {
    "name": "Image Compressor",
    "description": "Client-side photo compression with quality slider"
  },
  "git-commands": {
    "name": "Git Command Cheat Sheet",
    "description": "Comprehensive guide for branching, commits, rebase, and recovery"
  },
  "http-status": {
    "name": "HTTP Status Codes",
    "description": "Complete 1xx to 5xx HTTP response status codes and explanations"
  },
  "mime-type": {
    "name": "MIME Types Lookup",
    "description": "File extensions and Content-Type headers dictionary"
  },
  "ports": {
    "name": "Common Network Ports",
    "description": "Standard network protocols and well-known server port numbers"
  },
  "ascii": {
    "name": "ASCII Character Table",
    "description": "Standard 0-127 ASCII lookup table with hex, dec, and bin"
  },
  "linux-commands": {
    "name": "Linux Commands Cheat Sheet",
    "description": "Categorized Linux sysadmin and shell command cheat sheet"
  },
  "mirror-registry": {
    "name": "Open Source Mirror Registry",
    "description": "Fast mirrors configuration for npm, pip, composer, maven, and docker"
  },
  "public-dns": {
    "name": "Public DNS Directory",
    "description": "Global and regional secure IPv4 / IPv6 DNS server addresses"
  },
  "emoji-symbols": {
    "name": "Emoji & Symbols Directory",
    "description": "Thousands of curated emojis, math symbols, arrows, and currencies"
  },
  "keyboard-symbols": {
    "name": "Keyboard Symbols Nomenclature",
    "description": "Standard English and phonetics for all keyboard keys and symbols"
  },
  "operator-precedence": {
    "name": "Operator Precedence Table",
    "description": "Operator precedence and associativity in JS, Python, C++, Java, PHP"
  },
  "periodic-table": {
    "name": "Periodic Table of Elements",
    "description": "Interactive 118 chemical elements with electronegativity and atomic weight"
  },
  "android-permissions": {
    "name": "Android Permissions Guide",
    "description": "Dangerous runtime permissions list, API level, and manifest snippets"
  },
  "js-events": {
    "name": "JavaScript DOM Events Guide",
    "description": "Mouse, keyboard, form, window, and touch DOM events with bubbling traits"
  },
  "web-fonts": {
    "name": "Web Safe Font Stacks",
    "description": "Modern cross-platform CSS font-family fallback stacks with live preview"
  },
  "semver-checker": {
    "name": "Semver Comparator & Range Checker",
    "description": "Parse SemVer 2.0.0 versions, compare precedence segment-by-segment (including pre-release rules and build metadata handling), and test range satisfaction (^, ~, >=, <=, >, <, =, x-ranges, ||, space AND, hyphen ranges) locally"
  },
  "mock-data": {
    "name": "Multi-Format Mock Data Generator",
    "description": "Generate realistic mock data in JSON, YAML, CSV, TSV, or TOML"
  },
  "renovation-calc": {
    "name": "Renovation Materials Calculator",
    "description": "Calculate floor tiles, wall tiles, flooring, wallpaper, and paint"
  },
  "qr-decode": {
    "name": "QR Code Scanner",
    "description": "Instant client-side QR image decoder"
  },
  "unit-converter": {
    "name": "Unit Converter",
    "description": "Storage data units (B/KB/MB/GB) and CSS length (px/rem/vw) converter"
  },
  "time-unit-converter": {
    "name": "Time Unit Converter",
    "description": "Bidirectional real-time converter across seconds, minutes, hours, days, weeks, months (30d), and years (365d), with workday mode (8h/day), quick duration presets, and smart formatting"
  },
  "size-converter": {
    "name": "International Size Converter",
    "description": "Convert CN, US, UK, EU, and JP clothing (women/men/kids) and shoe (women/men) sizes with foot-length (cm) lookup and highlighted reference charts (brand fits vary; for reference only)"
  },
  "world-clock": {
    "name": "World Clock",
    "description": "Real-time clocks for 24 global cities with custom IANA timezone picker, interactive time slider, city/local time conversion, day/night & 9:00–18:00 work-hour indicators, and cross-timezone meeting planner"
  },
  "timestamp": {
    "name": "Unix Timestamp Converter",
    "description": "Bidirectional Unix timestamp (s/ms) and Local/UTC date-time converter with ISO 8601 and relative time"
  },
  "discord-timestamp-generator": {
    "name": "Discord Timestamp Generator",
    "description": "Generate all 7 Discord dynamic timestamp codes (t/T/d/D/f/F/R) from local date-time or Unix seconds/milliseconds with live localized previews and relative countdown"
  },
  "cron": {
    "name": "Cron Expression Generator",
    "description": "Visually build, parse, and validate standard 5-field Cron / Crontab expressions with field-level errors and the next 10 local execution times"
  },
  "user-agent": {
    "name": "User-Agent Inspector",
    "description": "Analyze browser, OS, engine and device from User-Agent string"
  },
  "barcode-gen": {
    "name": "Barcode Generator",
    "description": "Client-side Code 128 barcode generator with SVG export"
  },
  "lunar-calendar": {
    "name": "Lunar & Solar Calendar",
    "description": "Solar and Lunar calendar converter with Chinese Zodiac and solar terms"
  },
  "keycode-tester": {
    "name": "Keyboard Test & KeyCode Tester",
    "description": "Local full-size ANSI 104-key keyboard tester & KeyCode inspector: live pressed/tested key highlights, coverage progress & simultaneous NKRO counter, event.key/code/keyCode/which/location and modifier status, safe unknown code handling, reset, and searchable KeyCode cheat sheet. Zero uploads or storage."
  },
  "chart-generator": {
    "name": "Lightweight Chart Builder",
    "description": "Build pie charts, bar charts, line graphs and export vector SVG"
  },
  "perception-lab": {
    "name": "Reaction Time Test & Colorblind Test",
    "description": "Local millisecond reaction speed test (5-round set with best/worst/average/median stats, rating, false-start detection, mouse/touch/Space support, copyable summary) plus Ishihara color blindness self-check"
  },
  "disk-bandwidth": {
    "name": "Disk Partition & Bandwidth Calc",
    "description": "Windows exact integer partition calculator and Gigabit download estimator"
  },
  "health-calc": {
    "name": "Health Index & Blood Type Heredity",
    "description": "BMI, BMR metabolic rate, TDEE, and ABO parental blood type predictor"
  },
  "timer-lucky": {
    "name": "Stopwatch, Countdown & Lucky Draw",
    "description": "High-precision lap stopwatch, meeting timer, and random name picker"
  },
  "grid-paper": {
    "name": "Grid & Practice Paper Generator",
    "description": "Generate printable calligraphy grids, coordinate grids, and dot matrix A4"
  },
  "file-inspector": {
    "name": "Magic Bytes File Type Inspector",
    "description": "Inspect binary magic bytes to detect real file types behind extensions"
  },
  "text-arrange": {
    "name": "Text Typesetting & Cleaner",
    "description": "Auto format spacing between Chinese and English, clean line breaks"
  },
  "markdown": {
    "name": "Markdown Live Editor",
    "description": "Split-screen Markdown editor with realtime HTML preview and export"
  },
  "random-generator": {
    "name": "Random Data Batch Generator",
    "description": "Generate fake names, phones, credit cards, emails, and addresses"
  },
  "jwt-generator": {
    "name": "JWT Generator",
    "description": "Sign HS256 / HS384 / HS512 JWTs online and verify signatures"
  },
  "password-strength": {
    "name": "Password Strength Checker",
    "description": "Locally estimate password entropy, combinations, weak patterns, and 4-tier crack times with actionable tips (never uploaded)"
  },
  "lorem-ipsum": {
    "name": "Lorem Ipsum Generator",
    "description": "Generate English Lorem Ipsum and Chinese placeholder text by paragraphs, sentences per paragraph, sentences, or words with classic start toggle, HTML <p> wrapping, plain/HTML dual output, and live word/character stats"
  },
  "slug": {
    "name": "Slug Generator",
    "description": "Convert titles to URL-friendly slugs, Chinese to pinyin automatically"
  },
  "markdown-table": {
    "name": "Markdown Table Generator",
    "description": "Visually edit tables and generate standard Markdown tables, with CSV paste import"
  },
  "yaml-to-json": {
    "name": "YAML to JSON Converter",
    "description": "Parse and convert YAML to formatted JSON with anchor/alias expansion, multiline strings, and optional _comment preservation"
  },
  "json-to-yaml": {
    "name": "JSON to YAML Converter",
    "description": "Convert JSON to clean, spec-compliant YAML with nested object/array formatting, special-character escaping, and configurable indent, quote style, and null handling"
  },
  "password-generator": {
    "name": "Password Generator",
    "description": "Generate high-strength random passwords using crypto.getRandomValues with length 4–64, character set toggles, duplicate/ambiguous exclusion, entropy & crack-time estimation, and presets"
  },
  "diff-checker": {
    "name": "Text Diff Checker",
    "description": "Compare two pieces of code, copy, or config side by side with line/word highlights, aligned line numbers, diff navigation, similarity stats, and report export"
  },
  "word-counter": {
    "name": "Word Counter",
    "description": "Real-time count of characters (with/without spaces), Chinese characters, English words, lines, paragraphs, sentences, CN/EN reading time, and Top 10 frequency"
  },
  "color-converter": {
    "name": "Color Format Converter",
    "description": "Convert between HEX, RGB, HSL, HSV, and CSS variables in real time with WCAG AA/AAA contrast check, color harmonies, and local recent history"
  },
  "base64-encoder": {
    "name": "Base64 Encoder & Decoder",
    "description": "Client-side Base64 encoding/decoding for UTF-8 text and any file, supporting URL-safe mode (-/_ without padding), Data URI toggle, size stats, and file restoration"
  },
  "json-to-csv": {
    "name": "JSON to CSV Converter",
    "description": "Convert JSON object arrays or single objects to RFC 4180 CSV with nested flattening (a.b / a[0]), delimiter & newline options, and UTF-8 BOM for Excel"
  },
  "csv-to-json": {
    "name": "CSV to JSON Converter",
    "description": "Parse RFC 4180 CSV into JSON object arrays with quote escaping, multi-line cells, custom delimiters (, / ; / Tab), type auto-detection, and line-level error reporting"
  },
  "typing-test": {
    "name": "Typing Speed Test",
    "description": "Timed Chinese and English typing speed test with live green/red character comparison, backspace correction, WPM/CPM calculation, accuracy stats, and result summary"
  },
  "html-to-markdown": {
    "name": "HTML to Markdown Converter",
    "description": "Client-side HTML to Markdown converter supporting headings, nested lists, GFM tables, code blocks with language detection, live preview, and script/style stripping"
  },
  "html-to-text": {
    "name": "HTML to Plain Text",
    "description": "Client-side HTML tag stripper that outputs clean plain text with block-level line breaks, entity decoding, optional link URL appending, script/style/svg removal, and whitespace cleanup"
  },
  "word-frequency": {
    "name": "Word Frequency Analyzer",
    "description": "Client-side Chinese & English word frequency analyzer with CJK segmentation, case sensitivity toggle, CN/EN stopword filtering, length & language filters, Top N ranking, bar cloud chart, and CSV export"
  },
  "llm-token-counter": {
    "name": "LLM Token Counter & Estimator",
    "description": "Client-side heuristic LLM token estimator for GPT-4o, Claude, Gemini & DeepSeek/Qwen with character category breakdown, UTF-8 byte & word stats, and 8K–2M context window usage bars"
  },
  "flexbox-generator": {
    "name": "Flexbox Layout Generator",
    "description": "Visually tweak Flexbox container properties with live preview and CSS output"
  },
  "grid-generator": {
    "name": "Grid Layout Generator",
    "description": "Visually configure CSS Grid rows, columns, gaps and alignment with live preview"
  },
  "css-gradient-generator": {
    "name": "CSS Gradient Generator",
    "description": "Visually craft linear and radial multi-stop CSS gradients with presets, drag-to-reorder stops, optional -webkit- prefix, and PNG export"
  },
  "css-easing-generator": {
    "name": "CSS Easing Generator",
    "description": "Visually tune cubic-bezier easing curves with interactive control handles, overshoot support, live animation comparison, and one-click CSS copy"
  },
  "box-shadow-generator": {
    "name": "CSS Box Shadow Generator",
    "description": "Visually craft multi-layer CSS box-shadow effects and inset shadows with up to 5 layers, layer visibility & ordering, light/dark preview canvas, and one-click presets"
  },
  "color-palette-generator": {
    "name": "Color Palette Generator",
    "description": "Generate harmonious 5-color palettes (monochromatic, analogous, complementary, triadic, tetradic, split-complementary, square) with swatch locking, saturation/lightness tuning, HEX/RGB/HSL copy, CSS variables, Tailwind config, and PNG export"
  },
  "css-clamp-generator": {
    "name": "CSS clamp() Generator",
    "description": "Calculate fluid CSS clamp() expressions for responsive typography and spacing with px/rem conversion, customizable root font size, live viewport slider preview, and min/mid/max breakpoint table"
  },
  "css-border-radius-generator": {
    "name": "CSS Border Radius Generator",
    "description": "Visually customize individual four-corner and elliptical (h / v) border-radius values with px/% units, uniform sync, shape presets, and instant CSS & Tailwind arbitrary class output"
  },
  "text-repeater": {
    "name": "Text Repeater",
    "description": "Repeat any text 1–10,000 times locally with none/space/newline/custom separators, auto numbering, whitespace trimming, character & line stats, and 1M-character safety protection"
  },
  "screen-resolution-checker": {
    "name": "Screen Resolution Checker",
    "description": "Detect your live screen resolution, available area, browser viewport and window size, DPR, color depth, and orientation locally with estimated physical pixels and a common resolution reference table"
  },
  "dns-lookup": {
    "name": "DNS Lookup",
    "description": "Look up A / AAAA / CNAME / MX / TXT and other DNS records via DoH"
  },
  "ip-lookup": {
    "name": "IP Lookup",
    "description": "Look up a public IP's location, ISP, ASN and timezone"
  },
  "bcrypt": {
    "name": "bcrypt Generator",
    "description": "Generate and verify bcrypt password hashes entirely in your browser"
  },
  "chmod": {
    "name": "Chmod Calculator",
    "description": "Convert Linux file permissions between octal (755) and symbolic (rwxr-xr-x) and generate chmod commands"
  },
  "gitignore": {
    "name": ".gitignore Generator",
    "description": "Combine and deduplicate Node, Python, Java, Go, Rust, OS and IDE templates to copy or download a .gitignore file"
  },
  "html-jsx": {
    "name": "HTML to JSX Converter",
    "description": "Convert HTML to React JSX in real time: className, htmlFor, inline style objects, JSX comments, and self-closing void tags"
  },
  "meta-tags": {
    "name": "Meta Tags Generator",
    "description": "Generate basic SEO, Open Graph, and Twitter Card meta tags in real time with one-click copy and HTML download"
  },
  "sitemap-generator": {
    "name": "Sitemap Generator",
    "description": "Paste URLs with automatic deduplication and validation to generate standard sitemap.xml with changefreq and priority settings"
  },
  "sri-hash": {
    "name": "SRI Hash Generator",
    "description": "Generate Subresource Integrity hashes (SHA-256 / SHA-384 / SHA-512) and HTML script/link tags for CDN JS and CSS assets"
  },
  "json-typescript": {
    "name": "JSON to TypeScript",
    "description": "Convert JSON to TypeScript interface or type definitions in real time with nested objects, arrays, union types, and optional fields"
  },
  "base32-base58": {
    "name": "Base32 / Base58 Encoder & Decoder",
    "description": "Real-time bidirectional Base32 (RFC 4648) and Base58 (Bitcoin) encoding & decoding with UTF-8 text and Hex modes"
  },
  "timezone-converter": {
    "name": "Timezone Converter",
    "description": "Convert dates and times across global timezones in real time with automatic DST handling and multi-timezone comparison"
  },
  "code-minifier": {
    "name": "Code Minifier (CSS / JS / HTML)",
    "description": "Safely minify CSS, JavaScript, and HTML in your browser by stripping comments and extra whitespace with live byte & ratio stats"
  },
  "json-to-excel": {
    "name": "JSON to Excel (.xlsx)",
    "description": "Preview JSON arrays or objects as a live table and export standard .xlsx Excel spreadsheets locally"
  },
  "json-to-markdown-table": {
    "name": "JSON to Markdown Table",
    "description": "Convert JSON arrays or objects into standard Markdown tables with nested key flattening, alignment options, symbol escaping, and live preview"
  },
  "csv-to-markdown-table": {
    "name": "CSV to Markdown Table",
    "description": "Convert CSV into standard Markdown tables in your browser with quoted field parsing, pipe & newline escaping, header toggle, per-column alignment, empty-cell fill, blank-line removal, and live preview"
  },
  "date-calculator": {
    "name": "Date Calculator",
    "description": "Calculate date intervals, add or subtract calendar/workdays, check weekdays, and count down to target dates"
  },
  "url-parser": {
    "name": "URL Parser",
    "description": "Parse URL protocol, credentials, host, port, path segments, query parameters, and fragment with one-click copy and live query editing"
  },
  "utm-builder": {
    "name": "UTM Parameter Builder",
    "description": "Build campaign tracking URLs with utm_source, utm_medium, utm_campaign, utm_term, and utm_content while preserving existing query params and #fragment, with channel presets and a parameter breakdown table"
  },
  "nginx-reverse-proxy-generator": {
    "name": "Nginx Reverse Proxy Config Generator",
    "description": "Generate Nginx reverse proxy server config snippets locally with HTTP/HTTPS ports, 301 redirect, SSL cert placeholders, host:port or Unix socket upstream, WebSocket, real IP headers, Gzip, timeouts, and optional static root, with copy and .conf download"
  },
  "csp-header-generator": {
    "name": "CSP & Security Header Generator",
    "description": "Build Content-Security-Policy (with Report-Only mode) and common HTTP security headers (X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy, HSTS) locally with Strict, Compatible, and WordPress presets, per-source validation, and Raw / Nginx / Apache / Next.js export"
  },
  "mac-address-generator": {
    "name": "MAC Address Generator",
    "description": "Batch-generate 1–1000 random MAC addresses locally with Web Crypto API; supports colon, hyphen, Cisco dot, and plain formats, upper/lowercase, unicast/multicast and locally administered bits, optional 3-byte OUI prefix, plus MAC validation and bit-level parsing"
  },
  "ipv6-converter": {
    "name": "IPv6 Expander & Compressor",
    "description": "Validate IPv6 addresses locally, expand to full 8×4 hex notation, compress canonically per RFC 5952, parse IPv4-embedded addresses, classify address types, analyze optional CIDR prefixes, and generate ip6.arpa reverse DNS"
  },
  "download-time-calculator": {
    "name": "Download Time Calculator",
    "description": "Estimate file download and upload time from file size (KB/MB/GB/TB, base 1000/1024) and bandwidth (Kbps/Mbps/Gbps/MB/s, 1 Byte = 8 bits), compare common broadband tiers, or reverse-calculate required bandwidth"
  },
  "color-picker": {
    "name": "Color Picker & Palette",
    "description": "Visual HSV/alpha color picker with live HEX/RGB/HSL/HSV conversion, 5 harmony palette modes, Tailwind/Material swatches, and WCAG 2.1 contrast preview"
  },
  "contrast-checker": {
    "name": "Color Contrast Checker",
    "description": "Calculate WCAG 2.1 contrast ratio between foreground and background colors with live AA / AAA ratings and readability preview"
  },
  "color-blindness-simulator": {
    "name": "Color Blindness Simulator",
    "description": "Simulate how colors and local images look under Protanopia, Deuteranopia, Tritanopia, and Achromatopsia with side-by-side comparison, Hex copy, and palette accessibility advice"
  },
  "mortgage-calculator": {
    "name": "Mortgage Calculator",
    "description": "Calculate monthly payments, total interest, amortization schedule, and early prepayment savings for equal payment & equal principal loans"
  },
  "mortgage-prepayment-calculator": {
    "name": "Mortgage Prepayment Calculator",
    "description": "Simulate mortgage early repayment for equal payment and equal principal loans, comparing shorten-term vs. reduce-payment strategies with interest savings and new payoff dates"
  },
  "mortgage-repayment-comparison": {
    "name": "Mortgage Repayment Comparison",
    "description": "Compare Equal Principal & Interest vs. Equal Principal mortgage repayments side by side with monthly payment trends, total interest difference, commercial/fund rate presets, and practical recommendations"
  },
  "totp-generator": {
    "name": "TOTP Authenticator Generator",
    "description": "Generate RFC 6238 6/8-digit TOTP verification codes compatible with Google Authenticator from a Base32 secret with live countdown"
  },
  "compound-interest": {
    "name": "Compound Interest Calculator",
    "description": "Calculate final balance, total interest, principal share, and year-by-year growth chart with optional monthly contributions"
  },
  "car-loan-calculator": {
    "name": "Car Loan Calculator",
    "description": "Calculate monthly payments, total interest, total repayment, and first 12 months schedule for auto loans with down payment linkage"
  },
  "text-to-speech": {
    "name": "Text to Speech",
    "description": "Read text aloud locally using browser built-in SpeechSynthesis with speed, pitch, volume, voice selection, and live highlight"
  },
  "discount-calculator": {
    "name": "Discount Calculator",
    "description": "Calculate sale price, savings amount and percentage from fold or % OFF, with multi-item totals and spend-X-save-Y threshold mode"
  },
  "percentage-calculator": {
    "name": "Percentage Calculator",
    "description": "Calculate Y% of X, what percent X is of Y, percentage change (increase/decrease) from X to Y, and values adjusted by ±Y% with formula steps"
  },
  "gpa-calculator": {
    "name": "GPA Calculator",
    "description": "Calculate credit-weighted semester GPA and cumulative GPA locally using 4.0 letter grades (A+ to F) or percentage scores with dynamic course rows"
  },
  "grade-calculator": {
    "name": "Grade Calculator",
    "description": "Calculate weighted average grades with US +/- letter tiers, auto-normalize weights not summing to 100%, and find the final exam score needed to reach your target grade"
  },
  "fraction-calculator": {
    "name": "Fraction Calculator",
    "description": "Add, subtract, multiply, and divide fractions with exact BigInt arithmetic and step-by-step LCD/GCD reduction, simplify fractions, convert mixed and improper numbers, and convert between fractions, decimals (including repeating cycles), and percentages"
  },
  "prime-number-checker": {
    "name": "Prime Number Checker",
    "description": "Check primality with deterministic Miller-Rabin up to ±10¹⁸, compute prime factorization in exponential and expanded forms with divisor counts, find previous/next primes, and list primes in any interval using a segmented sieve"
  },
  "online-metronome": {
    "name": "Online Metronome",
    "description": "Client-side Web Audio metronome with 30–240 BPM control, presets, time signatures (2/4 to 12/8), customizable beat accents, tempo markings (Largo to Presto), and Tap Tempo with outlier filtering"
  },
  "spin-the-wheel": {
    "name": "Spin the Wheel",
    "description": "Client-side random wheel spinner and name picker: 2–100 custom options with blank-line filtering and optional deduplication, colorful SVG wheel with eased animation, quick presets, remove-after-spin mode, spin history, and copyable results. Zero uploads or storage."
  },
  "random-number-generator": {
    "name": "Random Number Generator",
    "description": "Client-side random number generator: generate 1–1000 random integers or decimals (0–10 decimal places) within a custom range, with unique mode, ascending/descending sorting, min/max/average/sum statistics, quick presets, and one-click copy. Powered by Web Crypto API with zero uploads or storage."
  },
  "coin-flip": {
    "name": "Coin Flip",
    "description": "Client-side 3D animated coin flipper: single flips and batch flips (10, 100, or custom 1–1000), heads/tails counts and ratio bar, longest streak statistics, flip history, reset, and copyable results. Powered by Web Crypto API with zero uploads or storage."
  },
  "scientific-calculator": {
    "name": "Scientific Calculator",
    "description": "Client-side scientific calculator with a custom parser (no eval/Function): basic arithmetic, parentheses, exponents, percent, factorial, trig/inverse trig (DEG/RAD), ln/log10/log2, roots, constants π and e, in-memory history, keyboard support, presets, and copyable results. Zero uploads or storage."
  },
  "click-speed-test": {
    "name": "Click Speed Test (CPS)",
    "description": "Client-side click speed and CPS test with 1/5/10/30/60s presets, large mouse/touch click pad (selection and double-tap zoom prevented), live clicks/time left/CPS, score card (total clicks, average/peak CPS, average & fastest intervals, rating scale), rhythm distribution chart, and copyable results. Zero uploads or storage."
  },
  "mouse-test": {
    "name": "Mouse Test",
    "description": "Client-side mouse button, scroll wheel, and double-click tester: live SVG diagram highlighting Left/Middle/Right/Side (Back & Forward) buttons with down/up counts, 4-way wheel counts and cumulative deltas, configurable double-click window with ultra-fast bounce (<80ms) warning, last event & bitmask inspector, copyable report, and reset. Prevents context menu, middle autoscroll, and page scroll inside the zone. Zero uploads or storage."
  },
  "team-generator": {
    "name": "Random Team Generator",
    "description": "Client-side random team and group maker: newline/comma/semicolon/tab-separated name parsing, live member count with optional deduplication, balanced splitting by number of teams or team size (size difference ≤ 1, spread or merge remainder modes), numeric/letter team labels with custom prefix, Web Crypto Fisher-Yates shuffle, card grid, multi-line/compact copy, reshuffle, and reset. Zero uploads or storage."
  },
  "bingo-card-generator": {
    "name": "Bingo Card Generator",
    "description": "Client-side printable 5×5 bingo card generator: classic B/I/N/G/O number ranges (1–15, 16–30, 31–45, 46–60, 61–75, unique per column) and custom word modes, toggleable center FREE space, batch generation (1/2/4/6 unique cards), custom title, quick presets, copy text, and clean print-only card layout powered by Web Crypto API. Zero uploads or storage."
  },
  "secret-santa-generator": {
    "name": "Secret Santa Generator",
    "description": "Client-side Secret Santa and gift exchange draw generator: newline/comma/semicolon-separated participant parsing with live count and duplicate warnings, one-way or mutual exclusion rules with unsolvability detection (derangement shuffle plus bipartite matching fallback), privacy-first click-to-reveal cards with show/hide all toggle, and per-person message or full pairing copy formats. Zero uploads or storage."
  },
  "random-name-generator": {
    "name": "Random Name Generator",
    "description": "Client-side Chinese and English random name generator: built-in surname and given-name pools, language toggle (zh/en), gender tendency filter (any/male/female for pool inclination only), batch quantities (1/5/10/20/50) with in-batch deduplication, line-by-line or comma-separated preview, single-item and copy-all buttons, and regenerate. Zero network requests, uploads, or storage."
  },
  "word-search-generator": {
    "name": "Word Search Generator",
    "description": "Client-side printable word search puzzle generator: validates and deduplicates A–Z word lists, configurable 8×8 to 20×20 grids, Easy/Medium/Hard direction sets (horizontal, vertical, diagonal, and reverse), randomized intersecting placement with answer coordinates, toggleable answer highlights, copy puzzle or answer key, and clean print-only puzzle & word list layout. Zero network requests, uploads, or storage."
  },
  "sudoku-generator": {
    "name": "Sudoku Generator",
    "description": "Client-side unique-solution Sudoku generator and online player: Easy (36–44 clues), Medium (30–35), and Hard (24–29) difficulties with solver-verified uniqueness, interactive 9×9 grid with keyboard/numpad input and arrow navigation, real-time row/column/box conflict highlighting, check/hint/show-answer overlay (preserving progress), optional timer, copy puzzle or solution, and clean print-only puzzle layout. Zero network requests, uploads, or storage."
  },
  "crossword-generator": {
    "name": "Crossword Generator",
    "description": "Client-side crossword puzzle generator and online player: parses custom WORD: clue lists (supports :, |, Tab, ;, comma, and dash separators with deduplication and validation), compact/standard/spacious layouts (10–20 max grid), intersection-first connected placement with explicit unplaced-word reports, standard Across/Down numbering, keyboard play with arrow navigation, check/hint/show-answer overlay (preserving progress), copy puzzle or answers, and clean print-only layout. Zero network requests, uploads, or storage."
  },
  "maze-generator": {
    "name": "Maze Generator",
    "description": "Client-side printable maze generator and online player: Easy/Medium/Hard/Expert presets and custom 5×5 to 51×51 dimensions, Long Corridors (DFS), Balanced (Growing Tree), and High Branching (Prim) styles, mathematically guaranteed unique path from start to exit, Arrow/WASD and on-screen D-pad play with live step count and timer, toggleable solution path, ASCII puzzle/solution copy, and clean A4 print-only layout. Zero network requests, uploads, or storage."
  },
  "minesweeper": {
    "name": "Minesweeper",
    "description": "Play classic Minesweeper online in your browser: Beginner (9×9, 10 mines), Intermediate (16×16, 40 mines), and Expert (16×30, 99 mines) difficulties with guaranteed safe first click, automatic flood-fill reveal, left-click reveal, right-click flag, chord reveal on numbers, mobile long-press flagging & reveal/flag mode toggle, live timer and remaining mine counter. Zero network requests, uploads, or storage."
  },
  "memory-match-game": {
    "name": "Memory Match Game",
    "description": "Play a client-side memory card matching game in your browser: 4 image-free themes (Fun Emoji, Animals, Symbols, Numbers) and 4 difficulties (Easy 4×3 / 6 pairs, Medium 4×4 / 8 pairs, Hard 6×4 / 12 pairs, Expert 6×6 / 18 pairs) with smooth 3D flip animations, move counter, matched progress, accuracy, live timer, star rating, and victory celebration. Zero network requests, uploads, or storage."
  },
  "2048-game": {
    "name": "2048 Game",
    "description": "Play classic 2048 online in your browser: 4×4 grid with keyboard Arrow keys / WASD, touch swipe gestures, and directional buttons, authentic single-merge-per-move rules, smooth merge & spawn animations, live score, in-session best score, moves, and max tile tracking, plus 2048 victory prompt with keep-playing mode. Zero network requests, uploads, or localStorage persistence."
  },
  "snake-game": {
    "name": "Snake Game",
    "description": "Play classic Snake online in your browser: crisp 20×20 Canvas board with keyboard Arrow keys / WASD, touch swipe gestures, and directional buttons, 4 speed tiers (Slow / Normal / Fast / Turbo), anti-reversal direction queue, live score, in-session best score, length, and foods eaten tracking, plus Start / Pause / Restart controls. Zero network requests, uploads, or localStorage persistence."
  },
  "tic-tac-toe": {
    "name": "Tic-Tac-Toe",
    "description": "Play classic Tic-Tac-Toe online in your browser: 3×3 grid with 2-Player mode and Computer AI (Easy random / Medium defensive / Hard unbeatable Minimax), choice of X/O and first move, in-session scoreboard, winning line highlight, and instant restart. Zero network requests, uploads, or localStorage persistence."
  },
  "hangman-game": {
    "name": "Hangman Game",
    "description": "Play classic Hangman online in your browser: 90 curated words across 5 categories (Tech, Animals, Food, Science, Travel) and 3 difficulty levels with trilingual hints (EN/ZH/JA), crisp SVG progress drawing, on-screen and physical A–Z keyboard input, toggleable hints, new word button, and in-session win/streak stats. Zero network requests, uploads, or localStorage persistence."
  },
  "gomoku": {
    "name": "Gomoku (Five in a Row)",
    "description": "Play classic 15×15 Gomoku (Five in a Row) online in your browser: wood-toned SVG board with 2-Player mode and tactical AI (wins immediately, blocks fours and open threes), free-style rules (no forbidden moves), undo, restart, winning line highlight, move coordinate hints, and in-session scoreboard. Zero network requests, uploads, or localStorage persistence."
  },
  "reversi": {
    "name": "Reversi (Othello)",
    "description": "Play classic 8×8 Reversi (Othello) online in your browser: 2-Player mode and heuristic AI (scores flips plus corner/edge weights), legal move hints with flip previews, automatic pass handling, undo, restart, live disc counters, and in-session scoreboard. Zero network requests, uploads, or localStorage persistence."
  },
  "sliding-puzzle": {
    "name": "Sliding Puzzle (15 Puzzle)",
    "description": "Play classic 3×3 (8-puzzle), 4×4 (15-puzzle), and 5×5 (24-puzzle) number sliding puzzles online in your browser. Shuffled with random legal moves for guaranteed solvability, featuring click/Arrow-key/WASD/touch-swipe controls, live moves, timer, Manhattan distance, in-place hints, and in-session best records. Zero network requests, uploads, or localStorage persistence."
  },
  "connect-four": {
    "name": "Connect Four",
    "description": "Play classic 7×6 Connect Four (Four in a Row) online in your browser: gravity drop animation, column hover previews, 2-Player mode and tactical AI (wins immediately, blocks opponent threats, avoids gifting wins), keyboard 1–7 shortcuts, undo, restart, winning four-disc highlight, recent move list, and in-session scoreboard. Zero network requests, uploads, or localStorage persistence."
  },
  "checkers": {
    "name": "Checkers",
    "description": "Play classic 8×8 American Checkers (Draughts) online in your browser: diagonal moves, forced captures, multi-jump chains, and king crowning, with 2-Player mode and Alpha-Beta AI, legal move and capture highlights, undo, restart, live piece/king counts, recent move log, and in-session scoreboard. Zero network requests, uploads, or localStorage persistence."
  },
  "tile-matching-game": {
    "name": "Tile Matching Game (Mahjong Connect)",
    "description": "Play classic Tile Matching (Mahjong Connect / Shisen-Sho) online in your browser: eliminate pairs connectable within 2 turns (straight, L-shape, or Z/U-shape) including outer-border paths, with 4 no-image CSS/Unicode themes (Fruits, Animals, Mahjong, Symbols), 4 difficulties (6×4 to 12×8), SVG path highlights, hints, manual shuffle, automatic deadlock reshuffling, combo scoring, timer, star ratings, and keyboard shortcuts (H/S/R). Zero network requests, uploads, or localStorage persistence."
  },
  "block-fall-game": {
    "name": "Block Fall Game",
    "description": "Play classic falling blocks (Block Fall) online in your browser: 10×20 high-DPI Canvas board with all 7 block shapes, rotation with wall kicks, ghost landing preview, 7-bag randomizer, hold slot, next-3 preview, single/double/triple/quad line clears with combo bonus, levels 1–15, plus keyboard and touch controls. Zero network requests, uploads, or localStorage persistence."
  },
  "battleship-game": {
    "name": "Battleship Game",
    "description": "Play classic 10×10 Battleship online in your browser: deploy all 5 ships manually or randomly (press R to rotate) with live placement preview, take alternating shots with hit flames and sunk-ship highlights, challenge Easy (random) or Normal (hunt & chase) AI, track shot logs and accuracy, in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "chess": {
    "name": "Chess",
    "description": "Play classic 8×8 Chess online in your browser with full rules: castling, en passant, pawn promotion, check, checkmate, stalemate, threefold repetition, and 50-move draw. Features 2-Player and 2-level AI (1-ply / 2-ply Alpha-Beta), legal move highlights, board flip, undo, SAN move log, captured pieces & material diff, and in-session scoreboard in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "solitaire": {
    "name": "Solitaire (Klondike)",
    "description": "Play classic Klondike Solitaire online in your browser: 52-card deck with Draw 1 / Draw 3 modes, stock recycling, 7 alternating-color descending tableau columns, 4 same-suit A–K foundations, auto-flip, double-click to foundation, auto-complete, hint, undo, move counter, timer, and in-session stats in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "bubble-shooter": {
    "name": "Bubble Shooter",
    "description": "Play classic Bubble Shooter online in your browser on a staggered hexagonal grid: bounce-shot aiming guide, match 3+ same-color popping, floating cluster drops for double points, 3 stages (4/5/6 colors), ceiling drop countdown, current/next bubble swap, colorblind symbols, mouse/touch/keyboard controls, pop & drop animations, and in-session stats in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "match-three": {
    "name": "Match Three Game",
    "description": "Play classic gem Match Three puzzle online in your browser: 8×8 board with 3 modes (5/6/7 colors), guaranteed match-free playable starts, click/swipe/keyboard swapping, automatic revert on non-matching swaps, 3+ match clearing, cascading gravity refills with combo multipliers, deadlock auto-reshuffle, smart hint, colorblind number toggle, and in-session stats in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "brick-breaker": {
    "name": "Brick Breaker",
    "description": "Play classic Brick Breaker (Breakout-style) online in your browser: crisp Canvas physics with 5 handcrafted levels, 1/2/3-HP reinforced bricks, angle-based paddle deflection, combo bonuses, falling power-ups (Wide Paddle, Slow Ball, Extra Life), mouse/touch/keyboard controls, pause/restart/level select, and in-session stats in English, Chinese, and Japanese. Zero network requests, uploads, or localStorage persistence."
  },
  "tower-defense": {
    "name": "Tower Defense",
    "description": "Play classic Tower Defense online in your browser: a winding 14x9 tactical path with 10 escalating waves (Grunt, Runner, Armored, Boss), 3 upgradeable towers (Arrow single-target, Frost slow, Cannon AoE splash) up to Lv.3, target priority toggles (First/Strong/Closest), 70% sell refund, range preview, 1x/2x speed, pause/restart, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "endless-runner": {
    "name": "Endless Runner",
    "description": "Play Endless Runner online in your browser: crisp high-DPI Canvas parallax scrolling with a dynamic dawn-to-twilight sky, jump (plus mid-air fast-fall) and duck to dodge low barriers, tall monoliths, double crates, and low-flying gliders. Speed ramps up smoothly with distance while obstacle gaps stay physically passable. Keyboard (Space/Up/Down), touch tap/swipe controls, session-only best distance, pause/restart, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "space-shooter": {
    "name": "Space Shooter",
    "description": "Play Space Shooter online in your browser: crisp high-DPI Canvas starfield and neon bullet patterns across 5 escalating waves featuring scouts, strikers, heavy gunships, and a 3-phase final Boss. Includes 4-level weapon upgrades (single/twin/triple spread/heavy plasma), energy shields, extra-life power-ups, keyboard (Arrows/WASD + Space) and touch drag controls, auto-fire toggle, pause/restart, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "whack-a-mole": {
    "name": "Whack-a-Mole",
    "description": "Play classic Whack-a-Mole online in your browser: smash popping moles and 3x-value golden moles before time runs out while dodging bombs. Features combo multipliers (up to 3x), escalating difficulty over time, Easy/Normal (3x3) and Hard (4x3) modes, mouse click/touch tap/number key (1-9) controls, pause/restart, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "fruit-slicer": {
    "name": "Fruit Slicer Game",
    "description": "Play a classic fruit slicing game online in your browser: swipe to slice 7 flying fruits (watermelon, orange, apple, lemon, kiwi, peach, dragonfruit) while dodging bombs. Features realistic angled split-half animations, juice splatter particles, glowing blade trails, streak multipliers (up to 3x), multi-slice bonuses for 3+ fruits in one swipe, escalating difficulty, Easy/Normal/Hard modes, mouse drag & touch swipe controls, pause/restart, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "pool-billiards": {
    "name": "Pool Billiards",
    "description": "Play classic 8-ball pool billiards online in your browser with realistic 2D physics: elastic ball-to-ball collisions with momentum exchange, cushion rebounds, friction decay, and six-pocket capture. Features a high-DPI walnut table with emerald felt, aiming guide with object-ball trajectory preview, pull-back cue stick power control (mouse/touch drag & keyboard fine-tuning), ball-in-hand placement, vs AI and local 2-player modes, foul and 8-ball win/loss rules, optional synthesized Web Audio sound effects, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "pinball": {
    "name": "Pinball Game",
    "description": "Play classic arcade pinball online in your browser with substepped fixed-timestep 2D physics: gravity, dual flipper hit impulse, elastic pop bumpers, slingshots, side drop targets, top A/B/C rollover lanes, one-way shooter gate, ball-save shield, and multiplier combos (up to 5x). Features high-DPI neon canvas rendering, keyboard (Arrow keys, Z/slash, A/D, Space plunger charge) and touch controls, optional synthesized Web Audio sound effects, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "mini-golf": {
    "name": "Mini Golf Game",
    "description": "Play classic mini golf online in your browser across 9 handcrafted holes with full par scorecard tracking. Features high-DPI canvas rendering with striped fairways, chamfered timber rails, sand bunkers, water hazards (+1 penalty & safe reset), angled bank walls, bounce bumpers, moving gates, and waving flags. Fixed-timestep physics handle speed-threshold cup capture vs lip-out flyovers, with slingshot mouse/touch drag aiming, bounce trajectory preview, keyboard fine-tuning, optional synthesized Web Audio sound effects, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "bowling-game": {
    "name": "Bowling Game",
    "description": "Play classic ten-pin bowling online in your browser. Features high-DPI canvas rendering of a varnished maple lane, oil sheen, targeting arrows, side gutters, and 10 pins with twin crimson neck bands. Sub-stepped fixed-timestep physics simulate hook spin curves, gutter balls, pin-ball and chain-reaction pin knockdown, split detection, and full official 10-frame scoring (strikes, spares, and 10th-frame bonus rolls). Supports mouse/touch lane aiming or pull-back throwing, keyboard fine-tuning, curved trajectory preview, synthesized Web Audio SFX toggle, session-only best score, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "darts-game": {
    "name": "Darts Game",
    "description": "Play classic 501 darts online in your browser. Features high-DPI canvas rendering of a regulation 20-sector dartboard with bullseye (50), outer bull (25), double and triple rings (T20 = 60). Supports Solo 501 and vs AI modes, Straight Out and Double Out checkout rules, Easy/Normal/Pro difficulty, toggleable breathing aim sway, hold-to-charge power meter with scatter preview, bust detection, checkout route hints up to 170, visit history, session-only stats, synthesized Web Audio SFX toggle, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "air-hockey": {
    "name": "Air Hockey Game",
    "description": "Play classic air hockey online in your browser. Features high-DPI canvas rendering of a frosted air-table rink, center line, creases, glowing goals, and steel posts. Powered by a sub-stepped fixed-timestep physics engine with low-friction gliding, rounded corner & post rebounds, mallet velocity impulse transfer, goal detection with kickoff reset, and first-to 5/7/11 scoring. Supports Easy/Normal/Pro AI opponents, mouse/touch drag and keyboard controls (Arrows/WASD), pause/restart, synthesized Web Audio SFX toggle, in-memory session stats, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "table-tennis": {
    "name": "Table Tennis Game",
    "description": "Play classic table tennis (ping pong) online in your browser. Features high-DPI 3D perspective canvas rendering of a regulation-proportioned table, translucent net with side posts, dynamic ball shadow and spin trails, dual paddles, and hit sparks. Powered by a fixed-timestep physics engine with parabolic trajectories, Flat/Topspin/Backspin (Magnus curve) and sidespin control, legal serve bounce & net-cord LET replay detection, out-of-bounds & double-bounce rules, standard 11-point scoring (7/21 optional) with deuce win-by-2, Easy/Normal/Pro AI, mouse/touch & keyboard controls, synthesized Web Audio SFX toggle, in-memory session stats, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "basketball-shooting": {
    "name": "Basketball Shooting Game",
    "description": "Play basketball shooting online in your browser. Features high-DPI canvas rendering of an indoor hardwood court, glass backboard with target square, layered front/back rim with animated swaying net, spinning basketball, and parabolic arc preview. Powered by a sub-stepped fixed-timestep physics engine with gravity, backboard & rim rebounds, top-to-bottom hoop crossing detection (swish, bank shot, rim-in), 2PT/3PT spots, +1 swish bonus, and streak multipliers up to ×3. Includes Arcade 60s, Blitz 30s, and 3-Point 60s modes, arc guide levels, mouse/touch slingshot drag & keyboard controls, synthesized Web Audio SFX toggle, in-memory session best, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "archery-game": {
    "name": "Archery Game",
    "description": "Play classic target archery online in your browser. Features high-DPI canvas rendering of an outdoor range, 10-ring concentric target face with inner X-ring, animated windsock, flexing recurve bow draw animation, landed arrow markers, and a side-view flight arc diagram. Powered by a fixed-timestep physics engine with parabolic gravity drop, per-arrow crosswind drift, breath sway, and S–D rank scoring. Includes Short 30m (6 arrows), Standard 50m (10 arrows), and Long 70m (12 arrows) modes, wind/sway/guide toggles, mouse/touch aim-and-draw plus keyboard fine-tuning, synthesized Web Audio SFX, in-memory session best, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "flying-bird-game": {
    "name": "Flying Bird Game",
    "description": "Play Flying Bird online right in your browser. Features high-DPI canvas rendering of sunny skies, parallax clouds, rolling hills, beveled pipes, and an animated flapping bird. Powered by a pure fixed-timestep physics state machine with gravity, flap impulse, seeded pipe gap generation, circle-vs-pipe/ground/ceiling collision detection, scoring, and Bronze/Silver/Gold/Platinum medals. Includes Easy/Normal/Hard modes, mouse/touch tap and Space/Arrow Up/W controls, P pause, R restart, synthesized Web Audio SFX toggle, in-memory session best scores, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "word-guess-game": {
    "name": "Word Guess Game",
    "description": "Play a classic 5-letter English word guess game right in your browser. You get 6 tries with built-in answer and valid guess validation, strict two-pass duplicate letter scoring (green/yellow/gray), 5×6 animated flip tiles, color-coded on-screen keyboard, physical keyboard support, invalid word shake feedback, deterministic Daily Word and Random modes, optional Hard Mode and High Contrast palette, shareable emoji grid copy, in-memory session statistics with guess distribution, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "penalty-kick-game": {
    "name": "Penalty Kick Game",
    "description": "Play a classic soccer penalty shootout game right in your browser. Features high-DPI canvas rendering of a floodlit stadium, 3D perspective goal with rippling net physics, animated diving goalkeeper, and rotating soccer ball with perspective scaling and motion trail. Powered by a pure fixed-timestep physics state machine with injectable RNG, 3 difficulty AI keepers, exact goal/save/woodwork/miss detection, official 5-round shootout rules with early clinch and sudden death, Full Shootout (kick & save) and Striker Only modes, mouse/touch drag-to-aim and hold-to-charge power, keyboard controls, synthesized Web Audio SFX toggle, in-memory session stats, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "fishing-game": {
    "name": "Fishing Game",
    "description": "Play a relaxing lake fishing game online right in your browser. Features high-DPI canvas rendering of shimmering water ripples, underwater light rays, swaying weeds, 8 fish species across 5 rarities, and a wooden pier angler with dynamic flexing rod. Powered by a pure fixed-timestep state machine with injectable RNG for charge-to-cast landing distance, fish swimming and bite probability, early/late hook timing checks, tension-bar reeling tug-of-war (line snap protection), 60/90/120s timed modes and 3 difficulty levels, catch inventory and species guide, mouse/touch hold and Space controls, synthesized Web Audio SFX toggle, in-memory session stats, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "racing-game": {
    "name": "Racing Game",
    "description": "Play a pseudo-3D highway car racing game online right in your browser. Features high-DPI canvas rendering of curving perspective roads, dynamic horizon themes, roadside scenery, 4 traffic vehicle types (sedan/SUV/sports/truck), and a live speedometer dial. Powered by a pure fixed-timestep state machine with injectable RNG for steering, acceleration/braking, curve centrifugal drift, nitro boost, fair 3-lane traffic spawning, crash shields, overtake and near-miss combo scoring (up to 10x), and progressive difficulty. Includes Classic (3 shields), Sudden Death, and 90s Time Attack modes across 3 difficulty levels, Arrow/WASD + multi-touch pedal controls, pause/restart, synthesized Web Audio SFX toggle, in-memory session stats, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "virtual-piano": {
    "name": "Virtual Piano",
    "description": "Play a free virtual piano online right in your browser with zero downloads. Switch between 25 keys (2 octaves) and 37 keys (3 octaves) with octave shifting, synthesized in real time via Web Audio API across 5 tones (Grand Piano, Electric Piano, Organ, Music Box, Warm Synth). Supports multi-touch, mouse glissando drag, and PC keyboard playing (Z–M lower octave, Q–I upper octave), sustain pedal toggle/Space hold, in-memory recording and multi-speed playback, 4 built-in public-domain melodies (Twinkle Twinkle Little Star, Ode to Joy, Frère Jacques, C Major Scale), practice metronome, note/key/solfege labels, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "trivia-quiz-game": {
    "name": "Trivia Quiz Game",
    "description": "Play a general knowledge trivia quiz online in your browser. Includes 80 original fact-checked questions across 4 categories (History, Geography, Science, Daily Life — 20 each, with explanations), configurable question count (5/10/15/20) and per-question timer (10/15/20/30s), deduplicated random sampling with shuffled options, SVG countdown ring, fixed-timestep timer state machine, base + speed + streak scoring, 50/50 and Skip lifelines, instant feedback, S–D rating summary with category breakdown and question review, keyboard shortcuts (1–4 / A–D / F / S / Enter), and English/Chinese/Japanese UI (note: the built-in question bank and explanations are currently in Simplified Chinese). Zero network requests, uploads, or localStorage persistence."
  },
  "jigsaw-puzzle-game": {
    "name": "Jigsaw Puzzle Game",
    "description": "Play a free online jigsaw puzzle game right in your browser. Features 5 original procedurally drawn Canvas scenes (Alpine Sunset, Starry Lighthouse, Geometric Mosaic, Autumn Valley, Coral Lagoon), 4 difficulty levels (Easy 3×3/9 pcs, Medium 4×4/16 pcs, Hard 5×5/25 pcs, Expert 6×6/36 pcs), interlocking complementary tabs with full derangement shuffling, high-DPI mouse/touch drag-and-snap, glowing snap preview highlights, translucent ghost overlay + side reference card toggle, hint placement & tray reshuffle, timer/moves/star rating & score breakdown, synthesized Web Audio SFX toggle, in-memory session best scores, and English/Chinese/Japanese UI. Zero network requests, uploads, or localStorage persistence."
  },
  "virtual-guitar": {
    "name": "Virtual Guitar",
    "description": "Play a free virtual guitar online right in your browser with zero downloads. Features a standard 6-string fretboard (E2–A2–D3–G3–B3–E4) with 12/15 fret toggle, capo (0–7), and note/solfege/fret labels. Powered by real-time Web Audio Karplus-Strong plucked-string synthesis across 4 tones (Acoustic Steel, Classical Nylon, Clean Electric, Warm Jazz). Includes 16 common public-domain chord shapes with diagrams (C/G/D/A/E/F/Am/Dm/Em/Fmaj7/G7/D7/E7/A7/C7/B7), custom fretting, pointer drag strum pad, down/up strum & arpeggio, PC keyboard controls (1–6 strings, Q–Y/A–L chords, Space strum), volume/mute/stop controls, and English/Chinese/Japanese UI. Zero external audio, network requests, or localStorage persistence."
  },
  "online-tuner": {
    "name": "Online Tuner",
    "description": "Tune your instrument right in your browser with this free online tuner. Uses local autocorrelation pitch detection (audio is analyzed strictly in browser memory — never uploaded, recorded, or saved). Features a semicircular pitch gauge, real-time frequency and cents readout, recent deviation trail, and 8 presets (Chromatic, Guitar Standard/Drop D/Half-Step Down, Ukulele, Violin, 4-String Bass, Cello). Includes A4 calibration (415–466 Hz), tolerance selector (±2/±5/±10¢), string lock, Web Audio synthesized reference tones with continuous drone, trilingual fallback guidance when mic access is unavailable, and English/Chinese/Japanese UI. Zero localStorage persistence."
  },
  "speech-to-text": {
    "name": "Speech to Text",
    "description": "Real-time browser voice transcription and dictation tool using the native Speech Recognition API (transcription is performed by your browser's speech recognition service, not purely offline; zero tool-owned network requests). Supports Chinese (Simplified/Traditional), English (US/UK), and Japanese, continuous listening, live interim results, final/interim separation with duplicate merging, punctuation & paragraph cleanup, word/character/duration stats, inline timeline editing, and one-click TXT/SRT copy & download. Includes trilingual fallback guidance for unsupported browsers, full English/Chinese/Japanese UI, and zero persistence (no localStorage)."
  },
  "drum-machine": {
    "name": "Online Drum Machine",
    "description": "Browser-based drum machine and 16-step sequencer powered by real-time Web Audio synthesis. Features 8 drum tracks (Kick, Snare, Clap, Closed Hat, Open Hat, Rimshot, Low Tom, High Tom), 6 generic groove presets (Classic Rock, Funk Groove, Electronic House, Breakbeat, Laid-Back Groove, Bossa Pulse), drift-free anchored scheduling (40–240 BPM), 0–100% swing offset, accent brush & Shift/right-click velocity cycling, per-track volume/mute/solo, playable drum pads on keys 1–8, and full English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero persistence (no localStorage)."
  },
  "virtual-xylophone": {
    "name": "Virtual Xylophone",
    "description": "Play a rainbow virtual xylophone online with real-time Web Audio synthesis. Features 4 layouts (8/15 diatonic bars and 13/25 chromatic bars), 4 mallet tones (Rosewood, Marimba, Glockenspiel, Rainbow Toy), note/solfège/number/shortcut labels, mouse & touch glissando sliding, computer keyboard mapping, volume/mute controls, 5 public-domain melodies (Twinkle Twinkle Little Star, Frère Jacques, Ode to Joy, London Bridge, C Major Scale) with tempo/loop playback and interactive follow-along mode, plus full English/Chinese/Japanese UI. Zero external audio, zero uploads, and zero persistence (no localStorage)."
  },
  "virtual-ukulele": {
    "name": "Virtual Ukulele",
    "description": "Play a free virtual ukulele online right in your browser with zero downloads. Features a 4-string fretboard with High-G tuning (G4–C4–E4–A4) and Low-G toggle, 12/15 fret toggle, capo (0–7), and note/solfège/fret labels. Powered by real-time Web Audio Karplus-Strong nylon-string synthesis across 4 tones (Classic Soprano, Warm Concert, Bright Tenor, Soft Nylon). Includes 17 common public-domain chord shapes with diagrams (C/G/F/D/A/E/Bb/Am/Dm/Em/Bm/C7/G7/A7/D7/E7/Fmaj7), custom fretting, pointer drag strum pad, down/up strum & arpeggio, PC keyboard controls (1–4 strings, Q–U/A–L chords, Space strum), volume/mute/stop controls, and English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "chord-finder": {
    "name": "Chord Finder",
    "description": "Free online chord finder and reverse chord identifier. Look up 12 root notes across 23 common chord types (triads, sus, dim, aug, power 5th, 7ths, 6ths, add9, 9ths, 6/9) with inversions and slash chords. View interval formulas, semitone spacings, note frequencies, a 3-octave highlighted piano keyboard, and verified SVG guitar and ukulele chord diagrams. Includes reverse chord lookup from selected notes, real-time Web Audio audition (block chord, arpeggio, and shape playback across Soft Piano, Plucked, and Warm Pad tones), and full English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "chord-identifier": {
    "name": "Chord Identifier",
    "description": "Free online reverse chord finder and chord identifier. Click notes on an interactive 3-octave piano keyboard or type note names (with sharps, flats, and optional octaves) to identify 34+ chord qualities including triads, sus, dim, aug, power 5ths, 6ths, 7ths, add9/11, 9ths, 11ths, 13ths, and altered dominants. Automatically detects inversions and slash bass notation (e.g., E–G–C → C/E), ranks exact and root-position matches first, supports omit-5/partial suggestions, dyad interval lookup, sharp/flat enharmonic spelling toggle, and real-time Web Audio audition (block chord and arpeggio across Soft Piano, Warm Pluck, and Warm Pad). Full English/Chinese/Japanese UI, zero external audio, zero uploads, and zero localStorage persistence."
  },
  "tap-tempo": {
    "name": "Tap Tempo & BPM Counter",
    "description": "Free online Tap Tempo and BPM counter. Measure live tempo by clicking, tapping your screen, or pressing Spacebar. Features mean and median BPM calculation, half/double tempo readouts, automatic outlier filtering, configurable timeout auto-reset, a live BPM history curve with stability stats, time signature & measure duration calculations, note subdivision durations (ms), a tempo markings chart (Grave to Prestissimo), and built-in Web Audio metronome playback at your measured BPM with volume/mute controls and full English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "virtual-harmonica": {
    "name": "Virtual Harmonica",
    "description": "Play a free 10-hole Richter diatonic blues harmonica online in your browser. Real-time Web Audio synthesis creates dual-reed harmonics with subtle breath noise across 4 tones (Classic Blues, Warm Folk, Bright Tremolo, Mellow Organ). Includes 12-key transposition with 2nd-position cross-harp guidance, single-note and 3-hole chord detection, draw bends (holes 1–6) and blow bends (holes 7–10) target pitch calculations, note/solfège/number/key labels, click-and-drag glissando and PC keyboard shortcuts (1–0 blow, Q–P draw), 5 public-domain practice melodies (Major Scale, Ode to Joy, Twinkle Twinkle, Oh! Susanna, When the Saints) with BPM control, looping demo playback and step-by-step follow guide, a full 10-hole pitch & bend reference chart, and English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "virtual-kalimba": {
    "name": "Virtual Kalimba",
    "description": "Play a free 17-key thumb piano (kalimba) online in your browser. Features the classic symmetrical alternating steel tine layout on a warm wooden soundbox with real-time Web Audio plucked-metal & wood resonance synthesis across 4 tones (Classic Mahogany, Crystal Clear, Warm Walnut, Music Box). Supports 12 keys, 7 scales/modes (Major, Natural Minor, Dorian, Lydian, Mixolydian, Phrygian, Major Pentatonic), number/note/solfège/key labels, click/touch drag-glissando, symmetrical keyboard shortcuts (1–4, Q–R, T, Y–O, 7–0), 5 public-domain practice melodies (Major Scale, Twinkle Twinkle, Ode to Joy, Frère Jacques, Jingle Bells) with BPM control, looping demo playback and step-by-step follow guide, a full 17-tine pitch reference chart, and English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "scale-finder": {
    "name": "Scale Finder",
    "description": "Free client-side music scale finder and reverse lookup tool. Explore 12 roots and 19 scales & modes (Major, Natural/Harmonic/Melodic Minor, Major/Minor Pentatonic, Blues, Dorian, Phrygian, Lydian, Mixolydian, Locrian, Phrygian Dominant, Hungarian Minor, Whole Tone, Diminished, Chromatic) with smart enharmonic spelling, step formulas, degrees, fixed & movable solfège, frequencies, relative major/minor links, and diatonic triads & seventh chords. Includes an interactive 2-octave piano keyboard, multi-tuning guitar fretboard (12/15/17 frets), reverse scale lookup (exact or contains with root filter), and real-time Web Audio playback (ascending/descending/up-down/unison across Soft Piano, Pluck, and Warm Pad tones) with English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "circle-of-fifths": {
    "name": "Circle of Fifths",
    "description": "Free interactive Circle of Fifths and Circle of Fourths explorer. Click the dual-ring SVG wheel to inspect major and relative minor keys, highlight neighboring IV/V harmonic families, toggle enharmonic spellings (B/Cb, F#/Gb, C#/Db), and view treble & bass clef key signatures, sharp/flat order, scale notes with solfège and frequencies, diatonic triads & seventh chords, harmonic functions, common chord progressions, a 2-octave interactive piano keyboard, and a complete 15-key signature reference chart. Features real-time Web Audio auditioning (Soft Piano, Pluck, Warm Pad) and English/Chinese/Japanese UI with zero external audio, zero network requests, and zero localStorage persistence."
  },
  "interval-trainer": {
    "name": "Interval Trainer",
    "description": "Free client-side music interval calculator and ear training tool. Pick any two notes via selectors or the interactive 3-octave piano keyboard (C3–C6) to compute interval names, semitones, degree, quality (P/M/m/A/d), simple vs. compound classification, inversions (complementary to 9th / 12 semitones), equal-temperament & just frequency ratios, and cents. Includes a complete P1–P15 interval reference chart with ear-character notes, real-time Web Audio playback (melodic/reverse/harmonic/combined in Soft Piano, Pluck, or Warm Pad), and an in-memory ear training quiz (difficulty presets, custom pool, direction modes, fixed root, score/streak tracking, keyboard shortcuts, and recent history) with English/Chinese/Japanese UI. Zero external audio, zero network requests, and zero localStorage persistence."
  },
  "song-transposer": {
    "name": "Song Transposer",
    "description": "Free client-side song and chord sheet transposer with capo calculator. Transpose chord-over-lyric lines (preserving lyrics and spacing) or inline bracket chords ([C]) by any semitone shift (-11 to +11) with automatic key detection, target key selection, accidental spelling controls (Auto / Sharps / Flats), and Unicode ♯/♭ glyphs. Includes a full 0–11 fret capo chart highlighting open-chord friendly guitar shapes (with one-click apply), unique chord mapping, copy result button, and real-time Web Audio auditioning for original vs. transposed chords (Soft Piano, Pluck, Warm Pad). Public-domain sample songs only; English/Chinese/Japanese UI, zero uploads, zero external audio, and zero localStorage persistence."
  },
  "ear-training": {
    "name": "Ear Training",
    "description": "Free client-side ear training and pitch recognition quiz. Practice single-note pitch naming, two-note intervals (ascending, descending, harmonic), and triad qualities (major, minor, diminished, augmented) across three difficulty tiers with adaptive ranges and option sets. Powered by 12-TET tuning (configurable A4: 415/432/440/442 Hz) and real-time Web Audio synthesized piano sound. Includes score, streak, best streak, accuracy tracking, 20-item in-memory history with replay, an interactive 2-octave piano helper keyboard (highlights answer notes after submitting), keyboard shortcuts (R replay, 1–9 answer, Enter next), and English/Chinese/Japanese UI. Zero external audio, zero uploads, and zero localStorage persistence."
  },
  "chord-progression-generator": {
    "name": "Chord Progression Generator",
    "description": "Free client-side chord progression generator with real-time Web Audio playback. Pick any major or natural minor key with automatic, sharp, or flat spelling and Unicode ♯/♭ glyphs. Includes 24 classic templates (Pop I–V–vi–IV, vi–IV–I–V, Royal Road IV–V–iii–vi, 8-bar Canon, Jazz ii–V–I, 12-Bar Blues, Mixolydian rock, lo-fi descending, and classical cadences), triad/7th voicing toggles, 4/8-bar random progression generator, clickable diatonic chord palette, bidirectional Roman numeral ↔ chord name converter, and one-click copy. Audition single chords or looped progressions (Soft Piano, Warm Pluck, Warm Pad; smooth voice leading or close root; block or arpeggio; BPM control & Space shortcut) with English/Chinese/Japanese UI, zero external audio, and zero localStorage persistence."
  },
  "guitar-fretboard-trainer": {
    "name": "Guitar Fretboard Trainer",
    "description": "Free client-side interactive guitar fretboard note trainer (standard tuning E2–A2–D3–G3–B3–E4, frets 0–15 with nut and 3/5/7/9/12/15 inlay dots). Practice with two quiz modes (Identify Note from position, or Find Note on fretboard on any/specific string), custom fret range and string filters, natural or full chromatic pools, sharp/flat/both enharmonic spelling, Web Audio synthesized plucked pitch playback (configurable A4 reference and R/Enter shortcuts), a toggleable study view showing all notes, live streak/accuracy stats, and 20-item in-memory history replay. English/Chinese/Japanese UI, zero external audio, zero uploads, and zero localStorage persistence."
  },
  "gyroscope-test": {
    "name": "Gyroscope Test",
    "description": "Free client-side gyroscope and orientation sensor tester powered by DeviceOrientation and DeviceMotion APIs. Live-displays alpha (0–360°), beta (-180–180°), and gamma (-90–90°) angles, compass heading, linear and gravity-included acceleration, rotation rate, tilt direction, and still/moving classification with an SVG spirit level bubble, 3D attitude preview, and bounded-buffer acceleration trend sparkline. Includes mean/peak stats, start/pause/reset, and one-click plain-text report copy. Supports iOS Safari requestPermission() user-gesture authorization and clearly reports unsupported, insecure (non-HTTPS), and desktop no-sensor states. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "cpu-benchmark": {
    "name": "CPU Benchmark",
    "description": "Free client-side online CPU benchmark estimating single-core JavaScript performance across 5 deterministic workloads (integer & bitwise, floating-point math, string & regex, array sorting & binary search, and JSON stringify/parse). Runs asynchronously in chunks with live progress, 1/3/5-round repeats, optional JIT warmup, logarithmic and linear throughput scoring modes, median/best/worst/CV% statistics, weighted overall score, S–D reference tier, in-memory session comparison history, and one-click report copy. Clearly labeled as a local browser JS relative estimate affected by load and power-saving mode (not a professional hardware benchmark). Trilingual UI (ZH/EN/JA), zero uploads, zero external dependencies, and zero localStorage persistence."
  },
  "gpu-test": {
    "name": "GPU Test",
    "description": "Free client-side online GPU and WebGL capability checker. One-click inspection of WebGL 1/2 contexts, vendor and renderer info (via WEBGL_debug_renderer_info when available, clearly explaining browser privacy restrictions when masked), software renderer detection, WebGPU API probe, key hardware limits (max texture size, renderbuffer, anisotropy, texture units, WebGL2 limits), capability checklist with S–D reference tier, and categorized extension search. Includes an optional procedural shader render-load FPS test (light/medium/heavy presets, progress bar, stop button, avg/median/1% Low FPS, P95 frame time, jitter, drop ratio, in-memory session comparison) and one-click report copy. Clearly notes results are local browser estimates capped by refresh rate and affected by drivers and power-saving mode. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "bluetooth-test": {
    "name": "Bluetooth Test",
    "description": "Free client-side online Bluetooth and Web Bluetooth capability checker. Detects navigator.bluetooth availability, secure context (HTTPS), and adapter status via getAvailability(). User-gesture triggered requestDevice lets you authorize a nearby BLE device and inspect read-only metadata (name, origin-randomized ID, GATT connection state), primary GATT services (16/32/128-bit UUID normalization with standard SIG names and categories), and optional read-only characteristic metadata, with service/name-prefix filters, disconnect/reconnect controls, and one-click report copy. Clearly explains Chromium + HTTPS requirements and iOS/Firefox limitations. Trilingual UI (ZH/EN/JA), zero writes, zero uploads, and zero localStorage persistence."
  },
  "usb-test": {
    "name": "USB Test",
    "description": "Free client-side online USB and WebUSB capability checker. Detects navigator.usb availability and secure context (HTTPS), and uses a user-gesture triggered requestDevice prompt to inspect read-only descriptor details of authorized USB devices: Vendor ID (VID), Product ID (PID), product and manufacturer names (with fallback labels), USB/device versions, masked serial number toggle, device class, and configuration/interface/endpoint lists mapped to standard USB-IF class names. Supports VID/PID/class filtering, connect/disconnect event log, and one-click report copy. Clearly explains Chromium + HTTPS requirements and OS-protected class limits. Strictly read-only, zero data sent to devices, zero uploads, zero localStorage persistence, and trilingual UI (ZH/EN/JA)."
  },
  "stylus-test": {
    "name": "Stylus Test",
    "description": "Free client-side online stylus and drawing tablet pressure test powered by Pointer Events. Detects pen input (pointerType = pen), pressure (0–1), tilt (tiltX/tiltY -90° to 90°), and barrel twist (0°–359° when supported). Canvas stroke width dynamically responds to live pressure with configurable min/max width and linear/soft/firm curves, optional getCoalescedEvents() high-frequency sampling, tilt direction radar, live pressure/tilt trend chart, color coding by input type (pen/touch/mouse), and one-click report copy. Clearly notes that pressure/tilt depend on hardware, drivers, and browser support and that mouse/touch can still draw without real pressure. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "note-frequency-calculator": {
    "name": "Note Frequency Calculator",
    "description": "Free client-side 12-tone equal temperament note frequency calculator. Bidirectionally convert between scientific pitch note names (with octaves and ♯/♭ accidentals), MIDI numbers (0–127), and frequency (Hz) with adjustable A4 reference pitch (415/432/440/442/444 Hz presets or 220–880 Hz). Shows nearest note, cents deviation meter, period (ms), wavelength (assuming 343 m/s speed of sound at ~20°C dry air), range badges, interactive octave and 88-key piano reference tables, and real-time Web Audio tone audition (one-shot or sustain). English/Chinese/Japanese UI, zero external audio, zero uploads, and zero localStorage persistence."
  },
  "virtual-bass": {
    "name": "Virtual Bass",
    "description": "Free client-side 4-string electric bass simulator (standard tuning E1–A1–D2–G2, plus Drop D and Half-Step Down) with an interactive 0–15 fret fretboard, nut and inlay dots, label modes (note+octave, note, solfege, fret, hidden), and sharp/flat spelling. Synthesizes 4 bass tones (Warm Finger, Rock Pick, Slap Punch, Sub Synth) using Web Audio API low-pass filter and envelope shaping. Includes bidirectional position ↔ note lookup with highlighting, adjustable A4 reference (415–466 Hz), volume/mute/panic stop, 6 generic public-domain bassline patterns (Root Pulse, Octave Jump, Root & Fifth, Walking Line, 12-Bar Blues, Funk Groove) with BPM/loop playback synced to the fretboard, keyboard shortcuts, and English/Chinese/Japanese UI. Zero external audio, zero uploads, and zero localStorage persistence."
  },
  "online-voice-recorder": {
    "name": "Online Voice Recorder",
    "description": "Free client-side online voice recorder powered by your browser microphone and Web Audio API. Captures uncompressed 16-bit PCM WAV locally with start, pause, resume, and stop controls, live oscilloscope waveform and RMS/peak dB level meter with clipping indicator, mono/stereo and echo cancellation/noise suppression/auto gain options, in-memory recording list with waveform preview, playback, timestamped WAV download, and single-item delete. Full English/Chinese/Japanese UI with friendly permission-denied guidance. Zero uploads and zero localStorage persistence."
  },
  "microphone-test": {
    "name": "Microphone Test",
    "description": "Free client-side online microphone test powered by getUserMedia and the Web Audio API. Check whether your mic is working with a live waveform oscilloscope, RMS/peak/peak-hold dBFS level meter, Silent/Normal/Overload status classification and overload counter, sample rate/channel/latency/processing diagnostics, and privacy-masked device labels. Supports switching input devices, toggling echo cancellation/noise suppression/auto gain, recording a short in-memory loopback clip (up to 10s) for instant playback, and friendly trilingual troubleshooting for permission denied, missing device, and non-HTTPS contexts. Zero uploads and zero localStorage persistence."
  },
  "webcam-test": {
    "name": "Webcam Test",
    "description": "Free client-side online webcam test powered by getUserMedia. Preview your camera live with actual resolution, aspect ratio and megapixel readout, measured FPS/frame interval/jitter stats, and 5-level Rec.709 frame brightness grading. Supports switching cameras with privacy-masked device labels and IDs, resolution presets (Auto/480p/720p/1080p/4K), mirror flip, rule-of-thirds grid overlay, and user-initiated local PNG snapshot download. Includes friendly trilingual troubleshooting for permission denied, missing device, busy camera, and non-HTTPS contexts, and releases tracks immediately on stop or refresh. Zero uploads and zero localStorage persistence."
  },
  "speaker-test": {
    "name": "Speaker & Headphone Test",
    "description": "Free client-side online speaker and headphone test synthesized in real time via the Web Audio API. Test left, right, and stereo channels individually or in an auto L → R → Both sequence, check headphone polarity with in-phase / out-of-phase (180° inverted right) playback, run an equal-power L ↔ R stereo pan sweep, perform a customizable 20 Hz–20 kHz logarithmic frequency sweep with live curve visualization, play a 7-band spectrum check, or audition 14 preset frequencies and a continuous log slider. Includes master volume, mute, stereo balance, sine/triangle waveforms, high-volume hearing safety warnings, an in-memory checklist, and friendly trilingual UI with unsupported-browser notices. Zero external audio, zero uploads, and zero localStorage persistence."
  },
  "gamepad-test": {
    "name": "Gamepad Test",
    "description": "Free client-side online gamepad and controller test powered by the browser Gamepad API. Inspect connected controllers, device IDs, and mapping types in real time with a full button matrix (live highlight and session tested marks), dual analog stick polar radar visualizers with configurable radial deadzone for drift checks, analog trigger travel bars, raw axis readouts, multi-slot switching, and optional vibration pulse testing. Includes friendly trilingual notices for unsupported browsers and wake-up instructions. Zero uploads, zero external assets, and zero localStorage persistence."
  },
  "dead-pixel-test": {
    "name": "Dead Pixel Test",
    "description": "Free client-side online dead pixel and monitor test with fullscreen solid-color cycling. Inspect bright/stuck pixels, dead/dark pixels, sub-pixel defects, backlight bleed, and grayscale banding across Core (6), Full (10), and Grayscale (5) sequences covering black, white, RGB, CMY, and gray levels. Supports native Fullscreen API with automatic in-page overlay fallback, click/Space/arrow navigation, Esc to exit, H to toggle labels, auto-cycle playback, live HEX/RGB/WCAG luminance and contrast readouts, and trilingual unsupported-browser notices. Zero uploads, zero external assets, and zero localStorage persistence."
  },
  "refresh-rate-test": {
    "name": "Refresh Rate Test",
    "description": "Free client-side online monitor refresh rate and FPS test powered by requestAnimationFrame. Measure live FPS, average FPS, median FPS, frame interval statistics (avg/median/min/max/P95), jitter (std dev), stability score, and likely frame drops with outlier filtering and configurable sample windows (60/120/240/360 frames). Estimates the nearest standard refresh rate tier (e.g. 60/120/144/240 Hz, clearly marked as an estimate) with a live frame interval/FPS bar chart and a full-rate vs half-rate smoothness comparison bar. Auto-pauses when switching to a background tab with trilingual notices. Zero uploads, zero external assets, and zero localStorage persistence."
  },
  "touch-screen-test": {
    "name": "Touch Screen Test",
    "description": "Free client-side online touch screen and multi-touch test powered by Pointer Events (with Touch Events fallback). Visualize live touch point positions, contact radius, pressure, and smooth trails on a responsive canvas while tracking active touches, peak simultaneous touches, and total touch starts. Includes trail deduplication and capping, grid overlay, keep-ended-trails toggle, coordinate pills, clear button, and fullscreen test mode (Esc to exit). Mouse drag simulates single-point testing with friendly trilingual notices on non-touch devices. Zero uploads, zero external assets, and zero localStorage persistence."
  },
  "spacebar-counter": {
    "name": "Spacebar Counter",
    "description": "Free client-side online spacebar counter and speed test (Spacebar Clicker). Count distinct spacebar presses and measure live presses per second (CPS) across timed challenges (5/10/30/60s) or free count mode. Automatically ignores key-hold auto-repeat events (event.repeat) and reports ignored repeats, peak 1s CPS, average/fastest intervals, rhythm distribution chart, and one-click result copying. Features an oversized touch-friendly SPACE button for mobile, trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "double-click-test": {
    "name": "Double Click Test",
    "description": "Free client-side mouse double-click fault and click interval checker. Measure press-to-press intervals for left, right, middle, or all buttons (with independent per-button timing), inspect the recent interval list and visual scale bars, and track min, average, max, and latest intervals alongside estimated suspected double-click faults. Adjust the detection threshold (10–500 ms slider, input, or presets) to recalculate recorded history instantly. Suppresses context menu, middle-click autoscroll, and text selection inside the pad. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "battery-test": {
    "name": "Battery Test",
    "description": "Free client-side online battery status test tool. Uses the standard Battery Status API (navigator.getBattery) to read live battery percentage, charging/discharging state, estimated time to full or empty, and battery level tier, listening to real-time change events with an in-memory session change log, manual refresh, and one-click report copy. Clearly explains browser compatibility when the API is unsupported. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "aim-trainer": {
    "name": "Aim Trainer",
    "description": "Free client-side online aim trainer for mouse and touch. Spawns circular targets randomly inside a responsive arena with instant hit detection, timed mode (30s/60s) and target count mode (20/30/50 targets), and three target sizes. Tracks hits, misses, accuracy, average/fastest/median/slowest reaction time, hits per second, and a reaction time trend chart with one-click result copy and reset. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "mouse-polling-rate-test": {
    "name": "Mouse Polling Rate Test",
    "description": "Free client-side online mouse polling rate (Hz) checker for mouse, stylus, and touch. Move across the large test area to view live smoothed and instantaneous Hz, average/median/peak Hz, event count, and a live interval or rate trend chart. Breaks down interval distributions, P95 latency, jitter (std dev), stability score, and nearest standard tier (125/250/500/1000/2000/4000/8000 Hz, clearly marked as estimates due to browser event coalescing). Includes optional getCoalescedEvents() toggle, start/pause, reset, and one-click report copy. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "scroll-wheel-test": {
    "name": "Scroll Wheel Test",
    "description": "Free client-side online mouse scroll wheel test tool. Scroll inside the scroll-locked test zone to detect live direction (up/down/left/right), normalize deltaMode (pixel/line/page) values to pixels, count up/down/left/right events, estimate cumulative wheel notches (clearly marked as delta-based estimates), visualize recent activity, inspect the event log, and flag suspected reverse jumps (possible encoder skips). Adjust the reverse jump window (50–500 ms) and pixels-per-notch calibration with live recalculation, plus one-click report copy and reset. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "keyboard-ghosting-test": {
    "name": "Keyboard Ghosting Test (NKRO Test)",
    "description": "Free client-side online keyboard ghosting and N-key rollover (NKRO) test tool. Listens to keydown/keyup events to highlight held and tested keys on a visual ANSI 104-key map, tracks live simultaneous key count, historical peak count and combination, tested key coverage, and filtered repeat/invalid events. Includes preset gaming and dual-Shift test combos, automatic stuck-key release on blur, one-click report copy, reset, and a clear notice that OS/browser shortcuts may intercept certain combos. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "mouse-dpi-test": {
    "name": "Mouse DPI Test",
    "description": "Free client-side online mouse DPI analyzer. Enter or pick a known physical move distance (cm/inch presets or custom), move straight along a ruler in hold-and-drag or click start-to-end mode, and view live pixel displacement (straight-line, horizontal, or path) and estimated DPI (pixels ÷ inches). Supports multiple runs with mean, median, min/max, standard deviation, CV%, nearest standard DPI tier estimation, individual record deletion, and one-click report copy. Clearly reminds users to disable OS mouse acceleration and treats results as estimates. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "monitor-test": {
    "name": "Monitor Test",
    "description": "Free client-side online display and monitor test suite generated purely via CSS/HTML. Includes solid colors (black, white, red, green, blue) for uniformity and backlight bleed, smooth grayscale/R/G/B/RGB spectrum gradients for color banding, dark/light contrast clipping ramps, 8/16/32-step grayscale ramps, and vertical/horizontal fine stripes, checkerboard, and geometry grid patterns for sharpness and moiré checks. Clear annotations explain what to look for on each pattern. Supports native Fullscreen API with automatic in-page overlay fallback, click/arrow/Space switching, Esc exit, and H to toggle labels. Trilingual UI (ZH/EN/JA), zero external images, zero uploads, and zero localStorage persistence."
  },
  "fps-test": {
    "name": "FPS Test",
    "description": "Free client-side online FPS and frame time test powered by requestAnimationFrame. Measures actual browser rendering FPS (instant, sliding average, overall average, and 1% low), frame time statistics (mean, median, P95, max, jitter std dev), and dropped frame count/rate with a live frame time trend chart and distribution histogram. Includes four pure client-side Canvas animation load presets (None, Light, Medium, Heavy) with an in-memory snapshot comparison table, configurable drop threshold, sliding window, and bounded buffer, plus start/pause/reset and one-click report copy. Clearly notes results are capped by display refresh rate / VSync. Trilingual UI (ZH/EN/JA), zero uploads, zero external assets, and zero localStorage persistence."
  },
  "printer-test": {
    "name": "Printer Test Page",
    "description": "Free client-side vector printer test page generator. Creates printable test patterns including solid CMYK/RGB/50% gray color blocks, configurable grayscale step ramps (8/11/16 steps), 100%–10% density color bars, 0.25pt–4pt fine line ladders and text sharpness samples, and mm/inch calibration margin rulers with safe frames. Supports A4/Letter/A5/Legal/B5/A3 paper sizes, portrait/landscape orientation, margin and scale overflow estimation, selectable pattern combinations, and one-click printing via window.print() (@media print isolates only the test sheet). Reminds users that output depends on printer/driver settings and to test on plain paper first. Trilingual UI (ZH/EN/JA), zero external assets, zero uploads, and zero localStorage persistence."
  },
  "vibration-test": {
    "name": "Vibration Test",
    "description": "Free client-side phone vibration and motor tester powered by the standard Vibration API (navigator.vibrate). Includes presets (Short, Long, Double, Heartbeat, Triple, SOS, Gradual Pulse) and a custom millisecond sequence editor with validation (invalid token filtering, per-segment clamping, segment count and total duration caps), a live synced timeline bar with pulse and duty-cycle stats, optional loop mode, and one-click stop. Detects API availability and clearly explains desktop and iOS WebKit limitations. In-memory test counter and run log only (zero localStorage, zero uploads, zero external assets). Trilingual UI (ZH/EN/JA)."
  },
  "virtual-violin": {
    "name": "Virtual Violin",
    "description": "Free client-side 4-string virtual violin simulator (standard tuning G3–D4–A4–E5) with an interactive 0–12 semitone fingerboard, 1st-position finger guide markers, and octave indicators. Click or press-and-hold to bow sustained notes synthesized in real time via Web Audio API (sawtooth + low-pass filter + body resonance + slow attack envelope, with Warm Arco, Solo Bright, and Pizzicato tones plus toggleable vibrato). Features A4 calibration (440/442 Hz presets or 415–466 Hz), volume/mute/stop, label modes (note+octave, note, solfege, finger 0–4, hidden), sharp/flat spelling, bidirectional position ↔ note lookup with highlighting, 4 built-in public-domain melodies (Twinkle, Twinkle, Little Star, Ode to Joy, Mary Had a Little Lamb, Frère Jacques), keyboard shortcuts, and English/Chinese/Japanese UI. Zero external audio, zero uploads, and zero localStorage persistence."
  },
  "age-calculator": {
    "name": "Age Calculator",
    "description": "Calculate exact age (years, months, days), total days/weeks/months, next birthday countdown, birth weekday, and Chinese/Western zodiac"
  },
  "savings-goal-calculator": {
    "name": "Savings Goal Calculator",
    "description": "Calculate required monthly deposit, total principal, interest earned, and year-by-year savings plan from a target goal, horizon, expected return, and existing savings"
  },
  "monthly-budget-planner": {
    "name": "Monthly Household Budget Planner",
    "description": "Plan monthly budgets across housing, dining, transport, savings and more using 50/30/20, 60/20/20, or custom ratios, compare actual spending with overspend highlights, donut chart, savings rate rating, and annual savings forecast"
  },
  "tip-calculator": {
    "name": "Tip Calculator",
    "description": "Calculate tip amount, total bill, and per-person split from bill amount, tip percentage, and group size, with service quality presets and rounding options"
  },
  "salary-calculator": {
    "name": "Salary Calculator",
    "description": "Calculate monthly take-home pay, social security & housing fund deductions, China 7-tier progressive income tax, payslip breakdown, and annual conversion"
  },
  "overtime-pay-calculator": {
    "name": "Overtime Pay Calculator",
    "description": "Calculate China Labor Law overtime pay across weekday (1.5×), rest-day (2× with compensatory leave toggle), and statutory holiday (3×) hours from monthly salary (÷21.75÷8) or hourly wage, plus total monthly gross pay"
  },
  "annual-leave-calculator": {
    "name": "Annual Leave Calculator",
    "description": "Calculate statutory paid annual leave days, mid-year proration by months employed, remaining leave, and 300% unused leave compensation under China's Paid Annual Leave Regulations, with 3 one-click example scenarios"
  },
  "income-tax-calculator": {
    "name": "Individual Income Tax Calculator",
    "description": "Calculate China individual income tax under both cumulative monthly withholding and annual settlement with pre-tax/post-tax toggle, social security, 6 special additional deductions, tier breakdown, and 12-month schedule"
  },
  "labor-remuneration-tax-calculator": {
    "name": "Labor Remuneration Tax Calculator",
    "description": "Calculate China single-time labor remuneration withholding tax (¥800 deduction up to ¥4,000, 20% deduction above ¥4,000, and 20%/30%/40% progressive surcharge tiers), taxable income, take-home pay, and effective tax rate"
  },
  "year-end-bonus-calculator": {
    "name": "Year-End Bonus Calculator",
    "description": "Compare separate taxation (bonus ÷ 12) vs. combined comprehensive income taxation for China year-end bonuses, showing tax, take-home pay, effective rate, tax savings, and cliff alerts"
  },
  "year-end-bonus-tax-comparison": {
    "name": "Year-End Bonus Tax Comparison Calculator",
    "description": "Compare separate taxation vs. combined comprehensive income taxation for year-end bonuses from annual taxable income (or salary & deductions), showing tax amounts, difference, optimal choice, tax savings, and cliff alerts"
  },
  "pomodoro-timer": {
    "name": "Pomodoro Timer",
    "description": "Focus & break cycle timer with customizable work, short/long break durations and cycle counts, Web Audio chime alerts, circular progress ring, and daily stats"
  },
  "due-date-calculator": {
    "name": "Due Date Calculator",
    "description": "Estimate your due date, current gestational week, trimester breakdown, and key prenatal checkup milestones from your last menstrual period and cycle length"
  },
  "pregnancy-weight-gain-calculator": {
    "name": "Pregnancy Weight Gain Calculator",
    "description": "Calculate IOM singleton recommended total weight gain, current-week gain range, weekly rate, and status (below/within/above) from pre-pregnancy height, weight, and gestational week (1–42) with cm/in and kg/lb switching (twin ranges differ; for reference only, follow medical advice)"
  },
  "fuel-calculator": {
    "name": "Fuel Calculator",
    "description": "Calculate L/100km fuel consumption, cost per km, fuel per km, and total trip fuel cost with refuel log & trip budget modes, fuel price/vehicle presets, and efficiency rating"
  },
  "ovulation-calculator": {
    "name": "Ovulation Calculator",
    "description": "Estimate your ovulation day, fertile window, next period, current cycle phase, and next 3 cycles forecast from your last menstrual period and average cycle length"
  },
  "menstrual-cycle-calculator": {
    "name": "Menstrual Cycle & Ovulation Calendar",
    "description": "Project 6 future menstrual cycles (period start/end, ovulation day, and fertile window) in a monthly calendar and schedule from your last period, cycle length (21–35 days), and period duration (2–8 days), with today highlighted"
  },
  "sleep-cycle-calculator": {
    "name": "Sleep Cycle Calculator",
    "description": "Calculate optimal bedtimes from a target wake-up time or best wake-up times from now using 90-minute sleep cycles and fall-asleep latency, highlighting recommended 5–6 cycle options"
  },
  "sleep-debt-calculator": {
    "name": "Sleep Debt Calculator",
    "description": "Log 7 or 14 days of sleep (day-by-day or via weekday/weekend quick fill) to calculate cumulative sleep debt, average sleep duration, target-met ratio, and days needed to recover at +30 or +60 min/night"
  },
  "caffeine-calculator": {
    "name": "Caffeine Intake & Metabolism Calculator",
    "description": "Track coffee, tea, cola, and energy drink intake with timestamps, estimate active caffeine via a ~5h half-life decay curve, find when levels drop below 50 mg, and compare against the 400 mg adult daily reference"
  },
  "bmi-calculator": {
    "name": "BMI Calculator",
    "description": "Calculate Body Mass Index (BMI) in metric (kg/cm) or imperial (lb/in) units with dual China & WHO classification gauges, healthy weight range (BMI 18.5–24), and target weight gap analysis"
  },
  "body-fat-calculator": {
    "name": "Body Fat Calculator",
    "description": "Estimate body fat percentage with the US Navy formula (height, weight, neck, waist, and hip for women) in metric or imperial units, with ACE categories, lean body mass, BMI comparison, and health advice"
  },
  "waist-hip-ratio-calculator": {
    "name": "Waist-to-Hip & Waist-to-Height Ratio Calculator",
    "description": "Calculate Waist-to-Hip Ratio (WHR) and optional Waist-to-Height Ratio (WHtR) in cm or inches with WHO risk thresholds, distance to threshold, color gauge, and measurement guide"
  },
  "bmr-calculator": {
    "name": "BMR Calculator (Basal Metabolic Rate)",
    "description": "Calculate Basal Metabolic Rate (BMR) using Mifflin-St Jeor and Revised Harris-Benedict formulas in metric (cm/kg) or imperial (in/lb) units, with 5-level TDEE and cut (-15%) / maintain / bulk (+10%) targets"
  },
  "tdee-calculator": {
    "name": "TDEE Calculator (Total Daily Energy Expenditure)",
    "description": "Calculate BMR and Total Daily Energy Expenditure (TDEE) with Mifflin-St Jeor across 5 activity tiers (sedentary to athlete) in metric or imperial units, with maintenance, mild loss (-500 kcal), and mild gain (+300 kcal) targets plus weekly weight change estimates"
  },
  "daily-calorie-calculator": {
    "name": "Daily Calorie & TDEE Calculator",
    "description": "Calculate Basal Metabolic Rate (BMR) via Mifflin-St Jeor and Total Daily Energy Expenditure (TDEE) across 5 activity levels, with lose/maintain/gain targets and 50/25/25 macro gram splits"
  },
  "macro-calculator": {
    "name": "Macro Calculator (Protein / Carbs / Fat)",
    "description": "Calculate daily grams and calorie shares for protein (4 kcal/g), carbohydrates (4 kcal/g), and fat (9 kcal/g) using balanced (30/40/30), high-protein (40/30/30), low-carb (35/20/45), keto (20/5/75), or custom splits, with optional per-kg protein check"
  },
  "exercise-calorie-calculator": {
    "name": "Exercise Calorie Burn Calculator",
    "description": "Estimate calories burned across 12 common exercises using MET reference values, supporting multi-activity stacking, rice bowl equivalents, and calorie share bar charts"
  },
  "weight-loss-plan-calculator": {
    "name": "Weight Loss Plan Calculator",
    "description": "Estimate your target weight date, total days, safe daily calorie intake, and weekly weight-loss curve from BMR/TDEE (Mifflin-St Jeor) and daily deficit or weekly pace (0.25–1 kg/week)"
  },
  "credit-card-installment": {
    "name": "Credit Card Installment Calculator",
    "description": "Calculate monthly payments, per-period and total fees, total repayment, estimated IRR annual interest rate, and lump-sum vs. installment cost comparison"
  },
  "travel-budget-calculator": {
    "name": "Travel Budget Calculator",
    "description": "Break down trip costs across transportation, accommodation, meals, tickets, and shopping by days and travelers, with Budget/Comfort/Luxury presets, share bars, and over-budget alerts"
  },
  "deposit-interest-calculator": {
    "name": "Deposit Interest Calculator",
    "description": "Calculate total interest, maturity balance, and average monthly interest from principal, term (3 months–5 years), and annual rate with demand/fixed presets, simple vs. annual compound comparison, and regular monthly deposit mode"
  },
  "currency-converter": {
    "name": "Currency Converter",
    "description": "Convert between 14 major currencies offline using a built-in CNY-anchored static reference rate table, with one-click swap, custom rate override, quick amounts, and live conversion formula"
  },
  "electricity-bill-calculator": {
    "name": "Electricity Bill Calculator",
    "description": "Calculate 3-tier residential electricity bills and peak/valley time-of-use (TOU) bills with customizable rates, automatic TOU vs. tiered comparison, and month-over-month usage & cost delta"
  },
  "water-bill-calculator": {
    "name": "Water Bill Calculator",
    "description": "Calculate 3-tier residential water bills and average unit price with customizable rates, per-capita water & cost breakdown, and month-over-month comparison"
  },
  "gas-bill-calculator": {
    "name": "Gas Bill Calculator",
    "description": "Calculate 3-tier residential gas bills and average unit price with customizable rates, per-capita gas & cost breakdown, and month-over-month comparison"
  },
  "rent-split-calculator": {
    "name": "Rent Split Calculator",
    "description": "Split monthly rent and shared utility bills across 2–6 rooms by area and by headcount side by side, showing per-room cost, unit price per m², per-person cost, and difference"
  },
  "house-purchase-tax-calculator": {
    "name": "House Purchase Tax Calculator",
    "description": "Calculate deed tax, VAT, and individual income tax (with 5+ yrs & sole-home exemption, plus side-by-side 1% full-price vs. 20% gain comparison), total taxes, and total post-tax cost"
  },
  "rent-vs-buy-calculator": {
    "name": "Rent vs Buy Cost Calculator",
    "description": "Compare total net costs of renting vs. buying over the same holding horizon (including down-payment deposit opportunity cost, deed tax, mortgage interest, holding costs, and growth assumptions) with breakeven year and cumulative cost chart"
  },
  "rental-yield-calculator": {
    "name": "Rental Yield Calculator",
    "description": "Estimate gross and net rental yield, annual net rental income, monthly net cash flow, static payback period, 10-year total & annualized return, and rent-level sensitivity comparisons from property price, monthly rent, holding costs, vacancy, and optional mortgage"
  },
  "pension-calculator": {
    "name": "Pension Calculator",
    "description": "Estimate monthly and annual retirement pension (basic pension + personal account pension), replacement rate, and -5/+5 year retirement age comparisons from age, salary, local average wage, contribution years, account balance, and tier"
  },
  "social-insurance-calculator": {
    "name": "Social Insurance Calculator",
    "description": "Calculate employee and employer five-insurance contributions (pension, medical, unemployment, work injury, maternity), take-home pay after social insurance, and contribution-to-salary ratios with auto 60%–300% base clamping or manual override"
  },
  "retirement-age-calculator": {
    "name": "Retirement Age Calculator",
    "description": "Calculate statutory retirement age, estimated retirement month, remaining years/months, and retired status by birth date and gender/role (Male, Female Cadre, Female Worker) under progressive delayed retirement reference rules"
  },
  "vehicle-purchase-tax-calculator": {
    "name": "Vehicle Purchase Tax Calculator",
    "description": "Calculate vehicle purchase tax from VAT-included or VAT-excluded price and vehicle type (fuel car, NEV with reference exemption/half-tax caps, motorcycle), plus landed total and tax-to-price ratio"
  },
  "car-total-cost-calculator": {
    "name": "Car Total On-Road Cost Calculator",
    "description": "Calculate full on-the-road car price including bare car price, 10% purchase tax (with NEV reference exemption), compulsory & commercial insurance tiers, registration fee, and other costs, plus Fuel vs. NEV comparison"
  },
  "gas-vs-ev-cost-calculator": {
    "name": "Gas vs. EV Cost Calculator",
    "description": "Compare annual operating cost, payback period, and N-year cumulative cost between a gasoline car and an EV with home/public charging rates, purchase price gap, and maintenance/insurance differences"
  },
  "used-car-value-estimator": {
    "name": "Used Car Residual Value Estimator",
    "description": "Estimate current resale value, retention rate, cumulative and annual depreciation by original price, brand retention tier, age, mileage, condition, and accident history, with a Year 0–N curve and condition range"
  },
  "commute-cost-calculator": {
    "name": "Commute Cost Calculator",
    "description": "Compare monthly and annual costs, one-way travel time, and cheapest option across Driving (gas/EV, parking, tolls), Subway/Bus (single fare or monthly pass), and Cycling/E-Bike"
  },
  "pet-cost-calculator": {
    "name": "Pet Ownership Cost Calculator",
    "description": "Estimate monthly, annual, and full-lifecycle pet ownership costs by pet type (cat/dog/other), size, and years—covering food, treats, medical, grooming, insurance, and one-time setup with breakdown charts and yearly cumulative curve"
  },
  "renovation-budget-planner": {
    "name": "Renovation Budget Planner",
    "description": "Estimate total renovation budget, unit price per sqm, and 6-category breakdown by floor area, finish tier, city multiplier, and full/half package mode—with custom category overrides, donut chart, package comparison, stage payment schedule, and 10% contingency alert"
  },
  "wedding-budget-planner": {
    "name": "Wedding Budget Planner",
    "description": "Estimate total wedding budget and 7-category breakdown by guest tables/count, tier, city level, and venue style—with custom overrides, donut chart, cash gift income & net spend estimation, tier comparison, and 10% contingency buffer advice"
  },
  "education-fund-planner": {
    "name": "Education Fund Planner",
    "description": "Estimate total education funding demand, funding gap, recommended monthly contribution, target-met age, and yearly cumulative savings curve across Kindergarten, Primary, Secondary, Undergraduate, and Study Abroad stages with tuition inflation and expected return"
  },
  "child-raising-cost-calculator": {
    "name": "Child Raising Cost Calculator",
    "description": "Estimate total cost of raising children from age 0 to 18 by child count, current age, city consumption tier, and parenting style—featuring 0–3/3–6/6–12/12–15/15–18 stage breakdowns, inflation-adjusted totals, multi-child marginal cost comparison, city tier comparison, and custom annual expense overrides"
  },
  "emergency-fund-planner": {
    "name": "Household Emergency Fund Planner",
    "description": "Calculate recommended 3/6/9/12-month emergency fund targets weighted by income stability and fixed obligations, current coverage months, funding gap, time to goal, and tiered storage allocation across demand deposits, money market funds, and short-term CDs"
  },
  "down-payment-savings-planner": {
    "name": "Down Payment Savings Planner",
    "description": "Estimate total cash needed (including estimated deed tax and closing fees), funding gap, months to reach your goal, reverse-calculated monthly savings for a target purchase timeframe, yearly cumulative savings curve, and 20%/30%/40% down payment comparison"
  },
  "insurance-budget-planner": {
    "name": "Household Insurance Budget Planner",
    "description": "Plan household annual insurance premium budget (10%–20% income band & Double-Ten Rule), per-coverage premium and sum-assured allocation across medical, accident, critical illness, term life, and annuity, gap/overspend alerts, and Basic/Balanced/Comprehensive tier comparison"
  },
  "dividend-yield-calculator": {
    "name": "Stock Dividend Yield & DRIP Calculator",
    "description": "Calculate current dividend yield, yield on cost, pre/after-tax annual dividend income across A-share holding period tax tiers (20% / 10% / 0%), DRIP compound total return and CAGR, 1–10 year dividend & portfolio value schedule, and dividend growth rate comparisons"
  },
  "car-insurance-calculator": {
    "name": "Car Insurance Premium Estimator",
    "description": "Estimate annual compulsory and commercial car insurance premiums by purchase price, vehicle depreciation age, seats, driver age & experience, claim-free streak, claim history, and city tier—with 1M/2M/3M CNY third-party liability comparisons, EV vs. fuel cost differences, and next-year claim impact forecasts"
  },
  "net-worth-calculator": {
    "name": "Household Net Worth Calculator",
    "description": "Consolidate household assets (cash, investments, real estate, vehicles, housing fund, other) and liabilities (mortgage, auto loan, credit card, other debts) to calculate net worth, debt-to-asset ratio, asset structure donut chart, liquid asset ratio, age-group peer benchmarks, financial health score, and actionable recommendations"
  },
  "subscription-cost-calculator": {
    "name": "Subscription Annual Cost Calculator",
    "description": "Track all video, music, cloud, software, fitness, and magazine subscriptions to calculate monthly/annual totals, category donut breakdown, cost per use, red alerts for idle subscriptions (<1 use/month), annual savings from cutting idle plans, annual vs. monthly billing savings, and monthly budget planner linkage"
  },
  "housing-fund-loan-calculator": {
    "name": "Housing Fund Loan Calculator",
    "description": "Calculate housing provident fund loan monthly payments, total repayment, total interest, and interest-to-principal ratio with side-by-side Equal Principal & Interest vs. Equal Principal comparison and remaining principal curve"
  },
  "special-deduction-calculator": {
    "name": "IIT Special Additional Deduction Calculator",
    "description": "Estimate monthly deductible totals, 7-item deduction composition breakdown, and monthly/annual tax savings across China's 7 special additional IIT deductions (child education, infant care, continuing education, housing loan interest, housing rent, elderly care, and serious illness medical)"
  },
  "vat-calculator": {
    "name": "VAT Calculator",
    "description": "Convert between tax-included and tax-excluded prices and calculate output VAT across 13% / 9% / 6% / 3% / 1% preset rates or custom rates, with multi-row batch calculation and totals"
  },
  "running-pace-calculator": {
    "name": "Running Pace Calculator",
    "description": "Convert between running pace (min/km), speed (km/h), and finish time with 5K/10K/Half/Full Marathon presets, target-time pace calculation, first 10 km split table, and pace zones"
  },
  "steps-calculator": {
    "name": "Steps Converter & Calculator",
    "description": "Convert steps to distance (km/mi), duration, and estimated calories using height (cm/in, stride ≈ height × 0.415), optional weight (kg/lb), and 4 pace tiers—plus reverse calculation from target distance or calories and 8,000/10,000 daily step goal tracking"
  },
  "heart-rate-zone-calculator": {
    "name": "Heart Rate Zone Calculator",
    "description": "Calculate your max heart rate (220−Age, Tanaka 208−0.7×Age, or measured HRmax) and 5 Karvonen heart rate reserve training zones (Z1 Recovery to Z5 VO2 Max) with intensity percentages, training advice, and one-click summary copy"
  },
  "vo2-max-calculator": {
    "name": "VO2 Max Estimator",
    "description": "Estimate VO2 Max (mL/kg/min) and METmax via the heart rate ratio method using age, sex, resting HR, and Tanaka/Fox or measured max HR, with optional Cooper 12-minute run and 1.5-mile run cross-estimation and age/sex fitness tiers (for reference only)"
  },
  "one-rep-max-calculator": {
    "name": "One-Rep Max (1RM) Calculator",
    "description": "Estimate your one-rep max (1RM) in kg or lb from 1–30 reps using Epley, Brzycki, Lombardi, and O'Conner formulas with mean/median comparison and a 50%–100% training load percentage table"
  },
  "water-intake-calculator": {
    "name": "Daily Water Intake Calculator",
    "description": "Estimate your daily water intake range and target (30–35 ml/kg base) with kg/lb conversion, activity & exercise duration, hot/dry climate and pregnancy/lactation adjustments, 250 ml cup count, and a 6-slot hydration schedule"
  },
  "ideal-weight-calculator": {
    "name": "Ideal Weight Calculator",
    "description": "Compare ideal body weight across Devine (1974), Robinson (1983), Miller (1983), and Hamwi (1964) formulas alongside the WHO healthy BMI weight range (18.5–24.9), with metric/imperial conversion, optional current weight delta, and BMI position bar"
  },
  "protein-intake-calculator": {
    "name": "Daily Protein Intake Calculator",
    "description": "Estimate daily protein intake range and midpoint from body weight (kg/lb) and activity/goal tier (sedentary 0.8, general fitness 1.2–1.6, endurance 1.2–1.4, muscle gain 1.6–2.2, fat loss 1.8–2.4 g/kg reference ranges), with 3/4/5 meal splits and approximate food equivalents"
  },
  "blood-alcohol-calculator": {
    "name": "Blood Alcohol Concentration (BAC) Estimator",
    "description": "Roughly estimate current BAC (‰ and %) with the Widmark formula using sex, body weight (kg/lb), preset drinks (approx. beer, wine, baijiu, sake) or custom alcohol grams, and drinking duration, plus ~0.15‰/h time-to-zero and impairment reference levels (never use to judge driving fitness)"
  },
  "blood-pressure-calculator": {
    "name": "Blood Pressure Reference Calculator",
    "description": "Enter systolic/diastolic pressure (mmHg & kPa conversion), optional age and pulse to classify adult blood pressure (Normal <120/80, High-Normal 120–139/80–89, Grade 1 140–159/90–99, Grade 2 ≥160/100) with US ACC/AHA regional comparison, pulse pressure, MAP, and up to 7-reading averaging (reference only; single reading cannot diagnose)"
  },
  "body-surface-area-calculator": {
    "name": "Body Surface Area (BSA) Calculator",
    "description": "Calculate Body Surface Area (m²) in metric (cm/kg) or imperial (in/lb) units using Mosteller, Du Bois, and Haycock formulas side by side, with applicable clinical scenarios and comparison against the ~1.7 m² adult average (reference only; clinical dosing must be verified by professionals)"
  },
  "egfr-calculator": {
    "name": "eGFR Calculator (2021 CKD-EPI)",
    "description": "Calculate estimated glomerular filtration rate (eGFR, mL/min/1.73m²) using the race-free 2021 CKD-EPI creatinine equation with mg/dL & µmol/L unit switching, age, sex, and KDIGO CKD staging (G1–G5) reference (for reference only; cannot replace physician diagnosis; not valid for acute kidney injury)"
  },
  "blood-sugar-converter": {
    "name": "Blood Sugar Unit Converter",
    "description": "Convert blood glucose between mmol/L and mg/dL (×18.016) and convert HbA1c (%) to/from estimated average glucose eAG (eAG = 28.7×A1c - 46.7), with fasting, 2h postprandial, and HbA1c reference tables (ranges vary by guideline and individual; reference only, cannot replace medical judgment)"
  },
  "cholesterol-converter": {
    "name": "Cholesterol Unit Converter",
    "description": "Convert Total Cholesterol (TC), LDL, and HDL between mg/dL and mmol/L (×0.02586), and Triglycerides (TG) using its separate factor (×0.01129), with a 4-item lipid panel calculator, Non-HDL-C, and reference tables (ranges vary by guideline, age, and individual risk; reference only, cannot replace medical judgment)"
  },
  "uric-acid-converter": {
    "name": "Uric Acid Unit Converter",
    "description": "Convert serum uric acid between µmol/L, mg/dL, and mmol/L (1 mg/dL = 59.48 µmol/L) with sex-specific reference interval tables (ranges vary by lab and guideline; high uric acid does not equal gout; reference only, cannot replace medical judgment)"
  },
  "creatinine-converter": {
    "name": "Serum Creatinine Unit Converter",
    "description": "Convert serum creatinine between mg/dL and µmol/L (1 mg/dL = 88.4 µmol/L) with adult male/female reference tiers and tables (ranges vary by lab, age, and muscle mass; creatinine alone cannot determine kidney function—consider eGFR; reference only)"
  },
  "hemoglobin-converter": {
    "name": "Hemoglobin Unit Converter",
    "description": "Convert hemoglobin (Hb) between g/dL, g/L, and mmol/L (Hb monomer / Fe-equivalent basis: 1 g/dL = 10 g/L ≈ 0.6206 mmol/L) with adult male/female reference intervals and rough anemia grading tables (ranges vary by lab, altitude, and individual; reference only, cannot replace medical judgment)"
  },
  "bilirubin-converter": {
    "name": "Total Bilirubin Unit Converter",
    "description": "Convert serum total bilirubin between mg/dL and µmol/L (1 mg/dL = 17.1 µmol/L) with adult reference tiers and tables (ranges vary by lab; jaundice cause requires evaluating direct/indirect bilirubin and clinical assessment; reference only, cannot replace medical judgment)"
  },
  "calcium-converter": {
    "name": "Serum Calcium Unit Converter",
    "description": "Convert serum total calcium between mg/dL, mmol/L, and mEq/L (1 mg/dL = 0.2495 mmol/L = 0.499 mEq/L) with optional Payne albumin-corrected calcium estimation (g/dL or g/L) and adult reference tier tables (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "potassium-converter": {
    "name": "Serum Potassium Unit Converter",
    "description": "Convert serum potassium between mmol/L, mEq/L, and mg/dL (monovalent K+: 1 mmol/L = 1 mEq/L ≈ 3.91 mg/dL) with adult reference tier tables (~3.5–5.0 mmol/L) and arrhythmia/hemolysis pseudohyperkalemia notices (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "sodium-converter": {
    "name": "Serum Sodium Unit Converter",
    "description": "Convert serum sodium between mmol/L, mEq/L, and mg/dL (monovalent Na+: 1 mmol/L = 1 mEq/L ≈ 2.30 mg/dL) with adult reference tier tables (~136–145 mmol/L) and correction-rate safety notices (ranges vary by lab; correction speed must be physician-guided; reference only, cannot replace medical judgment)"
  },
  "magnesium-converter": {
    "name": "Serum Magnesium Unit Converter",
    "description": "Convert serum magnesium between mg/dL, mmol/L, and mEq/L (Mg atomic weight 24.305 g/mol, divalent Mg²⁺: 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L) with adult reference tier tables (~0.70–1.00 mmol/L) and safety notices (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "phosphate-converter": {
    "name": "Serum Phosphate Unit Converter",
    "description": "Convert serum inorganic phosphorus (as elemental P, 30.974 g/mol) between mg/dL and mmol/L (1 mg/dL ≈ 0.323 mmol/L; mEq/L omitted because phosphate valence varies with pH) with adult reference tier tables (~2.5–4.5 mg/dL or 0.81–1.45 mmol/L) and safety notices (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "chloride-converter": {
    "name": "Serum Chloride Unit Converter",
    "description": "Convert serum chloride between mmol/L, mEq/L, and mg/dL (monovalent Cl⁻: 1 mmol/L = 1 mEq/L ≈ 3.545 mg/dL) with adult reference tier tables (~98–107 mmol/L) and sodium/bicarbonate interpretation notices (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "hba1c-converter": {
    "name": "HbA1c Unit Converter (NGSP % ↔ IFCC & eAG)",
    "description": "Convert HbA1c bidirectionally between NGSP % and IFCC mmol/mol (IFCC = 10.93×NGSP − 23.5) and estimate average glucose eAG in mg/dL and mmol/L, with normal (<5.7%), prediabetes (5.7–6.4%), and diagnostic threshold (≥6.5%) tables (single test cannot diagnose; ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "iron-converter": {
    "name": "Serum Iron Unit Converter",
    "description": "Convert serum iron (Fe) bidirectionally between µg/dL, µmol/L, and mg/L (Fe atomic weight 55.845 g/mol: 1 µg/dL ≈ 0.179 µmol/L = 0.01 mg/L) with adult reference tier tables (~50–175 µg/dL, varies by sex and lab) and diurnal/ferritin/TSAT co-interpretation notices (reference only, cannot replace medical judgment)"
  },
  "zinc-converter": {
    "name": "Serum Zinc Unit Converter",
    "description": "Convert serum zinc (Zn) bidirectionally between µg/dL, µmol/L, and mg/L (Zn atomic weight 65.38 g/mol: 1 µg/dL ≈ 0.153 µmol/L = 0.01 mg/L) with adult reference tier tables (~70–120 µg/dL, varies by lab) and inflammation, fasting, and contamination notices (cannot diagnose deficiency alone; reference only, cannot replace medical judgment)"
  },
  "copper-converter": {
    "name": "Serum Copper Unit Converter",
    "description": "Convert serum copper (Cu) bidirectionally between µg/dL, µmol/L, and mg/L (Cu atomic weight 63.546 g/mol: 1 µg/dL ≈ 0.157 µmol/L = 0.01 mg/L) with adult reference tier tables (~70–140 µg/dL, higher in women/pregnancy, varies by lab) and ceruloplasmin/Wilson disease co-interpretation notices (reference only, cannot replace medical judgment)"
  },
  "selenium-converter": {
    "name": "Serum Selenium Unit Converter",
    "description": "Convert serum selenium (Se) bidirectionally between µg/L, µg/dL, and µmol/L (Se atomic weight 78.971 g/mol: 1 µg/L ≈ 0.01266 µmol/L, 1 µg/dL = 10 µg/L ≈ 0.1266 µmol/L) with adult reference tier tables (~70–150 µg/L, varies by region/diet/lab) and regional diet, acute inflammation decline, and medical-supervision notices (cannot diagnose deficiency/excess alone; reference only, cannot replace medical judgment)"
  },
  "manganese-converter": {
    "name": "Whole Blood Manganese Unit Converter",
    "description": "Convert whole blood manganese (Mn) bidirectionally between µg/L, µg/dL, and µmol/L (Mn atomic weight 54.938 g/mol: 1 µg/L ≈ 0.01820 µmol/L, 1 µg/dL = 10 µg/L ≈ 0.1820 µmol/L) with adult whole blood reference tier tables (~4–15 µg/L, distinct from serum ~0.4–1.5 µg/L—do not mix) and biliary excretion, occupational exposure, parenteral nutrition, and exposure-history notices (varies by lab; reference only, cannot replace medical judgment)"
  },
  "vitamin-d-converter": {
    "name": "Vitamin D Unit Converter",
    "description": "Convert 25-hydroxyvitamin D [25(OH)D] between ng/mL and nmol/L (×2.496) and supplement dosage between IU and µg (1 µg = 40 IU), with common deficiency/insufficiency/sufficiency classification tables (standards vary by guideline; reference only, cannot replace medical judgment, do not self-dose high amounts)"
  },
  "vitamin-b12-converter": {
    "name": "Vitamin B12 Unit Converter",
    "description": "Convert serum Vitamin B12 bidirectionally between pg/mL, pmol/L, and ng/L (1 pg/mL = 1 ng/L ≈ 0.738 pmol/L) with common deficiency/borderline/sufficient reference tables, MMA/homocysteine co-interpretation for borderline values, and supplementation elevation notes (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "folate-converter": {
    "name": "Serum Folate Unit Converter",
    "description": "Convert serum folate bidirectionally between ng/mL, nmol/L, and µg/L (1 ng/mL = 1 µg/L ≈ 2.266 nmol/L) with common deficiency/borderline/sufficient reference tables (~<3 ng/mL deficient, 3–4.5 ng/mL borderline), noting recent diet impact, distinction from RBC folate, and pregnancy guidance (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "vitamin-e-converter": {
    "name": "Vitamin E Unit Converter",
    "description": "Convert Vitamin E (α-tocopherol) bidirectionally between mg/L, mg/dL, and µmol/L (MW ≈ 430.71 g/mol: 1 mg/L ≈ 2.322 µmol/L, 1 mg/dL = 10 mg/L ≈ 23.22 µmol/L) with reference tier tables (~5–20 mg/L / 0.5–2.0 mg/dL, varies by lab) and blood lipid fluctuation (Vitamin E/total lipids ratio) and high-dose bleeding risk notices (reference only, cannot replace medical judgment)"
  },
  "vitamin-a-converter": {
    "name": "Vitamin A (Retinol) Unit Converter",
    "description": "Convert serum Vitamin A (retinol) bidirectionally between µg/dL, µg/L, and µmol/L (MW ≈ 286.45 g/mol: 1 µg/dL ≈ 0.0349 µmol/L, 1 µg/L ≈ 0.00349 µmol/L) with reference tier tables (~20–60 µg/dL, <20 µg/dL suggests deficiency), noting inflammation/RBP effects, liver reserve buffering, and pregnancy teratogenic risk on excess (ranges vary by lab & age; reference only, cannot replace medical judgment)"
  },
  "vitamin-c-converter": {
    "name": "Vitamin C (Ascorbic Acid) Unit Converter",
    "description": "Convert plasma Vitamin C (ascorbic acid) bidirectionally between mg/L, mg/dL, and µmol/L (MW ≈ 176.12 g/mol: 1 mg/L ≈ 5.678 µmol/L, 1 mg/dL = 10 mg/L ≈ 56.78 µmol/L) with reference tier tables (<2 mg/L suggests deficiency, 2–4 mg/L low, >4 mg/L typically sufficient), noting strong impact of recent intake, smoking, inflammation, and rapid sample oxidation, and that a single test cannot diagnose deficiency or excess alone (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "vitamin-b6-converter": {
    "name": "Vitamin B6 (PLP) Unit Converter",
    "description": "Convert plasma Vitamin B6 (pyridoxal 5'-phosphate, PLP) bidirectionally between ng/mL, µg/L, and nmol/L (MW ≈ 247.14 g/mol: 1 ng/mL = 1 µg/L ≈ 4.046 nmol/L) with reference tier tables (<20 nmol/L suggests deficiency, 20–30 nmol/L borderline, >30 nmol/L typically sufficient), noting effects of inflammation, alkaline phosphatase, alcohol, and recent supplementation, and peripheral neuropathy risk from chronic high-dose supplementation (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "urine-iodine-converter": {
    "name": "Urinary Iodine Unit Converter",
    "description": "Convert urinary iodine (I) bidirectionally between µg/L, µg/dL, and µmol/L (atomic weight 126.90 g/mol: 1 µg/L ≈ 0.00788 µmol/L, 1 µg/dL = 10 µg/L ≈ 0.0788 µmol/L) with WHO population median reference tables (<20 severe, 20–49 moderate, 50–99 mild, 100–199 adequate, 200–299 above requirements, ≥300 µg/L excessive), noting that tiers apply to population medians, single spot tests fluctuate widely, pregnancy criteria differ, and supplementation requires medical advice (ranges vary by lab; reference only, cannot replace medical judgment)"
  },
  "blood-lead-converter": {
    "name": "Blood Lead Unit Converter",
    "description": "Convert whole blood lead (Pb) bidirectionally between µg/dL, µg/L, and µmol/L (atomic weight ≈ 207.2 g/mol: 1 µg/dL = 10 µg/L ≈ 0.0483 µmol/L) with reference tiers (pediatric ref ~3.5 µg/dL; adult occupational limits differ; no safe lead threshold), noting blood lead reflects recent exposure vs. long-term bone storage, heightened sensitivity in children and pregnancy, source investigation with medical care, and never self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "blood-cadmium-converter": {
    "name": "Blood Cadmium Unit Converter",
    "description": "Convert whole blood cadmium (Cd) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 112.41 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.90 nmol/L) with reference tiers (non-smokers typically < ~1 µg/L; smokers notably higher; occupational limits differ), noting blood Cd reflects recent exposure while urine Cd better reflects long-term kidney accumulation, cadmium mainly damages kidneys and bones, and elevated levels require checking exposure sources (smoking, occupation, contaminated food) and seeing a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-cadmium-converter": {
    "name": "Urinary Cadmium Unit Converter",
    "description": "Convert urinary cadmium (Cd) bidirectionally between µg/L, µg/g creatinine, and nmol/L (atomic weight ≈ 112.41 g/mol: 1 µg/L ≈ 8.90 nmol/L; default 1.00 g/L creatinine basis with customizable urine creatinine) with reference tiers, noting urine Cd reflects long-term kidney accumulation while blood Cd reflects recent exposure, smokers are notably higher, occupational limits differ, cadmium mainly damages kidneys and bones, and elevated levels require checking smoking/occupational/food exposure, creatinine correction, and kidney function with a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "blood-mercury-converter": {
    "name": "Blood Mercury Unit Converter",
    "description": "Convert whole blood total mercury (Hg) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 200.59 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L) with reference tiers (general population typically < ~5 µg/L; frequent large-fish consumers higher; occupational limits differ), noting methylmercury mainly comes from fish with the nervous system and fetus most sensitive, inorganic mercury is more common in occupational exposure, and elevated levels require checking exposure sources and seeing a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-mercury-converter": {
    "name": "Urinary Mercury Unit Converter",
    "description": "Convert urinary mercury (Hg) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 200.59 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L) with reference tiers, noting urinary mercury mainly reflects inorganic/elemental mercury exposure (occupational settings, mercury-containing products) while methylmercury from fish is better assessed via blood or hair mercury, and elevated levels require checking occupational/product exposure sources, creatinine correction, and seeing a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-aluminum-converter": {
    "name": "Serum Aluminum Unit Converter",
    "description": "Convert serum aluminum (Al) bidirectionally between µg/L, ng/mL, and µmol/L (atomic weight ≈ 26.98 g/mol: 1 µg/L = 1 ng/mL ≈ 0.0371 µmol/L) with reference tiers (healthy adults typically < ~10 µg/L; dialysis monitoring thresholds differ), noting renal impairment and dialysate/aluminum-containing drugs are major accumulation risks, specimens are highly prone to environmental contamination, and elevated levels require medical evaluation with renal function without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-arsenic-converter": {
    "name": "Urinary Arsenic Unit Converter",
    "description": "Convert urinary arsenic (As) bidirectionally between µg/L, µg/dL, and µmol/L (atomic weight ≈ 74.92 g/mol: 1 µg/L = 0.1 µg/dL ≈ 0.0133 µmol/L) with reference tiers (inorganic arsenic + metabolites levels and occupational biological exposure limits; total arsenic heavily affected by seafood), noting virtually nontoxic seafood arsenobetaine sharply elevates total arsenic, evaluation requires inorganic speciation with creatinine correction and exposure history, and elevated levels require checking water/occupational exposure and seeing a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-nickel-converter": {
    "name": "Serum Nickel Unit Converter",
    "description": "Convert serum nickel (Ni) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 58.69 g/mol: 1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L) with reference tiers (typically low in unexposed general populations; nickel-alloy implants and occupational electroplating/stainless-steel welding can elevate levels; specimens are easily contaminated) and clinical caveats requiring evaluation with implant & occupational exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-nickel-converter": {
    "name": "Urinary Nickel Unit Converter",
    "description": "Convert urinary nickel (Ni) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 58.69 g/mol: 1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L) with reference tiers (commonly used for occupational nickel exposure monitoring such as electroplating, stainless-steel welding, and battery manufacturing; nickel-alloy implants can also elevate levels) and clinical caveats requiring evaluation with urine creatinine correction and exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-chromium-converter": {
    "name": "Urinary Chromium Unit Converter",
    "description": "Convert urinary chromium (Cr) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 52.00 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L) with reference tiers, noting urine chromium is primarily used for occupational hexavalent chromium Cr(VI) monitoring (electroplating, welding, leather tanning) while trivalent Cr(III) is an essential nutrient with an entirely different toxicity profile, and elevated levels require checking occupational exposure, creatinine correction, exposure history, and seeing a doctor without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-chromium-converter": {
    "name": "Serum Chromium Unit Converter",
    "description": "Convert serum chromium (Cr) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 52.00 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L) with reference tiers (typically very low in serum; specimens are highly susceptible to stainless-steel blood collection contamination; metal-on-metal hip prosthesis wear can elevate levels; Cr(III) and Cr(VI) have completely different toxicity profiles) and clinical caveats requiring evaluation with prosthesis & occupational exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-cobalt-converter": {
    "name": "Urinary Cobalt Unit Converter",
    "description": "Convert urinary cobalt (Co) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 58.93 g/mol: 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L) with reference tiers (used for occupational cobalt monitoring such as hard metal and battery manufacturing, and metal-on-metal prosthesis wear follow-up; Vitamin B12 supplementation does not equal cobalt poisoning) and clinical caveats requiring checking occupational/implant exposure, creatinine correction, and medical evaluation without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-cobalt-converter": {
    "name": "Serum Cobalt Unit Converter",
    "description": "Convert serum/whole-blood cobalt (Co) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 58.93 g/mol: 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L; serum and whole-blood cutoffs are not directly interchangeable) with reference tiers (general blood cobalt is very low; metal-on-metal hip prosthesis wear is a common cause of elevation; excessive levels can affect myocardium, thyroid, and nerves) and clinical caveats advising medical evaluation by prosthesis type and symptoms without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-vanadium-converter": {
    "name": "Urinary Vanadium Unit Converter",
    "description": "Convert urinary vanadium (V) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 50.94 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.63 nmol/L) with reference tiers (used for occupational vanadium monitoring such as steelmaking, catalysts, and fuel oil ash; dietary supplements can also affect levels) and clinical caveats requiring checking occupational exposure, creatinine correction, and exposure history with medical evaluation without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-vanadium-converter": {
    "name": "Serum Vanadium Unit Converter",
    "description": "Convert serum vanadium (V) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 50.94 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.63 nmol/L) with reference tiers (serum vanadium is normally very low and easily contaminated by blood collection equipment; occupational exposure such as steelmaking, catalysts, and fuel oil ash as well as vanadium dietary supplements can affect levels) and clinical caveats advising checking occupational exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-molybdenum-converter": {
    "name": "Urinary Molybdenum Unit Converter",
    "description": "Convert urinary molybdenum (Mo) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 95.95 g/mol: 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L) with reference tiers (used for occupational molybdenum monitoring such as alloy steel, catalysts, and lubricants; diet and molybdenum-containing supplements can also affect levels) and clinical caveats advising checking occupational exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-molybdenum-converter": {
    "name": "Serum Molybdenum Unit Converter",
    "description": "Convert serum molybdenum (Mo) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 95.95 g/mol: 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L) with reference tiers (serum molybdenum is normally very low and susceptible to blood collection contamination; occupational exposure such as alloy steel, catalysts, and lubricants as well as diet and supplements can affect levels) and clinical caveats advising checking occupational exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-tungsten-converter": {
    "name": "Urinary Tungsten Unit Converter",
    "description": "Convert urinary tungsten (W) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 183.84 g/mol: 1 µg/L = 0.1 µg/dL ≈ 5.44 nmol/L) with reference tiers (used for occupational tungsten monitoring such as cemented carbide, tungsten electrode welding, and filament/alloy manufacturing; diet and drinking water can also affect levels) and clinical caveats advising checking occupational exposure and seeking medical evaluation with urine creatinine correction and exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-tungsten-converter": {
    "name": "Serum Tungsten Unit Converter",
    "description": "Convert serum tungsten (W) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 183.84 g/mol: 1 µg/L = 0.1 µg/dL ≈ 5.44 nmol/L) with reference tiers (serum tungsten is normally very low and susceptible to blood collection contamination; occupational exposure such as cemented carbide and tungsten electrode welding can elevate blood tungsten) and clinical caveats advising checking occupational exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-antimony-converter": {
    "name": "Urinary Antimony Unit Converter",
    "description": "Convert urinary antimony (Sb) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 121.76 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L) with reference tiers (used for occupational antimony exposure monitoring such as flame retardants, alloys, semiconductors, and storage batteries; trivalent Sb(III) and pentavalent Sb(V) differ in toxicity profile) and clinical caveats advising checking occupational exposure and seeking medical evaluation with urine creatinine correction and exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-antimony-converter": {
    "name": "Serum Antimony Unit Converter",
    "description": "Convert serum antimony (Sb) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 121.76 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L) with reference tiers (serum antimony is normally very low; occupational exposure such as flame retardants, alloys, and semiconductors as well as antimony-containing drugs such as pentavalent antimonial antiparasitics can elevate blood antimony) and clinical caveats advising checking occupational/medication exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-bismuth-converter": {
    "name": "Urinary Bismuth Unit Converter",
    "description": "Convert urinary bismuth (Bi) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 208.98 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L) with reference tiers (both occupational bismuth exposure such as alloys, cosmetics, and pharmaceutical intermediates and bismuth-containing medications such as bismuth potassium citrate and bismuth subsalicylate can elevate urinary bismuth) and clinical caveats advising checking occupational/medication exposure and seeking medical evaluation with urine creatinine correction and exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-bismuth-converter": {
    "name": "Serum Bismuth Unit Converter",
    "description": "Convert serum bismuth (Bi) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 208.98 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L) with reference tiers (serum bismuth is normally very low; occupational bismuth exposure and bismuth-containing medications such as bismuth potassium citrate and bismuth subsalicylate, where prolonged high-dose use can cause bismuth encephalopathy, can elevate blood bismuth) and clinical caveats advising checking occupational/medication exposure and seeking medical evaluation with exposure history without self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-thallium-converter": {
    "name": "Urinary Thallium Unit Converter",
    "description": "Convert urinary thallium (Tl) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 204.38 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L) with reference tiers (thallium is highly toxic; occupational exposure in electronics, optical glass, or alloys and accidental ingestion/poisoning can sharply elevate urinary thallium, making urine Tl a key poisoning biomarker) and clinical caveats advising immediate medical attention, checking poisoning/occupational exposure with urine creatinine correction and exposure history, and never self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-thallium-converter": {
    "name": "Serum Thallium Unit Converter",
    "description": "Convert serum thallium (Tl) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 204.38 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L) with reference tiers (serum thallium is normally extremely low; thallium is highly toxic and occupational exposure in electronics, optical glass, or alloys or accidental ingestion/poisoning can elevate blood/serum thallium) and clinical caveats advising immediate medical attention, checking poisoning/occupational exposure with exposure history, and never self-chelating (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "urine-tin-converter": {
    "name": "Urinary Tin Unit Converter",
    "description": "Convert urinary tin (Sn) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 118.71 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L) with reference tiers (occupational exposure in soldering, tin plating, or alloys and canned food intake can elevate urinary tin; organotin compounds are significantly more toxic than inorganic tin and total urinary tin does not distinguish chemical forms) and clinical caveats advising investigation of occupational/dietary exposure, medical evaluation with exposure history and urine creatinine correction, and never self-detoxing (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "serum-tin-converter": {
    "name": "Serum Tin Unit Converter",
    "description": "Convert serum tin (Sn) bidirectionally between µg/L, µg/dL, and nmol/L (atomic weight ≈ 118.71 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L) with reference tiers (serum tin is normally very low; occupational exposure in soldering, tin plating, or alloys and canned food intake can elevate blood/serum tin; organotin compounds are significantly more toxic than inorganic tin and total tin does not distinguish chemical species) and clinical caveats advising investigation of occupational/dietary exposure, medical evaluation with exposure history, and never self-detoxing (ranges vary by lab and population; reference only, cannot replace medical judgment)"
  },
  "lung-capacity-calculator": {
    "name": "Lung Capacity Assessment Calculator",
    "description": "Enter sex, age, height, and measured vital capacity (mL/L) to roughly estimate predicted VC using the Baldwin formula, measured/predicted percentage, rough tier, and optional VC/weight index (mL/kg) (rough empirical estimate only; cannot replace pulmonary function testing or medical judgment)"
  },
  "intermittent-fasting-calculator": {
    "name": "Intermittent Fasting Schedule Calculator",
    "description": "Plan 16:8, 18:6, 20:4, OMAD 23:1, and 5:2 intermittent fasting schedules from your eating window start time (supports cross-midnight windows), showing eating/fasting windows, current phase countdown, and a 7-day schedule (not for pregnancy, diabetes, hypoglycemia, or eating disorder history; reference only)"
  },
  "smoking-cessation-savings-calculator": {
    "name": "Smoking Cessation Savings & Recovery Calculator",
    "description": "Enter daily cigarettes, pack price, cigarettes per pack, and smoke-free days or planned quit date to calculate money saved, cigarettes avoided, 1/5/10-year projections, and a 20-minute to 15-year health recovery timeline (reference only; consult a professional for quitting support)"
  },
  "life-expectancy-estimator": {
    "name": "Life Expectancy Estimator",
    "description": "Estimate statistical life expectancy, remaining years, days, and weekends from age, sex, and lifestyle factors (smoking, exercise, alcohol, sleep, BMI, diet, stress) using a simplified additive model (for entertainment and reference only; not a medical prediction)"
  },
  "vision-converter": {
    "name": "Vision Converter",
    "description": "Convert between decimal visual acuity (e.g. 1.0), Snellen fractions (20/20, 6/6), logMAR, 5-point scale, and approximate myopia diopters/degrees with separate OD/OS eye inputs and a reference table (empirical estimates only; cannot replace clinical optometry)"
  },
  "blood-type-inheritance-calculator": {
    "name": "Blood Type Inheritance Calculator",
    "description": "Predict child ABO & Rh blood type probabilities from parents (with optional AA/AO, BB/BO, DD/Dd genotypes) and run parent-child Mendelian consistency checks (notes rare variants like Bombay phenotype & cis-AB; for educational reference only, never for paternity or medical decisions)"
  },
  "biorhythm-calculator": {
    "name": "Biorhythm Calculator",
    "description": "Enter birth date and target date to compute classic 23-day physical, 28-day emotional, and 33-day intellectual sine cycles, phases (high/low/critical), 30-day curves, and upcoming peak/trough/critical dates (for entertainment only; lacks scientific evidence)"
  },
  "takeout-vs-cooking-calculator": {
    "name": "Takeout vs. Home Cooking Cost Calculator",
    "description": "Compare monthly and annual takeout vs. home cooking costs on both cash-only and time-adjusted bases—with optimal hybrid ratio recommendations, high-takeout oil/salt alerts, and hourly wage sensitivity analysis"
  },
  "gym-membership-calculator": {
    "name": "Gym Membership Value Calculator",
    "description": "Compare gym annual, monthly, and drop-in passes against home workouts and outdoor running—with adherence-adjusted per-visit cost, annual breakeven visits, commute cost reversal check, and 3-year cumulative cost curve"
  },
  "coffee-tea-annual-cost-calculator": {
    "name": "Coffee & Milk Tea Annual Cost Calculator",
    "description": "Calculate annual and monthly coffee and milk tea spending across 52 weeks—compare homemade and voucher pass plans, frequency reduction savings ladder, income ratio rating, and sugar/caffeine reminders"
  },
  "credit-card-cashback-calculator": {
    "name": "Credit Card Cashback & Points Value Calculator",
    "description": "Compare up to 3 credit cards across category cashback rates (dining/grocery/transit/other), points valuation, annual fees and waiver rules—calculate net annual benefit, waiver gaps, spend breakeven points, and points expiry waste alerts"
  },
  "moving-cost-calculator": {
    "name": "Moving Cost Calculator",
    "description": "Compare DIY moving, moving company, and on-demand truck platform costs—with volume & distance breakeven thresholds, one-time outlay (incl. deposit & agency fee), rent-difference payback period, and money-saving moving checklist"
  },
  "freelance-rate-calculator": {
    "name": "Freelance Rate Calculator",
    "description": "Reverse-calculate breakeven hourly/daily/project rates and optimal quotes from target net annual income, billable utilization, social security, taxes, and overhead—with rate sensitivity table, full-time salary & benefits comparison, and off-season buffer planning"
  },
  "study-abroad-cost-planner": {
    "name": "Study Abroad Cost Planner",
    "description": "Estimate year-by-year study abroad tuition, living, and one-time costs by destination, housing, and lifestyle—calculate net cost after part-time income, funding gap, monthly savings needed, country comparison, ±10% FX sensitivity, and savings timeline"
  },
  "driving-license-cost-calculator": {
    "name": "Driving License Cost Calculator",
    "description": "Compare Standard, Fast Track, and VIP driving school tiers by city—calculate total cash cost, retake sensitivity, extra practice vs. retake breakeven, 5-stage license timeline, and time opportunity cost"
  },
  "housekeeping-cost-calculator": {
    "name": "Housekeeping Cost Calculator",
    "description": "Compare annual costs, time-saving value, and net benefit across hourly workers, monthly cleaning packages, live-in nannies, and maternity matrons—with area/frequency crossover points and hire-vs-DIY payback verdict"
  },
  "savings-investment-comparison": {
    "name": "Savings & Investment Comparison Calculator",
    "description": "Compare Fixed Deposits, Treasury Bonds, Money Market Funds (with 7-day yield range), and Bank Wealth Management (with fees) on after-tax net return, equivalent CAGR, inflation-adjusted real purchasing power, crossover breakeven points, and rollover compounding curves"
  },
  "own-car-vs-ride-hailing": {
    "name": "Own Car vs Ride-Hailing & Rental Calculator",
    "description": "Compare annual and 5-year total costs (including financing, depreciation, energy, insurance, maintenance, parking, and time value) across owning a car, ride-hailing, and car rental—with breakeven mileage thresholds and crossover charts"
  },
  "postgraduate-exam-cost-planner": {
    "name": "Postgraduate Exam Cost Planner",
    "description": "Estimate total postgraduate entrance exam prep costs (courses, materials, mock exams, rent, living, 2nd-attempt buffer) with 3-stage budget allocation, prep mode cost-effectiveness comparison, full-time vs. in-service opportunity cost, and monthly savings schedule"
  },
  "civil-service-exam-cost-planner": {
    "name": "Civil Service Exam Cost Planner",
    "description": "Estimate total civil service exam prep costs across tracks (national, provincial, selected grad, public institution) and 5 prep modes (self-study, online, classroom, closed bootcamp, 1-on-1 interview) with 3-stage allocation, cost-effectiveness comparison, full-time opportunity cost, and monthly savings schedule"
  },
  "maternity-leave-benefit-calculator": {
    "name": "Maternity Leave & Benefit Calculator",
    "description": "Calculate statutory & regional maternity leave days (including cesarean & multiple births), social security maternity allowance from company average salary, employer top-up amount, medical out-of-pocket cost, spouse paternity leave pay, and monthly payout schedule"
  },
  "home-ev-charger-cost-calculator": {
    "name": "Home EV Charger Cost & Payback Calculator",
    "description": "Calculate net home EV charger installation cost (7kW/11kW/21kW), TOU off-peak/flat/peak electricity costs, 3-way annual comparison vs public fast charging and fuel cars, payback months, breakeven mileage, 5-year cumulative savings curve, and off-peak share sensitivity"
  },
  "ev-purchase-cost-comparison": {
    "name": "EV vs PHEV vs ICE 5-Year Purchase Cost Comparison",
    "description": "Compare 5-year total cost of ownership across BEV, PHEV, and ICE vehicles (price, tax & registration, national/local subsidies, home vs public charging & fuel energy, insurance, maintenance, and 5-year residual value) with per-km cost, 0–5 year cumulative cost curve, BEV vs ICE breakeven mileage, and low/medium/high mileage sensitivity rankings"
  },
  "elderly-care-cost-planner": {
    "name": "Elderly Care Cost Planner",
    "description": "Plan annual living, after-insurance medical, care mode (self-care, home caregiver, live-in nanny, nursing home), and aging-renovation budgets for supporting parents, offset by parents' pension and split across children equally, by income, or custom %, with care comparison, 5-year medical inflation curve, and emergency reserve guidance"
  },
  "postpartum-newborn-cost-planner": {
    "name": "Postpartum & Newborn Year-1 Cost Planner",
    "description": "Plan postpartum care (home family care, live-in yuesao, postpartum center/club tiers) and first-year newborn costs (delivery medical after insurance & maternity quota, one-time gear, consumables, breastfeeding/mixed/formula, Class I/II vaccines, early edu & childcare nanny) with 3-way care comparison, feeding cost gap, and 12-month funding schedule"
  },
  "extracurricular-tuition-planner": {
    "name": "Extracurricular Tuition Annual Planner",
    "description": "Plan annual extracurricular spending across academic tutoring, English, coding, piano, art, sports, and dance with per-lesson/per-semester/annual billing, multi-child sibling discounts, holiday camps, materials & commute, 15% income overspend alerts, 3-plan comparison, semester funding schedule, and drop-one-class savings ranking"
  },
  "summer-camp-cost-planner": {
    "name": "Summer Camp & Study Tour Cost Planner",
    "description": "Plan summer camp & study tour budgets by child count (1–4), age group, duration (3–30 days), camp type (local day, specialty interest, domestic overnight, overseas study), and city tier rates, with multi-child sibling discounts, per-child daily cost, 4-camp comparison, duration cost curve, and monthly income alert"
  },
  "annual-health-checkup-cost-planner": {
    "name": "Family Annual Health Checkup Cost Planner",
    "description": "Plan family annual health checkup budgets by member count (1–6), age groups, institution type (public hospital, checkup center, private clinic), package tier (basic, standard, comprehensive, premium), optional add-ons (cancer screening, cardiovascular, GI endoscopy, genetic testing), and insurance reimbursement, with tier comparison, age-based add-on checklists, and 3-year cost projection"
  },
  "pet-medical-insurance-cost-planner": {
    "name": "Pet Medical & Insurance Cost Planner",
    "description": "Estimate annual pet medical expenses by pet type (cat/dog), size, age stage (young/adult/senior), routine care (vaccines, deworming, checkup), incidental risk tier, and one-time items (neutering/dental), compare self-pay vs basic vs comprehensive pet insurance with breakeven threshold, and model a 3-year senior medical cost growth curve"
  },
  "broadband-mobile-plan-cost-comparison": {
    "name": "Broadband & Mobile Plan Annual Cost Comparison",
    "description": "Compare annual & monthly costs of standalone broadband + separate mobile lines (1–6) vs a converged household bundle (base price, extra sub-line fees, first-year contract promos, and data overage), calculate the breakeven line count where bundling wins, 1–6 line cost curve, and overage sensitivity"
  },
  "family-annual-travel-budget-planner": {
    "name": "Family Annual Travel Budget Planner",
    "description": "Plan a household's annual travel budget across 1–6 trips by adults, children, trip days (1–30), destination tier (nearby short, domestic long, regional outbound, long-haul outbound), daily per-capita spend, and fixed annual travel costs, with per-trip breakdown, 4-tier comparison, 1–6 trip cost curve, and 5%/10% income ratio alerts"
  },
  "child-growth-assessment-calculator": {
    "name": "Child Growth Assessment Calculator",
    "description": "Assess a child's height, weight, and BMI percentiles (P3/P25/P50/P75/P97) for ages 0–18 years (or by months) with up to 6 past records, SVG growth curves with reference bands, and a 1-year growth forecast range (for reference only, not medical diagnosis)"
  },
  "child-height-predictor": {
    "name": "Child Height Predictor",
    "description": "Predict a child's adult height and ±8.5 cm typical range from parents' heights (cm/in) and sex using the Mid-Parental Height method and a simplified Khamis-Roche trajectory approach, with optional same-age median comparison (genetics is only part of the picture; for reference only, not medical advice)"
  },
  "kids-lucky-money-allowance-planner": {
    "name": "Kids Lucky Money & Allowance Planner",
    "description": "Plan kids' annual lucky money and monthly allowance across 1–3 children with a 3-way Savings/Spending/Charity split (100% check), actual allowance spend ratio, 0–5% savings interest, 3-year compound growth curve, 3 strategy comparisons, and age-stage financial literacy tips (for reference only)"
  },
  "family-red-packet-annual-planner": {
    "name": "Family Red-Packet Annual Planner",
    "description": "Plan annual household gift & red-packet cashflows across Spring Festival, weddings, baby full-month, graduation, and birthdays: compute total expense, total income, net expense, monthly average, 3%/5% income-share alerts, SVG comparison chart by occasion type, and Frugal/Standard/Generous tier comparisons (for reference only)"
  },
  "qr-code-generator": {
    "name": "QR Code Generator (URL / Wi-Fi / vCard)",
    "description": "Generate customizable QR codes locally for URLs, plain text, Wi-Fi networks, and vCard contacts with L/M/Q/H error correction, 256/512/1024px PNG download, SVG code copy, and optional center logo placeholder"
  },
  "barcode-generator": {
    "name": "Barcode Generator",
    "description": "Generate Code 128, EAN-13 (with auto check digit), and Code 39 barcodes in real time with customizable bar height, narrow width, colors, text toggle, PNG/SVG download, and printing"
  },
  "svg-viewer": {
    "name": "SVG Viewer & Exporter",
    "description": "Preview SVG markup locally with 25%–400% zoom, checkerboard/white/black backgrounds, custom dimensions & 1x/2x/4x PNG export, raw SVG download, and automatic script/event-handler sanitization"
  },
  "svg-optimizer": {
    "name": "SVG Optimizer & Compressor",
    "description": "Optimize and minify SVG markup locally: remove comments, collapse whitespace, strip empty/default attributes, round numeric precision (0–3), with Safe & Aggressive modes (prune metadata, unused defs, compress path data) and script/on* sanitization"
  },
  "image-compressor": {
    "name": "Image Compressor",
    "description": "Client-side batch image compressor powered by Canvas (zero uploads): supports JPEG/WebP/PNG output, white background fill for transparent images, target file size auto-quality, max width/height resizing, EXIF orientation auto-rotation, slider & side-by-side comparison, and per-file download"
  },
  "aspect-ratio-calculator": {
    "name": "Aspect Ratio Calculator",
    "description": "Client-side aspect ratio calculator for design & video: reduce width/height to simplest integer ratio via GCD (with decimal approximation), compute missing width or height from a locked ratio, live proportional preview, CSS aspect-ratio snippets, and 16:9/4:3/21:9/1:1/9:16/3:2/2.39:1 preset & scaling tables"
  },
  "stopwatch": {
    "name": "Stopwatch",
    "description": "High-precision 10ms stopwatch with drift-free timestamp timing, lap/split tracking, fastest/slowest lap highlights, one-click copy, and keyboard shortcuts (Space/L/R)"
  },
  "dice-roller": {
    "name": "Dice Roller & Coin Flip",
    "description": "CSPRNG dice roller & coin flipper supporting D4/D6/D8/D10/D12/D20/D100 (1–10 dice), modifiers, keyboard shortcuts, roll history, and statistics"
  },
  "uuid-generator": {
    "name": "UUID Generator (v1 / v4)",
    "description": "Client-side UUID v4 (random) and v1 (timestamp + random node) generator with 1–100 batch mode, case & hyphen toggles, line-by-line .txt export, and 20-batch history"
  },
  "nanoid-ulid-generator": {
    "name": "NanoID / ULID Generator",
    "description": "Client-side batch generator for NanoID (adjustable length & custom alphabet) and standard 26-char ULID (Crockford Base32, monotonic mode & custom timestamp) using Web Crypto API, with live ULID timestamp decoding and .txt export"
  }
},
  'ja-JP': {
  "json-formatter": {
    "name": "JSON 整形・検証",
    "description": "JSON データのインデント整形・圧縮・構文チェック"
  },
  "json-tree": {
    "name": "JSON ツリービュー",
    "description": "折りたたみ可能なインタラクティブ JSON ツリー表示"
  },
  "json-minify-escape": {
    "name": "JSON 圧縮・エスケープ",
    "description": "JSON を 1 行に圧縮しクォートを双方向エスケープ"
  },
  "json-mock": {
    "name": "JSON モックデータ生成",
    "description": "テスト用のランダムなデータセットを瞬時に生成"
  },
  "json-escape": {
    "name": "JSON 文字エスケープ",
    "description": "JSON 文字列のエスケープとアンエスケープ"
  },
  "json-path": {
    "name": "JSONPath 評価クエリ",
    "description": "JSONPath 式を用いた JSON データの抽出・検索"
  },
  "json-diff": {
    "name": "JSON 差分比較",
    "description": "2つの JSON データの構造・値の差分をハイライト"
  },
  "json-to-typescript": {
    "name": "JSON → TypeScript",
    "description": "JSON から TypeScript 型定義とインターフェースを生成"
  },
  "json-to-go": {
    "name": "JSON → Go 構造体",
    "description": "JSON から Golang 構造体を自動生成"
  },
  "json-to-java": {
    "name": "JSON → Java クラス",
    "description": "JSON から Java 实体クラス・POJO を自動生成"
  },
  "json-to-csharp": {
    "name": "JSON → C# クラス",
    "description": "JSON から C# モデルクラスを自動生成"
  },
  "json-to-rust": {
    "name": "JSON → Rust 構造体",
    "description": "JSON から serde 属性付きの Rust struct 定義を生成（ネスト構造体・配列型推論対応）"
  },
  "json-to-python": {
    "name": "JSON → Python データクラス",
    "description": "JSON から型アノテーション付き Python @dataclass / Pydantic v2 BaseModel / TypedDict 定義を生成（ネストクラス・配列型推論対応）"
  },
  "json-to-zod": {
    "name": "JSON → Zod スキーマ変換",
    "description": "任意の JSON から Zod バリデーションスキーマと z.infer 型を自動生成。ネストオブジェクト・オブジェクト配列の統合・.int()/.nullable()・ISO日時/Email/URL 検出に対応"
  },
  "json-schema": {
    "name": "JSON スキーマ生成",
    "description": "JSON データから標準 JSON Schema 定義を推定生成"
  },
  "curl-to-code": {
    "name": "cURL コード変換",
    "description": "cURL リクエストを Fetch、Python、Go コードへ変換"
  },
  "docker-run-to-compose": {
    "name": "docker run → Compose 変換",
    "description": "docker run コマンドを標準の docker-compose.yml へリアルタイム変換。複数行・引用符・ポート/ボリューム/環境変数/リソース制限や未対応オプション表示に対応"
  },
  "json-to-sql": {
    "name": "JSON → SQL",
    "description": "JSON 配列を一括 SQL INSERT 文に変換"
  },
  "html-markdown": {
    "name": "HTML ↔ Markdown 変換",
    "description": "HTML と Markdown の双方向相互変換"
  },
  "markdown-to-html": {
    "name": "Markdown → HTML 変換",
    "description": "ブラウザ完結で Markdown を安全な HTML ソースまたは完全な HTML 文書に変換（GFM テーブル、タスクリスト、コードクラス保持、XSS サニタイズ、プレビュー対応）"
  },
  "json-yaml": {
    "name": "JSON ↔ YAML 変換",
    "description": "JSON と YAML フォーマットのシームレス相互変換"
  },
  "json-xml": {
    "name": "JSON ↔ XML 変換",
    "description": "JSON と XML 構造の双方向相互変換"
  },
  "json-csv": {
    "name": "JSON ↔ CSV 変換",
    "description": "JSON とスプレッドシート用 CSV の相互変換"
  },
  "json-toml": {
    "name": "JSON ↔ TOML 変換",
    "description": "JSON と TOML 設定ファイルの相互変換"
  },
  "json-properties": {
    "name": "Properties ↔ JSON 変換",
    "description": "Java Properties と JSON の相互変換"
  },
  "radix": {
    "name": "基数・進数変換器",
    "description": "2進数、8進数、10進数、16進数および任意の基数変換"
  },
  "base-converter": {
    "name": "進数変換ツール（2の補数・ビット演算）",
    "description": "2進数/8進数/10進数/16進数のリアルタイム相互変換。負数・64bit以上のBigInt、8/16/32/64bit 2の補数、4ビット区切り、ASCII文字対照、ビット演算に対応"
  },
  "roman-numeral-converter": {
    "name": "ローマ数字変換",
    "description": "アラビア数字とローマ数字をリアルタイムで相互変換。標準減算表記（1〜3,999）および上線（ウィンクルム）拡張（4,000〜3,999,999）、厳密な構文チェック、1〜100対照表、世紀早見表に対応"
  },
  "rmb-capital": {
    "name": "人民元大文字金額変換",
    "description": "数値を中国公式請求書・領収書用大文字表記に変換"
  },
  "currency-capital": {
    "name": "多通貨大文字＆小切手変換",
    "description": "USD、EUR、GBP、JPY等の金額大文字表記と小切手日付規則"
  },
  "query-string": {
    "name": "URL クエリ ↔ JSON",
    "description": "URL クエリ文字列と JSON オブジェクトの双方向パース"
  },
  "http-client": {
    "name": "HTTP クライアントテスター",
    "description": "軽量ブラウザ内 API デバッグツール (GET/POST/PUT/DELETE)"
  },
  "cidr": {
    "name": "CIDR サブネット計算機",
    "description": "IPv4 の CIDR・ドット区切りマスク相互変換、/31・/32・/0 境界判定、特殊レンジ分類、サブネット分割に対応"
  },
  "websocket": {
    "name": "WebSocket オンラインテスター",
    "description": "ws/wss エンドポイントに接続しリアルタイム通信をデバッグ"
  },
  "robots-gen": {
    "name": "Robots.txt 生成ツール",
    "description": "検索エンジンクローラー向けの robots.txt 規約を生成"
  },
  "htpasswd-gen": {
    "name": ".htpasswd 認証生成",
    "description": "Nginx 及び Apache 用の HTTP 基本認証パスワードを生成"
  },
  "url-encode": {
    "name": "URL エンコード / デコード",
    "description": "URL クエリ文字列のエンコードとデコード"
  },
  "base64": {
    "name": "Base64 変換",
    "description": "テキストと UTF-8 Base64 の相互変換"
  },
  "unicode": {
    "name": "Unicode 変換",
    "description": "Unicode 文字エスケープ (\\uXXXX) と文字の相互変換"
  },
  "html-entities": {
    "name": "HTML エンティティ エンコード/デコード",
    "description": "HTML 特殊文字（< > & \" '）・名前付き・10進/16進数値文字参照をローカルで相互変換。非 ASCII・絵文字のコードポイント対応と不正エンティティ検出保持に対応"
  },
  "jwt": {
    "name": "JWT デコーダ",
    "description": "ブラウザ内で JWT をローカル解析し、Header・Payload・標準クレーム・有効期限を確認（署名検証なし）"
  },
  "morse": {
    "name": "モールス信号変換器",
    "description": "テキストとモールス信号の相互変換および音声再生"
  },
  "md5": {
    "name": "MD5 ハッシュ生成",
    "description": "128 ビット MD5 チェックサムの算出"
  },
  "sha": {
    "name": "SHA ハッシュ生成",
    "description": "SHA-1、SHA-256、SHA-512 等の暗号学的ハッシュ計算"
  },
  "hmac": {
    "name": "HMAC 認証コード生成",
    "description": "秘密鍵付きハッシュメッセージ認証コードの算出"
  },
  "aes": {
    "name": "AES 暗号化 / 復号化",
    "description": "AES-128/192/256 CBC & ECB モードの暗号化"
  },
  "des": {
    "name": "DES / 3DES 暗号化",
    "description": "標準データ暗号化規格 (DES/3DES) の暗号化・復号"
  },
  "rsa": {
    "name": "RSA 鍵ペア生成＆暗号化",
    "description": "RSA 公開鍵・秘密鍵の生成および非対称暗号化"
  },
  "crc32": {
    "name": "CRC32 チェックサム計算",
    "description": "32ビット巡回冗長検査 (CRC32) 値の高速算出"
  },
  "file-hash": {
    "name": "ファイルハッシュ計算器",
    "description": "大容量ローカルファイルの MD5/SHA256 をセキュアに計算"
  },
  "uuid": {
    "name": "UUID / NanoID 生成器",
    "description": "RFC4122 v4 準拠の UUID と NanoID を一括生成"
  },
  "html-format": {
    "name": "HTML 整形・圧縮",
    "description": "乱雑な HTML コードを整形インデントまたは 1 行圧縮"
  },
  "css-format": {
    "name": "CSS 整形・圧縮",
    "description": "CSS スタイルシートのインデント整形とファイル圧縮"
  },
  "css-generator": {
    "name": "CSS 三角形・リボン生成",
    "description": "純粋な CSS による三角形矢印や角リボンのコード生成"
  },
  "css-visual": {
    "name": "CSS ビジュアルスタジオ",
    "description": "ボックスシャドウ、グラデーション、すりガラスの視覚生成"
  },
  "js-format": {
    "name": "JavaScript 整形",
    "description": "JavaScript ソースコードの構文整形とインデント美化"
  },
  "code-universal": {
    "name": "多言語コード整形ツール",
    "description": "Python、Java、PHP、C++、Ruby 等のコードを一括整形"
  },
  "header-cookie": {
    "name": "HTTP ヘッダー＆クッキー解析",
    "description": "生の HTTP ヘッダーや Cookie 文字列を JSON に構造化"
  },
  "sql-format": {
    "name": "SQL 整形ツール",
    "description": "SQL クエリ文のキーワード大文字化とインデント整形"
  },
  "sql-in-clause-generator": {
    "name": "SQL IN 句生成器",
    "description": "改行・カンマ・タブ・セミコロン区切りの値リストを SQL の IN (...) / WHERE col IN (...) 句へ一括変換。引用符エスケープ、数値検証、重複排除、ソート、折り返し、Oracle 上限向けの OR IN 分割に対応"
  },
  "csv-to-sql-insert-generator": {
    "name": "CSV → SQL INSERT 生成器",
    "description": "CSV・TSV データを一括 SQL INSERT 文に変換。ヘッダー切替、区切り文字自動判定、引用符内カンマ・改行解析、数値・NULL 推論、単一引用符エスケープ、バッチ分割、MySQL/PostgreSQL/SQL Server プリセットに対応"
  },
  "dotenv-example-generator": {
    "name": ".env → .env.example 生成器",
    "description": ".env をブラウザ完結で安全にマスクして .env.example を生成。export 接頭辞・引用符・値内の =/# に対応し、空値・プレースホルダー・型別保持（数値保持・URL 認証部除去）、機密キー強制クリア一覧、不正行番号表示、ダウンロードに対応"
  },
  "xml-format": {
    "name": "XML 整形・圧縮",
    "description": "XML ドキュメントのツリー整形および構文チェック"
  },
  "case-converter": {
    "name": "キャメル・スネークケース変換",
    "description": "camelCase、snake_case、PascalCase、大文字小文字の変換"
  },
  "text-diff": {
    "name": "テキスト差分比較 (Diff)",
    "description": "2 つのテキストを行単位・文字単位で比較"
  },
  "regex-tester": {
    "name": "正規表現テスター",
    "description": "リアルタイム正規表現テスト、グループ別色分けハイライト、位置表示・置換"
  },
  "text-stats": {
    "name": "文字数・単語数カウント",
    "description": "総文字数、単語数、行数、バイト数および読了時間の計測"
  },
  "text-replace": {
    "name": "一括文字列置換",
    "description": "正規表現に対応したテキストの一括検索・置換ツール"
  },
  "text-sort": {
    "name": "行ソート＆重複削除",
    "description": "五十音・アルファベット順の並べ替えと重複行の除去"
  },
  "text-reverse": {
    "name": "文字列反転・行順逆転",
    "description": "文字列の左右反転、行単位の上下逆順配置"
  },
  "chinese-convert": {
    "name": "簡体字 ↔ 繁体字変換",
    "description": "中国語の簡体字と繁体字（台湾・香港仕様）の相互変換"
  },
  "pinyin": {
    "name": "中国語ピンイン変換",
    "description": "漢字から声調記号付きピンインへの自動変換"
  },
  "dbc-sbc": {
    "name": "全角 ↔ 半角変換",
    "description": "英数字・記号・カナの全角・半角相互変換"
  },
  "mars-text": {
    "name": "ギャル文字・装飾テキスト変換",
    "description": "特殊文字・装飾フォント・記号化テキストへの変換"
  },
  "batch-process": {
    "name": "一括行加工・プレフィックス付加",
    "description": "各行への接頭辞・接尾辞付加、行番号挿入、区切り結合"
  },
  "idcard-validator": {
    "name": "身分証チェックサム検証",
    "description": "身分証番号の規則性検証と最終検査数字の算出"
  },
  "ascii-art": {
    "name": "ASCII アートバナー生成",
    "description": "ターミナル用の巨大な ASCII アートフォントバナー生成"
  },
  "image-crop": {
    "name": "画像切り抜き・クロップ",
    "description": "自由なアスペクト比での画像トリミングと高画質書き出し"
  },
  "image-resize": {
    "name": "画像リサイズツール",
    "description": "ピクセル・倍率指定、縦横比固定、定番プリセット（1080p・アイコン・証明写真）に対応したローカル画像リサイズ。PNG/JPEG/WebP 出力（アップロードなし）"
  },
  "exif-viewer": {
    "name": "Exif 情報閲覧・メタデータ削除",
    "description": "撮影日時、カメラ機種、GPS 位置情報の確認と一括消去"
  },
  "signature-extract": {
    "name": "手書き署名・印鑑抽出",
    "description": "白い紙に書いた署名や印鑑を透明背景 PNG として抽出"
  },
  "image-to-pdf": {
    "name": "画像 → PDF 一括変換",
    "description": "複数枚の画像を高品質な A4 判 PDF ドキュメントに結合"
  },
  "doodle-board": {
    "name": "オンラインお絵かき・ホワイトボード",
    "description": "ブラシ、幾何学図形、消しゴムを備えた手描きボード"
  },
  "avatar-frame": {
    "name": "アバターフレーム装飾",
    "description": "プロフィールアイコンにお祝いフレームやサイバーリングを追加"
  },
  "id-photo-std": {
    "name": "証明写真背景変更＆印刷レイアウト",
    "description": "パスポート規格サイズ調整、背景色変更、6インチ印刷配置"
  },
  "image-grayscale": {
    "name": "グレースケール・白黒写真化",
    "description": "階調グレースケール、2値化白黒、ネガ反転、セピア調加工"
  },
  "favicon-gen": {
    "name": "Favicon ジェネレーター",
    "description": "画像または 1〜2 文字・絵文字から 16/32/48/180/192/512 PNG・favicon.ico・HTML コード・site.webmanifest をローカル生成"
  },
  "gif-frames": {
    "name": "GIF アニメーションコマ分解",
    "description": "GIF 動き画像を 1 フレームごとに分解してプレビュー・保存"
  },
  "image-convert": {
    "name": "画像フォーマット変換",
    "description": "PNG、JPG、WebP、GIF 等の各種画像形式相互変換"
  },
  "nine-grid": {
    "name": "9分割グリッド画像切り出し",
    "description": "SNS 投稿用に 1 枚の写真を綺麗な 9 コマに均等分割"
  },
  "watermark": {
    "name": "画像透かし・ウォーターマーク追加",
    "description": "盗用防止用のカスタムテキスト透かしや格子状透かしの付加"
  },
  "image-transform": {
    "name": "画像回転・反転ツール",
    "description": "画像の 90° 刻み回転、水平・垂直ミラー反転"
  },
  "image-filters": {
    "name": "画像カラーフィルター",
    "description": "ヴィンテージ、ネガポジ反転、レトロ調等の各種フィルター"
  },
  "image-picker": {
    "name": "画像スポイト・カラーパレット抽出",
    "description": "画像上の任意ピクセルから色を抽出しカラーパレットを作成"
  },
  "placeholder": {
    "name": "ダミー画像生成 (Placeholder)",
    "description": "Web 開発用のサイズ・背景色・文字入りプレースホルダー画像"
  },
  "text-to-image": {
    "name": "テキスト → 画像カード生成",
    "description": "長文やメモ、コードスニペットを美しい画像カードとして出力"
  },
  "signature-pad": {
    "name": "電子サイン・署名パッド",
    "description": "手書き筆跡による電子署名の作成と透明背景 PNG 出力"
  },
  "id-photo": {
    "name": "証明写真・規格サイズ早見表",
    "description": "履歴書・パスポート用規格サイズの確認と簡易クロップ"
  },
  "image-base64": {
    "name": "画像 Base64 変換ツール",
    "description": "PNG・JPEG・WebP・GIF・SVG 画像をブラウザ内で純粋 Base64・Data URI・HTML <img>・CSS background-image に変換。元画像サイズと膨張率を表示し、Base64 からの画像復元にも対応（アップロード不要）"
  },
  "image-compress": {
    "name": "クライアント側画像圧縮",
    "description": "ブラウザローカルで解像度と画質を圧縮調整"
  },
  "git-commands": {
    "name": "Git コマンド早見表",
    "description": "ブランチ操作、コミット、リベース、ロールバック等の Git 高頻度操作"
  },
  "http-status": {
    "name": "HTTP ステータスコード早見表",
    "description": "1xx から 5xx までの HTTP レスポンスステータスコードと詳細解説"
  },
  "mime-type": {
    "name": "MIME タイプ・Content-Type 早見表",
    "description": "ファイル拡張子と HTTP Content-Type の対照検索"
  },
  "ports": {
    "name": "常用ポート番号一覧",
    "description": "主要なネットワークプロトコルと有名サーバーのポート番号一覧"
  },
  "ascii": {
    "name": "ASCII 文字コード表",
    "description": "標準 0-127 の ASCII コード表と進数対照"
  },
  "linux-commands": {
    "name": "Linux コマンド逆引き早見表",
    "description": "Linux サーバー運用・開発で頻出するシェルコマンド集"
  },
  "mirror-registry": {
    "name": "オープンソースミラーリポジトリ設定",
    "description": "npm、pip、composer、maven、docker 等の国内高速ミラー設定集"
  },
  "public-dns": {
    "name": "パブリック DNS サーバー一覧",
    "description": "Google、Cloudflare、AliDNS、114 等の IPv4 / IPv6 DNS アドレス"
  },
  "emoji-symbols": {
    "name": "絵文字＆特殊記号大全",
    "description": "豊富な Emoji、数学記号、矢印、通貨、ギリシャ文字のワンタップコピー"
  },
  "keyboard-symbols": {
    "name": "キーボード記号の名称・読み方",
    "description": "全キーボード記号の標準英名、発音記号、エスケープ仕様"
  },
  "operator-precedence": {
    "name": "演算子の優先順位表",
    "description": "JS、Python、C++、Java、PHP の演算子優先順位と結合性一覧"
  },
  "periodic-table": {
    "name": "元素周期表 (インタラクティブ)",
    "description": "118 種類の化学元素の原子量、電気陰性度、電子配置等の早見表"
  },
  "android-permissions": {
    "name": "Android 権限・パーミッション一覧",
    "description": "重要・危険パーミッションの分類、追加バージョン、Manifest コード"
  },
  "js-events": {
    "name": "JavaScript DOM イベント早見表",
    "description": "マウス、キーボード、フォーム、タッチ等のイベント仕様とバブリング特性"
  },
  "web-fonts": {
    "name": "Web 安全フォントスタック",
    "description": "マルチプラットフォーム対応の CSS font-family 代替スタック集"
  },
  "semver-checker": {
    "name": "Semver バージョン比較＆範囲チェッカー",
    "description": "SemVer 2.0.0 の単一バージョン解析、プレリリース優先順位を含むセグメント別比較（build 無視を明記）、および ^ / ~ / >= / <= / > / < / = / x ワイルドカード / || / 空白 AND / ハイフン範囲の充足チェックをブラウザ内で実行"
  },
  "mock-data": {
    "name": "多形式モックデータ生成",
    "description": "JSON、YAML、CSV、TSV、TOML 形式のテスト用データ生成"
  },
  "renovation-calc": {
    "name": "内装建材・資材計算機",
    "description": "床タイル、壁タイル、フローリング、壁紙、塗料の必要量と予算試算"
  },
  "qr-decode": {
    "name": "QR コード解析・リーダー",
    "description": "アップロードした画像からブラウザ上で即座に QR コードを認識"
  },
  "unit-converter": {
    "name": "単位変換器 (データ・CSS)",
    "description": "データ容量単位 (B/KB/MB/GB) と CSS 単位 (px/rem/em/vw) の変換"
  },
  "time-unit-converter": {
    "name": "時間単位変換ツール",
    "description": "秒・分・時間・日・週間・ヶ月（30日）・年（365日）の7単位を双方向リアルタイム変換。稼働日換算（1日8時間）、よく使う時間プリセット、最適単位フォーマットに対応"
  },
  "size-converter": {
    "name": "国際サイズ換算ツール",
    "description": "レディース・メンズ・キッズの衣類および男女シューズの CN / US / UK / EU / JP サイズを相互換算。足長（cm）からの逆引きや対照表ハイライト表示に対応（ブランドによりサイズ感が異なるため参考用）"
  },
  "world-clock": {
    "name": "世界時計",
    "description": "主要24都市のリアルタイム時刻比較ツール。IANAタイムゾーン追加削除、タイムスライダー、都市・現地時刻の相互変換、昼夜・営業時間（9:00–18:00）判定、最適な会議時間帯レコメンドに対応"
  },
  "timestamp": {
    "name": "Unix タイムスタンプ変換器",
    "description": "Unix タイムスタンプ（秒/ミリ秒）とローカル/UTC 日時の双方向変換・ISO 8601・相対時間表示"
  },
  "discord-timestamp-generator": {
    "name": "Discord タイムスタンプ生成器",
    "description": "ローカル日時または Unix 秒/ミリ秒から 7 種類の Discord 動的タイムスタンプコード（t/T/d/D/f/F/R）を一覧生成し、各言語のプレビューと相対時間をリアルタイム表示"
  },
  "cron": {
    "name": "Cron 式ジェネレータ",
    "description": "標準 5 フィールドの Cron / Crontab 式をビジュアル構築・解析し、フィールド単位のエラー表示とローカル時刻での次回 10 回実行予定を確認"
  },
  "user-agent": {
    "name": "User-Agent 解析ツール",
    "description": "UA 文字列からブラウザ、OS、レンダリングエンジンを解析"
  },
  "barcode-gen": {
    "name": "バーコード生成器 (Code 128)",
    "description": "ブラウザ内で Code 128 規格バーコードを即時生成し SVG 保存"
  },
  "lunar-calendar": {
    "name": "旧暦・新暦＆干支計算",
    "description": "新暦と旧暦の相互変換、干支、二十四節気、伝統時刻の算出"
  },
  "keycode-tester": {
    "name": "キーボードテスト & KeyCode テスター",
    "description": "ブラウザ完結のフルサイズ ANSI 104 キー配列キーボードテスト＆KeyCode 検知ツール。押下/テスト済みハイライト、進捗率・最大同時押し数（NKRO）、event.key/code/keyCode/which/location・修飾キー状態、未知コード分類、リセット、検索可能な KeyCode 一覧表に対応。送信・保存なし。"
  },
  "chart-generator": {
    "name": "軽量グラフ作成ツール",
    "description": "円グラフ、棒グラフ、折れ線グラフを直感的に作成し SVG 出力"
  },
  "perception-lab": {
    "name": "反応速度テスト＆色覚・色盲テスト",
    "description": "ブラウザ内でミリ秒単位の反応速度を測定（1.5〜5秒ランダム待機・5回1セット・最速/最遅/平均/中央値・評価・フライング判定・マウス/タッチ/スペースキー対応・結果コピー）と石原式色覚セルフチェック"
  },
  "disk-bandwidth": {
    "name": "HDD整数パーティション＆回線速度計算",
    "description": "Windows ぴったりパーティション MB 換算とダウンロード所要時間計算"
  },
  "health-calc": {
    "name": "健康指数 (BMI/BMR)＆血液型遺伝",
    "description": "BMI 体格指数、基礎代謝量 BMR、ABO 式親子の血液型遺伝判定"
  },
  "timer-lucky": {
    "name": "ストップウォッチ・タイマー＆抽選器",
    "description": "ラップタイム計測、会議カウントダウン、ランダム抽選ルーレット"
  },
  "grid-paper": {
    "name": "方眼紙・文字練習用紙ジェネレータ",
    "description": "印刷可能なマス目用紙、米字格、田字格、ドット方眼 A4 判"
  },
  "file-inspector": {
    "name": "ファイルマジックナンバー識別",
    "description": "ファイルの先頭ヘッダーを読み取り真の拡張子・形式を特定"
  },
  "text-arrange": {
    "name": "テキスト組版・クレンジング",
    "description": "和欧文間の半角スペース自動挿入、空行整理、段落インデント整形"
  },
  "markdown": {
    "name": "Markdown リアルタイムエディタ",
    "description": "リアルタイム HTML プレビュー・目次生成付き Markdown 編集"
  },
  "random-generator": {
    "name": "ランダムデータ一括生成",
    "description": "氏名、電話番号、郵便番号、メール等のダミーテストデータ生成"
  },
  "jwt-generator": {
    "name": "JWT 生成器",
    "description": "HS256 / HS384 / HS512 の JWT をオンラインで発行・署名検証"
  },
  "password-strength": {
    "name": "パスワード強度チェッカー",
    "description": "エントロピー・組み合わせ総数・弱いパターン・4段階の推定解読時間をローカルで分析し改善策を提示（外部送信なし）"
  },
  "lorem-ipsum": {
    "name": "Lorem Ipsum ダミーテキスト生成器",
    "description": "英語 Lorem Ipsum と中国語ダミーテキストを段落数・1段落の文数・文数・単語数/文字数で生成。定番開始・HTML <p> ラップ・プレーン/HTML 両出力・文字数統計に対応"
  },
  "slug": {
    "name": "スラッグ生成器",
    "description": "タイトルを URL 向けスラッグに変換、中国語はピンインに自動変換"
  },
  "markdown-table": {
    "name": "Markdown テーブル生成器",
    "description": "表を視覚的に編集して標準 Markdown テーブルを生成、CSV 貼り付けインポート対応"
  },
  "yaml-to-json": {
    "name": "YAML → JSON 変換",
    "description": "YAML 設定を解析して整形 JSON に変換。アンカー・エイリアス展開や複数行文字列、任意の _comment 保持に対応"
  },
  "json-to-yaml": {
    "name": "JSON → YAML 変換",
    "description": "JSON データをワンクリックで標準 YAML に変換。ネストされたオブジェクト・配列、特殊文字エスケープ、インデント・クォート・null オプションに対応"
  },
  "password-generator": {
    "name": "パスワード生成器",
    "description": "crypto.getRandomValues を用いた暗号論的乱数で高強度パスワードを生成。長さ 4〜64・文字種設定・重複/紛らわしい文字除外・エントロピーと解読時間推定・プリセット対応"
  },
  "diff-checker": {
    "name": "テキスト差分比較",
    "description": "2つのコード・文章・設定を並べて比較し、行単位・単語単位のハイライト、行番号揃え、差分ジャンプ、類似度統計、レポート出力に対応"
  },
  "word-counter": {
    "name": "文字数カウンター",
    "description": "文字数（空白あり/なし）、中国語文字数、英単語数、行数、段落数、文数、推定読了時間、出現頻度 Top 10 をリアルタイム集計"
  },
  "color-converter": {
    "name": "カラー形式変換",
    "description": "HEX・RGB・HSL・HSV・CSS 変数のリアルタイム相互変換。WCAG AA/AAA コントラスト判定、配色サジェスト、最近使った色の保存に対応"
  },
  "base64-encoder": {
    "name": "Base64 エンコーダー / デコーダー",
    "description": "UTF-8 テキストと任意ファイルのブラウザ完結 Base64 双方向変換。URL セーフ形式（-/_・パディングなし）、Data URI 切替、サイズ表示、ファイル復元に対応"
  },
  "json-to-csv": {
    "name": "JSON → CSV 変換",
    "description": "JSON オブジェクト配列・単一オブジェクトを RFC 4180 準拠の CSV に変換。ネスト展開（a.b / a[0]）、区切り文字設定、Excel 文字化け対策の UTF-8 BOM に対応"
  },
  "csv-to-json": {
    "name": "CSV → JSON 変換",
    "description": "RFC 4180 準拠の CSV を JSON オブジェクト配列に変換。引用符エスケープ、セル内改行、区切り文字切替（, / ; / タブ）、数値・真偽値の自動判別、エラー行番号表示に対応"
  },
  "typing-test": {
    "name": "タイピング速度テスト",
    "description": "中国語・英語のランダム短文で計測するタイピングテスト。リアルタイム正誤ハイライト、Backspace 修正、WPM/CPM・正確率集計、結果サマリーに対応"
  },
  "html-to-markdown": {
    "name": "HTML → Markdown 変換",
    "description": "HTML フラグメントを標準 Markdown にブラウザ完結で変換。見出し・ネストリスト・テーブル・言語付きコードブロック・プレビュー表示、script/style 自動除外に対応"
  },
  "html-to-text": {
    "name": "HTML → プレーンテキスト変換",
    "description": "HTML タグをブラウザ完結で除去してクリーンなプレーンテキストを抽出。ブロック改行、HTML 実体参照デコード、URL 追記オプション、script/style/svg 除外、空白整理に対応"
  },
  "word-frequency": {
    "name": "単語頻度アナライザー",
    "description": "中国語・英語の単語出現頻度をブラウザ完結で集計。中国語単語/単字分割、大文字小文字切替、ストップワード除外、語長・言語フィルタ、Top N 表示、棒グラフ可視化、CSV 出力に対応"
  },
  "llm-token-counter": {
    "name": "LLM トークン数推定ツール",
    "description": "GPT-4o / Claude / Gemini / DeepSeek 等のトークン数を文字種別のヒューリスティック係数でオフライン推定。文字数・単語数・UTF-8 バイト数と 8K〜2M コンテキスト占有率を表示"
  },
  "flexbox-generator": {
    "name": "Flexbox レイアウト生成器",
    "description": "Flexbox コンテナの属性を視覚的に調整、リアルタイムプレビューと CSS 出力"
  },
  "grid-generator": {
    "name": "Grid レイアウト生成器",
    "description": "CSS Grid の行・列・間隔・配置を視覚的に設定、リアルタイムプレビュー"
  },
  "css-gradient-generator": {
    "name": "CSS グラデーション生成器",
    "description": "線形・放射状のマルチカラーストップ CSS グラデーションを視覚的に作成。プリセット・ドラッグ並び替え・-webkit- 接頭辞・PNG エクスポート対応"
  },
  "css-easing-generator": {
    "name": "CSS イージング生成器",
    "description": "cubic-bezier 曲線をドラッグで直感的に調整。バウンス表現、リアルタイムアニメーション比較、CSS コードのワンクリックコピーに対応"
  },
  "box-shadow-generator": {
    "name": "CSS ボックスシャドウ生成器",
    "description": "最大5層の box-shadow と内側シャドウ（inset）を視覚的に調整。レイヤー表示切替・並び替え、ライト/ダーク背景プレビュー、プリセット適用に対応"
  },
  "color-palette-generator": {
    "name": "カラーパレット生成器",
    "description": "ベースカラーからモノクロ・類似色・補色・トライアド・テトラード・スプリット補色・スクエアの5色パレットを自動生成。個別ロック、彩度/明度微調整、HEX/RGB/HSL コピー、CSS 変数・Tailwind 設定・PNG 出力に対応"
  },
  "css-clamp-generator": {
    "name": "CSS clamp() 生成器",
    "description": "レスポンシブなフォントサイズ・余白向けの CSS clamp() 式を自動計算。px/rem 換算、ルート文字サイズ調整、ビューポートスライダーによるリアルタイムプレビュー、min/mid/max 実測値テーブルに対応"
  },
  "css-border-radius-generator": {
    "name": "CSS 角丸生成器 (Border Radius)",
    "description": "4角個別の角丸や水平/垂直の楕円デュアル半径（h / v 構文）を視覚的に調整。px/% 単位切替、一括同期、プリセット形状、標準 CSS と Tailwind 任意値クラスの即時生成に対応"
  },
  "text-repeater": {
    "name": "テキスト繰り返しツール",
    "description": "指定したテキストを 1〜10,000 回ブラウザ内で高速繰り返し生成。なし・スペース・改行・カスタム区切り、行番号付与、前後空白除去、文字数・行数カウント、100 万文字上限保護に対応"
  },
  "screen-resolution-checker": {
    "name": "画面解像度チェッカー",
    "description": "現在の画面解像度・利用可能領域・ビューポート・ウィンドウ外寸・DPR・色深度・画面の向きをローカルでリアルタイム検出。物理ピクセル推定値と主要解像度リファレンス表のハイライトに対応"
  },
  "dns-lookup": {
    "name": "DNS ルックアップ",
    "description": "DoH で A / AAAA / CNAME / MX / TXT などの DNS レコードを照会"
  },
  "ip-lookup": {
    "name": "IP アドレス照会",
    "description": "公開 IP の所在地・ISP・ASN・タイムゾーンを照会"
  },
  "bcrypt": {
    "name": "bcrypt 生成器",
    "description": "bcrypt パスワードハッシュをブラウザ内で生成・検証"
  },
  "chmod": {
    "name": "Chmod パーミッション計算機",
    "description": "Linux ファイル権限の8進数（755）と記号表記（rwxr-xr-x）を相互変換し chmod コマンドを生成"
  },
  "gitignore": {
    "name": ".gitignore 生成ツール",
    "description": "Node・Python・Java・Go・Rust・OS・IDE のテンプレートを組み合わせて重複除外し .gitignore を生成・ダウンロード"
  },
  "html-jsx": {
    "name": "HTML → JSX 変換",
    "description": "HTML を React JSX へリアルタイム変換（className・htmlFor・style オブジェクト・コメント・空要素の自己閉じに対応）"
  },
  "meta-tags": {
    "name": "Meta タグ生成器",
    "description": "基本 SEO・Open Graph・Twitter Card 用の HTML Meta タグをリアルタイム生成し、ワンクリックでコピー・ダウンロード"
  },
  "sitemap-generator": {
    "name": "Sitemap 生成器",
    "description": "URL リストを自動重複除外・検証し、changefreq・priority を設定して標準 sitemap.xml をリアルタイム生成・コピー・ダウンロード"
  },
  "sri-hash": {
    "name": "SRI ハッシュ生成器",
    "description": "CDN で読み込む JS・CSS 用の Subresource Integrity ハッシュ（SHA-256 / SHA-384 / SHA-512）と HTML タグを生成"
  },
  "json-typescript": {
    "name": "JSON → TypeScript 型変換",
    "description": "JSON から TypeScript の interface / type 型定義をリアルタイム生成（ネストオブジェクト・配列・ユニオン型・省略可能プロパティ対応）"
  },
  "base32-base58": {
    "name": "Base32 / Base58 エンコード・デコード",
    "description": "Base32（RFC 4648）と Base58（Bitcoin）のリアルタイム双方向変換（UTF-8 テキスト・16進数入力対応）"
  },
  "timezone-converter": {
    "name": "タイムゾーン変換",
    "description": "世界各国のタイムゾーン間で日時をリアルタイム変換。サマータイム（DST）自動対応・最大 4 タイムゾーン同時表示"
  },
  "code-minifier": {
    "name": "コード圧縮（CSS / JS / HTML）",
    "description": "CSS・JavaScript・HTML のコメントと余分な空白をブラウザ内で安全に圧縮し、圧縮前後のバイト数と圧縮率をリアルタイム表示"
  },
  "json-to-excel": {
    "name": "JSON → Excel (.xlsx) 変換",
    "description": "JSON 配列・オブジェクトをテーブルとしてリアルタイムプレビューし、標準 .xlsx ファイルとしてローカル出力"
  },
  "json-to-markdown-table": {
    "name": "JSON → Markdown テーブル変換",
    "description": "JSON 配列・オブジェクトを標準 Markdown テーブルへリアルタイム変換（ネスト展開、列揃え、記号エスケープ、プレビュー対応）"
  },
  "csv-to-markdown-table": {
    "name": "CSV → Markdown テーブル変換",
    "description": "CSV を標準 Markdown テーブルへブラウザ内でリアルタイム変換（引用符解析、| と改行のエスケープ、ヘッダー切替、列ごとの揃え、空セル補完、空行スキップ、プレビュー対応）"
  },
  "date-calculator": {
    "name": "日付計算機",
    "description": "2つの日付の間隔・営業日計算、日数の加減算、曜日確認、カウントダウンに対応した日付計算ツール"
  },
  "url-parser": {
    "name": "URL パーサー",
    "description": "URL のプロトコル・認証情報・ホスト・ポート・パス・クエリパラメータ・フラグメントを分解表示し、コピーやクエリ編集による再構築に対応"
  },
  "utm-builder": {
    "name": "UTM パラメータ生成器",
    "description": "utm_source / utm_medium / utm_campaign / utm_term / utm_content 付きの計測 URL を生成。既存クエリと #fragment を保持し、チャネルプリセット・スペースエンコード切替・パラメータ内訳表示に対応"
  },
  "nginx-reverse-proxy-generator": {
    "name": "Nginx リバースプロキシ設定生成器",
    "description": "HTTP/HTTPS 待ち受け・301 リダイレクト・SSL 証明書パス仮置き・host:port / Unix Socket・WebSocket・実 IP ヘッダー・Gzip・タイムアウト・静的ルート対応の Nginx server ブロック設定スニペットをブラウザで生成し、コピーや .conf 保存に対応"
  },
  "csp-header-generator": {
    "name": "CSP セキュリティヘッダー生成器",
    "description": "Content-Security-Policy（Report-Only 観測モード対応）および X-Content-Type-Options / Referrer-Policy / X-Frame-Options / Permissions-Policy / HSTS ヘッダーをブラウザで生成。厳格型・互換型・WordPress プリセット、ソース形式検証、生ヘッダー / Nginx / Apache / Next.js 出力に対応"
  },
  "mac-address-generator": {
    "name": "MAC アドレス生成器",
    "description": "Web Crypto API でランダムな MAC アドレスを 1〜1000 件一括生成。コロン・ハイフン・Cisco ドット・区切りなし形式、大文字/小文字、ユニキャスト/マルチキャスト・ローカル管理ビット切替、3 バイト OUI プレフィックス指定、MAC 検証・解析に対応"
  },
  "ipv6-converter": {
    "name": "IPv6 アドレス展開・圧縮",
    "description": "IPv6 アドレスの厳格な検証、8 グループ×4 桁の完全展開、RFC 5952 準拠の最簡圧縮、IPv4 埋め込み解析、アドレス種別判定、任意 CIDR プレフィックス解説、逆引き DNS (ip6.arpa) 生成をブラウザ内で実行"
  },
  "download-time-calculator": {
    "name": "ダウンロード時間計算機",
    "description": "ファイルサイズ（KB/MB/GB/TB・1000/1024進切替）と回線速度（Kbps/Mbps/Gbps/MB/s・1 Byte = 8 bits）から転送時間を試算。主な回線速度の比較表や目標時間からの必要帯域逆算にも対応"
  },
  "color-picker": {
    "name": "カラーピッカー＆パレット",
    "description": "HSV/透明度対応のビジュアルカラーピッカー、HEX/RGB/HSL/HSV 双方向変換、5種類の配色パレット生成、WCAG 2.1 コントラスト比プレビュー"
  },
  "contrast-checker": {
    "name": "カラーコントラストチェッカー",
    "description": "前景色と背景色の WCAG 2.1 コントラスト比を計算し、AA / AAA 適合判定とリアルタイム視認性プレビューを表示"
  },
  "color-blindness-simulator": {
    "name": "色覚シミュレーター",
    "description": "1型・2型・3型2色覚および全色盲でのカラーパレットやローカル画像の見え方を並列シミュレーション。Hex コピーや識別配慮の配色アドバイス付き"
  },
  "mortgage-calculator": {
    "name": "住宅ローン計算機",
    "description": "元利均等・元金均等返済の毎月返済額、総利息、返済明細、繰上返済による利息軽減と期間短縮を試算"
  },
  "mortgage-prepayment-calculator": {
    "name": "住宅ローン繰上返済計算機",
    "description": "元利均等・元金均等返済の繰上返済を試算し、期間短縮型と返済額軽減型を比較。軽減利息、新返済額、新しい完済予定時期をリアルタイム算出"
  },
  "mortgage-repayment-comparison": {
    "name": "住宅ローン返済方式比較計算機",
    "description": "元利均等返済と元金均等返済の毎月返済額推移・総利息・総返済額・利息差額を並べて比較。民間/積立金プリセット金利と選び方アドバイス付き"
  },
  "totp-generator": {
    "name": "TOTP 認証コード生成器",
    "description": "Base32 シークレットキーから Google Authenticator 互換の 6/8 桁 TOTP 認証コード（RFC 6238）とカウントダウンをリアルタイム生成"
  },
  "compound-interest": {
    "name": "複利計算機",
    "description": "元金・年利率・運用期間・複利頻度と毎月の積立額から満期元利合計、総利息、年別推移グラフと明細をリアルタイム試算"
  },
  "car-loan-calculator": {
    "name": "自動車ローン計算機",
    "description": "車両価格・頭金割合・返済期間・年利率から元利均等・元金均等の毎月返済額、総利息、返済総額と最初の12回明細を試算"
  },
  "text-to-speech": {
    "name": "テキスト読み上げ (TTS)",
    "description": "ブラウザ内蔵の SpeechSynthesis でテキストをローカル読み上げ。速度・音程・音量・話者選択とリアルタイムハイライトに対応"
  },
  "discount-calculator": {
    "name": "割引計算機",
    "description": "定価と割引率・折数から割引後価格・節約額・割引率をリアルタイム計算。複数商品まとめや購入額条件割引（満X減Y）にも対応"
  },
  "percentage-calculator": {
    "name": "パーセント計算機",
    "description": "X の Y%、X は Y の何%、X から Y への増減率（変化率）、Y% 増減後の新値をリアルタイム計算。負の数・小数や計算式の代入過程表示にも対応"
  },
  "gpa-calculator": {
    "name": "GPA 計算機",
    "description": "履修科目の単位数と成績（4.0 評価ランク A+〜F または 100点満点換算）から今学期の加重 GPA と既存成績を含めた通算 GPA をブラウザ上で計算"
  },
  "grade-calculator": {
    "name": "成績計算機",
    "description": "評価項目の得点・満点・重みから加重平均点と米国式文字評価（A+〜F）を算出し、重み合計が100%以外の場合は自動正規化。目標総評に必要な期末試験の点数も逆算"
  },
  "fraction-calculator": {
    "name": "分数計算機",
    "description": "BigInt 精密演算で分数の加減乗除と通分・約分手順を表示。約分、帯分数と仮分数の相互変換、分数と小数（循環小数対応）・パーセントの双方向変換に対応"
  },
  "prime-number-checker": {
    "name": "素数判定・素因数分解",
    "description": "±10¹⁸ の整数を確定的ミラー・ラビン法で素数判定し、指数表記・展開式の素因数分解と約数統計、前後の素数表示、区間エラトステネスの篩による素数一覧に対応"
  },
  "online-metronome": {
    "name": "オンラインメトロノーム",
    "description": "Web Audio API によるローカル動作のメトロノーム。30〜240 BPM 調整、2/4〜12/8 拍子とアクセント設定、速度記号一覧、外れ値除外付きタップテンポ計測に対応"
  },
  "spin-the-wheel": {
    "name": "ルーレット抽選・ランダム選択",
    "description": "ブラウザ完結のカスタム抽選ルーレット。2〜100 項目（空行除外・重複除外対応）、カラー SVG ルーレットと滑らかな減速アニメーション、プリセット、当選後除外モード、履歴・結果コピーに対応。送信・保存なし。"
  },
  "random-number-generator": {
    "name": "乱数ジェネレーター",
    "description": "ブラウザ完結の乱数生成ツール。指定範囲で 1〜1000 個の整数または小数（0〜10 桁）を一括生成。重複なしモード、昇順・降順並べ替え、最小・最大・平均・合計の統計表示、プリセット、ワンクリックコピーに対応。Web Crypto API 使用、送信・保存なし。"
  },
  "coin-flip": {
    "name": "コイントス",
    "description": "ブラウザ完結の 3D アニメーション付きコイントスツール。1 回投げ・10 回/100 回・カスタム 1〜1000 回の連続実行、表・裏の回数と割合バー、最長連続統計、履歴一覧、リセット・結果コピーに対応。Web Crypto API 使用、送信・保存なし。"
  },
  "scientific-calculator": {
    "name": "関数電卓",
    "description": "ブラウザ完結の関数電卓（eval/Function 不使用の独自パーサー）。四則演算・括弧・累乗・パーセント・階乗・三角/逆三角関数（DEG/RAD 切替）・ln/log10/log2・平方根・定数 π/e・メモリ履歴・キーボード入力・サンプル・結果コピーに対応。送信・保存なし。"
  },
  "click-speed-test": {
    "name": "クリック速度テスト（CPS）",
    "description": "ブラウザ完結のクリック速度・CPS 測定ツール。1/5/10/30/60 秒モード、マウス・タッチ対応の大型クリックエリア（選択・拡大誤操作を防止）、リアルタイムのクリック数・残り時間・CPS、スコアカード（総数・平均/ピーク CPS・平均/最速間隔・ランク評価）、ペース分布グラフ、結果コピーに対応。送信・保存なし。"
  },
  "mouse-test": {
    "name": "マウステスト",
    "description": "ブラウザ完結のマウスボタン・ホイール・ダブルクリック確認ツール。左/中/右/サイドボタン（戻る・進む）のリアルタイム図解と押下・離上回数、上下左右ホイール回数と累計差分、ダブルクリック判定幅と超高速チャタリング（80ms未満）警告、直近イベント・マスク詳細、レポートコピー、リセットに対応。エリア内は右クリックメニュー・中クリック自動スクロール・ページスクロールを抑制。送信・保存なし。"
  },
  "team-generator": {
    "name": "ランダムチーム分けジェネレーター",
    "description": "ブラウザ完結のランダムチーム・グループ分けツール。改行/カンマ/セミコロン/タブ区切りの名簿解析、リアルタイム人数表示・重複除外、チーム数指定/1チーム人数指定の均等分割（人数差≤1、余り均等分散または前チーム統合）、数字/アルファベット表記と接頭辞カスタム、Web Crypto Fisher-Yates シャッフル、カード表示、改行/1行コピー、再シャッフル、リセットに対応。送信・保存なし。"
  },
  "bingo-card-generator": {
    "name": "ビンゴカード作成ツール",
    "description": "ブラウザ完結の印刷用 5×5 ビンゴカード一括生成ツール。標準 B/I/N/G/O 数字（1–15/16–30/31–45/46–60/61–75・各列重複なし）とカスタム単語モード、中央 FREE マス切替、1/2/4/6 枚の一括生成（重複なし）、カスタムタイトル、サンプル、テキストコピー、カードのみ印刷スタイルに対応。Web Crypto API 使用・送信・保存なし。"
  },
  "secret-santa-generator": {
    "name": "シークレットサンタ抽選ジェネレーター",
    "description": "ブラウザ完結のシークレットサンタ＆プレゼント交換抽選ツール。改行・カンマ・セミコロン区切りの名簿解析（リアルタイム人数表示・重複除外通知）、片方向・相互の除外ルールと解なし判定（完全順列シャッフル＋二部マッチング補完）、覗き見防止の個別クリック表示と一括表示切替、個別メッセージ／全ペア一覧のコピー形式に対応。送信・保存なし。"
  },
  "random-name-generator": {
    "name": "ランダム名前ジェネレーター",
    "description": "ブラウザ完結の中国語・英語ランダム名前一括生成ツール。内蔵の姓名辞書、言語モード（中国語/英語）、性別傾向（指定なし/男性寄り/女性寄り、名前プール傾向のみ）、1/5/10/20/50 件の生成と重複排除、改行/カンマ区切りプレビュー、個別コピー・一括コピー・再生成に対応。通信・送信・保存なし。"
  },
  "word-search-generator": {
    "name": "ワードサーチ作成ツール",
    "description": "ブラウザ完結の印刷用ワードサーチ（単語探し）パズル生成ツール。英字単語リストの検証・重複除外、8×8〜20×20 グリッド、簡単/普通/難しいの 3 段階方向設定（横・縦・斜め・逆方向）、交差配置と解答座標表、答えハイライト切替、パズル・解答コピー、パズルと単語リストのみの印刷スタイルに対応。通信・送信・保存なし。"
  },
  "sudoku-generator": {
    "name": "数独ジェネレーター",
    "description": "ブラウザ完結の唯一解数独パズル生成＆オンライン解答ツール。簡単（36–44）・普通（30–35）・難しい（24–29）の 3 段階難易度、ソルバー検証済みの唯一解、9×9 盤面でのキーボード・数字パッド入力、リアルタイムの行・列・ブロック重複強調、チェック・ヒント・解答表示（入力保持）、任意タイマー、問題/解答コピー、問題のみの印刷レイアウトに対応。通信・送信・保存なし。"
  },
  "crossword-generator": {
    "name": "クロスワード作成ツール",
    "description": "ブラウザ完結のクロスワードパズル生成＆オンライン解答ツール。「WORD: ヒント」リスト解析（: | Tab ; , - 区切り・重複除去・文字検証）、コンパクト/標準/ゆったり配置（最大 10〜20 マス）、交差優先の連結配置と未配置単語の明示、標準タテ・ヨコ番号付け、キーボード入力＆矢印キー移動、答え合わせ・ヒント・解答プレビュー（入力保持）、問題/解答コピー、印刷専用レイアウトに対応。通信・送信・保存なし。"
  },
  "maze-generator": {
    "name": "迷路ジェネレーター",
    "description": "ブラウザ完結の印刷対応迷路ジェネレーター＆オンラインプレイツール。初級〜達人の 4 段階難易度と 5×5〜51×51 カスタムサイズ、長通路（DFS）・バランス（Growing Tree）・高分岐（Prim）の 3 スタイルに対応し、スタートからゴールまでの唯一経路を保証。矢印/WASD キーと画面ボタンでの移動、歩数・タイマー計測、解答ルート表示、ASCII コピー、A4 印刷専用レイアウトに対応。通信・送信・保存なし。"
  },
  "minesweeper": {
    "name": "マインスイーパー",
    "description": "ブラウザ完結で遊べるクラシックなマインスイーパー。初級（9×9・地雷 10）・中級（16×16・地雷 40）・上級（16×30・地雷 99）の 3 段階難易度、初手セーフ保証、空白エリアの自動展開、左クリック開放、右クリック旗、数字マスのコード開放、スマホ長押し旗＆開く/旗モード切替、タイマーと残り地雷カウントに対応。通信・送信・保存なし。"
  },
  "memory-match-game": {
    "name": "神経衰弱・記憶ゲーム",
    "description": "ブラウザ完結で遊べる神経衰弱（メモリーカードゲーム）。絵文字・動物・シンボル・数字の 4 テーマ（画像不使用）と、かんたん（4×3・6 ペア）・ふつう（4×4・8 ペア）・むずかしい（6×4・12 ペア）・エキスパート（6×6・18 ペア）の 4 難易度に対応。滑らかな 3D めくり演出、手数・ペア進捗・正解率・タイマー・星評価・クリア演出付き。通信・送信・保存なし。"
  },
  "2048-game": {
    "name": "2048 ゲーム",
    "description": "ブラウザ完結で遊べるクラシックな 2048 数字マージパズル。4×4 盤面、矢印キー・WASD・スワイプ・方向ボタン対応、1 手 1 回のみの正確な合体ルール、滑らかな合体・出現アニメーション、スコア・ベスト（ページ内保持）・手数・最大タイル表示、2048 達成時の続行モード付き。通信・送信・localStorage 保存なし。"
  },
  "snake-game": {
    "name": "スネークゲーム",
    "description": "ブラウザ完結で遊べるクラシックなスネークゲーム（へびゲーム）。20×20 の高精細 Canvas 盤面、矢印キー・WASD・スワイプ・方向ボタン対応、4 段階スピード（おそい／ふつう／はやい／超高速）、逆方向反転防止キュー、スコア・ベスト（ページ内保持）・長さ・獲得数表示、開始／一時停止／やり直し対応。通信・送信・localStorage 保存なし。"
  },
  "tic-tac-toe": {
    "name": "○×ゲーム（三目並べ）",
    "description": "ブラウザ完結で遊べるクラシックな○×ゲーム（マルバツゲーム・三目並べ）。3×3 盤面で 2 人対戦と CPU 対戦（かんたんランダム／ふつう攻守／むずかしいミニマックス無敗）に対応し、記号と先手・後手の選択、ページ内戦績表示、勝利ラインのハイライト、ワンクリック再挑戦が可能。通信・送信・localStorage 保存なし。"
  },
  "hangman-game": {
    "name": "ハングマン（単語当てゲーム）",
    "description": "ブラウザ完結で遊べるクラシックなハングマン（単語当てゲーム）。5 カテゴリ（IT・開発／動物／食べ物／科学／旅行）・3 難易度・90 語の 3 言語ヒント付き単語リスト、SVG ベクター進捗図、画面＆物理キーボード A–Z 入力、ヒント表示切替、ページ内連勝記録に対応。通信・送信・localStorage 保存なし。"
  },
  "gomoku": {
    "name": "五目並べ（Gomoku）",
    "description": "ブラウザ完結で遊べる 15×15 の五目並べ（Gomoku）。2 人対戦と CPU 対戦（五連完成優先・四/活三の阻止）に対応し、自由ルール（禁じ手なし）、待った、やり直し、勝利ラインのハイライト、着手座標表示、ページ内戦績表示が可能。通信・送信・localStorage 保存なし。"
  },
  "reversi": {
    "name": "リバーシ（オセロ）",
    "description": "ブラウザ完結で遊べる 8×8 のリバーシ（オセロ）。2 人対戦と CPU 対戦（反転枚数＋角・辺の重み評価）に対応し、合法手ヒントと反転プレビュー、自動パス通知、待った、やり直し、石数カウント、ページ内戦績表示が可能。通信・送信・localStorage 保存なし。"
  },
  "sliding-puzzle": {
    "name": "スライドパズル（15パズル）",
    "description": "ブラウザ完結で遊べる 3×3（8パズル）・4×4（15パズル）・5×5（24パズル）の数字スライドパズル。完成状態からのランダム合法手シャッフルで必ず解ける配置を保証し、クリック・矢印キー・WASD・スワイプ操作、手数・タイマー・マンハッタン距離・定位置ヒント、ページ内ベスト記録に対応。通信・送信・localStorage 保存なし。"
  },
  "connect-four": {
    "name": "四目並べ（コネクトフォー）",
    "description": "ブラウザ完結で遊べる 7×6 の四目並べ（コネクトフォー / Connect Four）。落下アニメーション、列ホバープレビュー、2 人対戦と CPU 対戦（勝利優先・相手三連の阻止・悪手回避）に対応し、数字キー 1–7 操作、待った、やり直し、勝利ラインのハイライト、直近の着手履歴、ページ内戦績表示が可能。通信・送信・localStorage 保存なし。"
  },
  "checkers": {
    "name": "チェッカー（ドレーツ）",
    "description": "ブラウザ完結で遊べる 8×8 のクラシックなアメリカン・チェッカー（ドレーツ / Draughts）。斜め移動、強制取り、連続ジャンプ、キング昇格に対応し、2 人対戦と Alpha-Beta 探索 CPU 対戦、合法手・取り先ハイライト、待った、やり直し、コマ数・キング数表示、直近の着手履歴、ページ内戦績表示が可能。通信・送信・localStorage 保存なし。"
  },
  "tile-matching-game": {
    "name": "二角取り・四川省（タイルマッチ）",
    "description": "ブラウザ完結で遊べるクラシックな連連看・二角取り（四川省 / タイルマッチ）ゲーム。2 回以内の屈折（直線・L 字・コの字/Z 字）と外周ルートでのペア消去に対応し、フルーツ・動物・麻雀文字・シンボルの 4 テーマ、6×4〜12×8 の 4 難易度、SVG 経路ハイライト、ヒント、シャッフル、手詰まり自動並び替え、コンボ加点、タイマー、星評価、ショートカット（H/S/R）を搭載。通信・送信・localStorage 保存なし。"
  },
  "block-fall-game": {
    "name": "ブロック落としゲーム（Block Fall）",
    "description": "ブラウザ完結で遊べるクラシックな落下ブロックパズル（Block Fall）。10×20 の高精細 Canvas 盤面で 7 種類のブロック移動・回転（簡易キック補正付き）、ゴースト落下予測、7-bag 抽選、ホールド、ネクスト 3 個表示、1〜4 ライン消去＆コンボ加点、レベル 1〜15 の速度上昇、キーボード＆タッチ操作に対応。通信・送信・localStorage 保存なし。"
  },
  "battleship-game": {
    "name": "戦艦ゲーム（海戦ゲーム）",
    "description": "ブラウザ完結で遊べる定番の 10×10 戦艦ゲーム（Battleship / バトルシップ）。5 隻の艦隊の手動配置・ランダム配置（R キーで回転）と配置プレビュー、交互砲撃・命中炎マーク・撃沈表示、かんたん（ランダム）＆ふつう（命中追撃）AI、砲撃ログ・命中率表示、日英中 3 言語対応。通信・送信・localStorage 保存なし。"
  },
  "chess": {
    "name": "チェス",
    "description": "ブラウザ完結で遊べる 8×8 の本格チェス（Chess）。キャスリング、アンパッサン、プロモーション、王手・チェックメイト・ステイルメイト・三回同形・50 手ルールに完全対応。2 人対戦と 2 段階 AI（1 手／2 手 Alpha-Beta）、合法手ハイライト、盤面反転、待った、SAN 棋譜、取った駒と戦力差表示、ページ内戦績（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "solitaire": {
    "name": "ソリティア（クロンダイク）",
    "description": "ブラウザ完結で遊べる定番のクロンダイク・ソリティア（Solitaire）。52 枚のトランプで 1 枚めくり／3 枚めくり切替、山札リサイクル、7 列の赤黒交互・降順配置、4 組札（同じマーク A〜K 昇順）、自動めくり、ダブルクリックで組札移動、自動回収、ヒント、元に戻す、手数・タイム計測、ページ内戦績（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "bubble-shooter": {
    "name": "バブルシューター",
    "description": "ブラウザ完結で遊べる定番のバブルシューター（Bubble Shooter）。六角形グリッドの壁反射エイムガイド、同色 3 つ以上の消去、宙に浮いたバブルのまとめ落下（2 倍得点）、3 ステージ（4/5/6 色）、天井降下カウントダウン、現在/次のバブル入替、色覚補助記号、マウス/タッチ/キーボード操作、消去・落下アニメーション、ページ内戦績（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "match-three": {
    "name": "マッチスリーゲーム",
    "description": "ブラウザ完結で遊べる定番の宝石マッチ 3 パズル。8×8 盤面で 5/6/7 色の 3 モードに対応し、初期揃いなし・必ず 1 手以上ある盤面から開始。クリック/スワイプ/キーボード入替、無効操作の自動復元、3 つ以上の消去、連鎖落下と倍率スコア、手詰まり時の自動シャッフル、ヒント、色覚補助の数字表示、ページ内戦績（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "brick-breaker": {
    "name": "ブロック崩し",
    "description": "ブラウザ完結で遊べる定番のブロック崩し（Brick Breaker）。全 5 ステージと 1/2/3 HP 強化ブロック、パドル位置による反射角制御、コンボ加算、落下アイテム（パドル拡大・ボール減速・ライフ増加）、マウス/タッチ/キーボード操作、一時停止・やり直し・ステージ選択、ページ内戦績（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "tower-defense": {
    "name": "タワーディフェンス",
    "description": "ブラウザ完結で遊べる定番のタワーディフェンス（Tower Defense）。14×9 の曲がりくねった固定ルートと全 10 ウェーブ（歩兵・高速・重装・ボス）、最大 Lv.3 まで強化可能な 3 種類のタワー（単体連射アロー・範囲減速フロスト・爆風キャノン）、優先対象切替（先頭/高HP/至近）、70% 売却返金、射程プレビュー、1×/2× 倍速、一時停止・やり直し（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "endless-runner": {
    "name": "エンドレスランナー",
    "description": "ブラウザ完結で遊べる定番のエンドレスランナー（Endless Runner）。高精細 Canvas の視差スクロールと朝焼けから夕暮れ・夜へ移ろう空、ジャンプ（空中高速落下対応）としゃがみで低い障害物・高い柱・2連ブロック・低空飛行体を回避。距離に応じて速度が滑らかに上昇し、障害物間隔は突破可能な幅を保証。キーボード（スペース/↑/↓）・タッチ操作、このページ限定の自己ベスト、一時停止・やり直し（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "space-shooter": {
    "name": "スペースシューター",
    "description": "ブラウザ完結で遊べる定番のスペースシューター（Space Shooter）。高精細 Canvas の視差星空とネオン弾幕の中で、スカウト・ストライカー・重装ガンシップ・3 段階ボスの全 5 ウェーブに挑戦。4 段階武装アップグレード（単発・2連・3方向・重プラズマ）、エネルギーシールド・残機アイテム、キーボード（矢印/WASD + スペース）・タッチドラッグ操作、自動射撃切替、一時停止・やり直し、ページ内ベストスコア（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "whack-a-mole": {
    "name": "もぐらたたきゲーム",
    "description": "ブラウザ完結で遊べる定番のもぐらたたき（Whack-a-Mole）。制限時間内に飛び出す通常モグラや 3 倍得点の金モグラを叩き、爆弾を回避しよう。コンボ倍率（最大 3×）、時間経過による難易度上昇、かんたん・ふつう（3×3）とむずかしい（4×3）の 3 段階、クリック・タップ・数字キー（1〜9）操作、一時停止・やり直し、ページ内ベストスコア（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "fruit-slicer": {
    "name": "フルーツスライスゲーム",
    "description": "ブラウザ完結で遊べる爽快な果物切りゲーム（Fruit Slicer）。飛び上がる 7 種類のフルーツ（スイカ・オレンジ・リンゴ・レモン・キウイ・モモ・ドラゴンフルーツ）をスワイプで切り裂き、爆弾を回避しよう。切った角度で真っ二つに飛ぶ演出、果汁パーティクル、刀光の軌跡、連続倍率（最大 3×）、3 個以上同時カットのボーナス、難易度上昇、3 段階モード、マウスドラッグ・タッチ操作、一時停止・やり直し、ページ内ベストスコア（日英中 3 言語）に対応。通信・送信・localStorage 保存なし。"
  },
  "pool-billiards": {
    "name": "ビリヤードゲーム（8 ボール）",
    "description": "ブラウザ完結で遊べる本格 8 ボールビリヤード（Pool Billiards）。弾性衝突・運動量交換・クッション反発・摩擦減衰・6 ポケット判定を固定ステップ物理エンジンで再現。高精細 Canvas の木製フレーム＆グリーンフェルト台、狙いガイド線と的球軌道プレビュー、引きショット操作（マウス／タッチドラッグ＋キーボード微調整）、フリーボール配置、AI 対戦／2 人対戦、ファウル＆8 番勝敗ルール、合成効果音切替、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "pinball": {
    "name": "ピンボールゲーム",
    "description": "ブラウザ完結で遊べる定番アーケードピンボール（Pinball）。サブステップ固定物理エンジンで重力・左右フリッパー打撃・ポップバンパー・スリングショット・ドロップターゲット・上部 A/B/C ロールオーバー・逆流防止ゲート・ボールセーブ・倍率コンボ（最大 5×）を再現。高精細ネオン Canvas 描画、キーボード（矢印／Z・スラッシュ／A・D／Space 発射）とタッチ操作、合成効果音切替、ページ内ベストスコア、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "mini-golf": {
    "name": "ミニゴルフゲーム",
    "description": "ブラウザ完結で遊べる 9 ホール本格ミニゴルフ（Mini Golf）。ストライプ芝・木製フレーム・バンカー減速・池ポチャペナルティ（+1 打・安全地点復帰）・斜めバンク壁・円形バンパー・動くゲート・はためくフラッグを高精細 Canvas で描画。速度しきい値によるカップイン／リップアウト判定、マウス／タッチ引き打ち照準＆バウンス軌道プレビュー、キーボード微調整、合成効果音切替、ページ内ベストスコア、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "bowling-game": {
    "name": "ボウリングゲーム",
    "description": "ブラウザ完結で遊べる本格 10 ピンボウリング（Bowling Game）。メープルウッドのレーン・オイル光沢・ターゲット矢印・ガター・赤ライン入り 10 ピンを高精細 Canvas で描画。サブステップ固定物理エンジンでカーブ回転（フック）・ガター判定・ピン連鎖倒し・スプリット判定・公式 10 フレーム採点（ストライク／スペア／10F ボーナス投球）を再現。マウス／タッチ照準＆引き打ち、キーボード微調整、カーブ軌道プレビュー、合成効果音切替、ページ内ベストスコア、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "darts-game": {
    "name": "ダーツゲーム",
    "description": "ブラウザ完結で遊べる本格 501 ダーツゲーム（Darts Game）。標準 20 分割ボード・インブル（50点）／アウターブル（25点）・ダブル／トリプルリング（T20=60）を高精細 Canvas で描画。ソロ 501／AI 対戦、ストレートアウト／ダブルアウト、イージー／ノーマル／プロ難易度、ブレ切替、長押しパワーゲージとばらつき予測、バースト判定、170 以下のおすすめ上がり表示、ラウンド履歴、ページ内成績、合成効果音切替、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "air-hockey": {
    "name": "エアホッケーゲーム",
    "description": "ブラウザ完結で遊べる定番エアホッケー（Air Hockey / テーブルホッケー）。高精細 Canvas でエアホッケー台・センターライン・ゴールポストを描画し、サブステップ固定刻み物理エンジンで低摩擦滑走、丸角壁・ポストの跳ね返り、マレット速度の衝撃伝達、ゴール判定・キックオフリセット、5/7/11点先取ルールを実装。かんたん／ふつう／プロ AI 対戦、マウス／タッチドラッグ・キーボード（矢印/WASD）操作、一時停止・やり直し、合成効果音切替、ページ内戦績、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "table-tennis": {
    "name": "卓球ゲーム",
    "description": "ブラウザ完結で遊べる本格卓球ゲーム（Table Tennis / ピンポン）。高精細 3D 透視 Canvas で標準比率の卓球台・半透明ネットと支柱・高さに応じたボールの影と回転トレイル・赤黒ラケットを描画し、固定刻み物理エンジンで放物線軌道、フラット／トップスピン／カット回転とサイドスピン、サーブのツーバウンドおよびネットイン（レットやり直し）判定、アウト／ツーバウンド規則、標準 11 点制（7/21 点切替可）・デュース 2 点差勝負を実装。かんたん／ふつう／プロ AI 対戦、マウス／タッチ／キーボード操作、合成効果音切替、ページ内戦績、日英中 3 言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "basketball-shooting": {
    "name": "バスケットボール・シュート",
    "description": "ブラウザ完結で遊べるバスケットボール・シュートゲーム（Basketball Shooting）。高精細 Canvas で室内木製コート・ガラスバックボードとターゲット枠・前後2層リングと揺れるネット・回転ボール・放物線ガイドを描画。サブステップ固定刻み物理エンジンで重力・バックボード／リング跳ね返り・上からのリング通過判定（スウィッシュ／バンク／通常イン）・2点／3点スポット切替・スウィッシュ+1点・連続成功最大×3倍スコアを実装。クラシック60秒／ブリッツ30秒／3ポイント60秒の3モード、ガイド切替、マウス／タッチ引っ張り操作＆キーボード対応、合成効果音切替、ページ内ベスト記録、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "archery-game": {
    "name": "アーチェリーゲーム",
    "description": "ブラウザ完結で遊べる本格アーチェリーゲーム（Archery Game / 弓矢ゲーム）。高精細 Canvas で屋外射場・10リング同心標的とXリング・風速に揺れる吹き流し・しなるリカーブボウのドロー演出・刺さった矢マーカー・側面弾道ミニ図を描画。固定刻み物理エンジンで重力落下・一射ごとの横風ドリフト・呼吸ブレ・S〜Dランク採点を実装。短距離30m（6本）／標準50m（10本）／遠距離70m（12本）の3モード、横風／ブレ／着弾ガイド切替、マウス／タッチ照準＆キーボード微調整、合成効果音切替、ページ内ベスト記録、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "flying-bird-game": {
    "name": "空を飛ぶ鳥ゲーム",
    "description": "ブラウザ完結で遊べる空を飛ぶ鳥ゲーム（Flying Bird Game / 鳥ゲーム）。高精細 Canvas で青空と流れる雲・丘陵・立体パイプ・羽ばたく鳥を描画。純関数の固定刻み物理エンジンで重力・羽ばたき推力・パイプすき間生成・円とパイプ／地面／天井の衝突判定・スコア＆銅／銀／金／プラチナメダルを実装。イージー／スタンダード／ハードの3難易度、クリック／タップ／Space操作、P一時停止、Rリスタート、合成効果音切替、ページ内メモリ記録、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "word-guess-game": {
    "name": "単語当てゲーム（5文字）",
    "description": "ブラウザ完結で遊べる5文字の英単語当てゲーム（Word Guess Game）。6回以内に正解の単語を推理します。内蔵辞書による正解候補・入力語チェック、重複文字の厳密な2パス判定（緑・黄・灰）、5×6のフリップアニメーション、色付き画面キーボード、物理キーボード対応、無効単語のシェイク通知、毎日変わる「今日の一語」とランダムモード、ハードモード＆高コントラスト配色切替、結果絵文字グリッドのコピー、ページ内メモリ戦績＆手数分布、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "penalty-kick-game": {
    "name": "PKゲーム（サッカー）",
    "description": "ブラウザ完結で遊べる本格サッカーPK戦ゲーム（Penalty Kick Game / Penalty Shootout）。高精細 Canvas でナイトゲームのスタジアム・波打つゴールネット・ダイビングするGK・回転＆軌跡付きボールを描画。純関数の固定刻み物理エンジン＆注入可能な乱数で3難易度のGK AI、ゴール／セーブ／ポスト／枠外判定、公式5人制PKルール（早期決着・サドンデス対応）、フルPK戦（蹴る＆守る）とキッカー専念モード、ドラッグ照準＆長押しパワー調整、キーボード操作、合成効果音切替、ページ内メモリ戦績、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "fishing-game": {
    "name": "釣りゲーム",
    "description": "ブラウザ完結で遊べる本格フィッシングゲーム（Fishing Game / 釣りゲーム）。高精細 Canvas で揺れる湖面・水中の光筋・水草と8種5レア度の魚群・しなる釣り竿を描画。純関数の固定刻みステートマシン＆注入可能な乱数で蓄力キャストの飛距離判定、魚の回遊・アタリ確率、早アワセ／見逃し判定、テンションゲージによる巻き取り駆け引き（糸切れ防止）、60/90/120秒モードと3難易度スコア計算、釣果リスト＆魚図鑑、マウス／タッチ長押し＆Space操作、合成効果音切替、ページ内メモリ戦績、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "racing-game": {
    "name": "レースゲーム",
    "description": "ブラウザ完結で遊べる疑似3Dハイウェイ・カーレースゲーム（Racing Game / レースゲーム）。高精細 Canvas で立体カーブ道路・変化する空テーマ・沿道の木々や街灯・4種類の一般車両（セダン/SUV/スポーツ/トラック）・スピードメーターを描画。純関数の固定刻みステートマシン＆注入可能な乱数で加減速とステアリング・カーブ遠心力・ニトロ加速・詰み防止3車線トラフィック生成・衝突とシールド判定・追い越し＆ニアミス連続コンボ（最大10×）・難易度上昇を実装。クラシック／サバイバル／タイムアタック90秒の3モードと3難易度、矢印/WASD＆マルチタッチ操作、一時停止/リスタート、合成効果音切替、ページ内メモリ戦績、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "virtual-piano": {
    "name": "バーチャルピアノ",
    "description": "ブラウザでそのまま弾ける無料オンラインピアノ（Virtual Piano / バーチャルピアノ）。25鍵（2オクターブ）／37鍵（3オクターブ）切替＆オクターブ移動に対応し、Web Audio API で5種類の音色（グランドピアノ／エレピ／オルガン／オルゴール／ソフトシンセ）をリアルタイム合成。マルチタッチ・マウスドラッグ・PCキーボード演奏（Z–M 低音域 / Q–I 高音域）、サステインペダル（Space長押し可）、ページ内メモリ録音＆倍速再生、4曲のパブリックドメイン内蔵曲（きらきら星／よろこびの歌／フレール・ジャック／ハ長調スケール）、練習メトロノーム、音名／キー／階名ラベル切替、日英中3言語 UI に対応。通信・送信・localStorage 保存なし。"
  },
  "trivia-quiz-game": {
    "name": "雑学クイズゲーム",
    "description": "ブラウザ完結で遊べる知識・雑学クイズゲーム（Trivia Quiz Game / 雑学クイズ）。4カテゴリ（歴史・地理・科学・生活の知恵）各20問・計80問のオリジナル問題（解説付き）を内蔵。問題数（5/10/15/20）・制限時間（10/15/20/30秒）・重複なしランダム出題＆選択肢シャッフル・カウントダウンリング・固定刻みタイマーステートマシン・基本点＋速度＋連続正解ボーナス・50/50＆スキップライフライン・即時正誤解説・S〜Dランク評価・カテゴリ別正答率＆振り返り・キーボード操作（1–4/A–D/F/S/Enter）・日中英3言語UIに対応（問題文・解説は現在中国語簡体字のみ）。通信・送信・localStorage 保存なし。"
  },
  "jigsaw-puzzle-game": {
    "name": "ジグソーパズル",
    "description": "ブラウザでそのまま遊べる無料オンラインジグソーパズル（Jigsaw Puzzle Game / ジグソーパズル）。プログラム描画による5種類のオリジナル絵柄（夕暮れの雪山／星空の灯台／ジオメトリック／秋の紅葉谷／サンゴの入江）、4段階の難易度（初級3×3・9ピース／中級4×4・16ピース／上級5×5・25ピース／達人6×6・36ピース）、厳密に噛み合う凹凸タブと完全撹乱シャッフル、高精細Canvasのマウス・タッチドラッグ吸着、吸着ハイライト、半透明ガイド＋横見本カード切替、ヒント1枚＆トレイ再シャッフル、タイマー・手数・星評価＆スコア内訳、合成効果音切替、ページ内メモリ記録、日中英3言語UIに対応。通信・送信・localStorage 保存なし。"
  },
  "virtual-guitar": {
    "name": "バーチャルギター",
    "description": "ブラウザでそのまま弾ける無料オンラインギター（Virtual Guitar / バーチャルギター）。標準6弦チューニング（E2–A2–D3–G3–B3–E4）の指板（12/15フレット切替・カポ0〜7・音名/階名/フレット表示）を搭載し、Web Audio API の Karplus-Strong 物理モデルで4種類の音色（アコースティック／クラシックナイロン／クリーンエレキ／ウォームジャズ）をリアルタイム合成。16種類の基本コード＆コード図（C/G/D/A/E/F/Am/Dm/Em/Fmaj7/G7/D7/E7/A7/C7/B7）、自由押弦、ドラッグストロークパッド、ダウン/アップ/アルペジオ、キーボード演奏（1–6 弦・Q–Y/A–L コード・Space ストローク）、音量/ミュート/消音、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "online-tuner": {
    "name": "オンラインチューナー",
    "description": "ブラウザで使える無料の楽器チューナー（Online Tuner / オンラインチューナー）。自己相関法によるリアルタイムマイク音高検出に対応（音声はブラウザメモリ上のみで解析され、外部送信・録音・保存なし）。半円ゲージ針、周波数・セント偏差表示、直近の偏差グラフ、8種類のプリセット（クロマチック／ギター標準・Drop D・半音下げ／ウクレレ／バイオリン／4弦ベース／チェロ）、A4 基準ピッチ調整（415〜466 Hz）、許容誤差切替（±2/±5/±10¢）、弦ロック、Web Audio 合成基準音・持続音再生、マイク非対応・拒否時の3言語フォールバック案内に対応。日英中3言語UI・localStorage 保存なし。"
  },
  "speech-to-text": {
    "name": "音声文字起こし",
    "description": "ブラウザ内蔵の音声認識 API を使ったリアルタイム音声入力・文字起こしツール（認識処理はブラウザの音声認識サービスによって行われ、完全なローカル処理ではありません。当ツールによる独自通信なし）。中国語（簡体字/繁体字）・英語（米国/英国）・日本語、連続認識、確定前テキストのリアルタイム表示、確定区間の重複統合・句読点＆段落整形、語数/文字数/時間統計、タイムライン編集・削除、TXT/SRT 字幕のコピー＆保存に対応。非対応ブラウザ向けの3言語案内、日英中3言語UI・localStorage 保存なし。"
  },
  "drum-machine": {
    "name": "オンラインドラムマシン",
    "description": "Web Audio API によるリアルタイム合成のブラウザドラムマシン＆16ステップ・シーケンサー。8トラック（キック／スネア／クラップ／クローズHH／オープンHH／リムショット／ロータム／ハイタム）、6種類のプリセットパターン、ドリフトなしアンカー方式スケジューリング（40〜240 BPM）、0〜100%スイング調整、アクセント入力＆Shift／右クリックによる3段階ベロシティ切替、トラック別音量／ミュート／ソロ、キー1〜8のリアルタイムドラムパッド、日英中3言語UIに対応。外部音声・通信・保存なし（localStorage 不使用）。"
  },
  "virtual-xylophone": {
    "name": "バーチャル木琴",
    "description": "Web Audio API によるリアルタイム合成のレインボー木琴シミュレーター（オンライン木琴）。4種類の音板レイアウト（8/15鍵自然音・13/25鍵半音付き）、4種類の音色（ローズウッド木琴／マリンバ／鉄琴／レインボートイ）、音名・階名・数字譜・キー表示切替、マウス＆タッチのグリッサンド奏法、キーボード演奏、音量・ミュート、5曲のパブリックドメイン曲（きらきら星／フレール・ジャック／よろこびの歌／ロンドン橋／ハ長調音階）の速度変更・ループ試聴とガイド演奏に対応。外部音声・通信・保存なし（localStorage 不使用）。"
  },
  "virtual-ukulele": {
    "name": "バーチャルウクレレ",
    "description": "ブラウザでそのまま弾ける無料オンラインウクレレ（Virtual Ukulele / オンラインウクレレ）。4弦指板は標準 High G チューニング（G4–C4–E4–A4）と Low G 切替、12/15フレット切替、カポ（0〜7）、音名・階名・フレット表示に対応。Web Audio API の Karplus-Strong 物理モデルで4種類のナイロン弦音色（ソプラノ／コンサート／テナー／メロウナイロン）をリアルタイム合成。17種類の基本コード＆コード図（C/G/F/D/A/E/Bb/Am/Dm/Em/Bm/C7/G7/A7/D7/E7/Fmaj7）、自由押弦、ドラッグストロークパッド、ダウン/アップ/アルペジオ、キーボード演奏（1–4弦・Q–U/A–Lコード・Spaceストローク）、音量/ミュート/消音、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "chord-finder": {
    "name": "コード検索（コード表）",
    "description": "ブラウザで使える無料のコード検索・逆引きツール（Chord Finder / Chord Chart）。12ルート音×23種類の定番コード（トライアド／sus／dim／aug／パワーコード／7th／6th／add9／9th／6/9）と転回形・オンコードに対応。度数構成、半音間隔、周波数、3オクターブのピアノ鍵盤ハイライト、ギター＆ウクレレの定番コード図（SVG バレー・指番号表示）を確認できます。選択音からのコード逆引き、Web Audio リアルタイム試聴（和音・アルペジオ・フォーム再生、ソフトピアノ／プラック弦／ウォームパッド）、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "chord-identifier": {
    "name": "コード判定（コード逆引き）",
    "description": "ブラウザで使える無料のコード判定・コード名逆引きツール（Chord Identifier / Reverse Chord Finder）。3オクターブのインタラクティブピアノ鍵盤または音名入力（シャープ・フラット・オクターブ対応）から、トライアド・sus・dim・aug・パワーコード・6th・7th・add9/11・9th・11th・13th・オルタードなど34種類以上のコード名を即時判定。転回形とオンコード表記（例：E–G–C → C/E）の自動判定、完全一致・基本形優先ソート、5度省略／近似候補表示、2音インターバル表示、臨時記号表記切替、Web Audio リアルタイム試聴（和音・アルペジオ、ソフトピアノ／ウォームプラック／ウォームパッド）に対応。日英中3言語UI、外部音源・通信・localStorage 保存なし。"
  },
  "tap-tempo": {
    "name": "タップテンポ・BPM測定",
    "description": "ブラウザで使える無料のタップテンポ（BPM カウンター）。クリック／タッチ／Space キーのタップでリアルタイムに BPM を測定できます。平均値・中央値の両方式、半速・倍速表示、外れ値自動除外、タイムアウト自動リセット、BPM 履歴グラフと安定度統計、拍子・1小節の長さ＆音符長（ms）早見表、速度標語一覧（Grave〜Prestissimo）、測定 BPM に同期する Web Audio メトロノーム再生（音量／ミュート／微調整）、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "virtual-harmonica": {
    "name": "オンラインハーモニカ",
    "description": "ブラウザでそのまま演奏できる無料の10ホール・リヒター配列ブルースハーモニカ（Virtual Harmonica）。Web Audio API によるリード倍音と息のリアルタイム合成で4音色（クラシックブルース／ウォームフォーク／ブライトトレモロ／メロウオルガン）を再現。12キー移調と 2nd ポジション表示、単音／3穴コード判定、吸いベンド（1–6番穴）＆吹きベンド（7–10番穴）の目標音高計算、音名／階名／数字譜／キー表示切替、長押し・グリッサンドとキーボード演奏（1–0 吹き／Q–P 吸い）、5曲のパブリックドメイン練習曲（メジャースケール／歓喜の歌／きらきら星／おおスザンナ／聖者の行進）のデモ再生・ループ・ガイド練習、10ホール音高＆ベンド早見表、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "virtual-kalimba": {
    "name": "オンライン カリンバ（親指ピアノ）",
    "description": "ブラウザでそのまま演奏できる無料の17音カリンバ／親指ピアノ（Virtual Kalimba）。中央の最低音から左右交互に高くなる定番の金属タイン配列と木製ボディを再現し、Web Audio API で4音色（クラシック・マホガニー／クリスタル・クリア／ウォーム・ウォルナット／オルゴール）をリアルタイム合成します。12キー移調と7種類のスケール（メジャー／ナチュラルマイナー／ドリアン／リディアン／ミクソリディアン／フリジアン／メジャーペンタトニック）、数字譜／音名／階名／キー表示切替、タップ＆ドラッグのグリッサンド演奏、対称キーボード割り当て（1–4／Q–R／T／Y–O／7–0）、5曲のパブリックドメイン練習曲（メジャースケール／きらきら星／歓喜の歌／フレール・ジャック／ジングルベル）のデモ再生・ループ・ガイド練習、17音タイン早見表、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "scale-finder": {
    "name": "スケール検索（音階表）",
    "description": "ブラウザだけで使える無料の音楽スケール検索・逆引きツール（Scale Finder）。12ルート音×19種類のスケール／モード（メジャー／ナチュラル・ハーモニック・メロディックマイナー／ペンタトニック／ブルース／教会旋法／ハンガリアンマイナー／ホールトーン／ディミニッシュ／クロマチック）に対応し、自動異名同音表記、音程公式、度数、固定ド／移動ド階名、周波数、平行調リンク、ダイアトニック三和音／四和音を表示。2オクターブのピアノ鍵盤、複数チューニング対応のギター指板（12／15／17フレット）、構成音からのスケール逆引き（完全一致／包含・ルート指定）、Web Audio による上行／下行／往復／ユニゾン試聴（ソフトピアノ／プラック弦／ウォームパッド）、日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "circle-of-fifths": {
    "name": "五度圏（調号表）",
    "description": "ブラウザだけで使える無料のインタラクティブ五度圏・四度圏ツール（Circle of Fifths）。長調・平行短調の二重リング SVG をクリックして調を切り替え、平行調や隣接する IV／V 和音群をハイライト表示。異名同音調（B／C♭、F♯／G♭、C♯／D♭ など）の切替、ト音・ヘ音譜表の調号表示、シャープ／フラットの順番、同主調・属調・下属調ジャンプ、音階構成音と階名・周波数、ダイアトニック三和音／四和音と機能和声、定番コード進行、2オクターブ鍵盤ハイライト、15調号早見表を搭載。Web Audio によるリアルタイム試聴（ソフトピアノ／プラック弦／ウォームパッド）と日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "interval-trainer": {
    "name": "音程検索と聴音トレーニング",
    "description": "ブラウザだけで使える無料の音程計算・聴音トレーニングツール（Interval Trainer）。2音の選択または3オクターブ鍵盤（C3–C6）のクリックから音程名、半音数、度数、音程の質（完全／長／短／増／減）、単音程・複音程、転回音程（合計9度／12半音）、平均律・純正律周波数比、セント値を即座に表示。完全1度〜完全15度の音程早見表と響きの解説、Web Audio によるリアルタイム試聴（順次／逆順／同時／組み合わせ、3音色対応）、メモリ内完結の聴音クイズ（難易度プリセット、カスタム出題、方向切替、C4固定ルート、スコア・連続正解記録、ショートカット、直近10問履歴）と日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "song-transposer": {
    "name": "ソング移調・コード移調ツール",
    "description": "ブラウザだけで使える無料の歌詞・コード譜移調＆カポ換算ツール（Song Transposer）。歌詞上コード行（歌詞と配置を保持）とインライン角括弧 [C] 形式の両方に対応し、任意の半音（-11〜+11）で一括移調。自動キー判定、目標キー選択、臨時記号表記切替（自動／シャープ／フラット）、♯／♭記号表示、カポタスト（0〜11フレット）実音キー・フォームキー換算表（オープンコード向け判定・ワンクリック適用付き）、コード対応表、コピー機能、Web Audio による元／移調後コード試聴（3音色）を搭載。パブリックドメイン曲のみ収録、日英中3言語UI対応、外部音源・通信・localStorage 保存なし。"
  },
  "ear-training": {
    "name": "聴音トレーニング（イヤートレーニング）",
    "description": "ブラウザだけで使える無料の聴音・音感トレーニングクイズ（Ear Training）。単音の音名当て、2音の音程（上行／下行／同時）、三和音の種類（長・短・減・増）の3モードと初級・中級・上級の3難易度に対応。平均律（A4=415/432/440/442 Hz 切替可）と Web Audio リアルタイム合成ピアノ音色を採用し、スコア・連続正解・最高記録・正答率、メモリ内20件の履歴と再再生、2オクターブのピアノ鍵盤ヘルパー（回答後に正解音をハイライト）、ショートカット（R 再再生／1–9 回答／Enter 次へ）、日英中3言語UIを搭載。外部音源・通信・localStorage 保存なし。"
  },
  "chord-progression-generator": {
    "name": "コード進行ジェネレーター",
    "description": "ブラウザだけで使える無料のコード進行ジェネレーター（Chord Progression Generator）。任意の長調・自然短調と臨時記号表記（自動／シャープ／フラット・♯／♭記号）に対応し、24種類の定番テンプレート（I–V–vi–IV、vi–IV–I–V、王道進行 IV–V–iii–vi、カノン進行、ジャズ ii–V–I、12小節ブルース、ロック進行、ローファイ下降、古典終止など）を収録。三和音／四和音切替、4／8小節ランダム生成、ダイアトニックコード試聴・追加、ローマ数字度数⇄コード名相互変換、ワンクリックコピー機能を搭載。Web Audio リアルタイム合成による単音・連続・ループ再生（3音色・スムーズ連結／密集形・ブロック／アルペジオ・BPM調整・Space ショートカット）と日英中3言語UIに対応。外部音源・通信・localStorage 保存なし。"
  },
  "guitar-fretboard-trainer": {
    "name": "ギター指板音名トレーニング",
    "description": "ブラウザだけで使える無料のギター指板音名トレーニングツール（Guitar Fretboard Trainer）。レギュラーチューニング E2–A2–D3–G3–B3–E4・0〜15フレットの視覚指板（ナット・3/5/7/9/12/15F ポジションマーク付き）を搭載。「位置から音名当て」「音名から位置当て（任意弦／指定弦）」の2モード、フレット範囲・弦フィルター、幹音／全12音切替、シャープ・フラット・併記表記（♯／♭）、Web Audio 合成ギター音再生（A4基準調整・R／Enter ショートカット）、全音名表示の学習切替、連続正解・正答率、メモリ内20件の履歴再生に対応。日英中3言語UI、外部音源・通信・localStorage 保存なし。"
  },
  "gyroscope-test": {
    "name": "ジャイロスコープテスト（傾き・加速度センサー）",
    "description": "DeviceOrientation / DeviceMotion API を用いた無料のオンラインジャイロスコープ・方向センサー確認ツール。alpha（0〜360°）・beta（-180〜180°）・gamma（-90〜90°）の姿勢角、コンパス方位、線形・重力込み加速度、角速度、傾き方向、静止／移動状態をリアルタイム表示し、SVG 水準器・3D 姿勢プレビュー・加速度トレンド波形を搭載。上限付きバッファの平均／ピーク統計、開始・一時停止・リセット・レポートコピーに対応。iOS Safari の requestPermission() ユーザー操作許可に対応し、未対応環境・非 HTTPS・PC センサー非搭載を明確に案内。中英日 3 言語 UI、外部素材・外部送信・localStorage 保存なし。"
  },
  "cpu-benchmark": {
    "name": "CPU ベンチマーク（速度テスト）",
    "description": "5 種類の決定論的 JavaScript 負荷（整数・ビット演算、浮動小数点演算、文字列・正規表現、配列ソート・二分探索、JSON シリアライズ/パース）でシングルスレッド相対性能を測定する無料オンライン CPU ベンチマークツール。チャンク分割の非同期実行と進捗表示、1/3/5 回ラウンド計測、JIT 予熱、対数正規化／線形スループット切替、中央値・最速・最遅・CV% 統計、加重総合スコア、S〜D 参考ランク、メモリ内比較履歴、レポートコピーに対応。負荷や省電力モードに影響されるブラウザ相対推定値（専門ベンチマークではない）であることを明記。中英日 3 言語 UI、外部送信・外部依存・localStorage 保存なし。"
  },
  "gpu-test": {
    "name": "GPU テスト（WebGL・描画負荷）",
    "description": "無料のオンライン GPU・WebGL 機能検出ツール。WebGL 1/2 コンテキスト、ベンダー／レンダラー情報（WEBGL_debug_renderer_info 対応時、非公開時はプライバシー制限を明示）、ソフトウェアレンダラー検出、WebGPU API 検出、最大テクスチャ・レンダーバッファ・異方性フィルタ等の主要上限値、S〜D 参考ランク付き機能チェックリスト、カテゴリ別拡張機能検索をワンクリックで確認。プロシージャルシェーダーによる任意の描画負荷 FPS テスト（軽量/標準/高負荷、進捗バー、停止ボタン、平均/中央値/1% Low FPS、P95 フレーム時間、ジッター、ドロップ率、メモリ内比較履歴）とレポートコピーを搭載。リフレッシュレート上限や省電力モードの影響を受けるブラウザ推定値であることを明記。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "bluetooth-test": {
    "name": "Bluetooth テスト（Web Bluetooth）",
    "description": "無料のオンライン Bluetooth・Web Bluetooth 機能検出ツール。navigator.bluetooth の対応状況、セキュア環境（HTTPS）、getAvailability() によるアダプタ状態を確認できます。ボタン操作で requestDevice を起動し、ユーザーが許可した近くの BLE デバイスの名前・ランダム化 ID・GATT 接続状態・主要 GATT サービス（16/32/128 ビット UUID 正規化と標準 SIG 名分類）・読取専用キャラクタリスティック情報を確認可能。サービス／名前プレフィックス絞り込み、切断・再接続、レポートコピーに対応し、Chromium + HTTPS 必須および iOS/Firefox 非対応を明記。中英日 3 言語 UI、書込・送信・localStorage 保存なし。"
  },
  "usb-test": {
    "name": "USB テスト（WebUSB）",
    "description": "無料のオンライン USB・WebUSB 機能検出ツール。navigator.usb の対応状況とセキュア環境（HTTPS）を確認し、ボタン操作で requestDevice を起動してユーザーが許可した USB デバイスの読取専用記述子（VID/PID、製品名・メーカー名の代替表示、USB・デバイスバージョン、シリアル番号マスク切替、デバイスクラス、構成・インタフェース・エンドポイント一覧と USB-IF 標準クラス名）を表示できます。VID/PID/クラス絞り込み、接続・切断ログ、レポートコピーに対応し、Chromium + HTTPS 必須や OS 保護クラスの制限を明記。完全読取専用、デバイスへのデータ送信・アップロード・localStorage 保存なし、中英日 3 言語 UI。"
  },
  "stylus-test": {
    "name": "スタイラステスト（筆圧・傾き）",
    "description": "Pointer Events を利用した無料オンラインのスタイラス・ペンタブレット筆圧テストツール。ペン入力（pointerType = pen）、筆圧（0–1）、傾き（tiltX/tiltY -90°〜90°）、軸回転（twist 0°〜359°、対応時）をリアルタイム検出し、筆圧に応じた線幅変化（最小/最大幅・リニア/ソフト/ハード曲線）、任意の getCoalescedEvents() 高頻度補間、傾き方向レーダー、筆圧・傾き推移グラフ、入力種別ごとの色分け（ペン/タッチ/マウス）、統計レポートコピーを搭載。筆圧・傾きはハードウェア・ドライバ・ブラウザ依存で、ペンなしでもマウス/指で描画確認できることを明記。中英日 3 言語 UI、localStorage 保存なし・外部送信なし・外部素材なし。"
  },
  "note-frequency-calculator": {
    "name": "音名・周波数計算機",
    "description": "ブラウザだけで使える無料の音高・周波数計算機（Note Frequency Calculator）。十二平均律で音名（オクターブ・♯／♭対応）、MIDI 番号（0〜127）、周波数（Hz）を相互変換し、基準音 A4（415／432／440／442／444 Hz または 220〜880 Hz）を調整可能。最も近い音名、セント偏差メーター、周期（ms）、波長（音速 343 m/s 前提）、可聴域・88鍵ピアノ・MIDI 判定バッジ、オクターブ／88鍵リファレンス表、Web Audio リアルタイム試聴（単発・持続再生）に対応。日英中3言語UI、外部音源・通信・localStorage 保存なし。"
  },
  "virtual-bass": {
    "name": "バーチャルベース（オンラインベース）",
    "description": "ブラウザだけで弾ける無料の4弦エレキベースシミュレーター（標準チューニング E1–A1–D2–G2、Drop D・半音下げ対応）。0〜15フレットの視覚指板（ナット・ポジションマーク付き）、音名+オクターブ／音名／階名／フレット／非表示ラベル、シャープ／フラット切替、Web Audio ローパス＋エンベロープ合成の4音色（フィンガー／ピック／スラップ／シンセベース）を搭載。ポジション↔音名検索ハイライト、A4基準調整（415〜466 Hz）、音量／ミュート／消音、6種類の汎用ベースライン練習（ルート進行／オクターブ奏法／ルート＆5度／ウォーキング／12小節ブルース／ファンク、BPM・ループ再生連動）、キーボード演奏対応。日英中3言語UI、外部音源・通信・localStorage 保存なし。"
  },
  "online-voice-recorder": {
    "name": "オンラインボイスレコーダー（録音機）",
    "description": "ブラウザのマイクと Web Audio API だけで動作する無料のオンライン録音ツール。非圧縮 16-bit PCM WAV 形式でローカル録音し、開始／一時停止／再開／停止、リアルタイム波形と RMS／ピーク dB レベルメーター（過大入力表示）、モノラル・ステレオ切替やエコーキャンセル／ノイズ抑制／自動ゲイン設定、メモリ内録音リストの波形プレビュー・再生・タイムスタンプ付き WAV ダウンロード・個別削除に対応。日英中3言語UI、権限拒否時の案内付き。外部送信・localStorage 保存なし。"
  },
  "microphone-test": {
    "name": "マイクテスト",
    "description": "ブラウザの getUserMedia と Web Audio API で動作する無料のオンラインマイクテスト。リアルタイム波形オシロスコープ、RMS／ピーク／ピークホールド dBFS レベルメーター、無音／正常／過大入力の判定と過大回数カウント、サンプリング周波数・チャンネル・入力レイテンシ・音声処理状態の診断、プライバシー配慮のマスク済みデバイスラベル表示に対応。入力デバイス切替、エコーキャンセル／ノイズ抑制／自動ゲイン設定、最大10秒のメモリ内テスト録音・再生、権限拒否／デバイス未検出／非HTTPS 時の3言語ガイド付き。外部送信・localStorage 保存なし。"
  },
  "webcam-test": {
    "name": "ウェブカメラテスト",
    "description": "ブラウザの getUserMedia で動作する無料のオンラインカメラテスト。実際の解像度・アスペクト比・画素数、実測 FPS／フレーム間隔／ゆらぎ、Rec.709 による5段階の明るさ判定をリアルタイム表示します。マスク済みデバイス名・ID でのカメラ切替、希望解像度プリセット（自動／480p／720p／1080p／4K）、ミラー反転、三分割グリッド表示、ユーザー操作時のみのローカル PNG スナップショット保存に対応。権限拒否／デバイス未検出／使用中／非 HTTPS 時の3言語ガイド付きで、停止または再読込で即座にトラックを解放します。外部送信・localStorage 保存なし。"
  },
  "speaker-test": {
    "name": "スピーカー・ヘッドホンテスト",
    "description": "Web Audio API でテスト音をリアルタイム合成する無料のオンラインスピーカー／ヘッドホンテスト。左・右・ステレオの個別再生と自動シーケンス（L→R→両方）、同相／逆相（右 180° 反転）の位相・極性テスト、等パワー L↔R パンスイープ、20Hz〜20kHz の対数スイープ（開始／終了周波数・時間・方向・ライブ曲線表示）、7帯域チェック再生、14個のプリセット周波数と連続対数スライダーに対応。マスター音量・ミュート・左右バランス・波形切替（サイン波／三角波）・大音量警告・メモリ内チェックリスト、日英中3言語UIおよび非対応ブラウザ案内付き。外部音源・送信・localStorage 保存なし。"
  },
  "gamepad-test": {
    "name": "ゲームパッドテスト",
    "description": "ブラウザの Gamepad API でコントローラー入力をリアルタイム表示する無料のオンラインゲームパッドテスト。接続デバイス情報とマッピング判定、全ボタン状態グリッド（押下ハイライトと確認済みマーク）、デッドゾーン調整対応のデュアルアナログスティック極座標ビジュアライザー（ドリフト確認に便利）、アナログトリガー入力バー、生軸値一覧、複数スロット切替、任意の振動テスト機能を搭載。非対応ブラウザや認識待機時の3言語ガイド付き。外部送信・外部素材・localStorage 保存なし。"
  },
  "dead-pixel-test": {
    "name": "ドット抜けチェック（液晶モニターテスト）",
    "description": "全画面の単色切替で液晶・有機 EL モニターのドット抜け（輝点・黒点）やサブピクセル異常、バックライト漏れ、縦縞バンディングを確認できる無料オンラインツール。基本 6 色・フル 10 色・グレースケール 5 段階のプリセットに対応し、ネイティブ Fullscreen API とページ内全画面オーバーレイの自動フォールバック、クリック／スペース／矢印キー切替、Esc 終了、H キーでのラベル非表示、自動切替、HEX/RGB/WCAG 相対輝度・コントラスト比表示を搭載。非対応ブラウザ向けの 3 言語ガイド付き。外部送信・外部素材・localStorage 保存なし。"
  },
  "refresh-rate-test": {
    "name": "リフレッシュレートテスト（FPS テスト）",
    "description": "requestAnimationFrame を使ってブラウザ上で現在の FPS・平均 FPS・中央値 FPS・フレーム間隔統計（平均／中央値／最小／最大／P95）・ジッター・安定度スコア・フレーム落ち疑い件数をリアルタイム計測する無料オンラインツール。異常フレーム除外とサンプル窓切替（60/120/240/360 フレーム）に対応し、最寄りの標準リフレッシュレート（60/120/144/240Hz など・推定値として明記）を表示。リアルタイムグラフとフル／ハーフレート滑らかさ比較バーを搭載し、タブ切替時は自動一時停止（3 言語通知）。外部送信・外部素材・localStorage 保存なし。"
  },
  "touch-screen-test": {
    "name": "タッチパネルテスト（マルチタッチテスト）",
    "description": "Pointer Events（Touch Events フォールバック対応）を使ってブラウザ上でタッチパネルの反応とマルチタッチ軌跡を確認できる無料オンラインツール。各タッチ点の位置・筆圧・接触半径・軌跡をリアルタイム描画し、現在のタッチ数・最大同時タッチ数・累計タッチ回数をカウント。軌跡の重複除外と上限管理、グリッド線、離上軌跡の保持、座標ラベル、クリアボタン、全画面テスト（Esc 終了）を搭載。マウスドラッグで単一点シミュレーションが可能で、非タッチ端末向けの 3 言語案内付き。外部送信・外部素材・localStorage 保存なし。"
  },
  "spacebar-counter": {
    "name": "スペースキーカウンター",
    "description": "ブラウザ上でスペースキーの押下回数と毎秒スピード（CPS）を計測する無料オンラインツール。タイマーチャレンジ（5/10/30/60 秒）とフリーカウントの 2 モードに対応し、長押しリピート（event.repeat）を自動除外して除外回数・最高 1 秒 CPS・平均／最速間隔・打鍵リズム分布グラフ・結果コピー機能を提供。スマホでもタップしやすい大型 SPACE ボタンと中英日 3 言語 UI を搭載し、外部送信・外部素材・localStorage 保存なし。"
  },
  "double-click-test": {
    "name": "ダブルクリックテスト",
    "description": "ブラウザ上でマウスのダブルクリック故障（チャタリング）とクリック間隔を計測できる無料オンラインツール。左・右・中・全ボタン（ボタン別独立計測）に対応し、直近のクリック間隔一覧と相対バー、最短・平均・最長・直近間隔、疑似ダブルクリック故障回数（しきい値に基づく推定値）を表示。判定しきい値（10〜500 ms のスライダー・数値入力・プリセット）を変更すると既存記録を即座に再計算し、レポートコピーとリセットにも対応。テストエリア内では右クリックメニュー・中ボタン自動スクロール・文字選択を抑止。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "battery-test": {
    "name": "バッテリーテスト",
    "description": "標準の Battery Status API（navigator.getBattery）を使い、ブラウザ上でバッテリー残量・充電状態・満充電／放電までの推定時間・残量レベルをリアルタイムに確認できる無料オンラインツール。状態変化イベントを自動監視してメモリ内のセッションログに記録し、手動更新やレポートコピーにも対応。API 非対応ブラウザでは分かりやすい 3 言語案内を表示。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "aim-trainer": {
    "name": "エイムトレーナー",
    "description": "マウス・タッチ操作対応の無料オンラインエイム練習ツール。エリア内にランダムに出現する丸いターゲットをクリックして命中判定を行い、タイマーモード（30/60 秒）・ターゲット数モード（20/30/50 個）・サイズ 3 段階（小/中/大）に対応。命中数、ミス数、命中率、平均/最速/中央値/最遅の反応時間、秒間命中数、反応時間推移グラフを表示し、結果コピーとリセットが可能。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "mouse-polling-rate-test": {
    "name": "マウスポーリングレートテスト",
    "description": "ブラウザ上でマウス・スタイラス・タッチ操作のポーリングレート（Hz）を計測できる無料オンラインツール。大きなテストエリア内でポインターを動かすと、現在のレート（平滑／直近）・平均・中央値・ピーク Hz、イベント総数、間隔／レート推移グラフをリアルタイム表示。間隔分布、P95 遅延、ジッター（標準偏差）、安定性スコア、標準帯域（125/250/500/1000/2000/4000/8000 Hz）の推定判定（ブラウザのイベント統合による推定値であることを明記）に対応。getCoalescedEvents() 切替、開始／一時停止、リセット、レポートコピー搭載。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "scroll-wheel-test": {
    "name": "スクロールホイールテスト",
    "description": "ブラウザ上でマウスホイールのスクロール方向とホイール飛びを検査できる無料オンラインツール。ページスクロールを固定したテストエリア内でホイールを回すと、上下左右の方向判定、deltaMode（ピクセル／行／ページ）のピクセル換算、上／下／左／右の回数、累計推定ノッチ数（delta 値ベースの推定であることを明記）、直近イベント推移グラフ・明細表、逆方向ジャンプ疑い（エンコーダー飛びの可能性）の検知結果をリアルタイム表示。逆方向判定幅（50〜500 ms）と 1 ノッチ換算ピクセル数を即時再計算可能で、レポートコピーとリセットにも対応。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "keyboard-ghosting-test": {
    "name": "キーボードゴースティングテスト（NKRO）",
    "description": "ブラウザ上でキーボードのゴースティング（干渉）と N キーロールオーバー（NKRO）を確認できる無料オンラインツール。keydown/keyup イベントをリアルタイムに検知して ANSI 104 キー配列に押下中／テスト済みキーを色分け表示し、現在の同時押し数、最大同時押し数と組み合わせ、テスト済みキー一覧とカバー率、リピート／無効イベントの除外数を集計。ゲーム定番や左右 Shift 干渉チェックの推奨組み合わせ、フォーカス喪失時の自動解除、レポートコピーとリセットを搭載し、OS／ブラウザのショートカットが一部キーを横取りする場合の注意も明記。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "mouse-dpi-test": {
    "name": "マウス DPI テスト",
    "description": "ブラウザ上でマウスの実際の DPI を推定計測できる無料オンラインツール。既知の物理移動距離（cm/inch プリセットまたはカスタム）を指定し、ドラッグ計測または始点・終点クリック方式で定規に沿って動かすと、ピクセル移動量（直線／水平／総経路）と推定 DPI（ピクセル ÷ インチ）をリアルタイム表示。複数回の計測履歴、平均／中央値／最小・最大／標準偏差／変動係数、近い定番 DPI の推定、個別削除とレポートコピーに対応し、OS のマウス加速オフの注意と推定値である旨を明記。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "monitor-test": {
    "name": "モニターテスト（ディスプレイテスト）",
    "description": "CSS/HTML でリアルタイム生成する無料のオンラインモニター総合テストツール。黒・白・赤・緑・青の単色（光漏れ・輝度ムラ確認）、グレー／赤／緑／青／RGB スペクトルの滑らかなグラデーション（バンディング確認）、暗部・明部コントラスト段階（黒つぶれ・白飛び確認）、8/16/32 段階グレースケール、垂直・水平細線／微細チェッカーボード／幾何学グリッドの鮮鋭度パターンを収録。各パターンで確認ポイントを明示し、Fullscreen API とページ内オーバーレイ自動フォールバック、クリック／左右キー／スペース切替、Esc 終了、H キー案内非表示に対応。中英日 3 言語 UI、外部画像・外部送信・localStorage 保存なし。"
  },
  "fps-test": {
    "name": "FPSテスト（フレームレートテスト）",
    "description": "requestAnimationFrame でブラウザの実際の描画 FPS（瞬間値・移動平均・全体平均・1% Low）、フレーム時間統計（平均・中央値・P95・最大・ジッター標準偏差）、ドロップフレーム数・割合をリアルタイム計測する無料オンラインツール。フレーム時間推移グラフと分布ヒストグラムに加え、なし／軽／中／重の 4 段階 Canvas アニメーション負荷とメモリ内スナップショット比較表、閾値・移動平均窓・バッファ上限調整、開始／一時停止／リセット、レポートコピーに対応。モニターのリフレッシュレート上限の影響を受ける旨を明記。中英日 3 言語 UI、外部送信・外部素材・localStorage 保存なし。"
  },
  "printer-test": {
    "name": "プリンターテストページ（印刷テスト）",
    "description": "ブラウザ内で生成する無料のベクター印刷テストページツール。CMYK/RGB/50%グレーのベタ色ブロック、段数切替可能なグレースケール階段（8/11/16段）、100%〜10%濃度カラーバー、0.25pt〜4pt細線サンプルと文字鮮鋭度テスト、mm/inchキャリブレーション余白定規と安全枠を収録。A4/Letter/A5/Legal/B5/A3用紙・縦横切替・余白と倍率のはみ出し推定・パターン選択印刷（@media printでテスト領域のみ出力）に対応。結果はプリンターやドライバー設定に依存するため普通紙での試し刷りを案内。中英日3言語UI、外部素材・外部送信・localStorage保存なし。"
  },
  "vibration-test": {
    "name": "バイブレーションテスト（スマホ振動テスト）",
    "description": "標準 Vibration API（navigator.vibrate）を使った無料のオンラインスマホ振動・モーター確認ツール。短振動・長振動・2回振動・鼓動・3連パルス・SOS・段階パルスとカスタムミリ秒シーケンス入力（不正値除外・区間クランプ・合計時間上限チェック付き）、リアルタイム同期タイムラインとパルス数／稼働率統計、ループ再生・ワンクリック停止に対応。環境互換性を自動判定しデスクトップおよび iOS WebKit 制限を明示。テスト回数・履歴はメモリ内のみ（localStorage 保存・外部送信・外部素材なし）。中英日 3 言語 UI。"
  },
  "virtual-violin": {
    "name": "バーチャルバイオリン（オンラインバイオリン）",
    "description": "ブラウザだけで弾ける無料の4弦オンラインバイオリンシミュレーター（標準チューニング G3–D4–A4–E5）。0〜12半音の視覚指板（第1ポジション目安・オクターブ線付き）をクリックまたは長押しして持続音を演奏可能。Web Audio API リアルタイム合成（ノコギリ波＋ローパスフィルタ＋胴鳴り共鳴＋遅い立ち上がり包絡、ウォーム弓奏／ブライト独奏／ピッツィカートの3音色＋ビブラート ON/OFF）を搭載。A4基準調整（440/442 Hz プリセット・415〜466 Hz）、音量／ミュート／消音、ラベル切替（音名+オクターブ／音名／階名／指番号／非表示）、シャープ／フラット切替、ポジション↔音名検索ハイライト、4つのパブリックドメイン練習曲再生（きらきら星／歓喜の歌／メリーさんの羊／フレール・ジャック）、キーボード演奏対応。日英中3言語UI、外部音源・通信・localStorage 保存なし。"
  },
  "age-calculator": {
    "name": "年齢計算機",
    "description": "生年月日から満年齢（歳・ヶ月・日）、総日数・総週数・総月数、次の誕生日カウントダウン、生まれた曜日、干支・星座をリアルタイム計算"
  },
  "savings-goal-calculator": {
    "name": "貯蓄目標計算機",
    "description": "目標金額・積立期間・想定年利・現在の貯蓄額から毎月必要な積立額、総元金、運用益、年別積立プランをリアルタイム試算"
  },
  "monthly-budget-planner": {
    "name": "家庭月間予算プランナー",
    "description": "手取り月収と 50/30/20・60/20/20 またはカスタム比率から住居・食費・交通・貯蓄などの推奨予算を算出し、実際支出との差額・超過ハイライト・ドーナツチャート・貯蓄率評価・年間貯蓄予測を表示"
  },
  "tip-calculator": {
    "name": "チップ計算機",
    "description": "会計金額・チップ割合・割り勘人数からチップ金額、合計金額、1人あたり負担額をリアルタイム計算。サービス満足度プリセットと四捨五入にも対応"
  },
  "salary-calculator": {
    "name": "給与手取り計算機",
    "description": "税引前月収・社保公積金負担率・特別付加控除・基礎控除から中国7段階累進所得税、手取り給与、給与明細、年収換算をリアルタイム試算"
  },
  "overtime-pay-calculator": {
    "name": "残業代計算機",
    "description": "中国《労働法》の参考基準に基づき月給（÷21.75÷8）または時給から平日（1.5倍）・休日（2倍・代休相殺対応）・法定祝日（3倍）の残業代内訳、残業代合計、今月の総支給額をリアルタイム算出"
  },
  "annual-leave-calculator": {
    "name": "年次有給休暇計算機",
    "description": "中国《職工帯薪年休假条例》に基づき、通算・現職勤続年数、在籍月数、取得済み日数、月給/日給から、今年の按分付与日数・残日数・300%未消化補償額をリアルタイム算出（3種のサンプル付き）"
  },
  "income-tax-calculator": {
    "name": "個人所得税計算機",
    "description": "税引前・税引後月収の切替、五険一金と6項目の特別付加控除に対応し、現行7段階累進税率による月次累計源泉徴収と年度精算の税額、段階別内訳、年間12ヶ月明細をリアルタイム算出"
  },
  "labor-remuneration-tax-calculator": {
    "name": "労務報酬所得税計算機",
    "description": "中国個人所得税法の労務報酬源泉徴収ルール（4,000元以下は800元控除、4,000元超は20%控除、20%/30%/40%の3段階割増税率）に基づき、経費控除額・課税所得額・源泉徴収税額・手取り額・実質税率をリアルタイム算出"
  },
  "year-end-bonus-calculator": {
    "name": "賞与（年終奨）税額計算機",
    "description": "中国個人所得税の単独課税（賞与÷12）と総合所得合算の2方式を並列比較し、所得税額・手取り額・実質税率・節税額・逆転区間注意をリアルタイム試算"
  },
  "year-end-bonus-tax-comparison": {
    "name": "賞与課税方式比較計算機",
    "description": "年間総合課税所得（または年収・控除額）と賞与額を入力し、単独課税と総合所得合算の税額・差額・有利な方式・節税額を比較。税率跳ね上がり境界の注意喚起と主要金額別比較表付き"
  },
  "pomodoro-timer": {
    "name": "ポモドーロタイマー",
    "description": "作業・小休憩・長い休憩を自動循環する集中タイマー。時間とサイクル数のカスタマイズ、Web Audio 通知音、円形プログレス、本日の完了統計に対応"
  },
  "due-date-calculator": {
    "name": "出産予定日計算機",
    "description": "最終月経開始日と平均月経周期から 280 日ルールで出産予定日、妊娠週数、初期・中期・後期の区分、主な妊婦健診スケジュールをリアルタイム算出"
  },
  "pregnancy-weight-gain-calculator": {
    "name": "妊娠期体重増加計算機",
    "description": "妊娠前の身長・体重と現在の妊娠週数（1〜42週）、任意で現在の体重を入力し（cm/in・kg/lb切替可）、IOM 単胎ガイドラインに基づき全期間・現週数の推奨体重増加範囲、週間増加ペース、過不足判定と推移カーブを表示（双胎・多胎は基準が異なります。参考目安のため必ず医師の指示に従ってください）"
  },
  "fuel-calculator": {
    "name": "燃費計算機",
    "description": "給油記録・走行予算の2モードに対応。100km燃費・1kmあたり燃料代・消費量・合計燃料代をリアルタイム算出し、燃料単価・車種プリセットと排気量別燃費評価を提供"
  },
  "ovulation-calculator": {
    "name": "排卵日計算機",
    "description": "最終月経開始日と平均月経周期から推定排卵日、妊娠しやすい時期、次回月経予定日、現在の周期フェーズ、今後3周期の予測表をリアルタイム算出"
  },
  "menstrual-cycle-calculator": {
    "name": "月経周期・排卵日カレンダー計算機",
    "description": "前回月経開始日・平均周期（21〜35日）・経期日数（2〜8日）から今後6周期の月経開始/終了日、排卵日、妊娠しやすい時期を月別カレンダーと一覧表で算出し今日を強調表示"
  },
  "sleep-cycle-calculator": {
    "name": "睡眠サイクル計算機",
    "description": "90分睡眠サイクルと入眠までの時間をもとに、目標起床時刻からの就寝時刻逆算および現在時刻からの起床時刻算出に対応。推奨5〜6サイクルも明示"
  },
  "sleep-debt-calculator": {
    "name": "睡眠負債計算機",
    "description": "過去7日または14日間の睡眠時間（日別入力・平日/週末一括入力対応）から累積睡眠負債、平均睡眠時間、目標達成率、毎晩+30分/+60分で返済する目安日数を算出（参考用）"
  },
  "caffeine-calculator": {
    "name": "カフェイン摂取・代謝計算機",
    "description": "コーヒー・紅茶・緑茶・コーラ・エナジードリンクの摂取量と時刻から、約5時間の半減期で体内の推定残存量と50mg未満になる目安時刻を算出し、成人上限目安400mgとの比較や減衰カーブを表示"
  },
  "bmi-calculator": {
    "name": "BMI 計算機（体格指数）",
    "description": "メートル法（kg/cm）・ヤードポンド法（lb/in）両対応で BMI を算出し、WHO・中国基準の二重判定ゲージ、適正体重範囲（BMI 18.5〜24）、目標との差を表示"
  },
  "body-fat-calculator": {
    "name": "体脂肪率計算機",
    "description": "米海軍式（US Navy）により身長・体重・首回り・ウエスト・ヒップ（女性）から体脂肪率を算出。ACE 性別区分、除脂肪体重（LBM）、BMI 比較、健康アドバイスに対応（メートル法/ヤード・ポンド法切替可）"
  },
  "waist-hip-ratio-calculator": {
    "name": "ウエストヒップ比・ウエスト身長比計算機",
    "description": "性別・ウエスト・ヒップ・任意の身長（cm/in 対応）からウエストヒップ比（WHR）とウエスト身長比（WHtR）を算出し、WHO 基準に基づくリスク区分・基準値との差・測定方法ガイドを表示"
  },
  "bmr-calculator": {
    "name": "基礎代謝量 (BMR) 計算機",
    "description": "メートル法（cm/kg）・ヤードポンド法（in/lb）両対応。Mifflin-St Jeor 式と改訂 Harris-Benedict 式で基礎代謝量（BMR）、5段階の活動レベル別 TDEE、減量（−15%）・維持・増量（+10%）カロリー目安を算出"
  },
  "tdee-calculator": {
    "name": "TDEE 消費カロリー計算機（1日の総消費エネルギー）",
    "description": "Mifflin-St Jeor 式と5段階の活動係数（座位〜アスリート）から BMR と TDEE を算出（メートル法/ヤード・ポンド法対応）。維持・緩やかな減量（−500 kcal）・緩やかな増量（+300 kcal）の目安カロリーと週間体重変化試算を表示"
  },
  "daily-calorie-calculator": {
    "name": "1日の必要カロリー計算機",
    "description": "Mifflin-St Jeor 式で基礎代謝量（BMR）と活動レベル別の総消費カロリー（TDEE）を算出し、減量・維持・増量の目標カロリーと三大栄養素（50/25/25）のグラム数を可視化"
  },
  "macro-calculator": {
    "name": "マクロ栄養素（PFCバランス）計算機",
    "description": "1日の目標カロリーと目的（減量・維持・増量）から、バランス（30/40/30）・高タンパク（40/30/30）・低糖質（35/20/45）・ケト（20/5/75）またはカスタム比率でタンパク質・炭水化物・脂質の必要グラム数と体重1kgあたり摂取量を算出"
  },
  "exercise-calorie-calculator": {
    "name": "運動消費カロリー計算機",
    "description": "MET 参考値を用いて12種類の一般的な運動の消費カロリーを試算。複数種目の合算、ご飯換算（目安）、種目別割合バーチャートに対応"
  },
  "weight-loss-plan-calculator": {
    "name": "減量計画計算機",
    "description": "Mifflin-St Jeor 式と体脂肪 7,700 kcal/kg 換算に基づき、目標達成予定日・推奨1日摂取カロリー（安全下限保護付き）・週間体重推移グラフを試算"
  },
  "credit-card-installment": {
    "name": "クレジットカード分割払い計算機",
    "description": "分割金額・分割回数・1回あたり手数料率から毎月の支払額、手数料合計、総支払額、IRR ベースの実質年率（推定）と一括払いとのコスト差を試算"
  },
  "travel-budget-calculator": {
    "name": "旅行予算計算機",
    "description": "旅行日数と人数に応じて交通費・宿泊費・食事代・入場券・買い物を内訳計算し、エコノミー/スタンダード/ラグジュアリーの3プランプリセット、構成比バー、予算オーバー警告を表示"
  },
  "deposit-interest-calculator": {
    "name": "預金利息計算機",
    "description": "預入元金・期間（3ヶ月〜5年）・年利率から総利息、満期元利合計、月平均利息をリアルタイム試算。普通/定期参考金利プリセット、単利・年複利比較、毎月積立（零存整取）モードに対応"
  },
  "currency-converter": {
    "name": "通貨換算ツール",
    "description": "人民元（CNY）基準の14主要通貨静的参考レートを内蔵し、オフラインで双方向換算。ワンクリック入替、カスタムレート上書き、定額ボタン、換算式表示に対応"
  },
  "electricity-bill-calculator": {
    "name": "電気代計算機",
    "description": "3段階従量電灯料金と時間帯別（ピーク・オフピーク）料金をリアルタイム計算。単価編集、段階料金と時間帯別料金の損得比較、先月との増減比較に対応"
  },
  "water-bill-calculator": {
    "name": "水道代計算機",
    "description": "3段階水道料金と平均単価をリアルタイム試算。単価カスタマイズ、世帯人数による1人あたり水量・水道代算出、先月との増減比較に対応"
  },
  "gas-bill-calculator": {
    "name": "ガス代計算機",
    "description": "3段階ガス料金と平均単価をリアルタイム試算。単価カスタマイズ、世帯人数による1人あたり使用量・ガス代算出、先月との増減比較に対応"
  },
  "rent-split-calculator": {
    "name": "家賃按分計算機",
    "description": "月額家賃と共用費（水道・光熱・ネット等）を 2〜6 室の面積と入居人数から面積按分・人数按分で並列比較し、部屋別負担額・㎡単価・1人あたり金額・差額を算出"
  },
  "house-purchase-tax-calculator": {
    "name": "住宅購入税費計算機",
    "description": "物件価格・面積・住宅区分・初回購入・保有年数・取得原価から契税・増値税・個人所得税（満五唯一免税、全額1%と差額20%の並列比較）と税引後総コストを試算"
  },
  "rent-vs-buy-calculator": {
    "name": "賃貸 vs 購入コスト比較計算機",
    "description": "同一保有期間における賃貸と住宅購入の累計純コスト（頭金の預金機会費用・契税・ローン利息・維持費・上昇率仮定を含む）を比較し、損益分岐年数と累計コスト推移チャートを算出"
  },
  "rental-yield-calculator": {
    "name": "家賃利回り計算機",
    "description": "物件価格（諸費用・内装込み）・月額家賃・管理費・修繕費・空室損失・任意ローン返済額・家賃/物件価格上昇率から表面/実質利回り、年間純家賃収入、月平均純CF、単純回収年数、10年総リターンと家賃水準別比較を試算"
  },
  "pension-calculator": {
    "name": "年金試算計算機",
    "description": "現在年齢・退職予定年齢・平均月収・地域社会平均賃金・納付年数・個人口座残高・納付区分から基礎年金と個人口座年金の月額/年額、所得代替率、5年前倒し/繰下げ比較を試算"
  },
  "social-insurance-calculator": {
    "name": "社会保険料計算機",
    "description": "月収と地域平均賃金から60%–300%の上下限で納付基数を自動判定（手動指定も可）し、五険（養老・医療・失業・労災・出産）の個人/会社負担明細、控除後給与、対給与比率を試算"
  },
  "retirement-age-calculator": {
    "name": "退職年齢計算機",
    "description": "生年月と性別区分（男性職員・女性幹部・女性労働者）から段階的定年延長の参考規則に基づき法定退職年齢・退職予定年月・残り期間・到達状況を算出し、3区分を並列比較"
  },
  "vehicle-purchase-tax-calculator": {
    "name": "車両購入税計算機",
    "description": "車両価格（税込・税抜の双方に対応）と車両区分（ガソリン車・新エネルギー車・バイク）から 10% 法定税率と NEV 優遇参考ルールに基づき購入税・税込総支払額・税率を試算"
  },
  "car-total-cost-calculator": {
    "name": "自動車乗り出し価格計算機",
    "description": "車両本体価格・車両区分（ガソリン/NEV/バイク）・強制/任意保険プラン・登録費用・その他諸費用から購入税・保険料合計・乗り出し総額・上乗せ率を一括試算し、ガソリン車とNEVを横並び比較"
  },
  "gas-vs-ev-cost-calculator": {
    "name": "ガソリン車 vs EV コスト比較計算機",
    "description": "ガソリン車の燃費・燃料単価と EV の電費・自宅/公共充電単価、年間走行距離、車両価格差、整備/保険差額から年間維持費・回収年数・N年累計コスト比較と推移グラフを算出"
  },
  "used-car-value-estimator": {
    "name": "中古車残価・リセールバリュー試算ツール",
    "description": "新車価格・ブランド残価区分（高リセール日系/ドイツ系中位/標準/EV）・車齢・走行距離・車両状態・事故歴から推定残価・残価率・累計/年平均値落ち額を算出し、年別残価推移カーブと状態別レンジを表示"
  },
  "commute-cost-calculator": {
    "name": "通勤コスト比較計算機",
    "description": "片道距離と月間通勤日数から、車（ガソリン/EV・駐車場・高速代）・地下鉄/バス（都度/定期券）・自転車/電動バイクの月額・年額コスト、片道時間、最安プランを比較"
  },
  "pet-cost-calculator": {
    "name": "ペット飼育費用計算機",
    "description": "ペットの種類（猫・犬・その他）・体格・想定飼育年数から毎月の食費・おやつ・医療・トリミング・保険・初期費用を入力し、月平均・年平均・総飼育コスト、内訳比率、年別累計コスト推移を試算"
  },
  "renovation-budget-planner": {
    "name": "リフォーム予算プランナー",
    "description": "延床面積・仕上げグレード・地域係数・発注方式（フル委託/半委託）から総予算・㎡単価・6大項目内訳を算出し、カスタム金額上書き、構成比チャート、方式別差額比較、工程別支払スケジュール、10%予備費アドバイスを表示"
  },
  "wedding-budget-planner": {
    "name": "結婚式予算プランナー",
    "description": "テーブル数・ゲスト人数・グレード・都市ランク・挙式スタイルから総予算と7大費目内訳を算出し、カスタム上書き、構成比チャート、ご祝儀収入・実質負担試算、グレード比較、10%予備費アドバイスを表示"
  },
  "education-fund-planner": {
    "name": "教育資金積立プランナー",
    "description": "お子様の現在年齢・目標教育段階（幼稚園/小学校/中学高校/大学/海外留学）・学費上昇率・既存貯蓄・想定利回り・毎月積立額から、インフレ反映後の教育資金総需要・資金ギャップ・推奨積立額・達成年齢・年別資産推移を算出"
  },
  "child-raising-cost-calculator": {
    "name": "子育て・養育費計算機",
    "description": "お子様の人数・現在年齢・都市ランク・養育スタイルから0〜18歳の総養育費、5つの年齢段階別内訳と構成比、インフレ調整前後の比較、第2子以降の限界コスト比較、都市別比較を試算（段階別年額のカスタム上書き対応）"
  },
  "emergency-fund-planner": {
    "name": "家庭向け緊急予備資金プランナー",
    "description": "毎月の必須生活費（住居・生活・養育・保険など）、世帯収入、収入安定性、既存貯蓄から3/6/9/12ヶ月の推奨予備資金目標・カバー月数・不足額・達成期間、および普通預金・MMF・短期定期の階層配分を算出"
  },
  "down-payment-savings-planner": {
    "name": "住宅購入頭金貯蓄プランナー",
    "description": "目標物件価格・頭金比率（または目標頭金額）・契税等諸費用目安・既存貯蓄・毎月積立額・想定年利から、頭金総額・資金不足額・達成までの月数・目標購入時期からの必要積立逆算・年別累計推移・20%/30%/40%比率比較を算出"
  },
  "insurance-budget-planner": {
    "name": "世帯保険料予算プランナー",
    "description": "世帯年収・家族構成（片働き/共働き・成人/子供の人数と年齢層）・既存保険料・ローン残高・希望保障（医療/傷害/重疾/定期生命/年金）から、ダブルテン原則・年収10%–20%目安に基づく推奨予算、保険種類別配分と必要保障額、過不足診断、基礎/バランス/充実3プラン比較を算出"
  },
  "dividend-yield-calculator": {
    "name": "株式配当利回り・再投資複利計算機",
    "description": "保有株数・平均取得単価・現在株価・1株配当（税引前/税引後切替、A株保有期間別20%/10%/0%課税対応）・増配率・保有年数から、現在配当利回り・取得利回り・年間税引後配当・配当再投資（DRIP）複利リターンと年率・1〜10年推移・増配率別比較を算出"
  },
  "car-insurance-calculator": {
    "name": "自動車保険料見積もり計算機",
    "description": "新車購入価格・車齢減価・乗車定員・契約者年齢/運転歴・無事故年数・事故回数・都市ランクから強制保険と任意保険の年間保険料内訳、100万/200万/300万元の対人対物補償比較、EVとガソリン車の保険料差、翌年事故影響を試算"
  },
  "net-worth-calculator": {
    "name": "世帯純資産（バランスシート）計算機",
    "description": "現金預金・投資資産・不動産・車両・住宅積立金等の資産と、住宅ローン・自動車ローン・カード残債等の負債を合算し、純資産・負債比率・資産構成ドーナツグラフ・流動資産比率・同年代中央値比較・家計健全度スコアと改善アドバイスを算出"
  },
  "subscription-cost-calculator": {
    "name": "サブスク年間コスト計算機",
    "description": "動画・音楽・クラウド・ソフト・フィットネス・雑誌などのサブスクを一括集計し、月額/年額合計・カテゴリ別ドーナツグラフ・1回あたり利用単価・月1回未満の休眠サブスク赤字警告・解約時の年間節約額・年払いvs月払い比較・家計予算連携アドバイスを算出"
  },
  "housing-fund-loan-calculator": {
    "name": "住宅積立金ローン計算機",
    "description": "住宅積立金ローンの参考利率をもとに毎月返済額・返済総額・利息総額・元本比利息率を算出し、元利均等と元金均等の差額比較および残存元本推移を並列表示"
  },
  "special-deduction-calculator": {
    "name": "個人所得税 特別付加控除計算機",
    "description": "子女教育・3歳未満乳幼児養育・継続教育・住宅ローン利息・住宅家賃・高齢者扶養・大病医療の7項目特別付加控除を選択し、月間控除総額・構成割合および控除前後の月間・年間節税額を試算"
  },
  "vat-calculator": {
    "name": "増値税計算機",
    "description": "税込価格と税抜価格の双方向換算および売上税額（アウトプットVAT）を算出。13%・9%・6%・3%・1%の主要税率や任意税率、複数行の一括計算・合算に対応"
  },
  "running-pace-calculator": {
    "name": "ランニングペース計算機",
    "description": "ランニングペース（分/km）、時速（km/h）、完走タイムを相互換算。5K・10K・ハーフ・フルの距離プリセットや目標タイムからのペース逆算、最初の10kmラップ表、ペースゾーン目安に対応"
  },
  "steps-calculator": {
    "name": "歩数換算計算機",
    "description": "歩数・身長（cm/in、歩幅≈身長×0.415）・任意体重（kg/lb）・4段階ペース区分から距離（km/mi）・所要時間・消費カロリーを換算し、目標距離や目標カロリーからの必要歩数逆算と1日8,000/10,000歩目標の達成度を表示"
  },
  "heart-rate-zone-calculator": {
    "name": "心拍数トレーニングゾーン計算機",
    "description": "220−年齢・Tanaka式（208−0.7×年齢）・実測最大心拍数と安静時心拍数から、カルボーネン法による5段階心拍ゾーン（Z1回復〜Z5 VO2max）のBPM範囲・強度割合・トレーニング目的を算出し、ワンクリックで結果をコピー"
  },
  "vo2-max-calculator": {
    "name": "VO2 Max（最大酸素摂取量）推定計算機",
    "description": "年齢・性別・安静時心拍数・最大心拍数（Tanaka/Fox式または実測値）から心拍比法で VO2 Max と METmax を推定し、クーパー12分間走・1.5マイル走による交差推定および年齢・性別別の体力レベル評価を表示（参考用）"
  },
  "one-rep-max-calculator": {
    "name": "1RM（最大挙上重量）計算機",
    "description": "挙上重量（kg/lb）と反復回数（1〜30回）から Epley・Brzycki・Lombardi・O'Conner の4公式で推定 1RM と平均/中央値を算出し、50%〜100% のトレーニング負荷重量表と目安回数を表示"
  },
  "water-intake-calculator": {
    "name": "1日の水分摂取量計算機",
    "description": "体重（kg/lb双方向換算、基礎30–35 ml/kg）と活動レベル・運動時間・高温乾燥気候・妊娠/授乳期目安から1日の推奨水分摂取量と範囲を算出し、250 mlコップ換算と6時間帯スケジュールを提案"
  },
  "ideal-weight-calculator": {
    "name": "理想体重計算機",
    "description": "Devine（1974）・Robinson（1983）・Miller（1983）・Hamwi（1964）の4大理想体重公式とWHO健康BMI体重範囲（18.5–24.9）をメートル法/ヤード・ポンド法で比較し、現在体重との差とBMI区分を表示"
  },
  "protein-intake-calculator": {
    "name": "1日のタンパク質摂取量計算機",
    "description": "体重（kg/lb）と活動・目的（座り中心 0.8・一般フィットネス 1.2–1.6・持久系 1.2–1.4・筋肥大 1.6–2.2・減量筋肉維持 1.8–2.4 g/kg 参考範囲）から1日の推奨タンパク質範囲・中央値・3/4/5食配分・食品換算目安を算出"
  },
  "blood-alcohol-calculator": {
    "name": "血中アルコール濃度 (BAC) 概算ツール",
    "description": "Widmark 式により性別・体重（kg/lb）・酒類プリセット（ビール/ワイン/白酒/日本酒の目安）またはカスタム純アルコール量・経過時間から現在の BAC（‰・%）、約 0.15‰/時のゼロ到達目安時間、影響区分を概算表示（運転可否の判断には使用不可・飲酒運転厳禁）"
  },
  "blood-pressure-calculator": {
    "name": "血圧分類参考計算機",
    "description": "収縮期・拡張期血圧（mmHg/kPa 双方向換算）、任意年齢・脈拍から成人血圧区分（正常 <120/80、正常高値 120–139/80–89、1度 140–159/90–99、2度 ≥160/100）と米国 ACC/AHA 比較、脈圧、平均動脈圧（MAP）を算出。最大7回測定の平均計算に対応（参考用・1回の測定で診断不可）"
  },
  "body-surface-area-calculator": {
    "name": "体表面積 (BSA) 計算機",
    "description": "メートル法（cm/kg）・ヤード・ポンド法（in/lb）対応で、Mosteller・Du Bois・Haycock の3つの計算式による体表面積（m²）を並列比較し、各式の適用シーンと成人平均（約 1.7 m²）との比較を表示（参考用・臨床投与量は専門家による確認が必要）"
  },
  "egfr-calculator": {
    "name": "eGFR 計算機（2021 CKD-EPI）",
    "description": "血清クレアチニン（mg/dL・µmol/L 切替）、年齢、性別から人種係数なしの 2021 CKD-EPI 式で推算糸球体濾過量（eGFR, mL/min/1.73m²）と KDIGO CKD ステージ（G1–G5）を算出（参考用・医師の診断に代わるものではなく急性腎障害等には適用不可）"
  },
  "blood-sugar-converter": {
    "name": "血糖値単位換算ツール",
    "description": "血糖値の mmol/L と mg/dL の相互換算（×18.016）および HbA1c（%）と推定平均血糖値 eAG の相互計算（eAG = 28.7×A1c - 46.7）に対応。空腹時・食後2時間・HbA1c 参考基準表付き（基準範囲はガイドラインや個人により異なり、医師の判断に代わるものではありません）"
  },
  "cholesterol-converter": {
    "name": "コレステロール単位換算ツール",
    "description": "総コレステロール (TC)・LDL・HDL の mg/dL と mmol/L の相互換算（×0.02586）および中性脂肪 (TG) の専用係数（×0.01129）による換算に対応。脂質4項目パネル・Non-HDL-C・参考基準表付き（基準範囲はガイドライン・年齢・個人リスクにより異なり、医師の判断に代わるものではありません）"
  },
  "uric-acid-converter": {
    "name": "尿酸値単位換算ツール",
    "description": "血清尿酸値の µmol/L・mg/dL・mmol/L を相互換算（1 mg/dL = 59.48 µmol/L）。男女別の参考基準表付き（基準範囲は検査機関やガイドラインにより異なり、高尿酸は痛風とイコールではありません。参考用であり医師の判断に代わるものではありません）"
  },
  "creatinine-converter": {
    "name": "血清クレアチニン単位換算ツール",
    "description": "血清クレアチニンを mg/dL と µmol/L の間で双方向換算（1 mg/dL = 88.4 µmol/L）。成人男女別の参考基準区分・対照表付き（基準範囲は検査機関・年齢・筋肉量により異なり、クレアチニン単体で腎機能は判定できません。eGFR 等と併用推奨・参考用）"
  },
  "hemoglobin-converter": {
    "name": "ヘモグロビン単位換算ツール",
    "description": "ヘモグロビン（Hb）を g/dL・g/L・mmol/L（単量体／鉄当量基準: 1 g/dL = 10 g/L ≈ 0.6206 mmol/L）間で双方向換算。成人男女別の参考範囲・粗い貧血区分対照表付き（基準範囲は検査機関・標高・個人差により異なり、医師の判断に代わるものではありません）"
  },
  "bilirubin-converter": {
    "name": "総ビリルビン単位換算ツール",
    "description": "血清総ビリルビンを mg/dL と µmol/L の間で双方向換算（1 mg/dL = 17.1 µmol/L）。成人の一般的な参考区分・対照表付き（基準範囲は検査機関により異なり、黄疸の原因評価には直接/間接ビリルビン分画と臨床診断が必要です。参考用）"
  },
  "calcium-converter": {
    "name": "血清カルシウム単位換算ツール",
    "description": "血清総カルシウムを mg/dL・mmol/L・mEq/L 間で双方向換算（1 mg/dL = 0.2495 mmol/L = 0.499 mEq/L）。任意のアルブミン（g/dL・g/L）による Payne 補正カルシウム計算・成人参考区分対照表付き（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "potassium-converter": {
    "name": "血清カリウム単位換算ツール",
    "description": "血清カリウムを mmol/L・mEq/L・mg/dL 間で双方向換算（1価イオン: 1 mmol/L = 1 mEq/L ≈ 3.91 mg/dL）。成人の一般的な参考区分対照表（約 3.5–5.0 mmol/L）と不整脈リスク・溶血偽高値の注意付き（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "sodium-converter": {
    "name": "血清ナトリウム単位換算ツール",
    "description": "血清ナトリウムを mmol/L・mEq/L・mg/dL 間で双方向換算（1価イオン: 1 mmol/L = 1 mEq/L ≈ 2.30 mg/dL）。成人の一般的な参考区分対照表（約 136–145 mmol/L）と補正速度の安全注意付き（基準範囲は検査機関により異なり、補正速度は医師の指導が必要。自己判断での急速補塩・水分制限は厳禁）"
  },
  "magnesium-converter": {
    "name": "血清マグネシウム単位換算ツール",
    "description": "血清マグネシウムを mg/dL・mmol/L・mEq/L 間で双方向換算（Mg 原子量 24.305 g/mol・2価イオン Mg²⁺: 1 mg/dL ≈ 0.411 mmol/L ≈ 0.823 mEq/L）。成人の一般的な参考区分対照表（約 0.70–1.00 mmol/L）付き（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "phosphate-converter": {
    "name": "血清リン（無機リン）単位換算ツール",
    "description": "血清無機リン（リン元素 P = 30.974 g/mol 換算）を mg/dL と mmol/L 間で双方向換算（1 mg/dL ≈ 0.323 mmol/L。pH により価数が変化するため mEq/L 非対応）。成人の一般的な参考区分対照表（約 2.5–4.5 mg/dL / 0.81–1.45 mmol/L）付き（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "chloride-converter": {
    "name": "血清クロール単位換算ツール",
    "description": "血清クロール（塩化物イオン Cl⁻）を mmol/L・mEq/L・mg/dL 間で双方向換算（1価イオン: 1 mmol/L = 1 mEq/L ≈ 3.545 mg/dL）。成人の一般的な参考区分対照表（約 98–107 mmol/L）と Na・重炭酸イオンとの併用評価注意付き（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "hba1c-converter": {
    "name": "HbA1c 単位換算ツール（NGSP % ↔ IFCC・eAG）",
    "description": "HbA1c を NGSP (%) と IFCC (mmol/mol) 間で双方向換算（IFCC = 10.93×NGSP − 23.5）し、推定平均血糖値 eAG（mg/dL・mmol/L）を算出。正常（<5.7%）・境界（5.7–6.4%）・診断閾値（≥6.5%）区分表付き（単回検査で確定診断不可・基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "iron-converter": {
    "name": "血清鉄単位換算ツール",
    "description": "血清鉄（Fe）を µg/dL・µmol/L・mg/L 間で双方向換算（Fe 原子量 55.845 g/mol: 1 µg/dL ≈ 0.179 µmol/L = 0.01 mg/L）。成人の一般的な参考区分対照表（約 50–175 µg/dL・性別/施設差あり）と日内変動・フェリチン/TSAT 併用評価の注意付き（医師の判断に代わるものではありません）"
  },
  "zinc-converter": {
    "name": "血清亜鉛単位換算ツール",
    "description": "血清亜鉛（Zn）を µg/dL・µmol/L・mg/L 間で双方向換算（Zn 原子量 65.38 g/mol: 1 µg/dL ≈ 0.153 µmol/L = 0.01 mg/L）。成人の一般的な参考区分対照表（約 70–120 µg/dL・施設差あり）と炎症・空腹状態・検体汚染に関する注意付き（単独診断不可・医師の判断に代わるものではありません）"
  },
  "copper-converter": {
    "name": "血清銅単位換算ツール",
    "description": "血清銅（Cu）を µg/dL・µmol/L・mg/L 間で双方向換算（Cu 原子量 63.546 g/mol: 1 µg/dL ≈ 0.157 µmol/L = 0.01 mg/L）。成人の一般的な参考区分対照表（約 70–140 µg/dL・女性や妊娠中で高め・施設差あり）とセルロプラスミン・ウィルソン病併用評価の注意付き（医師の判断に代わるものではありません）"
  },
  "selenium-converter": {
    "name": "血清セレン単位換算ツール",
    "description": "血清セレン（Se）を µg/L・µg/dL・µmol/L 間で双方向換算（Se 原子量 78.971 g/mol: 1 µg/L ≈ 0.01266 µmol/L、1 µg/dL = 10 µg/L ≈ 0.1266 µmol/L）。成人の一般的な参考区分対照表（約 70–150 µg/L・地域差/施設差あり）と地域食事・急性炎症低下・医師指導下の補充に関する注意付き（単独診断不可・医師の判断に代わるものではありません）"
  },
  "manganese-converter": {
    "name": "全血マンガン単位換算ツール",
    "description": "全血マンガン（Mn）を µg/L・µg/dL・µmol/L 間で双方向換算（Mn 原子量 54.938 g/mol: 1 µg/L ≈ 0.01820 µmol/L、1 µg/dL = 10 µg/L ≈ 0.1820 µmol/L）。成人の全血参考区分対照表（約 4–15 µg/L・血清約 0.4–1.5 µg/L と混用不可）と胆汁排泄・職業曝露・静脈栄養・曝露歴に関する注意付き（施設差あり・医師の判断に代わるものではありません）"
  },
  "vitamin-d-converter": {
    "name": "ビタミンD単位換算ツール",
    "description": "血中 25(OH)D の ng/mL と nmol/L の相互換算（×2.496）およびサプリ用量の IU と µg の相互換算（1 µg = 40 IU）に対応。欠乏・不足・充足の一般的な分類表付き（基準はガイドラインにより異なり、医師の判断に代わるものではありません。自己判断での高用量摂取は避けてください）"
  },
  "vitamin-b12-converter": {
    "name": "ビタミン B12 単位換算ツール",
    "description": "血清ビタミン B12 を pg/mL・pmol/L・ng/L 間で双方向換算（1 pg/mL = 1 ng/L ≈ 0.738 pmol/L）。欠乏示唆・境界域・概ね充足の参考区分表付きで、境界域は MMA・ホモシステインや臨床症状との併用解釈や補充後の数値上昇を案内（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "folate-converter": {
    "name": "血清葉酸単位換算ツール",
    "description": "血清葉酸を ng/mL・nmol/L・µg/L 間で双方向換算（1 ng/mL = 1 µg/L ≈ 2.266 nmol/L）。欠乏示唆（約 <3 ng/mL）・境界域（3–4.5 ng/mL）・概ね充足の参考区分表付きで、直近の食事影響・赤血球葉酸との違い・妊娠中の補充注意を案内（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "vitamin-e-converter": {
    "name": "ビタミン E 単位換算ツール",
    "description": "ビタミン E（α-トコフェロール）を mg/L・mg/dL・µmol/L 間で双方向換算（分子量約 430.71 g/mol: 1 mg/L ≈ 2.322 µmol/L、1 mg/dL = 10 mg/L ≈ 23.22 µmol/L）。参考区分対照表（約 5–20 mg/L / 0.5–2.0 mg/dL・施設差あり）と血中脂質変動（総脂質比での解釈）・高用量補充の出血リスク注意付き（医師の判断に代わるものではありません）"
  },
  "vitamin-a-converter": {
    "name": "ビタミン A（レチノール）単位換算ツール",
    "description": "血清ビタミン A（レチノール）を µg/dL・µg/L・µmol/L 間で双方向換算（分子量約 286.45 g/mol: 1 µg/dL ≈ 0.0349 µmol/L、1 µg/L ≈ 0.00349 µmol/L）。参考区分対照表（約 20–60 µg/dL、<20 µg/dL で欠乏示唆）付きで、炎症・RBP 影響、肝臓貯蔵の恒常性、妊娠中の過剰催奇形性リスクを案内（基準範囲は検査機関・年齢により異なり、医師の判断に代わるものではありません）"
  },
  "vitamin-c-converter": {
    "name": "ビタミン C（アスコルビン酸）単位換算ツール",
    "description": "血漿ビタミン C（アスコルビン酸）を mg/L・mg/dL・µmol/L 間で双方向換算（分子量約 176.12 g/mol: 1 mg/L ≈ 5.678 µmol/L、1 mg/dL = 10 mg/L ≈ 56.78 µmol/L）。参考区分対照表（<2 mg/L で欠乏示唆、2–4 mg/L でやや低値、>4 mg/L で概ね充足）付きで、直近摂取・喫煙・炎症・検体酸化の影響が大きく単独で欠乏や過剰を確定できない点と医師指導下での補充を案内（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "vitamin-b6-converter": {
    "name": "ビタミン B6（PLP）単位換算ツール",
    "description": "血漿ビタミン B6（PLP）を ng/mL・µg/L・nmol/L 間で双方向換算（分子量約 247.14 g/mol: 1 ng/mL = 1 µg/L ≈ 4.046 nmol/L）。参考区分対照表（<20 nmol/L で欠乏示唆、20–30 nmol/L で境界域、>30 nmol/L で概ね充足）付きで、炎症・アルカリホスファターゼ・飲酒・直近補充の影響および長期高用量による末梢神経障害リスクと医師指導下での補充を案内（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "urine-iodine-converter": {
    "name": "尿中ヨウ素単位換算ツール",
    "description": "尿中ヨウ素（I）を µg/L・µg/dL・µmol/L 間で双方向換算（原子量 126.90 g/mol: 1 µg/L ≈ 0.00788 µmol/L、1 µg/dL = 10 µg/L ≈ 0.0788 µmol/L）。WHO 集団中央値参考区分（<20 重度不足、20–49 中等度、50–99 軽度、100–199 適正、200–299 所要量超過、≥300 µg/L 過剰）対照表付きで、集団中央値基準であり単回随時尿は変動が大きく単独診断できない点、妊娠中は別基準である点、医師指導下での補充を案内（基準範囲は検査機関により異なり、医師の判断に代わるものではありません）"
  },
  "blood-lead-converter": {
    "name": "血中鉛（Pb）単位換算ツール",
    "description": "全血鉛（Pb）を µg/dL・µg/L・µmol/L 間で双方向換算（原子量約 207.2 g/mol: 1 µg/dL = 10 µg/L ≈ 0.0483 µmol/L）。参考区分対照表（小児参考値約 3.5 µg/dL、成人職業曝露基準は別口径、安全閾値なし）付きで、血中鉛は直近曝露・骨中鉛は長期蓄積を示し小児・妊婦は特に敏感である点、上昇時は曝露源を調査し受診して自己キレート治療を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "blood-cadmium-converter": {
    "name": "血中カドミウム（Cd）単位換算ツール",
    "description": "全血カドミウム（Cd）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 112.41 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.90 nmol/L）。参考区分対照表（非喫煙一般集団は多くが約 1 µg/L 未満、喫煙者は有意に高値、職業曝露基準は別口径）付きで、血中カドミウムは直近曝露・尿中カドミウムは腎臓長期蓄積を反映し主に腎臓と骨を障害する点、上昇時は曝露源（喫煙・職業・汚染食品）を調査し受診して自己排泄・キレート治療を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-cadmium-converter": {
    "name": "尿中カドミウム（Cd）単位換算ツール",
    "description": "尿中カドミウム（Cd）を µg/L・µg/g クレアチニン補正口径・nmol/L 間で双方向換算（原子量約 112.41 g/mol: 1 µg/L ≈ 8.90 nmol/L、初期値 1.00 g/L クレアチニン基準・任意調整可）。参考区分対照表付きで、尿中カドミウムは腎臓長期蓄積・血中カドミウムは直近曝露を反映し喫煙者で高く職業曝露基準は別口径である点、主に腎臓と骨を障害し上昇時は喫煙・職業・食品曝露を調査しクレアチニン補正と腎機能評価を併せて受診して自己キレートを行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "blood-mercury-converter": {
    "name": "血中水銀（Hg）単位換算ツール",
    "description": "全血総水銀（Hg）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 200.59 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L）。参考区分対照表（一般集団は約 5 µg/L 未満が多く、大型魚を頻繁に食べる方はより高値、職業曝露基準は別口径）付きで、メチル水銀は主に魚類由来で神経系と胎児が最も敏感、無機水銀は職業曝露で多くみられる点、上昇時は曝露源を調査し受診して自己キレート治療を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-mercury-converter": {
    "name": "尿中水銀（Hg）単位換算ツール",
    "description": "尿中水銀（Hg）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 200.59 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L）。参考区分対照表付きで、尿中水銀は主に無機水銀・元素水銀曝露（職業現場や水銀含有製品）を反映し、魚類由来メチル水銀は血中・毛髪水銀が適する点、上昇時は職業・製品曝露源の調査と尿中クレアチニン補正評価を行い受診して自己キレート治療を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-aluminum-converter": {
    "name": "血清アルミニウム（Al）単位換算ツール",
    "description": "血清アルミニウム（Al）を µg/L・ng/mL・µmol/L 間で双方向換算（原子量約 26.98 g/mol: 1 µg/L = 1 ng/mL ≈ 0.0371 µmol/L）。参考区分対照表（健常人は約 10 µg/L 未満が多く、透析患者は別口径の監視基準）付きで、腎機能低下と透析液・Al 含有薬剤が主な蓄積リスクで検体は環境汚染の影響を受けやすい点、上昇時は腎機能と併せて受診評価し自己駆除・キレート治療を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-arsenic-converter": {
    "name": "尿中ヒ素（As）単位換算ツール",
    "description": "尿中ヒ素（As）を µg/L・µg/dL・µmol/L 間で双方向換算（原子量約 74.92 g/mol: 1 µg/L = 0.1 µg/dL ≈ 0.0133 µmol/L）。参考区分対照表（無機ヒ素＋代謝物水準と職業曝露生物学的限度口径・総ヒ素は海産物の影響大）付きで、海産物のアルセノベタインはほぼ無毒ながら総ヒ素を大幅に押し上げる点、評価には無機ヒ素形態の分画とクレアチニン補正・曝露歴の組み合わせが不可欠な点、上昇時は水源/職業曝露を調査し受診して自己キレート駆除を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-nickel-converter": {
    "name": "血清ニッケル（Ni）単位換算ツール",
    "description": "血清ニッケル（Ni）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 58.69 g/mol: 1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L）。参考区分対照表（一般集団は低値が多く、ニッケル合金インプラントや電気めっき・ステンレス鋼溶接などの職業曝露で上昇し、検体汚染も受けやすい）付きで、上昇時はインプラント歴と職業曝露歴を含めて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-nickel-converter": {
    "name": "尿中ニッケル（Ni）単位換算ツール",
    "description": "尿中ニッケル（Ni）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 58.69 g/mol: 1 µg/L = 0.1 µg/dL ≈ 17.04 nmol/L）。参考区分対照表（電気めっき・ステンレス鋼溶接・電池製造などの職業曝露監視に常用され、ニッケル合金インプラントでも上昇し得る）付きで、上昇時は職業曝露確認と尿中クレアチニン補正・曝露歴を併せて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-chromium-converter": {
    "name": "尿中クロム（Cr）単位換算ツール",
    "description": "尿中クロム（Cr）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 52.00 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L）。参考区分対照表付きで、尿中クロムは主に六価クロムの職業曝露監視（電気めっき・溶接・皮革）に用いられ三価クロムは必須微量元素で毒性口径が全く異なる点、上昇時は職業曝露確認とクレアチニン補正・曝露歴を併せて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-chromium-converter": {
    "name": "血清クロム（Cr）単位換算ツール",
    "description": "血清クロム（Cr）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 52.00 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L）。参考区分対照表付きで、血清クロムは通常極めて低くステンレス製採血器具による検体汚染を非常に受けやすい点、メタルオンメタル人工股関節の摩耗で血中クロムが上昇し得る点、三価・六価クロムの毒性口径が全く異なる点、上昇時は人工関節歴と職業曝露歴を含めて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-cobalt-converter": {
    "name": "尿中コバルト（Co）単位換算ツール",
    "description": "尿中コバルト（Co）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 58.93 g/mol: 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L）。参考区分対照表付きで、超硬合金・電池製造等の職業曝露監視やメタルオンメタル人工関節摩耗の経過観察に用いられ、ビタミン B12 補充はコバルト中毒とは異なる点、上昇時は職業・人工関節曝露確認と尿中クレアチニン補正・受診評価を行い自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-cobalt-converter": {
    "name": "血清コバルト（Co）単位換算ツール",
    "description": "血清・全血コバルト（Co）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 58.93 g/mol: 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L、血清と全血の基準は直接互換不可）。参考区分対照表付きで、一般集団の血中コバルトは非常に低く、メタルオンメタル人工股関節の摩耗が代表的な上昇要因で、著明高値では心筋・甲状腺・神経へ影響し得る点、上昇時は人工関節の種類と症状を併せて受診し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-vanadium-converter": {
    "name": "尿中バナジウム（V）単位換算ツール",
    "description": "尿中バナジウム（V）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 50.94 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.63 nmol/L）。参考区分対照表付きで、製鋼・触媒・重油灰等の職業曝露監視に用いられサプリメントでも変動し得る点、上昇時は職業曝露確認と尿中クレアチニン補正・曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-vanadium-converter": {
    "name": "血清バナジウム（V）単位換算ツール",
    "description": "血清バナジウム（V）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 50.94 g/mol: 1 µg/L = 0.1 µg/dL ≈ 19.63 nmol/L）。参考区分対照表付きで、血清バナジウムは通常極めて低値で採血器具汚染を受けやすく、製鋼・触媒・重油灰等の職業曝露やバナジウム含有サプリメントでも変動し得る点、上昇時は職業曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-molybdenum-converter": {
    "name": "尿中モリブデン（Mo）単位換算ツール",
    "description": "尿中モリブデン（Mo）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 95.95 g/mol: 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L）。参考区分対照表付きで、合金鋼・触媒・潤滑剤等の職業曝露監視に用いられ、食事や含モリブデンサプリメント摂取でも変動し得る点、上昇時は職業曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-molybdenum-converter": {
    "name": "血清モリブデン（Mo）単位換算ツール",
    "description": "血清モリブデン（Mo）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 95.95 g/mol: 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L）。参考区分対照表付きで、血清モリブデンは通常極めて低値で採血器具汚染を受けやすく、合金鋼・触媒・潤滑剤等の職業曝露や食事・サプリメント摂取でも変動し得る点、上昇時は職業曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-tungsten-converter": {
    "name": "尿中タングステン（W）単位換算ツール",
    "description": "尿中タングステン（W）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 183.84 g/mol: 1 µg/L = 0.1 µg/dL ≈ 5.44 nmol/L）。参考区分対照表付きで、超硬合金・タングステン電極溶接・フィラメント/合金製造等の職業曝露監視に用いられ、食事や飲料水でも変動し得る点、上昇時は職業曝露確認と尿中クレアチニン補正・曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-tungsten-converter": {
    "name": "血清タングステン（W）単位換算ツール",
    "description": "血清タングステン（W）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 183.84 g/mol: 1 µg/L = 0.1 µg/dL ≈ 5.44 nmol/L）。参考区分対照表付きで、血清タングステンは通常極めて低値で採血器具汚染を受けやすく、超硬合金やタングステン電極溶接等の職業曝露で上昇し得る点、上昇時は職業曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-antimony-converter": {
    "name": "尿中アンチモン（Sb）単位換算ツール",
    "description": "尿中アンチモン（Sb）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 121.76 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L）。参考区分対照表付きで、難燃剤・合金・半導体・蓄電池等の職業曝露監視に用いられ、三価と五価で毒性が異なる点、上昇時は職業曝露確認と尿中クレアチニン補正・曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-antimony-converter": {
    "name": "血清アンチモン（Sb）単位換算ツール",
    "description": "血清アンチモン（Sb）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 121.76 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L）。参考区分対照表付きで、血清アンチモンは通常極めて低値ですが、難燃剤・合金・半導体等の職業曝露や五価アンチモン抗寄生虫薬などのアンチモン含有薬剤で血中濃度が上昇し得る点、上昇時は職業/薬剤曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-bismuth-converter": {
    "name": "尿中ビスマス（Bi）単位換算ツール",
    "description": "尿中ビスマス（Bi）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 208.98 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L）。参考区分対照表付きで、合金・化粧品・医薬中間体等の職業曝露およびクエン酸ビスマスカリウムや次サリチル酸ビスマス等の含ビスマス薬剤の双方で尿中ビスマスが上昇し得る点、上昇時は職業/薬剤曝露確認と尿中クレアチニン補正・曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-bismuth-converter": {
    "name": "血清ビスマス（Bi）単位換算ツール",
    "description": "血清ビスマス（Bi）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 208.98 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.79 nmol/L）。参考区分対照表付きで、血清ビスマスは通常極めて低値ですが、ビスマス職業曝露やクエン酸ビスマスカリウム・次サリチル酸ビスマス等の含ビスマス薬剤（長期・高用量使用でビスマス脳症のおそれ）で血中ビスマスが上昇し得る点、上昇時は職業/薬剤曝露確認と曝露歴を踏まえて受診評価し自己キレート排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-thallium-converter": {
    "name": "尿中タリウム（Tl）単位換算ツール",
    "description": "尿中タリウム（Tl）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 204.38 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L）。参考区分対照表付きで、タリウムは劇毒元素であり電子・光学ガラス・合金などの職業曝露や誤飲・中毒で尿中タリウムが著明に上昇し中毒モニタリングの重要指標となる点、上昇時は直ちに受診し中毒/職業曝露確認と尿中クレアチニン補正・曝露歴を踏まえた評価を受け自己排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-thallium-converter": {
    "name": "血清タリウム（Tl）単位換算ツール",
    "description": "血清タリウム（Tl）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 204.38 g/mol: 1 µg/L = 0.1 µg/dL ≈ 4.89 nmol/L）。参考区分対照表付きで、血清タリウムは通常極めて低値ですが、タリウムは劇毒元素であり電子・光学ガラス・合金などの職業曝露や誤飲・中毒で血中・血清タリウムが上昇し得る点、上昇時は直ちに受診し中毒/職業曝露確認と曝露歴を踏まえた評価を受け自己排泄を行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "urine-tin-converter": {
    "name": "尿中スズ（Sn）単位換算ツール",
    "description": "尿中スズ（Sn）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 118.71 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L）。参考区分対照表付きで、はんだ・スズめっき・合金などの職業曝露や缶詰食品摂取で尿中スズが上昇し得る点、有機スズ化合物は無機スズより毒性が著しく高く総スズでは形態を区別できない点、上昇時は職業/食事曝露を確認し曝露歴と尿中クレアチニン補正を添えて受診評価を受け自己排スズを行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "serum-tin-converter": {
    "name": "血清スズ（Sn）単位換算ツール",
    "description": "血清スズ（Sn）を µg/L・µg/dL・nmol/L 間で双方向換算（原子量約 118.71 g/mol: 1 µg/L = 0.1 µg/dL ≈ 8.42 nmol/L）。参考区分対照表付きで、血清スズは通常ごく低値ですがはんだ・スズめっき・合金などの職業曝露や缶詰食品摂取で血中スズが上昇し得る点、有機スズ化合物は無機スズより毒性が著しく高く総スズでは形態を区別できない点、上昇時は職業/食事曝露を確認し曝露歴を添えて受診評価を受け自己排スズを行わない点を案内（基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません）"
  },
  "lung-capacity-calculator": {
    "name": "肺活量評価計算機",
    "description": "性別・年齢・身長・実測肺活量（mL/L）から Baldwin 簡易式で予測肺活量、実測/予測比（%）、参考ランクおよび任意の肺活量体重指数（mL/kg）を算出（簡易推定式であり参考用です。呼吸機能検査や医師の判断に代わるものではありません）"
  },
  "intermittent-fasting-calculator": {
    "name": "間欠的ファスティング時間表計算機",
    "description": "16:8・18:6・20:4・OMAD 23:1・5:2 プランに対応。食事開始時刻（日付またぎ対応）から食事/断食時間帯、現在フェーズと残り時間、今後7日間の予定を算出（妊娠中・糖尿病・低血糖・摂食障害既往の方は自己実施不可・参考用）"
  },
  "smoking-cessation-savings-calculator": {
    "name": "禁煙節約＆健康回復計算機",
    "description": "1日の喫煙本数・1箱価格・1箱本数・禁煙日数または開始予定日から、これまでの節約額、吸わずに済んだ本数、1年・5年・10年の節約見込み、20分後〜15年後の健康回復タイムラインを試算（参考用・禁煙は専門家へご相談ください）"
  },
  "life-expectancy-estimator": {
    "name": "寿命予測・平均余命概算ツール",
    "description": "現在の年齢・性別と喫煙・運動頻度・飲酒・睡眠・BMI・食事・ストレス等の生活習慣から、簡易統計モデルで予想寿命と残り年数・日数・週末数を概算（娯楽・参考用の簡易モデルであり医学的予測ではありません）"
  },
  "vision-converter": {
    "name": "視力換算・対照ツール",
    "description": "左右眼別の入力に対応し、小数視力（1.0 など）・Snellen 分数（20/20、6/6）・logMAR・5分法表記・近視度数の近似目安を相互換算して対照表を表示（度数は経験的概算であり検眼の代わりにはなりません）"
  },
  "blood-type-inheritance-calculator": {
    "name": "血液型遺伝計算機",
    "description": "両親の ABO 血液型（AA/AO・BB/BO 遺伝子型指定可）と Rh 陽性/陰性から子の確率分布を予測し、両親＋子のメンデル遺伝整合性チェックを実行（ボンベイ型・cis-AB 等の希少変異を注記・科学参考用であり親子鑑定や医療判断には使用不可）"
  },
  "biorhythm-calculator": {
    "name": "バイオリズム計算機",
    "description": "生年月日と対象日から古典的3周期正弦モデル（身体23日・感情28日・知性33日）の当日％・状態（好調/低調/要注意日）・今後30日間の曲線と次の最高値/最低値/要注意日を算出（科学的根拠なし・娯楽参考専用）"
  },
  "takeout-vs-cooking-calculator": {
    "name": "外食・デリバリー vs 自炊コスト比較計算機",
    "description": "月間の外食回数・平均価格と自炊の食材費・調理時間・時給換算・光熱費から、現金ベースと時間コスト込みの両基準で月額/年額コストと節約額を比較し、最適な併用比率・健康アラート・時給感度分析を算出"
  },
  "gym-membership-calculator": {
    "name": "ジム会員コスパ比較計算機",
    "description": "ジムの年会員・月会員・都度払いと宅トレ・屋外ランニングを比較し、継続率反映後の実質1回単価、年会員の損益分岐回数、通勤コストによる逆転判定、3年間累計コスト推移曲線を算出"
  },
  "coffee-tea-annual-cost-calculator": {
    "name": "コーヒー・ミルクティー年間支出計算機",
    "description": "週の購入日数・1日の杯数・平均単価（年間52週換算）からコーヒーとミルクティーの年間/月間支出を算出し、自作・会員パスとの節約額比較、頻度削減ステップ、収入割合評価、糖分・カフェイン注意を提示"
  },
  "credit-card-cashback-calculator": {
    "name": "クレジットカード還元率・ポイント価値比較計算機",
    "description": "最大3枚のクレジットカードのカテゴリ別還元率（外食・スーパー・交通・その他）、ポイント付与と1万pt価値、年会費および免除条件（利用額・回数）を比較し、年間純利益・免除不足分・損益分岐利用額・ポイント失効リスクを算出"
  },
  "moving-cost-calculator": {
    "name": "引越し費用比較・家賃回収計算機",
    "description": "自力引越し・引越し業者・配送アプリの3プランの総費用と荷物量/距離の分岐点を比較し、敷金・仲介手数料を含む初期総支出、新旧家賃差額の回収期間、節約チェックリストを算出"
  },
  "freelance-rate-calculator": {
    "name": "フリーランス単価・見積計算機",
    "description": "目標手取り年収・稼働日数・請求可能稼働率・社会保険・税金・経費から損益分岐の時給/日額/案件見積と最適推奨単価を逆算し、稼働率別感度表・正社員年収比較（会社負担社保込み）・閑散期バッファ計画を算出"
  },
  "study-abroad-cost-planner": {
    "name": "留学費用シミュレーション・資金計画計算機",
    "description": "留学先・修業年限・住居形態・生活スタイル別に年別学費・生活費・初期費用を算出し、アルバイト控除後の実質費用、資金不足額と必要月額積立、国別比較、±10%為替感度分析、積立タイムラインを作成"
  },
  "driving-license-cost-calculator": {
    "name": "自動車免許取得コスト計算機",
    "description": "都市ランク別に通常・短期・VIPコースの総費用と取得期間を比較し、再試験回数別シミュレーション、追加練習と再試験の損益分岐点、5段階の取得タイムライン、時間機会コストを算出"
  },
  "housekeeping-cost-calculator": {
    "name": "家政サービス・家事代行コスト比較計算機",
    "description": "時間制スポット・月額定額・住み込み家政婦・産後ケアの年間費用、時間価値、純利益を比較し、住宅面積・週回数別の損益分岐点や自力掃除との費用対効果を判定"
  },
  "savings-investment-comparison": {
    "name": "預金・国債・MMF・理財商品 収益比較計算機",
    "description": "定期預金・貯蓄国債・MMF（利回り変動レンジ対応）・銀行理財（購入/管理手数料対応）の税引後純利益、換算年利、インフレ控除後実質収益、損益分岐点、長期複利再投資曲線を比較"
  },
  "own-car-vs-ride-hailing": {
    "name": "マイカー vs 配車・レンタカー コスト比較計算機",
    "description": "マイカー所有（ローン・減価償却・燃料/電気・保険・整備・駐車場）・配車アプリ・レンタカーの年間および5年累計コストと時間価値を比較し、マイカー損益分岐走行距離と交差グラフを算出"
  },
  "postgraduate-exam-cost-planner": {
    "name": "大学院受験コスト計画・機会費用計算機",
    "description": "志望校・期間・受講形式（独学/オンライン/合宿/1対1）・教材・模試・家賃生活費・再受験係数から総費用と基礎/強化/直前3フェーズ資金配分を算出し、受講方式コスパ比較、専念vs在職機会コスト、月別準備計画表を作成"
  },
  "civil-service-exam-cost-planner": {
    "name": "公務員試験対策コスト計画・機会費用計算機",
    "description": "受験区分（国家/地方/選抜/事業単位）・期間・5つの受講形式（独学/オンライン/通学/合宿/1対1面接）・教材・遠征旅費・家賃生活費・再受験係数から総費用と3フェーズ資金配分を算出し、コスパ比較と専念vs在職機会コスト、月別準備計画表を作成"
  },
  "maternity-leave-benefit-calculator": {
    "name": "出産手当・産休給与計算機",
    "description": "地域区分、本人月平均給与、会社平均月給（支給基準）、分娩方法（自然/帝王切開）、多胎児数、医療保険割合から産休日数、出産手当総額、会社差額補填、医療費自己負担、配偶者育休給与、月別受取計画を試算"
  },
  "home-ev-charger-cost-calculator": {
    "name": "自宅EV充電器設置・充電コスト回収計算機",
    "description": "家庭用EV充電器（7kW/11kW/21kW）の実質初期投資、時間帯別（夜間/通常/ピーク）電気料金、公共急速充電・ガソリン車との年間コスト比較、回収期間・損益分岐走行距離、5年累計節約曲線、夜間充電割合感度を試算"
  },
  "ev-purchase-cost-comparison": {
    "name": "EV・PHEV・ガソリン車 5年間購入総コスト比較計算機",
    "description": "BEV・PHEV・ガソリン車の5年間総保有コスト（車両価格＋税諸費用−国・地方補助金＋エネルギー＋保険＋整備−5年後残価）、kmあたり実質コスト、0〜5年累計コスト曲線、BEV対ガソリン損益分岐距離、低・中・高走行距離別の順位変化を比較試算"
  },
  "elderly-care-cost-planner": {
    "name": "親の扶養・介護コスト計画計算機",
    "description": "親の生活費・保険控除後の医療費・介護方法（自立/訪問ヘルパー/住み込み/介護施設）・バリアフリー改修費を試算し、年金を控除した子の純負担を均等・収入比例・カスタム比率で按分。4つの介護比較、5年医療インフレ予測、緊急医療予備資金を提案"
  },
  "postpartum-newborn-cost-planner": {
    "name": "産後ケア・新生児初年度費用計画計算機",
    "description": "産後ケア（自宅・訪問ケア・産後ケア施設/クラブ）と新生児初年度の総費用（医療・出産保険控除後の自己負担、初期用品、消耗品、母乳/混合/ミルク、定期/任意予防接種、知育・シッター）を試算。3方式比較、母乳vsミルク差額、12ヶ月準備計画表を作成"
  },
  "extracurricular-tuition-planner": {
    "name": "習い事・塾 年間費用プランナー",
    "description": "学習塾・英語・プログラミング・ピアノ・絵画・スポーツ・ダンスなどの年間費用を試算。コマ別/学期別/年間パック計算、兄弟割引、季節講習・教材・送迎費、世帯年収比15%超過警告、全受講/厳選3講座/習い事のみ比較、学期別資金計画表、1講座削減節約ランキングに対応"
  },
  "summer-camp-cost-planner": {
    "name": "子どもサマーキャンプ・研修費用プランナー",
    "description": "子どもの人数（1〜4人）、年齢層、日数（3〜30日）、キャンプ種別（通い型デイ/専門特化/国内宿泊/海外研修）、都市ランク基準単価から、参加費・交通費・装備保険・お小遣い総額と1人1日平均を試算。兄弟割引、4種別横断比較、日数費用カーブ、月収比アラートに対応"
  },
  "annual-health-checkup-cost-planner": {
    "name": "家族年間健康診断費用プランナー",
    "description": "家族人数（1〜6名）と各メンバーの年齢層、健診機関（公立病院/専門健診センター/高級私立）、コースランク（基本/標準/総合/プレミアム）、追加オプション（がん/脳心血管/胃腸内視鏡/遺伝子検査）、保険補助率から年間実質負担額と1人あたり費用を試算。コース比較、年齢別推奨リスト、今後3年間予測に対応"
  },
  "pet-medical-insurance-cost-planner": {
    "name": "ペット医療・保険費用プランナー",
    "description": "ペットの種類（猫/犬）、体格、ライフステージ（幼年期/成年期/シニア期）、年間通常医療（ワクチン/予防薬/健診）、突発医療リスク帯、一時項目（避妊去勢/歯科）から年間医療費を試算。未加入・基本・充実保険プランの実質負担比較と損益分岐点、シニア期3年間医療費増加カーブに対応"
  },
  "broadband-mobile-plan-cost-comparison": {
    "name": "光回線・スマホプラン年間コスト比較計算機",
    "description": "光回線速度（100M/300M/500M/1000M）、モバイル回線数（1〜6回線）と各回線プランをもとに、個別契約と光＋スマホセットプラン（追加家族回線、初年度割引・還元、超過データ料金）の年間総額・月平均を横並び比較。セット割が逆転する損益分岐点、1〜6回線推移カーブ、超過データ感度表を算出"
  },
  "family-annual-travel-budget-planner": {
    "name": "家族年間旅行予算プランナー",
    "description": "年間の旅行回数（1〜6回）、各回の大人・子供人数、旅行日数（1〜30日）、目的地ランク（近場ショート/国内長距離/近距離海外/遠距離海外）、1人1日あたり参考費用と年間固定費から、年間総予算・各回明細・1人あたり費用を算出。4ランク比較、1〜6回推移カーブ、世帯年収5%/10%警告に対応"
  },
  "child-growth-assessment-calculator": {
    "name": "小児身長・体重 成長発達評価計算機",
    "description": "性別、年齢（0〜18歳または月齢）、身長・体重および最大6件の過去測定記録から、同年齢参考基準における身長・体重・BMIパーセンタイル帯（P3/P25/P50/P75/P97）と総合評価を算出。参考帯付きSVG成長曲線と1年後の推定成長レンジを表示（参考用であり医師の診断に代わるものではありません）"
  },
  "child-height-predictor": {
    "name": "子供身長予測ツール",
    "description": "両親の身長（cm/in切替）と子供の性別から両親身長中間値法および簡易Khamis-Roche法で成人予測身長と±8.5 cm範囲を算出。現在の年齢・身長を入力すると同年齢中央値との比較も可能（遺伝は一部であり医学的評価ではありません）"
  },
  "kids-lucky-money-allowance-planner": {
    "name": "お年玉・お小遣い年間マネープランナー",
    "description": "お子様1〜3人のお年玉と毎月のお小遣い、実消費割合、貯蓄・消費・寄付の3分割配分（合計100%検証）、預金金利（0〜5%）、年齢別（未就学/小学/中高）をもとに、年間総収入・配分内訳・年末残高・3年複利推移カーブ・3プラン比較・金融教育ヒントを算出（参考用）"
  },
  "family-red-packet-annual-planner": {
    "name": "世帯年間ご祝儀・お年玉収支プランナー",
    "description": "春節・お年玉、結婚式、出産祝い、進学祝い、誕生日などの年間イベントごとの支出・受取内訳と世帯手取り年収から、年間総支出・総収入・純支出・月平均・年収比 3%/5% 警告・種別別収支比較 SVG グラフ・節約/標準/ゆとり 3 ランク比較を算出（参考用）"
  },
  "qr-code-generator": {
    "name": "QRコード生成器（URL / Wi-Fi / vCard）",
    "description": "URL・テキスト・Wi-Fi 接続・電子名片 vCard の QR コードをブラウザ内で生成。誤り訂正レベル（L/M/Q/H）、サイズ（256/512/1024px）PNG 保存、SVG コードコピー、中央ロゴプレースホルダーに対応"
  },
  "barcode-generator": {
    "name": "バーコード生成器",
    "description": "Code 128・EAN-13（チェックディジット自動計算）・Code 39 のバーコードをリアルタイム生成。高さ・細バー幅・配色・文字表示を調整でき、PNG/SVG 保存や印刷に対応"
  },
  "svg-viewer": {
    "name": "SVG ビューアー＆エクスポーター",
    "description": "ブラウザ上で SVG コードを安全にリアルタイムプレビュー。25%〜400%拡大縮小、市松模様/白/黒背景切替、サイズ調整・1x/2x/4x PNG 出力、SVG ダウンロード、script/on* 除去に対応"
  },
  "svg-optimizer": {
    "name": "SVG 最適化・圧縮ツール",
    "description": "ブラウザ上で SVG コードを安全に軽量化・圧縮。コメントや空白・空属性・既定属性の削除、小数精度調整（0〜3桁）、セーフ/アグレッシブ切替（metadata・未使用 defs 削除、path 空白圧縮）、script/on* 自動除去と圧縮率比較に対応"
  },
  "image-compressor": {
    "name": "画像圧縮ツール",
    "description": "ブラウザ内 Canvas 完結のローカル画像一括圧縮ツール（サーバー送信なし）。JPEG/WebP/PNG 出力、透過画像の白背景塗りつぶし、目標サイズ自動画質調整、最大幅・高さリサイズ、EXIF 向き自動回転、スライダー＆並列比較プレビュー、個別ダウンロードに対応"
  },
  "aspect-ratio-calculator": {
    "name": "アスペクト比計算機",
    "description": "デザイン・動画制作向けのアスペクト比計算ツール：幅と高さから最簡整数比（GCD 約分・小数近似）を算出し、指定比率から目標の幅または高さを逆算。リアルタイム比率プレビュー、CSS aspect-ratio コード、16:9/4:3/21:9/1:1/9:16/3:2/2.39:1 のプリセット解像度・スケーリング表に対応"
  },
  "stopwatch": {
    "name": "ストップウォッチ",
    "description": "高精度タイムスタンプによる 10ms 精度のストップウォッチ。開始・一時停止・再開・リセット、ラップ計測と最速/最遅ハイライト、コピー、キーボード操作（Space/L/R）に対応"
  },
  "dice-roller": {
    "name": "ダイスロール＆コイントス",
    "description": "暗号論的乱数によるダイスロール・コイントスツール。D4/D6/D8/D10/D12/D20/D100（1–10個）、修正値、スペースキー操作、履歴・統計に対応"
  },
  "uuid-generator": {
    "name": "UUID ジェネレーター（v1 / v4）",
    "description": "ブラウザ完結の UUID v4（ランダム）および v1（タイムスタンプ＋ランダムノード）生成ツール。1〜100件一括生成、大文字・小文字/ハイフン切替、.txt 書き出し、直近20件の履歴に対応"
  },
  "nanoid-ulid-generator": {
    "name": "NanoID / ULID ジェネレーター",
    "description": "Web Crypto API によるローカル完結の NanoID（長さ・カスタム文字セット対応）＆標準26文字 ULID（Crockford Base32・単調増加・時刻指定対応）一括生成ツール。ULID タイムスタンプのリアルタイムデコードと .txt 書き出しに対応"
  }
}
};

export interface CountdownTranslation {
  subtitle: string;
  customDuration: string;
  hours: string;
  minutes: string;
  seconds: string;
  presetsLabel: string;
  presetMinute: string;
  start: string;
  pause: string;
  resume: string;
  reset: string;
  fullscreen: string;
  exitFullscreen: string;
  fullscreenHint: string;
  elapsedProgress: string;
  remaining: string;
  timeUpTitle: string;
  timeUpSubtitle: string;
  dismissAlert: string;
  restartTimer: string;
  dismissAnyHint: string;
  errInvalidNumber: string;
  errHoursRange: string;
  errMinutesRange: string;
  errSecondsRange: string;
  errZeroDuration: string;
}

export const countdownTranslations: Record<Language, CountdownTranslation> = {
  'zh-CN': {
    subtitle: '会议发言与活动倒计时',
    customDuration: '自定义时长',
    hours: '时 (0–23)',
    minutes: '分 (0–59)',
    seconds: '秒 (0–59)',
    presetsLabel: '快捷预设',
    presetMinute: '{n} 分钟',
    start: '开始',
    pause: '暂停',
    resume: '继续',
    reset: '重置',
    fullscreen: '全屏显示',
    exitFullscreen: '退出全屏',
    fullscreenHint: '按 Esc 或点击按钮退出大屏模式',
    elapsedProgress: '已过进度',
    remaining: '剩余时间',
    timeUpTitle: '时间到！',
    timeUpSubtitle: '倒计时已归零，提示音已播放',
    dismissAlert: '关闭提示',
    restartTimer: '重新计时',
    dismissAnyHint: '点击任意按钮或按 Esc 关闭',
    errInvalidNumber: '请输入有效的非负整数',
    errHoursRange: '小时须在 0–23 之间',
    errMinutesRange: '分钟须在 0–59 之间',
    errSecondsRange: '秒数须在 0–59 之间',
    errZeroDuration: '倒计时总时长须大于 0 秒',
  },
  'en-US': {
    subtitle: 'Meeting & Presentation Countdown',
    customDuration: 'Custom Duration',
    hours: 'Hours (0–23)',
    minutes: 'Minutes (0–59)',
    seconds: 'Seconds (0–59)',
    presetsLabel: 'Quick Presets',
    presetMinute: '{n} min',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    fullscreenHint: 'Press Esc or click button to exit fullscreen',
    elapsedProgress: 'Elapsed',
    remaining: 'Remaining',
    timeUpTitle: "Time's Up!",
    timeUpSubtitle: 'Countdown reached zero with 3 alert beeps',
    dismissAlert: 'Dismiss',
    restartTimer: 'Restart',
    dismissAnyHint: 'Click any button or press Esc to dismiss',
    errInvalidNumber: 'Please enter valid non-negative integers',
    errHoursRange: 'Hours must be between 0 and 23',
    errMinutesRange: 'Minutes must be between 0 and 59',
    errSecondsRange: 'Seconds must be between 0 and 59',
    errZeroDuration: 'Total duration must be greater than 0 seconds',
  },
  'ja-JP': {
    subtitle: '会議・プレゼン用カウントダウン',
    customDuration: 'カスタム時間',
    hours: '時間 (0–23)',
    minutes: '分 (0–59)',
    seconds: '秒 (0–59)',
    presetsLabel: 'クイック設定',
    presetMinute: '{n} 分',
    start: '開始',
    pause: '一時停止',
    resume: '再開',
    reset: 'リセット',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面を終了',
    fullscreenHint: 'Esc キーまたはボタンで全画面を終了',
    elapsedProgress: '経過',
    remaining: '残り',
    timeUpTitle: '時間です！',
    timeUpSubtitle: 'カウントダウンが終了しました',
    dismissAlert: '閉じる',
    restartTimer: 'もう一度',
    dismissAnyHint: 'いずれかのボタンまたは Esc キーで閉じる',
    errInvalidNumber: '0以上の整数を入力してください',
    errHoursRange: '時間は 0〜23 の範囲で入力してください',
    errMinutesRange: '分は 0〜59 の範囲で入力してください',
    errSecondsRange: '秒は 0〜59 の範囲で入力してください',
    errZeroDuration: '合計時間は 1 秒以上にしてください',
  },
};

export interface RegexTesterTranslation {
  title: string;
  description: string;
  presets: string;
  presetsHint: string;
  presetEmail: string;
  presetUrl: string;
  presetMobile: string;
  presetDate: string;
  presetIpv4: string;
  presetChinese: string;
  presetIdCard: string;
  pattern: string;
  patternPh: string;
  flagsLabel: string;
  flagDesc: Record<'g' | 'i' | 'm' | 's' | 'u' | 'y', string>;
  testText: string;
  testTextPh: string;
  clearText: string;
  highlight: string;
  legendTitle: string;
  fullMatchLabel: string;
  groupLabel: string;
  matches: string;
  matchUnit: string;
  noMatch: string;
  colNo: string;
  colMatch: string;
  colRange: string;
  colGroups: string;
  emptyMatch: string;
  undefinedGroup: string;
  replacement: string;
  replacementPh: string;
  replaceResult: string;
  errorTitle: string;
}

export const regexTesterTranslations: Record<Language, RegexTesterTranslation> = {
  'zh-CN': {
    title: '正则表达式测试器',
    description: '实时测试正则表达式，区分着色高亮捕获组，查看起止位置与替换结果',
    presets: '速查预设（点击一键填入表达式与示例文本）',
    presetsHint: '内置常用正则模板及对应示例文本',
    presetEmail: '邮箱',
    presetUrl: 'URL 链接',
    presetMobile: '中国手机号',
    presetDate: '日期（含捕获组）',
    presetIpv4: 'IPv4 地址',
    presetChinese: '中文字符',
    presetIdCard: '身份证号',
    pattern: '正则表达式',
    patternPh: '输入正则表达式...',
    flagsLabel: '修饰符',
    flagDesc: {
      g: '全局匹配',
      i: '忽略大小写',
      m: '多行模式',
      s: '点号匹配换行',
      u: 'Unicode 模式',
      y: '粘连匹配',
    },
    testText: '测试文本',
    testTextPh: '输入要匹配的文本，或点击上方速查预设一键填入示例...',
    clearText: '清空文本',
    highlight: '匹配高亮',
    legendTitle: '颜色图例',
    fullMatchLabel: '完整匹配',
    groupLabel: '捕获组',
    matches: '匹配结果',
    matchUnit: '个匹配',
    noMatch: '无匹配结果',
    colNo: '#',
    colMatch: '匹配内容',
    colRange: '起止位置',
    colGroups: '捕获组',
    emptyMatch: '空匹配',
    undefinedGroup: '未匹配',
    replacement: '替换文本',
    replacementPh: '输入替换内容，支持 $1、$& 等占位符...',
    replaceResult: '替换结果',
    errorTitle: '正则表达式无效',
  },
  'en-US': {
    title: 'Regex Tester',
    description: 'Test regular expressions in real time with color-coded capture groups, positions & replacement preview',
    presets: 'Quick Presets (Click to fill pattern & sample text)',
    presetsHint: 'Built-in common regex templates with sample text',
    presetEmail: 'Email',
    presetUrl: 'URL',
    presetMobile: 'Chinese Mobile',
    presetDate: 'Date (with groups)',
    presetIpv4: 'IPv4 Address',
    presetChinese: 'Chinese Characters',
    presetIdCard: 'Chinese ID Card',
    pattern: 'Regular Expression',
    patternPh: 'Enter a regular expression...',
    flagsLabel: 'Flags',
    flagDesc: {
      g: 'Global search',
      i: 'Case-insensitive',
      m: 'Multiline',
      s: 'Dotall (dot matches newline)',
      u: 'Unicode',
      y: 'Sticky',
    },
    testText: 'Test Text',
    testTextPh: 'Enter text to match against, or click a preset above to fill sample text...',
    clearText: 'Clear',
    highlight: 'Highlighted Matches',
    legendTitle: 'Color Legend',
    fullMatchLabel: 'Full Match',
    groupLabel: 'Group',
    matches: 'Matches',
    matchUnit: 'matches',
    noMatch: 'No matches found',
    colNo: '#',
    colMatch: 'Match',
    colRange: 'Start–End',
    colGroups: 'Capture Groups',
    emptyMatch: 'empty',
    undefinedGroup: 'unmatched',
    replacement: 'Replacement',
    replacementPh: 'Replacement text, supports $1, $& placeholders...',
    replaceResult: 'Replace Result',
    errorTitle: 'Invalid regular expression',
  },
  'ja-JP': {
    title: '正規表現テスター',
    description: '正規表現をリアルタイムでテストし、キャプチャグループを色分け表示・開始終了位置・置換結果を確認',
    presets: 'クイックプリセット（クリックで正規表現とサンプルを一括入力）',
    presetsHint: 'よく使う正規表現テンプレートとサンプルテキスト',
    presetEmail: 'メールアドレス',
    presetUrl: 'URL',
    presetMobile: '中国の携帯番号',
    presetDate: '日付（グループ付き）',
    presetIpv4: 'IPv4 アドレス',
    presetChinese: '中国語文字（漢字）',
    presetIdCard: '中国身分証番号',
    pattern: '正規表現',
    patternPh: '正規表現を入力...',
    flagsLabel: 'フラグ',
    flagDesc: {
      g: 'グローバル検索',
      i: '大文字・小文字を区別しない',
      m: '複数行モード',
      s: 'ドットが改行に一致',
      u: 'Unicode モード',
      y: 'スティッキー一致',
    },
    testText: 'テストテキスト',
    testTextPh: 'マッチさせたいテキストを入力、または上のプリセットをクリックしてサンプルを入力...',
    clearText: 'クリア',
    highlight: 'マッチのハイライト',
    legendTitle: 'カラー凡例',
    fullMatchLabel: '全体一致',
    groupLabel: 'グループ',
    matches: 'マッチ結果',
    matchUnit: '件の一致',
    noMatch: '一致するものがありません',
    colNo: '#',
    colMatch: 'マッチ内容',
    colRange: '開始–終了位置',
    colGroups: 'キャプチャグループ',
    emptyMatch: '空一致',
    undefinedGroup: '未一致',
    replacement: '置換文字列',
    replacementPh: '置換後の文字列（$1、$& が使用可能）...',
    replaceResult: '置換結果',
    errorTitle: '正規表現が無効です',
  },
};
