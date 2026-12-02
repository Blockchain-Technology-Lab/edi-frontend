import { useMemo, useState } from 'react'
import {
  type ClusteringOption,
  getTokenomicsCsvFileName,
  TOKENOMICS_CSV,
  TOKENOMICS_METRICS,
  TOKENOMICS_LEDGERS,
  getOrderedSystemsForLayer
} from '@/utils'

import {
  LayerTopCard,
  LayerPanels,
  MetricsCard,
  SystemSelector,
  FilterCard,
  FilterRow,
  ToggleMulti,
  RadioGroup
} from '@/components'
import { usePersistedSystemSelection, useTokenomicsCsv } from '@/hooks'
import { LAYER_CONFIG } from '@/config/layers'

const THRESHOLDING_ITEMS = [
  { label: '100', value: '100' },
  { label: '1000', value: '1000' },
  { label: '50%', value: '50p' },
  { label: 'Above $0.01', value: 'above' },
  { label: 'None', value: 'none' }
]

const CLUSTERING_ITEMS = [
  { label: 'Explorers', value: 'explorers' },
  { label: 'Staking Keys', value: 'staking' },
  { label: 'Multi-input Transactions', value: 'multi' },
  { label: 'Crystal Intelligence', value: 'crystal' }
]

const SYSTEMS_STORAGE_KEY = 'tokenomics_selectedSystems'
const DEFAULT_TOKENOMICS_SYSTEMS = TOKENOMICS_LEDGERS.map((l) => l.ledger)

export function Tokenomics() {
  const [selectedThreshold, setSelectedThreshold] = useState(
    THRESHOLDING_ITEMS[4]
  )
  const [selectedClusters, setSelectedClusters] = useState(CLUSTERING_ITEMS)

  const selectedClusterValues = useMemo(
    () => selectedClusters.map((cluster) => cluster.value as ClusteringOption),
    [selectedClusters]
  )

  const csvPath = useMemo(
    () =>
      `${TOKENOMICS_CSV}${getTokenomicsCsvFileName(
        selectedThreshold.value,
        selectedClusterValues
      )}`,
    [selectedThreshold, selectedClusterValues]
  )

  const { data, loading, error } = useTokenomicsCsv(csvPath)

  // Extract unique systems from actual data and merge with constants
  const tokenomicsSystems = useMemo((): string[] => {
    const orderedSystems = getOrderedSystemsForLayer(
      'tokenomics',
      data.map((d) => d.ledger)
    )
    const fallback = DEFAULT_TOKENOMICS_SYSTEMS
    return orderedSystems.length > 0 ? orderedSystems : fallback
  }, [data])

  const { selectedSystems, handleSelectionChange } = usePersistedSystemSelection(
    SYSTEMS_STORAGE_KEY,
    DEFAULT_TOKENOMICS_SYSTEMS
  )

  return (
    <div className="flex flex-col gap-6">
      <LayerTopCard
        title="Tokenomics Layer"
        description={
          <>
            These graphs represent the historical decentralisation of token
            ownership for various blockchain systems. Each metric is calculated
            based on the distribution of tokens across the addresses / entities
            that held them in each time period.
          </>
        }
        imageSrc={LAYER_CONFIG.tokenomics.cardImage}
        methodologyPath={LAYER_CONFIG.tokenomics.methodologyPath}
        githubUrl={LAYER_CONFIG.tokenomics.github}
      />
      <FilterCard>
        <FilterRow>
          <SystemSelector
            bare
            systems={tokenomicsSystems}
            selectedSystems={selectedSystems}
            onSelectionChange={handleSelectionChange}
            label="Platforms"
          />
        </FilterRow>
        <FilterRow boxed>
          <RadioGroup
            label="Inclusion threshold"
            items={THRESHOLDING_ITEMS}
            selectedItem={selectedThreshold}
            onChange={setSelectedThreshold}
          />
          <ToggleMulti
            label="Clustering"
            items={CLUSTERING_ITEMS}
            selectedItems={selectedClusters}
            onChange={setSelectedClusters}
          />
        </FilterRow>
      </FilterCard>

      <LayerPanels
        layer="tokenomics"
        metrics={TOKENOMICS_METRICS}
        data={data}
        loading={loading}
        error={error}
        systems={tokenomicsSystems}
        selectedSystems={selectedSystems}
        filters={[
          { label: 'Threshold', value: selectedThreshold.label },
          {
            label: 'Clustering',
            value:
              selectedClusters.length === 0
                ? 'None'
                : selectedClusters.length === CLUSTERING_ITEMS.length
                  ? 'All'
                  : selectedClusters.map((c) => c.label).join(', ')
          }
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
        {!error &&
          TOKENOMICS_METRICS.map((m) => (
            <MetricsCard
              key={m.metric}
              metric={m}
              data={data}
              loading={loading}
              type="tokenomics"
              timeUnit="month"
              selectedSystems={selectedSystems}
            />
          ))}
      </div>
    </div>
  )
}
