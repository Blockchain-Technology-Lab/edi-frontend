import type { ReactNode } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faInfo } from '@fortawesome/free-solid-svg-icons'
import { Tooltip } from '@/components'

export function PanelInfoButton({
  content,
  label
}: {
  content: ReactNode
  label: string
}) {
  return (
    <Tooltip content={content} placement="bottom">
      <button
        type="button"
        className="btn btn-ghost btn-xs btn-circle text-base-content/40 hover:text-base-content/70 shrink-0"
        aria-label={label}
      >
        <FontAwesomeIcon icon={faInfo} className="w-3 h-3" />
      </button>
    </Tooltip>
  )
}

// The header strip every panel shares.
export function PanelHeader({
  title,
  info,
  children
}: {
  title: string
  info?: ReactNode
  // Controls on the right (e.g. a period stepper).
  children?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-base-200/50 border-b border-base-300">
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-semibold text-base-content">{title}</span>
        {info && <PanelInfoButton label={`About ${title}`} content={info} />}
      </div>
      {children}
    </div>
  )
}
