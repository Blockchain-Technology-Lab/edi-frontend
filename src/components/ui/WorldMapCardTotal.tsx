import { useContext, useMemo } from 'react'
import { ExportPngButton } from './ExportPngButton'
import { TopCountryPerPlatform } from './TopCountryPerPlatform'
import { useExportChart, useWorldMapData } from '@/hooks'
import { useWorldMapChart } from '@/hooks/useWorldMapChart'
import { ThemeContext } from '@/contexts'
import { rankCountries, topCountriesByPlatform } from '@/utils'
import { getMapColorScheme } from '@/utils/mapColors'
import { formatBreakdownTooltip } from '@/utils/mapTooltips'

interface WorldMapCardTotalProps {
  title?: string
}

/**
 * Standalone world map showing aggregated node distribution across all blockchain platforms,
 * with each platform's top country beside it (stacked below on narrow cards).
 */
export function WorldMapCardTotal({
  title = 'Global Node Distribution (All Platforms)'
}: WorldMapCardTotalProps) {
  const useLogScale = true
  const exportChart = useExportChart()
  const { theme } = useContext(ThemeContext)

  const { mapData, mapDataBreakdown, torNodes, loading } = useWorldMapData(
    undefined,
    undefined,
    true // Request breakdown data
  )
  const ranking = useMemo(
    () => rankCountries(mapData, mapDataBreakdown),
    [mapData, mapDataBreakdown]
  )
  // The map already shows where nodes cluster overall; beside it, each
  // platform's own leading country.
  const platforms = useMemo(
    () => topCountriesByPlatform(mapDataBreakdown, torNodes),
    [mapDataBreakdown, torNodes]
  )

  const { chartRef, error } = useWorldMapChart({
    mapData: mapData || {},
    mapDataBreakdown,
    isLoading: loading,
    colorScheme: getMapColorScheme(theme),
    onTooltipLabel: formatBreakdownTooltip,
    useLogScale,
    theme
  })

  return (
    <div className="card border border-base-300 shadow-sm overflow-hidden bg-base-100 w-full">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 bg-base-200/50 border-b border-base-300">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-base-content leading-snug">
            {title}
          </h3>
          {!loading && ranking.total > 0 && (
            <p className="text-xs text-base-content/55">
              <span className="font-semibold text-base-content tabular-nums">
                {ranking.total.toLocaleString('en-GB')}
              </span>{' '}
              nodes in {ranking.countries} countries · excludes Tor
            </p>
          )}
        </div>
        <ExportPngButton
          className="shrink-0"
          onClick={() => exportChart(chartRef, 'global-node-distribution-map')}
        />
      </div>

      {/* Map and ranking side by side when the card is wide, else stacked. */}
      <div className="@container">
        <div className="grid grid-cols-1 gap-4 p-4 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {loading ? (
            <div
              className="aspect-[2/1] w-full bg-base-200 animate-pulse rounded-lg"
              aria-busy="true"
            />
          ) : error ? (
            <div className="alert alert-error">
              <span>{error}</span>
            </div>
          ) : (
            // The map's own shape (about 2:1), so it fills its width.
            <div className="aspect-[2/1] w-full">
              <canvas ref={chartRef} className="w-full h-full" />
            </div>
          )}
          {!loading && platforms.length > 0 && (
            <TopCountryPerPlatform platforms={platforms} />
          )}
        </div>
      </div>
    </div>
  )
}
