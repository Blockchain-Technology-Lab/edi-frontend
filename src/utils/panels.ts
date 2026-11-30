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

// One ledger's series for a metric, oldest first, one point per period (the
// last entry in it). Empty CSV values stay null, so "no data" isn't a 0.
export function getPeriodSeries(
  data: DataEntry[],
  ledger: string,
  metric: string,
  unit: PanelPeriod = 'year'
): PeriodPoint[] {
  const byPeriod = new Map<number, PeriodPoint>()
  data
    .filter((entry) => entry.ledger === ledger)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .forEach((entry) => {
      const period = getPeriodKey(entry.date, unit)
      const value = entry[metric]
      byPeriod.set(period, {
        period,
        label: formatPeriodKey(period, unit),
        value: typeof value === 'number' && !isNaN(value) ? value : null,
        raw: entry
      })
    })
  return [...byPeriod.values()]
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

// Short column label: an explicit shortTitle, else a bracketed abbreviation
// ("... Index (HHI)" -> "HHI"), else the title without "coefficient",
// "Shannon" or a bracketed note ("CR1 (top approver share)" -> "CR1").
export function getShortMetricTitle(metric: {
  title: string
  shortTitle?: string
}): string {
  if (metric.shortTitle) return metric.shortTitle
  const abbr = metric.title.match(/\(([A-Z0-9-]+)\)$/)?.[1]
  if (abbr) return abbr
  return metric.title
    .replace(/ \(.*\)$/, '')
    .replace(/ coefficient$/i, '')
    .replace(/^Shannon /, '')
}
