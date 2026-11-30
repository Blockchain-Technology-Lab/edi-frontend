import { useMemo, useState, type ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faChevronLeft,
  faChevronRight,
  faRotateLeft
} from '@fortawesome/free-solid-svg-icons'
import { Tooltip, type Metric } from '@/components'
import {
  formatPeriodKey,
  getLedgerColor,
  getLedgerDisplayName,
  getLedgers,
  getPeriods,
  getPeriodSeries,
  getShortMetricTitle,
  type LayerType,
  type PanelPeriod,
  type PeriodPoint
} from '@/utils'
import type { DataEntry } from '@/utils/types'
import { PanelHeader } from './PanelInfoButton'
import { MetricDelta } from './MetricDelta'
import { MetricBandBadge } from './MetricBandBadge'
import { MetricValue } from './MetricValue'
import { Sparkline } from './Sparkline'

export interface MetricSnapshotProps {
  // Layer for ledger colours and names.
  layer: LayerType
  metrics: Metric[]
  data: DataEntry[]
  loading?: boolean
  selectedLedgers?: Set<string>
  unit?: PanelPeriod
  title?: string
  info?: ReactNode
  // Context under each ledger's name (e.g. "80 authors · 116 PRs").
  contextLines?: (raw: DataEntry) => string[]
  // Explains an empty value (e.g. "No ratification events").
  emptyLabel?: (raw: DataEntry) => string | null
}

const DEFAULT_INFO =
  "Each system's values for the selected period, with the change since its previous period with data (green = less concentrated, red = more concentrated). The small line shows the trend across all periods. Hover a value for the exact figure from the CSV."

function StatCell({
  metric,
  series,
  periods,
  selected,
  unit,
  color,
  emptyText
}: {
  metric: Metric
  series: PeriodPoint[]
  periods: number[]
  selected: number
  unit: PanelPeriod
  color: string
  emptyText: string
}) {
  const index = series.findIndex((p) => p.period === selected)
  const point = index === -1 ? undefined : series[index]
  const previous = series
    .slice(0, Math.max(index, 0))
    .reverse()
    .find((p) => p.value !== null)

  return (
    <div className="flex flex-col gap-1 min-w-0 rounded-lg bg-base-200/40 px-2.5 py-2">
      <Tooltip content={metric.description ?? metric.title}>
        <span
          tabIndex={0}
          className="self-start cursor-help text-[11px] font-medium uppercase tracking-wide text-base-content/55 truncate"
        >
          {getShortMetricTitle(metric)}
        </span>
      </Tooltip>
      {point?.value != null ? (
        <>
          <Tooltip content={`Exact value: ${point.raw[metric.metric]}`}>
            <span tabIndex={0} className="self-start cursor-help">
              <MetricValue
                value={point.value}
                decimals={metric.decimals}
                className="text-base"
              />
            </span>
          </Tooltip>
          <MetricDelta
            metric={metric.metric}
            current={point.value}
            previous={previous}
            decimals={metric.decimals}
            unit={unit}
          />
        </>
      ) : (
        <>
          <span className="text-xl font-semibold leading-none text-base-content/30">
            —
          </span>
          <span className="text-[11px] text-base-content/50">{emptyText}</span>
        </>
      )}
      <Sparkline
        series={series}
        periods={periods}
        selected={selected}
        color={color}
      />
      {point?.value != null && (
        <MetricBandBadge
          metric={metric.metric}
          value={point.value}
          className="self-start h-auto py-0.5"
        />
      )}
    </div>
  )
}

