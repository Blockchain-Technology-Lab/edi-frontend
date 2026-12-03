import {
  Chart as ChartJS,
  type ChartDataset,
  type TooltipItem,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'
import type { RadarDataPoint } from '@/hooks/useRadarCsv'
import type { ChartOptions } from 'chart.js'
import { BASE_LEDGERS, findLedgerByName } from './charts'

// Register Chart.js components for radar charts
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
)

// Note: plugins that draw on the radar chart can be registered with ChartJS
// so they run automatically for charts that use the radial scale.

// Default colors for unknown protocols
const DEFAULT_COLORS = [
  {
    background: 'rgba(255, 99, 132, 0.2)',
    border: 'rgba(255, 99, 132, 1)',
    point: 'rgba(255, 99, 132, 1)'
  },
  {
    background: 'rgba(54, 162, 235, 0.2)',
    border: 'rgba(54, 162, 235, 1)',
    point: 'rgba(54, 162, 235, 1)'
  },
  {
    background: 'rgba(255, 205, 86, 0.2)',
    border: 'rgba(255, 205, 86, 1)',
    point: 'rgba(255, 205, 86, 1)'
  },
  {
    background: 'rgba(75, 192, 192, 0.2)',
    border: 'rgba(75, 192, 192, 1)',
    point: 'rgba(75, 192, 192, 1)'
  }
]

function normalizeLedgerKey(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[()]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
}

function resolveProtocolColors(protocol: string, index: number) {
  const normalizedKey = normalizeLedgerKey(protocol)
  const directMatch = BASE_LEDGERS[normalizedKey as keyof typeof BASE_LEDGERS]

  if (directMatch) return directMatch

  const ledgerName = protocol.toLowerCase().trim()
  const ledgerMatch =
    findLedgerByName(ledgerName) ||
    findLedgerByName(ledgerName.replace(/\s+/g, '-')) ||
    findLedgerByName(ledgerName.replace(/\s+/g, '_'))

  if (ledgerMatch) return ledgerMatch

  const displayNameMatch = Object.values(BASE_LEDGERS).find(
    (entry) => normalizeLedgerKey(entry.displayName) === normalizedKey
  )

  return displayNameMatch || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
}

function getLineColor(colors: { color?: string; border?: string } | undefined) {
  return colors?.color || colors?.border
}

function getPointColor(
  colors: { point?: string; color?: string; border?: string } | undefined
) {
  return colors?.point || getLineColor(colors)
}

export function getProtocolColor(protocol: string, index: number) {
  return resolveProtocolColors(protocol, index)
}

export function transformRadarData(data: RadarDataPoint[]) {
  const labels = ['Consensus', 'Tokenomics', 'Software', 'Network', 'Geography']

  const datasets = data.map((protocol, index) => {
    const protocolColors = resolveProtocolColors(protocol.protocol, index)

    const rawValues = [
      protocol.consensus,
      protocol.tokenomics,
      protocol.software,
      protocol.network,
      protocol.geography
    ]

    // Numeric values for Chart.js (null if missing)
    const numericValues = rawValues.map((v) => (v == null ? null : v))

    // Parallel display values (string "N/A" if missing)
    const displayValues = rawValues.map((v) =>
      v == null ? 'N/A' : v.toFixed(1)
    )

    const lineColor = getLineColor(protocolColors)
    const pointColor = getPointColor(protocolColors)

    return {
      label:
        protocol.protocol.charAt(0).toUpperCase() + protocol.protocol.slice(1),
      data: numericValues, // Chart.js consumes this
      backgroundColor: protocolColors?.background || 'rgba(128, 128, 128, 0.2)',
      borderColor: lineColor || 'rgba(128, 128, 128, 1)',
      borderWidth: 2,
      pointBackgroundColor: pointColor || 'rgba(128, 128, 128, 1)',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: true,
      // custom field for tooltips
      _displayValues: displayValues
    }
  })

  return { labels, datasets }
}

type RadarDataset = ChartDataset<'radar', (number | null)[]> & {
  _displayValues?: string[]
  _protocolColors?: { border?: string }
  _missingIndices?: number[]
  opacity?: number
}

type RadarScaleRuntime = {
  xCenter: number
  yCenter: number
  drawingArea: number
  pointLabels: string[]
  options: {
    pointLabels?: {
      color?: string
    }
  }
}

