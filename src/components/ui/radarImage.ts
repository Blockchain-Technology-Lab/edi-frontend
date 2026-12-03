import { EXPORT_MAX_WIDTH } from '@/hooks/exportChartAsPNG'
import type { RadarDataPoint } from '@/hooks/useRadarCsv'
import {
  getBestRadarScore,
  getRadarScore,
  RADAR_BEST_NOTE,
  RADAR_SCORES_NOTE
} from '@/utils'

export type RadarScoresPlatform = RadarDataPoint & { color?: string }

// Layout of the exported image, in CSS px. Drawn straight at the export
// width, so nothing is upscaled.
const WIDTH = 1600
const PAD = 48
const TOP = 128
const CHART = 780
const HEAD = 48
const ROW = 56
const NOTE = 24
const SCALE = EXPORT_MAX_WIDTH / WIDTH

// Width to render the chart at, so it fills its place in the image sharply.
export const RADAR_IMAGE_CHART_WIDTH = CHART * SCALE

// Draws the Decentralisation Compass for export: title, the chart (already
// rendered, with its legend and watermark) and, beside it, the score table
// as on the page, in the theme's colours.
export async function drawRadarWithScores({
  title,
  description,
  chart,
  layers,
  platforms
}: {
  title: string
  description?: string
  chart: HTMLCanvasElement
  layers: string[]
  platforms: RadarScoresPlatform[]
}): Promise<HTMLCanvasElement> {
  const css = getComputedStyle(document.documentElement)
  const color = (name: string, fallback: string) =>
    css.getPropertyValue(name).trim() || fallback
  const text = color('--color-base-content', '#1f2937')
  const head = color('--color-base-200', '#f3f4f6')
  const line = color('--color-base-300', '#e5e7eb')
  const font = (weight: number, size: number) =>
    `${weight} ${size}px Inter, ui-sans-serif, system-ui, sans-serif`
  await document.fonts?.ready

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * SCALE
  canvas.height = (TOP + CHART + PAD) * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'middle'

  ctx.fillStyle = text
  ctx.font = font(700, 30)
  ctx.fillText(title, PAD, 52)
  if (description) {
    ctx.globalAlpha = 0.6
    ctx.font = font(400, 18)
    ctx.fillText(description, PAD, 90)
    ctx.globalAlpha = 1
  }

  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(chart, PAD, TOP, CHART, CHART)

  // The table, centred beside the chart.
  const x = PAD + CHART + PAD
  const width = WIDTH - PAD - x
  const height = HEAD + layers.length * ROW + 2 * NOTE + 24
  const y = TOP + (CHART - height) / 2
  const firstColumn = 200
  const column = (width - firstColumn - 16) / Math.max(platforms.length, 1)
  const right = (i: number) => x + firstColumn + (i + 1) * column

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 12)
  ctx.clip()
  ctx.fillStyle = head
  ctx.fillRect(x, y, width, HEAD)
  ctx.globalAlpha = 0.4
  ctx.fillRect(x, y + height - 2 * NOTE - 24, width, 2 * NOTE + 24)
  ctx.restore()
  ctx.strokeStyle = line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, 12)
  ctx.stroke()

  // Header: layer, then each platform's dot and name.
  ctx.fillStyle = text
  ctx.globalAlpha = 0.75
  ctx.font = font(600, 16)
  ctx.fillText('Layer', x + 20, y + HEAD / 2)
  ctx.textAlign = 'right'
  platforms.forEach((p, i) => {
    const name = p.protocol.charAt(0).toUpperCase() + p.protocol.slice(1)
    ctx.globalAlpha = 0.75
    ctx.fillStyle = text
    ctx.fillText(name, right(i), y + HEAD / 2)
    ctx.globalAlpha = 1
    ctx.fillStyle = p.color ?? '#808080'
    ctx.beginPath()
    ctx.arc(
      right(i) - ctx.measureText(name).width - 12,
      y + HEAD / 2,
      5,
      0,
      Math.PI * 2
    )
    ctx.fill()
  })

  // Rows: the best score in each is bold.
  layers.forEach((layer, row) => {
    const top = y + HEAD + row * ROW
    const middle = top + ROW / 2
    const best = getBestRadarScore(platforms, layer)
    ctx.globalAlpha = 1
    ctx.strokeStyle = line
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x + width, top)
    ctx.stroke()

    ctx.fillStyle = text
    ctx.textAlign = 'left'
    ctx.globalAlpha = 0.85
    ctx.font = font(400, 19)
    ctx.fillText(layer, x + 20, middle)

    ctx.textAlign = 'right'
    platforms.forEach((p, i) => {
      const score = getRadarScore(p, layer)
      const isBest = score !== null && score === best
      ctx.globalAlpha = isBest ? 1 : 0.7
      ctx.font = font(isBest ? 700 : 400, 19)
      ctx.fillText(score?.toFixed(1) ?? '—', right(i), middle)
    })
  })

  // Notes under the table.
  const notesTop = y + HEAD + layers.length * ROW
  ctx.globalAlpha = 1
  ctx.strokeStyle = line
  ctx.beginPath()
  ctx.moveTo(x, notesTop)
  ctx.lineTo(x + width, notesTop)
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.globalAlpha = 0.6
  ctx.fillStyle = text
  ctx.font = font(400, 14)
  ctx.fillText(RADAR_SCORES_NOTE, x + 20, notesTop + 12 + NOTE / 2)
  ctx.fillText(RADAR_BEST_NOTE, x + 20, notesTop + 12 + NOTE * 1.5)
  ctx.globalAlpha = 1
  return canvas
}
