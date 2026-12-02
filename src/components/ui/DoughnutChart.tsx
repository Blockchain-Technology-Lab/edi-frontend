import { Doughnut } from 'react-chartjs-2'
import { ExportPngButton } from './ExportPngButton'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartOptions,
  type ChartData
} from 'chart.js'

import { useExportChart } from '@/hooks'

import { useRef, useMemo, useContext } from 'react'
import { createWatermarkPlugin, CHART_FONT, getChartThemeTokens } from '@/utils'
import { ThemeContext } from '@/contexts'

ChartJS.register(ArcElement, Tooltip, Legend)

type DoughnutProps = {
  data: ChartData<'doughnut'>
  fileName: string
}

export function DoughnutChart({ data, fileName }: DoughnutProps) {
  const { theme: resolvedTheme } = useContext(ThemeContext)
  const chartRef = useRef<HTMLCanvasElement | null>(null)
  //const watermarkOption = { watermark: false }
  const exportChart = useExportChart()
  const options = useMemo(() => {
    if (resolvedTheme) return getDoughnutChartOptions(resolvedTheme)
  }, [resolvedTheme])

  const watermark = useMemo(
    () => createWatermarkPlugin(resolvedTheme),
    [resolvedTheme]
  )

  return (
    <div className="space-y-3">
      <div className="aspect-4/3">
        <Doughnut
          data={data}
          options={options}
          plugins={[watermark]}
          className="max-w-full"
          ref={(ref) => {
            if (ref) {
              chartRef.current = ref.canvas
            }
          }}
        />
      </div>
      <div className="flex justify-end">
        <ExportPngButton
          onClick={() => exportChart(chartRef, fileName + '-doughnut')}
        />
      </div>
    </div>
  )
}

function getDoughnutChartOptions(theme: string): ChartOptions<'doughnut'> {
  const { tickColor, tooltipBg, tooltipTitle, tooltipBody, tooltipBorder } =
    getChartThemeTokens(theme)

  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 1000,
      easing: 'easeInOutQuad',
      delay: (context) =>
        context.dataIndex !== undefined ? context.dataIndex * 10 : 0
    },
    plugins: {
      tooltip: {
        mode: 'nearest',
        intersect: false,
        backgroundColor: tooltipBg,
        titleColor: tooltipTitle,
        bodyColor: tooltipBody,
        borderColor: tooltipBorder,
        borderWidth: 1,
        cornerRadius: 8,
        padding: 10,
        titleFont: { family: CHART_FONT, size: 12, weight: 'bold' },
        bodyFont: { family: CHART_FONT, size: 11 },
        callbacks: {
          label: (tooltipItem) => {
            const value = tooltipItem.raw as number
            const data = tooltipItem.dataset.data as number[]
            const total = data.reduce((sum, v) => sum + v, 0)
            const pct =
              total > 0 ? ` (${((value / total) * 100).toFixed(1)}%)` : ''
            return `${value.toLocaleString()}${pct}`
          }
        }
      },
      legend: {
        labels: {
          color: tickColor,
          font: { family: CHART_FONT, size: 12 },
          padding: 16,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      }
    }
  }
}
