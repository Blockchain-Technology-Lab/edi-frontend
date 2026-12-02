import {
  METRIC_SCALES,
  type MetricBand,
  type MetricScale
} from '@/config/metricScales'
import type { DataEntry } from './types'

export type PanelPeriod = 'year' | 'month'

export type PeriodPoint = {
  // Sortable key: the year, or year * 12 + month.
  period: number
  label: string
  value: number | null
  raw: DataEntry
}

export function getPeriodKey(date: Date, unit: PanelPeriod): number {
  return unit === 'year'
    ? date.getFullYear()
    : date.getFullYear() * 12 + date.getMonth()
}

export function formatPeriodKey(period: number, unit: PanelPeriod): string {
  if (unit === 'year') return String(period)
  return new Date(Math.floor(period / 12), period % 12).toLocaleString(
    'en-GB',
    { month: 'short', year: 'numeric' }
  )
}

// Each ledger's entries, one per period (the last entry in it), oldest
// first. Built in one pass and cached per data array, so panels with many
// cells don't re-scan large datasets.
type LedgerPeriods = Map<string, { period: number; raw: DataEntry }[]>
const periodIndexCache = new WeakMap<
  DataEntry[],
  Partial<Record<PanelPeriod, LedgerPeriods>>
>()

function getLedgerPeriods(data: DataEntry[], unit: PanelPeriod) {
  const cached = periodIndexCache.get(data)?.[unit]
  if (cached) return cached
  const byLedger = new Map<string, Map<number, DataEntry>>()
  ;[...data]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .forEach((entry) => {
      if (!entry.ledger) return
      let periods = byLedger.get(entry.ledger)
      if (!periods) byLedger.set(entry.ledger, (periods = new Map()))
      periods.set(getPeriodKey(entry.date, unit), entry)
    })
  const index: LedgerPeriods = new Map(
    [...byLedger].map(([ledger, periods]) => [
      ledger,
      [...periods].map(([period, raw]) => ({ period, raw }))
    ])
  )
  periodIndexCache.set(data, {
    ...periodIndexCache.get(data),
    [unit]: index
  })
  return index
}

// One ledger's series for a metric, oldest first, one point per period.
// Empty CSV values stay null, so "no data" isn't a 0.
export function getPeriodSeries(
  data: DataEntry[],
  ledger: string,
  metric: string,
  unit: PanelPeriod = 'year'
): PeriodPoint[] {
  return (getLedgerPeriods(data, unit).get(ledger) ?? []).map(
    ({ period, raw }) => {
      const value = raw[metric]
      return {
        period,
        label: formatPeriodKey(period, unit),
        value: typeof value === 'number' && !isNaN(value) ? value : null,
        raw
      }
    }
  )
}

// What a change is measured against: the previous period with data, or
// the same period a year earlier (steadier for monthly data).
export type PanelCompare = 'previous' | 'year-ago'

export type Comparison = {
  point?: PeriodPoint & { value: number }
  // Shown when there's nothing to compare with.
  missing: string
}

export function getComparison(
  series: PeriodPoint[],
  index: number,
  compare: PanelCompare,
  unit: PanelPeriod
): Comparison {
  const hasValue = (p?: PeriodPoint): p is PeriodPoint & { value: number } =>
    p !== undefined && p.value !== null
  if (compare === 'year-ago') {
    const target = series[index].period - (unit === 'month' ? 12 : 1)
    const point = series.find((p) => p.period === target)
    return {
      point: hasValue(point) ? point : undefined,
      missing: `No data in ${formatPeriodKey(target, unit)}`
    }
  }
  const point = series.slice(0, index).reverse().find(hasValue)
  return { point, missing: `First ${unit}` }
}

// How a comparison reads in panel help text.
export function describeComparison(compare: PanelCompare): string {
  return compare === 'year-ago'
    ? 'the same period a year earlier'
    : 'the previous period with data'
}