function LedgerCard({
  layer,
  ledger,
  metrics,
  data,
  periods,
  selected,
  unit,
  contextLines,
  emptyLabel
}: {
  layer: LayerType
  ledger: string
  metrics: Metric[]
  data: DataEntry[]
  periods: number[]
  selected: number
  unit: PanelPeriod
  contextLines?: (raw: DataEntry) => string[]
  emptyLabel?: (raw: DataEntry) => string | null
}) {
  const color = getLedgerColor(ledger, layer)
  const seriesByMetric = metrics.map((m) =>
    getPeriodSeries(data, ledger, m.metric, unit)
  )
  const own = seriesByMetric[0] ?? []
  const row = own.find((p) => p.period === selected)?.raw
  // Set when the section marks this period as empty.
  const sectionEmpty = row ? emptyLabel?.(row) : null
  const emptyText =
    sectionEmpty ||
    (row || own.length === 0
      ? `No data in ${formatPeriodKey(selected, unit)}`
      : selected < own[0].period
        ? `Data starts ${own[0].label}`
        : `Data ends ${own[own.length - 1].label}`)
  const lines = row && !sectionEmpty && contextLines ? contextLines(row) : []

  return (
    <div
      className={`rounded-xl border border-base-300 bg-base-100 p-3 flex flex-col gap-2.5 ${row ? '' : 'opacity-60'}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="size-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-sm font-semibold text-base-content truncate">
          {getLedgerDisplayName(ledger, layer)}
        </span>
      </div>
      {contextLines && (
        <div className="text-[11px] leading-snug text-base-content/55 min-h-4">
          {lines.length > 0 ? lines.join(' · ') : ' '}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {metrics.map((m, i) => (
          <StatCell
            key={m.metric}
            metric={m}
            series={seriesByMetric[i]}
            periods={periods}
            selected={selected}
            unit={unit}
            color={color}
            emptyText={emptyText}
          />
        ))}
      </div>
    </div>
  )
}

// Per-ledger cards for one period, with a stepper to move through periods.
export function MetricSnapshot({
  layer,
  metrics,
  data,
  loading,
  selectedLedgers,
  unit = 'year',
  title = 'Snapshot',
  info = DEFAULT_INFO,
  contextLines,
  emptyLabel
}: MetricSnapshotProps) {
  const ledgers = useMemo(
    () => getLedgers(data, selectedLedgers),
    [data, selectedLedgers]
  )
  const periods = useMemo(
    () => getPeriods(data, ledgers, unit),
    [data, ledgers, unit]
  )
  // null = follow the latest period as data or filters change.
  const [picked, setPicked] = useState<number | null>(null)
  const latest = periods[periods.length - 1]
  const selected = picked !== null && periods.includes(picked) ? picked : latest
  const index = periods.indexOf(selected)
  const isLatest = selected === latest

  return (
    <div className="card border border-base-300 shadow-sm overflow-hidden bg-base-100 w-full">
      <PanelHeader title={title} info={info}>
        {periods.length > 0 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              aria-label={`Previous ${unit}`}
              disabled={index <= 0}
              onClick={() => setPicked(periods[index - 1])}
            >
              <FontAwesomeIcon icon={faChevronLeft} className="w-2.5 h-2.5" />
            </button>
            <span
              className="min-w-12 text-center text-sm font-semibold tabular-nums whitespace-nowrap"
              aria-live="polite"
            >
              {formatPeriodKey(selected, unit)}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              aria-label={`Next ${unit}`}
              disabled={isLatest}
              onClick={() => setPicked(periods[index + 1])}
            >
              <FontAwesomeIcon icon={faChevronRight} className="w-2.5 h-2.5" />
            </button>
            {isLatest ? (
              <span className="badge badge-soft badge-primary badge-xs ml-1">
                Latest
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="btn btn-ghost btn-xs gap-1 text-primary"
              >
                <FontAwesomeIcon icon={faRotateLeft} className="w-2.5 h-2.5" />
                Latest
              </button>
            )}
          </div>
        )}
      </PanelHeader>
      <div className="p-3 sm:p-4">
        {loading ? (
          <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-64 rounded-xl bg-base-200 animate-pulse"
              />
            ))}
          </div>
        ) : ledgers.length === 0 || periods.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-sm text-base-content/40">
            No data for the selected systems
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
            {ledgers.map((ledger) => (
              <LedgerCard
                key={ledger}
                layer={layer}
                ledger={ledger}
                metrics={metrics}
                data={data}
                periods={periods}
                selected={selected}
                unit={unit}
                contextLines={contextLines}
                emptyLabel={emptyLabel}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
