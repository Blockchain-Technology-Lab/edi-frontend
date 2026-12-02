import { useContext, type ReactNode } from 'react'
import { Tooltip } from '@/components'
import { ExportPngButton } from '@/components/ui/ExportPngButton'
import { ThemeContext } from '@/contexts'
import { useExportChart } from '@/hooks/exportChartAsPNG'
import { formatShare } from '@/utils'
import { PanelHeader } from './PanelHeader'
import { PanelWatermark } from './PanelWatermark'
import { drawTopShareList } from './topShareImage'

export type TopShareItem = {
  key: string
  // The system, e.g. "Bitcoin".
  label: string
  color: string
  // Its largest entity, e.g. "Hetzner", and that entity's share (0-1).
  entity: string
  share: number
  // Extra context shown on hover, e.g. what was excluded.
  note?: string
}

// Each system's largest entity and its share, most concentrated first.
export function TopShareList({
  title,
  info,
  items,
  loading
}: {
  title: string
  info?: ReactNode
  items: TopShareItem[]
  loading?: boolean
}) {
  const sorted = [...items].sort((a, b) => b.share - a.share)
  const exportChart = useExportChart()
  const { theme } = useContext(ThemeContext)
  // Drawn onto a canvas first (with its watermark), so it exports like the
  // charts.
  const exportPng = async () =>
    exportChart(
      { current: await drawTopShareList(title, sorted, theme) },
      title.toLowerCase().replace(/\s+/g, '-')
    )

  return (
    <div className="card border border-base-300 shadow-sm overflow-hidden bg-base-100">
      <PanelHeader title={title} info={info} />
      {loading ? (
        <div className="flex flex-col gap-2 p-4" aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-5 rounded bg-base-200 animate-pulse" />
          ))}
        </div>
      ) : (
        // Sized by the card's own width (container queries), not the screen.
        <div className="@container relative flex flex-1 flex-col px-4 pt-3 pb-2">
          <PanelWatermark />
          <ul className="relative flex flex-1 flex-col justify-around gap-1">
            {sorted.map((item) => (
              <li
                key={item.key}
                className="grid grid-cols-[minmax(0,1fr)_5rem_3rem] items-center gap-2 text-sm @md:gap-3 @md:grid-cols-[minmax(0,11rem)_minmax(0,7rem)_minmax(0,1fr)_3.25rem]"
              >
                <span className="flex min-w-0 items-center gap-2 text-base-content">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.note ? (
                  <Tooltip content={item.note}>
                    <span
                      tabIndex={0}
                      className="block cursor-help truncate font-medium text-base-content"
                    >
                      {item.entity}
                      <span className="text-base-content/40"> *</span>
                    </span>
                  </Tooltip>
                ) : (
                  <span className="truncate font-medium text-base-content">
                    {item.entity}
                  </span>
                )}
                {/* Bars need room; hidden when the card is narrow. */}
                <span className="hidden h-2 rounded-full bg-base-200 @md:block">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.max(item.share * 100, 1)}%`,
                      backgroundColor: item.color
                    }}
                  />
                </span>
                <span className="text-right text-xs tabular-nums text-base-content/60">
                  {formatShare(item.share)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-end">
            <ExportPngButton onClick={exportPng} />
          </div>
        </div>
      )}
    </div>
  )
}
