import type { DataEntry, DoughnutDataEntry } from '@/utils/types'
import {
  fetchCsvText,
  forEachCsvDataRow,
  parseCsvDate,
  splitCsvContent
} from './csvParsing'

const GEOGRAPHY_DISTRIBUTION_PREFIX = 'countries'

export const GEOGRAPHY_COUNTRIES_COLUMNS = [
  'entropy=1',
  'hhi',
  'nakamoto_coefficient',
  'max_power_ratio', 'total_entities'
]

export const GEOGRAPHY_METRICS = [
  {
    metric: 'hhi',
    title: 'HHI',
    description:
      'The Herfindahl-Hirschman Index (HHI) is a measure of market concentration. It is defined as the sum of the squares of the market shares (as whole numbers, e.g. 40 for 40%) of the entities in the system. Values close to 0 indicate low concentration (many countries host a similar number of nodes) and values close to 10,000 indicate high concentration (one country hosts most or all nodes).',
    decimals: 0,
    padYAxis: false
  },
  {
    metric: 'nakamoto_coefficient',
    title: 'Nakamoto Coefficient',
    description:
      'The Nakamoto coefficient represents the minimum number of countries that collectively host more than 50% of the resources (in this case, nodes).',
    decimals: 0,
    padYAxis: true
  },
  {
    metric: 'max_power_ratio',
    title: '1-concentration ratio',
    description:
      'The 1-concentration ratio represents the share of nodes that are owned by the single most "powerful" country, i.e., the country that hosts the most nodes.',
    decimals: 2,
    padYAxis: false
  },
  {
    metric: 'entropy_1',
    title: 'Shannon Entropy',
    description:
      'Shannon entropy represents the expected amount of information in a distribution. Higher values indicate more decentralisation (lower predictability).',
    decimals: 2,
    padYAxis: false
  }, 
  { 
    metric: 'total_entities', 
    title: 'Total Countries', 
    description: 'The total number of unique countries that host nodes in the network.',
    decimals: 0,
    padYAxis: false

  }
]

export function getGeographyCsvFileName(ledger: string): string {
  const fileNamePrefix = 'output_countries'
  return `${fileNamePrefix}_${ledger}.csv`
}

export async function loadGeographyCsvData(
  fileName: string,
  overrideLedgerName?: string
): Promise<DataEntry[]> {
  const csvData = await fetchCsvText(
    fileName,
    `Error loading geography data for ${fileName}`
  )
  return parseGeographyCSV(csvData, overrideLedgerName, fileName)
}

export function parseGeographyCSV(
  csvData: string,
  overrideLedgerName?: string,
  fileName = 'geography.csv'
): DataEntry[] {
  const { rows, headers } = splitCsvContent(csvData)
  const data: DataEntry[] = []

  forEachCsvDataRow(rows, headers, fileName, {
    onRow: ({ reportError }, values) => {
      const entry: DataEntry = {} as DataEntry
      let hasValidDate = false

      headers.forEach((header, index) => {
        const value = values[index].trim()

        if (header === 'date') {
          const date = parseCsvDate(value)
          if (date) {
            entry.date = date
            hasValidDate = true
          }
        } else if (header === 'ledger') {
          entry.ledger = overrideLedgerName || value
        } else if (GEOGRAPHY_COUNTRIES_COLUMNS.includes(header)) {
          entry[header.replace('=', '_')] = parseFloat(value)
        }
      })

      if (hasValidDate && entry.date) {
        data.push(entry)
        return true
      }

      reportError('invalid or missing date')
      return false
    }
  })

  data.sort((a, b) => {
    if (!a.ledger || !b.ledger) return 0
    return a.ledger.localeCompare(b.ledger)
  })

  return data
}

export async function loadCountryNodesDoughnutData(
  fileName: string
): Promise<DoughnutDataEntry[]> {
  const csv = await fetchCsvText(fileName, `Failed to load ${fileName}`)
  return parseCountryNodesDoughnutCSV(csv)
}

export function parseCountryNodesDoughnutCSV(
  csvData: string
): DoughnutDataEntry[] {
  const lines = csvData.trim().split('\n')
  const dataLines = lines.slice(2)

  return dataLines.map((line) => {
    const [label, value] = line.split(',')
    return {
      author: label.trim(), // You may rename this to `label` if preferred
      commits: parseInt(value.trim(), 10)
    }
  })
}

export function getGeographyDoughnutCsvFileName(ledger: string): string {
  return `${GEOGRAPHY_DISTRIBUTION_PREFIX}_${ledger}.csv`
}

