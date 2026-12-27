import {
  buildEdgeCommands,
  type PieceEdges,
  type SceneId,
} from './jigsawPuzzleGame'

/**
 * Draws a closed interlocking jigsaw piece path on the given 2D context,
 * anchored at local origin (0, 0) with body dimensions width x height.
 */
export function tracePiecePath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  edges: PieceEdges,
  tabDepth: number
): void {
  ctx.beginPath()
  ctx.moveTo(0, 0)

  const segments: Array<[number, number, number, number, PieceEdges['top']]> = [
    [0, 0, width, 0, edges.top],
    [width, 0, width, height, edges.right],
    [width, height, 0, height, edges.bottom],
    [0, height, 0, 0, edges.left],
  ]

  for (const [x1, y1, x2, y2, edgeType] of segments) {
    const cmds = buildEdgeCommands(x1, y1, x2, y2, edgeType, tabDepth)
    for (const cmd of cmds) {
      if (cmd.type === 'line') {
        ctx.lineTo(cmd.to.x, cmd.to.y)
      } else if (cmd.cp1 && cmd.cp2) {
        ctx.bezierCurveTo(cmd.cp1.x, cmd.cp1.y, cmd.cp2.x, cmd.cp2.y, cmd.to.x, cmd.to.y)
      }
    }
  }
  ctx.closePath()
}

/**
 * Renders one of the built-in procedural puzzle scenes into the supplied Canvas.
 * All artwork is 100% vector-drawn on the client with zero external images.
 */
export function renderProceduralScene(
  canvas: HTMLCanvasElement,
  sceneId: SceneId,
  width: number,
  height: number
): void {
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.save()
  switch (sceneId) {
    case 'sunset-mountains':
      drawSunsetMountains(ctx, width, height)
      break
    case 'starry-lighthouse':
      drawStarryLighthouse(ctx, width, height)
      break
    case 'geometric-mosaic':
      drawGeometricMosaic(ctx, width, height)
      break
    case 'autumn-forest':
      drawAutumnForest(ctx, width, height)
      break
    case 'ocean-reef':
      drawOceanReef(ctx, width, height)
      break
  }
  ctx.restore()
}

