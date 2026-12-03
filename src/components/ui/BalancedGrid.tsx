import { Children, useRef, type ReactNode } from 'react'
import { useElementWidth } from '@/hooks/useElementWidth'

// The most columns that fit `width` with items at least `minWidth` wide,
// preferring a count that fills every row (6 items: 1, 2, 3 or 6 columns,
// never 4 + 2). Items that can't fill rows evenly use as many as fit.
function getBalancedColumns(
  count: number,
  width: number,
  minWidth: number,
  gap: number
) {
  const fit = Math.min(
    count,
    Math.max(1, Math.floor((width + gap) / (minWidth + gap)))
  )
  for (let columns = fit; columns > 1; columns--) {
    if (count % columns === 0) return columns
  }
  return fit
}

// A grid whose columns follow its own width (not the screen's), with every
// row full where the item count allows.
export function BalancedGrid({
  children,
  minItemWidth = 260,
  gap = 16,
  className = ''
}: {
  children: ReactNode
  minItemWidth?: number
  gap?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const width = useElementWidth(ref)
  const columns = getBalancedColumns(
    Children.count(children),
    width,
    minItemWidth,
    gap
  )
  return (
    <div
      ref={ref}
      className={`grid ${className}`}
      style={{
        gap,
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`
      }}
    >
      {children}
    </div>
  )
}
