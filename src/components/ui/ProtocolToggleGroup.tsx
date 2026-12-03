import { getProtocolColor, withAlpha } from '@/utils'
import { BalancedGrid } from './BalancedGrid'
import { TogglePill } from './TogglePill'

interface ProtocolToggleGroupProps {
  items: Array<{ protocol: string }>
  selectedIndices: Set<number>
  onChange: (index: number) => void
  className?: string
  hoveredIndex?: number | null
  onHoverChange?: (index: number | null) => void
}

// One chip per platform with an on/off switch: tap to show or hide it,
// hover to highlight it.
export function ProtocolToggleGroup({
  items,
  selectedIndices,
  onChange,
  className = '',
  hoveredIndex = null,
  onHoverChange
}: ProtocolToggleGroupProps) {
  return (
    <div
      role="group"
      aria-label="Platforms shown on the chart"
      className={className}
    >
      {/* Fills the row evenly, every row full (4 platforms: 2 × 2 or 4). */}
      <BalancedGrid minItemWidth={128} gap={8}>
        {items.map((item, index) => {
          const color =
            getProtocolColor(item.protocol, index).border ?? '#808080'
          const on = selectedIndices.has(index)
          const name =
            item.protocol.charAt(0).toUpperCase() + item.protocol.slice(1)
          return (
            <label
              key={item.protocol}
              title={on ? `Hide ${name}` : `Show ${name}`}
              onMouseEnter={() => on && onHoverChange?.(index)}
              onMouseLeave={() => onHoverChange?.(null)}
              className={`group flex h-8 min-w-0 cursor-pointer select-none items-center justify-between gap-1.5 rounded-full border pl-2.5 pr-1.5 text-[13px] font-medium sm:h-9 sm:gap-2 sm:pl-3 sm:text-sm transition-all duration-150 active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                on
                  ? 'text-base-content shadow-xs hover:shadow-sm'
                  : 'border-dashed border-base-300 bg-transparent text-base-content/50 hover:border-base-content/30 hover:text-base-content/80'
              }`}
              // Shown platforms are tinted in their colour; the border
              // strengthens while the platform is highlighted.
              style={
                on
                  ? {
                      backgroundColor: withAlpha(color, 0.08),
                      borderColor: withAlpha(
                        color,
                        hoveredIndex === index ? 0.8 : 0.35
                      )
                    }
                  : undefined
              }
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span
                  className="size-1.5 shrink-0 rounded-full sm:size-2 transition-opacity"
                  style={{ backgroundColor: color, opacity: on ? 1 : 0.5 }}
                  aria-hidden
                />
                <span className="truncate">{name}</span>
              </span>
              {/* iPhone-style switch in the platform's colour. */}
              <input
                type="checkbox"
                role="switch"
                checked={on}
                onChange={() => onChange(index)}
                onFocus={() => on && onHoverChange?.(index)}
                onBlur={() => onHoverChange?.(null)}
                className="peer sr-only"
              />
              <TogglePill checked={on} color={color} size="compact" hoverable />
            </label>
          )
        })}
      </BalancedGrid>
    </div>
  )
}
