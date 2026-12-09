import { useRef, useState, useContext, useMemo, useCallback } from 'react'
import { Radar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCompass } from '@fortawesome/free-regular-svg-icons'
import {
  faCubes,
  faCoins,
  faNetworkWired,
  faCode,
  faGlobe,
  faComment,
  faCommentSlash
} from '@fortawesome/free-solid-svg-icons'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { ExportPngButton, TOOLBAR_BUTTON } from './ExportPngButton'
import { LAYER_CONFIG } from '@/config/layers'

// Wraps an FA IconDefinition as a ComponentType compatible with AccordionGroup
function faIcon(icon: IconDefinition) {
  return function FAIcon({
    className,
    style
  }: {
    size?: number
    className?: string
    style?: React.CSSProperties
  }) {
    return (
      <FontAwesomeIcon
        icon={icon}
        className={className}
        style={
          style as React.CSSProperties & Record<`--fa-font-${string}`, string>
        }
      />
    )
  }
}
import { ThemeContext } from '@/contexts'
import { useExportChart } from '@/hooks'
import { snapshotChart } from '@/hooks/exportChartAsPNG'
import { useElementWidth } from '@/hooks/useElementWidth'
import { useWatermarkPlugin } from '@/hooks/useWatermarkPlugin'
import {
  drawRadarWithScores,
  RADAR_IMAGE_CHART_WIDTH,
  type RadarScoresPlatform
} from './radarImage'
import type { RadarDataPoint } from '@/hooks/useRadarCsv'
import {
  transformRadarDataWithSegments,
  getRadarChartOptions,
  getProtocolColor,
  getRadarScore,
  getBestRadarScore,
  RADAR_SCORES_NOTE,
  RADAR_BEST_NOTE,
  withAlpha,
  RADAR_PLUGINS
} from '@/utils'
import { ProtocolToggleGroup } from './ProtocolToggleGroup'
import { AccordionGroup } from './AccordionGroup'
import { Link } from '@tanstack/react-router'

import {
  consensusRoute,
  tokenomicsRoute,
  networkRoute,
  softwareRoute,
  geographyRoute
} from '@/router'

// Register Chart.js components
ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
)

interface RadarChartProps {
  data: RadarDataPoint[]
  title?: string
  description?: string
  height?: number
  showExport?: boolean
  // The table of scores beside the chart.
  showScores?: boolean
  className?: string
}

