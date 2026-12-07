import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Tooltip, type Metric } from '@/components'
import { LAYER_CONFIG } from '@/config/layers'
import { useElementWidth } from '@/hooks/useElementWidth'
import {
  describeComparison,
  formatMetricValue,
  getComparison,
  getLedgerColor,
  getLedgerDisplayName,
  getPanelMetrics,
  getPeriods,
  getPeriodSeries,
  getShortMetricTitle,
  type LayerType,
  type PanelCompare,
  type PanelPeriod
} from '@/utils'
import type { DataEntry } from '@/utils/types'
import { PanelHeader } from './PanelHeader'
import { MetricDelta } from './MetricDelta'
import { MetricBandBadge } from './MetricBandBadge'
import { MetricValue } from './MetricValue'
import { Sparkline } from './Sparkline'
import { PeriodStepper } from './PeriodStepper'

export type MetricScorecardRow = {
  id: string
  label?: string
  sublabel?: string
  // Selections behind the row's numbers (e.g. Role: Commenter).
  filters?: { label: string; value: string }[]
  data: DataEntry[]
  loading?: boolean
  // Element id to scroll to; adds a "View charts" link.
  targetId?: string
  // Series within a system (e.g. Bitcoin's two discussion sources).
  // Defaults to the system itself.
  ledgersFor?: (system: string) => string[]
}

export interface MetricScorecardProps {
  // Layer for ledger colours, names and panel defaults.
  layer: LayerType
  // One per dataset (e.g. a lifecycle stage); most layers have one. Several
  // datasets get a card each; a single one is split across cards by width.
  rows: MetricScorecardRow[]
  systems: string[]
  // Metrics to pick from; `metricIds` chooses which and in what order.
  metrics: readonly Metric[]
  // Defaults come from LAYER_CONFIG[layer].panels.
  metricIds?: string[]
  unit?: PanelPeriod
  compareTo?: PanelCompare
  title?: string
  info?: ReactNode
  // Heading of the first column.
  rowHeader?: string
}

// Narrowest a card of rows can be before its cells overflow (the name
// column plus one per metric), and the gap between cards and around them
// (px; matches gap-2 p-2).
const groupMinWidth = (metricCount: number) => 220 + 124 * metricCount
const GROUP_GAP = 8

// As many cards as fit side by side in `width`, at most `max`:
// n cards need n * minWidth + (n + 1) * GROUP_GAP.
function groupCount(width: number, max: number, minWidth: number) {
  const fit = Math.floor((width - GROUP_GAP) / (minWidth + GROUP_GAP))
  return Math.max(1, Math.min(fit, max))
}

// Splits items into `count` consecutive groups of near-equal size.
function chunk<T>(items: T[], count: number): T[][] {
  const size = Math.ceil(items.length / count)
  return Array.from({ length: count }, (_, i) =>
    items.slice(i * size, (i + 1) * size)
  ).filter((group) => group.length > 0)
}

function defaultInfo(compareTo: PanelCompare) {
  return `The latest value of each metric per system, with the change since ${describeComparison(compareTo)} (green = less concentrated, red = more concentrated). Use the arrows or the period menu to see an earlier period. The date under a system is its period and what it's compared with; a date next to a value means that series ends earlier.`
}

// A metric's value in the picked period (null = its latest with data), and
// what it's compared against.
function latestStat(
  data: DataEntry[],
  ledger: string,
  metric: string,
  unit: PanelPeriod,
  compareTo: PanelCompare,
  picked: number | null
) {
  const series = getPeriodSeries(data, ledger, metric, unit)
  let index = series.length - 1
  if (picked !== null) {
    index = series.findIndex((p) => p.period === picked)
    if (index >= 0 && series[index].value === null) index = -1
  } else while (index >= 0 && series[index].value === null) index--
  const latest = index >= 0 ? series[index] : undefined
  const comparison = latest && getComparison(series, index, compareTo, unit)
  return { series, latest, comparison }
}

// The date and comparison most of a ledger's metrics share, shown once
// beside the system name in the compact layout.
function rowContext(
  data: DataEntry[],
  ledger: string,
  metrics: Metric[],
  unit: PanelPeriod,
  compareTo: PanelCompare,
  picked: number | null
) {
  const stats = metrics.map((m) =>
    latestStat(data, ledger, m.metric, unit, compareTo, picked)
  )
  const newest = stats.reduce<(typeof stats)[number] | undefined>(
    (best, s) =>
      s.latest && (!best?.latest || s.latest.period > best.latest.period)
        ? s
        : best,
    undefined
  )
  if (!newest?.latest) return undefined
  return {
    period: newest.latest.period,
    label: newest.latest.label,
    since: newest.comparison?.point?.label
  }
}

