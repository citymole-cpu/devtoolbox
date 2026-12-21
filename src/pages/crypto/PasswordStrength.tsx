import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  analyzePassword,
  formatCombinations,
  formatCrackTime,
  type CrackScenarioId,
  type Lang,
  type RuleCheck,
  type StrengthLevel,
  type SuggestionCode,
  type WeakPatternType,
} from '../../lib/passwordStrength'
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'

const LEVEL_STYLES: Record<
  StrengthLevel,
  { bar: string; text: string; badge: string }
> = {
  'very-weak': {
    bar: 'bg-red-600',
    text: 'text-red-600 dark:text-red-400',
    badge: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  },
  weak: {
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
  },
  fair: {
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  strong: {
    bar: 'bg-blue-500',
    text: 'text-blue-600 dark:text-blue-400',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
  },
  'very-strong': {
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
}

const COPY: Record<
  Lang,
  {
    privacyBadge: string
    privacyDetail: string
    inputLabel: string
    inputPlaceholder: string
    show: string
    hide: string
    reset: string
    emptyTitle: string
    emptyDesc: string
    scoreTitle: string
    lengthLabel: string
    charsUnit: string
    poolSizeLabel: string
    charsetTypes: string
    rawEntropyLabel: string
    effectiveEntropyLabel: string
    entropyHint: string
    combinationsLabel: string
    combinationsHint: string
    crackTitle: string
    crackSubtitle: string
    weakTitle: string
    weakPenalty: (score: number, bits: number) => string
    weakMatched: (m: string) => string
    noWeakPatterns: string
    checksTitle: string
    suggestionsTitle: string
    levels: Record<StrengthLevel, string>
    scenarios: Record<CrackScenarioId, { name: string; rate: string; desc: string }>
    weakPatterns: Record<WeakPatternType, { title: string; desc: string }>
    checks: Record<RuleCheck['id'], { label: string; hint: string }>
    suggestions: Record<SuggestionCode, string>
  }
> = {
  'zh-CN': {
    privacyBadge: '本地计算，不上传',
    privacyDetail: '所有计算均在浏览器内存中完成，不发起任何网络请求，不写入 localStorage 或日志。',
    inputLabel: '输入待检测密码',
    inputPlaceholder: '输入任意密码实时评估强度、熵值与破解耗时...',
    show: '显示',
    hide: '隐藏',
    reset: '重置',
    emptyTitle: '请输入密码开始检测',
    emptyDesc:
      '输入密码后，工具将基于字符集大小估算信息熵与组合数，识别常见弱模式，并按 4 种攻击速度档位估算破解时间与改进建议。',
    scoreTitle: '综合强度评分',
    lengthLabel: '密码长度',
    charsUnit: '字符',
    poolSizeLabel: '字符集大小',
    charsetTypes: '类字符',
    rawEntropyLabel: '理论信息熵',
    effectiveEntropyLabel: '有效信息熵',
    entropyHint: '建议有效熵 ≥ 60 bit',
    combinationsLabel: '理论组合数',
    combinationsHint: '字符集大小 ^ 密码长度',
    crackTitle: '不同攻击场景破解耗时估算',
    crackSubtitle: '基于扣除弱模式后的有效熵估算（平均尝试一半密钥空间）',
    weakTitle: '检测到的弱模式',
    weakPenalty: (score, bits) => `-${score} 分 / -${bits} bit`,
    weakMatched: m => `命中片段：${m}`,
    noWeakPatterns: '未检测到常见弱密码、连续序列、键盘序列、重复字符或日期样式。',
    checksTitle: '安全规则检查',
    suggestionsTitle: '改进建议',
    levels: {
      'very-weak': '很弱',
      weak: '弱',
      fair: '一般',
      strong: '强',
      'very-strong': '极强',
    },
    scenarios: {
      'online-throttled': {
        name: '在线限速攻击',
        rate: '100 次/小时',
        desc: '登录接口有限流/锁定保护时的在线猜测',
      },
      'offline-slow-hash': {
        name: '离线慢哈希',
        rate: '10⁴ 次/秒',
        desc: '库表泄露且采用 bcrypt / Argon2 / scrypt',
      },
      'offline-fast-hash': {
        name: '离线快哈希（单 GPU）',
        rate: '10¹⁰ 次/秒',
        desc: '库表泄露且采用 MD5 / SHA-1 / SHA-256',
      },
      'gpu-cluster': {
        name: 'GPU 集群暴力破解',
        rate: '10¹³ 次/秒',
        desc: '大规模算力集群针对快速哈希的离线破解',
      },
    },
    weakPatterns: {
      'common-password': {
        title: '常见泄露弱密码',
        desc: '命中内置常见弱密码词表或其简单变体，会被字典攻击优先秒破。',
      },
      'digits-only': {
        title: '纯数字密码',
        desc: '仅包含 0-9 数字，字符集极小（仅 10 种），易被高速穷举。',
      },
      sequential: {
        title: '连续递增/递减序列',
        desc: '包含 abc、123、987 等连续字符序列，显著降低实际随机性。',
      },
      'keyboard-sequence': {
        title: '键盘相邻序列',
        desc: '包含 qwerty、asdf、1qaz2wsx 等键盘布局规律，易被模式规则猜中。',
      },
      repeated: {
        title: '重复字符或重复片段',
        desc: '存在连续重复字符（如 aaa）或重复短片段，有效搜索空间大幅缩小。',
      },
      'date-pattern': {
        title: '日期或年份样式',
        desc: '包含常见日期（如 19950101、2024-01-01）或年份，易被社工字典覆盖。',
      },
    },
    checks: {
      'len-8': { label: '长度至少 8 位', hint: '少于 8 位极易被暴力破解' },
      'len-12': { label: '长度达到 12 位', hint: '12 位以上强度明显提升' },
      'len-16': { label: '长度达到 16 位', hint: '16 位以上可更好抵御离线破解' },
      'has-upper': { label: '包含大写字母 (A-Z)', hint: '加入大写字母扩大字符集' },
      'has-lower': { label: '包含小写字母 (a-z)', hint: '加入小写字母扩大字符集' },
      'has-digit': { label: '包含数字 (0-9)', hint: '加入数字扩大字符集' },
      'has-symbol': { label: '包含特殊符号', hint: '加入 !@#$ 等符号提升熵值' },
      'no-common': { label: '不在常见弱密码词表中', hint: '常见泄露密码必须立即更换' },
      'no-sequential': { label: '无连续序列（如 abc / 123）', hint: '避免字母或数字连续排列' },
      'no-keyboard': { label: '无键盘相邻序列（如 qwerty）', hint: '避免按键盘顺序敲击' },
      'no-repeated': { label: '无连续重复字符（如 aaa）', hint: '避免重复字符或短片段' },
      'no-date': { label: '无明显日期或年份', hint: '避免使用生日、纪念日或年份' },
    },
    suggestions: {
      'avoid-common': '立即更换：该密码属于高频泄露弱密码，几乎瞬间可被字典攻破。',
      'avoid-digits-only': '不要使用纯数字密码，至少混合大小写字母与特殊符号。',
      'min-length-12': '将密码长度增加到至少 12 位（重要账号推荐 16 位以上）。',
      'min-length-16': '建议进一步增加到 16 位以上，或改用 4 个以上随机词组成的密码短语。',
      'add-uppercase': '加入大写字母（A-Z）以扩大字符空间。',
      'add-lowercase': '加入小写字母（a-z）以扩大字符空间。',
      'add-digits': '加入非连续数字（0-9）。',
      'add-symbols': '加入特殊符号（如 ! @ # $ % ^ & *）显著提高信息熵。',
      'avoid-sequential': '移除 abc、123、987 等连续递增或递减字符序列。',
      'avoid-keyboard': '移除 qwerty、asdfgh、1qaz2wsx 等键盘规律按键。',
      'avoid-repeated': '避免同一字符连续重复 3 次以上或重复相同片段。',
      'avoid-date': '避免在密码中嵌入生日、完整日期或 4 位年份。',
      'already-strong': '密码强度优秀！请配合密码管理器使用，避免在多个网站重复使用同一密码。',
    },
  },
  'en-US': {
    privacyBadge: 'Local only, never uploaded',
    privacyDetail:
      'All calculations run locally in browser memory. Zero network requests, zero localStorage, and zero logging.',
    inputLabel: 'Enter a password to check',
    inputPlaceholder: 'Type a password to estimate entropy, weak patterns, and crack time...',
    show: 'Show',
    hide: 'Hide',
    reset: 'Reset',
    emptyTitle: 'Enter a password to analyze',
    emptyDesc:
      'Estimates character pool size, bit entropy, total combinations, detects common weak patterns, and projects crack times across 4 attack tiers.',
    scoreTitle: 'Overall Strength Score',
    lengthLabel: 'Length',
    charsUnit: 'chars',
    poolSizeLabel: 'Charset Pool',
    charsetTypes: 'classes',
    rawEntropyLabel: 'Raw Entropy',
    effectiveEntropyLabel: 'Effective Entropy',
    entropyHint: 'Aim for ≥ 60 bits effective',
    combinationsLabel: 'Combinations',
    combinationsHint: 'Pool size ^ length',
    crackTitle: 'Estimated Time to Crack',
    crackSubtitle: 'Based on pattern-adjusted effective entropy (average 50% keyspace search)',
    weakTitle: 'Detected Weak Patterns',
    weakPenalty: (score, bits) => `-${score} pts / -${bits} bits`,
    weakMatched: m => `Matched: ${m}`,
    noWeakPatterns:
      'No common passwords, sequential runs, keyboard walks, repeated characters, or date patterns detected.',
    checksTitle: 'Security Checklist',
    suggestionsTitle: 'Improvement Suggestions',
    levels: {
      'very-weak': 'Very Weak',
      weak: 'Weak',
      fair: 'Fair',
      strong: 'Strong',
      'very-strong': 'Very Strong',
    },
    scenarios: {
      'online-throttled': {
        name: 'Online Throttled',
        rate: '100 / hour',
        desc: 'Rate-limited web login attempts',
      },
      'offline-slow-hash': {
        name: 'Offline Slow Hash',
        rate: '10⁴ / sec',
        desc: 'Leaked DB using bcrypt / Argon2 / scrypt',
      },
      'offline-fast-hash': {
        name: 'Offline Fast Hash (1 GPU)',
        rate: '10¹⁰ / sec',
        desc: 'Leaked DB using MD5 / SHA-1 / SHA-256',
      },
      'gpu-cluster': {
        name: 'GPU Cluster',
        rate: '10¹³ / sec',
        desc: 'Large cracking rig against fast hashes',
      },
    },
    weakPatterns: {
      'common-password': {
        title: 'Common Weak Password',
        desc: 'Matches a widely leaked password or trivial variant; cracked instantly by dictionaries.',
      },
      'digits-only': {
        title: 'Digits Only',
        desc: 'Uses only 0-9 (pool size 10), making brute-force enumeration very fast.',
      },
      sequential: {
        title: 'Sequential Characters',
        desc: 'Contains ascending/descending runs like abc, 123, or 987.',
      },
      'keyboard-sequence': {
        title: 'Keyboard Walk',
        desc: 'Contains adjacent QWERTY patterns like qwerty, asdf, or 1qaz2wsx.',
      },
      repeated: {
        title: 'Repeated Characters',
        desc: 'Contains 3+ repeated characters (aaa) or repeated chunks.',
      },
      'date-pattern': {
        title: 'Date or Year Pattern',
        desc: 'Contains a recognizable date (YYYYMMDD / YYYY-MM-DD) or 4-digit year.',
      },
    },
    checks: {
      'len-8': { label: 'At least 8 characters', hint: 'Under 8 characters is trivial to brute-force' },
      'len-12': { label: 'At least 12 characters', hint: '12+ characters significantly improves security' },
      'len-16': { label: 'At least 16 characters', hint: '16+ characters resists offline cracking' },
      'has-upper': { label: 'Uppercase letters (A-Z)', hint: 'Add uppercase to expand character pool' },
      'has-lower': { label: 'Lowercase letters (a-z)', hint: 'Add lowercase to expand character pool' },
      'has-digit': { label: 'Digits (0-9)', hint: 'Add numbers to expand character pool' },
      'has-symbol': { label: 'Special symbols', hint: 'Add symbols like !@#$ to boost entropy' },
      'no-common': { label: 'Not a common weak password', hint: 'Change immediately if on leaked lists' },
      'no-sequential': { label: 'No sequential runs (abc / 123)', hint: 'Avoid alphabetical or numeric sequences' },
      'no-keyboard': { label: 'No keyboard walks (qwerty)', hint: 'Avoid adjacent keyboard patterns' },
      'no-repeated': { label: 'No repeated characters (aaa)', hint: 'Avoid repeating the same character or chunk' },
      'no-date': { label: 'No obvious date or year', hint: 'Avoid birthdays, anniversaries, or years' },
    },
    suggestions: {
      'avoid-common': 'Replace immediately: this matches a top leaked password.',
      'avoid-digits-only': 'Avoid digits-only passwords; mix letters and symbols.',
      'min-length-12': 'Increase length to at least 12 characters (16+ recommended for key accounts).',
      'min-length-16': 'Consider extending to 16+ characters or a 4+ word random passphrase.',
      'add-uppercase': 'Add uppercase letters (A-Z).',
      'add-lowercase': 'Add lowercase letters (a-z).',
      'add-digits': 'Add non-sequential digits (0-9).',
      'add-symbols': 'Add special symbols (! @ # $ % ^ & *) to increase entropy.',
      'avoid-sequential': 'Remove sequential runs such as abc, 123, or 987.',
      'avoid-keyboard': 'Remove keyboard walk patterns such as qwerty or 1qaz2wsx.',
      'avoid-repeated': 'Avoid repeating characters (aaa) or repeated short patterns.',
      'avoid-date': 'Avoid embedding dates, birthdays, or 4-digit years.',
      'already-strong':
        'Great password! Use a password manager and never reuse it across multiple sites.',
    },
  },
  'ja-JP': {
    privacyBadge: 'ローカル計算・送信なし',
    privacyDetail:
      'すべての判定はブラウザ内のメモリで完結します。ネットワーク送信・localStorage 保存・ログ記録は一切行いません。',
    inputLabel: '判定するパスワードを入力',
    inputPlaceholder: 'パスワードを入力して強度・エントロピー・解読時間をリアルタイム確認...',
    show: '表示',
    hide: '非表示',
    reset: 'リセット',
    emptyTitle: 'パスワードを入力してください',
    emptyDesc:
      '文字種サイズからエントロピーと組み合わせ総数を算出し、弱いパターンを検出して 4 段階の攻撃速度で解読時間を推定します。',
    scoreTitle: '総合強度スコア',
    lengthLabel: '文字数',
    charsUnit: '文字',
    poolSizeLabel: '文字種プール',
    charsetTypes: '種',
    rawEntropyLabel: '理論エントロピー',
    effectiveEntropyLabel: '実効エントロピー',
    entropyHint: '実効 60 bit 以上を推奨',
    combinationsLabel: '組み合わせ総数',
    combinationsHint: '文字種プール ^ 文字数',
    crackTitle: '攻撃シナリオ別の推定解読時間',
    crackSubtitle: '弱いパターンの減点を反映した実効エントロピーから算出（平均 50% 探索）',
    weakTitle: '検出された弱いパターン',
    weakPenalty: (score, bits) => `-${score} 点 / -${bits} bit`,
    weakMatched: m => `該当箇所：${m}`,
    noWeakPatterns:
      'よく使われるパスワード、連続文字、キーボード配列、繰り返し、日付パターンは検出されませんでした。',
    checksTitle: 'セキュリティチェック項目',
    suggestionsTitle: '改善のアドバイス',
    levels: {
      'very-weak': '非常に弱い',
      weak: '弱い',
      fair: '普通',
      strong: '強い',
      'very-strong': '非常に強い',
    },
    scenarios: {
      'online-throttled': {
        name: 'オンライン制限付き攻撃',
        rate: '100 回/時間',
        desc: 'ログイン回数制限があるオンライン試行',
      },
      'offline-slow-hash': {
        name: 'オフライン低速ハッシュ',
        rate: '10⁴ 回/秒',
        desc: 'bcrypt / Argon2 / scrypt で保護された漏洩 DB',
      },
      'offline-fast-hash': {
        name: 'オフライン高速ハッシュ（単一 GPU）',
        rate: '10¹⁰ 回/秒',
        desc: 'MD5 / SHA-1 / SHA-256 の漏洩 DB',
      },
      'gpu-cluster': {
        name: 'GPU クラスター総当たり',
        rate: '10¹³ 回/秒',
        desc: '大規模 GPU クラスターによる高速ハッシュ解読',
      },
    },
    weakPatterns: {
      'common-password': {
        title: 'よくある脆弱なパスワード',
        desc: '頻出漏洩リストまたはその単純な変形に一致し、辞書攻撃で即座に突破されます。',
      },
      'digits-only': {
        title: '数字のみ',
        desc: '0-9 の 10 種類のみのため、総当たり攻撃に非常に弱くなります。',
      },
      sequential: {
        title: '連続する文字・数字',
        desc: 'abc や 123、987 のような連続シーケンスが含まれています。',
      },
      'keyboard-sequence': {
        title: 'キーボード配列パターン',
        desc: 'qwerty、asdf、1qaz2wsx などキーボード上で隣接する並びが含まれています。',
      },
      repeated: {
        title: '同じ文字・パターンの繰り返し',
        desc: 'aaa などの 3 連続文字や短い文字列の繰り返しがあります。',
      },
      'date-pattern': {
        title: '日付・西暦パターン',
        desc: '生年月日や YYYYMMDD・西暦 4 桁などの日付形式が含まれています。',
      },
    },
    checks: {
      'len-8': { label: '8 文字以上', hint: '8 文字未満は総当たりで容易に解読されます' },
      'len-12': { label: '12 文字以上', hint: '12 文字以上で強度が大きく向上します' },
      'len-16': { label: '16 文字以上', hint: '16 文字以上でオフライン解読への耐性が高まります' },
      'has-upper': { label: '英大文字 (A-Z) を含む', hint: '大文字を加えて文字種を増やしましょう' },
      'has-lower': { label: '英小文字 (a-z) を含む', hint: '小文字を加えて文字種を増やしましょう' },
      'has-digit': { label: '数字 (0-9) を含む', hint: '数字を加えて文字種を増やしましょう' },
      'has-symbol': { label: '記号を含む', hint: '!@#$ などの記号を加えるとエントロピーが上がります' },
      'no-common': { label: 'よくある脆弱パスワードでない', hint: '漏洩リストにある場合は直ちに変更してください' },
      'no-sequential': { label: '連続文字なし（abc / 123 など）', hint: '英数字の連続並びを避けましょう' },
      'no-keyboard': { label: 'キーボード配列なし（qwerty など）', hint: '隣接キーの並びを避けましょう' },
      'no-repeated': { label: '連続繰り返しなし（aaa など）', hint: '同じ文字や短い塊の繰り返しを避けましょう' },
      'no-date': { label: '日付・西暦パターンなし', hint: '誕生日や西暦の使用を避けましょう' },
    },
    suggestions: {
      'avoid-common': '直ちに変更してください：よく使われる漏洩パスワードに該当します。',
      'avoid-digits-only': '数字のみのパスワードを避け、英字や記号を混ぜてください。',
      'min-length-12': '12 文字以上に長くしてください（重要なアカウントは 16 文字以上推奨）。',
      'min-length-16': '16 文字以上にするか、ランダムな 4 語以上のパスフレーズを検討してください。',
      'add-uppercase': '英大文字 (A-Z) を追加してください。',
      'add-lowercase': '英小文字 (a-z) を追加してください。',
      'add-digits': '連続しない数字 (0-9) を追加してください。',
      'add-symbols': '記号 (! @ # $ % ^ & *) を追加してエントロピーを高めてください。',
      'avoid-sequential': 'abc、123、987 のような連続する並びを取り除いてください。',
      'avoid-keyboard': 'qwerty や 1qaz2wsx などのキーボード配列パターンを避けてください。',
      'avoid-repeated': '同じ文字の 3 連続以上や同じパターンの繰り返しを避けてください。',
      'avoid-date': '生年月日や西暦 4 桁などの日付を含めないでください。',
      'already-strong':
        '十分に強力なパスワードです！パスワードマネージャーで管理し、他サイトとの使い回しを避けてください。',
    },
  },
}

export default function PasswordStrength() {
  const { language } = useI18n()
  const lang: Lang = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[lang]

  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const analysis = useMemo(() => analyzePassword(password), [password])
  const levelStyle = LEVEL_STYLES[analysis.level]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy banner + Password Input */}
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label
              htmlFor="password-strength-input"
              className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4 text-brand-500" />
              {c.inputLabel}
            </label>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              {c.privacyBadge}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                id="password-strength-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={c.inputPlaceholder}
                autoComplete="new-password"
                spellCheck={false}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showPassword ? c.hide : c.show}</span>
              </button>
              <button
                type="button"
                onClick={() => setPassword('')}
                disabled={analysis.isEmpty}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{c.reset}</span>
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
            {c.privacyDetail}
          </p>
        </div>

        {/* Empty state */}
        {analysis.isEmpty && (
          <div className="card p-6 text-center sm:text-left">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1.5">
              {c.emptyTitle}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {c.emptyDesc}
            </p>
          </div>
        )}

        {/* Analysis results */}
        {!analysis.isEmpty && (
          <>
            {/* Score & Key Metrics */}
            <div className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {c.scoreTitle}
                </span>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${levelStyle.badge}`}
                  >
                    {c.levels[analysis.level]}
                  </span>
                  <span className={`text-3xl font-bold tabular-nums ${levelStyle.text}`}>
                    {analysis.score}
                    <span className="text-sm font-normal text-gray-400"> / 100</span>
                  </span>
                </div>
              </div>

              <div className="h-3 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${levelStyle.bar} transition-all duration-300`}
                  style={{ width: `${Math.max(analysis.score, 4)}%` }}
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                <div className="bg-gray-50 dark:bg-gray-900/70 rounded-lg p-3.5 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{c.lengthLabel}</div>
                  <div className="text-lg font-semibold mt-0.5 tabular-nums">
                    {analysis.length}{' '}
                    <span className="text-xs font-normal text-gray-400">{c.charsUnit}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {c.poolSizeLabel}: {analysis.charset.poolSize} ({analysis.charset.classCount}{' '}
                    {c.charsetTypes})
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-900/70 rounded-lg p-3.5 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {c.effectiveEntropyLabel}
                  </div>
                  <div className="text-lg font-semibold mt-0.5 tabular-nums">
                    {analysis.effectiveEntropyBits} bit
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{c.entropyHint}</div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-900/70 rounded-lg p-3.5 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {c.rawEntropyLabel}
                  </div>
                  <div className="text-lg font-semibold mt-0.5 tabular-nums">
                    {analysis.rawEntropyBits} bit
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    L × log₂({analysis.charset.poolSize})
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-900/70 rounded-lg p-3.5 border border-gray-200 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {c.combinationsLabel}
                  </div>
                  <div className="text-lg font-semibold mt-0.5 font-mono truncate">
                    {formatCombinations(
                      analysis.log10Combinations,
                      analysis.combinationsExact,
                      lang
                    )}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">{c.combinationsHint}</div>
                </div>
              </div>
            </div>

            {/* Crack Time 4 Tiers */}
            <div className="card p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold">{c.crackTitle}</h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{c.crackSubtitle}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {analysis.crackTimes.map(item => {
                  const info = c.scenarios[item.id]
                  const fastCrack = item.log10Seconds < 4 // < ~3 hours
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg p-4 border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/70 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          {info.name}
                        </div>
                        <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                          {info.rate}
                        </div>
                      </div>
                      <div
                        className={`text-base font-bold ${
                          fastCrack
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {formatCrackTime(item.log10Seconds, lang)}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
                        {info.desc}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Weak Patterns */}
            <div className="card p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle
                  className={`w-4 h-4 ${
                    analysis.weakPatterns.length > 0 ? 'text-amber-500' : 'text-emerald-500'
                  }`}
                />
                <h2 className="text-base font-semibold">{c.weakTitle}</h2>
              </div>

              {analysis.weakPatterns.length === 0 ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                  <Check className="w-4 h-4 flex-shrink-0" />
                  <span>{c.noWeakPatterns}</span>
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analysis.weakPatterns.map(wp => {
                    const info = c.weakPatterns[wp.type]
                    return (
                      <div
                        key={wp.type}
                        className="rounded-lg p-3.5 border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                            {info.title}
                          </span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                            {c.weakPenalty(wp.penaltyScore, wp.penaltyBits)}
                          </span>
                        </div>
                        <p className="text-xs text-amber-800/90 dark:text-amber-300/90 mt-1">
                          {info.desc}
                        </p>
                        {wp.matched && wp.type !== 'common-password' && (
                          <div className="text-xs font-mono text-amber-700 dark:text-amber-400 mt-1">
                            {c.weakMatched(wp.matched)}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Checklist + Suggestions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-5 sm:p-6">
                <h2 className="text-base font-semibold mb-4">{c.checksTitle}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {analysis.checks.map(chk => {
                    const info = c.checks[chk.id]
                    return (
                      <div key={chk.id} className="flex items-start gap-2 text-sm py-1">
                        {chk.passed ? (
                          <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                        ) : (
                          <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        )}
                        <div>
                          <div
                            className={
                              chk.passed
                                ? 'text-gray-700 dark:text-gray-300'
                                : 'text-gray-900 dark:text-gray-100 font-medium'
                            }
                          >
                            {info.label}
                          </div>
                          {!chk.passed && (
                            <div className="text-xs text-gray-400 mt-0.5">{info.hint}</div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="card p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold">{c.suggestionsTitle}</h2>
                </div>
                <ul className="space-y-2.5 text-sm text-gray-700 dark:text-gray-300">
                  {analysis.suggestions.map(code => (
                    <li key={code} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 flex-shrink-0" />
                      <span>{c.suggestions[code]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
