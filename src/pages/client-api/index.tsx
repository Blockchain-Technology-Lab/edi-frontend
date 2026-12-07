import { useMemo } from 'react'
import {
  ConcentrationMetricsPanel,
  LayerTopCard,
  StackedAreaChart
} from '@/components'
import {
  CLIENT_API_METRICS_CSV,
  CLIENT_API_TRAFFIC_SHARE_DESCRIPTION,
  providerColourLookup,
  rankProvidersOnDate,
  toTrafficShareSeries
} from '@/utils'
import { useClientApiMetricsCsv, useClientApiTrafficShareCsv } from '@/hooks'
import { LAYER_CONFIG } from '@/config/layers'

export function ClientApi() {
  const { data, loading, error } = useClientApiTrafficShareCsv()
  const {
    data: metricsData,
    loading: metricsLoading,
    error: metricsError
  } = useClientApiMetricsCsv()

  const series = useMemo(() => (data ? toTrafficShareSeries(data) : []), [data])
  const colourOf = useMemo(() => providerColourLookup(series), [series])

  // The metrics panel shows the latest date.
  const metricsRows = useMemo(() => metricsData ?? [], [metricsData])
  const selectedIndex = metricsRows.length - 1
  const selectedDate = metricsRows[selectedIndex]?.date

  const rankedProviders = useMemo(
    () => (data && selectedDate ? rankProvidersOnDate(data, selectedDate) : []),
    [data, selectedDate]
  )

  return (
    <div className="flex flex-col gap-6">
      <LayerTopCard
        title="Client API Layer"
        description={
          <>
            This graph represents the estimated distribution of{' '}
            <span className="italic">RPC traffic</span> across client API
            providers over time. Shares are estimated per Tranco list date and
            sum to 100% at each point.
          </>
        }
        imageSrc={LAYER_CONFIG.clientApi.cardImage}
        methodologyPath={LAYER_CONFIG.clientApi.methodologyPath}
        githubUrl={LAYER_CONFIG.clientApi.github}
      />

      {/* One column on small screens; from lg the chart takes 2/3 of the row and the
          metrics 1/3. min-w-0 lets the charts shrink. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full">
        <div className="min-w-0 lg:col-span-2">
          {error ? (
            <div className="text-error mt-2">{error.message}</div>
          ) : (
            <StackedAreaChart
              title="Estimated RPC Provider Traffic Share"
              description={CLIENT_API_TRAFFIC_SHARE_DESCRIPTION}
              dates={data?.dates ?? []}
              series={series}
              loading={loading}
              yAxisLabel="Estimated traffic share (%)"
            />
          )}
        </div>
        <div className="min-w-0">
          {metricsError ? (
            <div className="text-error mt-2">{metricsError.message}</div>
          ) : (
            <ConcentrationMetricsPanel
              title="Concentration Metrics"
              description="How concentrated RPC traffic is across client API providers on the latest Tranco list date."
              rows={metricsRows}
              selectedIndex={selectedIndex}
              onSelectLatest={() => {}}
              rankedProviders={rankedProviders}
              colourOf={colourOf}
              loading={metricsLoading}
              csvHref={CLIENT_API_METRICS_CSV}
            />
          )}
        </div>
      </div>
    </div>
  )
}
