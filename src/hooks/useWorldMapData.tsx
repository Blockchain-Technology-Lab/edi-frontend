import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import Papa from 'papaparse'
import { GEOGRAPHY_CSV, GEOGRAPHY_DOUGHNUT_LEDGERS } from '@/utils'
import { getGeographyDoughnutCsvFileName } from '@/utils'

interface WorldMapData {
  [countryName: string]: number
}

interface WorldMapDataBreakdown {
  [countryName: string]: {
    [ledger: string]: number
  }
}

interface UseWorldMapDataReturn {
  mapData: WorldMapData
  mapDataBreakdown?: WorldMapDataBreakdown
  // Tor nodes per ledger (no country, so left out of the map).
  torNodes: Record<string, number>
  loading: boolean
  error: Error | null
}

const COUNTRY_NAME_MAP: Record<string, string> = {
  'United States': 'United States of America',
  'The Netherlands': 'Netherlands',
}

function parseCountryData(csvText: string): { data: WorldMapData; tor: number } {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
  })
  const data: WorldMapData = {}
  let tor = 0
  const headers = result.meta.fields ?? []
  if (headers.length < 2) return { data, tor }
  // CSV format: first col = country name ("Countries"), second col = date/count value
  const countryCol = headers[0]
  const countCol = headers[1]
  for (const row of result.data) {
    const country = row[countryCol]?.trim()
    const count = parseInt(row[countCol], 10)
    if (!country || isNaN(count)) continue
    if (country.toLowerCase() === 'tor') {
      tor += count
      continue
    }
    const normalized = COUNTRY_NAME_MAP[country] ?? country
    data[normalized] = count
  }
  return { data, tor }
}

async function fetchLedgerMapData(
  ledgerName: string
): Promise<{ ledger: string; data: WorldMapData; tor: number }> {
  const fileName = getGeographyDoughnutCsvFileName(ledgerName)
  const path = `${GEOGRAPHY_CSV}${fileName}`
  const response = await fetch(path)
  if (!response.ok) throw new Error(`Failed to load data for ${ledgerName}`)
  const csvText = await response.text()
  return { ledger: ledgerName, ...parseCountryData(csvText) }
}

export function useWorldMapData(
  ledger?: string,
  selectedSystems?: Set<string>,
  includeBreakdown: boolean = false
): UseWorldMapDataReturn {
  const ledgersToLoad = useMemo(() => {
    if (ledger) return [ledger]
    if (selectedSystems && selectedSystems.size > 0) return Array.from(selectedSystems)
    return GEOGRAPHY_DOUGHNUT_LEDGERS.map((l) => l.ledger)
  }, [ledger, selectedSystems])

  const { data, isPending: loading, error } = useQuery({
    queryKey: ['csv', 'world-map', ledgersToLoad],
    queryFn: async () => {
      const results = await Promise.all(ledgersToLoad.map(fetchLedgerMapData))

      const mapData: WorldMapData = {}
      const mapDataBreakdown: WorldMapDataBreakdown = {}
      const torNodes: Record<string, number> = {}

      for (const { ledger: ledgerName, data: ledgerData, tor } of results) {
        torNodes[ledgerName] = tor
        for (const [country, count] of Object.entries(ledgerData)) {
          mapData[country] = (mapData[country] ?? 0) + count
          if (includeBreakdown) {
            mapDataBreakdown[country] ??= {}
            mapDataBreakdown[country][ledgerName] = count
          }
        }
      }

      return { mapData, mapDataBreakdown, torNodes }
    },
  })

  return {
    mapData: data?.mapData ?? {},
    mapDataBreakdown: includeBreakdown ? data?.mapDataBreakdown : undefined,
    torNodes: data?.torNodes ?? {},
    loading,
    error: error as Error | null,
  }
}