function drawSunsetMountains(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65)
  sky.addColorStop(0, '#1e1b4b')
  sky.addColorStop(0.32, '#6d28d9')
  sky.addColorStop(0.62, '#db2777')
  sky.addColorStop(0.85, '#f97316')
  sky.addColorStop(1, '#fde047')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Subtle stars in upper dusk sky
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  const stars = [
    [0.12, 0.08, 2.2], [0.24, 0.14, 1.5], [0.37, 0.06, 2.0], [0.51, 0.12, 1.4],
    [0.64, 0.07, 2.3], [0.78, 0.13, 1.6], [0.89, 0.09, 2.1], [0.16, 0.22, 1.3],
    [0.72, 0.2, 1.5], [0.92, 0.24, 1.3],
  ]
  for (const [sx, sy, r] of stars) {
    ctx.beginPath()
    ctx.arc(sx * w, sy * h, r * (w / 600), 0, Math.PI * 2)
    ctx.fill()
  }

  // Sun glow
  const sunX = w * 0.56
  const sunY = h * 0.44
  const sunR = h * 0.16
  const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.1)
  glow.addColorStop(0, 'rgba(254, 249, 195, 0.95)')
  glow.addColorStop(0.35, 'rgba(251, 191, 36, 0.55)')
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(sunX, sunY, sunR * 2.1, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#fef3c7'
  ctx.beginPath()
  ctx.arc(sunX, sunY, sunR * 0.72, 0, Math.PI * 2)
  ctx.fill()

  // Warm stylized cloud bands
  ctx.fillStyle = 'rgba(253, 186, 116, 0.35)'
  const drawCloud = (cx: number, cy: number, cw: number, ch: number) => {
    ctx.beginPath()
    ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, ch / 2)
    ctx.fill()
  }
  drawCloud(w * 0.25, h * 0.3, w * 0.22, h * 0.035)
  drawCloud(w * 0.8, h * 0.28, w * 0.24, h * 0.032)
  drawCloud(w * 0.35, h * 0.38, w * 0.14, h * 0.024)

  // Distant purple peaks
  ctx.fillStyle = '#4c1d95'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.62)
  ctx.lineTo(w * 0.14, h * 0.34)
  ctx.lineTo(w * 0.28, h * 0.48)
  ctx.lineTo(w * 0.42, h * 0.26)
  ctx.lineTo(w * 0.6, h * 0.49)
  ctx.lineTo(w * 0.78, h * 0.3)
  ctx.lineTo(w * 0.92, h * 0.46)
  ctx.lineTo(w, h * 0.36)
  ctx.lineTo(w, h * 0.65)
  ctx.lineTo(0, h * 0.65)
  ctx.closePath()
  ctx.fill()

  // Snow caps on peaks
  const drawSnowCap = (px: number, py: number, leftX: number, rightX: number, dropY: number) => {
    ctx.fillStyle = '#fde68a'
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(rightX, dropY)
    ctx.lineTo(px + (rightX - px) * 0.42, dropY - h * 0.02)
    ctx.lineTo(px + (leftX - px) * 0.2, dropY + h * 0.015)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#e0e7ff'
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(leftX, dropY)
    ctx.lineTo(px + (leftX - px) * 0.2, dropY + h * 0.015)
    ctx.closePath()
    ctx.fill()
  }
  drawSnowCap(w * 0.14, h * 0.34, w * 0.09, w * 0.19, h * 0.42)
  drawSnowCap(w * 0.42, h * 0.26, w * 0.35, w * 0.49, h * 0.36)
  drawSnowCap(w * 0.78, h * 0.3, w * 0.71, w * 0.85, h * 0.39)

  // Midground slate ridge
  ctx.fillStyle = '#312e81'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.65)
  ctx.lineTo(0, h * 0.5)
  ctx.lineTo(w * 0.2, h * 0.45)
  ctx.lineTo(w * 0.38, h * 0.56)
  ctx.lineTo(w * 0.55, h * 0.46)
  ctx.lineTo(w * 0.74, h * 0.57)
  ctx.lineTo(w, h * 0.48)
  ctx.lineTo(w, h * 0.65)
  ctx.closePath()
  ctx.fill()

  // Lake water with mirror reflection
  const lakeTop = h * 0.64
  const water = ctx.createLinearGradient(0, lakeTop, 0, h)
  water.addColorStop(0, '#f59e0b')
  water.addColorStop(0.28, '#be185d')
  water.addColorStop(0.7, '#312e81')
  water.addColorStop(1, '#0f172a')
  ctx.fillStyle = water
  ctx.fillRect(0, lakeTop, w, h - lakeTop)

  // Sun shimmer ripples on lake
  for (let i = 0; i < 16; i++) {
    const t = i / 16
    const ry = lakeTop + 6 + t * (h - lakeTop - 16)
    const rw = w * (0.28 - t * 0.14) * (0.75 + 0.25 * Math.sin(i * 2.1))
    ctx.fillStyle = `rgba(254, 240, 138, ${0.6 - t * 0.45})`
    ctx.fillRect(sunX - rw / 2 + Math.sin(i * 1.7) * w * 0.012, ry, rw, 3 * (h / 450))
  }

  // Foreground shoreline & pine silhouettes
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.76)
  ctx.quadraticCurveTo(w * 0.18, h * 0.71, w * 0.34, h * 0.88)
  ctx.lineTo(w * 0.42, h)
  ctx.closePath()
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(w, h)
  ctx.lineTo(w, h * 0.74)
  ctx.quadraticCurveTo(w * 0.82, h * 0.71, w * 0.68, h * 0.89)
  ctx.lineTo(w * 0.62, h)
  ctx.closePath()
  ctx.fill()

  const drawPine = (px: number, baseY: number, ph: number) => {
    ctx.fillStyle = '#020617'
    for (let layer = 0; layer < 3; layer++) {
      const ly = baseY - ph * (0.22 + layer * 0.24)
      const lw = ph * (0.34 - layer * 0.08)
      ctx.beginPath()
      ctx.moveTo(px, ly - ph * 0.34)
      ctx.lineTo(px - lw, ly)
      ctx.lineTo(px + lw, ly)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillRect(px - ph * 0.04, baseY - ph * 0.22, ph * 0.08, ph * 0.24)
  }

  const pines = [
    [0.06, 0.79, 0.22], [0.13, 0.77, 0.18], [0.21, 0.8, 0.15],
    [0.82, 0.78, 0.19], [0.9, 0.76, 0.24], [0.95, 0.81, 0.16],
  ]
  for (const [px, py, ph] of pines) {
    drawPine(px * w, py * h, ph * h)
  }
}

