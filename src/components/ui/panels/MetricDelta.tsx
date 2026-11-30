import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowDown, faArrowUp } from '@fortawesome/free-solid-svg-icons'
import { Tooltip } from '@/components'
import {
  formatMetricValue,
  getMetricScale,
  type PanelPeriod,
  type PeriodPoint
} from '@/utils'

// Change since the previous period with a value. Green = less concentrated,
// red = more concentrated (per METRIC_SCALES); grey if the metric has no
// direction.
export function MetricDelta({
  metric,
  current,
  previous,
  decimals,
  unit = 'year'
}: {
  metric: string
  current: number
  previous?: PeriodPoint
  decimals?: number
  unit?: PanelPeriod
}) {
  if (!previous || previous.value === null) {
    return (
      <span className="whitespace-nowrap text-[11px] text-base-content/40">
        First {unit}
      </span>
    )
  }
  const diff = current - previous.value
  const since = `vs ${previous.label}`
  if (Math.abs(diff) < 10 ** -(decimals ?? 2) / 2) {
    return (
      <span className="whitespace-nowrap text-[11px] text-base-content/50">
        No change {since}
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
        <span className="font-normal text-base-content/50">{since}</span>
      </span>
    </Tooltip>
  )
}
