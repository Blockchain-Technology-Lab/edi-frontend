import {
  LINECHART_WATERMARK_WHITE,
  LINECHART_WATERMARK_BLACK,
  SOFTWARE_COLOURS,
  getLedgerColor,
  getLedgerDisplayName
} from '@/utils'

import type { Plugin, ScriptableContext } from 'chart.js'
import type { DataEntry } from '@/utils/types'

type LedgerDataset = {
  label: string
  // null y = no value for that point (e.g. Gini undefined with only one
  // approver) - keeps the x position with no point drawn; the line shows a
  // gap there unless the chart's spanGaps is set (LAYER_CONFIG chart).
  data: { x: Date; y: number | null; raw?: DataEntry }[]
  borderColor: string
  backgroundColor: string
  fill: boolean
  pointRadius?: number | ((ctx: ScriptableContext<'line'>) => number)
  pointHoverRadius?: number | ((ctx: ScriptableContext<'line'>) => number)
  pointBorderWidth?: number | ((ctx: ScriptableContext<'line'>) => number)
  pointHoverBorderWidth?: number | ((ctx: ScriptableContext<'line'>) => number)
  pointBorderColor?: string | ((ctx: ScriptableContext<'line'>) => string)
  hidden?: boolean
}

// Sparse series (e.g. yearly governance metrics) get larger points with a
// background-coloured halo; dense series keep small dots to avoid clutter.
const SPARSE_SERIES_MAX_POINTS = 30

function isSparseSeries(ctx: ScriptableContext<'line'>): boolean {
  return ctx.dataset.data.length <= SPARSE_SERIES_MAX_POINTS
}

// Card background (daisyUI base-100), so the halo matches either theme.
function getPointHaloColor(ctx: ScriptableContext<'line'>): string {
  const canvas = ctx.chart.canvas
  if (typeof window === 'undefined' || !canvas) return '#ffffff'
  const value = getComputedStyle(canvas)
    .getPropertyValue('--color-base-100')
    .trim()
  return value || '#ffffff'
}

// A point with gaps (or the chart edge) on both sides is easy to miss at the
// default radius - draw it larger so it still reads as a real data point.
function isIsolatedPoint(ctx: ScriptableContext<'line'>): boolean {
  const data = ctx.dataset.data as unknown as { y: number | null }[]
  // With spanGaps the line joins across nulls, so a point is only isolated
  // when it is the series' sole value.
  if ((ctx.chart.options as { spanGaps?: boolean | number }).spanGaps) {
    return data.filter((p) => p.y !== null && p.y !== undefined).length === 1
  }
  const prev = data[ctx.dataIndex - 1]?.y
  const next = data[ctx.dataIndex + 1]?.y
  return (
    (prev === null || prev === undefined) &&
    (next === null || next === undefined)
  )
}

type LedgerDatasets = {
  [key: string]: LedgerDataset
}

export const CHART_FONT = 'Inter, ui-sans-serif, system-ui, sans-serif'

export function getChartThemeTokens(theme: string) {
  const isDim = theme === 'dim'
  return {
    tickColor: isDim ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
    gridColor: isDim ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
    tooltipBg: isDim ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)',
    tooltipTitle: isDim ? 'rgba(255,255,255,0.9)' : 'rgba(17,24,39,0.9)',
    tooltipBody: isDim ? 'rgba(255,255,255,0.7)' : 'rgba(55,65,81,0.85)',
    tooltipBorder: isDim ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'
  }
}

export const LAYER_TYPES = [
  'tokenomics',
  'consensus',
  'software',
  'network',
  'geography',
  'governance'
] as const
//export type LayerType = (typeof LAYER_TYPES)[number]

export const LAYER_NAMES = {
  TOKENOMICS: 'tokenomics',
  CONSENSUS: 'consensus',
  SOFTWARE: 'software',
  NETWORK: 'network',
  GEOGRAPHY: 'geography',
  GOVERNANCE: 'governance'
} as const
export type LayerType = (typeof LAYER_NAMES)[keyof typeof LAYER_NAMES]

export type ChartData = {
  labels: Date[]
  datasets: LedgerDataset[]
}