function drawStarryLighthouse(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7)
  sky.addColorStop(0, '#020617')
  sky.addColorStop(0.55, '#0c4a6e')
  sky.addColorStop(1, '#0284c7')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Swirling subtle aurora ribbon
  ctx.save()
  ctx.globalAlpha = 0.22
  const aurora = ctx.createLinearGradient(0, h * 0.12, w, h * 0.42)
  aurora.addColorStop(0, '#2dd4bf')
  aurora.addColorStop(0.5, '#38bdf8')
  aurora.addColorStop(1, '#a78bfa')
  ctx.fillStyle = aurora
  ctx.beginPath()
  ctx.moveTo(0, h * 0.22)
  ctx.bezierCurveTo(w * 0.28, h * 0.04, w * 0.62, h * 0.36, w, h * 0.16)
  ctx.lineTo(w, h * 0.27)
  ctx.bezierCurveTo(w * 0.6, h * 0.46, w * 0.3, h * 0.14, 0, h * 0.33)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Crisp stars
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 73 + 19) % 97) / 97
    const sy = ((i * 41 + 11) % 61) / 105
    const r = (i % 3 === 0 ? 2.1 : 1.2) * (w / 600)
    ctx.fillStyle = i % 5 === 0 ? '#fef08a' : 'rgba(255,255,255,0.88)'
    ctx.beginPath()
    ctx.arc(sx * w, sy * h, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Crescent moon
  const moonX = w * 0.78
  const moonY = h * 0.18
  const moonR = h * 0.095
  ctx.fillStyle = '#fef9c3'
  ctx.beginPath()
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#072245'
  ctx.beginPath()
  ctx.arc(moonX + moonR * 0.34, moonY - moonR * 0.18, moonR * 0.85, 0, Math.PI * 2)
  ctx.fill()

  // Ocean waves
  const seaTop = h * 0.66
  const sea = ctx.createLinearGradient(0, seaTop, 0, h)
  sea.addColorStop(0, '#0369a1')
  sea.addColorStop(0.55, '#0f172a')
  sea.addColorStop(1, '#020617')
  ctx.fillStyle = sea
  ctx.fillRect(0, seaTop, w, h - seaTop)

  // Moon reflection & wave crests
  for (let row = 0; row < 12; row++) {
    const wy = seaTop + row * ((h - seaTop) / 12) + 8
    ctx.strokeStyle = row % 2 === 0 ? 'rgba(125,211,252,0.35)' : 'rgba(56,189,248,0.2)'
    ctx.lineWidth = 2.5 * (h / 450)
    ctx.beginPath()
    for (let x = 0; x <= w; x += 24) {
      const yOff = Math.sin(x * 0.04 + row * 1.4) * 4 * (h / 450)
      if (x === 0) ctx.moveTo(x, wy + yOff)
      else ctx.lineTo(x, wy + yOff)
    }
    ctx.stroke()
  }

  // Light beam from lantern
  const lanternX = w * 0.32
  const lanternY = h * 0.27
  const beam = ctx.createLinearGradient(lanternX, lanternY, w, h * 0.42)
  beam.addColorStop(0, 'rgba(254, 240, 138, 0.72)')
  beam.addColorStop(0.6, 'rgba(253, 224, 71, 0.2)')
  beam.addColorStop(1, 'rgba(253, 224, 71, 0)')
  ctx.fillStyle = beam
  ctx.beginPath()
  ctx.moveTo(lanternX, lanternY - h * 0.015)
  ctx.lineTo(w, h * 0.14)
  ctx.lineTo(w, h * 0.56)
  ctx.lineTo(lanternX, lanternY + h * 0.02)
  ctx.closePath()
  ctx.fill()

  const beamLeft = ctx.createLinearGradient(lanternX, lanternY, 0, h * 0.36)
  beamLeft.addColorStop(0, 'rgba(254, 240, 138, 0.52)')
  beamLeft.addColorStop(1, 'rgba(253, 224, 71, 0)')
  ctx.fillStyle = beamLeft
  ctx.beginPath()
  ctx.moveTo(lanternX, lanternY - h * 0.015)
  ctx.lineTo(0, h * 0.2)
  ctx.lineTo(0, h * 0.44)
  ctx.lineTo(lanternX, lanternY + h * 0.02)
  ctx.closePath()
  ctx.fill()

  // Rocky cliff
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.71)
  ctx.lineTo(w * 0.14, h * 0.62)
  ctx.lineTo(w * 0.28, h * 0.57)
  ctx.lineTo(w * 0.44, h * 0.58)
  ctx.lineTo(w * 0.52, h * 0.73)
  ctx.lineTo(w * 0.62, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#334155'
  ctx.beginPath()
  ctx.moveTo(w * 0.24, h * 0.58)
  ctx.lineTo(w * 0.42, h * 0.58)
  ctx.lineTo(w * 0.47, h * 0.72)
  ctx.lineTo(w * 0.33, h * 0.85)
  ctx.closePath()
  ctx.fill()

  // Striped red-and-white lighthouse tower
  const baseY = h * 0.59
  const towerBottomW = w * 0.12
  const towerTopW = w * 0.068
  const towerTopY = h * 0.31
  const stripes = 5
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes
    const t1 = (i + 1) / stripes
    const y0 = baseY + (towerTopY - baseY) * t0
    const y1 = baseY + (towerTopY - baseY) * t1
    const w0 = towerBottomW + (towerTopW - towerBottomW) * t0
    const w1 = towerBottomW + (towerTopW - towerBottomW) * t1
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#dc2626'
    ctx.beginPath()
    ctx.moveTo(lanternX - w0 / 2, y0)
    ctx.lineTo(lanternX + w0 / 2, y0)
    ctx.lineTo(lanternX + w1 / 2, y1)
    ctx.lineTo(lanternX - w1 / 2, y1)
    ctx.closePath()
    ctx.fill()
  }

  // Keeper cottage beside tower
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(lanternX + w * 0.045, baseY - h * 0.075, w * 0.085, h * 0.075)
  ctx.fillStyle = '#b91c1c'
  ctx.beginPath()
  ctx.moveTo(lanternX + w * 0.036, baseY - h * 0.075)
  ctx.lineTo(lanternX + w * 0.088, baseY - h * 0.125)
  ctx.lineTo(lanternX + w * 0.138, baseY - h * 0.075)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#fde047'
  ctx.fillRect(lanternX + w * 0.078, baseY - h * 0.048, w * 0.022, h * 0.026)

  // Balcony & glowing lantern room
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(lanternX - w * 0.046, towerTopY - h * 0.01, w * 0.092, h * 0.018)
  ctx.fillStyle = '#fef08a'
  ctx.fillRect(lanternX - w * 0.026, towerTopY - h * 0.068, w * 0.052, h * 0.058)
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(lanternX - w * 0.036, towerTopY - h * 0.068)
  ctx.lineTo(lanternX, towerTopY - h * 0.115)
  ctx.lineTo(lanternX + w * 0.036, towerTopY - h * 0.068)
  ctx.closePath()
  ctx.fill()

  // Small sailboat silhouette on right
  ctx.fillStyle = '#e2e8f0'
  ctx.beginPath()
  ctx.moveTo(w * 0.77, seaTop + h * 0.09)
  ctx.lineTo(w * 0.77, seaTop - h * 0.05)
  ctx.lineTo(w * 0.84, seaTop + h * 0.09)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.moveTo(w * 0.72, seaTop + h * 0.1)
  ctx.lineTo(w * 0.86, seaTop + h * 0.1)
  ctx.lineTo(w * 0.835, seaTop + h * 0.13)
  ctx.lineTo(w * 0.745, seaTop + h * 0.13)
  ctx.closePath()
  ctx.fill()
}