export function RadarChart({
  data,
  title = 'Protocol Decentralisation Comparison',
  description = '',
  //height = 500,
  showExport = true,
  showScores = true,
  className = ''
}: RadarChartProps) {
  const { theme: resolvedTheme } = useContext(ThemeContext)
  const chartRef = useRef<HTMLCanvasElement | null>(null)
  // Narrow charts put the axis labels inside the radar, to leave it room.
  const boxRef = useRef<HTMLDivElement | null>(null)
  const boxWidth = useElementWidth(boxRef)
  const compact = boxWidth > 0 && boxWidth < 480
  const exportChart = useExportChart()
  const [visibleDatasets, setVisibleDatasets] = useState<Set<number>>(
    new Set(Array.from({ length: data.length }, (_, i) => i))
  )
  const [tooltipEnabled, setTooltipEnabled] = useState(true)
  const [hoveredDatasetIndex, setHoveredDatasetIndex] = useState<number | null>(
    null
  )

  // A platform hidden while highlighted (e.g. switched off under the
  // pointer) stops being highlighted, so the others don't stay faded.
  const highlighted =
    hoveredDatasetIndex !== null && visibleDatasets.has(hoveredDatasetIndex)
      ? hoveredDatasetIndex
      : null

  // Use the segmented transform so datasets include _missingIndices for the
  // radarMissingSpokes plugin to draw dashed centre→axis spokes.
  const chartData = useMemo(() => transformRadarDataWithSegments(data), [data])

  // Visible platforms only; a hovered platform is brought forward and the
  // others faded.
  const filteredChartData = useMemo(() => {
    const datasets = chartData.datasets.flatMap((dataset, index) => {
      if (!visibleDatasets.has(index)) return []
      if (highlighted === null) return [dataset]
      const color = dataset.borderColor as string
      return [
        index === highlighted
          ? {
              ...dataset,
              borderWidth: 3,
              backgroundColor: withAlpha(color, 0.22)
            }
          : {
              ...dataset,
              borderColor: withAlpha(color, 0.2),
              pointBackgroundColor: withAlpha(color, 0.2),
              backgroundColor: 'transparent'
            }
      ]
    })
    return { ...chartData, datasets }
  }, [chartData, visibleDatasets, highlighted])

  // Shown platforms, with their colours, for the score table.
  const visible = data.flatMap((point, index) =>
    visibleDatasets.has(index)
      ? [{ ...point, color: getProtocolColor(point.protocol, index).border }]
      : []
  )

  const handleDatasetToggle = useCallback((index: number) => {
    setVisibleDatasets((previous) => {
      const next = new Set(previous)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }, [])

  const options = useMemo(() => {
    const baseOptions = getRadarChartOptions(
      resolvedTheme === 'dim' ? 'dark' : 'light',
      compact
    )
    return {
      ...baseOptions,
      plugins: {
        ...baseOptions.plugins,
        tooltip: { ...baseOptions.plugins?.tooltip, enabled: tooltipEnabled }
      }
    }
  }, [resolvedTheme, tooltipEnabled, compact])

  // Attached to this chart only (global registration draws it twice).
  const watermark = useWatermarkPlugin<'radar'>(resolvedTheme, {
    atCanvasCorner: true,
    fitWidth: 520
  })
  const plugins = useMemo(() => [...RADAR_PLUGINS, watermark], [watermark])

  // The chart (with a legend, which the page shows as chips) beside the
  // score table, as one image.
  const handleExport = async () => {
    if (!chartRef.current) return
    const image = await drawRadarWithScores({
      title,
      description,
      chart: snapshotChart(chartRef.current, RADAR_IMAGE_CHART_WIDTH, true),
      layers: chartData.labels,
      platforms: visible
    })
    exportChart({ current: image }, title.toLowerCase().replace(/\s+/g, '-'))
  }

  if (!data || data.length === 0) {
    return <RadarChartSkeleton className={className} />
  }

  const linkClass = `font-medium underline underline-offset-2 decoration-primary/40 hover:decoration-primary transition-colors duration-150 ${
    resolvedTheme === 'dim' ? 'text-primary' : 'text-base-content/80'
  }`

  const EDI_LAYERS = [
    {
      name: 'Consensus',
      description: (
        <>
          Measures the decentralisation of consensus participants (block
          producers). The metric used in the Decentralisation Compass is the
          Herfindahl-Hirschman Index (HHI), inverted and scaled. For broader
          comparisons across systems, metrics, and timeframes, see{' '}
          <Link to={consensusRoute.to} className={linkClass}>
            Consensus
          </Link>
          .
        </>
      ),
      details: [
        'Validator/miner distribution',
        'Voting power concentration',
        'Consensus participation rates',
        'Block production diversity'
      ],
      color: LAYER_CONFIG.consensus.color,
      icon: faIcon(faCubes)
    },
    {
      name: 'Tokenomics',
      description: (
        <>
          Measures the decentralisation of native asset (token) ownership. The
          metric used in the Decentralisation Compass is the 3-concentration
          ratio, inverted and scaled. For broader comparisons across systems,
          metrics, and timeframes, see{' '}
          <Link to={tokenomicsRoute.to} className={linkClass}>
            Tokenomics
          </Link>
          .
        </>
      ),
      details: [
        'Token distribution fairness',
        'Wealth concentration metrics',
        'Economic incentive alignment',
        'Staking participation'
      ],
      color: LAYER_CONFIG.tokenomics.color,
      icon: faIcon(faCoins)
    },
    {
      name: 'Software',
      description: (
        <>
          Measures the decentralisation of contributors to full node software
          implementations. The metric used in the Decentralisation Compass is
          the Herfindahl-Hirschman Index (HHI), inverted and scaled. For broader
          comparisons across systems, metrics, and timeframes, see{' '}
          <Link to={softwareRoute.to} className={linkClass}>
            Software
          </Link>
          .
        </>
      ),
      details: [
        'Developer contribution diversity',
        'Code repository distribution',
        'Implementation varieties',
        'Development governance'
      ],
      color: LAYER_CONFIG.software.color,
      icon: faIcon(faCode)
    },
    {
      name: 'Network',
      description: (
        <>
          Measures the decentralisation of organisations operating a network's
          full nodes. Note that for the case of Ethereum, this specifically
          refers to Execution Layer nodes. The metric used in the
          Decentralisation Compass is the Herfindahl-Hirschman Index (HHI),
          inverted and scaled. For broader comparisons across systems, metrics,
          and timeframes, see{' '}
          <Link to={networkRoute.to} className={linkClass}>
            Network
          </Link>
          .
        </>
      ),
      details: [
        'Node geographical spread',
        'Infrastructure diversity',
        'Network resilience',
        'Operational independence'
      ],
      color: LAYER_CONFIG.network.color,
      icon: faIcon(faNetworkWired)
    },
    {
      name: 'Geography',
      description: (
        <>
          Measures the decentralisation of countries where full nodes are
          located. Note that for the case of Ethereum, this specifically refers
          to Execution Layer nodes. The metric shown in the Decentralisation
          Compass is the Herfindahl-Hirschman Index (HHI), inverted and scaled.
          For broader comparisons across systems, metrics, and timeframes, see{' '}
          <Link to={geographyRoute.to} className={linkClass}>
            Geography
          </Link>
          .
        </>
      ),
      details: [
        'Global participant spread',
        'Regional concentration risks',
        'Regulatory jurisdiction diversity',
        'Physical infrastructure distribution'
      ],
      color: LAYER_CONFIG.geography.color,
      icon: faIcon(faGlobe)
    }
  ]

  return (
    <div
      className={`card border border-base-300 shadow-sm bg-base-100 overflow-hidden ${className}`}
    >
      {/* Card header */}
      <div className="flex items-center justify-between gap-3 border-b border-base-300 bg-base-200/50 px-4 py-2.5 sm:px-5 sm:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/20 sm:size-10"
            aria-hidden
          >
            <FontAwesomeIcon icon={faCompass} className="text-lg sm:text-xl" />
          </span>
          <div className="min-w-0">
            <h3 className="font-serif text-base font-bold leading-tight text-base-content sm:text-lg">
              {title}
            </h3>
            {description && (
              <p className="text-xs leading-snug text-base-content/60 sm:text-sm">
                {description}
              </p>
            )}
          </div>
        </div>
        <div
          role="toolbar"
          aria-label="Chart options"
          className="flex shrink-0 items-center gap-0.5 rounded-lg border border-base-300 bg-base-100 p-0.5 shadow-xs"
        >
          <button
            type="button"
            aria-pressed={tooltipEnabled}
            onClick={() => setTooltipEnabled((v) => !v)}
            className={TOOLBAR_BUTTON}
            title={
              tooltipEnabled
                ? 'Hide values when hovering the chart'
                : 'Show values when hovering the chart'
            }
          >
            <FontAwesomeIcon
              icon={tooltipEnabled ? faComment : faCommentSlash}
              className="w-3.5"
            />
            <span className="hidden sm:inline">Tooltips</span>
            <span className="sr-only sm:hidden">
              Tooltips {tooltipEnabled ? 'on' : 'off'}
            </span>
          </button>
          {showExport && (
            <>
              <span className="h-4 w-px bg-base-300" aria-hidden />
              <ExportPngButton toolbar compact onClick={handleExport} />
            </>
          )}
        </div>
      </div>

      {/* Chart beside the scores and layer notes when the card is wide. */}
      <div className="@container">
        {/* Chart 3:2 with the score table beside it; 2:1 without. */}
        <div
          className={`grid gap-4 p-4 sm:p-6 @4xl:gap-6 ${
            showScores
              ? '@4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'
              : '@4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'
          }`}
        >
          <div className="flex min-w-0 flex-col gap-3">
            <ProtocolToggleGroup
              items={data}
              selectedIndices={visibleDatasets}
              onChange={handleDatasetToggle}
              hoveredIndex={highlighted}
              onHoverChange={setHoveredDatasetIndex}
            />
            {/* Square; on phones it also uses the card's side padding. */}
            <div
              ref={boxRef}
              className="relative -mx-2 aspect-square @md:mx-auto @md:w-full @md:max-w-[36rem]"
            >
              <Radar
                data={filteredChartData}
                options={options}
                plugins={plugins}
                ref={(ref) => {
                  if (ref) {
                    chartRef.current = ref.canvas
                  }
                }}
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {showScores && (
              <RadarScores
                layers={chartData.labels}
                platforms={visible}
                hoveredProtocol={
                  highlighted === null ? null : data[highlighted]?.protocol
                }
                onHoverChange={(protocol) =>
                  setHoveredDatasetIndex(
                    protocol === null
                      ? null
                      : data.findIndex((d) => d.protocol === protocol)
                  )
                }
              />
            )}
            <AccordionGroup
              items={EDI_LAYERS.map((layer) => ({
                id: layer.name,
                title: layer.name,
                content: layer.description,
                icon: layer.icon,
                iconColor: layer.color
              }))}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// The scores behind the radar, one row per layer; the best score in each row
// is in bold. Hovering a platform's column highlights it on the chart.
function RadarScores({
  layers,
  platforms,
  hoveredProtocol,
  onHoverChange
}: {
  layers: string[]
  platforms: RadarScoresPlatform[]
  hoveredProtocol: string | null
  onHoverChange: (protocol: string | null) => void
}) {
  if (platforms.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-base-300 p-4 text-center text-sm text-base-content/55">
        Select a platform to see its scores.
      </p>
    )
  }
  return (
    <div className="overflow-hidden rounded-lg border border-base-300">
      <table className="w-full table-fixed text-sm">
        <thead className="bg-base-200 text-xs text-base-content/70">
          <tr>
            <th className="w-[30%] px-3 py-2 text-left font-semibold">Layer</th>
            {platforms.map((p) => (
              <th
                key={p.protocol}
                className="px-1 py-2 text-right text-[11px] font-semibold capitalize @md:text-xs"
                onMouseEnter={() => onHoverChange(p.protocol)}
                onMouseLeave={() => onHoverChange(null)}
              >
                <span className="flex flex-col items-end gap-1 @md:flex-row @md:items-center @md:justify-end @md:gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: p.color
                    }}
                  />
                  <span className="truncate">{p.protocol}</span>
                </span>
              </th>
            ))}
            <th className="w-2" aria-hidden />
          </tr>
        </thead>
        <tbody>
          {layers.map((layer) => {
            const best = getBestRadarScore(platforms, layer)
            return (
              <tr key={layer} className="border-t border-base-300">
                <td className="px-3 py-1.5 text-base-content/80">{layer}</td>
                {platforms.map((p) => (
                  <td
                    key={p.protocol}
                    className={`px-1 py-1.5 text-right tabular-nums transition-opacity ${
                      getRadarScore(p, layer) === best
                        ? 'font-semibold text-base-content'
                        : 'text-base-content/70'
                    } ${
                      hoveredProtocol && hoveredProtocol !== p.protocol
                        ? 'opacity-40'
                        : ''
                    }`}
                  >
                    {getRadarScore(p, layer)?.toFixed(1) ?? '—'}
                  </td>
                ))}
                <td aria-hidden />
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="border-t border-base-300 bg-base-200/40 px-3 py-1.5 text-[11px] leading-snug text-base-content/55">
        {RADAR_SCORES_NOTE} {RADAR_BEST_NOTE}
      </p>
    </div>
  )
}

function RadarChartSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`card border border-base-300 shadow-sm bg-base-100 overflow-hidden ${className}`}
    >
      <div className="px-4 sm:px-6 py-3 sm:py-4 bg-base-200/50 border-b border-base-300">
        <div className="h-5 w-48 bg-base-200 animate-pulse rounded" />
      </div>
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <div className="loading loading-spinner loading-md text-primary" />
          <p className="text-xs text-base-content/50">
            Loading comparison data…
          </p>
        </div>
      </div>
    </div>
  )
}
