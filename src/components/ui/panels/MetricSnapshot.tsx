import { useMemo, useState, type ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faChevronLeft,
  faChevronRight,
  faRotateLeft
} from '@fortawesome/free-solid-svg-icons'
import { Tooltip, type Metric } from '@/components'
import { LAYER_CONFIG } from '@/config/layers'
import {
  describeComparison,
  formatPeriodKey,
  getComparison,
  getLedgerColor,
  getLedgerDisplayName,
  getLedgers,
  getPanelMetrics,
  getPeriods,
  getPeriodSeries,
  getShortMetricTitle,
  type LayerType,
  type PanelCompare,
  type PanelPeriod,
  type PeriodPoint
} from '@/utils'
import type { DataEntry } from '@/utils/types'
import { PanelHeader } from './PanelHeader'
import { MetricDelta } from './MetricDelta'
import { MetricBandBadge } from './MetricBandBadge'
import { MetricValue } from './MetricValue'
import { Sparkline } from './Sparkline'
import { PeriodPicker } from './PeriodPicker'

export interface MetricSnapshotProps {
  // Layer for ledger colours and names.
  layer: LayerType
  metrics: readonly Metric[]
  data: DataEntry[]
  loading?: boolean
  selectedLedgers?: Set<string>
  // Defaults come from LAYER_CONFIG[layer].panels.
  metricIds?: string[]
  unit?: PanelPeriod
  compareTo?: PanelCompare
  title?: string
  info?: ReactNode
  // Context under each ledger's name (e.g. "80 authors · 116 PRs").
  contextLines?: (raw: DataEntry) => string[]
  // Explains an empty value (e.g. "No ratification events").
  emptyLabel?: (raw: DataEntry) => string | null
}

function defaultInfo(compareTo: PanelCompare) {
  return `Each system's values for the selected period (under Latest, each system's own most recent period), with the change since ${describeComparison(compareTo)} (green = less concentrated, red = more concentrated). The small line shows the trend across all periods. Hover a value for the exact figure from the CSV.`
}

function StatCell({
  metric,
  series,
  selected,
  unit,
  compareTo,
  color,
  emptyText
}: {
  metric: Metric
  series: PeriodPoint[]
  selected: number
  unit: PanelPeriod
  compareTo: PanelCompare
  color: string
  emptyText: string
}) {
  const index = series.findIndex((p) => p.period === selected)
  const point = index === -1 ? undefined : series[index]
  const comparison =
    index === -1 ? undefined : getComparison(series, index, compareTo, unit)

  return (
    // Grows to share the card's width with its neighbours (fluid wrap).
    <div className="flex flex-[1_1_8.5rem] flex-col gap-1 min-w-0 rounded-lg bg-base-200/40 px-2.5 py-2">
      {/* Label with the band badge beside it, so every cell is one height. */}
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <Tooltip content={metric.description ?? metric.title}>
          <span
            tabIndex={0}
            className="cursor-help text-[11px] font-medium uppercase tracking-wide text-base-content/55 truncate"
          >
            {getShortMetricTitle(metric)}
          </span>
        </Tooltip>
        {point?.value != null && (
          <MetricBandBadge
            metric={metric.metric}
            value={point.value}
            short
            className="shrink-0"
          />
        )}
      </div>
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
            previous={comparison?.point}
            missingLabel={comparison?.missing}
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
      {/* Spans this ledger's own history, pinned to the cell bottom. */}
      <Sparkline
        series={series}
        periods={series.map((p) => p.period)}
        selected={selected}
        color={color}
        className="mt-auto h-8"
      />
    </div>
  )
}