function drawGeometricMosaic(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cols = 4
  const rows = 3
  const cw = w / cols
  const ch = h / rows

  const palette = [
    '#0f766e', '#f59e0b', '#e11d48', '#1d4ed8',
    '#facc15', '#7c3aed', '#0d9488', '#ea580c',
    '#ec4899', '#0284c7', '#16a34a', '#1e293b',
  ]

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c
      const x = c * cw
      const y = r * ch
      ctx.fillStyle = palette[idx % palette.length]
      ctx.fillRect(x, y, cw, ch)

      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, cw, ch)
      ctx.clip()

      const accent = palette[(idx + 4) % palette.length]
      const light = '#fef9c3'

      switch (idx % 6) {
        case 0:
          // Quarter-circle corner + dot
          ctx.fillStyle = accent
          ctx.beginPath()
          ctx.arc(x, y, cw * 0.82, 0, Math.PI / 2)
          ctx.lineTo(x, y)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = light
          ctx.beginPath()
          ctx.arc(x + cw * 0.72, y + ch * 0.72, cw * 0.16, 0, Math.PI * 2)
          ctx.fill()
          break
        case 1:
          // Diagonal split + concentric circle
          ctx.fillStyle = '#0f172a'
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + cw, y)
          ctx.lineTo(x, y + ch)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = light
          ctx.beginPath()
          ctx.arc(x + cw * 0.5, y + ch * 0.5, cw * 0.28, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = accent
          ctx.beginPath()
          ctx.arc(x + cw * 0.5, y + ch * 0.5, cw * 0.12, 0, Math.PI * 2)
          ctx.fill()
          break
        case 2:
          // Archway
          ctx.fillStyle = '#f8fafc'
          ctx.beginPath()
          ctx.arc(x + cw / 2, y + ch * 0.48, cw * 0.36, Math.PI, 0)
          ctx.lineTo(x + cw * 0.86, y + ch)
          ctx.lineTo(x + cw * 0.14, y + ch)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = '#0f172a'
          ctx.beginPath()
          ctx.arc(x + cw / 2, y + ch * 0.52, cw * 0.18, Math.PI, 0)
          ctx.lineTo(x + cw * 0.68, y + ch)
          ctx.lineTo(x + cw * 0.32, y + ch)
          ctx.closePath()
          ctx.fill()
          break
        case 3:
          // Diagonal bold stripes
          ctx.fillStyle = accent
          for (let s = -2; s < 5; s++) {
            ctx.beginPath()
            ctx.moveTo(x + s * (cw * 0.32), y)
            ctx.lineTo(x + s * (cw * 0.32) + cw * 0.16, y)
            ctx.lineTo(x + s * (cw * 0.32) - cw * 0.35, y + ch)
            ctx.lineTo(x + s * (cw * 0.32) - cw * 0.51, y + ch)
            ctx.closePath()
            ctx.fill()
          }
          break
        case 4:
          // Diamond inside square
          ctx.fillStyle = light
          ctx.beginPath()
          ctx.moveTo(x + cw / 2, y + ch * 0.1)
          ctx.lineTo(x + cw * 0.9, y + ch / 2)
          ctx.lineTo(x + cw / 2, y + ch * 0.9)
          ctx.lineTo(x + cw * 0.1, y + ch / 2)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = palette[(idx + 7) % palette.length]
          ctx.beginPath()
          ctx.arc(x + cw / 2, y + ch / 2, cw * 0.18, 0, Math.PI * 2)
          ctx.fill()
          break
        case 5:
          // Double semicircle waves
          ctx.fillStyle = '#38bdf8'
          ctx.beginPath()
          ctx.arc(x + cw * 0.5, y + ch, cw * 0.52, Math.PI, 0)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = light
          ctx.beginPath()
          ctx.arc(x + cw * 0.5, y, cw * 0.36, 0, Math.PI)
          ctx.closePath()
          ctx.fill()
          break
      }
      ctx.restore()
    }
  }
}