export function transformRadarDataWithSegments(data: RadarDataPoint[]) {
  const labels = ['Consensus', 'Tokenomics', 'Software', 'Network', 'Geography']
  const datasets: RadarDataset[] = []

  data.forEach((protocol, index) => {
    const protocolColors = resolveProtocolColors(protocol.protocol, index)

    const dataValues = [
      protocol.consensus ?? null,
      protocol.tokenomics ?? null,
      protocol.software ?? null,
      protocol.network ?? null,
      protocol.geography ?? null
    ]

    const missingIndices = dataValues
      .map((v, i) => (v == null ? i : -1))
      .filter((i) => i >= 0)

    const solidData = dataValues.map((value) => (value === 0 ? null : value))

    const lineColor = getLineColor(protocolColors)
    const pointColor = getPointColor(protocolColors)

    datasets.push({
      label:
        protocol.protocol.charAt(0).toUpperCase() + protocol.protocol.slice(1),
      data: solidData,
      // Light fill, so overlapping platforms stay readable.
      backgroundColor: withAlpha(lineColor || 'rgba(128, 128, 128, 1)', 0.06),
      borderColor: lineColor || 'rgba(128, 128, 128, 1)',
      borderWidth: 2,
      pointBackgroundColor: pointColor || 'rgba(128, 128, 128, 1)',
      pointRadius: 3,
      pointHoverRadius: 5,
      fill: true,
      spanGaps: false,
      // Custom flags used by the drawing plugin
      _protocolColors: protocolColors,
      _missingIndices: missingIndices
    })
  })

  return { labels, datasets }
}

// Plugin: draw dashed spokes from the centre to the outer radius for any
// dataset that has _missingIndices set. This keeps polygon edges solid (they
// are rendered by the datasets) while visually indicating which axes are
// missing with dashed radial lines.
const radarMissingSpokesPlugin = {
  id: 'radarMissingSpokes',
  afterDatasetsDraw: (chart: ChartJS<'radar'>) => {
    const ctx = chart.ctx
    const { data, scales } = chart
    const rScale = scales.r as unknown as RadarScaleRuntime
    if (!rScale) return

    const centerX = rScale.xCenter
    const centerY = rScale.yCenter
    const outerRadius = rScale.drawingArea
    const labelCount = (data.labels || []).length || 0

    data.datasets.forEach((dataset) => {
      // Prefer explicit flag, otherwise infer missing indices from null data
      const customDataset = dataset as RadarDataset & {
        _missingIndices?: number[]
        _protocolColors?: { border?: string }
        borderColor?: string | string[]
        data?: Array<number | null | undefined>
      }
      let missing: number[] = customDataset._missingIndices || []
      if (
        (!missing || missing.length === 0) &&
        Array.isArray(customDataset.data)
      ) {
        missing = customDataset.data
          .map((v, i: number) => (v == null || v === undefined ? i : -1))
          .filter((i: number) => i >= 0)
      }

      const colors = customDataset._protocolColors || undefined
      // Also allow direct borderColor fallback (might be a string or array)
      const fallbackBorder = customDataset.borderColor || undefined
      if (!missing || missing.length === 0) return

      ctx.save()
      // Thinner dotted spokes: short dash + short gap gives a dotted look
      ctx.lineWidth = 1
      ctx.setLineDash([2, 4])

      missing.forEach((index: number) => {
        const angle = (index / labelCount) * (2 * Math.PI) - Math.PI / 2
        const x = centerX + Math.cos(angle) * outerRadius
        const y = centerY + Math.sin(angle) * outerRadius

        ctx.beginPath()
        ctx.moveTo(centerX, centerY)
        ctx.lineTo(x, y)
        // Prefer the protocol border color; fall back to dataset.borderColor or a semi-transparent gray
        ctx.strokeStyle =
          (colors?.border as string) ||
          (fallbackBorder as string) ||
          'rgba(128,128,128,0.6)'
        ctx.globalAlpha = 0.9
        ctx.stroke()
      })

      ctx.restore()
    })
  }
}

// Sets the alpha of an `rgba(...)` colour; other formats are returned as-is.
export function withAlpha(color: string, alpha: number) {
  return color.replace(
    /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\s*\)/,
    `rgba($1, $2, $3, ${alpha})`
  )
}

const DARK_TEXT = 'rgba(255, 255, 255, 0.85)'

// The score table's notes, shared by the page and the exported image.
export const RADAR_SCORES_NOTE =
  'Scores run from 0 (centre) to 100 (edge); higher means more decentralised.'
export const RADAR_BEST_NOTE = 'Bold: highest score for that layer.'

// A platform's score on a layer ("Consensus", ...), or null when missing.
export function getRadarScore(point: RadarDataPoint, layer: string) {
  const value =
    point[layer.toLowerCase() as keyof Omit<RadarDataPoint, 'protocol'>]
  return value ? value : null
}

