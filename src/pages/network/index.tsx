import {
  DistributionCard,
  DoughnutTopCard,
  LayerTopCard,
  LayerPanels,
  MetricsCard,
  MetricsTopCard,
  DoughnutCard,
  TopShareList,
  BarChart,
  SystemSelector
} from '@/components'
import { useMemo } from 'react'

import { useLocation, useNavigate } from '@tanstack/react-router'
import { networkContributorRoute } from '@/router'
import {
  useContributorSectionNavigation,
  useNetworkCsv,
  useNetworkTopOrganisations,
  usePersistedSystemSelection
} from '@/hooks'
import { getNetworkDoughnutCsvFileName, NETWORK_METRICS } from '@/utils/network'
import {
  DOUGHNUT_CARD,
  NETWORK_DOUGHNUT_LEDGERS,
  NETWORK_LEDGERS,
  ORG_DISTRIBUTOR,
  getOrderedSystemsForLayer,
  getBarLedgerColor,
  getBarLedgerDisplayName,
  getLatestValue
} from '@/utils'
import { LAYER_CONFIG } from '@/config/layers'

const SYSTEMS_STORAGE_KEY = 'network_selectedSystems'
const DEFAULT_NETWORK_SYSTEMS = NETWORK_LEDGERS.map((l) => l.ledger)

export function Network() {
  const location = useLocation()
  const navigate = useNavigate()
  const { contributorRef, handleContributorScrollClick } =
    useContributorSectionNavigation({
      currentPath: location.pathname,
      contributorPath: networkContributorRoute.to,
      navigateToContributor: () => navigate({ to: networkContributorRoute.to })
    })

  const { nodesData, orgData, loading, error } = useNetworkCsv()

  // Extract unique systems from actual data and merge with constants
  const networkSystems = useMemo((): string[] => {
    const orderedSystems = getOrderedSystemsForLayer(
      'network',
      orgData.map((d) => d.ledger)
    )
    const fallback = DEFAULT_NETWORK_SYSTEMS
    return orderedSystems.length > 0 ? orderedSystems : fallback
  }, [orgData])

  const nodeTotal = nodesData.reduce((sum, d) => sum + d.nodes, 0)

  const {
    topOrganisations,
    loading: topOrganisationsLoading,
    error: topOrganisationsError
  } = useNetworkTopOrganisations()
  // Name from the distribution CSVs; share from the CR1 metric
  // (max_power_ratio), the same numbers the charts and tables show.
  const topOrganisationItems = useMemo(
    () =>
      topOrganisations.flatMap((t) => {
        const cr1 = getLatestValue(orgData, t.ledger, 'max_power_ratio')
        if (!cr1) return []
        const name = getBarLedgerDisplayName(t.ledger)
        const notes = [
          t.organisation.toLowerCase() === 'unknown' &&
            `The largest group is ${name} nodes whose organisation isn't identified.`,
          t.torShare >= 0.01 &&
            `${Math.round(t.torShare * 100)}% of ${name} nodes use Tor; as in the metrics, they're spread across the observed organisations.`
        ].filter(Boolean)
        return [
          {
            key: t.ledger,
            label: name,
            color: getBarLedgerColor(t.ledger),
            entity: t.organisation,
            share: cr1.value,
            note: notes.length ? notes.join(' ') : undefined
          }
        ]
      }),
    [topOrganisations, orgData]
  )

  const { selectedSystems, handleSelectionChange } = usePersistedSystemSelection(
    SYSTEMS_STORAGE_KEY,
    DEFAULT_NETWORK_SYSTEMS
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-stretch">
        {/* 3/4th - LayerTopCard */}
        <div className="lg:col-span-3">
          <LayerTopCard
            title="Network Layer"
            description={
              <>
                These graphs represent the network decentralisation. The results
                are based only on data we have collected and do not include
                extensive historical data.
              </>
            }
            imageSrc={LAYER_CONFIG.network.cardImage}
            methodologyPath={LAYER_CONFIG.network.methodologyPath}
            githubUrl={LAYER_CONFIG.network.github}
          />
        </div>

        {/* 1/4th - Doughnut Link Card */}
        <DistributionCard
          title="Organisation Distribution"
          imageSrc={DOUGHNUT_CARD}
          onClick={handleContributorScrollClick}
        />
      </div>

      {/* Side by side when both fit at a readable width, else stacked. */}
      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,28rem),1fr))]">
        <BarChart
          title="Number of full nodes"
          data={nodesData}
          loading={loading}
          description="The following graph represents the number of nodes participating in the network."
          meta={
            nodeTotal > 0 && (
              <>
                <span className="font-semibold text-base-content tabular-nums">
                  {nodeTotal.toLocaleString('en-GB')}
                </span>{' '}
                nodes
              </>
            )
          }
        />
        {!topOrganisationsError && (
          <TopShareList
            title="Largest organisation per platform"
            info="The organisation running the most nodes on each platform, most concentrated first. The share is the 1-concentration ratio (CR1) from the metrics below, so the numbers match. As in the metrics, Tor nodes are spread across the observed organisations."
            loading={topOrganisationsLoading || loading}
            items={topOrganisationItems}
          />
        )}
        {error && <div className="text-error mt-2">{error.message}</div>}
      </div>
      <MetricsTopCard
        title={'Organisations metrics'}
        description={
          "The following graphs represent different metrics concerning the distribution of nodes across organisations. An organisation here corresponds to the entity that is responsible for the network of the node's IP address. In the case of Bitcoin, a large fraction of nodes use Tor, thereby not revealing the organisations behind them. For the purpose of calculating the metrics, it was therefore decided to distribute Tor nodes proportionally among the observed organisations."
        }
        imageSrc={ORG_DISTRIBUTOR}
      />
      <SystemSelector
        systems={networkSystems}
        selectedSystems={selectedSystems}
        onSelectionChange={handleSelectionChange}
        label="Platforms"
      />

      <LayerPanels
        layer="network"
        metrics={NETWORK_METRICS}
        data={orgData}
        loading={loading}
        error={error}
        systems={networkSystems}
        selectedSystems={selectedSystems}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {!error &&
          NETWORK_METRICS.map((m) => (
            <MetricsCard
              key={m.metric}
              metric={m}
              data={orgData}
              loading={loading}
              type="network"
              timeUnit="month"
              selectedSystems={selectedSystems}
            />
          ))}
      </div>

      <div ref={contributorRef}>
        <DoughnutTopCard
          title={'Organisation Distribution'}
          description={
            "These charts represent the distribution of nodes across organisations, based on the latest snapshot for each system. An organisation corresponds to the entity that is responsible for the network of the node's IP address."
          }
          imageSrc={DOUGHNUT_CARD}
          methodologyPath={LAYER_CONFIG.network.methodologyPath}
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {NETWORK_DOUGHNUT_LEDGERS.map((ledger, index) => (
          <DoughnutCard
            type={'network'}
            key={index}
            title={ledger.displayName}
            githubUrl={`https://github.com/Blockchain-Technology-Lab/network-decentralization`}
            path={`${getNetworkDoughnutCsvFileName(ledger.ledger)}`}
            fileName={ledger.ledger}
          />
        ))}
      </div>
    </div>
  )
}
