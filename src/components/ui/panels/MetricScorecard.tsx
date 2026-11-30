import type { ReactNode } from 'react'
import { Tooltip, type Metric } from '@/components'
import {
  getLedgerColor,
  getLedgerDisplayName,
  getPeriodKey,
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

export type MetricScorecardRow = {
  id: string
  label: string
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
  // Layer for ledger colours and names.
  layer: LayerType
  rows: MetricScorecardRow[]
  systems: string[]
  // Shown side by side under each system.
  metrics: Metric[]
  unit?: PanelPeriod
  title?: string
  info?: ReactNode
  // Heading of the row label column.
  rowHeader?: string
}

const DEFAULT_INFO =
  'The latest value of each metric per row and system, with the change since the previous period (green = less concentrated, red = more concentrated). A small date next to a value means that series ends earlier.'

function latestWithPrevious(series: PeriodPoint[]) {
  const withValue = series.filter((p) => p.value !== null)
  return {
    latest: withValue[withValue.length - 1],
    previous: withValue[withValue.length - 2]
  }
}

function MetricStat({
  ledger,
  metric,
  data,
  unit,
  latestPeriod
}: {
  ledger: string
  metric: Metric
  data: DataEntry[]
  unit: PanelPeriod
  latestPeriod: number
}) {
  const series = getPeriodSeries(data, ledger, metric.metric, unit)
  const { latest, previous } = latestWithPrevious(series)

  return (
    <div className="flex flex-col gap-0.5">
      {latest?.value != null ? (
        <>
          <div className="flex items-baseline gap-1">
            <MetricValue
              value={latest.value}
              decimals={metric.decimals}
              className="text-base"
            />
            {latest.period !== latestPeriod && (
              <span className="text-[10px] text-base-content/45 tabular-nums whitespace-nowrap">
                {latest.label}
              </span>
            )}
          </div>
          <MetricDelta
            metric={metric.metric}
            current={latest.value}
            previous={previous}
            decimals={metric.decimals}
            unit={unit}
          />
        </>
      ) : (
        <>
          <span className="text-lg leading-none text-base-content/30">—</span>
          <span className="text-[11px] text-base-content/40">No data</span>
        </>
      )}
      {/* Same height in every column, so stacked sources line up. */}
      <div className="h-5 mt-0.5">
        {latest?.value != null && (
          <MetricBandBadge
            metric={metric.metric}
            value={latest.value}
            className="whitespace-nowrap"
          />
        )}
      </div>
    </div>
  )
}

// Latest values as a table: one row per entry in `rows`, and under each
// system one column per metric.
export function MetricScorecard({
  layer,
  rows,
  systems,
  metrics,
  unit = 'year',
  title = 'At a glance',
  info = DEFAULT_INFO,
  rowHeader = ''
}: MetricScorecardProps) {
  // The most recent period across every row; older values show their date.
  const latestPeriod = Math.max(
    ...rows.flatMap((r) => r.data.map((d) => getPeriodKey(d.date, unit)))
  )

  const scrollTo = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  // A divider before each system's first metric column.
  const groupEdge = (i: number) => (i === 0 ? 'border-l border-base-300' : '')

  return (
    <div className="card border border-base-300 shadow-sm overflow-hidden bg-base-100 w-full">
      <PanelHeader title={title} info={info} />

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr>
              <th
                rowSpan={2}
                className="sticky left-0 z-10 bg-base-100 px-4 py-2 align-bottom text-[11px] font-medium uppercase tracking-wide text-base-content/55 border-b border-base-300"
              >
                {rowHeader}
              </th>
              {systems.map((system) => (
                <th
                  key={system}
                  colSpan={metrics.length}
                  className="border-l border-base-300 px-3 pt-2.5 pb-1"
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-base-content">
                    <span
                      className="size-2.5 rounded-full"
                      style={{
                        backgroundColor: getLedgerColor(system, layer)
                      }}
                    />
                    {getLedgerDisplayName(system, layer)}
                  </span>
                </th>
              ))}
            </tr>
            <tr className="border-b border-base-300">
              {systems.flatMap((system) =>
                metrics.map((m, i) => (
                  <th
                    key={`${system}-${m.metric}`}
                    className={`px-3 pb-2 font-normal ${groupEdge(i)}`}
                  >
                    <Tooltip content={m.title}>
                      <span
                        tabIndex={0}
                        className="cursor-help text-[11px] font-medium uppercase tracking-wide text-base-content/55"
                      >
                        {getShortMetricTitle(m)}
                      </span>
                    </Tooltip>
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const heading = (
                <>
                  <span className="block text-sm font-medium text-base-content group-hover:text-primary">
                    {row.label}
                  </span>
                  {row.sublabel && (
                    <span className="block text-[11px] text-base-content/50">
                      {row.sublabel}
                    </span>
                  )}
                  {row.filters && row.filters.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {row.filters.map((f) => (
                        <span
                          key={f.label}
                          className="badge badge-xs h-auto py-0.5 gap-1 border-base-300 bg-base-200/60 whitespace-nowrap"
                        >
                          <span className="text-base-content/50">
                            {f.label}
                          </span>
                          <span className="text-base-content/80">
                            {f.value}
                          </span>
                        </span>
                      ))}
                    </span>
                  )}
                </>
              )
              return (
                <tr
                  key={row.id}
                  className="border-b border-base-300 last:border-b-0"
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-base-100 px-4 py-2 align-top font-normal min-w-36"
                  >
                    {row.targetId ? (
                      <button
                        type="button"
                        onClick={() => scrollTo(row.targetId!)}
                        className="text-left group"
                        aria-label={`Go to ${row.label} charts`}
                      >
                        {heading}
                        <span className="block text-[11px] text-primary/80 group-hover:underline">
                          View charts ↓
                        </span>
                      </button>
                    ) : (
                      heading
                    )}
                  </th>
                  {systems.flatMap((system) => {
                    const ledgers = row.ledgersFor?.(system) ?? [system]
                    return metrics.map((m, i) => (
                      <td
                        key={`${system}-${m.metric}`}
                        className={`px-3 py-2 align-top ${groupEdge(i)}`}
                      >
                        {row.loading ? (
                          <div className="h-12 w-14 rounded bg-base-200 animate-pulse" />
                        ) : ledgers.length === 0 ? (
                          <span className="text-sm text-base-content/35">
                            —
                          </span>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {ledgers.map((ledger) => (
                              <div key={ledger} className="flex flex-col gap-1">
                                {/* Source name only in the first column; the
                                    others keep an invisible copy for alignment. */}
                                {ledgers.length > 1 && (
                                  <span
                                    className={`whitespace-nowrap text-[11px] text-base-content/55 ${i === 0 ? '' : 'invisible'}`}
                                    aria-hidden={i !== 0}
                                  >
                                    {getLedgerDisplayName(ledger, layer)}
                                  </span>
                                )}
                                <MetricStat
                                  ledger={ledger}
                                  metric={m}
                                  data={row.data}
                                  unit={unit}
                                  latestPeriod={latestPeriod}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    ))
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
