import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowDown, faArrowUp } from '@fortawesome/free-solid-svg-icons'
import { Tooltip } from '@/components'
import {
  formatMetricValue,
  getMetricScale,
  type PanelPeriod,
  type PeriodPoint
} from '@/utils'

// Change against `previous` (see getComparison). Green = less concentrated,
// red = more concentrated (per METRIC_SCALES); grey if the metric has no
// direction.
export function MetricDelta({
  metric,
  current,
  previous,
  decimals,
  unit = 'year',
  missingLabel,
  impliedSince
}: {
  metric: string
  current: number
  previous?: PeriodPoint
  decimals?: number
  unit?: PanelPeriod
  // Shown when there's nothing to compare with (default "First year").
  missingLabel?: string
  // A comparison period already shown nearby (e.g. once per table row):
  // when it matches, "vs <period>" is left out and a missing comparison
  // shrinks to a dash.
  impliedSince?: string
}) {
  const missing = missingLabel ?? `First ${unit}`
  if (!previous || previous.value === null) {
    if (impliedSince !== undefined)
      return (
        <Tooltip content={missing}>
          <span
            tabIndex={0}
            className="cursor-help text-[11px] text-base-content/40"
          >
            —
          </span>
        </Tooltip>
      )
    return (
      <span className="whitespace-nowrap text-[11px] text-base-content/40">
        {missing}
      </span>
    )
  }
  const diff = current - previous.value
  const since = previous.label === impliedSince ? '' : `vs ${previous.label}`
  if (Math.abs(diff) < 10 ** -(decimals ?? 2) / 2) {
    // Compact form when the comparison period is shown elsewhere.
    if (impliedSince !== undefined && !since)
      return (
        <Tooltip content={`No change vs ${previous.label}`}>
          <span
            tabIndex={0}
            className="cursor-help whitespace-nowrap text-[11px] text-base-content/50"
          >
            ±0
          </span>
        </Tooltip>
      )
    return (
      <span className="whitespace-nowrap text-[11px] text-base-content/50">
        {`No change ${since}`.trim()}
      </span>
    )
  }
  const scale = getMetricScale(metric)
  const moreConcentrated = scale
    ? diff > 0 === (scale.higherIs === 'more-concentrated')
    : undefined
  const wording =
    moreConcentrated === undefined
      ? diff > 0
        ? 'Higher'
        : 'Lower'
      : moreConcentrated
        ? 'More concentrated'
        : 'Less concentrated'
  const colour =
    moreConcentrated === undefined
      ? 'text-base-content/70'
      : moreConcentrated
        ? 'text-error'
        : 'text-success'
  return (
    <Tooltip
      content={`${wording} than ${previous.label} (${formatMetricValue(previous.value, decimals)})`}
    >
      <span
        tabIndex={0}
        className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium cursor-help ${colour}`}
      >
        <FontAwesomeIcon
          icon={diff > 0 ? faArrowUp : faArrowDown}
          className="w-2.5 h-2.5"
        />
        {formatMetricValue(Math.abs(diff), decimals)}
        {since && (
          <span className="font-normal text-base-content/50">{since}</span>
        )}
      </span>
    </Tooltip>
  )
}