export function getChartData(
  metric: string,
  type: LayerType,
  data: DataEntry[],
  // Unselected ledgers start hidden/struck-through, not excluded.
  selectedSystems?: Set<string>
) {
  if (!data) return
  const { minValue, maxValue } = findMinMaxValues(data)

  // Create color map directly using getLedgerColor
  const ledgerColorMap: Record<string, string> = {}

  // Extract unique ledgers from data and get their colors
  const uniqueLedgers = [...new Set(data.map((entry) => entry.ledger))]
  uniqueLedgers.forEach((ledger) => {
    if (ledger) {
      ledgerColorMap[ledger] = getLedgerColor(ledger, type)
    }
  })

  return {
    labels: buildLabels(data, minValue, maxValue),
    datasets: buildDatasets(data, metric, ledgerColorMap, type, selectedSystems)
  }
}

export function getLedgerColorMap(ledgerNames: string[], colours: string[]) {
  return ledgerNames.reduce(
    (acc, ledger, index) => {
      acc[ledger] = colours[index % colours.length]
      return acc
    },
    {} as Record<string, string>
  )
}

function buildLabels(data: DataEntry[], minValue: number, maxValue: number) {
  const filteredData = data.filter((entry) => {
    const date = entry.date.getTime()
    return date >= minValue && date <= maxValue
  })
  const sortedData = filteredData.sort(
    (a, b) => a.date.getTime() - b.date.getTime()
  )
  return sortedData.map((entry) => entry.date)
}

function buildDatasets(
  data: DataEntry[],
  metric: string,
  ledgerColorMap: { [key: string]: string },
  layer: LayerType,
  selectedSystems?: Set<string>
) {
  // Initialize ledger datasets for the current metric
  const ledgerDatasets = {} as LedgerDatasets

  // Iterate through data entries
  data.forEach((entry) => {
    const ledger = entry.ledger
    const rawValue = entry[metric]

    // undefined = this metric doesn't apply to the entry at all; skip it
    // entirely. null/NaN = the value is legitimately missing for this point
    // (e.g. Gini with only one approver); keep the point as a gap instead.
    if (!ledger || rawValue === undefined) return
    const value =
      typeof rawValue === 'number' && !isNaN(rawValue) ? rawValue : null

    if (!ledgerDatasets[ledger]) {
      ledgerDatasets[ledger] = {
        // Use the standardized helper function that considers layer context
        label: getLedgerDisplayName(ledger, layer),
        data: [],
        borderColor: ledgerColorMap[ledger],
        backgroundColor: ledgerColorMap[ledger],
        fill: false,
        pointRadius: (ctx) => {
          if (!isSparseSeries(ctx)) return isIsolatedPoint(ctx) ? 4 : 1.5
          return isIsolatedPoint(ctx) ? 6 : 4.5
        },
        pointHoverRadius: (ctx) => {
          if (!isSparseSeries(ctx)) return isIsolatedPoint(ctx) ? 6 : 3
          return isIsolatedPoint(ctx) ? 8 : 6.5
        },
        pointBorderWidth: (ctx) => (isSparseSeries(ctx) ? 2 : 1),
        pointHoverBorderWidth: (ctx) => (isSparseSeries(ctx) ? 2 : 1),
        pointBorderColor: (ctx) =>
          isSparseSeries(ctx) ? getPointHaloColor(ctx) : ledgerColorMap[ledger],
        hidden: selectedSystems ? !selectedSystems.has(ledger) : false
      }
    }
    ledgerDatasets[ledger].data.push({
      x: entry.date,
      y: value,
      raw: entry
    })
  })

  // Extract datasets for the current metric
  return Object.values(ledgerDatasets)
}

export function findMinMaxValues(data: DataEntry[]) {
  const dates = data.map((entry) => entry.date.getTime())
  const minDate = new Date(Math.min(...dates))
  const maxDate = new Date(Math.max(...dates))
  return {
    minValue: minDate.getTime(),
    maxValue: maxDate.getTime()
  }
}