// The highest score on a layer among `points`, to pick out in the table;
// null when there is nothing to compare.
export function getBestRadarScore(points: RadarDataPoint[], layer: string) {
  if (points.length < 2) return null
  return Math.max(...points.map((p) => getRadarScore(p, layer) ?? 0))
}

// Compact charts hide the usual labels outside the radar (they take most of
// a phone's width) and draw them inside instead, partway along each spoke,
// on a small backdrop so they stay readable over the grid and fills.
const radarInnerLabelsPlugin = {
  id: 'radarInnerLabels',
  afterDatasetsDraw: (chart: ChartJS<'radar'>) => {
    const scale = chart.scales.r as unknown as RadarScaleRuntime & {
      options: { pointLabels?: { display?: boolean } }
    }
    if (!scale || scale.options.pointLabels?.display !== false) return
    const labels = (chart.data.labels ?? []) as string[]
    const text = scale.options.pointLabels?.color ?? '#374151'
    const { ctx } = chart
    const radius = scale.drawingArea * 0.42
    ctx.save()
    ctx.font = '600 11px Inter, ui-sans-serif, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    labels.forEach((label, i) => {
      const angle = (i / labels.length) * 2 * Math.PI - Math.PI / 2
      const x = scale.xCenter + Math.cos(angle) * radius
      const y = scale.yCenter + Math.sin(angle) * radius
      const width = ctx.measureText(label).width + 12
      ctx.fillStyle =
        text === DARK_TEXT
          ? 'rgba(29, 35, 42, 0.85)'
          : 'rgba(255, 255, 255, 0.85)'
      ctx.beginPath()
      ctx.roundRect(x - width / 2, y - 9, width, 18, 9)
      ctx.fill()
      ctx.fillStyle = text
      ctx.fillText(label, x, y)
    })
    ctx.restore()
  }
}

// Plugins the radar chart attaches itself (not registered globally).
export const RADAR_PLUGINS = [radarMissingSpokesPlugin, radarInnerLabelsPlugin]

// `compact` (narrow charts) puts the axis labels inside the radar.
export function getRadarChartOptions(
  theme: 'light' | 'dark' = 'light',
  compact = false
): ChartOptions<'radar'> {
  const dark = theme === 'dark'
  const textColor = dark ? DARK_TEXT : '#374151'
  const surface = dark ? '#1d232a' : '#ffffff'

  return {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: compact ? 8 : 4 },
    elements: {
      line: { tension: 0 },
      point: { borderColor: surface, borderWidth: 1.5 }
    },
    plugins: {
      // Hidden on screen (the platform chips do this); shown in exports.
      legend: {
        display: false,
        position: 'bottom' as const,
        labels: {
          color: textColor,
          usePointStyle: true,
          pointStyle: 'circle' as const,
          boxWidth: 8,
          boxHeight: 8,
          padding: 16,
          font: { size: 12, weight: 600 }
        }
      },
      tooltip: {
        backgroundColor: dark
          ? 'rgba(17, 24, 39, 0.95)'
          : 'rgba(255, 255, 255, 0.97)',
        titleColor: textColor,
        bodyColor: textColor,
        borderColor: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 10,
        boxPadding: 4,
        usePointStyle: true,
        titleFont: { weight: 600 },
        // Highest score first.
        itemSort: (a: TooltipItem<'radar'>, b: TooltipItem<'radar'>) =>
          Number(b.raw ?? -1) - Number(a.raw ?? -1),
        callbacks: {
          label: (context: TooltipItem<'radar'>) => {
            const value = context.raw
            const label = context.dataset?.label || ''
            return value == null || Number.isNaN(Number(value))
              ? `${label}: N/A`
              : `${label}: ${Number(value).toFixed(1)}`
          }
        }
      }
    },
    scales: {
      r: {
        min: 0,
        max: 100,
        ticks: { stepSize: 20, display: false },
        grid: {
          color: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'
        },
        angleLines: {
          color: dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.1)'
        },
        pointLabels: {
          display: !compact,
          color: textColor,
          padding: 10,
          font: { size: 12, weight: 600 }
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index' as const
    },
    animation: {
      duration: 600,
      easing: 'easeOutQuart' as const
    }
  } as unknown as ChartOptions<'radar'>
}

// Export chart data for screenshots
export function exportRadarChart(
  chartRef: React.RefObject<ChartJS>,
  filename: string = 'radar-chart'
) {
  if (!chartRef.current) return

  const canvas = chartRef.current.canvas
  const url = canvas.toDataURL('image/png')

  const link = document.createElement('a')
  link.download = `${filename}.png`
  link.href = url
  link.click()
}
