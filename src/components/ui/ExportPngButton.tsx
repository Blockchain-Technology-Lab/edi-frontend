import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faDownload } from '@fortawesome/free-solid-svg-icons'

// A button in a card's toolbar (a bordered group of small buttons).
export const TOOLBAR_BUTTON =
  'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-base-content/70 transition-colors duration-150 hover:bg-base-200 hover:text-base-content focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-primary/10 aria-pressed:text-primary'

// The small "Export PNG" link under charts and panels, or a button for a
// card's toolbar (`ToolbarButton` styling).
export function ExportPngButton({
  onClick,
  compact = false,
  toolbar = false,
  className = ''
}: {
  onClick: () => void
  // Icon only on small screens, where space is tight.
  compact?: boolean
  toolbar?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      className={`${
        toolbar
          ? TOOLBAR_BUTTON
          : 'inline-flex items-center gap-1.5 text-xs text-base-content/40 hover:text-base-content/70 transition-colors duration-150 px-2 py-1 rounded'
      } ${className}`}
      onClick={onClick}
      aria-label="Download as PNG"
      title="Download as PNG"
    >
      <FontAwesomeIcon icon={faDownload} className="w-3 h-3" />
      <span className={compact ? 'hidden sm:inline' : ''}>Export PNG</span>
    </button>
  )
}
