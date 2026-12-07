// Single source of truth for all layer definitions.
// Set enabled: false to hide a layer from TopNav, Sidebar, and Methodology,
// and to disable (grey out) its card on the homepage.
import type { ComponentType } from 'react'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import {
  faCubes,
  faCoins,
  faNetworkWired,
  faCode,
  faGlobe,
  faGavel,
  faServer
} from '@fortawesome/free-solid-svg-icons'
import {
  consensusTo,
  tokenomicsTo,
  networkTo,
  softwareTo,
  geographyTo,
  governanceTo,
  clientApiTo,
  methodologyTo
} from '@/routes/routePaths'
import {
  CONSENSUS_CARD,
  TOKENOMICS_CARD,
  SOFTWARE_CARD,
  NETWORK_CARD,
  GEOGRAPHY_CARD,
  GOVERNANCE_CARD,
  CLIENT_API_CARD
} from '@/utils/paths'
import {
  ConsensusContent,
  TokenomicsContent,
  NetworkContent,
  SoftwareContent,
  GeographyContent,
  GovernanceContent,
  ClientApiContent
} from '@/content'

export type LayerKey =
  | 'consensus'
  | 'tokenomics'
  | 'software'
  | 'network'
  | 'geography'
  | 'clientApi'
  | 'governance'

// Line-chart behaviour for the layer's charts.
export type LayerChartConfig = {
  // Join the line across empty periods instead of leaving a gap.
  spanGaps: boolean
  // HTML tooltip (chartHtmlTooltip) instead of Chart.js's canvas one.
  htmlTooltip: boolean
  // X-axis ticks on the data dates, so every point sits on a gridline.
  ticksOnData: boolean
}

// Defaults for the at-a-glance panel on the layer's page.
export type LayerPanelConfig = {
  // Show the panels on the page (switch on per layer as it's rolled out).
  enabled: boolean
  // Step size of the period picker and of the changes.
  unit: 'year' | 'month'
  // Change vs the previous period with data, or vs a year earlier.
  compareTo: 'previous' | 'year-ago'
  // Metric ids the at-a-glance panel shows side by side, in this order.
  scorecardMetrics: string[]
}

export type LayerConfig = {
  enabled: boolean
  label: string
  path: string
  methodologyPath: string
  icon: IconDefinition
  // Accent for the layer's icon (menu, Decentralisation Compass).
  color: string
  desc: string
  cardImage: string
  github: string
  content: ComponentType<Record<string, unknown>>
  chart: LayerChartConfig
  panels: LayerPanelConfig
}

export const LAYER_CONFIG: Record<LayerKey, LayerConfig> = {
  consensus: {
    enabled: true,
    label: 'Consensus',
    path: consensusTo,
    methodologyPath: `${methodologyTo}/consensus`,
    icon: faCubes,
    color: '#3B82F6',
    desc: 'This layer describes the decentralisation of block production over time.',
    cardImage: CONSENSUS_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/consensus-decentralization',
    content: ConsensusContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    panels: {
      enabled: true,
      unit: 'month',
      compareTo: 'year-ago',
      scorecardMetrics: ['hhi', 'nakamoto_coefficient', 'gini', 'entropy=1']
    }
  },
  tokenomics: {
    enabled: true,
    label: 'Tokenomics',
    path: tokenomicsTo,
    methodologyPath: `${methodologyTo}/tokenomics`,
    icon: faCoins,
    color: '#10B981',
    desc: 'This layer describes the decentralisation of token ownership over time.',
    cardImage: TOKENOMICS_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/tokenomics-decentralization',
    content: TokenomicsContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    panels: {
      enabled: true,
      unit: 'month',
      compareTo: 'year-ago',
      scorecardMetrics: ['hhi', 'gini', 'shannon_entropy', 'mpr']
    }
  },
  software: {
    enabled: true,
    label: 'Software',
    path: softwareTo,
    methodologyPath: `${methodologyTo}/software`,
    icon: faCode,
    color: '#F59E0B',
    desc: 'This layer describes the decentralisation of the development of full node software projects over time.',
    cardImage: SOFTWARE_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/software-decentralization',
    content: SoftwareContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    panels: {
      enabled: true,
      unit: 'month',
      compareTo: 'previous',
      scorecardMetrics: ['hhi', 'entropy', 'max_power_ratio', 'total_entities']
    }
  },
  network: {
    enabled: true,
    label: 'Network',
    path: networkTo,
    methodologyPath: `${methodologyTo}/network`,
    icon: faNetworkWired,
    color: '#EF4444',
    desc: 'This layer describes the decentralisation of nodes over time, in terms of the service providers (organisations) they use.',
    cardImage: NETWORK_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/network-decentralization',
    content: NetworkContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    panels: {
      enabled: true,
      unit: 'month',
      compareTo: 'year-ago',
      scorecardMetrics: [
        'hhi',
        'nakamoto_coefficient',
        'max_power_ratio',
        'total_entities'
      ]
    }
  },
  geography: {
    enabled: true,
    label: 'Geography',
    path: geographyTo,
    methodologyPath: `${methodologyTo}/geography`,
    icon: faGlobe,
    color: '#8B5CF6',
    desc: 'This layer describes the geographic decentralisation of nodes over time.',
    cardImage: GEOGRAPHY_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/network-decentralization/tree/main/bitcoin',
    content: GeographyContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    panels: {
      enabled: true,
      unit: 'month',
      compareTo: 'year-ago',
      scorecardMetrics: [
        'hhi',
        'nakamoto_coefficient',
        'max_power_ratio',
        'entropy_1'
      ]
    }
  },
  clientApi: {
    enabled: true,
    label: 'Client API',
    path: clientApiTo,
    methodologyPath: `${methodologyTo}/client-api`,
    icon: faServer,
    color: '#6366F1',
    desc: 'This layer describes the decentralisation of RPC traffic across client API providers over time.',
    cardImage: CLIENT_API_CARD,
    github: 'https://github.com/Blockchain-Technology-Lab',
    content: ClientApiContent,
    chart: { spanGaps: true, htmlTooltip: false, ticksOnData: false },
    // Off: the page has its own Concentration Metrics panel.
    panels: {
      enabled: false,
      unit: 'month',
      compareTo: 'previous',
      scorecardMetrics: []
    }
  },
  governance: {
    enabled: true,
    label: 'Governance',
    path: governanceTo,
    methodologyPath: `${methodologyTo}/governance`,
    icon: faGavel,
    color: '#EC4899',
    desc: 'This layer describes the governance structures and processes in place within blockchain networks. We plan to publish this layer soon.',
    cardImage: GOVERNANCE_CARD,
    github:
      'https://github.com/Blockchain-Technology-Lab/governance-decentralization',
    content: GovernanceContent,
    chart: { spanGaps: true, htmlTooltip: true, ticksOnData: true },
    panels: {
      enabled: true,
      unit: 'year',
      compareTo: 'previous',
      scorecardMetrics: ['hhi', 'gini', 'shannon_entropy']
    }
  }
}

export const LAYER_KEYS = Object.keys(LAYER_CONFIG) as LayerKey[]

// Layers with enabled: true — use this anywhere a disabled layer should not appear.
export const ENABLED_LAYER_KEYS = LAYER_KEYS.filter(
  (key) => LAYER_CONFIG[key].enabled
)
