import { useQuery } from '@tanstack/react-query'
import {
  getNetworkOrganizationsCsvFileName,
  loadNetworkOrganizationsCsvData,
  loadNetworkBarCsvData,
  getNetworkFullNodes,
  loadNetworkTopOrganisations,
} from '@/utils/network'
import { NETWORK_DOUGHNUT_LEDGERS, NETWORK_LEDGERS } from '@/utils'

export function useNetworkCsv() {
  const { data, isPending: loading, error } = useQuery({
    queryKey: ['csv', 'network'],
    queryFn: async () => {
      const fullNodesFile = getNetworkFullNodes()
      const [nodesData, ...orgResults] = await Promise.all([
        loadNetworkBarCsvData(fullNodesFile),
        ...NETWORK_LEDGERS.map((ledger) => {
          const file = getNetworkOrganizationsCsvFileName(ledger.ledger)
          return loadNetworkOrganizationsCsvData(file)
        }),
      ])
      return { nodesData, orgData: orgResults.flat() }
    },
  })

  return {
    nodesData: data?.nodesData ?? [],
    orgData: data?.orgData ?? [],
    loading,
    error: error as Error | null,
  }
}

// Largest hosting organisation per platform, from the distribution CSVs.
export function useNetworkTopOrganisations() {
  const { data, isPending: loading, error } = useQuery({
    queryKey: ['csv', 'network', 'top-organisations'],
    queryFn: () =>
      loadNetworkTopOrganisations(NETWORK_DOUGHNUT_LEDGERS.map((l) => l.ledger))
  })
  return {
    topOrganisations: data ?? [],
    loading,
    error: error as Error | null
  }
}