/**
 * Dynamic Country Color Mapper
 * Generates consistent, visually distinct colors for countries
 * uses localStorage for persistence across sessions
 */
class CountryColorMapper {
  private colorMap = new Map<string, string>()
  private colorIndex = 0
  private readonly STORAGE_KEY = 'EDI_COUNTRY_COLORS'

  constructor() {
    this.loadFromStorage()
  }

  /**
   * Get color for a country (generates and caches if not yet seen)
   */
  getColor(country: string): string {
    if (this.colorMap.has(country)) {
      return this.colorMap.get(country)!
    }

    const newColor = this.generateNextColor()
    this.colorMap.set(country, newColor)
    this.saveToStorage()
    return newColor
  }

  /**
   * Generate next color using golden angle for optimal visual distinction
   * Golden angle (137.5°) naturally produces harmonious, distinct colors
   */
  private generateNextColor(): string {
    const hue = (this.colorIndex * 137.5) % 360
    const saturation = 75
    const lightness = 55
    this.colorIndex++
    return `hsl(${Math.round(hue)}, ${saturation}%, ${lightness}%)`
  }

  /**
   * Persist color map to localStorage for cross-session consistency
   */
  private saveToStorage(): void {
    try {
      const data = Object.fromEntries(this.colorMap)
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Silently fail if storage unavailable (SSR, private mode, etc.)
    }
  }

  /**
   * Load color map from localStorage if available
   */
  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY)
      if (data) {
        const map = JSON.parse(data)
        this.colorMap = new Map(Object.entries(map) as [string, string][])
        this.colorIndex = this.colorMap.size
      }
    } catch {
      // Silently fail - start fresh if storage read fails
    }
  }
}

// Singleton instance shared across app
const countryColorMapper = new CountryColorMapper()

/**
 * Get colors for country-based doughnut charts
 * Automatically generates and caches colors for each country
 */
export function getCountryColors(countries: string[]): string[] {
  return countries.map((country) => countryColorMapper.getColor(country))
}

export type CountryRank = {
  country: string
  nodes: number
  // Share of all nodes with a known country (0-1).
  share: number
  // Nodes per platform, largest first.
  breakdown: { ledger: string; nodes: number }[]
}

// Countries by node count, largest first: the top `limit`, and what's left.
export function rankCountries(
  mapData: Record<string, number>,
  breakdown: Record<string, Record<string, number>> = {},
  limit = 10
) {
  const total = Object.values(mapData).reduce((sum, n) => sum + n, 0)
  const ranked: CountryRank[] = Object.entries(mapData)
    .filter(([, nodes]) => nodes > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([country, nodes]) => ({
      country,
      nodes,
      share: total ? nodes / total : 0,
      breakdown: Object.entries(breakdown[country] ?? {})
        .map(([ledger, n]) => ({ ledger, nodes: n }))
        .sort((a, b) => b.nodes - a.nodes)
    }))
  const rest = ranked.slice(limit)
  const others = rest.reduce((sum, c) => sum + c.nodes, 0)
  return {
    total,
    countries: ranked.length,
    top: ranked.slice(0, limit),
    others: {
      countries: rest.length,
      nodes: others,
      share: total ? others / total : 0
    }
  }
}

export type PlatformCountries = {
  ledger: string
  // Nodes with a known country (Tor nodes have none).
  located: number
  tor: number
  countryCount: number
  // Largest first; share is of the located nodes.
  top: { country: string; nodes: number; share: number }[]
}

// Each platform's largest countries, the most concentrated platform first.
export function topCountriesByPlatform(
  breakdown: Record<string, Record<string, number>> = {},
  torNodes: Record<string, number> = {},
  limit = 3
): PlatformCountries[] {
  const byLedger = new Map<string, { country: string; nodes: number }[]>()
  Object.entries(breakdown).forEach(([country, ledgers]) =>
    Object.entries(ledgers).forEach(([ledger, nodes]) => {
      if (nodes > 0) {
        if (!byLedger.has(ledger)) byLedger.set(ledger, [])
        byLedger.get(ledger)!.push({ country, nodes })
      }
    })
  )
  return [...byLedger]
    .map(([ledger, countries]) => {
      const located = countries.reduce((sum, c) => sum + c.nodes, 0)
      return {
        ledger,
        located,
        tor: torNodes[ledger] ?? 0,
        countryCount: countries.length,
        top: countries
          .sort((a, b) => b.nodes - a.nodes)
          .slice(0, limit)
          .map((c) => ({ ...c, share: c.nodes / located }))
      }
    })
    .sort((a, b) => b.top[0].share - a.top[0].share)
}