// Define the plugin with theme support
export function createWatermarkPlugin(theme?: string): Plugin<'doughnut'> {
  // Determine the image source based on the theme
  const imageSrc =
    theme === 'dim' ? LINECHART_WATERMARK_WHITE : LINECHART_WATERMARK_BLACK

  const fontColor = theme === 'dim' ? 'white' : 'black'

  return {
    id: 'customCanvasBackgroundImage',
    beforeDraw: (chart) => {
      // Check if `Image` is defined (only available in browser)
      if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
        const { ctx, chartArea } = chart
        // Ensure context and chartArea are available
        if (!ctx || !chartArea) return

        const image = new Image()
        image.src = imageSrc

        const currentDate = new Date().toISOString().split('T')[0]

        if (image.complete) {
          // Image is loaded, draw it on the chart
          drawWatermark(ctx, chartArea, image, currentDate, fontColor)
        } else {
          // Image is not loaded, wait for it
          image.onload = () => {
            //chart.draw() // Redraw the chart after the image is loaded
            if (chart && chart.ctx && chartArea) {
              drawWatermark(
                chart.ctx,
                chart.chartArea,
                image,
                currentDate,
                fontColor
              )

              chart.draw() // Redraw the chart after watermark is applied
            }
          }

          image.onerror = () => {
            console.error('Failed to load watermark image.')
          }
        }
      } else {
        console.warn('Image object is not available.')
      }
    }
  }
}

// Helper function to draw the watermark
function drawWatermark(
  ctx: CanvasRenderingContext2D,
  chartArea: { top: number; left: number; width: number; height: number },
  image: HTMLImageElement,
  date: string,
  fontColor: string
) {
  const { top, left } = chartArea
  const x_image = left + 10
  const y_image = top + 10

  const x_date = x_image + 80 //left + 200;
  const y_date = y_image + 80

  const watermarkWidth = 120 // Adjust this to make it smaller/larger
  const watermarkHeight = 60

  ctx.save() // Save the current canvas state
  ctx.globalAlpha = 0.3 // the opacity
  //ctx.drawImage(image, x_image, y_image); // Draw the image
  ctx.drawImage(image, x_image, y_image, watermarkWidth, watermarkHeight)

  ctx.font = '12px Courier New' // font size and style
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fontColor // text color
  ctx.fillText(date, x_date, y_date)
  ctx.restore() // Restore the canvas state
}
/*
// Function to generate additional unique colors if needed
function generateUniqueColor(existingColors: string[]): string {
  // Simple function to generate random RGB color
  let newColor: string
  do {
    // Ensure bright colors by keeping RGB values higher
    const r = Math.floor(Math.random() * 128) + 128
    const g = Math.floor(Math.random() * 128) + 128
    const b = Math.floor(Math.random() * 128) + 128
    newColor = `rgba(${r}, ${g}, ${b}, 1)`
  } while (existingColors.includes(newColor)) // Ensure no duplicates
  return newColor
}
*/

// Function to generate additional deterministic colors if needed
function generateDeterministicColor(index: number): string {
  // Golden-angle palette generation keeps colours well distributed and stable
  const hue = (index * 137.508) % 360
  const saturation = 72
  const lightness = 56
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}

function hslToRgba(h: number, s: number, l: number): string {
  // h in degrees, s/l in 0..1
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
  return `rgba(${f(0)}, ${f(8)}, ${f(4)}, 1)`
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export function getCategoricalColors(
  length: number,
  { startHue = 210, saturation = 0.62, lightness = [0.5, 0.64] } = {}
): string[] {
  if (length <= 0) return []
  // Stride through the evenly spaced hues by the step closest to the golden
  // angle that visits every hue exactly once (i.e. is coprime with length).
  let step = Math.max(1, Math.round(length * (137.508 / 360)))
  while (length > 1 && gcd(step, length) !== 1) step++
  return Array.from({ length }, (_, i) => {
    const hue = (startHue + ((i * step) % length) * (360 / length)) % 360
    return hslToRgba(hue, saturation, lightness[i % lightness.length])
  })
}

export function getColorsForChart(length: number): string[] {
  // Use a more flexible array type instead of the strict SOFTWARE_COLOURS type
  const colors: string[] = [...SOFTWARE_COLOURS]

  // If the number of data points exceeds the predefined colors, generate new ones
  if (length > SOFTWARE_COLOURS.length) {
    for (let i = SOFTWARE_COLOURS.length; i < length; i++) {
      const newColor = generateDeterministicColor(i - SOFTWARE_COLOURS.length)
      colors.push(newColor)
    }
  }

  return colors.slice(0, length)
}
