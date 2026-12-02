import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faDownload } from '@fortawesome/free-solid-svg-icons'

// The small "Export PNG" link under charts and panels.
export function ExportPngButton({
  onClick,
  compact = false,
  className = ''
}: {
  onClick: () => void
  // Icon only on small screens, where space is tight.
  compact?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 text-xs text-base-content/40 hover:text-base-content/70 transition-colors duration-150 px-2 py-1 rounded ${className}`}
      onClick={onClick}
      aria-label="Download as PNG"
      title="Download as PNG"
    >
      <FontAwesomeIcon icon={faDownload} className="w-3 h-3" />
      <span className={compact ? 'hidden sm:inline' : ''}>Export PNG</span>
    </button>
  )
}