// Widest value and change (in characters) of a metric across ledgers, so
// every compact cell in a column reserves the same space and lines up.
type CompactWidths = { value: number; delta: number }

function compactWidths(
  data: DataEntry[],
  ledgers: string[],
  metric: Metric,
  unit: PanelPeriod,
  compareTo: PanelCompare,
  picked: number | null
): CompactWidths {
  let value = 1
  let delta = 2 // "±0" / "—"
  ledgers.forEach((ledger) => {
    const { latest, comparison } = latestStat(
      data,
      ledger,
      metric.metric,
      unit,
      compareTo,
      picked
    )
    if (latest?.value == null) return
    value = Math.max(
      value,
      formatMetricValue(latest.value, metric.decimals).length
    )
    const prev = comparison?.point?.value
    if (prev != null)
      delta = Math.max(
        delta,
        formatMetricValue(Math.abs(latest.value - prev), metric.decimals).length
      )
  })
  return { value, delta }
}

// One line: trend, value, change and band.
function CompactStat({
  ledger,
  metric,
  data,
  unit,
  compareTo,
  context,
  color,
  widths,
  picked
}: {
  ledger: string
  metric: Metric
  data: DataEntry[]
  unit: PanelPeriod
  compareTo: PanelCompare
  context?: { period: number; since?: string }
  color: string
  widths: CompactWidths
  picked: number | null
}) {
  const { series, latest, comparison } = latestStat(
    data,
    ledger,
    metric.metric,
    unit,
    compareTo,
    picked
  )
  if (latest?.value == null)
    return <span className="text-sm text-base-content/30">—</span>
  return (
    <div className="flex items-center gap-1 whitespace-nowrap">
      <div className="mr-0.5 w-6 shrink-0">
        <Sparkline
          series={series}
          periods={series.map((p) => p.period)}
          selected={latest.period}
          color={color}
        />
      </div>
      {/* Fixed-width value (right-aligned) and change, so columns align. */}
      <span
        className="shrink-0 text-right text-base font-semibold"
        style={{ minWidth: `${widths.value}ch` }}
      >
        <MetricValue value={latest.value} decimals={metric.decimals} />
      </span>
      <span
        className="shrink-0 text-[11px] font-medium"
        style={{ minWidth: `calc(${widths.delta}ch + 14px)` }}
      >
        <MetricDelta
          metric={metric.metric}
          current={latest.value}
          previous={comparison?.point}
          missingLabel={comparison?.missing}
          decimals={metric.decimals}
          unit={unit}
          impliedSince={context?.since ?? ''}
        />
      </span>
      <MetricBandBadge metric={metric.metric} value={latest.value} short />
      {latest.period !== context?.period && (
        <span className="text-[10px] text-base-content/45 tabular-nums">
          {latest.label}
        </span>
      )}
    </div>
  )
}

// Wraps a long name when the column is tight.
// A platform as a block for narrow cards: name and date, then each metric
// in a grid that wraps, so nothing scrolls sideways.
function StackedLedger({
  ledger,
  layer,
  metrics,
  data,
  unit,
  compareTo,
  context,
  picked
}: {
  ledger: string
  layer: LayerType
  metrics: Metric[]
  data: DataEntry[]
  unit: PanelPeriod
  compareTo: PanelCompare
  context?: ReturnType<typeof rowContext>
  picked: number | null
}) {
  const color = getLedgerColor(ledger, layer)
  return (
    <li className="@container flex flex-col gap-2 px-3 py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <SystemName system={ledger} layer={layer} />
        {context && (
          <span className="text-[10px] text-base-content/45 tabular-nums">
            {context.label}
            {context.since && ` · vs ${context.since}`}
          </span>
        )}
      </div>
      {/* Tiles grow to fill the row, so a wrapped one leaves no gap; four
          go two by two rather than three and one. */}
      <div
        className={
          metrics.length === 4
            ? 'grid grid-cols-2 gap-2 @lg:grid-cols-4'
            : 'flex flex-wrap gap-2'
        }
      >
        {metrics.map((m) => {
          const { series, latest, comparison } = latestStat(
            data,
            ledger,
            m.metric,
            unit,
            compareTo,
            picked
          )
          return (
            <div
              key={m.metric}
              className="flex min-w-0 flex-[1_1_6.5rem] flex-col gap-1 rounded-md bg-base-200/40 px-2 py-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <MetricHeading metric={m} />
                {latest?.value != null && (
                  <MetricBandBadge
                    metric={m.metric}
                    value={latest.value}
                    short
                  />
                )}
              </div>
              {latest?.value != null ? (
                <>
                  <div className="flex items-baseline gap-1.5">
                    <MetricValue
                      value={latest.value}
                      decimals={m.decimals}
                      className="text-base"
                    />
                    <MetricDelta
                      metric={m.metric}
                      current={latest.value}
                      previous={comparison?.point}
                      missingLabel={comparison?.missing}
                      decimals={m.decimals}
                      unit={unit}
                      impliedSince={context?.since ?? ''}
                    />
                  </div>
                  <Sparkline
                    series={series}
                    periods={series.map((p) => p.period)}
                    selected={latest.period}
                    color={color}
                    className="h-5"
                  />
                </>
              ) : (
                <span className="text-sm text-base-content/30">—</span>
              )}
            </div>
          )
        })}
      </div>
    </li>
  )
}

