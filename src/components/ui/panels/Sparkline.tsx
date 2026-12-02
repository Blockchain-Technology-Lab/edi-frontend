import type { PeriodPoint } from '@/utils'

// Tiny trend over the given period range, joined across empty periods like
// the charts, with the selected period marked.
export function Sparkline({
  series,
  periods,
  selected,
  color,
  className = 'h-6'
}: {
  series: PeriodPoint[]
  periods: number[]
  selected: number
  color: string
  // Height (and any extra layout classes).
  className?: string
}) {
  const points = series.filter(
    (p): p is PeriodPoint & { value: number } => p.value !== null
  )
  if (points.length < 2 || periods.length < 2)
    return <div className={className} />
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const range = Math.max(...values) - min || 1
  const first = periods[0]
  const span = periods[periods.length - 1] - first
  const x = (period: number) => ((period - first) / span) * 100
  const y = (v: number) => 21 - ((v - min) / range) * 18
  const marked = points.find((p) => p.period === selected)
  const guide = x(selected)
  return (
    <div className={`relative ${className}`}>
      <svg
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {/* Marker line only for a past period; the end dot covers the latest. */}
        {guide >= 0 && guide < 100 && (
          <line
            x1={guide}
            x2={guide}
            y1={0}
            y2={24}
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            className="text-base-content/15"
          />
        )}
        <polyline
          points={points.map((p) => `${x(p.period)},${y(p.value)}`).join(' ')}
          fill="none"
          stroke={color}
          strokeOpacity={0.7}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* HTML dot, so it stays round while the SVG stretches. */}
      {marked && (
        <span
          className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-base-100"
          style={{
            left: `${x(marked.period)}%`,
            top: `${(y(marked.value) / 24) * 100}%`,
            backgroundColor: color
          }}
        />
      )}
    </div>
  )
}
