import { useContext } from 'react'
import { ThemeContext } from '@/contexts'
import { getWatermarkStyle, WATERMARK } from '@/utils'

// The EDI watermark charts draw on their canvas, for HTML panels: same logo,
// date, size, place and opacity. Sits behind the content; place it first in a
// `relative` container whose content is also positioned.
export function PanelWatermark() {
  const { theme } = useContext(ThemeContext)
  const { imageSrc, fontColor, date } = getWatermarkStyle(theme)
  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{
        left: WATERMARK.inset,
        top: WATERMARK.inset,
        opacity: WATERMARK.opacity
      }}
      aria-hidden="true"
    >
      <img
        src={imageSrc}
        alt=""
        width={WATERMARK.width}
        height={WATERMARK.height}
      />
      {/* Right edge and middle at dateOffset from the image's top-left. */}
      <span
        className="absolute -translate-x-full -translate-y-1/2 whitespace-nowrap"
        style={{
          left: WATERMARK.dateOffset,
          top: WATERMARK.dateOffset,
          font: WATERMARK.font,
          color: fontColor
        }}
      >
        {date}
      </span>
    </div>
  )
}
