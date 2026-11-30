import { formatMetricValue } from '@/utils'

// A headline figure: Inter's tabular, open-shaped digits, tight tracking,
// and the separators ("," and ".") muted so the digits read first.
export function MetricValue({
  value,
  decimals,
  className = ''
}: {
  value: number
  decimals?: number
  className?: string
}) {
  const parts = formatMetricValue(value, decimals).split(/([.,])/)
  return (
    <span
      className={`font-semibold leading-none tracking-tight text-base-content [font-feature-settings:'tnum','ss01','cv11'] ${className}`}
    >
      {parts.map((part, i) =>
        part === '.' || part === ',' ? (
          <span key={i} className="text-base-content/35 mx-[0.02em]">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </span>
  )
}
