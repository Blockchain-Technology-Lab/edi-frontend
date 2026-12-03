import { useCallback } from 'react'
import { Chart } from 'chart.js'

// Width of exported images (4K).
export const EXPORT_MAX_WIDTH = 3840

// Re-draws a Chart.js chart at a pixel density high enough for `width`, so
// the export is rendered at full resolution rather than upscaled from the
// on-screen bitmap. `showLegend` turns the chart's legend on for the export
// only. Returns a function that restores the on-screen render.
function renderAtWidth(chart: Chart, width: number, showLegend = false) {
  const previous = chart.options.devicePixelRatio
  const legend = chart.options.plugins?.legend
  const legendShown = legend?.display
  chart.options.devicePixelRatio = Math.max(
    width / chart.width,
    window.devicePixelRatio || 1
  )
  if (showLegend && legend) legend.display = true
  chart.resize()
  chart.update('none')
  return () => {
    chart.options.devicePixelRatio = previous
    if (showLegend && legend) legend.display = legendShown
    chart.resize()
    chart.update('none')
  }
}

// A full-resolution copy of a Chart.js chart drawn `width` pixels wide, for
// composing into a larger export image.
export function snapshotChart(
  canvas: HTMLCanvasElement,
  width: number,
  showLegend = false
): HTMLCanvasElement {
  const chart = Chart.getChart(canvas)
  const restore = chart ? renderAtWidth(chart, width, showLegend) : undefined
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d')?.drawImage(canvas, 0, 0)
  restore?.()
  return copy
}

interface ExportOptions {
  watermarkSrc?: string
  watermarkSize?: number
  watermarkOpacity?: number
  backgroundColor?: string
  transparent?: boolean
}

export function useExportChart() {
  const exportChart = useCallback(
    (
      chartRef: React.RefObject<HTMLCanvasElement | null>,
      fileName: string,
      options?: ExportOptions
    ) => {
      if (chartRef.current) {
        const canvas = chartRef.current
        const chart = Chart.getChart(canvas)
        const restore = chart
          ? renderAtWidth(chart, EXPORT_MAX_WIDTH)
          : undefined
        const ctx = canvas.getContext('2d')

        if (ctx) {
          // Save the current canvas state
          ctx.save()

          // Get the original dimensions of the chart
          const originalWidth = canvas.width
          const originalHeight = canvas.height
          const extraHeight = 0 // Extra space for text

          // Define 4K target resolution
          const maxWidth = EXPORT_MAX_WIDTH
          const maxHeight = 2160 // 4K height

          // Calculate the aspect ratio of the original chart
          const aspectRatio = originalWidth / originalHeight // Should always be >1 for wide charts

          // Determine final width & height while keeping x-axis longer
          let finalWidth, finalHeight, scale

          if (aspectRatio >= 1) {
            // Chart is naturally wider (x-axis longer), prioritize width
            finalWidth = maxWidth
            finalHeight = maxWidth / aspectRatio + extraHeight // Maintain proportions
            scale = finalWidth / originalWidth
          } else {
            // Chart is naturally taller, prioritize height
            finalHeight = maxHeight
            finalWidth = maxHeight * aspectRatio
            scale = finalHeight / (originalHeight + extraHeight)
          }

          // Create a high-resolution canvas
          const hdCanvas = document.createElement('canvas')
          hdCanvas.width = finalWidth
          hdCanvas.height = finalHeight
          const hdCtx = hdCanvas.getContext('2d')

          if (hdCtx) {
            if (!options?.transparent) {
              const cssBase = getComputedStyle(document.documentElement)
                .getPropertyValue('--color-base-100')
                .trim()
              hdCtx.fillStyle = options?.backgroundColor ?? (cssBase || '#ffffff')
              hdCtx.fillRect(0, 0, finalWidth, finalHeight)
            }

            // Scale proportionally to avoid distortion
            hdCtx.scale(scale, scale)

            // Draw the chart at correct proportions, ensuring no cropping
            hdCtx.imageSmoothingQuality = 'high'
            hdCtx.drawImage(
              canvas,
              0,
              extraHeight,
              originalWidth,
              originalHeight
            )
            // Back to the on-screen resolution now the copy is made.
            restore?.()

            // Add watermark if provided
            if (options?.watermarkSrc) {
              const watermarkImg = new Image()
              watermarkImg.onload = () => {
                hdCtx.globalAlpha = options.watermarkOpacity ?? 0.1
                const watermarkSize = options.watermarkSize ?? 60
                hdCtx.drawImage(
                  watermarkImg,
                  20,
                  20,
                  watermarkSize,
                  watermarkSize
                )
                hdCtx.globalAlpha = 1.0

                // Export the properly scaled 4K image with watermark
                const url = hdCanvas.toDataURL('image/png')
                const link = document.createElement('a')
                link.href = url
                link.download = `${fileName}-chart.png`
                link.click()
              }
              watermarkImg.src = options.watermarkSrc
            } else {
              // Export without watermark
              const url = hdCanvas.toDataURL('image/png')
              const link = document.createElement('a')
              link.href = url
              link.download = `${fileName}-chart.png`
              link.click()
            }
          }
        }
      }
    },
    []
  )

  return exportChart
}
