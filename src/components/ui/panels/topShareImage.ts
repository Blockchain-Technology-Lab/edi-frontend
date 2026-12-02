import { EXPORT_MAX_WIDTH } from '@/hooks/exportChartAsPNG'
import { drawWatermark, formatShare, getWatermarkStyle } from '@/utils'
import type { TopShareItem } from './TopShareList'

// Layout of the exported image, in CSS px. Drawn straight at the export
// width, so nothing is upscaled.
const WIDTH = 1200
const ROW = 44
const TOP = 96
const NOTE = 24
const SCALE = EXPORT_MAX_WIDTH / WIDTH

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

// Draws a TopShareList (title, rows, footnotes and the EDI watermark, as on
// the page) onto a canvas in the theme's colours, for export.
export async function drawTopShareList(
  title: string,
  items: TopShareItem[],
  theme?: string
): Promise<HTMLCanvasElement> {
  const css = getComputedStyle(document.documentElement)
  const color = (name: string) => css.getPropertyValue(name).trim()
  const text = color('--color-base-content') || '#1f2937'
  const track = color('--color-base-200') || '#e5e7eb'
  const font = (weight: number, size: number) =>
    `${weight} ${size}px Inter, ui-sans-serif, system-ui, sans-serif`

  // Hover notes become footnotes, so the "*" makes sense in the image.
  const notes = items.filter((item) => item.note)

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * SCALE
  canvas.height =
    (TOP +
      items.length * ROW +
      24 +
      (notes.length ? 16 + notes.length * NOTE : 0)) *
    SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(SCALE, SCALE)

  // Watermark first, behind the rows, where the page shows it.
  const watermark = getWatermarkStyle(theme)
  try {
    const image = await loadImage(watermark.imageSrc)
    drawWatermark(
      ctx,
      { left: 24, top: TOP - 12 },
      image,
      watermark.date,
      watermark.fontColor
    )
  } catch {
    // Export without it rather than not at all.
  }

  ctx.textBaseline = 'middle'
  ctx.fillStyle = text
  ctx.font = font(600, 22)
  ctx.fillText(title, 40, 44)

  items.forEach((item, i) => {
    const y = TOP + i * ROW + ROW / 2
    ctx.fillStyle = item.color
    ctx.beginPath()
    ctx.arc(44, y, 6, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = text
    ctx.font = font(400, 17)
    ctx.fillText(item.label, 60, y)
    ctx.font = font(600, 17)
    ctx.fillText(item.entity + (item.note ? ' *' : ''), 380, y)

    // Bar: track, then the share in the system's colour.
    const barX = 580
    const barW = 460
    ctx.fillStyle = track
    ctx.beginPath()
    ctx.roundRect(barX, y - 5, barW, 10, 5)
    ctx.fill()
    ctx.fillStyle = item.color
    ctx.beginPath()
    ctx.roundRect(barX, y - 5, Math.max(barW * item.share, 4), 10, 5)
    ctx.fill()

    ctx.fillStyle = text
    ctx.font = font(400, 16)
    ctx.textAlign = 'right'
    ctx.fillText(formatShare(item.share), WIDTH - 40, y)
    ctx.textAlign = 'left'
  })

  ctx.globalAlpha = 0.7
  ctx.font = font(400, 14)
  notes.forEach((item, i) => {
    const y = TOP + items.length * ROW + 24 + 16 + i * NOTE
    ctx.fillText(`* ${item.label}: ${item.note}`, 40, y)
  })
  ctx.globalAlpha = 1
  return canvas
}