function SystemName({ system, layer }: { system: string; layer: LayerType }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold leading-tight text-base-content">
      <span
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: getLedgerColor(system, layer) }}
      />
      {getLedgerDisplayName(system, layer)}
    </span>
  )
}

function MetricHeading({ metric }: { metric: Metric }) {
  return (
    <Tooltip content={metric.title}>
      <span
        tabIndex={0}
        className="cursor-help text-[11px] font-semibold uppercase tracking-wide text-base-content/75"
      >
        {getShortMetricTitle(metric)}
      </span>
    </Tooltip>
  )
}

const scrollTo = (id: string) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

// The page selections behind a row's numbers, e.g. "Threshold None".
function FilterChips({
  filters
}: {
  filters: NonNullable<MetricScorecardRow['filters']>
}) {
  return (
    <span className="flex flex-wrap gap-1">
      {filters.map((f) => (
        <span
          key={f.label}
          className="badge badge-xs h-auto py-0.5 gap-1 border-base-300 bg-base-200/60 whitespace-nowrap"
        >
          <span className="text-base-content/50">{f.label}</span>
          <span className="text-base-content/80">{f.value}</span>
        </span>
      ))}
    </span>
  )
}

// A dataset's heading on one line (wrapping when tight): label and
// sublabel, filter chips, and a "View charts" link.
function RowHeading({ row }: { row: MetricScorecardRow }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {(row.label || row.sublabel) && (
        <span className="flex flex-wrap items-baseline gap-x-2">
          {row.label && (
            <span className="text-sm font-medium text-base-content">
              {row.label}
            </span>
          )}
          {row.sublabel && (
            <span className="text-[11px] text-base-content/50">
              {row.sublabel}
            </span>
          )}
        </span>
      )}
      {row.filters && row.filters.length > 0 && (
        <FilterChips filters={row.filters} />
      )}
      {row.targetId && (
        <button
          type="button"
          onClick={() => scrollTo(row.targetId!)}
          className="ml-auto whitespace-nowrap text-[11px] text-primary/80 hover:text-primary hover:underline"
          aria-label={`Go to ${row.label ?? 'the'} charts`}
        >
          View charts ↓
        </button>
      )}
    </div>
  )
}

