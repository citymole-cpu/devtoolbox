import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_SAMPLE_BUFFER_SIZE,
  STANDARD_GRAVITY,
  alphaToCompassHeading,
  appendBoundedSample,
  classifyMotionState,
  computeMotionStats,
  computeOrientationStats,
  computeTiltBallPosition,
  detectSensorSupport,
  formatMetric,
  formatSensorReport,
  getCompassCardinal,
  getTiltDirection,
  normalizeMotion,
  normalizeOrientation,
  type CompassCardinal,
  type MotionSample,
  type MotionState,
  type OrientationSample,
  type PermissionOutcome,
  type TiltDirection,
} from '../../lib/gyroscopeTest'
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react'

interface RequestPermissionCtor {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

interface LocaleText {
  privacyNote: string
  startBtn: string
  requestAndStartBtn: string
  pauseBtn: string
  resumeBtn: string
  resetBtn: string
  copyReportBtn: string
  copiedBtn: string
  bufferLabel: string
  statusIdle: string
  statusListening: string
  statusPaused: string
  statusWaitingData: string
  statusDenied: string
  statusUnsupported: string
  statusError: string
  apiOrientationLabel: string
  apiMotionLabel: string
  httpsLabel: string
  permissionLabel: string
  available: string
  unavailable: string
  yes: string
  no: string
  permissionLabels: Record<PermissionOutcome | 'idle', string>
  unsupportedDesc: string
  insecureDesc: string
  iosPermissionDesc: string
  deniedDesc: string
  noDataDesktopHint: string
  noDataMobileHint: string
  tiltSectionTitle: string
  compassLabel: string
  orientationCardTitle: string
  orientationDesc: string
  alphaLabel: string
  betaLabel: string
  gammaLabel: string
  alphaHint: string
  betaHint: string
  gammaHint: string
  meanLabel: string
  peakLabel: string
  minLabel: string
  maxLabel: string
  samplesLabel: string
  absoluteLabel: string
  relativeLabel: string
  accelCardTitle: string
  accelLinearLabel: string
  accelGravityLabel: string
  accelMagnitudeLabel: string
  gravityMagnitudeLabel: string
  rotationRateTitle: string
  rotationMagnitudeLabel: string
  motionStateLabel: string
  tiltDirectionLabel: string
  motionSparklineTitle: string
  motionSparklineEmpty: string
  tiltDirections: Record<TiltDirection, string>
  motionStates: Record<MotionState, string>
  cardinals: Record<CompassCardinal, string>
  compatTitle: string
  compatItems: string[]
  tipsTitle: string
  tipsItems: string[]
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '零持久化：传感器读数与统计仅保留在当前页面内存中，不写入 localStorage，不上传任何数据。',
    startBtn: '开始测试',
    requestAndStartBtn: '授权并开始测试',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    resetBtn: '重置',
    copyReportBtn: '复制报告',
    copiedBtn: '已复制',
    bufferLabel: '采样缓冲',
    statusIdle: '待机中 — 点击「开始测试」读取传感器',
    statusListening: '正在实时监听传感器数据',
    statusPaused: '已暂停监听（当前读数保留在内存）',
    statusWaitingData: '已开启监听，正在等待设备返回传感器事件…',
    statusDenied: '传感器访问权限被拒绝',
    statusUnsupported: '当前浏览器不支持 DeviceOrientation / DeviceMotion',
    statusError: '请求传感器权限时发生错误',
    apiOrientationLabel: '方向传感器 API',
    apiMotionLabel: '运动传感器 API',
    httpsLabel: '安全上下文 (HTTPS)',
    permissionLabel: '授权状态',
    available: '可用',
    unavailable: '不可用',
    yes: '是',
    no: '否',
    permissionLabels: {
      idle: '未请求',
      granted: '已授权',
      denied: '已拒绝',
      not_required: '无需弹窗授权',
      unsupported: '不支持',
      error: '请求异常',
    },
    unsupportedDesc:
      '未检测到 DeviceOrientationEvent 或 DeviceMotionEvent 接口。请换用支持传感器 API 的现代手机浏览器访问。',
    insecureDesc:
      '当前页面不是安全上下文（HTTPS 或 localhost），大多数现代浏览器会屏蔽陀螺仪与加速度传感器事件。',
    iosPermissionDesc:
      '检测到当前环境需要用户手势授权（常见于 iOS Safari 13+）。请点击「授权并开始测试」按钮并在系统弹窗中允许「动作与方向访问」。',
    deniedDesc:
      '您已拒绝传感器访问权限。若要重新开启，请在浏览器设置或系统设置中清除本站点权限，或重启标签页后重试。',
    noDataDesktopHint:
      '暂未收到传感器读数。大多数桌面电脑和笔记本没有内置陀螺仪或加速度计（即使浏览器暴露了 API 接口也可能永远不会触发事件），建议使用手机浏览器扫码或直接打开本页测试。',
    noDataMobileHint:
      '已开启监听但暂未收到事件。请确认设备未处于低电量限制模式、浏览器已授予「动作与方向」权限，或轻轻晃动/倾斜手机再试。',
    tiltSectionTitle: '可视化倾斜水平仪与姿态预览',
    compassLabel: '罗盘方位',
    orientationCardTitle: '方向角（DeviceOrientation）',
    orientationDesc: 'alpha（航向 0–360°）、beta（前后倾角 -180–180°）、gamma（左右倾角 -90–90°）',
    alphaLabel: 'Alpha (Z 轴航向)',
    betaLabel: 'Beta (X 轴前后倾角)',
    gammaLabel: 'Gamma (Y 轴左右倾角)',
    alphaHint: '绕垂直屏幕方向旋转（逆时针递增）',
    betaHint: '平放为 0°，向上抬起屏幕顶部为正',
    gammaHint: '平放为 0°，向右倾斜为正，向左倾斜为负',
    meanLabel: '均值',
    peakLabel: '峰值',
    minLabel: '最小',
    maxLabel: '最大',
    samplesLabel: '采样数',
    absoluteLabel: '绝对北向参考',
    relativeLabel: '相对初始参考',
    accelCardTitle: '加速度计（DeviceMotion）',
    accelLinearLabel: '线性加速度（不含重力，m/s²）',
    accelGravityLabel: '含重力加速度（m/s²）',
    accelMagnitudeLabel: '线性合加速度 |a|',
    gravityMagnitudeLabel: '含重力合加速度 |g|',
    rotationRateTitle: '角速度（Gyroscope Rotation Rate, °/s）',
    rotationMagnitudeLabel: '合成角速度 |ω|',
    motionStateLabel: '运动状态',
    tiltDirectionLabel: '倾斜方向',
    motionSparklineTitle: '合加速度变化趋势（仅内存缓冲）',
    motionSparklineEmpty: '等待采集到运动传感器数据后自动绘制波形…',
    tiltDirections: {
      unknown: '未知',
      flat: '水平朝上',
      face_down: '水平朝下',
      forward: '向前倾斜',
      backward: '向后倾斜',
      left: '向左倾斜',
      right: '向右倾斜',
      forward_left: '左前倾斜',
      forward_right: '右前倾斜',
      backward_left: '左后倾斜',
      backward_right: '右后倾斜',
    },
    motionStates: {
      unknown: '未知',
      still: '静止',
      gentle: '轻微移动',
      moving: '移动中',
      intense: '剧烈运动 / 晃动',
    },
    cardinals: {
      N: '北',
      NE: '东北',
      E: '东',
      SE: '东南',
      S: '南',
      SW: '西南',
      W: '西',
      NW: '西北',
    },
    compatTitle: '平台与权限说明',
    compatItems: [
      'iOS 13+ Safari 要求在用户点击事件中调用 requestPermission() 并经弹窗同意后才会发送方向与运动数据。',
      'Android Chrome / Edge / Firefox 通常在 HTTPS 下直接可用，但部分机型或系统省电模式可能降低采样频率。',
      '桌面端浏览器大多虽然存在 API 定义，但缺少物理陀螺仪/加速度计，点击开始后收不到事件属正常现象。',
      '不同浏览器对 alpha 零点定义（绝对地磁北 vs. 相对打开方向）与重力坐标系符号可能略有差异。',
    ],
    tipsTitle: '使用建议',
    tipsItems: [
      '将手机平放在桌面可检查传感器零点漂移（静止时 beta/gamma 应接近 0°，|g| 应接近 9.81 m/s²）。',
      '缓慢前后、左右倾斜手机观察水平仪气泡与三轴读数是否平滑连续、无跳变或轴向反转。',
      '轻摇手机检查「运动状态」与合加速度峰值是否随之响应；测试完毕可点击「复制报告」导出纯文本。',
    ],
  },
  'en-US': {
    privacyNote:
      'Zero persistence: sensor readings and stats stay strictly in page memory — no localStorage writes, no data uploads.',
    startBtn: 'Start Test',
    requestAndStartBtn: 'Grant Permission & Start',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    resetBtn: 'Reset',
    copyReportBtn: 'Copy Report',
    copiedBtn: 'Copied',
    bufferLabel: 'Buffer',
    statusIdle: 'Idle — click Start Test to read sensors',
    statusListening: 'Listening to live sensor events',
    statusPaused: 'Paused (readings kept in memory)',
    statusWaitingData: 'Listening — waiting for sensor events from your device…',
    statusDenied: 'Sensor permission denied',
    statusUnsupported: 'DeviceOrientation / DeviceMotion is not supported in this browser',
    statusError: 'Error while requesting sensor permission',
    apiOrientationLabel: 'Orientation API',
    apiMotionLabel: 'Motion API',
    httpsLabel: 'Secure Context (HTTPS)',
    permissionLabel: 'Permission',
    available: 'Available',
    unavailable: 'Unavailable',
    yes: 'Yes',
    no: 'No',
    permissionLabels: {
      idle: 'Not requested',
      granted: 'Granted',
      denied: 'Denied',
      not_required: 'Not required',
      unsupported: 'Unsupported',
      error: 'Error',
    },
    unsupportedDesc:
      'Neither DeviceOrientationEvent nor DeviceMotionEvent was detected. Please open this page in a modern mobile browser with sensor support.',
    insecureDesc:
      'This page is not served in a secure context (HTTPS or localhost). Most modern browsers block motion and orientation events on insecure origins.',
    iosPermissionDesc:
      'Your browser requires an explicit user gesture to authorize motion sensors (common on iOS Safari 13+). Click "Grant Permission & Start" and allow access in the prompt.',
    deniedDesc:
      'Sensor access was denied. To re-enable it, reset site permissions in your browser/OS settings or reopen this page in a new tab.',
    noDataDesktopHint:
      'No sensor readings received yet. Most desktop PCs and laptops do not have a physical gyroscope or accelerometer (even if the API exists). Try opening this page on a smartphone.',
    noDataMobileHint:
      'No events received yet. Make sure Low Power Mode is not restricting sensors, Motion & Orientation access is allowed, and try gently tilting your device.',
    tiltSectionTitle: 'Visual Tilt Level & 3D Attitude Preview',
    compassLabel: 'Compass Heading',
    orientationCardTitle: 'Orientation (DeviceOrientation)',
    orientationDesc: 'alpha (yaw 0–360°), beta (front/back pitch -180–180°), gamma (left/right roll -90–90°)',
    alphaLabel: 'Alpha (Z-axis Yaw)',
    betaLabel: 'Beta (X-axis Pitch)',
    gammaLabel: 'Gamma (Y-axis Roll)',
    alphaHint: 'Rotation around vertical axis (counter-clockwise)',
    betaHint: '0° when flat; positive when top edge tilts up',
    gammaHint: '0° when flat; positive tilting right, negative tilting left',
    meanLabel: 'Mean',
    peakLabel: 'Peak',
    minLabel: 'Min',
    maxLabel: 'Max',
    samplesLabel: 'Samples',
    absoluteLabel: 'Absolute (compass north)',
    relativeLabel: 'Relative reference',
    accelCardTitle: 'Accelerometer (DeviceMotion)',
    accelLinearLabel: 'Linear Acceleration (excl. gravity, m/s²)',
    accelGravityLabel: 'Acceleration incl. Gravity (m/s²)',
    accelMagnitudeLabel: 'Linear Magnitude |a|',
    gravityMagnitudeLabel: 'Gravity Magnitude |g|',
    rotationRateTitle: 'Rotation Rate (Gyroscope, °/s)',
    rotationMagnitudeLabel: 'Angular Speed |ω|',
    motionStateLabel: 'Motion State',
    tiltDirectionLabel: 'Tilt Direction',
    motionSparklineTitle: 'Acceleration Magnitude Trend (in-memory buffer)',
    motionSparklineEmpty: 'Waiting for motion sensor samples to plot trend…',
    tiltDirections: {
      unknown: 'Unknown',
      flat: 'Flat (Face Up)',
      face_down: 'Face Down',
      forward: 'Tilted Forward',
      backward: 'Tilted Backward',
      left: 'Tilted Left',
      right: 'Tilted Right',
      forward_left: 'Forward-Left',
      forward_right: 'Forward-Right',
      backward_left: 'Backward-Left',
      backward_right: 'Backward-Right',
    },
    motionStates: {
      unknown: 'Unknown',
      still: 'Still',
      gentle: 'Gentle Motion',
      moving: 'Moving',
      intense: 'Intense / Shake',
    },
    cardinals: {
      N: 'N',
      NE: 'NE',
      E: 'E',
      SE: 'SE',
      S: 'S',
      SW: 'SW',
      W: 'W',
      NW: 'NW',
    },
    compatTitle: 'Platform & Permission Notes',
    compatItems: [
      'iOS 13+ Safari requires calling requestPermission() directly from a user tap and approving the system prompt.',
      'Android Chrome, Edge, and Firefox usually stream events over HTTPS without a prompt, though battery savers may throttle rate.',
      'Desktop browsers often expose the API constructors without physical hardware; receiving zero events on desktop is normal.',
      'Alpha origin (true north vs. relative heading) and gravity axis sign conventions can vary slightly across browsers.',
    ],
    tipsTitle: 'Quick Calibration Tips',
    tipsItems: [
      'Place your phone flat on a desk to inspect zero-bias drift (beta/gamma near 0°, |g| near 9.81 m/s²).',
      'Slowly pitch and roll the device to confirm the bubble and readouts respond smoothly without spikes or inverted axes.',
      'Gently shake the device to verify motion state transitions and peak magnitude, then copy a plain-text report if needed.',
    ],
  },
  'ja-JP': {
    privacyNote:
      '永続化なし：センサー値と統計はページ内のメモリ上でのみ処理し、localStorage 保存や外部送信は一切行いません。',
    startBtn: 'テスト開始',
    requestAndStartBtn: '許可してテスト開始',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    resetBtn: 'リセット',
    copyReportBtn: 'レポートをコピー',
    copiedBtn: 'コピーしました',
    bufferLabel: 'バッファ',
    statusIdle: '待機中 —「テスト開始」をクリックしてセンサーを読み取ります',
    statusListening: 'センサーデータをリアルタイム受信中',
    statusPaused: '一時停止中（現在の値はメモリ内に保持）',
    statusWaitingData: '受信待機中 — デバイスからのセンサーイベントを待っています…',
    statusDenied: 'センサーアクセス権限が拒否されました',
    statusUnsupported: 'このブラウザは DeviceOrientation / DeviceMotion に対応していません',
    statusError: 'センサー権限のリクエスト中にエラーが発生しました',
    apiOrientationLabel: '方向センサー API',
    apiMotionLabel: 'モーションセンサー API',
    httpsLabel: 'セキュア接続 (HTTPS)',
    permissionLabel: '権限状態',
    available: '利用可能',
    unavailable: '未対応',
    yes: 'はい',
    no: 'いいえ',
    permissionLabels: {
      idle: '未要求',
      granted: '許可済み',
      denied: '拒否',
      not_required: '事前許可不要',
      unsupported: '未対応',
      error: 'エラー',
    },
    unsupportedDesc:
      'DeviceOrientationEvent および DeviceMotionEvent が検出されませんでした。センサー対応の最新スマートフォンブラウザでお試しください。',
    insecureDesc:
      'このページはセキュアコンテキスト（HTTPS または localhost）ではないため、多くの最新ブラウザでセンサーがブロックされます。',
    iosPermissionDesc:
      'この環境ではユーザー操作による明示的な許可が必要です（iOS Safari 13+ など）。「許可してテスト開始」を押し、確認ダイアログで許可してください。',
    deniedDesc:
      'センサーへのアクセスが拒否されました。再有効化するにはブラウザ設定でサイト権限をリセットするか、新しいタブで開き直してください。',
    noDataDesktopHint:
      'まだセンサー値を受信できていません。ほとんどの PC には物理的なジャイロ／加速度センサーが非搭載のため（API が存在してもイベントが発生しない場合があります）、スマートフォンブラウザでの確認を推奨します。',
    noDataMobileHint:
      'イベントがまだ届いていません。省電力モードや「モーションと方向」権限を確認し、端末を軽く傾けてみてください。',
    tiltSectionTitle: '傾斜水準器・3D 姿勢プレビュー',
    compassLabel: 'コンパス方位',
    orientationCardTitle: '姿勢角（DeviceOrientation）',
    orientationDesc: 'alpha（方位 0〜360°）、beta（前後傾き -180〜180°）、gamma（左右傾き -90〜90°）',
    alphaLabel: 'Alpha（Z軸 方位）',
    betaLabel: 'Beta（X軸 前後）',
    gammaLabel: 'Gamma（Y軸 左右）',
    alphaHint: '画面に垂直な軸の回転（反時計回りに増加）',
    betaHint: '水平で 0°、上端を持ち上げると正',
    gammaHint: '水平で 0°、右に傾けると正・左で負',
    meanLabel: '平均',
    peakLabel: 'ピーク',
    minLabel: '最小',
    maxLabel: '最大',
    samplesLabel: 'サンプル数',
    absoluteLabel: '絶対方位参照',
    relativeLabel: '相対参照',
    accelCardTitle: '加速度計（DeviceMotion）',
    accelLinearLabel: '線形加速度（重力除く、m/s²）',
    accelGravityLabel: '重力込み加速度（m/s²）',
    accelMagnitudeLabel: '線形合成加速度 |a|',
    gravityMagnitudeLabel: '重力込み合成加速度 |g|',
    rotationRateTitle: '角速度（Gyroscope, °/s）',
    rotationMagnitudeLabel: '合成角速度 |ω|',
    motionStateLabel: '動作状態',
    tiltDirectionLabel: '傾き方向',
    motionSparklineTitle: '合成加速度トレンド（メモリ内バッファ）',
    motionSparklineEmpty: 'モーションセンサーのサンプルが届くと波形を描画します…',
    tiltDirections: {
      unknown: '不明',
      flat: '水平（上向き）',
      face_down: '水平（下向き）',
      forward: '前に傾斜',
      backward: '後ろに傾斜',
      left: '左に傾斜',
      right: '右に傾斜',
      forward_left: '左前へ傾斜',
      forward_right: '右前へ傾斜',
      backward_left: '左後ろへ傾斜',
      backward_right: '右後ろへ傾斜',
    },
    motionStates: {
      unknown: '不明',
      still: '静止',
      gentle: '軽い動き',
      moving: '移動中',
      intense: '強い揺れ・動作',
    },
    cardinals: {
      N: '北',
      NE: '北東',
      E: '東',
      SE: '南東',
      S: '南',
      SW: '南西',
      W: '西',
      NW: '北西',
    },
    compatTitle: '対応環境・権限について',
    compatItems: [
      'iOS 13+ の Safari ではボタン操作内で requestPermission() を呼び出し、システムダイアログで許可する必要があります。',
      'Android Chrome / Edge / Firefox では通常 HTTPS 下で自動利用できますが、省電力モード等で頻度が落ちる場合があります。',
      'デスクトップブラウザでは API が定義されていてもハードウェア非搭載で値が届かないのが一般的です。',
      'alpha の基準（真北 vs. 相対角度）や重力軸の符号はブラウザにより若干異なる場合があります。',
    ],
    tipsTitle: '確認のコツ',
    tipsItems: [
      '端末を机に水平に置いてゼロ点ドリフトを確認できます（静止時は beta/gamma が 0° 付近、|g| が 9.81 m/s² 付近）。',
      'ゆっくり前後・左右に傾け、水準器の気泡と数値が滑らかに追従するか確認してください。',
      '軽く振って「動作状態」と最大加速度の反応を確認し、必要に応じてレポートをコピーできます。',
    ],
  },
}