function drawAutumnForest(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58)
  sky.addColorStop(0, '#0284c7')
  sky.addColorStop(0.55, '#fde68a')
  sky.addColorStop(1, '#fdba74')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Soft warm sun
  ctx.fillStyle = 'rgba(255, 251, 235, 0.9)'
  ctx.beginPath()
  ctx.arc(w * 0.24, h * 0.24, h * 0.095, 0, Math.PI * 2)
  ctx.fill()

  // Far misty hills
  ctx.fillStyle = '#c2410c'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.6)
  ctx.quadraticCurveTo(w * 0.28, h * 0.36, w * 0.56, h * 0.55)
  ctx.quadraticCurveTo(w * 0.82, h * 0.34, w, h * 0.5)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()

  // Midground golden meadow
  ctx.fillStyle = '#ca8a04'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.65)
  ctx.quadraticCurveTo(w * 0.35, h * 0.48, w * 0.7, h * 0.64)
  ctx.quadraticCurveTo(w * 0.88, h * 0.58, w, h * 0.63)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()

  // Winding bright blue brook
  ctx.fillStyle = '#0ea5e9'
  ctx.beginPath()
  ctx.moveTo(w * 0.46, h * 0.57)
  ctx.bezierCurveTo(w * 0.62, h * 0.68, w * 0.22, h * 0.8, w * 0.55, h)
  ctx.lineTo(w * 0.76, h)
  ctx.bezierCurveTo(w * 0.38, h * 0.8, w * 0.74, h * 0.66, w * 0.52, h * 0.57)
  ctx.closePath()
  ctx.fill()

  // Small wooden/stone bridge over brook
  ctx.fillStyle = '#78350f'
  ctx.beginPath()
  ctx.moveTo(w * 0.36, h * 0.77)
  ctx.quadraticCurveTo(w * 0.5, h * 0.71, w * 0.64, h * 0.77)
  ctx.lineTo(w * 0.64, h * 0.81)
  ctx.quadraticCurveTo(w * 0.5, h * 0.75, w * 0.36, h * 0.81)
  ctx.closePath()
  ctx.fill()

  const drawTree = (tx: number, ty: number, scale: number, colors: [string, string]) => {
    const trH = 74 * scale * (h / 450)
    const trW = 9 * scale * (w / 600)
    ctx.fillStyle = '#451a03'
    ctx.fillRect(tx - trW / 2, ty - trH * 0.48, trW, trH * 0.55)

    const r = 34 * scale * (h / 450)
    ctx.fillStyle = colors[0]
    ctx.beginPath()
    ctx.arc(tx, ty - trH * 0.72, r, 0, Math.PI * 2)
    ctx.arc(tx - r * 0.62, ty - trH * 0.55, r * 0.72, 0, Math.PI * 2)
    ctx.arc(tx + r * 0.62, ty - trH * 0.55, r * 0.72, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = colors[1]
    ctx.beginPath()
    ctx.arc(tx - r * 0.25, ty - trH * 0.8, r * 0.55, 0, Math.PI * 2)
    ctx.fill()
  }

  drawTree(w * 0.14, h * 0.66, 0.9, ['#b91c1c', '#ef4444'])
  drawTree(w * 0.27, h * 0.64, 0.75, ['#d97706', '#facc15'])
  drawTree(w * 0.72, h * 0.63, 0.8, ['#9a3412', '#f97316'])
  drawTree(w * 0.86, h * 0.67, 1.0, ['#b91c1c', '#f59e0b'])
  drawTree(w * 0.1, h * 0.86, 1.15, ['#ea580c', '#fde047'])
  drawTree(w * 0.89, h * 0.88, 1.2, ['#991b1b', '#f97316'])

  // Scattered falling leaves
  const leaves = [
    [0.24, 0.45, '#f97316'], [0.38, 0.38, '#ef4444'], [0.61, 0.42, '#facc15'],
    [0.75, 0.36, '#ea580c'], [0.46, 0.68, '#fef08a'], [0.31, 0.86, '#ef4444'],
    [0.68, 0.89, '#f59e0b'],
  ] as const
  for (const [lx, ly, color] of leaves) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(lx * w, ly * h, 6 * (w / 600), 3 * (h / 450), lx * 5, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawOceanReef(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const water = ctx.createLinearGradient(0, 0, 0, h)
  water.addColorStop(0, '#38bdf8')
  water.addColorStop(0.42, '#0284c7')
  water.addColorStop(0.85, '#0f766e')
  water.addColorStop(1, '#115e59')
  ctx.fillStyle = water
  ctx.fillRect(0, 0, w, h)

  // Sunbeams from surface
  ctx.save()
  ctx.fillStyle = 'rgba(224, 242, 254, 0.16)'
  for (let i = 0; i < 4; i++) {
    const sx = w * (0.14 + i * 0.22)
    ctx.beginPath()
    ctx.moveTo(sx, 0)
    ctx.lineTo(sx + w * 0.08, 0)
    ctx.lineTo(sx + w * 0.22, h)
    ctx.lineTo(sx + w * 0.02, h)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Sandy seabed
  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.82)
  ctx.quadraticCurveTo(w * 0.3, h * 0.74, w * 0.56, h * 0.84)
  ctx.quadraticCurveTo(w * 0.8, h * 0.9, w, h * 0.78)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#f59e0b'
  ctx.globalAlpha = 0.28
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(0, h * 0.9)
  ctx.quadraticCurveTo(w * 0.45, h * 0.84, w, h * 0.92)
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()
  ctx.globalAlpha = 1

  // Stylized corals & seaweed
  const drawCoralFan = (cx: number, cy: number, r: number, color: string) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 7 * (w / 600)
    ctx.lineCap = 'round'
    for (let a = -2; a <= 2; a++) {
      const ang = -Math.PI / 2 + a * 0.32
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.quadraticCurveTo(
        cx + Math.cos(ang - 0.1) * r * 0.6,
        cy + Math.sin(ang) * r * 0.6,
        cx + Math.cos(ang) * r,
        cy + Math.sin(ang) * r
      )
      ctx.stroke()
    }
  }
  drawCoralFan(w * 0.18, h * 0.84, h * 0.22, '#fb7185')
  drawCoralFan(w * 0.82, h * 0.84, h * 0.25, '#f97316')
  drawCoralFan(w * 0.64, h * 0.88, h * 0.16, '#c084fc')

  // Kelp blades
  ctx.strokeStyle = '#10b981'
  ctx.lineWidth = 8 * (w / 600)
  for (const kx of [0.08, 0.12, 0.92]) {
    ctx.beginPath()
    ctx.moveTo(w * kx, h * 0.88)
    ctx.bezierCurveTo(
      w * (kx - 0.04), h * 0.68,
      w * (kx + 0.04), h * 0.56,
      w * kx, h * 0.42
    )
    ctx.stroke()
  }

  // Geometric tropical fish
  const drawFish = (
    fx: number,
    fy: number,
    fw: number,
    fh: number,
    body: string,
    stripe: string,
    dir: 1 | -1
  ) => {
    ctx.save()
    ctx.translate(fx, fy)
    ctx.scale(dir, 1)
    ctx.fillStyle = stripe
    ctx.beginPath()
    ctx.moveTo(-fw * 0.48, 0)
    ctx.lineTo(-fw * 0.85, -fh * 0.55)
    ctx.lineTo(-fw * 0.85, fh * 0.55)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = body
    ctx.beginPath()
    ctx.ellipse(0, 0, fw * 0.52, fh * 0.5, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = stripe
    ctx.fillRect(-fw * 0.12, -fh * 0.44, fw * 0.14, fh * 0.88)

    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(fw * 0.28, -fh * 0.1, fh * 0.11, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  drawFish(w * 0.34, h * 0.34, w * 0.13, h * 0.09, '#fb923c', '#ffffff', 1)
  drawFish(w * 0.68, h * 0.26, w * 0.16, h * 0.11, '#facc15', '#0f172a', -1)
  drawFish(w * 0.5, h * 0.56, w * 0.12, h * 0.08, '#f472b6', '#fef08a', 1)
  drawFish(w * 0.27, h * 0.52, w * 0.08, h * 0.06, '#a78bfa', '#e0e7ff', -1)

  // Bubbles
  const bubbles = [
    [0.2, 0.24, 9], [0.22, 0.18, 5], [0.58, 0.38, 8], [0.6, 0.3, 4.5],
    [0.82, 0.42, 7], [0.84, 0.33, 4], [0.42, 0.18, 6], [0.76, 0.16, 5.5],
  ]
  for (const [bx, by, br] of bubbles) {
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'
    ctx.fillStyle = 'rgba(224,242,254,0.22)'
    ctx.lineWidth = 1.6 * (w / 600)
    ctx.beginPath()
    ctx.arc(bx * w, by * h, br * (w / 600), 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Sea star
  const sx = w * 0.44
  const sy = h * 0.9
  ctx.fillStyle = '#fb7185'
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 18 * (w / 600) : 7.5 * (w / 600)
    const ang = -Math.PI / 2 + (i * Math.PI) / 5
    const px = sx + Math.cos(ang) * rad
    const py = sy + Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
}