function LedgerCard({
  layer,
  ledger,
  metrics,
  data,
  periods,
  picked,
  unit,
  compareTo,
  contextLines,
  emptyLabel
}: {
  layer: LayerType
  ledger: string
  metrics: readonly Metric[]
  data: DataEntry[]
  periods: number[]
  // null = this ledger's own latest period with a value.
  picked: number | null
  unit: PanelPeriod
  compareTo: PanelCompare
  contextLines?: (raw: DataEntry) => string[]
  emptyLabel?: (raw: DataEntry) => string | null
}) {
  const color = getLedgerColor(ledger, layer)
  const seriesByMetric = metrics.map((m) =>
    getPeriodSeries(data, ledger, m.metric, unit)
  )
  const own = seriesByMetric[0] ?? []
  // Every metric's series has the same periods (one row per period).
  let last = own.length - 1
  while (last >= 0 && seriesByMetric.every((s) => s[last].value === null))
    last--
  const ownLatest = own[last]?.period
  const latest = periods[periods.length - 1]
  const selected = picked ?? ownLatest ?? latest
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
    // Grows to fill its row, so a short last row leaves no gap; the top
    // edge carries the ledger's colour.
    <div
      className={`flex flex-[1_1_18rem] flex-col gap-2.5 min-w-0 rounded-xl border border-base-300 border-t-[3px] bg-base-100 p-3 ${row ? '' : 'opacity-60'}`}
      style={{ borderTopColor: color }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="size-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-sm font-semibold text-base-content truncate">
          {getLedgerDisplayName(ledger, layer)}
        </span>
        {picked === null && (
          <span className="ml-auto shrink-0 text-[11px] text-base-content/45 tabular-nums">
            {formatPeriodKey(selected, unit)}
          </span>
        )}
      </div>
      {contextLines && (
        <div className="text-[11px] leading-snug text-base-content/55 min-h-4">
          {lines.length > 0 ? lines.join(' · ') : ' '}
        </div>
      )}
      <div className="flex flex-1 flex-wrap gap-2">
        {metrics.map((m, i) => (
          <StatCell
            key={m.metric}
            metric={m}
            series={seriesByMetric[i]}
            selected={selected}
            unit={unit}
            compareTo={compareTo}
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
  metrics: metricsProp,
  metricIds = LAYER_CONFIG[layer].panels.snapshotMetrics,
  data,
  loading,
  selectedLedgers,
  unit = LAYER_CONFIG[layer].panels.unit,
  compareTo = LAYER_CONFIG[layer].panels.compareTo,
  title = 'Snapshot',
  info = defaultInfo(compareTo),
  contextLines,
  emptyLabel
}: MetricSnapshotProps) {
  const metrics = getPanelMetrics(metricsProp, metricIds)
  const ledgers = useMemo(
    () => getLedgers(data, selectedLedgers),
    [data, selectedLedgers]
  )
  const periods = useMemo(
    () => getPeriods(data, ledgers, unit),
    [data, ledgers, unit]
  )
  // null = Latest: each ledger shows its own most recent period, and the
  // view follows new data or filters.
  const [pickedState, setPicked] = useState<number | null>(null)
  const picked =
    pickedState !== null && periods.includes(pickedState) ? pickedState : null
  const latest = periods[periods.length - 1]
  const index = picked === null ? periods.length - 1 : periods.indexOf(picked)
  const isLatest = picked === null
  // The layer's panels switch (after the hooks, which must always run).
  if (!LAYER_CONFIG[layer].panels.enabled) return null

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
            {unit === 'month' ? (
              <PeriodPicker
                periods={periods}
                picked={picked}
                onPick={setPicked}
              />
            ) : (
              <span
                className="min-w-12 text-center text-sm font-semibold tabular-nums whitespace-nowrap"
                aria-live="polite"
              >
                {formatPeriodKey(picked ?? latest, unit)}
              </span>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              aria-label={`Next ${unit}`}
              disabled={isLatest}
              onClick={() =>
                setPicked(
                  index + 1 >= periods.length - 1 ? null : periods[index + 1]
                )
              }
            >
              <FontAwesomeIcon icon={faChevronRight} className="w-2.5 h-2.5" />
            </button>
            {isLatest ? (
              // The dropdown already reads "Latest" for monthly data.
              unit !== 'month' && (
                <span className="badge badge-soft badge-primary badge-xs ml-1">
                  Latest
                </span>
              )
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
          <div className="flex flex-wrap gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-64 flex-[1_1_18rem] rounded-xl bg-base-200 animate-pulse"
              />
            ))}
          </div>
        ) : ledgers.length === 0 || periods.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-sm text-base-content/40">
            No data for the selected systems
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {ledgers.map((ledger) => (
              <LedgerCard
                key={ledger}
                layer={layer}
                ledger={ledger}
                metrics={metrics}
                data={data}
                periods={periods}
                picked={picked}
                unit={unit}
                compareTo={compareTo}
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
