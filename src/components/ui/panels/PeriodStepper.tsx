import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faChevronLeft,
  faChevronRight,
  faRotateLeft
} from '@fortawesome/free-solid-svg-icons'
import { formatPeriodKey, type PanelPeriod } from '@/utils'
import { PeriodPicker } from './PeriodPicker'

// Previous / next arrows around the selected period, with a way back to
// Latest. `picked` null = Latest.
export function PeriodStepper({
  periods,
  picked,
  onPick,
  unit
}: {
  // Period keys with data, oldest first.
  periods: number[]
  picked: number | null
  onPick: (period: number | null) => void
  unit: PanelPeriod
}) {
  if (periods.length === 0) return null
  const latest = periods[periods.length - 1]
  const index = picked === null ? periods.length - 1 : periods.indexOf(picked)
  const isLatest = picked === null

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className="btn btn-ghost btn-xs btn-square"
        aria-label={`Previous ${unit}`}
        disabled={index <= 0}
        onClick={() => onPick(periods[index - 1])}
      >
        <FontAwesomeIcon icon={faChevronLeft} className="w-2.5 h-2.5" />
      </button>
      {unit === 'month' ? (
        <PeriodPicker periods={periods} picked={picked} onPick={onPick} />
      ) : (
        <span
          className="min-w-12 text-center text-sm font-semibold tabular-nums whitespace-nowrap"
          aria-live="polite"
        >
          {formatPeriodKey(picked ?? latest, unit)}
        </span>
      )}
      <button
        type="button"
        className="btn btn-ghost btn-xs btn-square"
        aria-label={`Next ${unit}`}
        disabled={isLatest}
        onClick={() =>
          onPick(index + 1 >= periods.length - 1 ? null : periods[index + 1])
        }
      >
        <FontAwesomeIcon icon={faChevronRight} className="w-2.5 h-2.5" />
      </button>
      {isLatest ? (
        // The dropdown already reads "Latest" for monthly data.
        unit !== 'month' && (
          <span className="badge badge-soft badge-primary badge-xs ml-1">
            Latest
          </span>
        )
      ) : (
        <button
          type="button"
          onClick={() => onPick(null)}
          className="btn btn-ghost btn-xs gap-1 text-primary"
        >
          <FontAwesomeIcon icon={faRotateLeft} className="w-2.5 h-2.5" />
          Latest
        </button>
      )}
    </div>
  )
}