// Latest values per system, as compact tables in cards that sit side by side
// as width allows.
export function MetricScorecard({
  layer,
  rows,
  systems,
  metrics: metricsProp,
  metricIds = LAYER_CONFIG[layer].panels.scorecardMetrics,
  unit = LAYER_CONFIG[layer].panels.unit,
  compareTo = LAYER_CONFIG[layer].panels.compareTo,
  title = 'At a glance',
  info = defaultInfo(compareTo),
  rowHeader = ''
}: MetricScorecardProps) {
  const metrics = getPanelMetrics(metricsProp, metricIds)
  const fluidRef = useRef<HTMLDivElement>(null)
  const fluidWidth = useElementWidth(fluidRef)
  const ledgersOf = (row: MetricScorecardRow) =>
    systems.flatMap((system) => row.ledgersFor?.(system) ?? [system])
  // Every period any row has data for, to step through.
  const periods = useMemo(
    () =>
      [
        ...new Set(
          rows.flatMap((row) => getPeriods(row.data, ledgersOf(row), unit))
        )
      ].sort((a, b) => a - b),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, systems, unit]
  )
  // null = Latest: each system shows its own most recent period.
  const [pickedState, setPicked] = useState<number | null>(null)
  const picked =
    pickedState !== null && periods.includes(pickedState) ? pickedState : null
  const minWidth = groupMinWidth(metrics.length)
  // The layer's panels switch (after the hooks, which must always run).
  if (!LAYER_CONFIG[layer].panels.enabled) return null

  // One dataset: its systems split across cards. Several: a card each, with
  // the dataset's heading on top.
  const single = rows.length === 1 ? rows[0] : undefined
  const groups = single
    ? chunk(
        ledgersOf(single),
        groupCount(fluidWidth, ledgersOf(single).length, minWidth)
      ).map((ledgers, i) => ({
        key: `${single.id}-${i}`,
        row: single,
        ledgers
      }))
    : rows.map((row) => ({ key: row.id, row, ledgers: ledgersOf(row) }))
  const columns = single
    ? groups.length
    : groupCount(fluidWidth, rows.length, minWidth)
  const boxed = groups.length > 1
  // Narrower than a table needs (e.g. phones): stacked blocks instead.
  const stacked = fluidWidth > 0 && fluidWidth / columns < minWidth
  // A lone dataset's chips go in the title bar rather than a row of their own.
  const headerFilters =
    single?.filters?.length &&
    !single.label &&
    !single.sublabel &&
    !single.targetId
      ? single.filters
      : undefined
  // Same column widths across a dataset's cards, so they line up.
  const widthsByRow = new Map(
    rows.map((row) => [
      row.id,
      row.loading
        ? undefined
        : metrics.map((m) =>
            compactWidths(row.data, ledgersOf(row), m, unit, compareTo, picked)
          )
    ])
  )

  return (
    <div className="card border border-base-300 shadow-sm overflow-hidden bg-base-100 w-full">
      <PanelHeader title={title} info={info}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {headerFilters && <FilterChips filters={headerFilters} />}
          <PeriodStepper
            periods={periods}
            picked={picked}
            onPick={setPicked}
            unit={unit}
          />
        </div>
      </PanelHeader>
      {single && !headerFilters && (single.label || single.filters?.length) && (
        <div className="px-4 py-2 border-b border-base-300 bg-base-200/40">
          <RowHeading row={single} />
        </div>
      )}
      <div
        ref={fluidRef}
        className={`grid ${boxed ? 'gap-2 p-2' : ''}`}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {groups.map(({ key, row, ledgers }) => {
          const widths = widthsByRow.get(row.id)
          return (
            <div
              key={key}
              className={`overflow-x-auto ${boxed ? 'rounded-lg border border-base-300' : ''}`}
            >
              {!single && (
                <div className="px-3 py-2 border-b border-base-300 bg-base-200/40">
                  <RowHeading row={row} />
                </div>
              )}
              {stacked ? (
                <ul className="divide-y divide-base-300">
                  {ledgers.map((ledger) => (
                    <StackedLedger
                      key={ledger}
                      ledger={ledger}
                      layer={layer}
                      metrics={metrics}
                      data={row.data}
                      unit={unit}
                      compareTo={compareTo}
                      context={
                        row.loading
                          ? undefined
                          : rowContext(
                              row.data,
                              ledger,
                              metrics,
                              unit,
                              compareTo,
                              picked
                            )
                      }
                      picked={picked}
                    />
                  ))}
                </ul>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    {/* Tinted header; the pinned cell matches it. */}
                    <tr className="border-b border-base-300 bg-base-200">
                      <th className="sticky left-0 z-10 bg-base-200 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-base-content/75">
                        {rowHeader}
                      </th>
                      {metrics.map((m) => (
                        <th key={m.metric} className="px-1.5 py-2 font-normal">
                          <MetricHeading metric={m} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ledgers.map((ledger) => {
                      const context = row.loading
                        ? undefined
                        : rowContext(
                            row.data,
                            ledger,
                            metrics,
                            unit,
                            compareTo,
                            picked
                          )
                      return (
                        <tr
                          key={ledger}
                          className="border-b border-base-300 last:border-b-0"
                        >
                          <th
                            scope="row"
                            className="sticky left-0 z-10 bg-base-100 pl-3 pr-1.5 py-1.5 font-normal"
                          >
                            <SystemName system={ledger} layer={layer} />
                            {context && (
                              <span className="block pl-4 text-[10px] leading-tight text-base-content/45 tabular-nums">
                                <span className="whitespace-nowrap">
                                  {context.label}
                                </span>
                                {context.since && (
                                  <>
                                    {' · '}
                                    <span className="whitespace-nowrap">
                                      vs {context.since}
                                    </span>
                                  </>
                                )}
                              </span>
                            )}
                          </th>
                          {metrics.map((m, i) => (
                            <td key={m.metric} className="px-1.5 py-1.5">
                              {!widths ? (
                                <div className="h-5 w-20 rounded bg-base-200 animate-pulse" />
                              ) : (
                                <CompactStat
                                  ledger={ledger}
                                  metric={m}
                                  data={row.data}
                                  unit={unit}
                                  compareTo={compareTo}
                                  context={context}
                                  color={getLedgerColor(ledger, layer)}
                                  widths={widths[i]}
                                  picked={picked}
                                />
                              )}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
