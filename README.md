# DevToolBox — Free Online Developer Toolbox (485 Tools)

> All-in-one free online developer toolbox: 485 browser-based tools across 11 categories for JSON, format conversion, encoding, encryption, code formatting, CSS layouts, text, images, networking, reference cheatsheets, and everyday utilities. 100% client-side — zero uploads, free to use, no sign-up required.

**Live site:** [https://zapbits.xyz/tools/](https://zapbits.xyz/tools/)

---

## Why DevToolBox

- **Private by design (zero upload)** — tool processing runs directly in your browser. Data you paste or select for JSON formatting, encoding, hashing, encryption, or image editing is not uploaded to a server.
- **485 tools in 11 categories** — one searchable hub instead of juggling a dozen bookmarks for formatters, converters, generators, calculators, and testers.
- **Fast fuzzy search** — press `Ctrl + K` (or `Cmd + K`) to jump to any of the 485 tools instantly.
- **Free, no sign-up** — open and use directly with no account or registration required.
- **Easy to self-host** — static Vite build with dark mode, responsive layout, and included Docker + Nginx setup.

## Popular tools

| What you need | Try |
|---|---|
| Format, validate & query JSON | [JSON Formatter](https://zapbits.xyz/tools/json/formatter/), [JSON Tree View](https://zapbits.xyz/tools/json/tree-view/), [JSONPath Query](https://zapbits.xyz/tools/json/path/), [JSON Diff](https://zapbits.xyz/tools/json/diff/) |
| Convert JSON to types & schemas | [JSON → TypeScript](https://zapbits.xyz/tools/json/to-typescript/), [JSON → Go Struct](https://zapbits.xyz/tools/json/to-go/), [JSON → Rust](https://zapbits.xyz/tools/json/json-to-rust/), [JSON → Zod](https://zapbits.xyz/tools/json/json-to-zod/), [JSON Schema](https://zapbits.xyz/tools/json/schema/) |
| DevOps & SQL converters | [docker run → Compose](https://zapbits.xyz/tools/convert/docker-run-to-compose/), [cURL → Code](https://zapbits.xyz/tools/convert/curl-to-code/), [SQL IN Clause](https://zapbits.xyz/tools/convert/sql-in-clause-generator/), [CSV → SQL INSERT](https://zapbits.xyz/tools/convert/csv-to-sql-insert-generator/), [.env → .env.example](https://zapbits.xyz/tools/convert/dotenv-example-generator/) |
| Encode & decode | [Base64](https://zapbits.xyz/tools/encode/base64/), [Base32 / Base58](https://zapbits.xyz/tools/encode/base32-base58/), [URL Encode](https://zapbits.xyz/tools/encode/url/), [HTML Entities](https://zapbits.xyz/tools/encode/html-entities/), [JWT Decoder](https://zapbits.xyz/tools/encode/jwt/) |
| Hash, encrypt & security | [MD5](https://zapbits.xyz/tools/crypto/md5/), [SHA Hash](https://zapbits.xyz/tools/crypto/sha/), [AES](https://zapbits.xyz/tools/crypto/aes/), [RSA](https://zapbits.xyz/tools/crypto/rsa/), [SRI Hash](https://zapbits.xyz/tools/crypto/sri-hash/), [TOTP](https://zapbits.xyz/tools/crypto/totp/), [bcrypt](https://zapbits.xyz/tools/crypto/bcrypt/) |
| Format & minify code | [HTML Formatter](https://zapbits.xyz/tools/format/html/), [CSS Formatter](https://zapbits.xyz/tools/format/css/), [JS Formatter](https://zapbits.xyz/tools/format/javascript/), [Code Minifier](https://zapbits.xyz/tools/format/minify/), [SQL Formatter](https://zapbits.xyz/tools/format/sql/) |
| Visual CSS layout generators | [Flexbox](https://zapbits.xyz/tools/css/flexbox/), [Grid](https://zapbits.xyz/tools/css/grid/), [Gradient](https://zapbits.xyz/tools/css/gradient-generator/), [Easing Curve](https://zapbits.xyz/tools/css/easing-generator/), [CSS clamp()](https://zapbits.xyz/tools/css/clamp-generator/) |
| Text, regex & AI helpers | [Regex Tester](https://zapbits.xyz/tools/text/regex-tester/), [Text Diff](https://zapbits.xyz/tools/text/diff/), [Markdown Preview](https://zapbits.xyz/tools/text/markdown/), [Word Counter](https://zapbits.xyz/tools/text/word-counter/), [LLM Token Counter](https://zapbits.xyz/tools/text/llm-token-counter/) |
| Images & SVG | [Image Crop](https://zapbits.xyz/tools/media/image-crop/), [Image Resize](https://zapbits.xyz/tools/media/image-resize/), [Image Compress](https://zapbits.xyz/tools/media/image-compress/), [EXIF Viewer](https://zapbits.xyz/tools/media/exif/), [SVG Optimizer](https://zapbits.xyz/tools/media/svg-optimizer/) |
| Network, SEO & configs | [HTTP Client](https://zapbits.xyz/tools/net/http-client/), [CIDR Calculator](https://zapbits.xyz/tools/net/cidr/), [Nginx Reverse Proxy](https://zapbits.xyz/tools/net/nginx-reverse-proxy-generator/), [CSP Header Generator](https://zapbits.xyz/tools/net/csp-header-generator/), [Sitemap Generator](https://zapbits.xyz/tools/net/sitemap-generator/) |
| Reference cheatsheets | [Git Commands](https://zapbits.xyz/tools/ref/git-commands/), [.gitignore Generator](https://zapbits.xyz/tools/ref/gitignore/), [HTTP Status Codes](https://zapbits.xyz/tools/ref/http-status/), [chmod Calculator](https://zapbits.xyz/tools/ref/chmod/), [Semver Checker](https://zapbits.xyz/tools/ref/semver-checker/) |
| Daily utilities | [Timestamp Converter](https://zapbits.xyz/tools/convert/timestamp/), [Cron Expression](https://zapbits.xyz/tools/misc/cron/), [QR Code Generator](https://zapbits.xyz/tools/misc/qr-code-generator/), [Color Picker](https://zapbits.xyz/tools/misc/color-picker/), [Unit Converter](https://zapbits.xyz/tools/misc/unit-converter/) |

Full catalog: **11 categories, 485 tools** — browse live at [zapbits.xyz/tools/](https://zapbits.xyz/tools/) or inspect [`src/lib/toolRegistry.ts`](src/lib/toolRegistry.ts).

## Categories

1. **JSON** (`json`, 15 tools) — [JSON Formatter](https://zapbits.xyz/tools/json/formatter/), [JSON Tree View](https://zapbits.xyz/tools/json/tree-view/), [JSONPath Query](https://zapbits.xyz/tools/json/path/), [JSON → Python](https://zapbits.xyz/tools/json/json-to-python/), [JSON → Zod](https://zapbits.xyz/tools/json/json-to-zod/)
2. **Format Conversion** (`convert`, 27 tools) — [JSON ↔ YAML](https://zapbits.xyz/tools/convert/json-yaml/), [JSON ↔ CSV](https://zapbits.xyz/tools/convert/json-csv/), [JSON → Excel](https://zapbits.xyz/tools/convert/json-to-excel/), [HTML → JSX](https://zapbits.xyz/tools/convert/html-jsx/), [Discord Timestamp](https://zapbits.xyz/tools/convert/discord-timestamp-generator/)
3. **Network & APIs** (`net`, 16 tools) — [WebSocket Tester](https://zapbits.xyz/tools/net/websocket/), [URL Parser](https://zapbits.xyz/tools/net/url-parser/), [UTM Builder](https://zapbits.xyz/tools/net/utm-builder/), [Meta Tags Generator](https://zapbits.xyz/tools/net/meta-tags/), [IPv6 Converter](https://zapbits.xyz/tools/net/ipv6-converter/)
4. **Encoding / Decoding** (`encode`, 8 tools) — [Base64](https://zapbits.xyz/tools/encode/base64/), [Base32 / Base58](https://zapbits.xyz/tools/encode/base32-base58/), [JWT Decoder](https://zapbits.xyz/tools/encode/jwt/), [JWT Generator](https://zapbits.xyz/tools/jwt/generator/), [Morse Code](https://zapbits.xyz/tools/encode/morse/)
5. **Crypto & Hashing** (`crypto`, 15 tools) — [HMAC](https://zapbits.xyz/tools/crypto/hmac/), [UUID Generator](https://zapbits.xyz/tools/crypto/uuid/), [Password Strength](https://zapbits.xyz/tools/crypto/password-strength/), [SRI Hash](https://zapbits.xyz/tools/crypto/sri-hash/), [NanoID / ULID](https://zapbits.xyz/tools/crypto/nanoid-ulid-generator/)
6. **Code Formatting** (`format`, 10 tools) — [HTML Formatter](https://zapbits.xyz/tools/format/html/), [CSS Formatter](https://zapbits.xyz/tools/format/css/), [JavaScript Formatter](https://zapbits.xyz/tools/format/javascript/), [Code Minifier](https://zapbits.xyz/tools/format/minify/), [XML Formatter](https://zapbits.xyz/tools/format/xml/)
7. **CSS Layout** (`css`, 8 tools) — [Flexbox Generator](https://zapbits.xyz/tools/css/flexbox/), [Grid Generator](https://zapbits.xyz/tools/css/grid/), [Gradient Generator](https://zapbits.xyz/tools/css/gradient-generator/), [Box Shadow Generator](https://zapbits.xyz/tools/css/box-shadow-generator/), [Color Palette Generator](https://zapbits.xyz/tools/css/color-palette-generator/)
8. **Text Processing** (`text`, 35 tools) — [Regex Tester](https://zapbits.xyz/tools/text/regex-tester/), [Text Diff](https://zapbits.xyz/tools/text/diff/), [Case Converter](https://zapbits.xyz/tools/text/case-converter/), [Word Counter](https://zapbits.xyz/tools/text/word-counter/), [Password Generator](https://zapbits.xyz/tools/text/password-generator/)
9. **Images & Media** (`media`, 28 tools) — [Image Crop](https://zapbits.xyz/tools/media/image-crop/), [Favicon Generator](https://zapbits.xyz/tools/media/favicon-gen/), [Barcode Generator](https://zapbits.xyz/tools/media/barcode-generator/), [Image → Base64](https://zapbits.xyz/tools/media/image-base64/), [SVG Optimizer](https://zapbits.xyz/tools/media/svg-optimizer/)
10. **Reference** (`ref`, 18 tools) — [Git Commands](https://zapbits.xyz/tools/ref/git-commands/), [Linux Commands](https://zapbits.xyz/tools/ref/linux-commands/), [HTTP Status Codes](https://zapbits.xyz/tools/ref/http-status/), [.gitignore Generator](https://zapbits.xyz/tools/ref/gitignore/), [chmod Calculator](https://zapbits.xyz/tools/ref/chmod/)
11. **Utilities & More** (`misc`, 305 tools — everyday helpers, calculators, browser games, virtual instruments, and hardware tests) — [Cron Expression](https://zapbits.xyz/tools/misc/cron/), [User-Agent Parser](https://zapbits.xyz/tools/misc/user-agent/), [Pomodoro Timer](https://zapbits.xyz/tools/misc/pomodoro-timer/), [Dead Pixel Test](https://zapbits.xyz/tools/misc/dead-pixel-test/), [Stylus Test](https://zapbits.xyz/tools/misc/stylus-test/)

## Self-host it

```bash
# Node.js >= 18
npm install
npm run dev      # local dev at http://localhost:5173

npm run build    # static output in dist/
```

Or with Docker (`Dockerfile` + `nginx.conf` included):

```bash
docker build -t devtoolbox:latest .
docker run -d -p 8080:80 --name devtoolbox-app devtoolbox:latest
```

Open `http://localhost:8080/`.

## Privacy

DevToolBox processes tool inputs locally in your browser. Data you paste or open in formatters, encoders, crypto utilities, and image tools is not uploaded to a backend server. No account or sign-up is required.

## Contributing

Found a bug or want to propose a tool? Open an issue or pull request — adding a tool requires registering it in `src/lib/toolRegistry.ts` and adding its page component.

---

## 中文简介

**DevToolBox** 是一个纯前端、零上传、免费、无需注册的在线开发者工具箱，目前共收录 **11 大分类、485 个工具**，全部在浏览器本地运行。

- **在线地址**：[https://zapbits.xyz/tools/](https://zapbits.xyz/tools/)
- **纯前端零上传**：格式化、编解码、加解密、正则测试、图片处理与各类换算均在本地浏览器完成，不上传服务器。
- **常用直达**：[JSON 格式化](https://zapbits.xyz/tools/json/formatter/) · [JSON → TypeScript](https://zapbits.xyz/tools/json/to-typescript/) · [JWT 解析](https://zapbits.xyz/tools/encode/jwt/) · [Base64 编解码](https://zapbits.xyz/tools/encode/base64/) · [正则表达式测试](https://zapbits.xyz/tools/text/regex-tester/) · [Timestamp 时间戳](https://zapbits.xyz/tools/convert/timestamp/) · [Cron 表达式](https://zapbits.xyz/tools/misc/cron/) · [二维码生成](https://zapbits.xyz/tools/misc/qr-code-generator/) · [图片压缩](https://zapbits.xyz/tools/media/image-compress/)
- **本地部署**：`npm install && npm run dev`；构建静态产物：`npm run build`（输出至 `dist/`），也可使用仓库内置的 `Dockerfile` 与 `nginx.conf` 容器化部署。

---

## Hire me

I build custom web tools, Telegram bots, and Chrome extensions. You can hire me on Fiverr: [fiverr.com/citymole](https://www.fiverr.com/citymole)

- [Fast online tool website or landing page](https://www.fiverr.com/citymole/build-a-fast-online-tool-website-or-landing-page-with-seo-basics)
- [Custom Telegram bot](https://www.fiverr.com/citymole/build-a-custom-telegram-bot-for-your-group-or-business)
- [Chrome extension development](https://www.fiverr.com/citymole/develop-a-chrome-extension-with-popup-content-script-and-options-page)
