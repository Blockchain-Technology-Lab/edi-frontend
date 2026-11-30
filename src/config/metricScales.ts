// Single source of truth for how a metric's value reads: which way is more
// concentrated, and any named bands. Keyed by metric id, so every layer that
// shows a metric reads it the same way. Keep this file free of imports.

export type MetricTone = 'success' | 'warning' | 'error'

export type MetricBand = {
  label: string
  tone: MetricTone
  // The band holds while value < below, or value <= atMost. Bands are checked
  // in order; leave both out on the last one.
  below?: number
  atMost?: number
}

export type MetricScale = {
  // What a rising value means. Metrics not listed get no colour.
  higherIs: 'more-concentrated' | 'less-concentrated'
  bands?: MetricBand[]
  // Where the bands come from (shown when hovering a band badge).
  bandsSource?: string
}

const MORE: MetricScale = { higherIs: 'more-concentrated' }
const LESS: MetricScale = { higherIs: 'less-concentrated' }

export const METRIC_SCALES: Record<string, MetricScale> = {
  // HHI on the 0-10,000 scale used across the site.
  hhi: {
    higherIs: 'more-concentrated',
    bands: [
      { label: 'Unconcentrated', tone: 'success', below: 1500 },
      { label: 'Moderately concentrated', tone: 'warning', atMost: 2500 },
      { label: 'Highly concentrated', tone: 'error' }
    ]
    // bandsSource: 'US DOJ/FTC Horizontal Merger Guidelines (2010)'
  },
  gini: MORE,
  cr1: MORE,
  '3-concentration-ratio': MORE,
  'concentration_ratio=1': MORE,
  max_power_ratio: MORE,
  mpr: MORE,
  nakamoto: LESS,
  nakamoto_coefficient: LESS,
  shannon_entropy: LESS,
  entropy: LESS,
  'entropy=1': LESS,
  entropy_1: LESS,
  'tau=0.5': LESS,
  'tau=0.66': LESS,
  'tau_index=0.33': LESS,
  'tau_index=0.66': LESS
}