// Every period that has an entry for one of the ledgers, oldest first.
export function getPeriods(
  data: DataEntry[],
  ledgers: string[],
  unit: PanelPeriod = 'year'
): number[] {
  return [
    ...new Set(
      data
        .filter((d) => d.ledger && ledgers.includes(d.ledger))
        .map((d) => getPeriodKey(d.date, unit))
    )
  ].sort((a, b) => a - b)
}

// Metrics a panel can show: single-axis ones, optionally narrowed to ids
// (in the order given).
export function getPanelMetrics<
  M extends { metric: string; multiAxis?: unknown }
>(metrics: readonly M[], ids?: string[]): M[] {
  const single = metrics.filter((m) => !m.multiAxis)
  if (!ids) return single
  return ids
    .map((id) => single.find((m) => m.metric === id))
    .filter((m): m is M => m !== undefined)
}

// Ledgers in first-appearance order (the same order as the chart legend).
export function getLedgers(
  data: DataEntry[],
  selected?: Set<string>
): string[] {
  const ledgers = [
    ...new Set(data.map((entry) => entry.ledger).filter(Boolean))
  ] as string[]
  return selected ? ledgers.filter((l) => selected.has(l)) : ledgers
}

export function formatMetricValue(value: number, decimals = 2): string {
  return value.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

// A 0-1 share as "52.7%".
export function formatShare(share: number): string {
  return `${formatMetricValue(share * 100, 1)}%`
}

export function getMetricScale(metric: string): MetricScale | undefined {
  return METRIC_SCALES[metric]
}

export function getMetricBand(
  metric: string,
  value: number
): MetricBand | undefined {
  return METRIC_SCALES[metric]?.bands?.find((band) =>
    band.below !== undefined
      ? value < band.below
      : band.atMost !== undefined
        ? value <= band.atMost
        : true
  )
}

// "Below 1,500", "1,500 to 2,500", "Above 2,500".
export function describeMetricBand(metric: string, band: MetricBand): string {
  const bands = METRIC_SCALES[metric]?.bands ?? []
  const prev = bands[bands.indexOf(band) - 1]
  const n = (v: number) => v.toLocaleString('en-GB')
  const upper = band.below ?? band.atMost
  const lower = prev?.below ?? prev?.atMost
  if (lower === undefined && upper !== undefined)
    return `${band.below !== undefined ? 'Below' : 'Up to'} ${n(upper)}`
  if (upper === undefined && lower !== undefined)
    return `${prev?.atMost !== undefined ? 'Above' : 'From'} ${n(lower)}`
  return `${n(lower ?? 0)} to ${n(upper ?? 0)}`
}

// Short column label: an explicit shortTitle, else "CRn" for an
// n-concentration ratio, else a bracketed abbreviation
// ("... Index (HHI)" -> "HHI"), else the title without "coefficient",
// "Shannon" or a bracketed note ("CR1 (top approver share)" -> "CR1").
export function getShortMetricTitle(metric: {
  title: string
  shortTitle?: string
}): string {
  if (metric.shortTitle) return metric.shortTitle
  // "1-concentration ratio" -> "CR1".
  const ratio = metric.title.match(/^(\d+)-concentration ratio$/i)?.[1]
  if (ratio) return `CR${ratio}`
  const abbr = metric.title.match(/\(([A-Z0-9-]+)\)$/)?.[1]
  if (abbr) return abbr
  return metric.title
    .replace(/ \(.*\)$/, '')
    .replace(/ coefficient$/i, '')
    .replace(/^Shannon /, '')
}

// A ledger's most recent non-empty value of a metric, with its date.
export function getLatestValue(
  data: DataEntry[],
  ledger: string,
  metric: string
): { value: number; date: Date } | undefined {
  let latest: { value: number; date: Date } | undefined
  for (const entry of data) {
    const value = entry[metric]
    if (entry.ledger !== ledger || typeof value !== 'number' || isNaN(value))
      continue
    if (!latest || entry.date > latest.date)
      latest = { value, date: entry.date }
  }
  return latest
}
