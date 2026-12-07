import type { Metric } from '@/components'
import { LAYER_CONFIG } from '@/config/layers'
import type { LayerType } from '@/utils'
import type { DataEntry } from '@/utils/types'
import { MetricScorecard } from './MetricScorecard'

export interface LayerPanelsProps {
  layer: LayerType
  // The page's metrics; LAYER_CONFIG[layer].panels picks which to show.
  metrics: readonly Metric[]
  data: DataEntry[]
  loading?: boolean
  error?: Error | null
  // Every system in display order, and the ones currently selected.
  systems: string[]
  selectedSystems: Set<string>
  // Page selections behind the numbers (e.g. Threshold: 1000).
  filters?: { label: string; value: string }[]
}

// The standard panel for a single-dataset layer page: an at-a-glance table
// that can step back through periods. Everything else comes from the
// layer's config.
export function LayerPanels({
  layer,
  metrics,
  data,
  loading,
  error,
  systems,
  selectedSystems,
  filters
}: LayerPanelsProps) {
  const config = LAYER_CONFIG[layer]
  if (error) return null

  return (
    <>
      <MetricScorecard
        layer={layer}
        title={`${config.label} at a glance`}
        rowHeader="Platform"
        systems={systems.filter((s) => selectedSystems.has(s))}
        metrics={metrics}
        rows={[{ id: layer, data, loading, filters }]}
      />
    </>
  )
}