const BUFFER_OPTIONS = [30, 60, 120, 240] as const

function AxisBar({
  value,
  min,
  max,
  centerZero = false,
  colorClass,
}: {
  value: number | null
  min: number
  max: number
  centerZero?: boolean
  colorClass: string
}) {
  const pct =
    value === null ? 0 : Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))

  if (centerZero) {
    const isPos = (value ?? 0) >= 0
    const widthPct = value === null ? 0 : Math.abs(pct - 50)
    const leftPct = isPos ? 50 : pct
    return (
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className="absolute left-1/2 top-0 h-full w-px bg-gray-300 dark:bg-gray-600" />
        <div
          className={`absolute top-0 h-full rounded-full transition-all duration-75 ${colorClass}`}
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
        />
      </div>
    )
  }

  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
      <div
        className={`h-full rounded-full transition-all duration-75 ${colorClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

function MagnitudeSparkline({ samples, emptyText }: { samples: MotionSample[]; emptyText: string }) {
  const points = useMemo(
    () =>
      samples
        .map(s => s.effectiveLinearMagnitude)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
    [samples],
  )

  if (points.length < 2) {
    return (
      <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 px-3 text-center">
        {emptyText}
      </div>
    )
  }

  const width = 480
  const height = 104
  const pad = 8
  const maxVal = Math.max(2, ...points) * 1.1
  const stepX = (width - pad * 2) / Math.max(1, points.length - 1)

  const coords = points.map((v, i) => {
    const x = pad + i * stepX
    const y = height - pad - (v / maxVal) * (height - pad * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const polyline = coords.join(' ')
  const area = `${pad},${height - pad} ${polyline} ${(pad + (points.length - 1) * stepX).toFixed(1)},${height - pad}`

  return (
    <div className="w-full overflow-hidden rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-24"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke="currentColor"
          className="text-gray-200 dark:text-gray-800"
          strokeWidth="1"
        />
        <line
          x1={pad}
          y1={height / 2}
          x2={width - pad}
          y2={height / 2}
          stroke="currentColor"
          className="text-gray-200 dark:text-gray-800"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <polygon points={area} className="fill-brand-500/15" />
        <polyline
          points={polyline}
          fill="none"
          stroke="currentColor"
          className="text-brand-600 dark:text-brand-400"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400 px-1">
        <span>0 m/s²</span>
        <span>
          max {formatMetric(Math.max(...points), 2)} m/s² ({points.length})
        </span>
      </div>
    </div>
  )
}

export default function GyroscopeTest() {
  const { language } = useI18n()
  const t = LOCALE_TEXT[language]

  const support = useMemo(() => detectSensorSupport(), [])
  const hasAnyApi = support.hasDeviceOrientation || support.hasDeviceMotion

  const [isListening, setIsListening] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [permission, setPermission] = useState<PermissionOutcome | 'idle'>(() =>
    !hasAnyApi ? 'unsupported' : support.requiresPermission ? 'idle' : 'not_required',
  )
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [waitingTimeoutHit, setWaitingTimeoutHit] = useState(false)
  const [bufferSize, setBufferSize] = useState<number>(DEFAULT_SAMPLE_BUFFER_SIZE)
  const [copied, setCopied] = useState(false)

  const [latestOrientation, setLatestOrientation] = useState<OrientationSample | null>(null)
  const [latestMotion, setLatestMotion] = useState<MotionSample | null>(null)
  const [orientationBuffer, setOrientationBuffer] = useState<OrientationSample[]>([])
  const [motionBuffer, setMotionBuffer] = useState<MotionSample[]>([])

  const bufferSizeRef = useRef(bufferSize)
  bufferSizeRef.current = bufferSize
  const pausedRef = useRef(isPaused)
  pausedRef.current = isPaused
  const gotDataRef = useRef(false)
  const waitTimerRef = useRef<number | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const clearWaitTimer = useCallback(() => {
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current)
      waitTimerRef.current = null
    }
  }, [])

  const detachListeners = useCallback(() => {
    clearWaitTimer()
    if (typeof window === 'undefined') return
    if (orientationHandlerRef.current) {
      window.removeEventListener('deviceorientation', orientationHandlerRef.current)
      orientationHandlerRef.current = null
    }
    if (motionHandlerRef.current) {
      window.removeEventListener('devicemotion', motionHandlerRef.current)
      motionHandlerRef.current = null
    }
  }, [clearWaitTimer])

  const orientationHandlerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null)
  const motionHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null)

  const attachListeners = useCallback(() => {
    if (typeof window === 'undefined') return
    detachListeners()
    gotDataRef.current = false
    setWaitingTimeoutHit(false)

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (pausedRef.current) return
      const sample = normalizeOrientation(
        {
          alpha: event.alpha,
          beta: event.beta,
          gamma: event.gamma,
          absolute: event.absolute,
        },
        Date.now(),
      )
      if (!sample) return
      if (!gotDataRef.current) {
        gotDataRef.current = true
        setWaitingTimeoutHit(false)
        clearWaitTimer()
      }
      setLatestOrientation(sample)
      setOrientationBuffer(prev => appendBoundedSample(prev, sample, bufferSizeRef.current))
    }

    const onMotion = (event: DeviceMotionEvent) => {
      if (pausedRef.current) return
      const sample = normalizeMotion(
        {
          acceleration: event.acceleration,
          accelerationIncludingGravity: event.accelerationIncludingGravity,
          rotationRate: event.rotationRate,
          interval: event.interval,
        },
        Date.now(),
      )
      if (!sample) return
      if (!gotDataRef.current) {
        gotDataRef.current = true
        setWaitingTimeoutHit(false)
        clearWaitTimer()
      }
      setLatestMotion(sample)
      setMotionBuffer(prev => appendBoundedSample(prev, sample, bufferSizeRef.current))
    }

    if (support.hasDeviceOrientation) {
      orientationHandlerRef.current = onOrientation
      window.addEventListener('deviceorientation', onOrientation)
    }
    if (support.hasDeviceMotion) {
      motionHandlerRef.current = onMotion
      window.addEventListener('devicemotion', onMotion)
    }

    setIsListening(true)
    setIsPaused(false)
    waitTimerRef.current = window.setTimeout(() => {
      if (!gotDataRef.current) {
        setWaitingTimeoutHit(true)
      }
    }, 2500)
  }, [clearWaitTimer, detachListeners, support.hasDeviceMotion, support.hasDeviceOrientation])

  useEffect(() => {
    return () => {
      detachListeners()
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [detachListeners])

  const handleStart = useCallback(async () => {
    if (!hasAnyApi) {
      setPermission('unsupported')
      return
    }
    setErrorMsg(null)

    try {
      const orientationCtor = (
        window as unknown as { DeviceOrientationEvent?: RequestPermissionCtor }
      ).DeviceOrientationEvent
      const motionCtor = (window as unknown as { DeviceMotionEvent?: RequestPermissionCtor })
        .DeviceMotionEvent

      let anyGranted = false
      let anyDenied = false
      let prompted = false

      if (typeof orientationCtor?.requestPermission === 'function') {
        prompted = true
        const res = await orientationCtor.requestPermission()
        if (res === 'granted') anyGranted = true
        else anyDenied = true
      }

      if (typeof motionCtor?.requestPermission === 'function') {
        prompted = true
        const res = await motionCtor.requestPermission()
        if (res === 'granted') anyGranted = true
        else anyDenied = true
      }

      if (prompted) {
        if (anyGranted) {
          setPermission('granted')
          attachListeners()
        } else if (anyDenied) {
          setPermission('denied')
          detachListeners()
          setIsListening(false)
        }
        return
      }

      setPermission('not_required')
      attachListeners()
    } catch (err) {
      setPermission('error')
      setErrorMsg(err instanceof Error ? err.message : String(err))
      detachListeners()
      setIsListening(false)
    }
  }, [attachListeners, detachListeners, hasAnyApi])

  const handleTogglePause = useCallback(() => {
    setIsPaused(prev => !prev)
  }, [])

  const handleReset = useCallback(() => {
    setLatestOrientation(null)
    setLatestMotion(null)
    setOrientationBuffer([])
    setMotionBuffer([])
    setErrorMsg(null)
    setWaitingTimeoutHit(false)
    gotDataRef.current = false
  }, [])

  const handleBufferSizeChange = useCallback((size: number) => {
    setBufferSize(size)
    setOrientationBuffer(prev => (prev.length > size ? prev.slice(prev.length - size) : prev))
    setMotionBuffer(prev => (prev.length > size ? prev.slice(prev.length - size) : prev))
  }, [])

  const orientationStats = useMemo(
    () => computeOrientationStats(orientationBuffer),
    [orientationBuffer],
  )
  const motionStats = useMemo(() => computeMotionStats(motionBuffer), [motionBuffer])

  const tiltDirection = useMemo(
    () => getTiltDirection(latestOrientation?.beta ?? null, latestOrientation?.gamma ?? null),
    [latestOrientation],
  )
  const compassHeading = useMemo(
    () => alphaToCompassHeading(latestOrientation?.alpha ?? null),
    [latestOrientation],
  )
  const compassCardinal = useMemo(() => getCompassCardinal(compassHeading), [compassHeading])
  const compassLabel =
    compassHeading !== null && compassCardinal
      ? `${formatMetric(compassHeading, 0)}° ${t.cardinals[compassCardinal]}`
      : '—'

  const motionState = useMemo(
    () =>
      classifyMotionState({
        linearMagnitude: latestMotion?.linearMagnitude,
        gravityMagnitude: latestMotion?.gravityMagnitude,
        rotationRateMagnitude: latestMotion?.rotationRateMagnitude,
      }),
    [latestMotion],
  )

  const ballPos = useMemo(
    () => computeTiltBallPosition(latestOrientation?.beta ?? null, latestOrientation?.gamma ?? null),
    [latestOrientation],
  )

  const hasData = latestOrientation !== null || latestMotion !== null
  const totalSamples = Math.max(orientationBuffer.length, motionBuffer.length)

  const statusText = useMemo(() => {
    if (!hasAnyApi) return t.statusUnsupported
    if (permission === 'denied') return t.statusDenied
    if (permission === 'error') return `${t.statusError}${errorMsg ? `: ${errorMsg}` : ''}`
    if (!isListening) return t.statusIdle
    if (isPaused) return t.statusPaused
    if (!hasData) return t.statusWaitingData
    return t.statusListening
  }, [errorMsg, hasAnyApi, hasData, isListening, isPaused, permission, t])

  const handleCopyReport = useCallback(async () => {
    const report = formatSensorReport({
      locale: language,
      timestampIso: new Date().toISOString(),
      support,
      permission,
      orientation: latestOrientation,
      motion: latestMotion,
      orientationStats,
      motionStats,
      tiltDirectionLabel: t.tiltDirections[tiltDirection],
      motionStateLabel: t.motionStates[motionState],
      compassLabel,
      sampleCount: totalSamples,
    })
    try {
      await navigator.clipboard.writeText(report)
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback: temporary textarea copy without persisting anything.
      const ta = document.createElement('textarea')
      ta.value = report
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        setCopied(true)
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
      } finally {
        document.body.removeChild(ta)
      }
    }
  }, [
    compassLabel,
    language,
    latestMotion,
    latestOrientation,
    motionState,
    motionStats,
    orientationStats,
    permission,
    support,
    t.motionStates,
    t.tiltDirections,
    tiltDirection,
    totalSamples,
  ])

  const motionBadgeClass =
    motionState === 'still'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
      : motionState === 'gentle'
        ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
        : motionState === 'moving'
          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
          : motionState === 'intense'
            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
            : 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'

  const phoneTransform = `perspective(420px) rotateX(${Math.max(-65, Math.min(65, latestOrientation?.beta ?? 0))}deg) rotateY(${Math.max(-65, Math.min(65, -(latestOrientation?.gamma ?? 0)))}deg) rotateZ(${latestOrientation?.alpha ? -((latestOrientation.alpha) % 360) : 0}deg)`

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Capability & Status Banner */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              {!hasAnyApi || permission === 'denied' || permission === 'error' ? (
                <XCircle className="w-5 h-5 mt-0.5 text-rose-500 flex-shrink-0" />
              ) : isListening && hasData && !isPaused ? (
                <CheckCircle2 className="w-5 h-5 mt-0.5 text-emerald-500 flex-shrink-0" />
              ) : (
                <Compass className="w-5 h-5 mt-0.5 text-brand-500 flex-shrink-0" />
              )}
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">{statusText}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-gray-600 dark:text-gray-400">
                  <span>
                    {t.apiOrientationLabel}:{' '}
                    <strong
                      className={
                        support.hasDeviceOrientation
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {support.hasDeviceOrientation ? t.available : t.unavailable}
                    </strong>
                  </span>
                  <span>
                    {t.apiMotionLabel}:{' '}
                    <strong
                      className={
                        support.hasDeviceMotion
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {support.hasDeviceMotion ? t.available : t.unavailable}
                    </strong>
                  </span>
                  <span>
                    {t.httpsLabel}:{' '}
                    <strong
                      className={
                        support.isSecureContext
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }
                    >
                      {support.isSecureContext ? t.yes : t.no}
                    </strong>
                  </span>
                  <span>
                    {t.permissionLabel}:{' '}
                    <strong className="text-gray-900 dark:text-gray-100">
                      {t.permissionLabels[permission]}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {!isListening ? (
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!hasAnyApi}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  <span>{support.requiresPermission ? t.requestAndStartBtn : t.startBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-brand-700"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{isPaused ? t.resumeBtn : t.pauseBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.resetBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copied ? t.copiedBtn : t.copyReportBtn}</span>
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800/70 dark:text-gray-300">
                <span>{t.bufferLabel}</span>
                <select
                  value={bufferSize}
                  onChange={e => handleBufferSizeChange(Number(e.target.value))}
                  className="bg-transparent font-mono font-medium text-gray-900 focus:outline-none dark:text-gray-100"
                >
                  {BUFFER_OPTIONS.map(opt => (
                    <option key={opt} value={opt} className="bg-white dark:bg-gray-900">
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Contextual hints */}
          {!hasAnyApi && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{t.unsupportedDesc}</span>
            </div>
          )}

          {hasAnyApi && !support.isSecureContext && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{t.insecureDesc}</span>
            </div>
          )}

          {hasAnyApi && support.requiresPermission && permission === 'idle' && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{t.iosPermissionDesc}</span>
            </div>
          )}

          {permission === 'denied' && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{t.deniedDesc}</span>
            </div>
          )}

          {isListening && !hasData && waitingTimeoutHit && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{support.isMobileHint ? t.noDataMobileHint : t.noDataDesktopHint}</span>
            </div>
          )}
        </div>

        {/* Visual Tilt Level + Orientation Readouts */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Spirit level + 3D preview */}
          <div className="lg:col-span-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Compass className="w-4 h-4 text-brand-500" />
                {t.tiltSectionTitle}
              </h2>
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                {t.tiltDirections[tiltDirection]}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4 items-center">
              {/* SVG Spirit Level */}
              <div className="flex flex-col items-center">
                <svg
                  viewBox="0 0 180 180"
                  className="w-44 h-44 text-gray-300 dark:text-gray-700"
                  aria-label={t.tiltSectionTitle}
                >
                  <circle
                    cx="90"
                    cy="90"
                    r="82"
                    className="fill-gray-50 dark:fill-gray-950"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <circle
                    cx="90"
                    cy="90"
                    r="54"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <circle cx="90" cy="90" r="24" fill="none" stroke="currentColor" strokeWidth="1" />
                  <line x1="8" y1="90" x2="172" y2="90" stroke="currentColor" strokeWidth="1" />
                  <line x1="90" y1="8" x2="90" y2="172" stroke="currentColor" strokeWidth="1" />
                  {/* Bubble */}
                  <circle
                    cx={90 + ballPos.x * 66}
                    cy={90 + ballPos.y * 66}
                    r="12"
                    className={
                      tiltDirection === 'flat'
                        ? 'fill-emerald-500/90 transition-all duration-75'
                        : 'fill-brand-500/90 transition-all duration-75'
                    }
                  />
                  <circle
                    cx={90 + ballPos.x * 66 - 3.5}
                    cy={90 + ballPos.y * 66 - 3.5}
                    r="3.2"
                    className="fill-white/70 transition-all duration-75"
                  />
                </svg>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {t.compassLabel}:{' '}
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {compassLabel}
                  </span>
                </div>
              </div>

              {/* 3D Device Silhouette */}
              <div className="flex flex-col items-center justify-center py-2">
                <div className="flex h-40 w-40 items-center justify-center">
                  <div
                    className="flex h-28 w-16 flex-col items-center justify-between rounded-2xl border-2 border-brand-500 bg-gradient-to-br from-brand-500/15 to-sky-500/10 p-2 shadow-md transition-transform duration-75"
                    style={{ transform: phoneTransform }}
                  >
                    <div className="h-1 w-6 rounded-full bg-brand-400/70" />
                    <Smartphone className="w-6 h-6 text-brand-600 dark:text-brand-400" />
                    <div className="h-1.5 w-1.5 rounded-full bg-brand-400/80" />
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">{t.motionStateLabel}:</span>
                  <span className={`rounded-full border px-2 py-0.5 font-medium ${motionBadgeClass}`}>
                    {t.motionStates[motionState]}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3-axis Orientation card */}
          <div className="lg:col-span-7 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {t.orientationCardTitle}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t.orientationDesc}</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {t.samplesLabel}:{' '}
                  <strong className="font-mono text-gray-900 dark:text-gray-100">
                    {orientationBuffer.length}
                  </strong>
                </span>
                {latestOrientation?.absolute !== null && latestOrientation?.absolute !== undefined && (
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] dark:bg-gray-800">
                    {latestOrientation.absolute ? t.absoluteLabel : t.relativeLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {/* Alpha */}
              <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <div>
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {t.alphaLabel}
                    </span>
                    <span className="ml-2 text-[11px] text-gray-500 dark:text-gray-400 hidden sm:inline">
                      {t.alphaHint}
                    </span>
                  </div>
                  <span className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">
                    {formatMetric(latestOrientation?.alpha, 1)}°
                  </span>
                </div>
                <AxisBar
                  value={latestOrientation?.alpha ?? null}
                  min={0}
                  max={360}
                  colorClass="bg-indigo-500"
                />
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  <span>
                    {t.meanLabel}: {formatMetric(orientationStats.alphaMean, 1)}°
                  </span>
                  <span>
                    {t.minLabel}: {formatMetric(orientationStats.alphaMin, 1)}°
                  </span>
                  <span>
                    {t.maxLabel}: {formatMetric(orientationStats.alphaMax, 1)}°
                  </span>
                </div>
              </div>

              {/* Beta */}
              <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <div>
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {t.betaLabel}
                    </span>
                    <span className="ml-2 text-[11px] text-gray-500 dark:text-gray-400 hidden sm:inline">
                      {t.betaHint}
                    </span>
                  </div>
                  <span className="font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {formatMetric(latestOrientation?.beta, 1)}°
                  </span>
                </div>
                <AxisBar
                  value={latestOrientation?.beta ?? null}
                  min={-180}
                  max={180}
                  centerZero
                  colorClass="bg-emerald-500"
                />
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  <span>
                    {t.meanLabel}: {formatMetric(orientationStats.beta.mean, 1)}°
                  </span>
                  <span>
                    {t.peakLabel}: {formatMetric(orientationStats.beta.peakAbs, 1)}°
                  </span>
                  <span>
                    {t.minLabel}/{t.maxLabel}: {formatMetric(orientationStats.beta.min, 1)}° /{' '}
                    {formatMetric(orientationStats.beta.max, 1)}°
                  </span>
                </div>
              </div>

              {/* Gamma */}
              <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <div>
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                      {t.gammaLabel}
                    </span>
                    <span className="ml-2 text-[11px] text-gray-500 dark:text-gray-400 hidden sm:inline">
                      {t.gammaHint}
                    </span>
                  </div>
                  <span className="font-mono text-xl font-bold text-sky-600 dark:text-sky-400">
                    {formatMetric(latestOrientation?.gamma, 1)}°
                  </span>
                </div>
                <AxisBar
                  value={latestOrientation?.gamma ?? null}
                  min={-90}
                  max={90}
                  centerZero
                  colorClass="bg-sky-500"
                />
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                  <span>
                    {t.meanLabel}: {formatMetric(orientationStats.gamma.mean, 1)}°
                  </span>
                  <span>
                    {t.peakLabel}: {formatMetric(orientationStats.gamma.peakAbs, 1)}°
                  </span>
                  <span>
                    {t.minLabel}/{t.maxLabel}: {formatMetric(orientationStats.gamma.min, 1)}° /{' '}
                    {formatMetric(orientationStats.gamma.max, 1)}°
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Acceleration + Rotation Rate + Sparkline */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-500" />
                {t.accelCardTitle}
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {t.samplesLabel}:{' '}
                <strong className="font-mono text-gray-900 dark:text-gray-100">
                  {motionBuffer.length}
                </strong>
              </span>
            </div>

            {/* Linear Acceleration */}
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {t.accelLinearLabel}
                </span>
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                  {t.accelMagnitudeLabel}:{' '}
                  <strong className="text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.effectiveLinearMagnitude, 2)} m/s²
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono text-center">
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">X</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.acceleration?.x, 2)}
                  </div>
                </div>
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Y</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.acceleration?.y, 2)}
                  </div>
                </div>
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Z</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.acceleration?.z, 2)}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                <span>
                  {t.meanLabel}: {formatMetric(motionStats.linearMagnitude.mean, 2)} m/s²
                </span>
                <span>
                  {t.peakLabel}: {formatMetric(motionStats.linearMagnitude.max, 2)} m/s²
                </span>
              </div>
            </div>

            {/* Gravity Acceleration */}
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {t.accelGravityLabel}
                </span>
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                  {t.gravityMagnitudeLabel}:{' '}
                  <strong className="text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.gravityMagnitude, 2)} m/s²
                  </strong>
                  <span className="ml-1 opacity-70">(1g ≈ {STANDARD_GRAVITY.toFixed(2)})</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono text-center">
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">X</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.accelerationIncludingGravity?.x, 2)}
                  </div>
                </div>
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Y</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.accelerationIncludingGravity?.y, 2)}
                  </div>
                </div>
                <div className="rounded-md bg-white px-2 py-2 border border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Z</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.accelerationIncludingGravity?.z, 2)}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                <span>
                  {t.meanLabel}: {formatMetric(motionStats.gravityMagnitude.mean, 2)} m/s²
                </span>
                <span>
                  {t.peakLabel}: {formatMetric(motionStats.gravityMagnitude.max, 2)} m/s²
                </span>
              </div>
            </div>
          </div>

          {/* Rotation Rate & Trend Sparkline */}
          <div className="lg:col-span-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 flex flex-col gap-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                {t.rotationRateTitle}
              </h2>
              <div className="grid grid-cols-3 gap-2 font-mono text-center">
                <div className="rounded-md bg-gray-50 px-2 py-2 border border-gray-200 dark:bg-gray-950/40 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">α (°/s)</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.rotationRate?.alpha, 1)}
                  </div>
                </div>
                <div className="rounded-md bg-gray-50 px-2 py-2 border border-gray-200 dark:bg-gray-950/40 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">β (°/s)</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.rotationRate?.beta, 1)}
                  </div>
                </div>
                <div className="rounded-md bg-gray-50 px-2 py-2 border border-gray-200 dark:bg-gray-950/40 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">γ (°/s)</div>
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatMetric(latestMotion?.rotationRate?.gamma, 1)}
                  </div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                <span>
                  {t.rotationMagnitudeLabel}:{' '}
                  {formatMetric(latestMotion?.rotationRateMagnitude, 1)} °/s
                </span>
                <span>
                  {t.peakLabel}: {formatMetric(motionStats.rotationRateMagnitude.max, 1)} °/s
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                {t.motionSparklineTitle}
              </h3>
              <MagnitudeSparkline samples={motionBuffer} emptyText={t.motionSparklineEmpty} />
            </div>
          </div>
        </div>

        {/* Compatibility & Tips */}
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-500" />
              {t.compatTitle}
            </h2>
            <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc list-inside leading-relaxed">
              {t.compatItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2.5 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-brand-500" />
              {t.tipsTitle}
            </h2>
            <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc list-inside leading-relaxed">
              {t.tipsItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
