import { Tooltip } from '@/components'
import type { MetricTone } from '@/config/metricScales'
import { describeMetricBand, getMetricBand, getMetricScale } from '@/utils'

// Text mixes the tone with base-content, so it's a deep shade on light
// themes and a light one on dark themes; both stay readable on the tint.
// Complete class strings so Tailwind's scanner picks them up.
const TONE_BADGE: Record<MetricTone, string> = {
  success:
    'bg-success/12 border-success/40 text-[color-mix(in_oklab,var(--color-success)_55%,var(--color-base-content))]',
  warning:
    'bg-warning/15 border-warning/50 text-[color-mix(in_oklab,var(--color-warning)_45%,var(--color-base-content))]',
  error:
    'bg-error/12 border-error/40 text-[color-mix(in_oklab,var(--color-error)_60%,var(--color-base-content))]'
}

const TONE_DOT: Record<MetricTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error'
}

// The value's band from METRIC_SCALES (e.g. HHI); nothing if it has none.
export function MetricBandBadge({
  metric,
  value,
  short = false,
  className = ''
}: {
  metric: string
  value: number
  // Use the band's shortLabel when it has one.
  short?: boolean
  className?: string
}) {
  const band = getMetricBand(metric, value)
  if (!band) return null
  const source = getMetricScale(metric)?.bandsSource
  return (
    <Tooltip
      content={`${band.label}: ${describeMetricBand(metric, band)}${source ? `. Bands from the ${source}.` : ''}`}
    >
      <span
        tabIndex={0}
        className={`badge badge-xs h-auto py-px px-1.5 gap-1 whitespace-nowrap text-[10px] font-medium leading-tight cursor-help ${TONE_BADGE[band.tone]} ${className}`}
      >
        <span
          className={`size-1 shrink-0 rounded-full ${TONE_DOT[band.tone]}`}
          aria-hidden="true"
        />
        {short ? (band.shortLabel ?? band.label) : band.label}
      </span>
    </Tooltip>
  )
}
