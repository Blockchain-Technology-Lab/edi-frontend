import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ChartType, Plugin } from 'chart.js'
import { createWatermarkPlugin } from '@/utils'

// The EDI watermark plugin for one chart, following theme changes.
// react-chartjs-2 reads `plugins` only when it creates the chart, so a new
// plugin per theme would never reach it; this one plugin reads the current
// theme each time the chart draws (charts redraw when their options change
// with the theme). The ref is set in a layout effect, which runs before
// react-chartjs-2's own update effect.
export function useWatermarkPlugin<T extends ChartType = ChartType>(
  theme?: string,
  { atCanvasCorner = false, fitWidth = 0 } = {}
): Plugin<T> {
  const themeRef = useRef(theme)
  useLayoutEffect(() => {
    themeRef.current = theme
  }, [theme])
  return useMemo(
    () =>
      // The ref is read when the chart draws, not during render.
      // eslint-disable-next-line react-hooks/refs
      createWatermarkPlugin(() => themeRef.current, {
        atCanvasCorner,
        fitWidth
      }) as unknown as Plugin<T>,
    [atCanvasCorner, fitWidth]
  )
}
